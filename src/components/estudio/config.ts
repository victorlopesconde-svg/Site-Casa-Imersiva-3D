/**
 * VALORES INICIAIS DO ESTÚDIO
 * ---------------------------------------------------------------
 * Tudo que a cena usa ao carregar fica aqui. Os botões "Copiar prompt"
 * geram um texto pedindo para a IA trocar estes valores, então mantenha
 * os nomes das constantes estáveis.
 */

export type Vec3 = [number, number, number];

/* ---------- Câmera ---------- */
export const CAMERA_INICIAL = {
  /** Onde a câmera está no espaço (metros). */
  position: [9.19, 1.45, 2.13] as Vec3,
  /** Para onde ela olha. O OrbitControls gira em torno deste ponto. */
  target: [1.57, 1.18, 2.05] as Vec3,
  /** Campo de visão vertical em graus. Menor = "teleobjetiva", maior = "grande-angular". */
  fov: 45,
};

/* ---------- Trajeto (scroll) ----------
 * Paradas da câmera, na ordem em que aparecem ao rolar a página para baixo.
 * Cada uma veio de um "Copiar prompt" da câmera. A primeira é igual a
 * CAMERA_INICIAL. Dê um `nome` a cada parada para ele aparecer no HUD.
 */
export type Parada = {
  nome?: string;
  position: Vec3;
  target: Vec3;
  /**
   * Passagens: pontos por onde a câmera passa ANTES de chegar a esta parada,
   * na altura dos olhos. Ficam nas portas e corredores para o caminho não
   * atravessar paredes. Nelas a câmera olha para onde está andando.
   * Coordenadas lidas na planta (vista de cima, grade de 1 m).
   */
  antes?: Vec3[];
  /**
   * Para onde a câmera olha no trecho que CHEGA a esta parada:
   *  - 'caminho' (padrão): olha o caminho à frente, como quem anda.
   *  - 'vista': gira suavemente da vista da parada anterior para a desta,
   *    mesmo andando de lado. Bom quando você chega de costas para a vista.
   */
  olhar?: 'caminho' | 'vista';
};

export const TRAJETO: Parada[] = [
  // 1. Corredor, olhando para a sala
  { position: [9.19, 1.45, 2.13], target: [1.57, 1.18, 2.05] },
  // 2. Quarto: entra pela porta do corredor (x ≈ 6.5)
  {
    position: [6.15, 1.34, -2.69],
    target: [12.93, 0.53, 0.7],
    antes: [[7.4, 1.4, 2.0], [6.5, 1.4, 1.15], [6.3, 1.4, -0.9]],
  },
  // 3. Corredor, olhando o escritório pela abertura: sai do quarto pela mesma porta
  {
    position: [0.74, 1.15, 1.99],
    target: [0.8, 1.4, -5.63],
    antes: [[6.3, 1.4, -0.9], [6.5, 1.4, 1.15], [5.3, 1.4, 2.05], [2.2, 1.3, 2.1]],
  },
  // 4. Escritório: atravessa a abertura (sem paredes no meio)
  { position: [-0.6, 1.48, 0.34], target: [5.08, 0.69, -4.7], olhar: 'vista' },
  // 5. Fim do corredor: contorna a ponta da parede (x ≈ -2.4) pelo lado da mesa de jantar
  {
    position: [-2.5, 1.25, 2.53],
    target: [-9.93, 1.8, 0.88],
    antes: [[-1.6, 1.4, 0.45], [-3.4, 1.35, 1.0]],
    olhar: 'vista',
  },
  // 6. Sala de estar, junto às janelas: passa entre a mesa e o sofá
  {
    position: [-9.63, 1.67, -1.87],
    target: [-5.88, 0.87, 4.73],
    antes: [[-5.0, 1.4, 1.4], [-8.0, 1.5, -1.35]],
  },
  // 7. Entre a sala e a cozinha, olhando a mesa de jantar
  {
    position: [-4.65, 1.55, 2.64],
    target: [-2, 0.74, -4.47],
    antes: [[-7.6, 1.55, -1.2], [-5.6, 1.5, 1.3]],
    olhar: 'vista',
  },
];

