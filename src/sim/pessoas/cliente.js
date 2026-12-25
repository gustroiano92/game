// A vida de um cliente na loja (GDD 8): da calçada à calçada, sempre andando.
/** @import {PessoaInterna, Posto} from '../../contratos/tipos.js' */
import { VAGAS, POSTOS_PLANTA, SAIDAS, CALCADA, ENTRADA, zonaDe } from '../../contratos/planta.js';
import { PRODUTOS } from '../../contratos/produtos.js';
import { JEITOS } from '../../contratos/fregueses.js';
import { ELENCO, NADA } from '../../contratos/nomes.js';
import { LUGARES } from '../nav/filas.js';
import { preparaCorpo } from '../nav/desvio.js';
import { folga } from '../nav/malha.js';
import { dist, rumoDe, limita } from '../../comum/mat.js';
import { registraEstado, muda, vaiPara, faz, gesto, humor, fala, reserva, livre, solta } from './estados.js';
import { proximoDesejo, melhorCaixa, postoDe, nota, talvezConverse, baixo } from './decisao.js';
import { vizinhos } from './humor.js';
import { olhaPara } from './olhar.js';
import { G } from './numeros.js';

/** @typedef {any} M */
/** @typedef {any} P */

// ─────────────── nascer e sumir ───────────────
/** Pessoa completa, com o que se vê e o que só a simulação sabe. @param {M} m @param {any} dados @returns {PessoaInterna} */
export function novaPessoa(m, dados) {
  const tipo = dados.tipo || 'cliente', n = m.contador++;
  /** @type {P} */
  const p = {
    id: '', tipo, fregues: null, aparencia: null, x: 0, z: 0, rumo: 0, xa: 0, za: 0, rumoa: 0, vel: 0, andou: 0, altura: 1.68, estado: 'ROTEIRO', zona: 'RUA', posto: null,
    corpo: { acao: NADA, desde: m.t, dur: 0, alvo: null, postura: 'neutro', expressao: tipo === 'menina' && ELENCO[dados.id] ? ELENCO[dados.id].expressao : 'neutro', olhar: { tipo: 'frente' }, floreio: 0 },
    cesta: [], temCesta: false, maoL: null, maoR: null, presos: [], fila: null, pedido: null, perdida: false, visivel: 1,
    jeito: 'comum', lista: [], humor: 68, carinhos: 0, motivo: null, tentacao: 0, limite: 0, k: 1, passo: 1.25, pertences: [], vaga: null, destino: null, rota: null, parado: true, aoChegar: null,
    lembra: { vaziou: [], filaDesistida: [], vistoPelaCamera: 0, viuFurto: null, ajudadoPor: null }, sabe: {}, expressao: tipo === 'cliente' ? null : 'neutro',
    n, classe: tipo === 'cliente' || tipo === 'menina' ? 'cliente' : 'equipe', raio: .28, velMax: 1.25, prioridade: 3, fixo: false, segueOrdem: true, podeEncolher: false, naEspera: false, semRota: 0, rotaEm: 0, perto: 0, tolera: .3,
    gesto: null, fazendo: null, desdeEstado: m.t, falou: -1, olhaAte: 0, olhaPeso: 0, bufaEm: 0, passagemEm: 0, ajudaEm: 0, alegreAte: 0, tristeAte: 0, sumiu: false, deLado: false, desistiu: null, pagou: false, escondeu: null,
    ...dados,
  };
  // quem nasce na ponta da calçada não nasce em cima de ninguém: fica um passo mais para lá, ainda fora de vista
  if (p.z < 0 && furo(p.x) === 0) for (let k = 0; k < 6 && m.gente.some(q => dist(q.x - p.x, q.z - p.z) < .5); k++) { if (k % 2) p.x += p.x < 4 ? -.45 : .45; p.z = p.z < -.6 ? RAIAS[0] : RAIAS[1]; }
  p.xa = p.x; p.za = p.z; p.rumoa = p.rumo; p.zona = zonaDe(p.x, p.z); p.paradoX = p.x; p.paradoZ = p.z;
  preparaCorpo(p, n); p.refT = m.t;
  if (tipo !== 'equipe' && p.z < 0) p.visivel = furo(p.x);
  m.gente.push(p); m.indice.set(p.id, p);
  if (tipo !== 'equipe') m.emite('pessoa.surgiu', { id: p.id, x: p.x, z: p.z });
  return p;
}
/** Quanto se vê de quem está na ponta da calçada. @param {number} x */
const furo = x => limita(Math.min(x - CALCADA.x0, CALCADA.x1 - x) / G.some);
/** @param {M} m @param {P} p */
export function some(m, p) {
  if (p.sumiu) return;
  p.sumiu = true; m.nav.filas.sai(p.id); solta(m, p); delete m.ordens[p.id];
  m.gente.splice(m.gente.indexOf(p), 1); m.indice.delete(p.id);
  m.emite('pessoa.sumiu', { id: p.id });
}
const RAIAS = [-.35, -.85];
/** Um cliente na ponta da calçada, com a ficha que o diretor sorteou. @param {M} m @param {any} f @returns {PessoaInterna} */
export function surge(m, f) {
  const lado = f.lado || 1, onde = f.x !== undefined ? { x: f.x, z: f.z } : { x: lado < 0 ? CALCADA.x0 : CALCADA.x1, z: lado < 0 ? RAIAS[0] : RAIAS[1] }, J = JEITOS[f.jeito];
  const { h, lembra, lista, x, z, perdida, ...resto } = f;
  const p = novaPessoa(m, {
    ...resto, id: 'c' + ++m.clientes, tipo: 'cliente', x: onde.x, z: onde.z, rumo: f.x !== undefined ? 0 : lado < 0 ? Math.PI / 2 : -Math.PI / 2,
    lista: lista.map(i => ({ ...i })), passo: f.passo || J.passo, k: f.k || J.k, lembraDeOntem: lembra || [], pertences: (f.pertences || []).slice(), estado: 'NASCE', sePerde: !!perdida,
  });
  if (p.confere) { const i = p.lista.find(q => q.item === p.confere) || null; if (i) i.primeiro = true; else p.confere = null; }
  if (p.jeito === 'pesquisador') p.compara = 1 + m.rng.decisao.inteiro(2);
  p.velMax = p.passo;
  muda(m, p, 'CHEGA');
  return p;
}

