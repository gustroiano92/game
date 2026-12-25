// Modo da Lívia (GDD 17): a mesma loja em outro tempo. Não há perder, relógio, furto nem bronca.
/** @import {M} from './ponte.js' */
/** @import {PessoaInterna} from '../../contratos/tipos.js' */
import { PRODUTOS } from '../../contratos/produtos.js';
import { ELENCO } from '../../contratos/nomes.js';
import { FREGUESES } from '../../contratos/fregueses.js';
import { POSTOS_PLANTA, CALCADA, LIVIA } from '../../contratos/planta.js';
import { dist } from '../../comum/mat.js';
import { novaPessoa, some, vaiPara, para, gesto, muda } from './ponte.js';
import { fase, ordena } from './postos.js';

// livia.toque aceita o alvo com ou sem 'livia:'. O que cada jogo espera em estado.livia:
//   pao     pedido = quantos; alvos 'pao', 'assadeira', 'saquinho', 'posto:padaria'
//   levar   pedido = produto; opcoes = 3 produtos (na ordem da bandeja)
//   caixa   pedido = quantos produtos (alvos 'item', 'item:ID', 'leitor'); depois das compras, pedido = 'nota:5' e opcoes = 2 notas
//   cecilia pedido = esconderijo; opcoes = os 4 móveis
const JOGOS = /** @type {const} */ (['pao', 'levar', 'caixa', 'cecilia']);
const BRINQUEDOS = ['leite', 'suco', 'chocolate', 'cafe', 'salgadinho', 'biscoito', 'garrafa'];
const ONDE = {                                                                  // onde a Lívia brinca e onde a pessoa espera
  pao: { livia: [5.75, 13.75], pessoa: POSTOS_PLANTA.padaria.fila[0], rumo: 0 },
  levar: { livia: [4.1, 5.05], pessoa: [5.75, 4.75], rumo: Math.PI },
  caixa: { livia: [2.45, 2.6], pessoa: POSTOS_PLANTA.caixa2.fila[0], rumo: -Math.PI / 2 },
  cecilia: { livia: [6.9, 2.6], pessoa: [6.2, 4.2], rumo: Math.PI },
};
const ESCONDE = { freezer: [5.1, 3.2], pilha: [8.6, 3.4], gondolaB: [5.55, 6.05], gondolaC: [7.6, 6.05] };
const FACEIS = [2, 11, 6, 14, 4, 13, 8, 5];                                      // fregueses que vêm brincar, um por rodada

/** @param {M} m */ const L = m => /** @type {NonNullable<M['e']['livia']>} */ (m.e.livia);
/** @param {M} m @param {string} jogo */
const jogoDe = (m, jogo) => jogo === 'cecilia' && !m.pessoa('cecilia') ? 'pao' : jogo;
/** @param {string} jogo @param {number} lado */ const lugar = (jogo, lado) => ({ x: ONDE[jogo][lado ? 'pessoa' : 'livia'][0], z: ONDE[jogo][lado ? 'pessoa' : 'livia'][1] });

/** A pessoa da rodada n chega uma rodada antes, para ninguém esperar. @param {M} m @param {number} n @param {boolean} [dentro] */
function convida(m, n, dentro) {
  const r = m.r.livia;
  if (n >= m.P.livia.rodadas || r.pessoas[n]) return;
  const f = FREGUESES[FACEIS[n % FACEIS.length]], jogo = jogoDe(m, JOGOS[n % 4]), alvo = lugar(jogo, 1), id = 'c' + (n + 1);
  const p = novaPessoa(m, { id, tipo: 'cliente', fregues: f.n, aparencia: f.aparencia, altura: f.altura, x: dentro ? alvo.x : CALCADA.x1, z: dentro ? alvo.z : CALCADA.meio, rumo: ONDE[jogo].rumo, estado: 'ROTEIRO', visita: true });
  p.comoAparece = 'FILA'; r.pessoas[n] = id;
  if (!dentro) vaiPara(m, p, alvo, { vel: m.P.livia.chegaVel, aoChegar: (_, q) => { q.rumoAlvo = ONDE[jogo].rumo; } });
}
/** @param {M} m @param {number} n */
function despede(m, n) {
  const p = m.r.livia.pessoas[n] && m.pessoa(m.r.livia.pessoas[n]);
  if (!p) return;
  p.pedido = null; p.maoR = 'sacola'; p.comoAparece = 'SAI_BEM';
  vaiPara(m, p, { x: CALCADA.x0, z: CALCADA.meio }, { vel: 1.4, aoChegar: (mm, q) => some(mm, q) });
}
/** @param {any} g @param {any[]} lista */
function embaralha(g, lista) { for (let i = lista.length - 1; i > 0; i--) { const j = g.inteiro(i + 1), t = lista[i]; lista[i] = lista[j]; lista[j] = t; } return lista; }

