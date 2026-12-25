// Balões: o pedido de quem está na frente da fila e até duas falas. Elementos reaproveitados, movidos só por transform;
// largura e altura são medidas uma vez, quando o texto muda. Um empurra o outro para cima, e nenhum sai da área segura.
/** @import {Quadro} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { el, desenho } from './dom.js';
import { icone, mercadoria } from './icones.js';

const FALA_MIN = 1.5, FALA_LETRA = .055, POSTOS = ['padaria', 'frios'];

/** @param {any} ctx */
export function criaBaloes({ gente, camera, raiz, segura }) {
  const faz = classe => {
    const no = el('div', 'balao ' + classe), dentro = el('div', 'balao-papel'), bico = desenho('<svg viewBox="0 0 26 16"><path d="M2 1c5 1 7 6 9 14C13 9 17 3 24 1Z" fill="#FFF8EC"/><path d="M2 1c5 1 7 6 9 14C13 9 17 3 24 1" fill="none" stroke="#2A1C16" stroke-width="2.4" stroke-linejoin="round"/></svg>', 'bico');
    no.append(dentro, bico); no.hidden = true; raiz.append(no);
    return { no, dentro, bico, chave: '', quem: '', l: 0, a: 0, x: 0, y: 0, ax: 0, vivo: false, ate: 0, fala: classe === 'fala', escala: 1 };
  };
  const pedidos = POSTOS.map(() => faz('pedido')), falas = [faz('fala'), faz('fala')], todos = [...pedidos, ...falas];
  const v = new THREE.Vector3(), s = { x: 0, y: 0, atras: false };
  let agora = 0;

  function escreve(b, chave, ...nos) { if (b.chave === chave) return; b.chave = chave; b.dentro.replaceChildren(...nos); b.l = 0; }
  function some(b) { if (b.vivo) { b.vivo = false; b.no.hidden = true; } }

  function pedido(b, p) {
    const q = p.pedido;
    if (q.tipo === 'pao') escreve(b, 'p' + q.n, el('b', '', String(q.n)), desenho(mercadoria('pao')));
    else if (q.tipo === 'frios') escreve(b, 'f' + q.g, el('b', '', String(q.g), el('small', '', ' g')), desenho(mercadoria('frios')));
    else escreve(b, 'sempre' + p.fila.posto, desenho(icone('coracao'), 'sempre'), desenho(mercadoria(p.fila.posto === 'frios' ? 'frios' : 'pao')));
    b.quem = p.id;
  }

  return {
    /** @param {string} quem @param {string} texto */
    diz(quem, texto) {
      const b = falas.find(f => f.vivo && f.quem === quem) || falas.find(f => !f.vivo && f.ate < agora) || (falas[0].ate < falas[1].ate ? falas[0] : falas[1]);
      escreve(b, texto, el('span', '', texto)); b.quem = quem; b.ate = agora + FALA_MIN + texto.length * FALA_LETRA;
    },
    limpa() { for (const b of todos) { some(b); b.ate = 0; } },
    /** @param {Quadro} q @param {boolean} pedidosTambem */
    quadro(q, pedidosTambem) {
      const e = q.estado, geral = camera.modo === 'GERAL'; agora += q.dt;
      for (let i = 0; i < POSTOS.length; i++) {
        const posto = e.postos[POSTOS[i]], b = pedidos[i], id = posto && posto.cliente;
        let p = null;
        if (pedidosTambem && id && (geral || camera.posto === POSTOS[i])) for (const x of e.pessoas) if (x.id === id) { p = x.pedido && x.fila && x.pedido.tipo !== 'caixa' ? x : null; break; }
        if (p) pedido(b, p); else { b.quem = ''; some(b); }
      }
      for (const b of falas) if (b.ate < agora) { b.quem = ''; some(b); }

      const topo = segura.c + 8, esq = segura.e + 8, dir = innerWidth - segura.d - 8, chao = innerHeight - segura.b - 8, espelho = !geral && camera.modo !== 'LIVIA';
      for (let i = 0; i < todos.length; i++) {
        const b = todos[i]; if (!b.quem) continue;
        v.set(0, -99, 0); gente.ponto(b.quem, 'balao', v);
        if (v.y < -50) { some(b); continue; }
        camera.paraTela(v, s);
        // fora do quadro ninguém fala: o som já diz de onde veio
        if (s.atras || s.x < -20 || s.x > innerWidth + 20 || s.y < -80 || s.y > innerHeight + 20) { some(b); continue; }
        if (!b.vivo) { b.vivo = true; b.no.hidden = false; }
        if (!b.l) { b.l = b.dentro.offsetWidth; b.a = b.dentro.offsetHeight + 12; }
        const k = b.escala = geral ? (innerWidth < 600 ? .78 : .9) : 1, l = b.l * k, a = b.a * k;
        b.x = Math.max(esq + l / 2, Math.min(dir - l / 2, s.x)); b.y = Math.max(topo + a, Math.min(chao, s.y)); b.ax = s.x;
        // pausa e espelho têm lugar cativo
        const canto = segura.canhoto, noCanto = lado => lado ? b.x + l / 2 > dir - (espelho ? 100 : 0) : b.x - l / 2 < esq + 60;
        if (noCanto(canto) && b.y - a < topo + 60) b.y = topo + 60 + a; else if (espelho && noCanto(!canto) && b.y - a < topo + 100) b.y = topo + 100 + a;
        for (let j = 0; j < i; j++) { const o = todos[j]; if (o.vivo && o.quem && Math.abs(o.x - b.x) < (o.l * o.escala + l) / 2 + 4 && b.y - a < o.y && b.y > o.y - o.a * o.escala) { const cima = o.y - o.a * o.escala - 4; b.y = cima - a >= topo ? cima : o.y + a + 4; } }
        b.no.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px) scale(${k})`;
        const bx = Math.max(-b.l / 2 + 22, Math.min(b.l / 2 - 22, (b.ax - b.x) / k)); b.bico.style.transform = `translateX(${bx.toFixed(1)}px)`;
      }
    },
    tamanho() { for (const b of todos) b.l = 0; },
  };
}