// ─────────────── de fora para dentro ───────────────
/** Onde se espera na calçada, longe da passagem. */
const VITRINE = [6.3, 7, 7.7, 5.5, 8.4, 9.1, 9.8, 10.5].map((x, i) => ({ nome: 'calcada' + i, x, z: -.85 }));
/** @param {M} m */
const dentroAgora = m => { let n = 0; for (const p of m.gente) if (p.tipo === 'cliente' && !p.visita && !p.saiu && (p.z > 0 || p.estado === 'ENTRA')) n++; return n; };
/** @param {M} m */
const aberta = m => (m.e.fase === 'LOJA' || m.e.fase === 'ULTIMOS') && (!m.e.porta || m.e.porta.aberta !== false);
/** @param {M} m @param {P} p */
const podeEntrar = (m, p) => aberta(m) && !m.ultimaChamada && (dentroAgora(m) < m.P.dentro(m.e.dia) || p.pedidao);

registraEstado('NASCE', {});
registraEstado('CHEGA', {
  entra(m, p) {
    const pa = VITRINE.find(v => livre(m, v.nome, p)) || VITRINE[VITRINE.length - 1];
    reserva(m, pa.nome, p); p.prioridade = 2; p.esperaDesde = 0;
    if (p.z > -1.2 && p.x > 0 && p.x < 9 && m.e.fase === 'ABRIR') { p.rumoAlvo = 0; p.esperaDesde = m.t; return; }   // já estava na porta
    vaiPara(m, p, pa, { vel: p.passo, rumo: 0 });
  },
  passo(m, p) {
    if ((m.tick + p.n) % 6) return;
    if ((p.parado || p.x > 4.9 && p.x < 9) && podeEntrar(m, p)) { muda(m, p, 'ENTRA'); return; }
    if (!p.parado) return;
    if (!p.esperaDesde) p.esperaDesde = m.t;
    if (m.e.fase === 'ABRIR') { p.esperaDesde = m.t; if (m.t > p.bufaEm) { p.bufaEm = m.t + 7; gesto(m, p, 'trocaPe', 0, { trava: false }); } return; }
    if (m.t - p.esperaDesde > G.chega.cheia || !aberta(m) || m.ultimaChamada) { p.visita = true; muda(m, p, 'FORA'); }      // não coube: segue a rua
  },
  sai: solta,
});

