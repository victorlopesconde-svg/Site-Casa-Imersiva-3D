/**
 * Explicações exibidas no card "O que você está vendo".
 * Uma frase sobre o que é, outra sobre o que observar na tela.
 */
import type { TipoLuz, TipoMaterial } from './config';

export const SOBRE_LUZ: Record<TipoLuz, { nome: string; texto: string }> = {
  ambient: {
    nome: 'AmbientLight',
    texto:
      'Ilumina tudo por igual, de todas as direções. Não tem posição nem gera sombra: repare que os objetos ficam "chapados", sem volume.',
  },
  directional: {
    nome: 'DirectionalLight',
    texto:
      'Raios paralelos, como o sol. Só a DIREÇÃO importa (da posição até o centro); a distância não enfraquece a luz. Sombras com bordas nítidas.',
  },
  point: {
    nome: 'PointLight',
    texto:
      'Uma lâmpada nua: emite para todos os lados a partir de um ponto. Aproxime da parede e veja a luz cair rápido com o decay.',
  },
  spot: {
    nome: 'SpotLight',
    texto:
      'Um cone de luz, como um refletor. Angle abre/fecha o cone; penumbra suaviza a borda. Aponta sempre para o centro da cena.',
  },
};

export const SOBRE_MATERIAL: Record<TipoMaterial, { nome: string; texto: string }> = {
  basic: {
    nome: 'MeshBasicMaterial',
    texto:
      'Ignora a luz por completo: só mostra a cor. Mexa na luz e nada muda nas peças de estudo. Útil para UI, fundos e efeitos.',
  },
  phong: {
    nome: 'MeshPhongMaterial',
    texto:
      'Modelo clássico e barato: cor difusa + um brilho especular. Shininess controla o tamanho do reflexo (alto = ponto pequeno e intenso).',
  },
  standard: {
    nome: 'MeshStandardMaterial',
    texto:
      'PBR (baseado em física). Roughness: 0 = espelhado, 1 = fosco. Metalness: 0 = plástico/madeira, 1 = metal. É o padrão para realismo.',
  },
  physical: {
    nome: 'MeshPhysicalMaterial',
    texto:
      'Standard + extras. Clearcoat adiciona uma camada de verniz por cima (como laca ou pintura de carro), com rugosidade própria.',
  },
  toon: {
    nome: 'MeshToonMaterial',
    texto:
      'Sombreamento em faixas, estilo desenho animado. Reage à luz, mas sem gradiente suave nem reflexo realista.',
  },
};
