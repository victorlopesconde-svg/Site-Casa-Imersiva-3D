/**
 * TRAJETO DA CÂMERA GUIADO PELO SCROLL
 * ---------------------------------------------------------------
 * 1. A rolagem da página vira um número de 0 a 1 (progresso).
 * 2. O caminho passa pelas PARADAS (os pontos de vista escolhidos) e,
 *    entre elas, por PASSAGENS: pontos invisíveis nas portas e corredores,
 *    para a câmera andar na altura dos olhos sem atravessar paredes.
 * 3. Uma curva suave (Catmull-Rom) passa por esses pontos: é o caminho.
 * 4. Para onde olhar: entre as paradas, a câmera olha o próprio caminho
 *    um pouco à frente (como quem anda e já vira a cabeça antes da curva).
 *    Perto de cada parada, ela gira aos poucos até a vista escolhida.
 * 5. A velocidade é constante ao longo do caminho (parametrização por
 *    comprimento de arco), então não há trancos nem paradas bruscas.
 */
import * as THREE from 'three';
import { PAUSA_NAS_PARADAS, TRAJETO, type Vec3 } from './config';

export const TOTAL_PARADAS = TRAJETO.length;
const TRECHOS = TOTAL_PARADAS - 1;

/** Quantos metros à frente, no caminho, a câmera olha enquanto anda. */
const OLHAR_A_FRENTE = 1.8;
/**
 * Fração do trecho, no começo e no fim, em que a câmera GIRA SEM ANDAR:
 * ao sair de uma parada ela primeiro vira para o caminho, depois anda;
 * ao chegar, anda e depois vira para a vista. Como uma pessoa faria.
 * (Virar enquanto anda fazia a câmera encarar paredes perto das portas.)
 */
const GIRO_NA_PARADA = 0.2;

/* ---------- Monta a lista completa de pontos ---------- */
const pontos: THREE.Vector3[] = [];
/** Índice de cada parada dentro de `pontos`. */
const indiceDaParada: number[] = [];

TRAJETO.forEach((parada) => {
  (parada.antes ?? []).forEach((p: Vec3) => pontos.push(new THREE.Vector3(...p)));
  indiceDaParada.push(pontos.length);
  pontos.push(new THREE.Vector3(...parada.position));
});
const alvosDasParadas = TRAJETO.map((p) => new THREE.Vector3(...p.target));

/*
 * 'centripetal' evita laços e "ultrapassagens" nas curvas fechadas
 * (o 'catmullrom' padrão pode sair do caminho e raspar nas paredes).
 */
const curvaPosicao = new THREE.CatmullRomCurve3(pontos, false, 'centripetal');

/*
 * Comprimento de arco: getPoint(t) anda mais rápido onde os pontos estão
 * longe e mais devagar onde estão perto. Para velocidade constante,
 * medimos em que fração do comprimento total cada parada fica.
 */
curvaPosicao.arcLengthDivisions = 2000;
const comprimentos = curvaPosicao.getLengths(); // comprimento acumulado em 2000 amostras
const total = comprimentos[comprimentos.length - 1];
const fracaoDaParada = indiceDaParada.map((i) => {
  const amostra = Math.round((i / (pontos.length - 1)) * (comprimentos.length - 1));
  return comprimentos[amostra] / total;
});

/**
 * A seção da hero (marcada com data-trajeto na página). O trajeto acontece
 * enquanto ela passa pela tela; depois dela, a página segue para as
 * próximas dobras normalmente, com a câmera parada na última vista.
 */
const hero = () => document.querySelector<HTMLElement>('[data-trajeto]');

/** Progresso bruto da rolagem DENTRO da hero: 0 no topo dela, 1 quando ela termina. */
export function lerProgresso() {
  const el = hero();
  if (!el) return 0;
  const max = el.offsetHeight - window.innerHeight;
  return max > 0 ? THREE.MathUtils.clamp(-el.getBoundingClientRect().top / max, 0, 1) : 0;
}

/**
 * Pausa nas paradas (opcional, PAUSA_NAS_PARADAS em config.ts): dentro de
 * cada trecho, a primeira e a última fatia ficam presas na parada.
 * Com 0, o movimento é contínuo.
 */
export function aplicarPausas(progresso: number) {
  if (PAUSA_NAS_PARADAS <= 0) return progresso;
  const u = progresso * TRECHOS;
  const trecho = Math.min(Math.floor(u), TRECHOS - 1);
  const f = u - trecho;
  const borda = PAUSA_NAS_PARADAS / 2;
  return (trecho + THREE.MathUtils.smoothstep(f, borda, 1 - borda)) / TRECHOS;
}

/* ---------- Direção do olhar como ângulos ----------
 * Misturar dois vetores de direção opostos dá um vetor quase zero (a câmera
 * "pisca"). Misturar ÂNGULOS não tem esse problema: guiada (yaw, em torno
 * do eixo Y) pelo caminho mais curto, e inclinação (pitch) normal.
 */