/** Onde se alcança a pilha de cestinhas. */
const PILHA = [{ nome: 'cesta0', x: 6.86, z: 1.12, rumo: -Math.PI / 2 }, { nome: 'cesta1', x: 6.35, z: 1.58, rumo: Math.PI }];
registraEstado('ENTRA', {
  entra(m, p) {
    p.prioridade = 4; p.passouPorta = false;
    const x = limita(p.x, ENTRADA.x0 + .5, ENTRADA.x1 - .4) + m.rng.decisao.entre(-.15, .15);
    vaiPara(m, p, { x, z: G.entraZ }, { vel: p.passo, perto: .35, aoChegar: escolheCesta });
  },
  passo(m, p) {
    if (p.passouPorta || p.z < .05) return;
    p.passouPorta = true; m.entrou = p.id; m.emite('pessoa.entrou', { id: p.id, fregues: p.fregues, x: p.x, z: p.z });
  },
  sai: solta,
});
/** @param {M} m @param {P} p */
function escolheCesta(m, p) {
  const quer = p.lista.length >= 2 && !p.pedidao, vaga = quer && m.e.estoque.cestinhas > 0 ? PILHA.find(v => livre(m, v.nome, p)) : null;
  if (!vaga) {
    if (quer && m.e.estoque.cestinhas > 0 && !p.tentouCesta) {                                  // espera a vez, meio passo adiante
      p.tentouCesta = true; gesto(m, p, 'trocaPe', 1.2, { fim: escolheCesta }); return;
    }
    segueDentro(m, p); return;
  }
  reserva(m, vaga.nome, p);
  vaiPara(m, p, vaga, { rumo: vaga.rumo, aoChegar: () => {
    gesto(m, p, 'pegaBaixo', G.pegaCesta, { contato: () => { if (m.regras.estoque.pegaCestinha(m)) { p.temCesta = true; p.maoL = 'cestinha'; } }, fim: segueDentro });
  } });
}
/** @param {M} m @param {P} p */
const segueDentro = (m, p) => muda(m, p, p.lista.length ? 'DECIDE' : 'SAI_NEUTRO');

// ─────────────── escolher e pegar ───────────────
/** Tem compra para passar no caixa? @param {P} p */
const temCompra = p => p.cesta.length > 0 || !!PRODUTOS[p.maoR] || !!PRODUTOS[p.maoL];
/** @param {P} p @param {any} i */
const risca = (p, i) => { i.feito = true; (p.faltou = p.faltou || []).push(i.item); };

registraEstado('DECIDE', {
  entra(m, p) { p.prioridade = 3; p.podeEncolher = true; p.decideEm = m.t + G.decide; },
  passo(m, p) { if (m.t >= p.decideEm && (m.tick + p.n) % 6 === 0) decide(m, p); },
  sai(m, p) { p.podeEncolher = false; },
});
/** @param {M} m @param {P} p */
function decide(m, p) {
  if (m.ultimaChamada || p.pego) { for (const i of p.lista) i.feito = true; if (!temCompra(p) && m.ultimaChamada) p.largou = true; }
  const i = proximoDesejo(m, p);
  if (i) {
    const posto = postoDe(i.item);
    if (posto) muda(m, p, 'FILA', { posto });
    else if (reserva(m, i.item, p)) muda(m, p, 'ANDA', { i });
    return;
  }
  if (p.lista.some(q => !q.feito)) { muda(m, p, 'ESPERA'); return; }
  if (temCompra(p)) { const posto = melhorCaixa(m, p); if (posto) muda(m, p, 'FILA', { posto }); else muda(m, p, 'ESPERA'); return; }
  if (p.escondeu || p.largou || p.abrigo) { muda(m, p, 'SAI_NEUTRO', { ja: true }); return; }
  muda(m, p, 'DESISTE', { motivo: 'faltou' });
}

registraEstado('ANDA', {
  entra(m, p, { i }) {
    p.prioridade = 3; p.alvo = i; p.pensaEm = m.t + G.repensa;
    if (!p.sabe[i.item] && (p.perdeu || 0) < 2 && !i.costume && !p.pego && (p.sePerde || m.rng.decisao.chance(m.e.presentes.includes(8) ? m.P.perdidoPlacas : m.P.perdido))) {
      p.sabe[i.item] = true; const onde = cantos(m, p); if (onde) { p.perdeu = (p.perdeu || 0) + 1; p.sePerde = false; muda(m, p, 'PROCURA', { i, onde }); return; }
    }
    p.sabe[i.item] = true;
    vaiPara(m, p, i.item, { aoChegar: () => muda(m, p, 'EXAMINA', { i }) });
  },
  passo(m, p) {
    if ((m.tick + p.n) % 6) return;
    if (m.ultimaChamada && temCompra(p)) { muda(m, p, 'DECIDE'); return; }
    if (talvezConverse(m, p)) return;
    if (m.t < p.pensaEm) return;
    p.pensaEm = m.t + G.repensa;
    if (p.alvo.primeiro) return;
    // o que mudou no caminho pode mudar o plano: cheiro de pão, fila que andou
    const atual = nota(m, p, p.alvo);
    for (const i of p.lista) if (!i.feito && i !== p.alvo && nota(m, p, i) > atual * 1.8 && m.rng.decisao.chance(.3)) { muda(m, p, 'DECIDE'); return; }
  },
});

