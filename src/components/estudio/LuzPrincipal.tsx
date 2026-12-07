/**
 * LUZ PRINCIPAL
 * ---------------------------------------------------------------
 * Renderiza um dos quatro tipos de luz do three.js conforme o painel.
 * Cada tipo é um componente separado porque cada classe aceita
 * propriedades diferentes (ex.: só a SpotLight tem angle e penumbra).
 */
import { useHelper } from '@react-three/drei';
import { useRef } from 'react';
import * as THREE from 'three';
import type { LUZ_INICIAL } from './config';

export type ConfigLuz = typeof LUZ_INICIAL & { ajudante: boolean };

type Props = { luz: ConfigLuz };

/** Bolinha que marca onde a luz está. Usa MeshBasicMaterial para não ser afetada por luz nenhuma. */
function Bulbo({ luz }: Props) {
  const { x, y, z } = luz.posicao;
  return (
    <mesh position={[x, y, z]}>
      <sphereGeometry args={[0.08, 16, 16]} />
      <meshBasicMaterial color={luz.cor} />
    </mesh>
  );
}

/**
 * Configuração de sombra comum.
 * mapSize: resolução da textura de sombra (maior = mais nítida e mais pesada).
 * bias: pequeno deslocamento que evita "acne" (listras) na superfície.
 */
const SOMBRA = { 'shadow-mapSize': [2048, 2048], 'shadow-bias': -0.0005 } as const;

function Direcional({ luz }: Props) {
  const ref = useRef<THREE.DirectionalLight>(null!);
  // useHelper desenha linhas de depuração. Passar `false` remove o ajudante.
  useHelper(luz.ajudante && ref, THREE.DirectionalLightHelper, 0.6);
  const { x, y, z } = luz.posicao;
  return (
    <directionalLight
      ref={ref}
      color={luz.cor}
      intensity={luz.intensidade}
      position={[x, y, z]}
      castShadow={luz.sombras}
      {...SOMBRA}
      // A sombra da DirectionalLight é calculada por uma câmera ortográfica:
      // esta caixa precisa cobrir o apartamento (~21 × 6 m), senão a sombra é cortada.
      shadow-camera-left={-13}
      shadow-camera-right={13}
      shadow-camera-top={13}
      shadow-camera-bottom={-13}
      shadow-camera-far={30}
    />
  );
}

function Pontual({ luz }: Props) {
  const ref = useRef<THREE.PointLight>(null!);
  useHelper(luz.ajudante && ref, THREE.PointLightHelper, 0.3);
  const { x, y, z } = luz.posicao;
  return (
    <pointLight
      ref={ref}
      color={luz.cor}
      intensity={luz.intensidade}
      position={[x, y, z]}
      distance={luz.distancia}
      decay={luz.decay}
      castShadow={luz.sombras}
      {...SOMBRA}
    />
  );
}

function Spot({ luz }: Props) {
  const ref = useRef<THREE.SpotLight>(null!);
  useHelper(luz.ajudante && ref, THREE.SpotLightHelper);
  const { x, y, z } = luz.posicao;
  return (
    <spotLight
      ref={ref}
      color={luz.cor}
      intensity={luz.intensidade}
      position={[x, y, z]}
      distance={luz.distancia}
      decay={luz.decay}
      angle={luz.angulo}
      penumbra={luz.penumbra}
      castShadow={luz.sombras}
      {...SOMBRA}
    />
  );
}

export function LuzPrincipal({ luz }: Props) {
  // Directional e Spot miram, por padrão, a origem (0, 0, 0): o centro da sala.
  switch (luz.tipo) {
    case 'ambient':
      // Ambient não tem posição, direção nem sombra: só cor e intensidade.
      return <ambientLight color={luz.cor} intensity={luz.intensidade} />;
    case 'directional':
      return (
        <>
          <Direcional luz={luz} />
          <Bulbo luz={luz} />
        </>
      );
    case 'point':
      return (
        <>
          <Pontual luz={luz} />
          <Bulbo luz={luz} />
        </>
      );
    case 'spot':
      return (
        <>
          <Spot luz={luz} />
          <Bulbo luz={luz} />
        </>
      );
  }
}
