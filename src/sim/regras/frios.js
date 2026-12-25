// Frios, com a Tatiane (GDD 6.2): a mão leve.
/** @import {M} from './ponte.js' */
/** @import {PessoaInterna, Frios} from '../../contratos/tipos.js' */
import { muda, humor, fala } from './ponte.js';
import { velocidade, olhando } from './embalo.js';
import * as posto from './postos.js';
import { mostrou } from './freguesia.js';

const TATIANE = 'tatiane';
/** @param {M} m */ const E = m => m.e.postos.frios;
/** @param {M} m @returns {Frios} */ const O = m => /** @type {Frios} */ (m.e.postos.frios.obra);
/** @param {M} m @param {PessoaInterna} p */ const item = (m, p) => p.lista.find(i => i.item === 'frios' && !i.feito);

/** @param {M} m @param {PessoaInterna} p */
export function atende(m, p) {
  const o = O(m), i = item(m, p), g = i ? i.g : 100, r = m.r.frios;
  if (posto.ocupado(m, E(m), p)) return;
  posto.chega(m, E(m), p, p.sempre ? { tipo: 'sempre' } : { tipo: 'frios', g });
  if (p.sempre) fala(m, p, 'cliente.sempre');
  Object.assign(o, { pedido: g, peso: 0, fatias: 0, canta: false });
  r.intervalos = []; r.fio = false; r.cortou = m.t; r.fechaEm = 0; r.olha = 0;
}
/** @param {M} m @param {boolean} liga */
function canta(m, liga) { const o = O(m); if (o.canta !== liga) { o.canta = liga; m.emite('frios.canta', { liga }); } }

/** Corta uma fatia de g gramas. @param {M} m @param {number} g @param {number} tam @param {number} ritmo */
function corta(m, g, tam, ritmo) {
  const o = O(m);
  g = Math.min(g, o.peca); o.peca -= g; o.peso += g; o.fatias++;
  m.r.frios.cortou = m.t;
  m.emite('frios.fatia', { g, peso: o.peso, tam, ritmo });
}
/** Peça nova do varal. @param {M} m @param {number} dur @returns {boolean} */
function troca(m, dur) {
  const o = O(m), r = m.r.frios;
  if (r.trocaAte > m.t) return true;
  if (!o.penduradas) return false;
  o.penduradas--; r.trocaAte = m.t + dur; canta(m, false);
  posto.ordena(m, TATIANE, 'trocaPeca', dur, 'TROCA_PECA');
  return true;
}
/** @param {M} m @param {PessoaInterna} p @param {'cravou'|'bom'|'passou'|null} resultado */
function entrega(m, p, resultado) {
  const e = E(m), o = O(m), i = /** @type {any} */ (item(m, p)), P = m.P.frios, preco = Math.round(o.peso / 100 * P.por100);
  if (i) { i.feito = true; i.preco = preco; }
  p.cesta.push('frios');
  m.emite('frios.fechou', { peso: o.peso, pedido: o.pedido });
  posto.ordena(m, TATIANE, m.r.frios.fio || e.nivel === 3 ? 'leque' : 'dobraPapel', .7, resultado ? 'NA_MAO' : 'AUTO', p.id);
  if (m.r.frios.fio) humor(m, p, P.fioHumor, 'fio');
  posto.fecha(m, e, p, resultado ? posto.teto(m, e, resultado) : null, { valor: preco, humor: resultado ? 0 : P.autoHumor, enche: p.pedidao });
  canta(m, false); m.r.frios.fechaEm = 0;
}
/** Sem peça e sem varal. @param {M} m @param {PessoaInterna} p */
function acabou(m, p) {
  const i = item(m, p);
  if (i) i.feito = true;
  m.r.conta.faltou++;
  m.emite('pessoa.faltou', { id: p.id, item: 'frios' }); humor(m, p, m.P.humor.faltou, 'faltou');
  posto.abandona(m, E(m)); muda(m, p, 'DECIDE');
}

