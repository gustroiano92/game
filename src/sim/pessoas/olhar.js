// Para onde cada cabeça vira (GDD 8.3): barulho > furto visto > quem fala com ela > produto > caminho.
/** @import {Mundo, PessoaInterna, Corpo} from '../../contratos/tipos.js' */
import { VAGAS, OBSTACULOS } from '../../contratos/planta.js';
import { QUEM_ATENDE } from './corpo.js';
import { baixo } from './decisao.js';

const PESO = { barulho: 4, furto: 3, fala: 2, produto: 1 }, FRENTE = /** @type {const} */ ({ tipo: 'frente' });
/** @param {Mundo} m @param {PessoaInterna} p @param {Corpo['olhar']} alvo @param {number} dur @param {'barulho'|'furto'|'fala'|'produto'} prioridade */
export function olhaPara(m, p, alvo, dur, prioridade) {
  const peso = PESO[prioridade];
  if (p.olhaAte > m.t && p.olhaPeso > peso) return;
  p.corpo.olhar = alvo; p.olhaAte = m.t + dur; p.olhaPeso = peso;
}
/** O ponto da prateleira de cada produto: a face do móvel em frente à vaga. */
const PRODUTO = Object.fromEntries(Object.entries(VAGAS).map(([k, v]) => {
  const o = OBSTACULOS.find(q => q.movel === v.movel);
  const x = v.rumo === 0 ? v.x : v.rumo > 0 ? o.x0 + .15 : o.x1 - .15, z = v.rumo === 0 ? (o.z0 + o.z1) / 2 : v.z;
  return [k, Object.freeze({ tipo: 'ponto', x, y: baixo(k) ? .7 : 1.15, z })];
}));
/** @type {Map<string, any>} */ const porId = new Map();
const pessoaA = id => { let a = porId.get(id); if (!a) { if (porId.size > 400) porId.clear(); a = Object.freeze({ tipo: 'pessoa', id }); porId.set(id, a); } return a; };

/** @param {any} m @param {number} dt */
export function passoOlhar(m, dt) {
  for (const b of m.barulhos) {
    if (b.t < m.t - dt * 1.5) continue;
    const alvo = { tipo: /** @type {const} */ ('ponto'), x: b.x, y: 1, z: b.z };
    for (const p of m.gente) { const dx = p.x - b.x, dz = p.z - b.z, d2 = dx * dx + dz * dz; if (d2 < b.raio * b.raio && d2 > .3) olhaPara(m, p, alvo, 1.4, 'barulho'); }
  }
  for (const p of m.gente) {
    if (p.olhaAte > m.t) { const o = p.corpo.olhar; if (o.tipo !== 'pessoa' || m.pessoa(o.id)) continue; }
    p.olhaPeso = 0;
    let alvo = FRENTE;
    if (p.estado === 'CONVERSA' && p.com) alvo = pessoaA(p.com);
    else if (p.estado === 'ATENDIDO' && p.fila) alvo = pessoaA(QUEM_ATENDE[p.fila.posto]);
    else if (p.vaga && PRODUTO[p.vaga] && p.parado && p.tipo === 'cliente') alvo = PRODUTO[p.vaga];
    else if (p.posto && p.parado && m.e.postos[p.posto] && m.e.postos[p.posto].cliente && !p.cabecaBaixa) alvo = pessoaA(m.e.postos[p.posto].cliente);
    p.corpo.olhar = alvo;
  }
}
