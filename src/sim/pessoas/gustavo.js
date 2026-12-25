// Gustavo, um corpo só (GDD 10.5): forno, corre, faz uma coisa por vez, volta. Guarda até duas tarefas.
/** @import {PessoaInterna} from '../../contratos/tipos.js' */
import { VAGAS, PONTOS } from '../../contratos/planta.js';
import { VAOS } from '../../contratos/produtos.js';
import { dist, rumoDe } from '../../comum/mat.js';
import { registraEstado, muda, vaiPara, para, faz, gesto, fala, livre } from './estados.js';
import { G } from './numeros.js';

/** @typedef {any} M */
/** @typedef {any} P */
const FORNO = { x: PONTOS.forno[0], z: PONTOS.forno[1] }, CARRINHO = { x: 2.05, z: 14.85 };
/** De onde ele tira o que vai repor, sempre à vista. */
const FONTES = { engradado: { x: .72, z: 15.3 }, caixa: { x: 2.5, z: 12.05 }, pilha: { x: 8.05, z: 2.4 } };

/** @param {M} m @returns {boolean} */
export function noForno(m) { const p = m.pessoa('gustavo'); return !!p && p.estado === 'DENTRO'; }
/** @param {M} m */ const entregando = m => m.regras.forno.entregando(m);
/** @param {M} m @param {any} t @param {'aceita'|'cheio'|'comeca'|'acaba'} fase */
const avisa = (m, t, fase) => { const p = m.pessoa('gustavo'); m.emite('gustavo', { tarefa: t.tipo, ref: t.ref, fase, x: p.x, z: p.z }); };
/** Ainda há o que fazer? @param {M} m @param {{tipo:string, ref:any}} t */
function vale(m, t) {
  if (t.tipo === 'repor') { const v = m.e.vaos[t.ref]; return !!v && v.n < v.max && !!m.regras.estoque.podeRepor(m, t.ref); }
  if (t.tipo === 'quadro') return !m.e.objetos.quadro;
  if (t.tipo === 'puxao') { const q = m.pessoa(t.ref); return !!q && q.estado === 'PEGO'; }
  return m.e.chao.some(c => c.id === t.ref && c.tipo === t.tipo);
}
/** Chama o Gustavo. false = está cheio ou não há o que fazer. @param {M} m @param {string} tipo @param {any} ref @returns {boolean} */
export function pede(m, tipo, ref) {
  const p = m.pessoa('gustavo'), t = { tipo, ref }, fila = m.e.gustavo.tarefas;
  if (!p || !vale(m, t)) return false;
  if (fila.some(q => q.tipo === tipo && q.ref === ref) || p.tarefa && p.tarefa.tipo === tipo && p.tarefa.ref === ref) return true;
  if (fila.length >= m.P.gustavoTarefas) { avisa(m, t, 'cheio'); if (!p.gesto) gesto(m, p, 'negaCabeca', 0, { trava: false }); return false; }
  fila.push(t); avisa(m, t, 'aceita'); if (!p.gesto) gesto(m, p, 'joinha', 0, { trava: false }); fala(m, p, fila.length > 1 ? 'gustavo.calma' : 'gustavo.indo');
  return true;
}
/** Puxão certo: passa na frente de tudo, menos do que já está nos braços. @param {M} m @param {PessoaInterna} q */
export function acode(m, q) {
  const p = m.pessoa('gustavo'), t = { tipo: 'puxao', ref: q.id };
  if (!p) return;
  if (p.estado === 'FAZ' || p.caixa || p.estado === 'DENTRO' && entregando(m)) { m.e.gustavo.tarefas.unshift(t); return; }
  if (p.tarefa) m.e.gustavo.tarefas.unshift(p.tarefa);
  muda(m, p, 'CORRE', { t });
}
/** A próxima que ainda vale. @param {M} m @param {P} p @returns {boolean} */
function proxima(m, p) {
  const fila = m.e.gustavo.tarefas;
  while (fila.length) { const t = fila.shift(); if (vale(m, t)) { muda(m, p, 'CORRE', { t }); return true; } avisa(m, t, 'acaba'); }
  return false;
}

