/**
 * CONTROLE DA CÂMERA: ÓRBITA, TECLADO E TRAJETO
 * ---------------------------------------------------------------
 * Fica dentro do <Canvas>. Três modos, um de cada vez:
 *  - 'orbita':  o OrbitControls (mouse) manda na câmera.
 *  - 'teclado': tecla C; move câmera e alvo pelas teclas.
 *  - 'trajeto': a rolagem da página leva a câmera pelas paradas de config.ts.
 *
 * Ideia central: guardamos um ALVO (o ponto para onde a câmera olha).
 * Andar move câmera e alvo juntos, então a direção do olhar não muda.
 * Girar move só o alvo em volta da câmera.
 * Ao voltar para 'orbita', entregamos esse alvo ao OrbitControls para ele
 * continuar orbitando exatamente a partir de onde paramos.
 *
 * Em todos os modos, publica position/target no cameraStore para o HUD.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  CAMERA_INICIAL,
  SUAVIDADE_SCROLL,
  TEMPO_MINIMO_POR_TRECHO,
  TRAJETO,
  VELOCIDADE_CAMERA,
  VELOCIDADE_GIRO,
  type Vec3,
} from './config';
import { cameraStore } from './cameraStore';
import { aplicarPausas, lerProgresso, poseNoTrajeto } from './trajeto';

export type ModoCamera = 'orbita' | 'teclado' | 'trajeto';

type Props = {
  modo: ModoCamera;
  /** Conjunto de teclas pressionadas (KeyboardEvent.code), mantido pelo componente pai. */
  teclas: RefObject<Set<string>>;
};

const CIMA = new THREE.Vector3(0, 1, 0);
const arred = (v: THREE.Vector3 | THREE.Euler, graus = false): Vec3 => {
  const f = (n: number) => Math.round((graus ? THREE.MathUtils.radToDeg(n) : n) * 100) / 100;
  return [f(v.x), f(v.y), f(v.z)];
};

/** Duração (s) da transição ao entrar no trajeto vindo de outro modo. */
const DURACAO_ENTRADA = 1.2;

