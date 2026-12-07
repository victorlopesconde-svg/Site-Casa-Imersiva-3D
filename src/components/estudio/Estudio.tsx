/**
 * ESTÚDIO: CÂMERA, LUZ E MATERIAL
 * ---------------------------------------------------------------
 * Componente raiz (island React no Astro). Ele:
 *  - cria os painéis do leva (luz, material, cena) e lê seus valores;
 *  - escuta o teclado (tecla C liga o modo câmera);
 *  - monta o <Canvas> com a cena;
 *  - desenha o HUD em HTML por cima do canvas.
 */
import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { button, Leva, useControls } from 'leva';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { CameraTeclado, type ModoCamera } from './CameraTeclado';
import { Cena } from './Cena';
import {
  CAMERA_INICIAL,
  CORTE_INICIAL,
  INTENSIDADE_PADRAO,
  LUZ_INICIAL,
  MATERIAL_INICIAL,
  MODELO_GLB,
  PREENCHIMENTO_INICIAL,
  type AlvoMaterial,
  type TipoLuz,
  type TipoMaterial,
} from './config';
import { HudCamera, HudInfo, HudTrajeto, Aviso } from './Hud';
import { LuzPrincipal, type ConfigLuz } from './LuzPrincipal';
import { MaterialContext, type ConfigMaterial } from './materiais';
import { copiar, promptLuz, promptMaterial } from './prompts';
import { temaLeva } from './temaLeva';

/**
 * Modo estúdio: abra a página com ?controles (ex.: /estudio?controles) para
 * ver o painel do leva, o HUD da câmera, o trajeto e os atalhos C/T.
 * Sem ele, a página é só a hero: a câmera segue o scroll e nada mais aparece.
 * (Este componente só roda no navegador, por isso podemos ler window aqui.)
 */
const CONTROLES = new URLSearchParams(window.location.search).has('controles');

/** Teclas que o modo câmera usa (KeyboardEvent.code). As outras são ignoradas. */
const TECLAS_CAMERA = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE',
  'KeyJ', 'KeyL', 'KeyI', 'KeyK', 'ShiftLeft', 'ShiftRight',
]);

/** Não capturar teclas enquanto o aluno digita num campo do leva. */
const digitando = (alvo: EventTarget | null) =>
  alvo instanceof HTMLElement && (alvo.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName));

