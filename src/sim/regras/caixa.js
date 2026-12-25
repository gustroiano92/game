// Os dois caixas (GDD 6.3), o humor da Vitoria (10.3) e a corrente do caixa 2.
/** @import {M} from './ponte.js' */
/** @import {PessoaInterna, Caixa, EstadoPosto, Posto} from '../../contratos/tipos.js' */
import { PRODUTOS } from '../../contratos/produtos.js';
import { POSTOS_PLANTA } from '../../contratos/planta.js';
import { MOEDAS } from '../../contratos/comandos.js';
import { humor, noPosto } from './ponte.js';
import { velocidade, olhando } from './embalo.js';
import * as posto from './postos.js';
import { vende, perde } from './economia.js';
import { barulho } from './correntes.js';

const NOMES = /** @type {('caixa1'|'caixa2')[]} */ (['caixa1', 'caixa2']), QUEM = { caixa1: 'vitoria', caixa2: 'kethelyn' };
/** @param {EstadoPosto} e @returns {Caixa} */ const O = e => /** @type {Caixa} */ (e.obra);

/** O que a pessoa leva, na ordem em que pegou: cestinha e mão. Pão e frios já vêm com o valor. @param {PessoaInterna} p */
export function itensDe(p) {
  const lista = p.cesta.slice();
  for (const mao of [p.maoR, p.maoL]) if (mao && PRODUTOS[mao] && !(mao === 'pao' || mao === 'frios')) lista.push(mao);
  return lista;
}
/** @param {PessoaInterna} p @param {string} item @param {Record<string,number>} usados */
function precoDe(p, item, usados) {
  if (item !== 'pao' && item !== 'frios') return PRODUTOS[item].preco;
  const l = /** @type {any[]} */ (p.lista).filter(i => i.item === item && i.preco !== undefined), i = l[usados[item] = (usados[item] ?? -1) + 1] || l[0];
  return i ? i.preco : PRODUTOS[item].preco;
}
/** @param {M} m @param {PessoaInterna} p @param {Posto} [qual] */
export function atende(m, p, qual = p.fila ? p.fila.posto : 'caixa1') {
  const e = m.e.postos[qual], o = O(e), r = m.r.caixa[qual], usados = {};
  if (posto.ocupado(m, e, p)) return;
  posto.chega(m, e, p, { tipo: 'caixa' });
  o.esteira = itensDe(p).map(item => ({ id: ++m.r.caixa.id, item, preco: precoDe(p, item, usados), passou: false }));
  Object.assign(o, { atual: o.esteira.length ? o.esteira[0].id : 0, total: 0, frase: 0, falhas: 0, pagamento: null });
  Object.assign(r, { bip: -9, quebrou: false, trava: 0, pagaEm: 0 });
  if (qual === 'caixa1') { r.entediada = humorVitoria(m) === 'entediada'; posto.diz(m, 'vitoria', m.rng.eventos.chance(.5) ? 'vitoria.cpf' : 'vitoria.hum'); }
  else posto.diz(m, 'kethelyn', 'kethelyn.oi');
}

/** Humor da Vitoria, sempre com causa. @param {M} m @returns {'emburrada'|'entediada'|'impaciente'|'irritada'|'cansada'} */
export function humorVitoria(m) {
  const P = m.P.vitoria, e = m.e.postos.caixa1, r = m.r.caixa;
  if (m.t < r.irritadaAte) return 'irritada';
  if (m.e.dia >= P.cansaDesde && m.e.objetos.latinha && m.e.x > P.cansaEm) return 'cansada';
  if (e.fila.length >= P.impacienteFila) return 'impaciente';
  if (!e.cliente && !e.fila.length && m.t - m.r.trabalho.caixa1.livreDesde > P.entediaApos) return 'entediada';
  return 'emburrada';
}
/** Alguém saiu chateado, ou a Kethelyn dançou com fila na frente dela. @param {M} m */
export function irrita(m) { m.r.caixa.irritadaAte = m.t + m.P.vitoria.irritadaDura; }