type Olhar = { yaw: number; pitch: number };
const olharDe = (de: THREE.Vector3, para: THREE.Vector3): Olhar => {
  const d = para.clone().sub(de).normalize();
  return { yaw: Math.atan2(d.x, d.z), pitch: Math.asin(THREE.MathUtils.clamp(d.y, -1, 1)) };
};
const misturarOlhar = (a: Olhar, b: Olhar, w: number): Olhar => {
  let delta = b.yaw - a.yaw;
  delta = Math.atan2(Math.sin(delta), Math.cos(delta)); // menor ângulo, entre -π e π
  return { yaw: a.yaw + delta * w, pitch: THREE.MathUtils.lerp(a.pitch, b.pitch, w) };
};

/** Ponto do caminho numa fração do comprimento total (0 a 1). */
const naFracao = (u: number, destino: THREE.Vector3) =>
  curvaPosicao.getPoint(curvaPosicao.getUtoTmapping(THREE.MathUtils.clamp(u, 0, 1), 0), destino);

const aFrente = new THREE.Vector3();

/** Converte os ângulos de volta num ponto 5 m à frente (é o "target" do HUD). */
function paraAlvo(olhar: Olhar, posicao: THREE.Vector3, alvo: THREE.Vector3) {
  const cosP = Math.cos(olhar.pitch);
  alvo.set(Math.sin(olhar.yaw) * cosP, Math.sin(olhar.pitch), Math.cos(olhar.yaw) * cosP).multiplyScalar(5).add(posicao);
}

/**
 * Pose da câmera no ponto t (0 a 1) do scroll.
 * Cada trecho entre paradas ocupa a mesma fatia do scroll; dentro do trecho,
 * a câmera anda a velocidade constante, passando pelas passagens.
 */
export function poseNoTrajeto(t: number, posicao: THREE.Vector3, alvo: THREE.Vector3) {
  const u = t * TRECHOS;
  const trecho = Math.min(Math.floor(u), TRECHOS - 1);
  const f = u - trecho;
  const vista = TRAJETO[trecho + 1].olhar === 'vista';
  // No modo 'caminho', o deslocamento acontece só no miolo do trecho
  // (entre os giros); no modo 'vista', ao longo do trecho todo.
  const andar = vista
    ? THREE.MathUtils.smoothstep(f, 0, 1)
    : THREE.MathUtils.smoothstep(f, GIRO_NA_PARADA, 1 - GIRO_NA_PARADA);
  const arco = THREE.MathUtils.lerp(fracaoDaParada[trecho], fracaoDaParada[trecho + 1], andar);
  naFracao(arco, posicao);

  const vistaDe = olharDe(posicao, alvosDasParadas[trecho]);
  const vistaPara = olharDe(posicao, alvosDasParadas[trecho + 1]);

  // Modo 'vista': gira de uma vista para a outra ao longo do trecho todo.
  if (vista) {
    const olhar = misturarOlhar(vistaDe, vistaPara, THREE.MathUtils.smoothstep(f, 0, 1));
    paraAlvo(olhar, posicao, alvo);
    if (f < 0.001) alvo.copy(alvosDasParadas[trecho]);
    else if (f > 0.999) alvo.copy(alvosDasParadas[trecho + 1]);
    return;
  }

  // Modo 'caminho':
  // 1. Olhar de quem anda: um ponto do caminho um pouco à frente,
  //    na mesma altura dos olhos (sem olhar para o chão nas descidas).
  naFracao(arco + OLHAR_A_FRENTE / total, aFrente);
  aFrente.y = posicao.y;
  let olhar = aFrente.distanceToSquared(posicao) > 1e-4 ? olharDe(posicao, aFrente) : vistaPara;

  // 2. Saindo da parada: começa olhando a vista dela e vira para o caminho.
  const saida = 1 - THREE.MathUtils.smoothstep(f, 0, GIRO_NA_PARADA);
  olhar = misturarOlhar(olhar, vistaDe, saida);
  // 3. Chegando: vira do caminho para a vista da próxima parada.
  const chegada = THREE.MathUtils.smoothstep(f, 1 - GIRO_NA_PARADA, 1);
  olhar = misturarOlhar(olhar, vistaPara, chegada);

  paraAlvo(olhar, posicao, alvo);
  // Exatamente na parada, usa o target original (o HUD mostra os valores do config).
  if (saida > 0.999) alvo.copy(alvosDasParadas[trecho]);
  else if (chegada > 0.999) alvo.copy(alvosDasParadas[trecho + 1]);
}

/** Pontos do caminho para depuração (ex.: testar colisão com paredes). */
export function amostrarCaminho(n: number) {
  return curvaPosicao.getSpacedPoints(n);
}

/** Parada mais próxima de um progresso (para o HUD). */
export function paradaAtual(progresso: number) {
  return Math.round(progresso * TRECHOS);
}

/** Posição de rolagem (px) em que a parada i fica centralizada. */
export function rolagemDaParada(i: number) {
  const el = hero();
  if (!el) return 0;
  const topo = el.getBoundingClientRect().top + window.scrollY;
  return topo + (i / TRECHOS) * (el.offsetHeight - window.innerHeight);
}
