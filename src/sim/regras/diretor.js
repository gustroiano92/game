// Diretor do dia (GDD 12): fases, quem entra e quando, ar do dia, faíscas e a carga de atenção. Nunca dispara desastre.
/** @import {M} from './ponte.js' */
/** @import {PessoaInterna, Perfil, Posto} from '../../contratos/tipos.js' */
import { PRODUTOS, PERTENCES } from '../../contratos/produtos.js';
import { FREGUESES, JEITOS, CORES_CIMA, alturaDe } from '../../contratos/fregueses.js';
import { FACHADA, CALCADA } from '../../contratos/planta.js';
import { expo } from '../../comum/mat.js';
import { ESTREIAS } from './parametros.js';
import { surge, novaPessoa, some, vaiPara, chegam, gesto } from './ponte.js';
import { quemVem, dizSempre, lembrancas } from './freguesia.js';
import { barulho, suja } from './correntes.js';
import { conta } from './estoque.js';
import { POSTOS, olhando } from './embalo.js';

// ─────────────── o público do dia, só sorteio (testável sem simular) ───────────────

/** Intensidade das chegadas em x. @param {number} x @param {number[][]} mares [centro, largura, força] @param {number} base */
function intensidade(x, mares, base) { let f = base; for (const [m, s, forca] of mares) { const q = (x - m) / s; f += forca * expo(-q * q); } return f; }
/** Centros e forças variam: ninguém decora a hora do aperto. @param {any} g @param {number} dia @param {any} P */
export function sorteiaMares(g, dia, P) {
  const D = P.dia, mares = D.mares.map(([c, s, f]) => [c + g.entre(-D.centroVaria, D.centroVaria), s, f * g.entre(1 - D.forcaVaria, 1 + D.forcaVaria)]);
  if (dia >= D.tortoDesde && g.chance(D.torto)) { const i = g.inteiro(3), j = (i + 1 + g.inteiro(2)) % 3; mares[i][2] *= D.fraca; mares[j][2] *= D.forte; }
  return mares;
}
/** Horas de chegada (0..1), espalhadas pela intensidade. @param {any} g @param {number} n @param {number[][]} mares @param {any} P */
function horas(g, n, mares, P) {
  const N = 200, soma = [0], fim = P.dia.chegadasAte;
  for (let i = 0; i < N; i++) soma.push(soma[i] + intensidade((i + .5) / N * fim, mares, P.dia.base));
  const lista = [];
  for (let k = 0, i = 0; k < n; k++) { const alvo = (k + g.r()) / n * soma[N]; while (i < N - 1 && soma[i + 1] < alvo) i++; lista.push((i + (alvo - soma[i]) / (soma[i + 1] - soma[i])) / N * fim); }
  return lista;
}
/** @param {any} g */
function sorteiaAparencia(g) {
  const acessorios = [];
  for (const [qual, chance] of [[0, .25], [1, .15], [2, .4], [3, .25], [4, .04], [5, .06]]) if (g.chance(chance)) acessorios.push(qual);
  const idade = g.peso([0, 1, 2], i => [3, 5, 2][i]), careca = g.inteiro(12);
  return {
    corpo: g.inteiro(6), largura: g.entre(-1, 1), altura: g.entre(-1, 1), rosto: g.inteiro(8), idade, pele: g.inteiro(8), cabelo: careca,
    corCabelo: idade === 2 ? 6 + g.inteiro(2) : g.inteiro(6), cima: g.inteiro(8), corCima: g.inteiro(CORES_CIMA.length), baixo: g.inteiro(5), corBaixo: g.inteiro(10),
    sapato: g.inteiro(4), corSapato: g.inteiro(8), acessorios, assinatura: null,
  };
}
const existe = (item, dia) => item === 'frios' ? dia >= PRODUTOS.frios.desde : !PRODUTOS[item] || PRODUTOS[item].desde <= dia;
const sorteiaPao = (g, L) => { const [a, b] = g.peso(L.paoN, x => x[2]); return a + g.inteiro(b - a + 1); };

