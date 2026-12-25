// As quatro correntes (GDD 11.2): cheiro, barulho, chão e luz.
/** @import {M} from './ponte.js' */
/** @import {PessoaInterna} from '../../contratos/tipos.js' */
import { POSTOS_PLANTA, VAGAS, OBSTACULOS } from '../../contratos/planta.js';
import { dist } from '../../comum/mat.js';
import { humor, pede, gesto, fala } from './ponte.js';
import { recusa } from './postos.js';
import { estoque, conta } from './estoque.js';
import { adianta } from './diretor.js';
import { ouviu } from './furto.js';

const PORTAS = 8, Z0 = 5, PASSO_PORTA = .95, FRENTE = 1.15;
/** Centro da porta i das geladeiras, em Z. @param {number} i */
export const zDaPorta = i => Z0 + (i + .5) * PASSO_PORTA;
/** @param {number} z */ const portaEm = z => Math.max(0, Math.min(PORTAS - 1, Math.floor((z - Z0) / PASSO_PORTA)));

// ─────────────── barulho ───────────────
/** @param {M} m @param {number} x @param {number} z @param {number} raio @param {string} fonte */
export function barulho(m, x, z, raio, fonte) {
  m.barulhos.push({ x, z, raio, t: m.t, fonte });
  m.emite('barulho', { x, z, raio, fonte });
  ouviu(m, x, z);
}

// ─────────────── chão ───────────────
/** @param {M} m @param {'poca'|'caixas'|'cestinha'} tipo @param {number} x @param {number} z @param {string[]} [itens] @param {boolean} [soItem] caiu sem cestinha
 * @returns {number|null} id */
export function suja(m, tipo, x, z, itens = [], soItem = false) {
  const P = m.P.chao;
  if (tipo === 'poca') {
    if (m.e.chao.filter(c => c.tipo === 'poca').length >= P.pocas) return null;
    if (m.e.chao.some(c => c.tipo === 'poca' && dist(c.x - x, c.z - z) < .6)) return null;
  }
  // nada nasce dentro de móvel nem em cima de vaga de atendimento
  const r = P.raio[tipo];
  for (const o of OBSTACULOS) {
    if (o.r || z < o.z0 - r || z > o.z1 + r || x <= o.x0 - r || x >= o.x1 + r) continue;
    x = x < (o.x0 + o.x1) / 2 ? o.x0 - r - .02 : o.x1 + r + .02;
  }
  const id = ++m.r.correntes.id;
  m.e.chao.push({ id, tipo, x, z, r, desde: m.t, itens: itens.slice() });
  m.r.correntes.pisou[id] = [];
  if (soItem) m.r.correntes.soItem[id] = true;
  m.emite('chao', { id, tipo, x, z, liga: true });
  if (tipo === 'cestinha') barulho(m, x, z, m.P.barulho.cestinha, 'cestinha');
  return id;
}
/** Seca, levanta ou recolhe. Os produtos voltam aos vãos; cestinha, à pilha. @param {M} m @param {number} id @returns {string[]} */
export function limpa(m, id) {
  const i = m.e.chao.findIndex(c => c.id === id);
  if (i < 0) return [];
  const c = m.e.chao[i], itens = c.itens || [];
  m.e.chao.splice(i, 1); delete m.r.correntes.pisou[id];
  for (const v of itens) estoque.devolve(m, v);
  if (c.tipo === 'cestinha' && !m.r.correntes.soItem[id]) estoque.guardaCestinha(m);
  if (c.tipo === 'caixas') conta(m, 'pilha', m.e.estoque.pilha + m.r.correntes.caidas);
  if (c.tipo === 'caixas') m.r.correntes.caidas = 0;
  m.emite('chao', { id, tipo: c.tipo, x: c.x, z: c.z, liga: false });
  return itens;
}
/** Pilha de caixas da direita vem abaixo (esbarrão, ou a Lívia em cima). @param {M} m @returns {boolean} */
export function derrubaPilha(m) {
  const n = m.e.estoque.pilha;
  if (n < m.P.chao.cai || m.e.chao.some(c => c.tipo === 'caixas')) return false;
  m.r.correntes.caidas = n - 1; conta(m, 'pilha', 1);
  const x = 7.85, z = 2.4;
  suja(m, 'caixas', x, z); barulho(m, x, z, m.P.barulho.caixas, 'caixas');
  return true;
}
/** Quem pisa na poça depressa. @param {M} m */
function escorregoes(m) {
  const P = m.P.chao;
  for (const c of m.e.chao) {
    if (c.tipo !== 'poca') continue;
    const L = m.r.correntes.pisou[c.id];
    for (const p of m.gente) {
      if (p.tipo !== 'cliente' || L.includes(p.id) || dist(p.x - c.x, p.z - c.z) > c.r + .12) continue;
      if (p.vel <= P.escorregaVel) continue;
      L.push(p.id);
      if (!m.rng.eventos.chance(P.escorrega)) continue;
      gesto(m, p, 'escorrega', P.escorregaDura, { trava: true });
      m.r.conta.escorregoes++;
      m.emite('pessoa.escorregou', { id: p.id, x: p.x, z: p.z });
      humor(m, p, m.P.humor.escorrega, 'escorregou');
      const solto = p.cesta.findIndex(i => m.e.vaos[i]);
      if (solto >= 0) { const [item] = p.cesta.splice(solto, 1), l = p.lista.find(i => i.item === item && i.feito); if (l) l.feito = false; estoque.devolve(m, item); m.emite('pessoa.devolveu', { id: p.id, item, vao: item }); }
      barulho(m, p.x, p.z, m.P.barulho.escorregao, 'escorregao');
    }
  }
  if (m.e.estoque.pilha >= P.cai) for (const p of m.gente) {
    const perto = p.x > 7.9 && p.z > 1 && p.z < 3.3, r = m.r.correntes.esbarrou;
    if (perto && p.vel > P.esbarraVel && !r.includes(p.id)) { r.push(p.id); if (m.rng.eventos.chance(P.esbarra)) derrubaPilha(m); }
  }
}

