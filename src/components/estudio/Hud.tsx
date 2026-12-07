/**
 * HUD (camada HTML sobre o canvas)
 * ---------------------------------------------------------------
 * HudInfo: explica a luz e o material escolhidos.
 * HudCamera: teclas do modo câmera, valores ao vivo e "Copiar prompt".
 * HudTrajeto: progresso do scroll pelas paradas.
 * Aviso: confirmação curta depois de copiar.
 * Estilos em estudio.css, com as classes do design system (.t-label, .pill…).
 */
import { useEffect, useState } from 'react';
import { useEstadoCamera, cameraStore } from './cameraStore';
import { TRAJETO, type TipoLuz, type TipoMaterial, type Vec3 } from './config';
import { lerProgresso, paradaAtual, rolagemDaParada } from './trajeto';
import { promptCamera } from './prompts';
import { SOBRE_LUZ, SOBRE_MATERIAL } from './textos';

/* ---------- Card de explicação ---------- */
export function HudInfo({ tipoLuz, tipoMaterial }: { tipoLuz: TipoLuz; tipoMaterial: TipoMaterial }) {
  const luz = SOBRE_LUZ[tipoLuz];
  const mat = SOBRE_MATERIAL[tipoMaterial];
  return (
    <section className="hud hud--info card" aria-live="polite">
      <div className="card__body">
        <p className="t-caption hud__sobretitulo">Estúdio de estudo</p>
        <h1 className="t-subtitle hud__titulo">Câmera, Luz e Material</h1>
      </div>
      <dl className="card__footer hud__definicoes">
        <div>
          <dt className="t-caption">Luz · {luz.nome}</dt>
          <dd className="t-small">{luz.texto}</dd>
        </div>
        <div>
          <dt className="t-caption">Material · {mat.nome}</dt>
          <dd className="t-small">{mat.texto}</dd>
        </div>
      </dl>
    </section>
  );
}

/* ---------- Painel da câmera ---------- */

/** Cada linha: teclas (KeyboardEvent.code), como aparecem na tela e o que fazem. */
const MAPA_TECLAS: { codigos: string[]; rotulo: string[]; acao: string }[] = [
  { codigos: ['KeyW', 'ArrowUp', 'KeyS', 'ArrowDown'], rotulo: ['W', '↑', 'S', '↓'], acao: 'Frente / trás (dolly)' },
  { codigos: ['KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight'], rotulo: ['A', '←', 'D', '→'], acao: 'Esquerda / direita' },
  { codigos: ['KeyE', 'KeyQ'], rotulo: ['E', 'Q'], acao: 'Subir / descer' },
  { codigos: ['KeyJ', 'KeyL'], rotulo: ['J', 'L'], acao: 'Girar para os lados (pan)' },
  { codigos: ['KeyI', 'KeyK'], rotulo: ['I', 'K'], acao: 'Olhar para cima / baixo (tilt)' },
  { codigos: ['ShiftLeft'], rotulo: ['Shift'], acao: 'Mais rápido (3×)' },
];

const fmt = (v: Vec3) => v.map((n) => n.toFixed(2)).join(', ');

type PropsCamera = {
  ativo: boolean;
  /** No trajeto o mouse não orbita, então a dica muda. */
  trajeto: boolean;
  pressionadas: string[];
  aoAlternar: () => void;
  aoCopiar: (texto: string, rotulo: string) => void;
};