/** Uma pessoa (h = hora de chegada, 0..1): jeito, aparência, lista e humor. O motivo nunca passa por aqui.
 * @param {Record<string,any>} rng @param {number} dia @param {any} P @param {string} ar @param {number} x @param {number|null} fregues @param {Perfil} perfil */
export function sorteiaFicha(rng, dia, P, ar, x, fregues, perfil) {
  const g = rng.publico, mare = x < .35 ? 0 : x < .65 ? 1 : 2, F = fregues ? FREGUESES[fregues] : null;
  const nomes = Object.keys(JEITOS);
  const jeito = F ? F.jeito : g.peso(nomes, j => mare === 1 ? j === 'direto' ? P.dia.diretoMeio : JEITOS[j].parte * (1 - P.dia.diretoMeio) / (1 - JEITOS.direto.parte) : JEITOS[j].parte);
  const J = JEITOS[jeito], aparencia = F ? F.aparencia : sorteiaAparencia(rng.aparencia);
  /** @type {any} */
  const ficha = {
    h: x, fregues, aparencia, altura: F ? F.altura : alturaDe(aparencia), jeito, passo: J.passo * g.entre(.94, 1.06) * (aparencia.idade === 2 ? .92 : 1), k: J.k, lista: [],
    humor: P.humorInicial + g.entre(-P.humorVaria, P.humorVaria), motivo: null, limite: 0, pertences: [], sempre: false, abrigo: false, pedidao: false, magoa: false, memoria: [], lado: g.chance(.5) ? 1 : -1,
  };
  if (F && g.chance(P.lista.costume)) {
    const c = F.costume, falta = [];
    for (const i of c.itens) if (existe(i, dia)) ficha.lista.push({ item: i, costume: true }); else falta.push(i);
    if (c.frios && existe('frios', dia)) ficha.lista.push({ item: 'frios', g: c.frios, costume: true }); else if (c.frios) falta.push('frios');
    if (c.pao || falta.length) ficha.lista.push({ item: 'pao', n: c.pao || sorteiaPao(g, P.lista), costume: true });
    ficha.costumeHoje = true;
  } else {
    const n = J.itens[0] + g.inteiro(J.itens[1] - J.itens[0] + 1), tem = Object.keys(PRODUTOS).filter(i => PRODUTOS[i].peso > 0 && existe(i, dia));
    for (let k = 0; k < n; k++) {
      const livres = tem.filter(i => !ficha.lista.some(l => l.item === i));
      ficha.lista.push({ item: g.peso(livres, i => PRODUTOS[i].peso * (ar === 'quente' && PRODUTOS[i].bebida ? P.ar.bebidas : 1)) });
    }
    let pao = g.chance(mare === 0 ? P.dia.paoManha : P.lista.pao);
    const quer = g.chance(mare === 1 ? P.dia.friosMeio : P.lista.frios);
    if (quer && existe('frios', dia)) ficha.lista.push({ item: 'frios', g: P.lista.friosG[g.inteiro(P.lista.friosG.length)] });
    if (pao) ficha.lista.push({ item: 'pao', n: sorteiaPao(g, P.lista) });
  }
  for (let i = ficha.lista.length - 1; i > 0; i--) { const j = g.inteiro(i + 1), t = ficha.lista[i]; ficha.lista[i] = ficha.lista[j]; ficha.lista[j] = t; }
  if (F) {
    ficha.sempre = !!ficha.costumeHoje && dizSempre(g, /** @type {number} */ (fregues), dia, P, perfil);
    lembrancas(ficha, /** @type {number} */ (fregues), P, perfil);
  }
  return ficha;
}