/** Onde quem procura para sem entupir: boca dos corredores e pontas do fundo. */
const CANTOS = [[1.35, 5.1], [3.3, 5.35], [5.75, 4.6], [7.1, 4.7], [8.3, 4.4], [8.45, 5.2], [6.95, 12.35], [2.6, 12.1], [1.2, 13], [7.3, 13.3], [6.1, 3.6], [7.6, 3.6]].map(([x, z], i) => ({ nome: 'canto' + i, x, z }));
/** O canto livre mais perto, sem ser o da fila dos outros. @param {M} m @param {P} p */
function cantos(m, p) {
  let melhor = null, d0 = Infinity;
  for (const c of CANTOS) {
    if (!livre(m, c.nome, p) || m.gente.some(q => q !== p && dist(q.x - c.x, q.z - c.z) < .6)) continue;
    const d = m.nav.distancia(p, c); if (d < d0) { d0 = d; melhor = c; }
  }
  return melhor;
}
registraEstado('PROCURA', {
  visivelComo: (m, p) => p.perdida ? 'PROCURA' : 'ANDA',
  entra(m, p, { i, onde }) {
    p.alvo = i; reserva(m, onde.nome, p); p.podeEncolher = false;
    vaiPara(m, p, onde, { rumo: 0, aoChegar: () => { p.perdida = true; p.procuraAte = m.t + G.procura.dura; faz(m, p, 'procura'); m.emite('pessoa.perdida', { id: p.id, x: p.x, z: p.z }); } });
  },
  passo(m, p) {
    if (!p.perdida || m.t < p.procuraAte) return;
    risca(p, p.alvo); m.emite('pessoa.faltou', { id: p.id, item: p.alvo.item }); humor(m, p, G.humor.vazio, 'perdida'); muda(m, p, 'DECIDE');
  },
  sai(m, p) { p.perdida = false; },
});
/** Tudo ocupado agora: sai da frente e olha em volta. */
registraEstado('ESPERA', {
  visivelComo: 'ANDA',
  entra(m, p) {
    const c = cantos(m, p); p.prioridade = 2; p.podeEncolher = true; p.tentaEm = m.t + G.espera.olha;
    if (c && dist(c.x - p.x, c.z - p.z) > .5) { reserva(m, c.nome, p); vaiPara(m, p, c, { rumo: 0 }); }
  },
  passo(m, p) {
    if (m.t < p.tentaEm || (m.tick + p.n) % 6) return;
    p.tentaEm = m.t + G.espera.olha;
    if (m.ultimaChamada || proximoDesejo(m, p) || !p.lista.some(q => !q.feito) && melhorCaixa(m, p)) muda(m, p, 'DECIDE');
  },
  sai(m, p) { p.podeEncolher = false; },
});

