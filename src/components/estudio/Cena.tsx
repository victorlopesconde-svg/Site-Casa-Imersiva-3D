/**
 * CENA
 * ---------------------------------------------------------------
 * Uma sala de estar em corte (estilo "casa de bonecas", sem duas paredes
 * para a câmera enxergar dentro), montada só com formas básicas.
 * Se MODELO_GLB estiver definido em config.ts, carrega o .glb no lugar.
 *
 * Todas as peças passam por <Peca>, que busca o material no contexto.
 * Peças com `estudo` seguem sempre o seletor de material; as demais só
 * quando o alvo é "todos".
 */
import { useGLTF } from '@react-three/drei';
import { useThree, type ThreeElements } from '@react-three/fiber';
import { useContext, useEffect, useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import { aplicarPropriedades, criarMaterial, MaterialContext, useMaterialPeca } from './materiais';

type PecaProps = ThreeElements['mesh'] & {
  /** Cor própria da peça. Peças de estudo ignoram e usam a cor do painel. */
  cor?: string;
  estudo?: boolean;
  children: ReactNode; // a geometria
};

/** Uma malha da cena: geometria (children) + material controlado pelo painel. */
function Peca({ cor = '#ffffff', estudo = false, children, ...props }: PecaProps) {
  const material = useMaterialPeca(cor, estudo);
  return (
    // castShadow: projeta sombra; receiveShadow: recebe sombra de outras peças.
    <mesh castShadow receiveShadow material={material} {...props}>
      {children}
    </mesh>
  );
}

/* Paleta da sala, tirada do design system (tokens.css). */
const COR = {
  piso: '#c9b79c',
  parede: '#f5eee9',
  rodape: '#e3e1d4',
  tapete: '#a5a593',
  sofa: '#788843',
  almofada: '#e3e1d4',
  madeira: '#8a6a4a',
  metal: '#373f1d',
  cupula: '#fbf8f6',
  livros: ['#5c6e21', '#00443b', '#8f8500', '#c9b79c'],
};

const PE_DIREITO = 2.8; // altura das paredes, em metros

function Sala() {
  return (
    <group>
      {/* Piso 8 × 6 m. Plano nasce em pé (XY), por isso giramos -90° em X. */}
      <Peca cor={COR.piso} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[8, 6]} />
      </Peca>

      {/* Paredes: fundo e esquerda */}
      <Peca cor={COR.parede} position={[0, PE_DIREITO / 2, -3]}>
        <boxGeometry args={[8, PE_DIREITO, 0.1]} />
      </Peca>
      <Peca cor={COR.parede} position={[-4, PE_DIREITO / 2, 0]}>
        <boxGeometry args={[0.1, PE_DIREITO, 6]} />
      </Peca>
      <Peca cor={COR.rodape} position={[0, 0.05, -2.93]}>
        <boxGeometry args={[8, 0.1, 0.04]} />
      </Peca>

      {/* Tapete */}
      <Peca cor={COR.tapete} position={[0, 0.01, -0.6]}>
        <boxGeometry args={[3.2, 0.02, 2.2]} />
      </Peca>

      {/* Sofá: base, encosto e braços */}
      <group position={[0, 0, -2.35]}>
        <Peca cor={COR.sofa} position={[0, 0.22, 0]}>
          <boxGeometry args={[2.4, 0.44, 0.9]} />
        </Peca>
        <Peca cor={COR.sofa} position={[0, 0.6, -0.33]}>
          <boxGeometry args={[2.4, 0.5, 0.24]} />
        </Peca>
        <Peca cor={COR.sofa} position={[-1.12, 0.36, 0.02]}>
          <boxGeometry args={[0.18, 0.3, 0.86]} />
        </Peca>
        <Peca cor={COR.sofa} position={[1.12, 0.36, 0.02]}>
          <boxGeometry args={[0.18, 0.3, 0.86]} />
        </Peca>
        <Peca cor={COR.almofada} position={[-0.55, 0.6, -0.12]} rotation-x={-0.2}>
          <boxGeometry args={[0.45, 0.4, 0.14]} />
        </Peca>
      </group>

      {/* Mesa de centro: tampo + 4 pés */}
      <group position={[0, 0, -0.6]}>
        <Peca cor={COR.madeira} position={[0, 0.4, 0]}>
          <boxGeometry args={[1.2, 0.05, 0.65]} />
        </Peca>
        {[
          [-0.55, -0.28],
          [0.55, -0.28],
          [-0.55, 0.28],
          [0.55, 0.28],
        ].map(([x, z]) => (
          <Peca key={`${x}${z}`} cor={COR.metal} position={[x, 0.19, z]}>
            <cylinderGeometry args={[0.02, 0.02, 0.38, 8]} />
          </Peca>
        ))}
      </group>

      {/* Estante na parede esquerda, com livros */}
      <group position={[-3.75, 0, 0.4]}>
        {[0.02, 0.6, 1.2, 1.8].map((y) => (
          <Peca key={y} cor={COR.madeira} position={[0, y + 0.02, 0]}>
            <boxGeometry args={[0.4, 0.04, 1.6]} />
          </Peca>
        ))}
        {[0.62, 1.22].flatMap((y, linha) =>
          COR.livros.map((cor, i) => (
            <Peca
              key={`${y}-${i}`}
              cor={cor}
              position={[0, y + 0.04 + 0.15, -0.6 + i * 0.13 + linha * 0.5]}
            >
              <boxGeometry args={[0.28, 0.3, 0.1]} />
            </Peca>
          )),
        )}
      </group>

      {/* Luminária de piso (só decorativa, não emite luz) */}
      <group position={[1.7, 0, -2.4]}>
        <Peca cor={COR.metal} position={[0, 0.75, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 1.5, 8]} />
        </Peca>
        <Peca cor={COR.cupula} position={[0, 1.55, 0]}>
          <cylinderGeometry args={[0.12, 0.22, 0.3, 24, 1, true]} />
        </Peca>
      </group>

      {/* Quadro na parede do fundo */}
      <Peca cor={COR.metal} position={[0, 1.75, -2.94]}>
        <boxGeometry args={[1.3, 0.8, 0.03]} />
      </Peca>
    </group>
  );
}