/** Todo o público de um dia, em ordem de chegada. @param {Record<string,any>} rng @param {number} dia @param {any} P @param {Perfil} perfil @param {string} ar */
export function sorteiaPublico(rng, dia, P, perfil, ar) {
  const g = rng.publico, mares = sorteiaMares(g, dia, P), n = P.clientes(dia), hs = horas(g, n, mares, P);
  if (dia === 1) P.dia.primeiroDia.forEach((s, i) => { hs[i] = s / P.duracao(1); });
  const vem = quemVem(g, dia, P, perfil), donos = Array(n).fill(null), livres = hs.map((_, i) => i);
  if (dia === 1) { donos[0] = 1; livres.shift(); vem.splice(vem.indexOf(1), 1); }
  for (const f of vem) if (livres.length) donos[livres.splice(g.inteiro(livres.length), 1)[0]] = f;
  const fichas = hs.map((x, i) => sorteiaFicha(rng, dia, P, ar, x, donos[i], perfil));
  if (dia <= 2) for (const f of fichas) if (f.fregues === 1) Object.assign(f, { lista: dia === 1 ? [{ item: 'pao', n: 3, costume: true, primeiro: true }, { item: 'cafe', costume: true }] : [{ item: 'cafe', costume: true }, { item: 'pao', n: 3, costume: true }], sempre: dia === 2 });
  if (dia === 1) ensaia(fichas);
  // motivos: sorteio à parte, que não consulta nada da pessoa
  const T = P.furto, [de, ate] = T.maosLeves(dia), quantos = dia < 2 ? 0 : de + rng.furto.inteiro(ate - de + 1), urna = fichas.map((_, i) => i);
  for (let k = 0; k < quantos; k++) {
    const f = fichas[urna.splice(rng.furto.inteiro(urna.length), 1)[0]], partes = T.partes(dia);
    f.motivo = rng.furto.peso(Object.keys(partes), q => partes[q]);
    f.limite = f.motivo === 'distraido' ? 0 : rng.furto.entre(T.limite[f.motivo][0], T.limite[f.motivo][1]);
    if (dia >= T.garantiaDe && dia <= T.garantiaAte) {              // nos dias de aprender vem no miolo do dia: troca de hora com outra pessoa
      const meio = fichas.filter(q => q !== f && q.h > .22 && q.h < .5 && !q.motivo && !q.fregues);
      if ((f.h < .22 || f.h > .5) && meio.length) { const q = meio[rng.furto.inteiro(meio.length)], h = f.h; f.h = q.h; q.h = h; }
    }
    if (!f.lista.some(i => PRODUTOS[i.item].roupa)) {
      const roupa = Object.keys(PRODUTOS).filter(i => PRODUTOS[i].roupa), item = rng.furto.peso(roupa, i => PRODUTOS[i].peso), i = f.lista.findIndex(l => !l.costume && l.item !== 'pao' && l.item !== 'frios');
      if (i >= 0) f.lista[i] = { item }; else f.lista.push({ item });
    }
    if (dia === 2) f.encenado = true;
  }
  const tem = Object.keys(PERTENCES).filter(q => PERTENCES[q].desde <= dia), estreia = tem.filter(q => PERTENCES[q].desde === dia);
  if (tem.length) {
    const inocentes = fichas.filter(f => !f.motivo);
    for (const f of inocentes) if (rng.furto.chance(T.pertence)) f.pertences = [tem[rng.furto.inteiro(tem.length)]];
    estreia.forEach((q, k) => { const meio = inocentes.filter(f => f.h > .2 + .25 * k && f.h < .55 + .25 * k); if (meio.length) meio[rng.furto.inteiro(meio.length)].pertences = [q]; });
  }
  fichas.sort((a, b) => a.h - b.h);
  return { fichas, mares };
}
/** Dia 1 (GDD 16): a ordem de abertura é fixa; do meio em diante, já é a simulação. @param {any[]} f */
function ensaia(f) {
  const lista = (i, ...itens) => { if (f[i]) f[i].lista = itens.map(x => typeof x === 'number' ? { item: 'pao', n: x } : { item: x }); };
  lista(1, 'chocolate'); lista(2, 5); lista(3, 'biscoito', 'suco'); lista(4, 'leite', 'xampu'); f[4].perdidaCerta = true; f[4].jeito = 'comum';
  lista(5, 6, 'lata'); lista(6, 'suco', 'biscoito'); lista(7, 4); lista(8, 'cafe', 'leite');
}