registraEstado('DENTRO', {
  entra(m, p) { p.tarefa = null; p.rumoAlvo = Math.PI; p.expressao = 'esbaforido'; faz(m, p, 'ofega', 3); p.entregou = false; },
  passo(m, p) {
    const forno = m.e.postos.padaria.obra.forno;
    if (forno !== 'ENTREGA') p.entregou = false;
    else if (!p.entregou && p.parado) {                               // da boca do forno ao carrinho, com a fornada nos braços
      p.entregou = true; p.maoR = 'assadeira'; faz(m, p, 'carregaCaixa');
      vaiPara(m, p, CARRINHO, { vel: G.gustavo.fornoVel, rumo: 2.2, aoChegar: () => gesto(m, p, 'poeCesta', .7, { contato: () => { p.maoR = null; p.fazendo = null; }, fim: () => vaiPara(m, p, FORNO, { vel: G.gustavo.fornoVel, rumo: Math.PI }) }) });
    }
    if (entregando(m)) return;
    if (m.e.gustavo.tarefas.length) { proxima(m, p); return; }
    if (forno === 'VAZIO' && m.tick % 30 === 0 && m.e.fase === 'LOJA') { const v = m.regras.estoque.esquecido(m); if (v) { m.e.gustavo.tarefas.push({ tipo: 'repor', ref: v }); proxima(m, p); } }
  },
  sai(m, p) { if (p.maoR === 'assadeira') p.maoR = null; },
});

