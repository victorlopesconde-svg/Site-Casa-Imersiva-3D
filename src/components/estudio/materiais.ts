/**
 * MATERIAIS
 * ---------------------------------------------------------------
 * Fábrica que cria um material do three.js a partir do tipo escolhido
 * no painel, e um hook que mantém esse material atualizado.
 */
import { createContext, useContext, useEffect, useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { MATERIAL_INICIAL, type TipoMaterial } from './config';

export type ConfigMaterial = typeof MATERIAL_INICIAL;

/** Cria uma instância vazia do material. As propriedades vêm depois, em aplicarPropriedades. */
export function criarMaterial(tipo: TipoMaterial): THREE.Material {
  switch (tipo) {
    case 'basic':
      return new THREE.MeshBasicMaterial();
    case 'phong':
      return new THREE.MeshPhongMaterial();
    case 'physical':
      return new THREE.MeshPhysicalMaterial();
    case 'toon':
      return new THREE.MeshToonMaterial();
    case 'standard':
    default:
      return new THREE.MeshStandardMaterial();
  }
}

/**
 * Copia os valores do painel para o material.
 * Cada material só aceita algumas propriedades: o MeshBasicMaterial não tem
 * roughness, o Phong não tem metalness etc. Por isso testamos `'prop' in material`
 * antes de atribuir. É assim que dá para ver, no código, quais parâmetros
 * cada tipo realmente entende.
 */
export function aplicarPropriedades(
  material: THREE.Material,
  cfg: ConfigMaterial,
  cor: THREE.ColorRepresentation,
  mapa: THREE.Texture | null = null,
) {
  const m = material as THREE.Material & Record<string, unknown>;
  (m.color as THREE.Color | undefined)?.set(cor);
  if ('map' in m) m.map = mapa;
  if ('wireframe' in m) m.wireframe = cfg.wireframe;
  if ('roughness' in m) m.roughness = cfg.roughness;
  if ('metalness' in m) m.metalness = cfg.metalness;
  if ('clearcoat' in m) m.clearcoat = cfg.clearcoat;
  if ('clearcoatRoughness' in m) m.clearcoatRoughness = cfg.clearcoatRoughness;
  if ('shininess' in m) m.shininess = cfg.shininess;
  if ('flatShading' in m && m.flatShading !== cfg.flatShading) {
    m.flatShading = cfg.flatShading;
    // flatShading muda o shader compilado, então o three precisa recompilar.
    m.needsUpdate = true;
  }
}

/* ---------- Contexto ----------
 * As peças da cena leem a configuração daqui, sem precisar receber props.
 */
export const MaterialContext = createContext<ConfigMaterial>(MATERIAL_INICIAL);

/**
 * Devolve o material de uma peça.
 *  - Peça de estudo: sempre usa o tipo e a cor do painel.
 *  - Peça da sala: mantém um Standard fosco com a própria cor, a menos
 *    que o alvo seja "todos"; aí troca de tipo mas preserva a cor original.
 */
export function useMaterialPeca(corBase: string, estudo: boolean) {
  const cfg = useContext(MaterialContext);
  const segue = estudo || cfg.alvo === 'todos';
  const tipo: TipoMaterial = segue ? cfg.tipo : 'standard';

  // Só criamos um material novo quando o TIPO muda. Sliders apenas
  // alteram propriedades da instância existente (bem mais leve).
  const material = useMemo(() => criarMaterial(tipo), [tipo]);
  useEffect(() => () => material.dispose(), [material]);

  useLayoutEffect(() => {
    if (segue) {
      aplicarPropriedades(material, cfg, estudo ? cfg.cor : corBase);
    } else {
      aplicarPropriedades(
        material,
        { ...MATERIAL_INICIAL, roughness: 0.85, metalness: 0, wireframe: false, flatShading: false },
        corBase,
      );
    }
  }, [material, cfg, segue, estudo, corBase]);

  return material;
}