// ─────────────── ar do dia e baralho ───────────────
/** @param {number} dia @param {string} ar @param {any} P */
export const arForcado = (dia, ar, P) => dia === P.ar.quente.desde ? 'quente' : dia === P.ar.chuva.desde ? 'chuva' : dia < P.ar.quente.desde || dia < P.ar.chuva.desde && ar === 'chuva' || dia === P.porta.festa ? 'comum' : ar;
/** Sorteado ao fechar o dia. Nunca dois iguais seguidos, salvo o comum. @param {M} m */
export function arDeAmanha(m) {
  const P = m.P, dia = m.e.dia + 1, v = m.rng.eventos.r();
  let ar = v < P.ar.quente.chance ? 'quente' : v < P.ar.quente.chance + P.ar.chuva.chance ? 'chuva' : 'comum';
  if (ar === m.e.ar || dia < P.ar[ar]?.desde) ar = 'comum';
  return arForcado(dia, ar, P);
}
/** @param {M} m */
function montaBaralho(m) {
  const P = m.P, F = P.faisca, dia = m.e.dia, g = m.rng.eventos, ontem = m.cfg.perfil.ultimasFaiscas || [];
  if (dia === P.porta.festa) return ['pedidao', 'meninas', 'onibus', 'pedidao'].map((tipo, i) => carta(g, F, i, 4, tipo, false));
  const liberadas = Object.keys(F.desde).filter(t => F.desde[t] <= dia), q = Math.min(P.faiscas(dia), liberadas.length);
  if (!q) return [];
  const estreia = liberadas.find(t => F.desde[t] === dia);
  let mao = [];
  for (let volta = 0; volta < 20; volta++) {
    mao = estreia ? [estreia] : [];
    while (mao.length < q) { const resta = liberadas.filter(t => !mao.includes(t)); mao.push(g.peso(resta, t => ontem.includes(t) ? F.ontem : 1)); }
    if (liberadas.length <= q || !(mao.every(t => ontem.includes(t)) && ontem.length === mao.length)) break;
  }
  for (let i = q - 1; i > 0; i--) { const j = g.inteiro(i + 1), t = mao[i]; mao[i] = mao[j]; mao[j] = t; }
  if (estreia) { const i = mao.indexOf(estreia), meio = q >> 1; mao[i] = mao[meio]; mao[meio] = estreia; }
  return mao.map((t, i) => carta(g, F, i, q, t, t === estreia, dia >= F.brancoDesde && t !== estreia && g.chance(F.branco)));
}
/** @param {any} g @param {any} F @param {number} i @param {number} q @param {string} tipo @param {boolean} estreia @param {boolean} [branco] */
function carta(g, F, i, q, tipo, estreia, branco = false) {
  const l = (F.ate - F.de) / q, de = F.de + i * l;
  return { tipo, de: de + g.r() * l * .6, ate: de + l, estreia, branco, foi: false };
}

