// Vãos, reposição, cestinhas e picolés (GDD 11.1 e A.2).
/** @import {M} from './ponte.js' */
import { VAOS, PRODUTOS } from '../../contratos/produtos.js';
import { VAGAS } from '../../contratos/planta.js';
import { humor } from './ponte.js';
import { recusa } from './postos.js';
import { perde } from './economia.js';

/** @param {M} m @param {string} vao @param {number} n */
function poe(m, vao, n) {
  const v = m.e.vaos[vao];
  v.n = n; m.emite('vao', { vao, n });
  if (n > 0) delete m.r.estoque.vazio[vao]; else m.r.estoque.vazio[vao] = m.t;
}
/** @param {M} m @param {'engradados'|'caixasGondola'|'pilha'|'cestinhas'|'picoles'} qual @param {number} n */
export function conta(m, qual, n) { m.e.estoque[qual] = n; m.emite('estoque', { qual, n }); }

export const estoque = {
  nome: 'estoque',
  /** @param {M} m */
  inicia(m) {
    const P = m.P.estoque;
    m.r.estoque = { vazio: {}, quebrados: 0 };
    m.e.vaos = {};
    for (const v of VAOS) m.e.vaos[v] = { n: P.vao, max: P.vao };
    if (m.e.dia === P.faltaDesde) m.e.vaos[P.faltaVao].n = P.faltaN;           // estreia do vão vazio
    m.e.estoque = { engradados: P.engradados, caixasGondola: P.caixasGondola, pilha: P.pilha, cestinhas: P.cestinhas, picoles: m.e.dia >= P.picoleDesde ? P.picoles : 0 };
  },
  passo() {},
  /** Tira uma unidade. Picolé vendido não desconta dos que se dá. @param {M} m @param {string} vao @returns {boolean} */
  tira(m, vao) {
    const v = m.e.vaos[vao];
    if (!v) return vao === 'picole';
    if (v.n < 1) return false;
    poe(m, vao, v.n - 1);
    return true;
  },
  /** @param {M} m @param {string} vao */
  devolve(m, vao) { const v = m.e.vaos[vao]; if (v) poe(m, vao, v.n + 1); },
  /** De onde viria a reposição; null = não há mais. @param {M} m @param {string} vao @returns {'engradado'|'pilha'|'caixa'|null} */
  podeRepor(m, vao) {
    const s = m.e.estoque, q = PRODUTOS[vao];
    if (!q || !q.repoe) return null;
    return q.repoe === 'engradado' ? s.engradados ? 'engradado' : null : s.pilha ? 'pilha' : s.caixasGondola ? 'caixa' : null;
  },
  /** O Gustavo pôs a caixa no vão. Com o carrinho de carga do Tião, enche também os dois vãos mais perto. @param {M} m @param {string} vao @returns {boolean} */
  repoe(m, vao) {
    const de = estoque.podeRepor(m, vao), s = m.e.estoque;
    if (!de) return false;
    const qual = de === 'engradado' ? 'engradados' : de === 'pilha' ? 'pilha' : 'caixasGondola';
    conta(m, qual, s[qual] - 1);
    const a = VAGAS[vao], lista = [vao];
    if (m.e.presentes.includes(7)) lista.push(...VAOS.filter(v => v !== vao && VAGAS[v].zona === a.zona).sort((x, y) => Math.abs(VAGAS[x].z - a.z) - Math.abs(VAGAS[y].z - a.z)).slice(0, 2));
    for (const v of lista) if (m.e.vaos[v].n < m.e.vaos[v].max) poe(m, v, m.e.vaos[v].max);
    return true;
  },
  /** Vão zerado há mais tempo que o limite, para o Gustavo ir sozinho. @param {M} m @returns {string|null} */
  esquecido(m) {
    let melhor = null;
    for (const v in m.r.estoque.vazio) if (m.t - m.r.estoque.vazio[v] > m.P.gustavo.sozinhoApos && (!melhor || m.r.estoque.vazio[v] < m.r.estoque.vazio[melhor]) && estoque.podeRepor(m, v)) melhor = v;
    return melhor;
  },
  /** @param {M} m */
  pegaCestinha(m) { const n = m.e.estoque.cestinhas; if (n < 1) return false; conta(m, 'cestinhas', n - 1); return true; },
  /** @param {M} m */
  guardaCestinha(m) { conta(m, 'cestinhas', m.e.estoque.cestinhas + 1); },
  /** @param {M} m @param {any} c */
  comando(m, c) {
    if (c.c !== 'picole') return false;
    const p = m.pessoa(c.pessoa), P = m.P.estoque;
    if (m.e.dia < P.picoleDesde || m.e.modo === 'livia') return recusa(m, c.c, 'ainda não');
    if (!m.e.estoque.picoles) return recusa(m, c.c, 'acabou');
    if (!p || p.tipo !== 'cliente' || p.z < 0 || p.ganhou) return recusa(m, c.c, 'para ninguém');
    p.ganhou = true; p.carinhos++; humor(m, p, m.P.humor.picole, 'picole'); perde(m, P.picoleCusto);
    conta(m, 'picoles', m.e.estoque.picoles - 1); m.emite('pessoa.sorriu', { id: p.id });
    return true;
  },
};