registraEstado('EXAMINA', {
  entra(m, p, { i }) {
    p.alvo = i; p.podeEncolher = true;
    if (!m.e.vaos[i.item].n) { vazio(m, p, i); return; }
    faz(m, p, 'examina'); p.ate = m.t + m.rng.decisao.entre(G.examina[0], G.examina[1]);
    p.vaiRondar = m.regras.furto.ronda(m, p, i.item);
  },
  passo(m, p) {
    if (p.gesto) return;
    if ((m.tick + p.n) % 6 === 0 && talvezConverse(m, p)) return;
    if (m.t >= p.ate) muda(m, p, p.vaiRondar ? 'RONDA' : 'PEGA', { i: p.alvo });
  },
  sai(m, p) { p.podeEncolher = false; },
});
/** Vão vazio: risca, mostra que sentiu, segue. @param {M} m @param {P} p @param {any} i */
function vazio(m, p, i) {
  risca(p, i); p.lembra.vaziou.push(i.item); humor(m, p, G.humor.vazio, 'faltou'); m.emite('pessoa.faltou', { id: p.id, item: i.item, x: p.x, z: p.z });
  p.fazendo = null; p.ate = Infinity;
  gesto(m, p, 'procura', 1.2, { expressao: 'triste', fim: () => muda(m, p, 'DECIDE') });
}
/** Tira do vão com a mão direita. O que já estava nela vai para a outra ou para o braço. @param {M} m @param {P} p @param {string} item @returns {boolean} */
function tiraDoVao(m, p, item) {
  if (!m.regras.estoque.tira(m, item)) return false;
  if (p.maoR) { if (PRODUTOS[p.maoR] && p.maoL) p.cesta.push(p.maoR); else if (!p.maoL) p.maoL = p.maoR; }
  p.maoR = item; m.emite('pessoa.pegou', { id: p.id, item, vao: item, x: p.x, z: p.z });
  if (VAGAS[item].movel === 'geladeiras') m.regras.correntes.pegouBebida(m, p, item);
  return true;
}
/** @param {M} m @param {P} p @param {string} item */
function devolveAoVao(m, p, item) {
  if (p.maoR !== item) return;
  p.maoR = null; m.regras.estoque.devolve(m, item); m.emite('pessoa.devolveu', { id: p.id, item, vao: item, x: p.x, z: p.z });
}
registraEstado('PEGA', {
  entra(m, p, { i }) {
    const item = i.item; p.alvo = i; p.podeEncolher = true;
    gesto(m, p, baixo(item) ? 'pegaBaixo' : 'pegaAlto', G.pega, {
      alvo: item, contato: () => { if (!tiraDoVao(m, p, item)) vazio(m, p, i); },
      fim: () => {
        if (p.compara > 0 && !i.primeiro) { p.compara--; gesto(m, p, 'compara', G.compara, { alvo: item, fim: () => muda(m, p, 'DEVOLVE', { i }) }); return; }
        if (m.regras.furto.aoPegar(m, p, item) === 'esconde') { muda(m, p, 'ESCONDE', { vao: item }); return; }
        i.feito = true; const f = m.regras.freguesia; if (f && f.conferiu && f.conferiu(m, p, item)) fala(m, p, 'cliente.chegou');
        if (!p.temCesta) { muda(m, p, 'DECIDE'); return; }
        gesto(m, p, 'poeCesta', G.poe, { alvo: item, contato: () => { if (p.maoR === item) { p.maoR = null; p.cesta.push(item); } }, fim: () => muda(m, p, 'DECIDE') });
      },
    });
  },
  sai(m, p, proximo) {
    p.podeEncolher = false;
    if (!p.alvo || p.maoR !== p.alvo.item || p.alvo.feito || proximo === 'ESCONDE' || proximo === 'DEVOLVE') return;
    p.alvo.feito = true; if (p.temCesta) { p.cesta.push(p.maoR); p.maoR = null; }                // interrompida com o produto na mão: fica com ele
  },
});
registraEstado('DEVOLVE', {
  entra(m, p, { i }) {
    p.podeEncolher = true;
    gesto(m, p, 'devolve', G.devolve, { alvo: i.item, contato: () => devolveAoVao(m, p, i.item), fim: () => muda(m, p, 'EXAMINA', { i }) });
  },
  sai(m, p) { p.podeEncolher = false; },
});
/** Pega e larga no mesmo vão: inocente em dúvida e mão-leve em dúvida são iguais. */
registraEstado('RONDA', {
  visivelComo: 'EXAMINA',
  entra(m, p, { i }) { p.alvo = i; p.podeEncolher = true; p.ate = m.t + m.P.furto.rondaDura; passeiaAMao(m, p, i.item); },
  passo() {},
  sai(m, p, proximo) { p.podeEncolher = false; if (p.maoR === p.alvo.item && proximo !== 'ESCONDE') p.alvo.feito = true; },
});
/** @param {M} m @param {P} p @param {string} item */
function passeiaAMao(m, p, item) {
  const g = m.rng.decisao;
  gesto(m, p, baixo(item) ? 'pegaBaixo' : 'pegaAlto', G.pega, { alvo: item, contato: () => tiraDoVao(m, p, item), fim: () => {
    if (p.maoR !== item) { muda(m, p, 'EXAMINA', { i: p.alvo }); return; }
    if (m.t > p.ate) { muda(m, p, 'EXAMINA_FIM', { i: p.alvo }); return; }
    gesto(m, p, 'compara', g.entre(1.4, 2.4), { alvo: item, fim: () => {
      if (m.t > p.ate) { muda(m, p, 'EXAMINA_FIM', { i: p.alvo }); return; }
      gesto(m, p, 'devolve', G.devolve, { alvo: item, contato: () => devolveAoVao(m, p, item), fim: () => gesto(m, p, 'examina', g.entre(.8, 1.8), { fim: () => passeiaAMao(m, p, item) }) });
    } });
  } });
}
/** A ronda acabou com o produto na mão: fica com ele. */
registraEstado('EXAMINA_FIM', {
  visivelComo: 'PEGA',
  entra(m, p, { i }) {
    i.feito = true;
    if (!p.temCesta || p.maoR !== i.item) { p.decideJa = true; return; }
    gesto(m, p, 'poeCesta', G.poe, { alvo: i.item, contato: () => { if (p.maoR === i.item) { p.maoR = null; p.cesta.push(i.item); } }, fim: () => muda(m, p, 'DECIDE') });
  },
  passo(m, p) { if (p.decideJa) { p.decideJa = false; muda(m, p, 'DECIDE'); } },
});

registraEstado('CONVERSA', {
  entra(m, p, { com, dur }) { p.com = com; p.ate = m.t + dur; const q = m.pessoa(com); p.rumoAlvo = rumoDe(p.x, p.z, q.x, q.z); faz(m, p, p.n % 2 ? 'conversa1' : 'conversa2'); },
  passo(m, p) { const q = m.pessoa(p.com); if (m.t >= p.ate || !q || q.estado !== 'CONVERSA' || q.com !== p.id) muda(m, p, 'DECIDE'); },
  sai(m, p) { const q = m.pessoa(p.com); if (q && q.estado === 'CONVERSA' && q.com === p.id) m.emite('pessoa.conversa', { a: p.id, b: q.id, liga: false, x: p.x, z: p.z }); p.com = null; },
});