// ─────────────── carga de atenção ───────────────
/** Problemas abertos. Devolve a soma e quantos são de peso 1,5 ou mais. @param {M} m */
export function carga(m) {
  const C = m.P.carga, e = m.e;
  let soma = 0, pesados = 0;
  for (const q of POSTOS) {
    const p = e.postos[q];
    if (p.fila.some(id => { const x = m.pessoa(id); return x && x.humor < C.humor && !x.humorPreso; })) soma += C.fila;
    const f = p.cliente && m.pessoa(p.cliente); if (f && f.pedidao) soma += C.pedidao;
  }
  for (const p of m.gente) {
    if (p.escondeu && !p.saiu || p.escondendo) { soma += C.escondido; pesados++; }
    if (p.perdida) soma += C.miudo;
  }
  if (e.luz.apagao) { soma += C.apagao; pesados++; } else if (e.luz.piscando) soma += C.piscando;
  if (e.faisca && e.faisca.fase === 'ativa') { if (e.faisca.tipo === 'onibus') { soma += C.onibus; pesados++; } else if (e.faisca.tipo !== 'pedidao') soma += C.miudo; }
  for (const v in m.r.estoque.vazio) soma += C.miudo;
  for (const c of e.chao) if (c.tipo !== 'cestinha') soma += C.miudo;
  if (/** @type {any} */ (e.postos.padaria.obra).forno === 'DOURADO') soma += C.miudo;
  return { soma, pesados };
}
/** Cabe mais isto agora? @param {M} m @param {number} peso @param {boolean} [furto] */
export function cabe(m, peso, furto = false) { const c = carga(m); return c.soma + peso <= m.P.limiteCarga(m.e.dia) && (!furto || c.pesados <= 1); }
/** @param {M} m */ export const temFurto = m => m.gente.some(p => p.escondendo || p.escondeu && !p.saiu || p.estado === 'PEGO');
/** Posto em que a câmera mais ficou hoje. @param {M} m @returns {Posto} */
export function usaMais(m) { let q = /** @type {Posto} */ ('padaria'); for (const k of POSTOS) if (m.r.dia.uso[k] > m.r.dia.uso[q]) q = k; return q; }

// ─────────────── chegadas ───────────────
/** @param {M} m */ const quantos = m => { let n = 0; for (const p of m.gente) if (p.tipo === 'cliente' && !p.visita && !p.saiu) n++; return n; };
/** @param {M} m @param {any} f */
function entra(m, f) {
  if (f.encenado) {                                                  // dia 2: no corredor que o jogador está usando
    const item = usaMais(m) === 'padaria' ? 'chocolate' : 'biscoito', resto = f.lista.filter(i => !PRODUTOS[i.item].roupa).slice(0, 1);
    f.lista = [{ item, primeiro: true }, ...resto]; f.limite = 0; f.forcado = true; f.encenado = m.t + 12;
  }
  if (m.e.ar === 'chuva' && chovendo(m) && !f.motivo && !f.pedidao && !f.fregues && m.rng.eventos.chance(m.P.ar.abrigo)) { f.abrigo = true; f.lista = []; f.pertences = []; f.compraSePerguntar = m.rng.eventos.chance(m.P.ar.abrigoCompra); }
  m.r.conta.chegaram++;
  return surge(m, f);
}
/** @param {M} m @param {any} mais @param {number} [x] */
const avulsa = (m, mais, x = m.e.x) => Object.assign(sorteiaFicha(m.rng, m.e.dia, m.P, m.e.ar, x, null, m.cfg.perfil), mais);
/** As próximas `n` chegadas se adiantam (cheiro). @param {M} m @param {number} n */
export function adianta(m, n) { const D = m.r.dia; for (let i = D.i; i < Math.min(D.fichas.length, D.i + n); i++) D.fichas[i].h = Math.min(D.fichas[i].h, m.e.x + .01 * (i - D.i)); }
/** @param {M} m */
function chegadas(m) {
  const D = m.r.dia, P = m.P, x = m.e.x;
  if (D.onibus && m.t >= D.onibus.em && D.onibus.n) {
    const f = D.fichas[D.i] ? D.fichas[D.i++] : avulsa(m, {});
    f.lado = D.onibus.lado; D.onibus.n--; D.onibus.em = m.t + P.faisca.onibusEm / P.faisca.onibusGente; entra(m, f); return;
  }
  if (D.i >= D.fichas.length || D.fichas[D.i].h > x || m.t < D.calma || quantos(m) >= P.dentro(m.e.dia)) return;
  const f = D.fichas[D.i++], palmos = m.e.porta.palmos;
  D.calma = m.t + .6;
  if (palmos < P.porta.palmos && !f.encenado && m.rng.eventos.chance(P.porta.corte * (P.porta.palmos - palmos))) return;
  entra(m, f);
  if (palmos >= P.porta.escancarada && m.rng.eventos.chance(P.porta.escancaraMais)) D.fichas.splice(D.i, 0, avulsa(m, { h: x + .01 }));
}