/** @param {M} m @param {number} n */
function rodada(m, n) {
  const g = m.rng.eventos, r = m.r.livia, P = m.P.livia;
  if (n >= P.rodadas) { acaba(m); return; }
  const jogo = /** @type {typeof JOGOS[number]} */ (jogoDe(m, JOGOS[n % 4]));
  /** @type {any} */ const l = { rodada: n, jogo, pedido: null, feitos: 0, opcoes: [], parado: 0 };
  m.e.livia = l; r.ajudou = 0; r.fim = 0; r.solta = 0; r.podeEm = m.t + .3; r.segura = null; r.vez = m.t;
  m.e.x = (n + .5) / P.rodadas; m.e.hora = m.P.dia.horaInicio + (m.P.dia.horaFim - m.P.dia.horaInicio) * m.e.x;
  const p = m.pessoa(r.pessoas[n]), livia = m.pessoa('livia');
  if (jogo === 'pao') {
    l.pedido = 1 + g.inteiro(n < 4 ? 3 : 5);
    const e = m.e.postos.padaria, o = /** @type {any} */ (e.obra);
    e.cliente = p ? p.id : null; Object.assign(o, { pedido: l.pedido, saco: 0, noAr: 0, assadeira: m.P.pao.assadeira }); fase(m, e, 'NA_MAO');
    if (p) p.pedido = { tipo: 'pao', n: l.pedido };
  } else if (jogo === 'levar') {
    l.opcoes = embaralha(g, BRINQUEDOS.slice()).slice(0, 3); l.pedido = l.opcoes[g.inteiro(3)];
    if (p) p.pedido = /** @type {any} */ ({ tipo: 'item', item: l.pedido });
  } else if (jogo === 'caixa') {
    l.pedido = 3 + g.inteiro(3); r.nota = false;
    const e = m.e.postos.caixa2, o = /** @type {any} */ (e.obra), itens = embaralha(g, BRINQUEDOS.slice()).slice(0, l.pedido);
    m.e.objetos.corrente = 'solta'; e.cliente = p ? p.id : null; fase(m, e, 'NA_MAO');
    o.esteira = itens.map((item, i) => ({ id: n * 10 + i + 1, item, preco: PRODUTOS[item].preco, passou: false }));
    Object.assign(o, { atual: o.esteira[0].id, total: 0, frase: 0, falhas: 0, pagamento: null });
    if (p) p.pedido = { tipo: 'caixa' };
  } else {
    l.opcoes = LIVIA.esconderijos.slice(); l.pedido = l.opcoes[g.inteiro(4)];
    const c = m.pessoa('cecilia'), q = ESCONDE[l.pedido];
    if (c) vaiPara(m, c, { x: q[0], z: q[1] }, { vel: 2.6, aoChegar: (mm, x) => { x.rumoAlvo = Math.PI; ordena(/** @type {M} */ (mm), 'cecilia', 'espia', 0, 'ESCONDE_ESCONDE'); } });
    const outros = l.opcoes.filter(x => x !== l.pedido), gustavo = m.pessoa('gustavo'); r.gustavo = outros[g.inteiro(3)];
    if (gustavo) { muda(m, gustavo, 'ROTEIRO'); const z = ESCONDE[r.gustavo]; vaiPara(m, gustavo, { x: z[0], z: z[1] }, { vel: 3.5, aoChegar: (mm, x) => { x.maoR = 'pao'; ordena(/** @type {M} */ (mm), 'gustavo', 'comePicole', 0, 'COMENDO'); } }); }
  }
  if (livia) { ordena(m, 'livia', null); vaiPara(m, livia, lugar(jogo, 0), { vel: 2.6, aoChegar: (_, x) => { const q = m.pessoa(r.pessoas[n]); x.rumoAlvo = q && q.z > x.z ? 0 : Math.PI; } }); }
  m.emite('livia.rodada', { rodada: n });
}
/** Conseguiu: abraço, pulo e próxima rodada. @param {M} m */
function festeja(m) {
  const r = m.r.livia, l = L(m), p = m.pessoa(r.pessoas[l.rodada]), livia = m.pessoa('livia');
  r.fim = m.t + m.P.livia.festeja; r.segura = null;
  if (l.jogo === 'cecilia') { const c = m.pessoa('cecilia'); ordena(m, 'cecilia', null); if (c) gesto(m, c, 'pula', .8, { trava: true }); if (livia) gesto(m, livia, 'pula', .8, { trava: true }); return; }
  if (p && livia && dist(p.x - livia.x, p.z - livia.z) < 5) {
    const dx = livia.x - p.x, dz = livia.z - p.z, d = dist(dx, dz) || 1;
    livia.par = p.id; p.par = 'livia';
    vaiPara(m, livia, { x: p.x + dx / d * .45, z: p.z + dz / d * .45 }, { vel: 2.6, aoChegar: (mm, x) => { gesto(mm, x, 'abraca', 1.4, { alvo: p.id }); gesto(mm, p, 'recebeAbraco', 1.4, { alvo: 'livia' }); mm.emite('meninas', { quem: 'livia', fez: 'abraca', alvo: p.id }); } });
    r.fim += .8;
  }
}
/** @param {M} m @param {boolean} certo @param {string} alvo */
function responde(m, certo, alvo) { L(m).parado = 0; m.r.livia.ajudou = 0; m.emite('livia.toque', { certo, alvo }); }

