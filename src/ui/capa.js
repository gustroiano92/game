// Capa: a cena é a tela. Por cima dela, só o nome do jogo, a plaquinha do dia pendurada na porta e três papeizinhos presos nas coisas.
import * as THREE from 'three';
import { FACHADA } from '../contratos/planta.js';
import { paraTres } from '../comum/mat.js';
import { el, desenho, botao } from './dom.js';
import { icone, MAO } from './icones.js';
import { T, VOZ } from './textos.js';

const ERGUE_S = 1.15, CONVITE_S = 3.5, REPETE_S = 5;

/** O olho no lugar do "o": pisca e acompanha o dedo. */
const OLHO = `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="#FFF8EC"/><circle cx="20" cy="20" r="14.5" fill="#FFF8EC" stroke="#D8182B" stroke-width="6.5"/><g class="iris"><circle cx="20" cy="20" r="6.2" fill="#2A1C16"/><circle cx="22.2" cy="17.8" r="1.9" fill="#fff"/></g><path class="palpebra" d="M3 20a17 17 0 0 1 34 0Z" fill="#D8182B"/></svg>`;

/** @param {any} ctx */
export function criaCapa(ctx) {
  const { app, salvar, camera, manda, fala, som } = ctx;
  const v = new THREE.Vector3(), s = { x: 0, y: 0, atras: false };
  /** @type {{no:HTMLElement, x:number, y:number, z:number, l:number, a:number, sobe:number}[]} */ let presos = [];
  /** @type {HTMLElement|null} */ let raiz = null, mao = null, iris = null;
  let parado = 0, ergue = -1, tocou = false;

  function letreiro() {
    const olho = desenho(OLHO, 'olho');
    iris = /** @type {any} */ (olho.querySelector('.iris'));
    const linha = (...pedacos) => { const l = el('span', 'linha', ...pedacos.map(p => { if (typeof p !== 'string') return p; const n = el('span', 'pedaco', p); n.dataset.t = p; return n; })); l.setAttribute('aria-hidden', 'true'); return l; };
    const h = el('h1', 'letreiro', linha('C', olho, 'rreria'), linha('no Mix'), el('small', '', T.sub));
    h.setAttribute('aria-label', T.jogo + ': ' + T.sub);
    return h;
  }
  /** Prende um papel a um ponto da rua. sobe: 0 pendura pelo meio, 1 fica todo embaixo do ponto. */
  const prende = (/** @type {HTMLElement} */ no, /** @type {number[]} */ [x, z], y, sobe) => { presos.push({ no, x, y, z, l: 0, a: 0, sobe }); return no; };

  return {
    faz({ dia }) {
      const s0 = salvar.le(), livia = s0.livia; presos = []; parado = 0; ergue = -1;
      const placa = botao({ classe: 'placa', rotulo: `${T.dia(dia)}. ${T.abrir}`, ao() { if (ergue >= 0) return; som.toca('placa'); app.comeca(); ergue = 0; } });
      placa.append(desenho('<svg viewBox="0 0 120 40" class="cordao"><path d="M14 40 60 6 106 40" fill="none" stroke="#6B4226" stroke-width="3"/><circle cx="60" cy="6" r="4.5" fill="#8A8F96" stroke="#2A1C16" stroke-width="2"/></svg>', 'cordao'),
        el('b', '', livia ? 'Lívia' : T.dia(dia)), el('span', '', T.abrir));
      const caderneta = botao({ classe: 'papelzinho', icone: 'caderneta', texto: T.caderneta, ao: () => ctx.abre('caderneta') });
      const chaveLivia = botao({ classe: 'papelzinho chave-livia', texto: T.livia, ao: () => mudaLivia() });
      chaveLivia.setAttribute('role', 'switch'); chaveLivia.setAttribute('aria-checked', String(livia)); chaveLivia.append(el('span', 'chave-pino', el('i')));
      const engrenagem = botao({ classe: 'redondo discreto', icone: 'engrenagem', rotulo: T.ajustes, ao: () => ctx.abre('ajustes') });
      const canto = el('div', 'canto-capa', engrenagem);
      if (!salvar.disponivel) { const n = el('span', 'redondo aviso', desenho(icone('nuvem'))); n.setAttribute('role', 'img'); n.setAttribute('aria-label', T.semSalvar); n.title = T.semSalvar; canto.append(n); }
      mao = el('div', 'mao-capa', desenho(MAO)); mao.hidden = true;
      raiz = el('div', 'capa' + (livia ? ' capa-livia' : ''), letreiro(), prende(placa, [4.9, 0], 2.62, 0), prende(caderneta, FACHADA.caderneta, -.06, 1), prende(chaveLivia, FACHADA.livia, -.06, 1), canto, mao);
      if (s0.festa) raiz.append(botao({ classe: 'papelzinho qualquer', icone: 'calendario', texto: T.qualquer, ao: () => { app.comeca({ modo: 'qualquer' }); ergue = 0; } }));
      if (livia && tocou) fala.diz(VOZ.comeco);
      return raiz;
    },
    /** Toque numa coisa da cena: 'capa:caderneta', 'capa:livia', 'capa:calendario'. */
    toque(alvo) {
      if (alvo === 'capa:caderneta') ctx.abre('caderneta'); else if (alvo === 'capa:livia') mudaLivia(); else if (alvo === 'capa:calendario' && salvar.le().festa) { app.comeca({ modo: 'qualquer' }); ergue = 0; }
    },
    olha(x, y) {
      parado = 0; tocou = true; if (mao) mao.hidden = true;
      if (iris && raiz) { const dx = x - innerWidth / 2, dy = y - innerHeight * .1, d = Math.hypot(dx, dy) || 1; iris.style.transform = `translate(${dx / d * 5}px,${dy / d * 5}px)`; }
    },
    larga() { raiz = mao = iris = null; presos = []; },
    /** A porta que a plaquinha mandou abrir continua subindo depois que a capa some. */
    ergue(dt) {
      if (ergue < 0) return;
      ergue = Math.min(1, ergue + dt / ERGUE_S);
      const k = ergue * ergue * (3 - 2 * ergue);
      if (app.estado === 'ABRIR') manda({ c: 'porta', abre: k }); else if (ergue > .3) { ergue = -1; return; }
      if (ergue >= 1) ergue = -1;
    },
    quadro(dt) {
      if (!raiz || !camera) return;
      const seg = ctx.segura;
      for (const p of presos) {
        if (!p.l) { p.l = p.no.offsetWidth; p.a = p.no.offsetHeight; if (!p.l) continue; }
        paraTres(p.x, p.z, p.y, v); camera.paraTela(v, s);
        const x = Math.max(seg.e + 8 + p.l / 2, Math.min(innerWidth - seg.d - 8 - p.l / 2, s.x)), y = Math.max(seg.c + 8, Math.min(innerHeight - seg.b - 8 - p.a, s.y + (p.sobe ? 6 : 0)));
        p.no.style.transform = `translate(${x - p.l / 2}px,${y}px)`; p.no.style.visibility = 'visible';
      }
      parado += dt;
      if (parado > CONVITE_S && mao && mao.hidden) { mao.hidden = false; if (!ctx.calmo()) som.toca('alca', { vol: .25 }); }
      if (parado > CONVITE_S + REPETE_S) parado = 0, mao.hidden = true;
      if (mao && !mao.hidden) { paraTres(4.9, 0, .25, v); camera.paraTela(v, s); mao.style.left = s.x + 'px'; mao.style.top = s.y + 'px'; }
    },
    tamanho() { for (const p of presos) p.l = 0; },
  };
  function mudaLivia() { tocou = true; const vai = !salvar.le().livia; som.toca('caixinha:' + (vai ? 91 : 79), { vol: .4 }); if (!vai) fala.cala(); app.ajuste('livia', vai); }
}