export const frios = {
  nome: 'frios', atende,
  /** @param {M} m */
  inicia(m) {
    m.r.frios = { intervalos: [], fio: false, cortou: 0, fechaEm: 0, trocaAte: 0, olha: 0, como: null };
    m.e.postos.frios = posto.novoPosto('frios', m.e.dia >= m.P.lista.friosDesde, /** @type {Frios} */ ({ pedido: 0, peso: 0, fatias: 0, peca: m.P.frios.peca, penduradas: m.P.frios.penduradas, trava: 0, canta: false }));
  },
  /** @param {M} m @param {number} dt */
  passo(m, dt) {
    const e = E(m), o = O(m), r = m.r.frios, P = m.P.frios, T = m.r.trabalho.frios;
    o.trava = Math.max(0, o.trava - dt);
    if (r.trocaAte && m.t >= r.trocaAte) { r.trocaAte = 0; o.peca = P.peca; m.emite('frios.peca', { resta: o.peca }); }
    if (posto.conclui(m, e)) { Object.assign(o, { pedido: 0, peso: 0, fatias: 0 }); return; }
    if (e.fase === 'FECHO') return;
    const p = posto.cliente(m, e);
    if (e.cliente && !p) { posto.ordena(m, TATIANE, null); canta(m, false); Object.assign(o, { pedido: 0, peso: 0, fatias: 0 }); posto.abandona(m, e); return; }
    if (!p) { const novo = posto.esperando(m, e); if (novo) atende(m, novo); else if (o.peca <= P.fimDaPeca && !e.fila.length && !r.trocaAte) troca(m, P.trocaAuto); return; }
    posto.comeca(m, e);
    if (p.sempre && olhando(m, 'frios') && !p.mostrou) { r.olha += dt; if (r.olha >= m.P.pao.sempreMostra) { p.mostrou = true; r.olha = 0; mostrou(m, p, 'frios'); posto.ordena(m, TATIANE, 'contaDedos', 1.6); m.emite('posto.sempreMostra', { posto: 'frios', n: o.pedido }); } }
    if (r.trocaAte || m.e.luz.apagao && !r.fechaEm) { T.tocou = Math.max(T.tocou, m.t - P.trava); return; }
    if (e.fase === 'AUTO') {
      const dur = P.auto * Math.max(1, o.pedido / 300), antes = e.progresso;
      let vai = Math.min(1, antes + dt * velocidade(m, 'frios') / dur);
      const devia = Math.min(o.pedido, Math.ceil(Math.max(0, (vai - .12) / .73) * o.pedido));
      if (o.peso < devia && (devia - o.peso >= 20 || devia === o.pedido)) {
        if (!o.peca) { if (!troca(m, P.trocaAuto)) acabou(m, p); return; }
        corta(m, Math.min(20, o.pedido - o.peso), .7, .5);
        posto.ordena(m, TATIANE, 'corta', 0, 'AUTO');
      } else if (vai > .86) posto.ordena(m, TATIANE, null);
      if (vai >= 1 && o.peso < o.pedido) vai = antes;
      T.auto += vai - antes; e.progresso = vai;
      if (vai >= 1) entrega(m, p, null);
      return;
    }
    if (e.fase !== 'NA_MAO') return;
    e.progresso = Math.min(1, o.peso / o.pedido);
    if (r.fechaEm) { if (m.t >= r.fechaEm) { if (r.como !== 'mais') { o.peca = Math.min(P.peca, o.peca + o.peso - o.pedido); o.peso = o.pedido; } entrega(m, p, r.como === 'tiraMuito' ? 'passou' : 'bom'); } return; }
    const folga = P.cravou * posto.janela(m), a = o.peso - o.pedido;
    if (a >= -folga && m.t - r.cortou >= P.fecho) {
      posto.ordena(m, TATIANE, null);
      if (a <= folga) entrega(m, p, 'cravou');
      else if (a <= P.bom * posto.janela(m)) {
        posto.diz(m, TATIANE, 'tatiane.passou');
        if (p.humor >= P.humorAceita) entrega(m, p, 'bom'); else { r.como = 'tira'; r.fechaEm = m.t + P.tira; }
      } else { r.como = 'tiraMuito'; r.fechaEm = m.t + P.tiraMuito; }
      return;
    }
    if (posto.talvezSolte(m, e)) { canta(m, false); e.progresso = .12 + .73 * Math.min(1, o.peso / o.pedido); }
  },
  /** @param {M} m @param {any} c */
  comando(m, c) {
    const e = E(m), o = O(m), r = m.r.frios, P = m.P.frios;
    if (c.c === 'frios.peca') {
      if (!olhando(m, 'frios') || r.trocaAte || o.peca > P.peca / 2 || !troca(m, P.troca)) return posto.recusa(m, c.c, 'ainda tem peça');
      return true;
    }
    if (c.c !== 'frios.passada') return false;
    if (!olhando(m, 'frios') || !posto.cliente(m, e) || r.fechaEm || r.trocaAte || o.trava > 0) return posto.recusa(m, c.c, 'agora não');
    if (m.e.luz.apagao) return posto.recusa(m, c.c, 'sem luz');
    if (!posto.pegaNaMao(m, e)) return posto.recusa(m, c.c, 'agora não');
    if (!o.peca) return posto.recusa(m, c.c, 'acabou a peça');
    if (c.dur < P.engasga / posto.janela(m)) { o.trava = P.trava; r.intervalos = []; r.fio = false; canta(m, false); m.r.trabalho.frios.tocou = m.t + P.trava; r.cortou = m.t; m.emite('frios.engasgou', {}); return true; }
    const L = r.intervalos; L.push(c.dur); if (L.length > P.fio) L.shift();
    let ritmo = 0;
    if (L.length > 1) { const maior = Math.max(...L), menor = Math.min(...L); ritmo = Math.max(0, 1 - (maior - menor) / maior / (P.ritmo * 2)); if (L.length === P.fio) { const fio = maior - menor <= P.ritmo * maior; canta(m, fio); if (fio) r.fio = true; } }
    corta(m, o.peca <= P.fimDaPeca ? P.min : Math.round(P.min + (P.max - P.min) * c.tam), c.tam, ritmo);
    posto.ordena(m, TATIANE, 'corta', 0, 'NA_MAO');
    return true;
  },
};
