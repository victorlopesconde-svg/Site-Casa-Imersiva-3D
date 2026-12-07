/**
 * PROMPTS PARA A IA
 * ---------------------------------------------------------------
 * Montam, a partir do estado ATUAL, um texto pedindo para a IA gravar
 * esses valores como padrão em config.ts. Nada aqui é texto fixo.
 */
import type { EstadoCamera } from './cameraStore';
import type { ConfigLuz } from './LuzPrincipal';
import type { ConfigMaterial } from './materiais';
import { SOBRE_LUZ, SOBRE_MATERIAL } from './textos';

const ARQUIVO = 'src/components/estudio/config.ts';
const n = (v: number) => Number(v.toFixed(2));
const vec = (v: readonly number[]) => `[${v.map(n).join(', ')}]`;

export function promptCamera(c: EstadoCamera) {
  return [
    `Ajuste o código para usar a câmera com position=${vec(c.position)} e target=${vec(c.target)} como valores iniciais da cena.`,
    `Mantenha fov=${n(c.fov)}. (Rotação resultante, só para referência: ${vec(c.rotacao)} graus, Euler XYZ.)`,
    `Os valores ficam em ${ARQUIVO}, na constante CAMERA_INICIAL.`,
  ].join('\n');
}

export function promptLuz(l: ConfigLuz) {
  const { x, y, z } = l.posicao;
  // Só listamos os parâmetros que existem no tipo escolhido.
  const params = [`tipo='${l.tipo}' (${SOBRE_LUZ[l.tipo].nome})`, `cor='${l.cor}'`, `intensidade=${n(l.intensidade)}`];
  if (l.tipo !== 'ambient') params.push(`posicao={ x: ${n(x)}, y: ${n(y)}, z: ${n(z)} }`, `sombras=${l.sombras}`);
  if (l.tipo === 'point' || l.tipo === 'spot') params.push(`distancia=${n(l.distancia)}`, `decay=${n(l.decay)}`);
  if (l.tipo === 'spot') {
    params.push(`angulo=${n(l.angulo)} rad (${n((l.angulo * 180) / Math.PI)}°)`, `penumbra=${n(l.penumbra)}`);
  }
  return [
    'Ajuste o código para usar estes valores como padrão da luz principal da cena:',
    ...params.map((p) => `- ${p}`),
    `Os valores ficam em ${ARQUIVO}, na constante LUZ_INICIAL.`,
  ].join('\n');
}

export function promptMaterial(m: ConfigMaterial) {
  const params = [
    `tipo='${m.tipo}' (${SOBRE_MATERIAL[m.tipo].nome})`,
    `alvo='${m.alvo}'`,
    `cor='${m.cor}'`,
    `wireframe=${m.wireframe}`,
  ];
  if (m.tipo !== 'basic') params.push(`flatShading=${m.flatShading}`);
  if (m.tipo === 'standard' || m.tipo === 'physical') params.push(`roughness=${n(m.roughness)}`, `metalness=${n(m.metalness)}`);
  if (m.tipo === 'physical') params.push(`clearcoat=${n(m.clearcoat)}`, `clearcoatRoughness=${n(m.clearcoatRoughness)}`);
  if (m.tipo === 'phong') params.push(`shininess=${n(m.shininess)}`);
  return [
    'Ajuste o código para usar este material como padrão dos objetos de estudo:',
    ...params.map((p) => `- ${p}`),
    `Os valores ficam em ${ARQUIVO}, na constante MATERIAL_INICIAL.`,
  ].join('\n');
}

/** Copia para a área de transferência. navigator.clipboard exige HTTPS ou localhost. */
export async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}