// ─────────────── faíscas ───────────────
/** @param {M} m */ const chovendo = m => m.e.ar === 'chuva' && m.e.x >= m.P.ar.chuvaDe && m.e.x <= m.P.ar.chuvaAte;
/** @param {M} m @param {string} tipo */
function pode(m, tipo) {
  const e = m.e, F = m.P.faisca, meninas = m.gente.some(p => p.tipo === 'menina'), entregador = m.gente.some(p => p.tipo === 'entregador');
  const pedidao = m.gente.some(p => p.pedidao && !p.saiu);
  if (tipo === 'meninas') return !e.luz.apagao && !chovendo(m) && !meninas && !entregador;
  if (tipo === 'onibus') return !e.luz.apagao && !pedidao && e.porta.palmos >= F.palmos && e.postos.caixa1.fila.length <= F.onibusFila;
  if (tipo === 'entregador') return e.estoque.pilha <= F.entregadorPilha && e.porta.palmos >= F.palmos && !meninas && !e.chao.some(c => c.tipo === 'caixas');
  return !(e.faisca && e.faisca.tipo === 'onibus') && pedidaoOnde(m) !== null;
}
/** @param {M} m @returns {'padaria'|'frios'|null} */
function pedidaoOnde(m) {
  const F = m.P.faisca, o = /** @type {any} */ (m.e.postos.padaria.obra), querFrios = m.e.dia >= F.friosDesde && m.r.dia.moeda < F.friosParte;
  if (querFrios && m.e.postos.frios.fila.length <= F.pedidaoFila) return 'frios';
  return m.e.postos.padaria.fila.length <= F.pedidaoFila && (o.forno === 'ASSANDO' || o.carrinho >= F.pedidaoPaes) ? 'padaria' : null;
}
/** @param {M} m @param {string} tipo */
export function acende(m, tipo) {
  if (m.e.faisca || !pode(m, tipo)) return false;
  m.e.faisca = /** @type {any} */ ({ tipo, fase: 'aviso', desde: m.t }); m.r.dia.moeda = m.rng.eventos.r();
  m.emite('faisca', { tipo, fase: 'aviso' });
  return true;
}
/** @param {M} m */
function comeca(m) {
  const f = /** @type {any} */ (m.e.faisca), F = m.P.faisca, g = m.rng.eventos, D = m.r.dia;
  f.fase = 'ativa'; f.desde = m.t; m.emite('faisca', { tipo: f.tipo, fase: 'comeca' });
  if (f.tipo === 'pedidao') {
    const onde = pedidaoOnde(m) || 'padaria', lista = onde === 'frios' ? [{ item: 'frios', g: F.pedidaoFrios }] : [{ item: 'pao', n: F.pedidaoPao[0] + 5 * g.inteiro((F.pedidaoPao[1] - F.pedidaoPao[0]) / 5 + 1) }];
    const ficha = avulsa(m, { pedidao: true, lista, pertences: [], motivo: null, jeito: 'direto', passo: 1.5 });
    ficha.k = JEITOS.comum.k * F.pedidaoK; D.pedidao = entra(m, ficha).id;
  } else if (f.tipo === 'meninas') chegam(m);
  else if (f.tipo === 'onibus') { D.onibus = { n: F.onibusGente, em: m.t, lado: g.chance(.5) ? 1 : -1 }; barulho(m, 6.9, 0, m.P.barulho.onibus, 'onibus'); }
  else entregador(m);
}
/** Boné azul e carrinho: estreita a entrada, deixa quatro caixas na pilha e vai. @param {M} m */
function entregador(m) {
  const F = m.P.faisca, n = ++m.r.dia.entregas;
  const p = novaPessoa(m, { id: 'e' + n, tipo: 'entregador', aparencia: null, altura: 1.76, x: CALCADA.x1, z: CALCADA.meio, rumo: -Math.PI / 2, estado: 'ROTEIRO', passo: 1.35, comoAparece: 'ENTREGA' });
  p.maoR = 'carrinho';
  vaiPara(m, p, { x: 7.95, z: 1.25 }, { vel: 1.35, aoChegar: (mm, q) => {
    q.rumoAlvo = Math.PI / 4;
    for (let i = 1; i <= F.entregadorCaixas; i++) mm.depois(i * F.entregadorDura / (F.entregadorCaixas + 1), m2 => { gesto(m2, q, 'poeCesta', .8, { trava: true }); conta(/** @type {M} */ (m2), 'pilha', m2.e.estoque.pilha + 1); });
    mm.depois(F.entregadorDura, m2 => { q.maoR = null; vaiPara(m2, q, { x: CALCADA.x1, z: CALCADA.meio }, { vel: 1.4, aoChegar: (m3, r) => some(m3, r) }); });
  } });
}
/** @param {M} m */
function faiscas(m) {
  const D = m.r.dia, F = m.P.faisca, f = m.e.faisca;
  if (f) {
    if (f.fase === 'aviso') { if (m.t - f.desde >= F.aviso) comeca(m); return; }
    const fim = f.tipo === 'onibus' ? m.t - f.desde > F.onibusDura : f.tipo === 'meninas' ? !m.gente.some(p => p.tipo === 'menina') : f.tipo === 'entregador' ? !m.gente.some(p => p.tipo === 'entregador')
      : !m.gente.some(p => p.id === D.pedidao && !p.saiu && !p.pagou);
    if (fim && m.t - f.desde > 2) { m.e.faisca = null; D.ultima = m.t; m.emite('faisca', { tipo: f.tipo, fase: 'acaba' }); }
    return;
  }
  if (m.t - D.ultima < F.espaco || m.e.fase !== 'LOJA') return;
  const c = D.baralho.find(q => !q.foi && m.e.x >= q.de);
  if (!c) return;
  if (m.e.x > c.ate || c.branco) { c.foi = true; return; }
  const k = carga(m);
  if (k.soma + F.peso[c.tipo] > m.P.limiteCarga(m.e.dia) || c.estreia && k.soma > F.estreiaCarga) return;
  if (acende(m, c.tipo)) c.foi = true;
}
/** @param {M} m */
function chuva(m) {
  if (!chovendo(m) || m.e.presentes.includes(2) || m.t < m.r.dia.pinga) return;
  m.r.dia.pinga = m.t + m.P.ar.pocaCada; suja(m, 'poca', m.rng.eventos.entre(6.4, 7.4), .7);
}
/** @param {M} m */
function mares(m) {
  const D = m.r.dia;
  D.mares.forEach(([c, s], i) => {
    const antes = D.mareFase[i], fase = m.e.x < c - s ? 0 : m.e.x < c + s ? 1 : 2;
    if (fase !== antes) { D.mareFase[i] = fase; m.emite('dia.mare', { n: i + 1, fase: fase === 1 ? 'sobe' : 'desce' }); }
  });
}