// ─────────────── cheiro ───────────────
/** A fornada dourada. @param {M} m */
export function solta(m) {
  const P = m.P.cheiro, [x, z] = POSTOS_PLANTA.padaria.objeto.assadeira;
  m.e.cheiro = { id: ++m.r.correntes.id, ate: m.t + P.dura, x, z };
  m.r.correntes.cheirou = []; m.r.correntes.quis = 0;
  m.emite('cheiro', { liga: true, x, z, raio: P.raio });
  adianta(m, P.adianta);
}
/** @param {M} m */
function cheiro(m) {
  const c = m.e.cheiro, P = m.P.cheiro, r = m.r.correntes;
  if (!c) return;
  if (m.t >= c.ate) { m.e.cheiro = null; m.emite('cheiro', { liga: false, x: c.x, z: c.z, raio: P.raio }); return; }
  for (const p of m.gente) {
    if (p.tipo !== 'cliente' || p.saiu || p.escondeu || r.cheirou.includes(p.id) || dist(p.x - c.x, p.z - c.z) > P.raio) continue;
    r.cheirou.push(p.id); humor(m, p, m.P.humor.cheiro, 'cheiro');
    if (p.pagou || p.pedidao || p.abrigo || p.lista.some(i => i.item === 'pao') || r.quis >= P.pessoas || !m.rng.eventos.chance(P.chance)) continue;
    r.quis++; p.lista.push({ item: 'pao', n: P.paes[m.rng.eventos.inteiro(P.paes.length)] });
    fala(m, p, 'cliente.cheirinho');
  }
}

