// Ajuste automático de qualidade (ARQUITETURA 19.3).
/** @import {Qualidade, Nivel, Barramento} from '../contratos/tipos.js' */
import { DEGRAUS, COMECO } from './perfis.js';

const CHAVE = 'mix-nivel', JANELA = 2000, FOLGA = 25000;

/** @returns {Nivel} */
function partida() {
  try { const n = sessionStorage.getItem(CHAVE); if (n && n in COMECO) return /** @type {Nivel} */ (n); } catch { /* sem armazenamento */ }
  const nav = /** @type {any} */ (navigator), apple = /iPhone|iPad|Macintosh/.test(nav.userAgent), celular = /Android|Mobile/.test(nav.userAgent) && !apple;
  if (!apple && (nav.deviceMemory <= 3 || nav.hardwareConcurrency <= 4)) return 'B';
  return apple || !celular ? 'A' : 'M';
}

/** @param {{render:import('three').WebGLRenderer, barramento:Barramento}} cfg @returns {Qualidade} */
export function criaQualidade({ barramento }) {
  let degrau = COMECO[partida()], travado = false;
  let alvo30 = false;                       // o aparelho não passa de 30 (economia de bateria): não é peso
  const amostras = new Float32Array(400);
  let n = 0, soma = 0, ruins = 0, boa = 0;
  let desdeP80 = 0, desceu = 0, voltaPara = 0;

  const q = { nivel: DEGRAUS[degrau].nivel, perfil: { ...DEGRAUS[degrau] }, mede, trava, folga };

  function vai(novo) {
    const antes = q.nivel;
    degrau = novo;
    Object.assign(q.perfil, DEGRAUS[degrau]);
    if (alvo30) q.perfil.alvo = 30;
    q.nivel = q.perfil.nivel;
    try { sessionStorage.setItem(CHAVE, q.nivel); } catch { /* sem armazenamento */ }
    barramento.emite('app.qualidade', { nivel: q.nivel, antes });
  }

  /** ms entre quadros desenhados. vale = false: aba escondida, carga ou viagem de câmera. */
  function mede(ms, vale = true) {
    if (!vale || ms > 500) { n = 0; soma = 0; return; }
    amostras[n++] = ms; soma += ms;
    if (soma < JANELA && n < amostras.length) return;
    const ordem = amostras.slice(0, n).sort(), p80 = ordem[n * .8 | 0];
    n = 0; soma = 0;
    if (travado) return;
    const limite = q.perfil.alvo === 60 ? 22 : 40;
    if (p80 <= limite) { ruins = 0; boa += JANELA; desceu = 0; return; }
    boa = 0;
    if (++ruins < 2) return;
    ruins = 0;
    if (desceu === 0) { desdeP80 = p80; voltaPara = degrau; }
    if (desceu >= 2 && p80 > desdeP80 * .93 && q.perfil.alvo === 60 && p80 < 40) {
      alvo30 = true; desceu = 0; vai(voltaPara); return;   // descer não adiantou: o aparelho é que trava em 30
    }
    if (degrau < DEGRAUS.length - 1) { desceu++; vai(degrau + 1); }
  }

  /** Capa ou entre dias: único momento em que pode subir. */
  function folga() {
    if (travado || boa < FOLGA || degrau === 0) return;
    boa = 0; vai(degrau - 1);
  }

  /** @param {Nivel|null} nivel null = volta ao automático */
  function trava(nivel) {
    travado = !!nivel;
    if (nivel) { alvo30 = false; vai(COMECO[nivel]); }
  }
  return q;
}