/**
 * Quanto rolar (em alturas de tela) para ir de uma parada à próxima.
 * Maior = cada giro da roda do mouse anda menos (passeio mais lento).
 */
export const ROLAGEM_POR_TRECHO = 2.5;
/**
 * Suavidade com que a câmera alcança a rolagem. Menor = mais "flutuante":
 * ela continua deslizando depois que o scroll para. Valores entre 0.8 e 4.
 */
export const SUAVIDADE_SCROLL = 1.2;
/**
 * Limite de velocidade: mesmo com um scroll forte, a câmera leva pelo menos
 * este tempo (em segundos) para ir de uma parada à próxima. Em saltos longos
 * (clicar num ponto distante do HUD, tecla End) o limite é afrouxado.
 */
export const TEMPO_MINIMO_POR_TRECHO = 6;
/**
 * Fração de cada trecho em que a câmera fica parada no local (0 = movimento
 * contínuo, 0.5 = metade do scroll parada).
 */
export const PAUSA_NAS_PARADAS = 0;

/** Velocidade do modo câmera (tecla C), em metros por segundo. Shift multiplica por 3. */
export const VELOCIDADE_CAMERA = 2.5;
/** Velocidade de giro (J/L, I/K), em graus por segundo. */
export const VELOCIDADE_GIRO = 60;

/* ---------- Luz principal ---------- */
export type TipoLuz = 'ambient' | 'directional' | 'point' | 'spot';

export const LUZ_INICIAL = {
  tipo: 'directional' as TipoLuz,
  cor: '#ffe7c4',
  intensidade: 2.5,
  posicao: { x: 5, y: 12, z: 8 },
  /** Point/Spot: alcance máximo. 0 = infinito (só o decay atenua). */
  distancia: 0,
  /** Point/Spot: como a luz enfraquece com a distância. 2 = fisicamente correto. */
  decay: 2,
  /** Spot: abertura do cone, em radianos (máx. π/2). */
  angulo: 0.6,
  /** Spot: suavidade da borda do cone (0 = borda dura, 1 = muito suave). */
  penumbra: 0.4,
  sombras: true,
};

/**
 * Desde o three r155 as luzes usam unidades físicas, então cada tipo tem
 * uma escala de intensidade diferente. Ao trocar o tipo, aplicamos estes padrões.
 *  - ambient / directional: valor adimensional (≈ lux)
 *  - point / spot: candela, e enfraquece com a distância (decay)
 */
export const INTENSIDADE_PADRAO: Record<TipoLuz, number> = {
  ambient: 1,
  directional: 2.5,
  point: 30,
  spot: 60,
};

/** Luz ambiente de preenchimento, separada da principal, para as sombras não ficarem pretas. */
export const PREENCHIMENTO_INICIAL = 1;

/* ---------- Material ---------- */
export type TipoMaterial = 'standard' | 'basic' | 'phong' | 'physical' | 'toon';
export type AlvoMaterial = 'objetos' | 'todos';

export const MATERIAL_INICIAL = {
  tipo: 'physical' as TipoMaterial,
  /** 'objetos' = só as peças de estudo (esfera, nó, vaso); 'todos' = a sala inteira. */
  alvo: 'objetos' as AlvoMaterial,
  cor: '#dec24b',
  wireframe: false,
  flatShading: false,
  roughness: 0,
  metalness: 0.14,
  clearcoat: 0.57,
  clearcoatRoughness: 0.49,
  shininess: 60,
};

/* ---------- Modelo 3D ----------
 * Caminho de um .glb em /public. null = usa a sala procedural.
 * apartamento.glb é o modelo3D/modern_apartment.glb comprimido com
 * gltf-transform (209 MB → 12 MB). Para regerar: npm run modelo:otimizar
 */
export const MODELO_GLB: string | null = '/models/apartamento.glb';

/** Altura (m) do plano de corte que remove o teto do modelo. O pé-direito é ~3.17 m. */
export const CORTE_INICIAL = 2.8;
