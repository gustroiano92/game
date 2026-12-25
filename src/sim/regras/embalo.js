// Embalo de cada posto e a Correria Gostosa (GDD 5.2 a 5.4).
/** @import {M} from './ponte.js' */
/** @import {Posto, Resultado, PessoaInterna} from '../../contratos/tipos.js' */
import { humor } from './ponte.js';

export const POSTOS = /** @type {Posto[]} */ (['padaria', 'frios', 'caixa1', 'caixa2']);

const nivelDe = (P, s) => s <= 0 ? 0 : Math.min(3, Math.floor((s - 1e-9) / P.embalo.nivel) + 1);
/** A câmera está trabalhando neste posto? Em viagem não conta. @param {M} m @param {string|null} posto */
export const olhando = (m, posto) => m.olho.modo === 'POSTO' && m.olho.posto === posto && !m.olho.emViagem;

/** Velocidade no automático. @param {M} m @param {Posto} posto */
export function velocidade(m, posto) {
  return m.e.correria.canta ? m.P.correria.vel : m.P.embalo.vel[m.e.postos[posto].nivel];
}
/** Resultado de um gesto: embalo, humor e carinho. @param {M} m @param {Posto} posto @param {Resultado} resultado
 * @param {PessoaInterna} p @param {{valor?:number, enche?:boolean}} [o] */
export function ponto(m, posto, resultado, p, o = {}) {
  const e = m.e.postos[posto], q = m.P.ponto[resultado];
  e.embalo = o.enche && resultado === 'cravou' ? m.P.embalo.teto : Math.max(0, Math.min(m.P.embalo.teto, e.embalo + q.embalo));
  m.r.embalo.avisou[posto] = false;
  if (q.humor) humor(m, p, q.humor, resultado);
  if (resultado === 'cravou') p.carinhos++;
  m.r.conta[resultado]++;
  m.emite('posto.ponto', { posto, resultado, id: p.id, valor: o.valor || 0 });
  nivela(m, posto);
}
function nivela(m, posto) {
  const e = m.e.postos[posto], nivel = nivelDe(m.P, e.embalo), antes = e.nivel;
  if (nivel === antes) return;
  e.nivel = nivel;
  m.emite('posto.embalo', { posto, nivel, antes });
}
/** Todos os que contam no embalo? @param {M} m */
function afinada(m) {
  const p = m.e.postos;
  return p.padaria.nivel > 0 && (p.caixa1.nivel > 0 || p.caixa2.nivel > 0) && (m.e.dia < m.P.correria.friosDesde || p.frios.nivel > 0);
}
/** @param {M} m */
export function canta(m) {
  const C = m.P.correria, r = m.r.embalo;
  m.e.correria.canta = true; m.e.correria.ate = m.t + C.dura; r.junto = 0; r.livreEm = m.t + C.dura + C.espaco;
  m.r.conta.cantou++;
  m.emite('correria', { liga: true });
}

export const embalo = {
  nome: 'embalo',
  /** @param {M} m */
  inicia(m) {
    m.r.embalo = { junto: 0, livreEm: 0, avisou: { padaria: false, frios: false, caixa1: false, caixa2: false } };
    m.e.correria = { canta: false, ate: 0 };
  },
  /** @param {M} m @param {number} dt */
  passo(m, dt) {
    const { P, e } = m, r = m.r.embalo;
    if (e.correria.canta && m.t >= e.correria.ate) { e.correria.canta = false; m.emite('correria', { liga: false }); }
    const cai = dt * (e.presentes.includes(6) ? P.embalo.caixinha : 1);
    for (const posto of POSTOS) {
      const o = e.postos[posto];
      if (o.embalo > 0 && !e.correria.canta && !olhando(m, posto)) {
        o.embalo = Math.max(0, o.embalo - cai);
        if (o.embalo < P.embalo.aviso && !r.avisou[posto]) { r.avisou[posto] = true; m.emite('posto.quaseAcaba', { posto }); }
        nivela(m, posto);
      } else if (o.embalo >= P.embalo.aviso) r.avisou[posto] = false;
    }
    if (e.correria.canta || m.t < r.livreEm || e.fase !== 'LOJA' && e.fase !== 'ULTIMOS') return;
    r.junto = afinada(m) ? r.junto + dt : 0;
    if (r.junto >= P.correria.dispara) canta(m);
  },
};