/** Tempo do atendimento sozinho, em s, sem embalo. @param {M} m @param {'caixa1'|'caixa2'} qual @param {number} itens */
function duracao(m, qual, itens) {
  const P = m.P.caixa, V = m.P.vitoria, base = P.auto + P.porItem * itens;
  if (qual === 'caixa2') return base * P.kethelyn;
  const h = humorVitoria(m);
  return base * P.vitoria * (h === 'impaciente' ? V.impaciente : h === 'cansada' ? V.cansada : 1) * (m.r.caixa.caixa1.entediada ? V.entediada : 1);
}
/** Espera estimada para quem entrar agora nesta fila, em s. @param {M} m @param {'caixa1'|'caixa2'} qual */
export function espera(m, qual) {
  const e = m.e.postos[qual];
  if (!aberto(m, qual)) return Infinity;
  let s = e.fase === 'ABRINDO' ? m.P.caixa.abre : 0;
  for (const id of e.fila) { const p = m.pessoa(id); s += duracao(m, qual, p ? Math.max(1, itensDe(p).length) : 2) * (id === e.cliente ? 1 - e.progresso : 1); }
  return s / velocidade(m, qual);
}
/** @param {M} m @param {Posto} qual */
export const aberto = (m, qual) => m.e.postos[qual].liberado && m.e.postos[qual].fase !== 'FECHADO' && m.e.postos[qual].fase !== 'FECHANDO';

/** @param {M} m @returns {boolean} */
export function abre(m) {
  const e = m.e.postos.caixa2;
  if (!e.liberado || e.fase !== 'FECHADO') return false;
  posto.fase(m, e, 'ABRINDO'); m.emite('caixa2.fase', { para: 'ABRINDO' });
  posto.ordena(m, 'kethelyn', 'soltaCorrente', m.P.caixa.abre, 'ABRINDO', 'corrente'); posto.diz(m, 'kethelyn', 'kethelyn.livre');
  return true;
}
/** @param {M} m */
function corrente(m) {
  const e = m.e.postos.caixa2, P = m.P.caixa, T = m.r.trabalho.caixa2;
  if (!e.liberado) return;
  if (e.fase === 'FECHADO') { if ((m.e.postos.caixa1.fila.length >= P.abreFila || e.fila.length) && (m.e.fase === 'LOJA' || m.e.fase === 'ULTIMOS')) abre(m); return; }
  if (e.fase === 'ABRINDO' && m.t - e.desde >= P.abre) { m.e.objetos.corrente = 'solta'; T.livreDesde = m.t; posto.fase(m, e, 'LIVRE'); m.emite('caixa2.fase', { para: 'LIVRE' }); return; }
  if (e.fase === 'LIVRE' && !e.fila.length && !T.espera && !olhando(m, 'caixa2') && m.t - T.livreDesde > P.fecha
    && !m.gente.some(p => p.x > .8 && p.x < 2.9 && p.z < 3.4 && p.z > -.4 && p.id !== 'kethelyn' && p.id !== 'vitoria')) {   // ninguém preso atrás da corrente
    posto.fase(m, e, 'FECHANDO'); m.emite('caixa2.fase', { para: 'FECHANDO' }); posto.ordena(m, 'kethelyn', 'soltaCorrente', P.fechando, 'FECHANDO', 'corrente'); return;
  }
  if (e.fase === 'FECHANDO' && m.t - e.desde >= P.fechando) { m.e.objetos.corrente = 'presa'; posto.fase(m, e, 'FECHADO'); m.emite('caixa2.fase', { para: 'FECHADO' }); }
}