// ─────────────── fila e atendimento ───────────────
registraEstado('FILA', {
  entra(m, p, { posto }) { solta(m, p); p.filaAlvo = posto; p.lugarAlvo = -1; p.avancaAte = 0; p.naFilaDesde = m.t; p.prioridade = 3; p.trocou = false; aponta(m, p); },
  passo(m, p) {
    const f = m.nav.filas, l = f.ids(p.filaAlvo);
    if (!p.fila) { if ((m.tick + p.n) % 3 === 0) aponta(m, p); return; }
    const lugar = l.indexOf(p.id);
    if (lugar !== p.fila.lugar) { p.fila.lugar = lugar; m.emite('pessoa.fila', { id: p.id, posto: p.filaAlvo, lugar }); p.avancaAte = m.t + 3; }
    if (p.avancaAte && ((m.tick + p.n) % 3 === 0 && !saindoDali(m, p, lugar) || m.t > p.avancaAte)) { p.avancaAte = 0; vaiAoLugar(m, p, lugar); }
    if (!p.parado && (m.tick + p.n) % 6 === 0 && l[lugar + 1] && m.t - p.refT > .8) {
      const q = m.pessoa(l[lugar + 1]), a = f.ponto(p.filaAlvo, lugar);                         // ficou para trás de quem vinha depois: trocam de lugar
      if (q && q.estado === 'FILA' && dist(q.x - a.x, q.z - a.z) < dist(p.x - a.x, p.z - a.z) - .25) { f.troca(p.filaAlvo, lugar); return; }
    }
    if (lugar === 0 && p.parado && p.noLugar === 0) { muda(m, p, 'ATENDIDO', { posto: p.filaAlvo }); return; }
    if ((m.tick + p.n) % 15 === 0 && p.parado) pensaNaFila(m, p, lugar, l.length);
  },
  sai(m, p, proximo) { if (proximo !== 'ATENDIDO') { m.nav.filas.sai(p.id); p.fila = null; } p.filaAlvo = null; },
});
/** Vai ao fim da fila; perto dele, toma o lugar. @param {M} m @param {P} p */
function aponta(m, p) {
  const f = m.nav.filas, posto = p.filaAlvo, n = f.ids(posto).length;
  if (n >= LUGARES || posto === 'caixa2' && !m.regras.caixa.aberto(m, posto)) { muda(m, p, 'DECIDE'); return; }
  const l = f.ponto(posto, n);
  if (dist(l.x - p.x, l.z - p.z) < G.inscreve && !p.recuo) {
    f.entra(posto, p.id); p.fila = { posto, lugar: n }; p.prioridade = 4; p.naFilaDesde = m.t;
    m.emite('pessoa.fila', { id: p.id, posto, lugar: n }); vaiAoLugar(m, p, n); return;
  }
  if (n !== p.lugarAlvo) { p.lugarAlvo = n; vaiPara(m, p, l); }
}
/** Quem acabou de ser atendido ainda está saindo do lugar? Dá passagem antes de avançar. @param {M} m @param {P} p @param {number} n */
function saindoDali(m, p, n) {
  const l = m.nav.filas.ponto(p.filaAlvo, n);
  for (const q of m.gente) if (q !== p && !q.fila && q.tipo === 'cliente' && dist(q.x - l.x, q.z - l.z) < .62) return true;
  return false;
}
/** @param {M} m @param {P} p @param {number} n */
function vaiAoLugar(m, p, n) {
  const f = m.nav.filas, l = f.ponto(p.filaAlvo, n), rumo = n ? rumoDe(l.x, l.z, f.ponto(p.filaAlvo, n - 1).x, f.ponto(p.filaAlvo, n - 1).z) : POSTOS_PLANTA[p.filaAlvo].rumoCliente;
  p.noLugar = -1;
  vaiPara(m, p, l, { vel: Math.min(p.passo, 1.3), rumo, tolera: n ? .3 : .12, aoChegar: () => { p.noLugar = n; } });
}
/** Troca de caixa, de plano, ou leva um picolé. @param {M} m @param {P} p @param {number} lugar @param {number} tamanho */
function pensaNaFila(m, p, lugar, tamanho) {
  const caixa = p.filaAlvo === 'caixa1' || p.filaAlvo === 'caixa2', f = m.nav.filas, ha = m.t - p.naFilaDesde;
  if (!caixa) {
    if (lugar < 2 || lugar < tamanho - 1 || tamanho < 4 || p.pensouPlano || ha < G.trocaEm) return;
    p.pensouPlano = true;
    if (!p.lista.some(i => !i.feito && postoDe(i.item) !== p.filaAlvo && nota(m, p, i) > 0) || !m.rng.decisao.chance(m.P.trocaPlano)) return;
    p.lembra.filaDesistida.push(p.filaAlvo); muda(m, p, 'DECIDE'); return;
  }
  if (p.filaAlvo === 'caixa1' && !p.impulso && ha > G.impulsoEm && p.z < 3.2) {
    p.impulso = true;
    if (!p.pego && m.e.dia >= m.P.estoque.picoleDesde && m.rng.decisao.chance(m.P.impulso)) {
      gesto(m, p, 'pegaBaixo', G.pega, { alvo: 'picole', contato: () => { m.regras.estoque.tira(m, 'picole'); p.lista.push({ item: 'picole', feito: true }); p.cesta.push('picole'); m.emite('pessoa.impulso', { id: p.id, x: p.x, z: p.z }); } });
      return;
    }
  }
  const outro = /** @type {Posto} */ (p.filaAlvo === 'caixa1' ? 'caixa2' : 'caixa1');
  if (lugar < 1 || p.trocou || ha < 1 || !m.regras.caixa.aberto(m, outro)) return;
  const n = f.ids(outro).length;
  if (lugar - n < G.trocaDiferenca || tamanho - n <= G.trocaDiferenca) return;
  const de = p.filaAlvo; m.emite('pessoa.trocouFila', { id: p.id, de, para: outro });
  muda(m, p, 'FILA', { posto: outro }); p.trocou = true;
  if (outro === 'caixa1') fala(m, 'vitoria', 'vitoria.proximo');
}
registraEstado('ATENDIDO', {
  entra(m, p, { posto }) {
    p.prioridade = 6; p.rumoAlvo = POSTOS_PLANTA[posto].rumoCliente; p.naFrente = posto;
    m.regras[posto === 'caixa1' || posto === 'caixa2' ? 'caixa' : posto].atende(m, p);
    if (p.humor >= 75) m.emite('pessoa.sorriu', { id: p.id, x: p.x, z: p.z });
  },
  sai(m, p) {
    m.nav.filas.sai(p.id); p.fila = null; p.pedido = null;
    if (p.naFrente === 'padaria' && !p.temCesta && !p.maoL && p.cesta.includes('pao')) { const i = p.lista.find(q => q.item === 'pao' && q.feito); p.maoL = 'saquinho:' + (i ? i.n : 1); }
  },
});