// ─────────────── fases do dia ───────────────
/** @param {M} m @param {any} fase @param {string} evento */
function vira(m, fase, evento) { m.e.fase = fase; m.r.dia.fase = m.t; if (evento) m.emite(evento, {}); }
/** A porta bateu no chão. @param {M} m */
export function fechaCedo(m) { m.e.porta.palmos = 0; m.e.porta.curso = 0; m.e.porta.aberta = false; vira(m, 'FECHOU_CEDO', 'dia.fechouCedo'); }
/** Pula para a fração x do dia. @param {M} m @param {number} x */
export function hora(m, x) { const D = m.r.dia; D.abriu = m.t - x * m.P.duracao(m.e.dia); while (D.i < D.fichas.length && D.fichas[D.i].h < x - .02) D.i++; for (const c of D.baralho) if (c.ate < x) c.foi = true; }
/** @param {M} m @param {any} nome */
export const ar = (m, nome) => { m.e.ar = nome; };

export const diretor = {
  nome: 'diretor', cabe: (m, peso) => cabe(m, peso), carga,
  /** @param {M} m */
  inicia(m) {
    const e = m.e, dia = e.dia;
    e.fase = 'ABRIR'; e.x = 0; e.hora = m.P.dia.horaInicio; e.faisca = null; m.ultimaChamada = false;
    e.ar = /** @type {any} */ (e.modo === 'livia' ? 'comum' : e.modo === 'qualquer' ? 'comum' : arForcado(dia, m.cfg.perfil.ar || 'comum', m.P));
    const s = e.modo === 'livia' ? { fichas: [], mares: [] } : sorteiaPublico(m.rng, dia, m.P, m.cfg.perfil, e.ar);
    m.r.dia = { abriu: 0, fase: 0, fichas: s.fichas, mares: s.mares, mareFase: [0, 0, 0], i: 0, calma: 0, uso: { padaria: 0, frios: 0, caixa1: 0, caixa2: 0 }, ultima: -99, onibus: null, pedidao: null, moeda: 1, entregas: 0, pinga: 0, baralho: [] };
    if (e.modo !== 'livia') m.r.dia.baralho = montaBaralho(m);
    if (dia === 1 && s.fichas.length) { const f = s.fichas[0]; m.r.dia.i = 1; m.r.conta.chegaram++; surge(m, { ...f, x: FACHADA.antenor[0], z: FACHADA.antenor[1] }); }
  },
  /** @param {M} m @param {number} dt */
  passo(m, dt) {
    const e = m.e, D = m.r.dia, P = m.P, g = e.porta;
    switch (e.fase) {
      case 'ABRIR':
        if (m.t > P.dia.abrirSozinha) g.curso = Math.min(1, g.curso + dt);
        if (g.curso < .98 && m.t < P.dia.abrir) return;
        g.curso = 1; g.aberta = true; D.abriu = m.t; vira(m, 'LOJA', '');
        m.emite('dia.abriu', { dia: e.dia, ar: e.ar, estreias: e.modo === 'normal' ? ESTREIAS[e.dia] || [] : [] });
        return;
      case 'LOJA':
        if (e.modo === 'livia') return;
        e.x = Math.min(1, (m.t - D.abriu) / P.duracao(e.dia)); e.hora = P.dia.horaInicio + (P.dia.horaFim - P.dia.horaInicio) * e.x;
        for (const q of POSTOS) if (olhando(m, q)) D.uso[q] += dt;
        mares(m); chegadas(m); chuva(m);
        if (m.tick % 30 === 0) faiscas(m);
        if (m.tick % 15 === 0) { m.r.conta.cargaVezes++; const c = carga(m).soma; if (c > P.limiteCarga(e.dia)) m.r.conta.cargaAlta++; m.r.conta.cargaSoma += c; }
        if (e.x >= 1) vira(m, 'ULTIMOS', 'dia.ultimos');
        return;
      case 'ULTIMOS':
        if (m.tick % 30 === 0 && e.faisca) faiscas(m);
        m.ultimaChamada = m.t - D.fase >= P.dia.ultimos;
        if (!m.gente.some(p => (p.tipo === 'cliente' || p.tipo === 'menina' || p.tipo === 'entregador') && p.z > -.05 || p.tipo === 'cliente' && !p.saiu && !p.visita)) vira(m, 'FECHAR', 'dia.fechar');
        return;
      case 'FECHAR':
        if (m.t - D.fase > P.dia.fecharSozinha) g.curso = Math.max(0, g.curso - dt * .8);
        if (g.curso <= .02) { g.curso = 0; g.aberta = false; vira(m, 'FIM', 'dia.acabou'); }
    }
  },
};
