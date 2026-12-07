/**
 * ABERTURA DA HERO
 * ---------------------------------------------------------------
 * Título em partículas (ParticleText, React Bits) por cima do apartamento 3D.
 * Ao rolar, ele some: perde opacidade e sobe um pouco, enquanto a câmera
 * começa o trajeto. Rolando de volta ao topo, ele reaparece.
 */
import { useEffect, useRef } from 'react';
import ParticleText from './ParticleText/ParticleText';

/**
 * Faixa da rolagem (em alturas de tela, a partir do topo da hero) em que o
 * título some: começa a apagar em INICIO e some de vez em FIM.
 */
const INICIO = 0.03;
const FIM = 0.45;

const suavizar = (x: number) => x * x * (3 - 2 * x); // smoothstep: sem trancos nas pontas

export default function AberturaHero({ titulo }: { titulo: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const hero = document.querySelector<HTMLElement>('[data-trajeto]');
    if (!el || !hero) return;

    let quadro = 0;
    const atualizar = () => {
      quadro = 0;
      // Quantas telas já rolamos dentro da hero.
      const rolado = -hero.getBoundingClientRect().top / window.innerHeight;
      const t = suavizar(Math.min(1, Math.max(0, (rolado - INICIO) / (FIM - INICIO))));

      // Escrevemos direto no estilo (sem estado React): é chamado a cada scroll.
      el.style.opacity = String(1 - t);
      el.style.transform = `translateY(${-8 * t}vh)`;
      // Totalmente apagado: some do layout. O ParticleText detecta e para de
      // animar, poupando processamento enquanto o usuário passeia pelo 3D.
      el.style.display = t >= 1 ? 'none' : '';
    };
    const agendar = () => {
      if (!quadro) quadro = requestAnimationFrame(atualizar);
    };

    atualizar();
    window.addEventListener('scroll', agendar, { passive: true });
    window.addEventListener('resize', agendar);
    return () => {
      window.removeEventListener('scroll', agendar);
      window.removeEventListener('resize', agendar);
      cancelAnimationFrame(quadro);
    };
  }, []);

  return (
    <div ref={ref} className="abertura">
      <h1 className="abertura__titulo">
        <ParticleText
          text={titulo}
          // Cores do design system: creme em repouso, dourado (o mesmo do
          // material de estudo) enquanto as partículas se movem.
          color="#fbf8f6"
          highlightColor="#dec24b"
          highlightMode="motion"
          shape="circle"
          particleSize={2}
          density={3}
          intro="gather"
          scatter={220}
          gatherDuration={2200}
          stagger={600}
          trigger="mount"
          clickBurst
          burstStrength={1}
          pointerRepel={30}
          repelRadius={110}
          idleDrift={0.6}
          // Fonte display do design system (Fraunces no lugar da PP Fragment).
          fontFamily='"Fraunces", Georgia, serif'
          fontWeight={400}
          fontSize="clamp(44px, 8vw, 128px)"
          glow
        />
      </h1>
      <p className="abertura__dica t-label">Role para conhecer</p>
    </div>
  );
}
