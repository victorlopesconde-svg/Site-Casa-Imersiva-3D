# O Apartamento da sua Vida

Experiência web em 3D: um apartamento moderno que você percorre rolando a página. A câmera acompanha o scroll por uma sequência de paradas, e um painel permite ajustar câmera, luz e materiais em tempo real.

<video src="https://github.com/victorlopesconde-svg/Site-Casa-Imersiva-3D/raw/main/docs/demo.mp4" controls muted loop playsinline width="100%"></video>

> Se o vídeo não carregar, [assista aqui](docs/demo.mp4).

## Stack

- [Astro](https://astro.build) + React
- [Three.js](https://threejs.org) com [@react-three/fiber](https://r3f.docs.pmnd.rs) e [drei](https://github.com/pmndrs/drei)
- [Leva](https://github.com/pmndrs/leva) para os controles ao vivo
- Modelo `.glb` otimizado com Draco e texturas WebP (`@gltf-transform/cli`)

## Como rodar

Requer Node 22.22 ou superior.

```sh
npm install
npm run dev      # http://localhost:4321 (abre em /estudio)
npm run build    # gera dist/
npm run preview  # serve o build
```

## Estrutura

```text
src/pages/estudio.astro        página principal (a raiz / redireciona para ela)
src/components/estudio/        cena 3D, câmera, luz, materiais, HUD
src/components/AberturaHero.tsx  abertura com texto em partículas
src/styles/                    tokens de design e estilos
public/models/apartamento.glb  modelo otimizado
docs/demo.mp4                  demonstração em vídeo
```

## Otimizar um novo modelo 3D

O modelo bruto (`modelo3D/`) não vai para o repositório. Para gerar a versão leve:

```sh
npm run modelo:otimizar
```