export function HudCamera({ ativo, trajeto, pressionadas, aoAlternar, aoCopiar }: PropsCamera) {
  const cam = useEstadoCamera();
  const apertada = (codigo: string) =>
    pressionadas.includes(codigo) || (codigo === 'ShiftLeft' && pressionadas.includes('ShiftRight'));

  return (
    <section className={`hud hud--camera card ${ativo ? 'is-ativo' : ''}`} aria-label="Câmera">
      <header className="card__body hud__cabecalho">
        <p className="t-label">Câmera</p>
        <button type="button" className={`pill ${ativo ? 'pill--accent' : 'pill--stone'}`} onClick={aoAlternar}>
          <kbd>C</kbd>&nbsp;{ativo ? 'Modo câmera ligado' : 'Ligar modo câmera'}
        </button>
      </header>

      {ativo ? (
        <ul className="hud__teclas">
          {MAPA_TECLAS.map(({ codigos, rotulo, acao }) => (
            <li key={acao}>
              <span className="hud__keys">
                {rotulo.map((r, i) => (
                  <kbd key={r} className={apertada(codigos[i]) ? 'is-apertada' : ''}>
                    {r}
                  </kbd>
                ))}
              </span>
              <span className="t-small">{acao}</span>
            </li>
          ))}
          <li className="t-small hud__dica">
            Mouse desativado neste modo. <kbd>C</kbd> ou <kbd>Esc</kbd> para voltar ao OrbitControls.
          </li>
        </ul>
      ) : trajeto ? (
        <p className="t-small hud__dica card__body">
          A rolagem conduz a câmera. <kbd>T</kbd> libera o mouse; <kbd>C</kbd> pilota pelo teclado.
        </p>
      ) : (
        <p className="t-small hud__dica card__body">
          Arraste para orbitar, role para zoom, botão direito para mover. Pressione <kbd>C</kbd> para pilotar pelo
          teclado ou <kbd>T</kbd> para voltar ao trajeto.
        </p>
      )}

      {/* Valores atualizados ~10x por segundo pelo cameraStore. */}
      <dl className="hud__valores card__body">
        <dt className="t-caption">position</dt>
        <dd>[{fmt(cam.position)}]</dd>
        <dt className="t-caption">target</dt>
        <dd>[{fmt(cam.target)}]</dd>
        <dt className="t-caption">rotação °</dt>
        <dd>[{fmt(cam.rotacao)}]</dd>
      </dl>

      <footer className="card__footer">
        <button type="button" className="btn btn--stone" onClick={() => aoCopiar(promptCamera(cameraStore.get()), 'da câmera')}>
          <span className="btn__label">Copiar prompt</span>
        </button>
        <button type="button" className="btn" onClick={() => cameraStore.resetar()}>
          <span className="btn__label">Resetar</span>
        </button>
      </footer>
    </section>
  );
}

/* ---------- Trajeto ---------- */
export function HudTrajeto({ ativo, aoAlternar }: { ativo: boolean; aoAlternar: () => void }) {
  // O HUD lê a rolagem por conta própria; não precisa passar pelo Canvas.
  const [progresso, setProgresso] = useState(0);
  useEffect(() => {
    const ler = () => setProgresso(lerProgresso());
    ler();
    window.addEventListener('scroll', ler, { passive: true });
    window.addEventListener('resize', ler);
    return () => {
      window.removeEventListener('scroll', ler);
      window.removeEventListener('resize', ler);
    };
  }, []);

  const atual = paradaAtual(progresso);
  const nome = TRAJETO[atual].nome ?? `Parada ${atual + 1}`;

  return (
    <nav className={`hud hud--trajeto card ${ativo ? 'is-ativo' : ''}`} aria-label="Trajeto da câmera">
      <div className="card__body hud__cabecalho">
        <p className="t-label">
          Trajeto <span className="hud__contador">{atual + 1}/{TRAJETO.length}</span>
        </p>
        <button type="button" className={`pill ${ativo ? 'pill--accent' : 'pill--stone'}`} onClick={aoAlternar}>
          <kbd>T</kbd>&nbsp;{ativo ? 'Seguindo o scroll' : 'Voltar ao trajeto'}
        </button>
      </div>

      <div className="card__body hud__trilho">
        {/* Barra de progresso com um ponto por parada (clicável). */}
        <div className="trilho" style={{ '--progresso': progresso } as React.CSSProperties}>
          {TRAJETO.map((p, i) => (
            <button
              key={i}
              type="button"
              className={`trilho__ponto ${i === atual ? 'is-atual' : ''}`}
              style={{ left: `${(i / (TRAJETO.length - 1)) * 100}%` }}
              aria-label={p.nome ?? `Parada ${i + 1}`}
              onClick={() => window.scrollTo({ top: rolagemDaParada(i), behavior: 'smooth' })}
            />
          ))}
        </div>
        <p className="t-small hud__dica">{ativo ? `${nome} · role para continuar` : `${nome} · trajeto pausado`}</p>
      </div>
    </nav>
  );
}

/* ---------- Aviso ---------- */
export function Aviso({ texto }: { texto: string | null }) {
  return (
    <div className={`aviso t-label ${texto ? 'is-visivel' : ''}`} role="status">
      {texto}
    </div>
  );
}