/** Um toque (ou a Lívia ajudando). @param {M} m @param {string} alvo */
function toca(m, alvo) {
  const l = L(m), r = m.r.livia, nome = alvo.replace(/^livia:/, '');
  if (r.fim || m.t < r.podeEm || l.jogo === 'fim') { m.emite('livia.toque', { certo: false, alvo }); return; }
  if (l.jogo === 'pao') {
    const certo = /^(pao|assadeira|saquinho|posto:padaria|padaria)/.test(nome);
    if (!certo) { responde(m, false, alvo); return; }
    if (l.feitos >= l.pedido) return;
    const o = /** @type {any} */ (m.e.postos.padaria.obra);
    responde(m, true, alvo); l.feitos++; o.assadeira--; o.noAr++;
    m.emite('pao.rolou', { n: l.feitos }); m.emite('livia.conta', { n: l.feitos });
    const n = l.feitos, pedido = l.pedido;
    m.depois(m.P.pao.queda, mm => { o.noAr--; o.saco++; m.e.postos.padaria.progresso = n / pedido; mm.emite('pao.caiu', { n, pedido }); });
    ordena(m, 'rachel', 'despeja', .6);
    if (l.feitos === l.pedido) { r.fim = m.t + 60; m.depois(.9, mm => { mm.emite('pao.fechou', { n: pedido, pedido }); ordena(/** @type {M} */ (mm), 'rachel', 'giraSaquinho', .6); fase(/** @type {M} */ (mm), mm.e.postos.padaria, 'FECHO'); const p = mm.pessoa(r.pessoas[l.rodada]); if (p) p.maoR = 'saquinho:' + pedido; festeja(/** @type {M} */ (mm)); }); }
    return;
  }
  if (l.jogo === 'levar') {
    const certo = nome === l.pedido; responde(m, certo, alvo);
    if (!certo) return;
    l.feitos = 1; const p = m.pessoa(r.pessoas[l.rodada]), livia = m.pessoa('livia');
    if (livia) { livia.maoR = l.pedido; gesto(m, livia, 'pegaAlto', .6, {}); }
    r.fim = m.t + 60; m.depois(.7, mm => { festeja(/** @type {M} */ (mm)); });
    m.depois(1.9, () => { if (livia) livia.maoR = null; if (p) { p.maoR = l.pedido; p.pedido = null; } });
    return;
  }
  if (l.jogo === 'caixa') {
    const e = m.e.postos.caixa2, o = /** @type {any} */ (e.obra);
    if (r.nota) {
      const certo = nome === l.pedido; responde(m, certo, alvo);
      if (certo) { o.pagamento.falta = 0; m.emite('caixa.fechou', { posto: 'caixa2', total: o.total }); fase(m, e, 'FECHO'); r.fim = m.t + 60; m.depois(1.6, mm => festeja(/** @type {M} */ (mm))); }
      return;
    }
    const certo = /^(item|leitor|caixa|posto:caixa2)/.test(nome); responde(m, certo, alvo);
    if (!certo) return;
    const i = o.esteira.find(x => !x.passou && 'item:' + x.id === nome) || o.esteira.find(x => !x.passou), falta = () => o.esteira.find(x => !x.passou);
    if (!i) return;
    i.passou = true; o.total += i.preco; o.frase++; l.feitos++; const f = falta(); o.atual = f ? f.id : 0; e.progresso = l.feitos / o.esteira.length;
    ordena(m, 'kethelyn', 'passaDancando', .7);
    m.emite('caixa.bip', { posto: 'caixa2', item: i.item, nota: l.feitos, frase: o.frase }); m.emite('livia.nota', { i: r.notas++ });
    if (!f) {
      r.podeEm = m.t + .8; r.nota = true;
      const g = m.rng.eventos, notas = embaralha(g, [2, 5, 10, 20]).slice(0, 2);
      l.opcoes = notas.map(v => 'nota:' + v); l.pedido = l.opcoes[g.inteiro(2)]; l.feitos = 0;
      o.pagamento = { tipo: 'dinheiro', falta: Number(l.pedido.slice(5)) }; m.emite('caixa.pagamento', { posto: 'caixa2', tipo: 'dinheiro', falta: o.pagamento.falta });
    }
    return;
  }
  const certo = nome === l.pedido; responde(m, certo, alvo);
  if (certo) { l.feitos = 1; festeja(m); } else if (nome === r.gustavo) { const g = m.pessoa('gustavo'); if (g) gesto(m, g, 'joinha', 1.2, {}); }
}
/** Parado: o alvo balança, a voz repete, a Lívia puxa pela mão e, por fim, faz junto. @param {M} m */
function ajuda(m) {
  const l = L(m), r = m.r.livia, P = m.P.livia, passos = [[P.balanca, 'balanca'], [P.voz, 'voz'], [P.puxa, 'puxa'], [P.junto, 'junto']];
  while (r.ajudou < 4 && l.parado >= passos[r.ajudou][0]) {
    const passo = passos[r.ajudou++][1];
    m.emite('livia.ajuda', { passo });
    if (passo === 'puxa') { const c = m.pessoa('livia'); if (c && !c.destino) gesto(m, c, 'aponta', 1.5, { trava: false }); }
    if (passo === 'junto') { toca(m, l.jogo === 'pao' ? 'pao' : l.jogo === 'caixa' && !r.nota ? 'item' : String(l.pedido)); return; }
  }
}
/** @param {M} m */
function acaba(m) {
  const l = L(m); l.jogo = 'fim'; l.rodada = m.P.livia.rodadas - 1; l.pedido = null; l.opcoes = []; m.e.x = 1; m.e.hora = m.P.dia.horaFim;
  for (const id of ['livia', 'cecilia']) { const p = m.pessoa(id); if (p) { para(m, p); gesto(m, p, 'boceja', 2, {}); } }
  m.emite('livia.acabou', {}); m.depois(2.4, mm => { mm.e.fase = 'FECHAR'; m.r.dia.fase = mm.t; mm.emite('dia.fechar', {}); });
}