/** Perfil (meia-silhueta) do vaso. Fica fora do componente para não recriar a geometria a cada render. */
const PERFIL_VASO = [
  new THREE.Vector2(0, 0),
  new THREE.Vector2(0.08, 0),
  new THREE.Vector2(0.12, 0.08),
  new THREE.Vector2(0.06, 0.28),
  new THREE.Vector2(0.07, 0.32),
];

/**
 * Objetos de estudo: superfícies curvas mostram muito melhor a diferença
 * entre os materiais (reflexo, rugosidade, faixas do toon) do que caixas.
 * As posições mudam conforme a cena: na sala procedural ou no apartamento .glb.
 */
const POSICOES = {
  sala: { pedestal: [2, 0, 0.6], no: [-0.25, 0.62, -0.6], vaso: [0.35, 0.425, -0.6] },
  // Apartamento: pedestal no tapete do escritório (aparece nas paradas 3 e 4); nó e vaso sobre a mesa.
  modelo: { pedestal: [1.75, 0, -0.6], no: [-3.55, 0.92, 0.05], vaso: [-4.1, 0.77, 0.05] },
} as const;

function ObjetosDeEstudo({ layout }: { layout: keyof typeof POSICOES }) {
  const p = POSICOES[layout];
  const [px, , pz] = p.pedestal;
  return (
    <group>
      {/* Esfera num pedestal */}
      <Peca cor={COR.cupula} position={[px, 0.45, pz]}>
        <boxGeometry args={[0.6, 0.9, 0.6]} />
      </Peca>
      <Peca estudo position={[px, 1.35, pz]}>
        <sphereGeometry args={[0.45, 64, 64]} />
      </Peca>

      {/* Nó */}
      <Peca estudo position={p.no}>
        <torusKnotGeometry args={[0.12, 0.045, 160, 24]} />
      </Peca>

      {/* Vaso, feito por revolução de um perfil (LatheGeometry) */}
      <Peca estudo position={p.vaso}>
        <latheGeometry args={[PERFIL_VASO, 48]} />
      </Peca>
    </group>
  );
}

/**
 * Modelo .glb externo. Percorre todas as malhas e, quando o alvo é "todos",
 * troca o material de cada uma preservando a cor e a textura (map) originais.
 */