export function CameraTeclado({ modo, teclas }: Props) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  // makeDefault no <OrbitControls> o registra aqui, em state.controls.
  const controles = useThree((s) => s.controls) as OrbitControlsImpl | null;

  const alvo = useRef(new THREE.Vector3(...CAMERA_INICIAL.target));
  const ultimoEnvio = useRef(0);
  const modoRef = useRef(modo);
  modoRef.current = modo;

  // Vetores reaproveitados a cada frame (evita criar lixo para o garbage collector).
  const frente = useRef(new THREE.Vector3());
  const lado = useRef(new THREE.Vector3());
  const passo = useRef(new THREE.Vector3());
  const posTrajeto = useRef(new THREE.Vector3());
  const alvoTrajeto = useRef(new THREE.Vector3());

  /* Estado do trajeto: progresso suavizado e transição de entrada. */
  const progresso = useRef(lerProgresso());
  const entrada = useRef({ t: 1, pos: new THREE.Vector3(), alvo: new THREE.Vector3() });

  /* Troca de modo: só a órbita usa o mouse; os outros desligam o OrbitControls. */
  useEffect(() => {
    if (!controles) return;
    if (modo === 'orbita') {
      controles.target.copy(alvo.current);
      controles.enabled = true;
      controles.update();
      return;
    }
    controles.enabled = false; // evita que mouse e teclado/scroll briguem pela câmera
    if (modo === 'trajeto') {
      // Parte da pose atual e desliza até o trajeto, em vez de pular.
      entrada.current.t = 0;
      entrada.current.pos.copy(camera.position);
      entrada.current.alvo.copy(alvo.current);
      progresso.current = lerProgresso();
    }
  }, [modo, controles, camera]);

  /* Reset: no trajeto, volta ao topo da página; nos outros, aos valores de config.ts. */
  useEffect(() => {
    cameraStore.registrarReset(() => {
      if (modoRef.current === 'trajeto') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      camera.position.set(...CAMERA_INICIAL.position);
      alvo.current.set(...CAMERA_INICIAL.target);
      camera.lookAt(alvo.current);
      if (controles) {
        controles.target.copy(alvo.current);
        controles.update();
      }
    });
    return () => cameraStore.registrarReset(null);
  }, [camera, controles]);

  useFrame((_, delta) => {
    const t = teclas.current;

    if (modo === 'trajeto') {
      // Persegue a rolagem com atraso suave.
      // 1. Suavização: anda uma fração da distância até a rolagem a cada
      //    frame. 1 - e^(-k·dt) deixa o efeito igual a 60 Hz ou 120 Hz.
      const falta = lerProgresso() - progresso.current;
      let passoScroll = falta * (1 - Math.exp(-SUAVIDADE_SCROLL * delta));

      // 2. Limite de velocidade: no máximo 1 trecho a cada
      //    TEMPO_MINIMO_POR_TRECHO segundos. Se a câmera ficou mais de
      //    1,5 trecho para trás (um salto), o limite fica 4x mais folgado.
      const umTrecho = 1 / (TRAJETO.length - 1);
      const salto = Math.abs(falta) > 1.5 * umTrecho ? 4 : 1;
      const maximo = (umTrecho / TEMPO_MINIMO_POR_TRECHO) * salto * delta;
      passoScroll = THREE.MathUtils.clamp(passoScroll, -maximo, maximo);

      progresso.current += passoScroll;
      poseNoTrajeto(aplicarPausas(progresso.current), posTrajeto.current, alvoTrajeto.current);

      // Transição de entrada: mistura a pose antiga com a do trajeto.
      const e = entrada.current;
      if (e.t < 1) {
        e.t = Math.min(1, e.t + delta / DURACAO_ENTRADA);
        const w = THREE.MathUtils.smootherstep(e.t, 0, 1);
        posTrajeto.current.lerpVectors(e.pos, posTrajeto.current, w);
        alvoTrajeto.current.lerpVectors(e.alvo, alvoTrajeto.current, w);
      }

      camera.position.copy(posTrajeto.current);
      alvo.current.copy(alvoTrajeto.current);
      camera.lookAt(alvo.current);
    }

    if (modo === 'teclado' && t.size > 0) {
      const rapido = t.has('ShiftLeft') || t.has('ShiftRight') ? 3 : 1;
      const dist = VELOCIDADE_CAMERA * rapido * delta; // metros neste frame
      const giro = THREE.MathUtils.degToRad(VELOCIDADE_GIRO) * delta;

      // "frente" = direção do olhar; "lado" = perpendicular, sempre na horizontal.
      frente.current.subVectors(alvo.current, camera.position).normalize();
      lado.current.crossVectors(frente.current, CIMA).normalize();
      passo.current.set(0, 0, 0);

      // DOLLY: anda na direção do olhar (o "zoom" físico, a lente não muda).
      if (t.has('KeyW') || t.has('ArrowUp')) passo.current.addScaledVector(frente.current, dist);
      if (t.has('KeyS') || t.has('ArrowDown')) passo.current.addScaledVector(frente.current, -dist);
      // TRUCK: anda para os lados.
      if (t.has('KeyD') || t.has('ArrowRight')) passo.current.addScaledVector(lado.current, dist);
      if (t.has('KeyA') || t.has('ArrowLeft')) passo.current.addScaledVector(lado.current, -dist);
      // PEDESTAL: sobe e desce em linha reta.
      if (t.has('KeyE')) passo.current.addScaledVector(CIMA, dist);
      if (t.has('KeyQ')) passo.current.addScaledVector(CIMA, -dist);

      camera.position.add(passo.current);
      alvo.current.add(passo.current);

      // PAN e TILT: giram só o alvo em volta da câmera.
      const olhar = alvo.current.clone().sub(camera.position);
      if (t.has('KeyJ')) olhar.applyAxisAngle(CIMA, giro);
      if (t.has('KeyL')) olhar.applyAxisAngle(CIMA, -giro);
      const inclinacao = Math.asin(THREE.MathUtils.clamp(olhar.clone().normalize().y, -1, 1));
      // Limitamos a ±80° para não virar de ponta-cabeça.
      if (t.has('KeyI') && inclinacao < 1.4) olhar.applyAxisAngle(lado.current, giro);
      if (t.has('KeyK') && inclinacao > -1.4) olhar.applyAxisAngle(lado.current, -giro);
      alvo.current.copy(camera.position).add(olhar);

      camera.lookAt(alvo.current);
    }

    // Na órbita, quem manda é o OrbitControls: lemos o alvo dele.
    if (modo === 'orbita' && controles) alvo.current.copy(controles.target);

    // Publica ~10x por segundo para o HUD.
    const agora = performance.now();
    if (agora - ultimoEnvio.current > 100) {
      ultimoEnvio.current = agora;
      cameraStore.set({
        position: arred(camera.position),
        target: arred(alvo.current),
        rotacao: arred(camera.rotation, true),
        fov: camera.fov,
      });
    }
  });

  return null;
}