export const livia = {
  nome: 'livia',
  /** @param {M} m */
  inicia(m) {
    m.e.livia = null;
    if (m.e.modo !== 'livia') return;
    m.r.livia = { pessoas: [], ajudou: 0, fim: 0, podeEm: 0, segura: null, vez: 0, nota: false, notas: 0, gustavo: null, comecou: false };
    m.e.postos.caixa2.liberado = true; m.e.postos.caixa2.fase = 'LIVRE'; m.e.objetos.corrente = 'solta';
    const casa = [['livia', 6.7, 2.2], ['cecilia', 7.3, 2.5]];
    for (const [id, x, z] of casa) novaPessoa(m, { id, tipo: 'menina', x, z, rumo: Math.PI, altura: ELENCO[id].altura, estado: 'ROTEIRO', passo: 2.4, comoAparece: 'CORRE' });
    convida(m, 0, true); convida(m, 1, true);
  },
  /** @param {M} m @param {number} dt */
  passo(m, dt) {
    if (m.e.modo !== 'livia' || m.e.fase !== 'LOJA') return;
    const r = m.r.livia;
    if (!r.comecou) { r.comecou = true; rodada(m, 0); return; }
    const l = L(m);
    if (l.jogo === 'fim') return;
    if (r.fim) {
      if (m.t < r.fim) return;
      const p = m.pessoa(r.pessoas[l.rodada]), c = m.pessoa('livia'); if (p) p.par = undefined; if (c) c.par = undefined;
      const g = m.pessoa('gustavo'); if (g && r.gustavo) { ordena(m, 'gustavo', null); g.maoR = null; r.gustavo = null; muda(m, g, 'VOLTA'); }
      for (const q of ['padaria', 'caixa2']) { const e = m.e.postos[q]; if (e.cliente) { e.cliente = null; e.progresso = 0; fase(m, e, 'LIVRE'); } }
      despede(m, l.rodada); convida(m, l.rodada + 2); rodada(m, l.rodada + 1);
      return;
    }
    if (r.segura) { if (m.t - r.vez >= m.P.livia.segura) { r.vez = m.t; toca(m, r.segura); } }
    else l.parado += dt;
    ajuda(m);
  },
  /** @param {M} m @param {any} c */
  comando(m, c) {
    if (c.c !== 'livia.toque' && c.c !== 'livia.segura') return false;
    if (m.e.modo !== 'livia') return true;
    if (m.e.fase === 'FECHAR' || m.e.fase === 'ABRIR') { m.e.porta.curso = m.e.fase === 'ABRIR' ? 1 : 0; return true; }      // qualquer toque abre e fecha
    if (m.e.fase !== 'LOJA' || !m.e.livia) return true;
    if (c.c === 'livia.toque') { m.r.livia.segura = null; toca(m, c.alvo); return true; }
    m.r.livia.segura = c.liga ? c.alvo : null;
    if (c.liga) { m.r.livia.vez = m.t; toca(m, c.alvo); }
    return true;
  },
};
