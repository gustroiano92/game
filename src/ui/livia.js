// Modo da Lívia (GDD 17): um balão grande com desenho, a voz que conta e nada para ler.
/** @import {Estado, Evento} from '../contratos/tipos.js' */
import { el, desenho } from './dom.js';
import { mercadoria, cedula } from './icones.js';
import { menina } from './retrato.js';
import { VOZ, vozPao, vozConta, vozLevar, vozOutro } from './textos.js';
import { sorteioDeEnfeite } from '../comum/util.js';

const NOTA = '<svg viewBox="0 0 32 40" class="ficha"><path d="M12 32V8l15-4v23" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round"/><ellipse cx="8" cy="32" rx="6" ry="4.8" fill="currentColor"/><ellipse cx="23" cy="27.5" rx="6" ry="4.8" fill="currentColor"/></svg>';

/** @param {any} ctx */
export function criaLivia({ raiz, fala }) {
  const balao = el('div', 'pedidao'), dentro = el('div', 'pedidao-papel'); balao.append(dentro); balao.hidden = true; raiz.append(balao);
  balao.setAttribute('role', 'img');
  const r = sorteioDeEnfeite(31);
  let fichas = [], frase = '', certo = false;
  /** A rodada que está no balão. */ const posta = { rodada: -1, jogo: '', pedido: /** @type {any} */ (null) };

  /** Quanto dinheiro mostrar: a regra pode mandar o valor direto ou dentro do pedido. */
  const dinheiro = l => l.pedido && typeof l.pedido === 'object' ? l.pedido.nota ?? l.pedido.valor ?? null : typeof l.pedido === 'string' && /^(nota|dinheiro):\d+$/.test(l.pedido) ? Number(l.pedido.split(':')[1]) : null;
  const quantos = l => typeof l.pedido === 'number' ? l.pedido : l.pedido && typeof l.pedido === 'object' ? l.pedido.n ?? l.pedido.itens ?? 1 : 1;

  function monta(/** @type {Estado} */ e) {
    const l = e.livia; fichas = []; certo = false;
    if (!l || l.jogo === 'fim') { balao.hidden = true; frase = ''; return; }
    dentro.className = 'pedidao-papel de-' + l.jogo;
    if (l.jogo === 'pao') { const n = quantos(l); for (let i = 0; i < n; i++) { const f = el('span', 'lugar', desenho(mercadoria('pao', true)), desenho(mercadoria('pao'), 'cheio')); fichas.push(f); } dentro.replaceChildren(...fichas); frase = vozPao(n); } else if (l.jogo === 'levar') {
      const item = String(l.pedido), quem = e.pessoas.find(p => p.tipo === 'cliente'), ele = !!(quem && quem.aparencia && quem.aparencia.corpo < 3);
      dentro.replaceChildren(desenho(mercadoria(item), 'grande')); frase = vozLevar(item, ele);
    } else if (l.jogo === 'caixa' && dinheiro(l) != null) { dentro.replaceChildren(desenho(cedula(dinheiro(l)), 'nota-grande')); frase = VOZ.dinheiro; } else if (l.jogo === 'caixa') { const n = quantos(l); for (let i = 0; i < n; i++) fichas.push(el('span', 'lugar nota', desenho(NOTA))); dentro.replaceChildren(...fichas); frase = VOZ.caixa; } else { dentro.replaceChildren(desenho(menina('cecilia', true), 'grande')); frase = VOZ.cade; }
    for (let i = 0; i < Math.min(fichas.length, l.feitos); i++) fichas[i].classList.add('tem');
    balao.setAttribute('aria-label', frase); balao.hidden = false; balao.classList.remove('entra'); void balao.offsetWidth; balao.classList.add('entra');
    fala.diz(frase);
  }
  const elogia = () => { if (!certo) { certo = true; balao.classList.add('certo'); fala.diz(VOZ.elogios[Math.floor(r() * VOZ.elogios.length)], { corta: false }); } };
  const enche = n => { for (let i = 0; i < fichas.length; i++) fichas[i].classList.toggle('tem', i < n); };

  return {
    /** @param {Evento} e @param {Estado} estado */
    evento(e, estado) {
      const l = estado && estado.livia;
      switch (e.nome) {
        case 'livia.conta': { const fim = !!fichas.length && e.n >= fichas.length; enche(e.n); fala.diz(vozConta(e.n, fim)); if (fim) { certo = true; balao.classList.add('certo'); } break; }
        case 'livia.nota': enche(e.i + 1); if (fichas.length && e.i + 1 >= fichas.length) balao.classList.add('certo'); break;
        case 'livia.toque': {
          const alvo = String(e.alvo).replace(/^(livia|vao|item):/, '');
          if (l && l.jogo === 'cecilia' && e.certo) { certo = true; dentro.replaceChildren(desenho(menina('cecilia'), 'grande')); balao.classList.add('certo'); fala.diz(VOZ.achou); } else if (l && l.jogo === 'levar') { if (e.certo) elogia(); else if (l.opcoes.includes(alvo)) fala.diz(vozOutro(alvo)); } else if (l && l.jogo === 'caixa' && dinheiro(l) != null && e.certo) elogia();
          break;
        }
        case 'livia.ajuda': if (frase) fala.diz(frase, { corta: false }); balao.classList.remove('chama'); void balao.offsetWidth; balao.classList.add('chama'); break;
        case 'livia.acabou': balao.hidden = true; frase = ''; break;
      }
    },
    /** @param {Estado} e @param {boolean} mostra */
    quadro(e, mostra) {
      const l = mostra ? e.livia : null;
      if (!l) { if (posta.jogo) this.some(); return; }
      if (l.rodada === posta.rodada && l.jogo === posta.jogo && l.pedido === posta.pedido) return;
      posta.rodada = l.rodada; posta.jogo = l.jogo; posta.pedido = l.pedido; monta(e);
    },
    some() { balao.hidden = true; posta.jogo = ''; frase = ''; },
  };
}