// ─────────────── de dentro para fora ───────────────
/** Por onde sai: quem pagou, pela frente do próprio caixa; quem não, pela entrada. @param {M} m @param {P} p */
function saida(m, p) {
  if (p.naFrente === 'caixa2' && p.pagou && m.e.objetos.corrente === 'solta') return { x: SAIDAS.caixa2[0], z: CALCADA.meio };
  if (p.pagou) return { x: SAIDAS.caixa1[0], z: CALCADA.meio };
  return { x: p.x < 6 ? 5.8 : 7.95, z: CALCADA.meio };
}
/** Anda até a calçada. Quem cruza a soleira conta na hora; a rua vem depois. @param {M} m @param {P} p @param {number} vel */
function vaiARua(m, p, vel) { p.prioridade = 5; vaiPara(m, p, saida(m, p), { vel, perto: .25, aoChegar: () => muda(m, p, 'FORA') }); }

registraEstado('SAI_BEM', {
  entra(m, p) {
    if (p.temCesta) { p.temCesta = false; m.regras.estoque.guardaCestinha(m); }
    for (const mao of ['maoR', 'maoL']) if (PRODUTOS[p[mao]]) p.cesta.push(p[mao]);
    p.sacola = p.cesta; p.cesta = []; p.maoL = null; p.maoR = 'sacola';
    if (p.carinhos > 0 && p.humor >= m.P.encantado && !p.pego) vizinhos(m, p, G.humor.encantado, 'vizinho');
    if (p.humor >= 60) m.emite('pessoa.sorriu', { id: p.id, x: p.x, z: p.z });
    vaiARua(m, p, p.passo);
  },
});
registraEstado('SAI_NEUTRO', {
  visivelComo: 'ANDA',
  entra(m, p, { ja }) { p.visitas = ja ? 0 : 1 + m.rng.decisao.inteiro(2); p.passeiaAte = m.t + G.passeioTeto; passeia(m, p); },
  passo(m, p) { if (p.parado && !p.gesto && p.ate && m.t >= p.ate) { p.ate = 0; passeia(m, p); } else if (p.visitas < 0) return; else if (m.t > p.passeiaAte || m.ultimaChamada) { p.visitas = 0; p.ate = 0; passeia(m, p); } },
});
/** Veio olhar: um ou dois vãos e rua. @param {M} m @param {P} p */
function passeia(m, p) {
  const livres = p.visitas > 0 ? Object.keys(m.e.vaos).filter(v => livre(m, v, p) && v !== p.vaga) : [];
  if (!livres.length) { p.visitas = -1; p.ate = 0; solta(m, p); vaiARua(m, p, p.passo); return; }
  p.visitas--; const v = livres[m.rng.decisao.inteiro(livres.length)];
  reserva(m, v, p); p.ate = 0;
  vaiPara(m, p, v, { aoChegar: () => { faz(m, p, 'examina'); p.ate = m.t + m.rng.decisao.entre(G.passeio[0], G.passeio[1]); } });
}
/** Larga a cestinha num canto perto, onde atrapalhe menos. @param {M} m @param {P} p */
function largaCompras(m, p) {
  const itens = p.cesta.splice(0);
  for (const mao of ['maoR', 'maoL']) if (p[mao] !== null) { if (PRODUTOS[p[mao]]) itens.push(p[mao]); p[mao] = null; }
  const soVao = itens.filter(i => m.e.vaos[i]);
  if (!p.temCesta && !soVao.length) return;
  let melhor = null, nota0 = -1;
  for (let k = 0; k < 16; k++) {
    const r = k < 8 ? .5 : .75, a = k % 8, x = p.x + r * [0, .7, 1, .7, 0, -.7, -1, -.7][a], z = Math.max(.35, p.z + r * [1, .7, 0, -.7, -1, -.7, 0, .7][a]), f = folga(x, z, true);
    if (f < .2 || !m.nav.ve({ x, z }, p)) continue;
    let d = 2; for (const q of m.gente) if (q !== p) d = Math.min(d, dist(q.x - x, q.z - z));
    for (const posto in POSTOS_PLANTA) for (const l of POSTOS_PLANTA[posto].fila) d = Math.min(d, dist(l[0] - x, l[1] - z));
    for (const v in VAGAS) d = Math.min(d, dist(VAGAS[v].x - x, VAGAS[v].z - z));
    const n = Math.min(d, .7) - f * .3; if (n > nota0) { nota0 = n; melhor = { x, z }; }
  }
  m.regras.correntes.suja(m, 'cestinha', melhor ? melhor.x : p.x, melhor ? melhor.z : p.z, soVao, !p.temCesta);
  p.temCesta = false;
}
registraEstado('DESISTE', {
  entra(m, p, { motivo }) {
    solta(m, p); p.desistiu = motivo || 'espera'; p.prioridade = 5;
    m.emite('pessoa.desistiu', { id: p.id, motivo: p.desistiu, x: p.x, z: p.z }); fala(m, p, 'cliente.desisto');
    vizinhos(m, p, G.humor.chateado, 'vizinho');
    const larga = p.temCesta || p.cesta.length || PRODUTOS[p.maoR] || PRODUTOS[p.maoL];
    gesto(m, p, 'desiste', G.desiste, { fim: () => {
      if (!larga) { vaiARua(m, p, p.passo * 1.1); return; }
      gesto(m, p, 'largaCesta', G.larga, { contato: () => largaCompras(m, p), fim: () => vaiARua(m, p, p.passo * 1.1) });
    } });
  },
});
/** Na rua: cruza a soleira se ainda não cruzou, segue pela calçada e some na ponta. */
registraEstado('FORA', {
  entra(m, p) {
    solta(m, p); p.prioridade = 4; p.bufaEm = 0;
    if (p.z > -.2) { vaiPara(m, p, saida(m, p), { perto: .25, aoChegar: () => muda(m, p, 'FORA') }); return; }
    const lado = p.ladoSaida || (p.ladoSaida = m.rng.decisao.chance(.5) ? 1 : -1);
    vaiPara(m, p, { x: lado < 0 ? CALCADA.x0 - .3 : CALCADA.x1 + .3, z: lado < 0 ? RAIAS[1] : RAIAS[0] }, { vel: Math.max(1.2, p.passo), perto: .3, tolera: .5, aoChegar: some });
  },
});