/** Um lugar em pé junto do vão, sem tirar o lugar de ninguém. @param {M} m @param {P} p @param {string} vao */
function juntoAoVao(m, p, vao) {
  const v = VAGAS[vao]; let melhor = null, n0 = -Infinity;
  for (const [dx, dz] of [[0, 0], [0, .65], [0, -.65], [0, 1.1], [0, -1.1], [.65, 0], [-.65, 0]]) {
    const x = v.x + dx, z = v.z + dz; if (m.nav.folga(x, z, false) < .265) continue;
    let d = 1; for (const q of m.gente) if (q !== p) d = Math.min(d, dist(q.x - x, q.z - z));
    const n = (d < .5 ? -3 : 0) - dist(dx, dz) - (!dx && !dz && !livre(m, vao, p) ? 1 : 0); if (n > n0) { n0 = n; melhor = { x, z }; }
  }
  return melhor || { x: v.x, z: v.z };
}
registraEstado('CORRE', {
  entra(m, p, { t }) {
    p.tarefa = t; p.prioridade = 9; p.correDesde = m.t; avisa(m, t, 'comeca');
    if (t.tipo === 'repor' && !p.caixa) {
      const de = m.regras.estoque.podeRepor(m, t.ref);
      corre(m, p, FONTES[de], .25, () => gesto(m, p, 'pegaBaixo', G.gustavo.pega, { fim: () => { p.caixa = true; p.maoR = de === 'engradado' ? 'engradado' : 'caixa'; faz(m, p, 'carregaCaixa'); corre(m, p, juntoAoVao(m, p, t.ref), .2, () => muda(m, p, 'FAZ')); } }));
      return;
    }
    corre(m, p, onde(m, p, t), t.tipo === 'puxao' ? G.gustavo.alcance : t.tipo === 'quadro' ? .2 : t.tipo === 'caixas' ? .95 : .62, () => muda(m, p, 'FAZ'));
  },
  passo(m, p) {
    if (m.tick % 15) return;
    if (!vale(m, p.tarefa) && !p.caixa) { avisa(m, p.tarefa, 'acaba'); if (!proxima(m, p)) muda(m, p, 'VOLTA'); return; }
    // lugar tomado e gente em volta: faz dali mesmo, se está perto
    if (m.t - p.correDesde > 9 && !p.gesto) { const a = onde(m, p, p.tarefa); if (p.tarefa.tipo !== 'puxao' && (p.tarefa.tipo !== 'repor' || p.caixa) && dist(a.x - p.x, a.z - p.z) < 2) { para(m, p); muda(m, p, 'FAZ'); } }
  },
});
/** @param {M} m @param {P} p @param {{x:number,z:number}} alvo @param {number} perto @param {()=>void} aoChegar */
const corre = (m, p, alvo, perto, aoChegar) => vaiPara(m, p, alvo, { vel: m.P.gustavoVel, perto, tolera: 1, aoChegar });
/** @param {M} m @param {P} p @param {any} t */
function onde(m, p, t) {
  if (t.tipo === 'repor') return VAGAS[t.ref];
  if (t.tipo === 'quadro') return { x: PONTOS.quadroPega[0], z: PONTOS.quadroPega[1] };
  if (t.tipo === 'puxao') { const q = m.pessoa(t.ref); return q ? { x: q.x, z: q.z } : p; }
  const c = m.e.chao.find(q => q.id === t.ref); return c ? { x: c.x, z: c.z } : p;
}
const COMO = { repor: 'repoe', poca: 'rodo', caixas: 'levantaCaixas', cestinha: 'levantaCaixas', quadro: 'quadroLuz' };
registraEstado('FAZ', {
  entra(m, p) {
    const t = p.tarefa, T = m.P.gustavo, a = onde(m, p, t);
    p.prioridade = 8; if (dist(a.x - p.x, a.z - p.z) > .05) p.rumoAlvo = rumoDe(p.x, p.z, a.x, a.z);
    if (t.tipo === 'repor') p.rumoAlvo = VAGAS[t.ref].rumo; if (t.tipo === 'quadro') p.rumoAlvo = -Math.PI / 2;
    if (t.tipo === 'puxao') { fala(m, p, 'gustavo.cheguei'); const q = m.pessoa(t.ref); if (q) m.regras.furto.gustavoChegou(m, q); p.ate = m.t + 1.2; faz(m, p, 'ofega'); return; }
    const dur = t.tipo === 'repor' ? m.e.presentes.includes(7) ? T.reporCarga : T.repor : T[t.tipo];
    p.ate = m.t + dur; faz(m, p, COMO[t.tipo], dur, t.tipo === 'repor' ? t.ref : null); fala(m, p, 'gustavo.cheguei');
  },
  passo(m, p) {
    if (m.t < p.ate) return;
    const t = p.tarefa;
    if (t.tipo === 'repor') { m.regras.estoque.repoe(m, t.ref); p.caixa = false; p.maoR = null; }
    else if (t.tipo === 'quadro') m.regras.correntes.religa(m);
    else if (t.tipo !== 'puxao') m.regras.correntes.limpa(m, t.ref);
    avisa(m, t, 'acaba'); p.tarefa = null;
    if (!proxima(m, p)) muda(m, p, 'VOLTA');
  },
});
registraEstado('VOLTA', {
  entra(m, p) { p.tarefa = null; p.prioridade = 7; p.maoR = null; p.caixa = false; vaiPara(m, p, FORNO, { vel: G.gustavo.volta, rumo: Math.PI, aoChegar: () => muda(m, p, 'DENTRO') }); },
  passo(m, p) { if (m.e.gustavo.tarefas.length) proxima(m, p); },
});
/** O comando do dedo. @param {M} m @param {any} c @returns {string|null} por que não deu */
export function comandoGustavo(m, c) {
  const t = { tipo: c.tipo, ref: c.ref };
  if (c.tipo === 'repor' ? !VAOS.includes(c.ref) : !m.e.chao.some(q => q.id === c.ref && q.tipo === c.tipo)) return 'nada ali';
  if (!vale(m, t)) return 'sem estoque';
  return pede(m, c.tipo, c.ref) ? null : 'cheio';
}
