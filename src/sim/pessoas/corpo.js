// Do que a pessoa vive para o que se vê: ação, postura, rosto e o balanço do serviço (Corpo do contrato).
/** @import {Mundo, PessoaInterna} from '../../contratos/tipos.js' */
import { ACOES, NADA, VITORIA_NAO } from '../../contratos/nomes.js';
import { POSTOS_PLANTA } from '../../contratos/planta.js';

/** @param {any} p */
const postura = p => p.humor >= 75 ? 'leve' : p.humor >= 50 ? 'neutro' : p.humor >= 35 ? 'inquieto' : 'irritado';
const ROSTO = { PROCURA: 'procura', PEGO: 'vergonha', PAGA_PEGO: 'vergonha', OFENDIDO: 'brava', DESISTE: 'irritada' };
/** @param {any} m @param {any} p */
function rosto(m, p) {
  if (p.expressaoAte > m.t) return 'vergonha';
  if (p.gesto && p.gesto.expressao) return p.gesto.expressao;
  if (p.tipo !== 'cliente') return p.expressao || 'neutro';
  if (ROSTO[p.estado]) return ROSTO[p.estado];
  if (p.alegreAte > m.t) return p.humor >= 70 ? 'radiante' : 'feliz';
  if (p.tristeAte > m.t) return 'triste';
  return p.humor >= 75 ? 'feliz' : p.humor >= 50 ? 'neutro' : p.humor >= 35 ? 'entediada' : p.humor >= 22 ? 'brava' : 'irritada';
}
/** @param {any} m @param {any} p */
export function veste(m, p) {
  const c = p.corpo, o = p.segueOrdem ? m.ordens[p.id] : null;
  let a = null;
  if (o) a = o;
  else if (p.gesto) a = p.gesto;
  else if (p.fazendo && (!p.fazendo.dur || m.t < p.fazendo.desde + p.fazendo.dur)) a = p.fazendo;
  let acao = NADA, desde = 0, dur = 0, alvo = null;
  if (a) { const def = ACOES[a.acao]; acao = a.acao; desde = a.desde; dur = def.laco ? 0 : a.dur || def.dur; alvo = a.alvo || null; }
  else if (p.vel > .15) {
    if ((m.tick + p.n) % 3 === 0) p.deLado = m.nav.espremido(m.gente, p);
    if (p.deLado) acao = 'passaDeLado'; else if (p.tipo === 'menina') acao = 'correM';
  }
  // ação contínua por cima do mesmo laço não recomeça
  if (a ? c.acao !== acao || c.desde !== desde : c.acao !== acao) c.desde = a ? desde : m.t;
  c.acao = acao; c.dur = dur; c.alvo = alvo;
  c.postura = p.tipo === 'cliente' ? p.visita ? 'leve' : postura(p) : p.postura || 'neutro';
  const e = rosto(m, p);
  c.expressao = p.id === 'vitoria' && VITORIA_NAO.includes(e) ? 'emburrada' : e;
  c.floreio = p.posto && m.e.postos[p.posto] ? m.e.postos[p.posto].nivel : 0;
}
/** Quem atende em cada posto. */
export const QUEM_ATENDE = Object.fromEntries(Object.entries(POSTOS_PLANTA).map(([k, v]) => [k, v.quem]));