/** Ao fim de cada passo: zona, soleira e o sumiço na ponta da calçada. @param {M} m @param {P} p */
export function confere(m, p) {
  p.zona = zonaDe(p.x, p.z);
  if (p.tipo === 'equipe') return;
  if (p.z < 0) {
    p.visivel = furo(p.x);
    if (p.tipo === 'cliente' && !p.visita && !p.saiu && p.passouPorta) m.regras.porta.saiu(m, p);
  } else p.visivel = 1;
  if (p.temCesta && p.z < .3 && p.tipo === 'cliente') largaCompras(m, p);                          // cestinha nunca passa da soleira
}
/** Quem foi ajudado acena ao cruzar com quem ajudou. @param {M} m @param {P} p */
export function acenaSePassa(m, p) {
  const q = p.lembra.ajudadoPor && !p.acenou && p.estado !== 'ATENDIDO' && m.pessoa(p.lembra.ajudadoPor);
  if (!q || p.gesto || m.t < p.ajudaEm - G.ajuda.cada + 6 || dist(q.x - p.x, q.z - p.z) > 2.6 || !m.nav.ve(q, p)) return;
  p.acenou = true; gesto(m, p, 'acena', 0, { trava: false }); olhaPara(m, p, { tipo: 'pessoa', id: q.id }, 1.5, 'fala'); m.emite('pessoa.acenou', { id: p.id, x: p.x, z: p.z });
}