function ModeloGLB({ url, corte }: { url: string; corte: number }) {
  // O .glb foi comprimido com Draco (npm run modelo:otimizar). O segundo
  // argumento aponta para o decodificador servido de /public/draco, em vez da CDN.
  const { scene } = useGLTF(url, DRACO);
  const cfg = useContext(MaterialContext);
  const gl = useThree((s) => s.gl);

  /*
   * PLANO DE CORTE (clipping plane)
   * O apartamento é fechado: tem teto. Para enxergar dentro, "fatiamos" o
   * modelo numa altura, como numa planta humanizada. Um Plane com normal
   * (0, -1, 0) e constante h mantém só o que está ABAIXO de y = h.
   * Ele é aplicado por material (localClipping), então bulbo da luz,
   * ajudantes e objetos de estudo não são cortados.
   */
  const plano = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), corte), []);
  plano.constant = corte;
  useEffect(() => {
    gl.localClippingEnabled = true;
  }, [gl]);

  // Centraliza o modelo na origem (X/Z) e apoia o piso em Y = 0, para que
  // luz e câmera, que miram (0, 0, 0), apontem para o meio do apartamento.
  const deslocamento = useMemo(() => {
    const caixa = new THREE.Box3().setFromObject(scene);
    const centro = caixa.getCenter(new THREE.Vector3());
    return [-centro.x, -caixa.min.y, -centro.z] as const;
  }, [scene]);

  // Guarda os materiais originais para poder restaurá-los.
  const originais = useMemo(() => {
    const mapa = new Map<THREE.Mesh, THREE.Material>();
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const malha = o as THREE.Mesh;
        malha.castShadow = malha.receiveShadow = true;
        // O gltf-transform juntou malhas (join) e criou instâncias (instance).
        // As esferas envolventes que o three usa para descartar o que está
        // fora da tela (frustum culling) ficam erradas, e cômodos inteiros
        // sumiam em certos ângulos. Recalculamos a partir da geometria real.
        malha.geometry.computeBoundingSphere();
        if ((malha as THREE.InstancedMesh).isInstancedMesh) (malha as THREE.InstancedMesh).computeBoundingSphere();
        const material = Array.isArray(malha.material) ? malha.material[0] : malha.material;
        cortar(material, plano);
        mapa.set(malha, material);
      }
    });
    return mapa;
  }, [scene, plano]);

  useEffect(() => {
    const criados: THREE.Material[] = [];
    originais.forEach((orig, malha) => {
      if (cfg.alvo !== 'todos') {
        malha.material = orig;
        return;
      }
      const o = orig as THREE.MeshStandardMaterial;
      const novo = criarMaterial(cfg.tipo);
      aplicarPropriedades(novo, cfg, o.color ?? '#ffffff', o.map ?? null);
      // Transparência: vidros (janelas, o vidro na frente dos quadros) virariam
      // placas brancas opacas se não herdassem opacity/transparent.
      novo.transparent = orig.transparent;
      novo.opacity = orig.opacity;
      novo.alphaTest = orig.alphaTest;
      novo.depthWrite = orig.depthWrite;
      // Telas e lâmpadas do modelo usam brilho próprio (emissive).
      // O MeshBasicMaterial não tem emissive (ele já ignora luz), então o teste 'in' pula.
      if ('emissive' in novo && o.emissive) {
        const e = novo as THREE.MeshStandardMaterial;
        e.emissive.copy(o.emissive);
        e.emissiveMap = o.emissiveMap;
        e.emissiveIntensity = o.emissiveIntensity;
      }
      cortar(novo, plano);
      malha.material = novo;
      criados.push(novo);
    });
    return () => criados.forEach((m) => m.dispose());
  }, [cfg, originais, plano]);

  return <primitive object={scene} position={deslocamento} />;
}

const DRACO = '/draco/';

/**
 * Liga o plano de corte num material.
 * clipShadows: a parte cortada (o teto) também deixa de projetar sombra;
 * sem isso o teto invisível continuaria bloqueando a luz vinda de cima.
 */
function cortar(material: THREE.Material, plano: THREE.Plane) {
  material.clippingPlanes = [plano];
  material.clipShadows = true;
  // A face interna das paredes cortadas fica visível de cima.
  material.side = THREE.DoubleSide;
}

export function Cena({ modelo, corte }: { modelo: string | null; corte: number }) {
  return (
    <>
      {modelo ? <ModeloGLB url={modelo} corte={corte} /> : <Sala />}
      <ObjetosDeEstudo layout={modelo ? 'modelo' : 'sala'} />
    </>
  );
}
