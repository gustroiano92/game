// Forno, com o Gustavo (GDD 6.1): só anda com ele lá dentro.
/** @import {M} from './ponte.js' */
/** @import {Padaria} from '../../contratos/tipos.js' */
import { noForno } from './ponte.js';
import { solta as soltaCheiro } from './correntes.js';
import { recusa } from './postos.js';

/** @param {M} m @returns {Padaria} */ const O = m => /** @type {Padaria} */ (m.e.postos.padaria.obra);
/** @param {M} m @param {string} f */
function duracao(m, f) {
  const P = m.P.forno;
  return { VAZIO: 0, CARREGANDO: P.carrega, ASSANDO: P.assa, DOURADO: m.e.presentes.includes(4) ? P.douradoTimer : P.dourado, MORENO: P.moreno, ENTREGA: P.entrega }[f];
}
/** @param {M} m @param {Padaria['forno']} f */
function fase(m, f) {
  const o = O(m), r = m.r.forno, de = o.forno;
  o.forno = f; o.fornoP = 0; r.passou = 0;
  m.emite('forno.fase', { de, para: f, dourada: f === 'ENTREGA' && r.dourada });
}
/** Segundos até sair pão, se nada tirar o Gustavo de lá. @param {M} m */
export function faltaDoForno(m) {
  const o = O(m), P = m.P.forno, r = m.r.forno;
  const falta = duracao(m, o.forno) - r.passou;
  switch (o.forno) {
    case 'CARREGANDO': return falta + P.assa + P.moreno + P.entrega;
    case 'ASSANDO': return falta + P.moreno + P.entrega;
    case 'DOURADO': case 'MORENO': return falta + P.entrega;
    case 'ENTREGA': return falta;
    default: return 999;
  }
}
/** Levando assadeira ao carrinho agora? Nesse meio-tempo ele não aceita sair. @param {M} m */
export const entregando = m => O(m).forno === 'ENTREGA' && !m.r.forno.espera;

export const forno = {
  nome: 'forno', faltaDoForno, entregando,
  /** @param {M} m */
  inicia(m) { m.r.forno = { passou: 0, dourada: false, toque: false, bandejas: 0, espera: false, primeira: m.e.dia === 1 }; },
  /** @param {M} m @param {number} dt */
  passo(m, dt) {
    const o = O(m), r = m.r.forno, P = m.P.forno, A = m.P.pao.assadeira;
    if (m.e.fase !== 'LOJA' && m.e.fase !== 'ULTIMOS') return;
    if (!noForno(m)) return;
    if (o.forno === 'VAZIO') {
      if (m.e.fase !== 'LOJA') return;
      const marcada = r.primeira && m.t - m.r.dia.abriu >= P.primeiroDia;
      if (o.carrinho <= P.comeca || r.toque || marcada) { r.primeira = false; r.toque = false; r.dourada = false; fase(m, 'CARREGANDO'); }
      return;
    }
    r.passou += dt;
    const dur = duracao(m, o.forno);
    if (!r.espera) o.fornoP = Math.min(1, r.passou / dur);
    if (o.forno === 'DOURADO' && r.toque) { tira(m, true); return; }
    if (r.passou < dur) return;
    switch (o.forno) {
      case 'CARREGANDO': fase(m, 'ASSANDO'); break;
      case 'ASSANDO': r.bandejas = P.assadeiras; fase(m, 'DOURADO'); break;
      case 'DOURADO': fase(m, 'MORENO'); break;
      case 'MORENO': tira(m, false); break;
      case 'ENTREGA': {
        const cabe = Math.min(r.bandejas, Math.floor((m.P.pao.carrinho - o.carrinho) / A));
        if (r.espera) { if (cabe) { r.espera = false; r.passou = 0; } break; }     // abriu lugar: outra viagem
        o.carrinho += cabe * A; r.bandejas -= cabe; m.r.padaria.frescoAte = m.t + m.P.pao.frescoDura;
        if (r.bandejas) r.espera = true; else fase(m, 'VAZIO');
      }
    }
  },
  /** @param {M} m @param {any} c */
  comando(m, c) {
    if (c.c !== 'forno') return false;
    const o = O(m), r = m.r.forno;
    if (o.forno === 'DOURADO') { r.toque = true; return true; }
    if (o.forno !== 'VAZIO') return recusa(m, 'forno', 'ainda não');
    if (o.carrinho > m.P.forno.toque) return recusa(m, 'forno', 'carrinho cheio');
    r.toque = true; return true;
  },
};
/** @param {M} m @param {boolean} dourada */
function tira(m, dourada) {
  m.r.forno.dourada = dourada; m.r.forno.toque = false; m.r.forno.espera = false;
  if (Math.floor((m.P.pao.carrinho - O(m).carrinho) / m.P.pao.assadeira) < 1) { fase(m, 'ENTREGA'); m.r.forno.espera = true; } else fase(m, 'ENTREGA');
  if (dourada) { m.r.conta.douradas++; soltaCheiro(m); }
}