/** @param {M} m @param {EstadoPosto} e @param {any} i @param {boolean} quebrada */
function bipa(m, e, i, quebrada) {
  const o = O(e), r = m.r.caixa[e.posto], falta = () => o.esteira.find(x => !x.passou);
  i.passou = true; o.total += i.preco;
  if (r.bip > 0 && m.t - r.bip > m.P.caixa.frase * posto.janela(m)) { r.quebrou = true; o.frase = 0; }
  if (quebrada) { r.quebrou = true; o.frase = 0; }
  o.frase++; r.bip = m.t;
  const f = falta(); o.atual = f ? f.id : 0;
  m.emite('caixa.bip', { posto: e.posto, item: i.item, nota: o.esteira.filter(x => x.passou).length, frase: o.frase });
}
/** Trocos que fecham com no máximo `max` peças, e quantas. @param {number} v @param {number[]} pecas do maior ao menor */
export function pecasDoTroco(v, pecas) { let n = 0; for (const q of pecas) while (v >= q - 1e-9) { v -= q; n++; } return v > 1e-9 ? 99 : n; }
/** @param {M} m @param {EstadoPosto} e */
function cobra(m, e) {
  const o = O(e), P = m.P.caixa, g = m.rng.eventos, r = m.r.caixa[e.posto];
  let tipo = /** @type {'cartao'|'pix'|'dinheiro'} */ (g.chance(P.pix) ? 'pix' : 'cartao'), falta = 0;
  if (m.e.dia >= P.dinheiroDesde && (g.chance(P.dinheiro) || m.e.luz.apagao)) {
    const pecas = MOEDAS.slice().reverse(), serve = [];
    // paga com nota redonda: o troco completa um múltiplo de 5
    for (let v = 1; v <= 40; v++) if ((o.total + v) % 5 === 0 && pecasDoTroco(v, pecas) <= P.pecas) serve.push(v);
    falta = serve.length ? serve[g.inteiro(serve.length)] : 2;
    if (m.e.dia >= P.centavosDesde && g.chance(P.centavos) && pecasDoTroco(falta - .5, pecas) <= P.pecas) falta -= .5;
    tipo = 'dinheiro';
  }
  o.pagamento = { tipo, falta }; r.pagaEm = falta ? 0 : m.t + P.cartao;
  posto.ordena(m, e.cliente, falta ? 'daDinheiro' : 'pagaCelular', falta ? 1.2 : P.cartao, 'ATENDIDO', QUEM[e.posto]);
  m.emite('caixa.pagamento', { posto: e.posto, tipo, falta });
}
/** Gaveta bate: compra paga. @param {M} m @param {EstadoPosto} e @param {PessoaInterna} p @param {boolean} mao */
function paga(m, e, p, mao) {
  const o = O(e), r = m.r.caixa[e.posto], P = m.P.caixa;
  p.pagou = true; vende(m, o.total);
  if (o.pagamento) o.pagamento.falta = 0;
  m.emite('caixa.fechou', { posto: e.posto, total: o.total });
  const resultado = !mao ? null : o.falhas > 1 ? 'passou' : o.falhas || r.quebrou ? 'bom' : 'cravou';
  const h = e.posto === 'caixa2' ? P.kethelynHumor : humorVitoria(m) === 'impaciente' ? P.vitoriaImpaciente : P.vitoriaHumor;
  posto.fecha(m, e, p, resultado ? posto.teto(m, e, resultado) : null, { valor: o.total, humor: resultado ? 0 : h, para: 'SAI_BEM', enche: p.pedidao });
  posto.ordena(m, p.id, 'pegaSacola', m.P.posto.fecho, 'ATENDIDO');
  if (e.posto === 'caixa1' && e.fila.length > 1) posto.diz(m, 'vitoria', 'vitoria.proximo');
}

/** @param {M} m @param {'caixa1'|'caixa2'} qual @param {number} dt */
function trabalha(m, qual, dt) {
  const e = m.e.postos[qual], o = O(e), r = m.r.caixa[qual], T = m.r.trabalho[qual];
  if (posto.conclui(m, e)) { Object.assign(o, { esteira: [], atual: 0, total: 0, frase: 0, falhas: 0, pagamento: null }); return; }
  if (e.fase === 'FECHO') return;
  const p = posto.cliente(m, e);
  if (e.cliente && !p) { Object.assign(o, { esteira: [], atual: 0, total: 0, frase: 0, falhas: 0, pagamento: null }); posto.abandona(m, e); return; }
  if (!p) { const novo = posto.esperando(m, e); if (novo) atende(m, novo, qual); return; }
  if (qual === 'caixa2' && e.fase === 'CHEGOU' && !noPosto(m, 'caixa2') && m.t - e.desde < 8) return;       // ela larga o espanador e vem
  posto.comeca(m, e);
  const n = o.esteira.length, passados = o.esteira.filter(i => i.passou).length;
  if (e.fase === 'AUTO') {
    const antes = e.progresso, vai = Math.min(1, antes + dt * velocidade(m, qual) / duracao(m, qual, n));
    T.auto += vai - antes; e.progresso = vai;
    const devia = Math.min(n, Math.floor((vai - .12) / .63 * n + 1e-9));
    if (passados < devia) { const i = o.esteira.find(x => !x.passou); bipa(m, e, i, true); }
    if (vai >= .78 && !o.pagamento) cobra(m, e);
    if (vai >= 1) paga(m, e, p, false);
    return;
  }
  if (e.fase !== 'NA_MAO') return;
  e.progresso = .12 + .63 * (n ? passados / n : 1);
  if (passados === n && !o.pagamento) cobra(m, e);
  if (r.pagaEm) { if (m.t >= r.pagaEm) paga(m, e, p, true); else T.tocou = m.t; return; }
  if (r.trava > m.t) T.tocou = m.t;
  posto.talvezSolte(m, e);
}