export default function Estudio() {
  /* ---------- Aviso ("Copiado!") ---------- */
  const [aviso, setAviso] = useState<string | null>(null);
  const avisar = useCallback(async (texto: string, rotulo: string) => {
    const ok = await copiar(texto);
    setAviso(ok ? `Prompt ${rotulo} copiado` : 'Não foi possível copiar (o navegador bloqueou)');
    window.setTimeout(() => setAviso(null), 2200);
  }, []);

  /*
   * Os botões do leva são criados uma única vez, então guardam a função
   * do primeiro render. Por isso eles leem os valores de um ref, que
   * sempre aponta para o estado mais recente.
   */
  const luzRef = useRef<ConfigLuz>(null!);
  const materialRef = useRef<ConfigMaterial>(null!);

  /* ---------- Painel: Luz principal ----------
   * `render` esconde controles que não existem no tipo de luz escolhido.
   * get('Pasta.chave') lê o valor atual de outro controle.
   */
  const tipoLuz = (get: (k: string) => unknown) => get('Luz principal.tipo') as TipoLuz;
  const [luzValores, setLuz] = useControls('Luz principal', () => ({
    tipo: {
      value: LUZ_INICIAL.tipo,
      options: { Ambient: 'ambient', Directional: 'directional', Point: 'point', Spot: 'spot' },
    },
    cor: LUZ_INICIAL.cor,
    intensidade: { value: LUZ_INICIAL.intensidade, min: 0, max: 200, step: 0.1 },
    posicao: {
      value: LUZ_INICIAL.posicao,
      step: 0.1,
      label: 'posição',
      render: (get) => tipoLuz(get) !== 'ambient',
    },
    distancia: {
      value: LUZ_INICIAL.distancia, min: 0, max: 30, step: 0.1, label: 'distance',
      hint: '0 = sem limite',
      render: (get) => ['point', 'spot'].includes(tipoLuz(get)),
    },
    decay: {
      value: LUZ_INICIAL.decay, min: 0, max: 4, step: 0.05,
      hint: '2 = fisicamente correto',
      render: (get) => ['point', 'spot'].includes(tipoLuz(get)),
    },
    angulo: {
      value: LUZ_INICIAL.angulo, min: 0.05, max: Math.PI / 2, step: 0.01, label: 'angle (rad)',
      render: (get) => tipoLuz(get) === 'spot',
    },
    penumbra: {
      value: LUZ_INICIAL.penumbra, min: 0, max: 1, step: 0.01,
      render: (get) => tipoLuz(get) === 'spot',
    },
    sombras: { value: LUZ_INICIAL.sombras, render: (get) => tipoLuz(get) !== 'ambient' },
    ajudante: { value: CONTROLES, label: 'ajudante', hint: 'Linhas de depuração da luz', render: (get) => tipoLuz(get) !== 'ambient' },
    'Copiar prompt': button(() => avisar(promptLuz(luzRef.current), 'da luz')),
  }));
  const luz = luzValores as unknown as ConfigLuz;
  luzRef.current = luz;

  // Cada tipo de luz tem uma escala de intensidade (ver config.ts).
  // Ao trocar o tipo, aplicamos um valor de partida que faça sentido.
  const tipoAnterior = useRef(luz.tipo);
  useEffect(() => {
    if (tipoAnterior.current !== luz.tipo) setLuz({ intensidade: INTENSIDADE_PADRAO[luz.tipo] });
    tipoAnterior.current = luz.tipo;
  }, [luz.tipo, setLuz]);

  /* ---------- Painel: Material ---------- */
  const tipoMat = (get: (k: string) => unknown) => get('Material.tipo') as TipoMaterial;
  const [matValores] = useControls('Material', () => ({
    tipo: {
      value: MATERIAL_INICIAL.tipo,
      options: { Standard: 'standard', Basic: 'basic', Phong: 'phong', Physical: 'physical', Toon: 'toon' },
    },
    alvo: {
      value: MATERIAL_INICIAL.alvo,
      options: { 'Objetos de estudo': 'objetos', 'Sala inteira': 'todos' } as Record<string, AlvoMaterial>,
    },
    cor: MATERIAL_INICIAL.cor,
    wireframe: MATERIAL_INICIAL.wireframe,
    flatShading: {
      value: MATERIAL_INICIAL.flatShading,
      hint: 'Mostra as faces planas da malha',
      render: (get) => tipoMat(get) !== 'basic',
    },
    roughness: {
      value: MATERIAL_INICIAL.roughness, min: 0, max: 1, step: 0.01,
      render: (get) => ['standard', 'physical'].includes(tipoMat(get)),
    },
    metalness: {
      value: MATERIAL_INICIAL.metalness, min: 0, max: 1, step: 0.01,
      render: (get) => ['standard', 'physical'].includes(tipoMat(get)),
    },
    clearcoat: {
      value: MATERIAL_INICIAL.clearcoat, min: 0, max: 1, step: 0.01,
      render: (get) => tipoMat(get) === 'physical',
    },
    clearcoatRoughness: {
      value: MATERIAL_INICIAL.clearcoatRoughness, min: 0, max: 1, step: 0.01, label: 'clearcoat rough.',
      render: (get) => tipoMat(get) === 'physical',
    },
    shininess: {
      value: MATERIAL_INICIAL.shininess, min: 0, max: 200, step: 1,
      render: (get) => tipoMat(get) === 'phong',
    },
    'Copiar prompt': button(() => avisar(promptMaterial(materialRef.current), 'do material')),
  }));
  const material = matValores as unknown as ConfigMaterial;
  materialRef.current = material;

  /* ---------- Painel: Cena ---------- */
  const cena = useControls('Cena', {
    preenchimento: {
      value: PREENCHIMENTO_INICIAL, min: 0, max: 1, step: 0.01,
      hint: 'Luz ambiente extra, separada da principal',
    },
    eixos: { value: false, hint: 'X vermelho, Y verde, Z azul' },
    corte: {
      value: CORTE_INICIAL, min: 0.3, max: 3.5, step: 0.05, label: 'altura do corte',
      hint: 'Fatia o modelo nesta altura (m) para ver dentro. 3.5 = sem corte',
      render: () => MODELO_GLB !== null,
    },
  });

  /* ---------- Modo da câmera ----------
   * 'trajeto' (padrão): o scroll da página leva a câmera pelas paradas.
   * 'orbita': mouse livre (OrbitControls). 'teclado': tecla C.
   */
  const [modo, setModo] = useState<ModoCamera>('trajeto');
  const alternar = (alvo: ModoCamera) => setModo((m) => (m === alvo ? 'orbita' : alvo));
  const modoRef = useRef(modo);
  modoRef.current = modo;
  const teclas = useRef(new Set<string>());
  const [pressionadas, setPressionadas] = useState<string[]>([]);

  useEffect(() => {
    const sincronizar = () => setPressionadas([...teclas.current]);

    const aoPressionar = (e: KeyboardEvent) => {
      // Na hero, os atalhos ficam desligados: a câmera só segue o scroll.
      if (!CONTROLES) return;
      if (digitando(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'KeyC' && !e.repeat) {
        setModo((m) => (m === 'teclado' ? 'orbita' : 'teclado'));
        return;
      }
      if (e.code === 'KeyT' && !e.repeat) {
        setModo((m) => (m === 'trajeto' ? 'orbita' : 'trajeto'));
        return;
      }
      if (e.code === 'Escape') setModo('orbita');
      if (TECLAS_CAMERA.has(e.code)) {
        // No modo teclado, as setas pilotam a câmera em vez de rolar a página.
        // (No trajeto elas rolam a página normalmente, e isso também anda.)
        if (e.code.startsWith('Arrow') && modoRef.current === 'teclado') e.preventDefault();
        teclas.current.add(e.code);
        sincronizar();
      }
    };
    const aoSoltar = (e: KeyboardEvent) => {
      teclas.current.delete(e.code);
      sincronizar();
    };
    // Se a janela perde o foco com uma tecla apertada, o keyup nunca chega.
    const aoPerderFoco = () => {
      teclas.current.clear();
      sincronizar();
    };

    window.addEventListener('keydown', aoPressionar);
    window.addEventListener('keyup', aoSoltar);
    window.addEventListener('blur', aoPerderFoco);
    return () => {
      window.removeEventListener('keydown', aoPressionar);
      window.removeEventListener('keyup', aoSoltar);
      window.removeEventListener('blur', aoPerderFoco);
    };
  }, []);

  return (
    <div className={`estudio ${modo === 'trajeto' ? 'is-trajeto' : ''}`}>
      {/* O leva continua calculando os valores (vindos de config.ts); só fica oculto. */}
      <Leva hidden={!CONTROLES} theme={temaLeva} titleBar={{ title: 'Controles', filter: false }} />

      {/* shadows liga o mapa de sombras do renderer; dpr limita a resolução em telas retina. */}
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: CAMERA_INICIAL.position, fov: CAMERA_INICIAL.fov, near: 0.1, far: 100 }}
      >
        <color attach="background" args={['#f5eee9']} />

        <ambientLight intensity={cena.preenchimento} />
        <LuzPrincipal luz={luz} />

        {/* O contexto entrega a configuração de material a todas as peças. */}
        <MaterialContext.Provider value={material}>
          <Suspense fallback={null}>
            <Cena modelo={MODELO_GLB} corte={cena.corte} />
          </Suspense>
        </MaterialContext.Provider>

        {cena.eixos && <axesHelper args={[2]} />}

        {/* makeDefault: registra em state.controls para o CameraTeclado achar. */}
        <OrbitControls makeDefault target={CAMERA_INICIAL.target} enableDamping />
        <CameraTeclado modo={modo} teclas={teclas} />
      </Canvas>

      {/* Painéis de estudo: só com ?controles na URL. */}
      {CONTROLES && (
        <>
          <HudInfo tipoLuz={luz.tipo} tipoMaterial={material.tipo} />
          <HudCamera
            ativo={modo === 'teclado'}
            trajeto={modo === 'trajeto'}
            pressionadas={pressionadas}
            aoAlternar={() => alternar('teclado')}
            aoCopiar={avisar}
          />
          <HudTrajeto ativo={modo === 'trajeto'} aoAlternar={() => alternar('trajeto')} />
          <Aviso texto={aviso} />
        </>
      )}
    </div>
  );
}
