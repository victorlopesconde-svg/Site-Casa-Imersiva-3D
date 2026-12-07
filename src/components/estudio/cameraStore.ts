/**
 * ESTADO DA CÂMERA FORA DO CANVAS
 * ---------------------------------------------------------------
 * A câmera vive dentro do <Canvas> (mundo do React Three Fiber), mas o HUD
 * é HTML comum, fora dele. Este mini-store faz a ponte: o Canvas publica
 * a posição algumas vezes por segundo e o HUD se inscreve para ler.
 * (Atualizar estado React a cada frame, 60x/s, seria desperdício.)
 */
import { useSyncExternalStore } from 'react';
import { CAMERA_INICIAL, type Vec3 } from './config';

export type EstadoCamera = {
  position: Vec3;
  target: Vec3;
  /** Rotação resultante (Euler XYZ), em graus. É consequência de position + target. */
  rotacao: Vec3;
  fov: number;
};

let estado: EstadoCamera = {
  position: CAMERA_INICIAL.position,
  target: CAMERA_INICIAL.target,
  rotacao: [0, 0, 0],
  fov: CAMERA_INICIAL.fov,
};
const ouvintes = new Set<() => void>();

/** Função de reset registrada pelo componente dentro do Canvas. */
let resetar: (() => void) | null = null;

export const cameraStore = {
  get: () => estado,
  set(novo: EstadoCamera) {
    estado = novo;
    ouvintes.forEach((fn) => fn());
  },
  subscribe(fn: () => void) {
    ouvintes.add(fn);
    return () => ouvintes.delete(fn);
  },
  registrarReset(fn: (() => void) | null) {
    resetar = fn;
  },
  resetar: () => resetar?.(),
};

export function useEstadoCamera() {
  return useSyncExternalStore(cameraStore.subscribe, cameraStore.get, cameraStore.get);
}