export const caixa = {
  nome: 'caixa', atende, espera, aberto, humorVitoria, irrita, itensDe,
  /** @param {M} m */
  inicia(m) {
    m.r.caixa = { id: 0, irritadaAte: 0, bebeAte: 0, quebrados: 0, caixa1: { bip: -9, trava: 0 }, caixa2: { bip: -9, trava: 0 } };
    for (const q of NOMES) {
      const e = m.e.postos[q] = posto.novoPosto(q, q === 'caixa1' || m.e.dia >= m.P.caixa.caixa2Desde,
        /** @type {Caixa} */ ({ esteira: [], atual: 0, total: 0, frase: 0, falhas: 0, pagamento: null, balas: m.e.dia >= m.P.caixa.balasDesde }));
      if (q === 'caixa2') e.fase = 'FECHADO';
    }
    m.e.objetos = { latinha: true, corrente: 'presa', quadro: true };
  },
  /** @param {M} m @param {number} dt */
  passo(m, dt) {
    corrente(m);
    for (const q of NOMES) trabalha(m, q, dt);
  },
  /** @param {M} m @param {any} c */
  comando(m, c) {
    if (c.c === 'corrente') return abre(m) || posto.recusa(m, c.c, 'agora não');
    if (c.c === 'latinha') {
      if (!m.e.objetos.latinha || m.e.dia < m.P.vitoria.cansaDesde) return posto.recusa(m, c.c, 'vazia');
      m.e.objetos.latinha = false; posto.ordena(m, 'vitoria', 'bebeLata', m.P.vitoria.bebe); return true;
    }
    if (c.c !== 'caixa.passa' && c.c !== 'caixa.moeda' && c.c !== 'caixa.balas') return false;
    const q = m.olho.posto === 'caixa2' ? 'caixa2' : 'caixa1', e = m.e.postos[q], o = O(e), r = m.r.caixa[q], P = m.P.caixa, J = posto.janela(m), p = posto.cliente(m, e);
    if (!olhando(m, q) || !p || e.fase === 'FECHO') return posto.recusa(m, c.c, 'agora não');
    if (c.c === 'caixa.passa') {
      const i = o.esteira.find(x => x.id === c.item && !x.passou);
      if (!i || r.trava > m.t || o.pagamento || q === 'caixa2' && !noPosto(m, 'caixa2')) return posto.recusa(m, c.c, 'agora não');
      if (!posto.pegaNaMao(m, e)) return posto.recusa(m, c.c, 'agora não');
      const falha = c.ms < P.leMin / J ? 'rapido' : i.item === 'ovos' && c.ms < P.ovoMin / J ? 'ovo' : null;
      if (!falha) { bipa(m, e, i, c.ms > P.leMax * J); return true; }
      o.falhas++; r.quebrou = true; o.frase = 0; r.trava = m.t + (falha === 'ovo' ? P.ovoLimpa : P.volta);
      if (falha === 'ovo') {                                       // quebrou: sai da compra e vira perda
        i.passou = true; i.preco = 0; const k = p.cesta.indexOf('ovos'); if (k >= 0) p.cesta.splice(k, 1); else if (p.maoR === 'ovos') p.maoR = null; else if (p.maoL === 'ovos') p.maoL = null;
        m.r.estoque.quebrados++; perde(m, P.ovoPerda); barulho(m, POSTOS_PLANTA[q].objeto.leitor[0], POSTOS_PLANTA[q].objeto.leitor[1], m.P.barulho.ovo, 'ovo');
        const f = o.esteira.find(x => !x.passou); o.atual = f ? f.id : 0;
      }
      m.emite('caixa.falha', { posto: q, item: i.item, porque: falha });
      return true;
    }
    const g = o.pagamento;
    if (!g || !g.falta || r.trava > m.t) return posto.recusa(m, c.c, 'sem troco');
    posto.pegaNaMao(m, e);
    if (c.c === 'caixa.balas') {
      if (!o.balas || g.falta > P.balasAte) return posto.recusa(m, c.c, 'falta mais de 1');
      if (p.humor < P.balasHumor) humor(m, p, P.balas, 'balinha'); else m.emite('pessoa.sorriu', { id: p.id });
      posto.diz(m, p.id, 'cliente.balinha'); g.falta = 0;
      m.emite('caixa.moeda', { posto: q, valor: 0, falta: 0, voltou: false }); paga(m, e, p, true);
      return true;
    }
    if (c.valor > g.falta + 1e-9) { o.falhas++; r.trava = m.t + P.troca; m.emite('caixa.moeda', { posto: q, valor: c.valor, falta: g.falta, voltou: true }); m.emite('caixa.falha', { posto: q, item: 'troco', porque: 'troco' }); return true; }
    g.falta = Math.round((g.falta - c.valor) * 2) / 2;
    m.emite('caixa.moeda', { posto: q, valor: c.valor, falta: g.falta, voltou: false });
    if (!g.falta) paga(m, e, p, true);
    return true;
  },
};
