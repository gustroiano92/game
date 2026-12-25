// A porta de aço: a situação do dia (GDD 8.6 e 13.2).
/** @import {M} from './ponte.js' */
/** @import {PessoaInterna, Saida} from '../../contratos/tipos.js' */
import { recusa } from './postos.js';
import { irrita } from './caixa.js';
import { escapou } from './furto.js';
import { saiuDaLoja } from './freguesia.js';
import { fechaCedo } from './diretor.js';

/** GDD 8.6. @param {M} m @param {PessoaInterna} p @returns {Saida} */
export function comoSaiu(m, p) {
  if (p.escondeu) return 'semPagar';
  if (p.desistiu) return 'chateado';
  if (p.pagou) return p.carinhos > 0 && p.humor >= m.P.encantado && !p.pego ? 'encantado' : 'contente';
  if (p.largou || p.abrigo || !p.lista.length) return 'neutro';
  p.desistiu = 'faltou';                                            // tinha lista e não achou nada
  return 'chateado';
}
/** Desce no instante em que a pessoa cruza a soleira. @param {M} m @param {PessoaInterna} p @param {Saida} como */
function desce(m, p, como) {
  const g = m.e.porta, dia = m.e.dia;
  g.seguidas = 0;
  if (dia <= m.P.porta.soDepoisDo || dia === m.P.porta.festa || m.e.fase !== 'LOJA' && m.e.fase !== 'ULTIMOS') return;
  g.palmos--;
  m.emite('porta.desceu', { palmos: g.palmos, motivo: como, id: p.id, x: p.x, z: 0 });
  if (g.palmos <= 0) fechaCedo(m);
}
/** @param {M} m */
function subiria(m) { const n = m.e.porta.palmos; return n < m.P.porta.palmos || n < m.P.porta.escancarada && m.e.dia >= m.P.porta.escancaraDesde; }
/** Alguém cruzou Z = 0 para fora. @param {M} m @param {PessoaInterna} p @param {Saida} [como] */
export function saiu(m, p, como) {
  if (p.tipo !== 'cliente' || p.visita || p.saiu || !m.r.porta.entrou[p.id]) return;
  como = como || comoSaiu(m, p);
  p.saiu = como;
  const r = m.r.porta;
  r.saidas[como]++;
  m.emite('pessoa.saiu', { id: p.id, como, x: p.x, z: p.z });
  saiuDaLoja(m, p, como);
  if (como === 'neutro') return;
  if (como === 'chateado') { if (r.motivos[p.desistiu] !== undefined) r.motivos[p.desistiu]++; irrita(m); }
  if (como === 'semPagar') escapou(m, p);
  if (como === 'chateado' || como === 'semPagar') { desce(m, p, como); return; }
  m.e.porta.seguidas++;
}

export const porta = {
  nome: 'porta', saiu, comoSaiu,
  /** @param {M} m */
  inicia(m) {
    m.r.porta = { entrou: {}, saidas: { encantado: 0, contente: 0, neutro: 0, chateado: 0, semPagar: 0 }, motivos: { espera: 0, faltou: 0, acusado: 0 }, minimo: m.P.porta.palmos };
    m.e.porta = { palmos: m.e.dia === m.P.porta.festa ? m.P.porta.escancarada : m.P.porta.palmos, aberta: false, alca: false, seguidas: 0, curso: 0 };
  },
  /** @param {M} m */
  passo(m) {
    const r = m.r.porta, g = m.e.porta;
    for (const p of m.gente) {
      if (p.tipo !== 'cliente' || p.visita) continue;
      if (!r.entrou[p.id]) { if (p.z > .15) { r.entrou[p.id] = true; m.r.conta.entraram++; } } else if (!p.saiu && p.z < 0) saiu(m, p);
    }
    if (g.palmos < r.minimo) r.minimo = g.palmos;
    if (!g.alca && g.seguidas >= m.P.porta.seguidas && subiria(m) && m.e.fase === 'LOJA') { g.alca = true; g.seguidas = 0; m.emite('porta.alca', { pronta: true }); }
  },
  /** @param {M} m @param {any} c */
  comando(m, c) {
    if (c.c !== 'porta') return false;
    const g = m.e.porta, f = m.e.fase;
    if (c.abre != null && f === 'ABRIR') { g.curso = Math.max(g.curso, c.abre); return true; }
    if (c.fecha != null && f === 'FECHAR') { g.curso = Math.min(g.curso, 1 - c.fecha); return true; }
    if (c.palmos && g.alca && m.olho.modo === 'GERAL') {
      g.alca = false; g.palmos++; m.emite('porta.alca', { pronta: false }); m.emite('porta.subiu', { palmos: g.palmos }); return true;
    }
    return recusa(m, 'porta', 'agora não');
  },
};