// ─────────────── geladeiras e luz ───────────────
/** @param {M} m @param {number} i @param {boolean} abre */
function geladeira(m, i, abre) {
  if (m.e.geladeiras[i] === abre) return;
  m.e.geladeiras[i] = abre; m.e.geladeirasDesde[i] = m.t; m.r.correntes.pingou[i] = false;
  m.emite('geladeira', { porta: i, aberta: abre, x: .75, z: zDaPorta(i) });
}
/** Ao pegar bebida: a porta abre, e às vezes é esquecida. @param {M} m @param {PessoaInterna} p @param {string} vao */
export function pegouBebida(m, p, vao) {
  if (!VAGAS[vao] || VAGAS[vao].movel !== 'geladeiras') return;
  const i = portaEm(VAGAS[vao].z), P = m.P;
  geladeira(m, i, true);
  const esquece = m.e.dia >= P.luz.desde && m.rng.eventos.chance(m.e.ar === 'quente' ? P.ar.esquece : P.luz.aberta);
  if (esquece) m.r.correntes.viu[i] = [p.id]; else m.r.correntes.fechaEm[i] = m.t + 1.2;
}
/** @param {M} m */
function geladeiras(m) {
  const r = m.r.correntes, P = m.P.luz;
  for (let i = 0; i < PORTAS; i++) {
    if (!m.e.geladeiras[i]) continue;
    if (r.fechaEm[i]) { if (m.t >= r.fechaEm[i]) { r.fechaEm[i] = 0; geladeira(m, i, false); } continue; }
    const z = zDaPorta(i);
    for (const p of m.gente) {
      if (p.x > 1.75 || p.z < z - .4 || p.z > z + .4 || r.viu[i].includes(p.id) || p.tipo === 'menina') continue;
      r.viu[i].push(p.id);
      if (m.rng.eventos.chance(P.fecham)) { geladeira(m, i, false); break; }
    }
    if (m.e.geladeiras[i] && !r.pingou[i] && m.t - m.e.geladeirasDesde[i] > P.pinga) { r.pingou[i] = true; suja(m, 'poca', FRENTE + .12, z); }
  }
}
/** @param {M} m @param {'normal'|'piscando'|'apagao'} estado */
function luz(m, estado) {
  m.e.luz.piscando = estado === 'piscando'; m.e.luz.apagao = estado === 'apagao'; m.r.correntes.luzDesde = m.t;
  if (estado === 'apagao') { m.e.objetos.quadro = false; m.r.conta.apagoes++; m.r.correntes.pediu = false; }
  m.emite('luz', { estado });
}
/** O Gustavo religou. @param {M} m */
export function religa(m) { m.e.objetos.quadro = true; m.r.correntes.sobra = 0; if (m.e.luz.apagao || m.e.luz.piscando) luz(m, 'normal'); }
/** @param {M} m */ export const apaga = m => { if (!m.e.luz.apagao) luz(m, 'apagao'); };
/** @param {M} m @param {number} dt */
function energia(m, dt) {
  const P = m.P.luz, e = m.e, r = m.r.correntes, forno = /** @type {any} */ (e.postos.padaria.obra).forno;
  e.luz.carga = P.base + (forno === 'ASSANDO' ? P.forno : 0) + (e.ar === 'quente' ? e.presentes.includes(2) ? m.P.ar.calorToldo : m.P.ar.calor : 0) + P.porta * e.geladeiras.filter(Boolean).length;
  if (e.dia < P.desde) return;
  const passou = e.luz.carga > (e.presentes.includes(3) ? P.limiteNovo : P.limite);
  if (e.luz.apagao) {
    if (!r.pediu && m.t - r.luzDesde > P.sozinho && pede(m, 'quadro', 'quadro')) r.pediu = true;
    return;
  }
  if (e.luz.piscando) { if (!passou) luz(m, 'normal'); else if (m.t - r.luzDesde > P.pisca) luz(m, 'apagao'); return; }
  r.sobra = passou ? r.sobra + dt : 0;
  if (r.sobra >= P.aguenta) { r.sobra = 0; luz(m, 'piscando'); }
}

export const correntes = {
  nome: 'correntes', barulho, suja, limpa, religa, pegouBebida, derrubaPilha, zDaPorta,
  /** @param {M} m */
  inicia(m) {
    m.e.luz = { piscando: false, apagao: false, carga: m.P.luz.base }; m.e.chao = []; m.e.cheiro = null;
    m.e.geladeiras = Array(PORTAS).fill(false); m.e.geladeirasDesde = Array(PORTAS).fill(0);
    m.r.correntes = { id: 0, pisou: {}, soItem: {}, caidas: 0, esbarrou: [], cheirou: [], quis: 0, fechaEm: Array(PORTAS).fill(0), viu: Array.from({ length: PORTAS }, () => []), pingou: Array(PORTAS).fill(false), luzDesde: 0, sobra: 0, pediu: false };
  },
  /** @param {M} m @param {number} dt */
  passo(m, dt) {
    while (m.barulhos.length && m.t - m.barulhos[0].t > m.P.barulho.dura) m.barulhos.shift();
    if (m.e.modo === 'livia') return;
    geladeiras(m); energia(m, dt); cheiro(m); escorregoes(m);
  },
  /** @param {M} m @param {any} c */
  comando(m, c) {
    if (c.c === 'geladeira') {
      if (!m.e.geladeiras[c.porta]) { if (m.e.modo !== 'livia') return recusa(m, c.c, 'já fechada'); geladeira(m, c.porta, true); m.r.correntes.fechaEm[c.porta] = m.t + 2; return true; }
      m.r.correntes.fechaEm[c.porta] = 0; geladeira(m, c.porta, false); barulho(m, .75, zDaPorta(c.porta), m.P.barulho.geladeira, 'geladeira');
      return true;
    }
    if (c.c === 'quadro') {
      if (!m.e.luz.apagao) return recusa(m, c.c, 'luz acesa');
      if (m.r.correntes.pediu || pede(m, 'quadro', 'quadro')) { m.r.correntes.pediu = true; return true; }
      return recusa(m, c.c, 'ocupado');
    }
    return false;
  },
};
