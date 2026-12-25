// Simulação de mentira (ARQUITETURA 25): 10 clientes em rotas fixas da planta passando por todas as ACOES, postos que respondem
// a comandos com contas simples e todos os eventos em rodízio. Serve para A3 a A7 enquanto A1 e A2 não chegam.
/** @import {Sim, CfgSim, Estado, Pessoa, Evento, Posto, Preso, EstadoPosto} from '../contratos/tipos.js' */
/** @import {Comando} from '../contratos/comandos.js' */
import { ACOES, ELENCO, NADA } from '../contratos/nomes.js';
import { VAGAS, POSTOS_PLANTA, CORREDORES, FACHADA, PORTA_ESTOQUE, PONTOS, CALCADA, zonaDe } from '../contratos/planta.js';
import { PRODUTOS, VAOS, PERTENCES, LUGARES } from '../contratos/produtos.js';
import { FREGUESES, alturaDe } from '../contratos/fregueses.js';
import { EVENTOS } from '../contratos/eventos.js';
import { FALAS } from '../contratos/falas.js';
import { limita, normaliza, rumoDe, dist, interpola, interpolaRumo, sen } from '../comum/mat.js';
import { sorteioDeEnfeite, numeroDe } from '../comum/util.js';

export const PASSO = 1 / 30;
const CLIENTES = 10, FRENTE = 5.15, FUNDO = 12.1, ENTRADA_X = 6.95;
const POSTOS = /** @type {Posto[]} */ (['padaria', 'frios', 'caixa1', 'caixa2']);
const DE_CLIENTE = Object.keys(ACOES).filter(a => ['maos', 'esconder', 'guardar', 'espera', 'social', 'percalco', 'pagar'].includes(ACOES[a].grupo) && a !== 'seguraItem');
const ANDARES = ['andar', 'andarLeve', 'andarPesado', 'andarIdoso'];
const doGrupo = g => Object.keys(ACOES).filter(a => ACOES[a].grupo === g);
/** O que cada um da equipe demonstra, em rodízio; o Gustavo mostra também o que é de todos. */
const LISTA = { rachel: doGrupo('rachel'), tatiane: doGrupo('tatiane'), vitoria: doGrupo('vitoria'), kethelyn: doGrupo('kethelyn'), gustavo: [...doGrupo('gustavo'), 'parado2', 'parado3', 'correr', 'passaDeLado', 'seguraItem', ...doGrupo('fim')] };

/** @param {CfgSim} cfg @returns {Sim} */
export function criaSim(cfg) {
  const r = sorteioDeEnfeite(numeroDe('falsa' + cfg.semente)), sorteia = l => l[r() * l.length | 0];
  const duracao = Math.min(270, 150 + 12 * (cfg.dia - 1));
  /** @type {Evento[]} */ let saida = [];
  /** @type {Evento[]} */ let entrega = [];
  /** @type {Comando[]} */ let fila = [];
  const fita = [], segredos = [];
  /** @type {{tick:number, c:Comando}[]} */ let gravada = [];
  /** @type {{t:number, fn:()=>void}[]} */ const agenda = [];
  let proximoCliente = 1, voltaAcao = 0, voltaEvento = 0, desdeFase = 0, olho = /** @type {any} */ ({ modo: 'GERAL', posto: null }), proximoId = 100;
  const historico = [], guardados = [];
  /** o que a simulação sabe de cada pessoa e não mostra */
  const dentro = new Map();

  /** @type {Estado} */
  const e = {
    tick: 0, t: 0, dia: cfg.dia, fase: 'ABRIR', hora: 7, x: 0, ar: /** @type {any} */ (cfg.perfil.ar || 'comum'), modo: cfg.modo || 'normal', pessoas: [],
    postos: /** @type {any} */ ({}),
    porta: { palmos: 5, aberta: false, alca: false, seguidas: 0, curso: 0 },
    correria: { canta: false, ate: 0 }, luz: { piscando: false, apagao: false, carga: 45 },
    vaos: {}, estoque: { engradados: 10, caixasGondola: 6, pilha: 2, cestinhas: 36, picoles: 4 },
    geladeiras: Array(8).fill(false), geladeirasDesde: Array(8).fill(0), chao: [], cheiro: null, gustavo: { tarefas: [] },
    caixa: { venda: 0, perdido: 0 }, faisca: null, objetos: { latinha: true, corrente: 'presa', quadro: true }, presentes: cfg.perfil.presentes.slice(), livia: null,
  };
  for (const v of VAOS) e.vaos[v] = { n: 8, max: 8 };
  for (const posto of POSTOS) e.postos[posto] = {
    posto, liberado: true, fase: posto === 'caixa2' ? 'FECHADO' : 'LIVRE', desde: 0, embalo: 0, nivel: 0, cliente: null, fila: [], progresso: 0,
    obra: posto === 'padaria' ? { pedido: 0, saco: 0, noAr: 0, inclina: 0, assadeira: 12, carrinho: 60, fresco: false, prontos: [], embaixo: 2, lugares: 3, forno: 'VAZIO', fornoP: 0, escrevendo: null }
      : posto === 'frios' ? { pedido: 0, peso: 0, fatias: 0, peca: 800, penduradas: 6, trava: 0, canta: false }
        : { esteira: [], atual: 0, total: 0, frase: 0, falhas: 0, pagamento: null, balas: cfg.dia >= 9 },
  };
  /** @type {any} */ const pao = e.postos.padaria.obra;
  /** @type {any} */ const frios = e.postos.frios.obra;

  function emite(nome, dados) { saida.push(/** @type {Evento} */ (Object.assign({ t: e.t }, dados, { nome }))); }
  function depois(s, fn) { agenda.push({ t: e.t + s, fn }); }
  function muda(posto, fase) { posto.fase = fase; posto.desde = e.t; }

  // ───────── gente ─────────
  /** @returns {Pessoa} */
  function pessoa(id, tipo, x, z, mais) {
    /** @type {Pessoa} */
    const p = {
      id, tipo, fregues: null, aparencia: null, x, z, rumo: 0, xa: x, za: z, rumoa: 0, vel: 0, andou: 0, altura: 1.68, estado: 'LIVRE', zona: zonaDe(x, z),
      corpo: { acao: NADA, desde: 0, dur: 0, alvo: null, postura: 'neutro', expressao: 'neutro', olhar: { tipo: 'frente' }, floreio: 0 },
      cesta: [], temCesta: false, maoL: null, maoR: null, presos: [], fila: null, pedido: null, perdida: false, visivel: 1, ...mais,
    };
    p.rumoa = p.rumo;
    e.pessoas.push(p);
    dentro.set(id, { tarefas: [], i: 0, desde: e.t, passo: 1.25, naFila: null, lista: [], escondeu: null });
    return p;
  }
  function acao(p, nome, dur) {
    const a = ACOES[nome], c = p.corpo;
    c.acao = nome; c.desde = e.t; c.dur = a && !a.laco ? dur || a.dur : 0;
    return dur || (a ? a.laco ? 3 : a.dur : 0);
  }
  for (const id of ['rachel', 'tatiane', 'vitoria', 'kethelyn', 'gustavo']) {
    const posto = ELENCO[id].posto, l = posto ? POSTOS_PLANTA[posto] : { lugar: PONTOS.fornoPorta, rumo: Math.PI };
    pessoa(id, 'equipe', l.lugar[0], l.lugar[1], { altura: ELENCO[id].altura, rumo: l.rumo, corpo: { acao: 'parado', desde: 0, dur: 0, alvo: null, postura: 'neutro', expressao: ELENCO[id].expressao, olhar: { tipo: 'frente' }, floreio: 0 } });
  }

  /** Caminho pelos corredores, sem cruzar gôndola. */
  function rota(x0, z0, x1, z1) {
    const lado = z => z < 5.4 ? 'f' : z > 11.9 ? 't' : 'm', perto = x => ['C1', 'C2', 'C3', 'C4'].map(c => CORREDORES[c]).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
    const de = lado(z0), para = lado(z1), pts = [], ca = perto(x0), cb = perto(x1);
    if (de === 'm' && para === 'm' && ca === cb) return [[x1, z1]];
    let atual = de;
    if (de === 'm') { atual = para === 'm' ? (z0 + z1 < 17 ? 'f' : 't') : para; pts.push([ca, atual === 'f' ? FRENTE : FUNDO]); }
    else if (de === 'f') pts.push([x0, z0 < 0 ? 0 : z0], [x0, FRENTE]);
    else pts.push([z0 > 13 ? (x0 > 7.5 ? 8.2 : 6.9) : x0, Math.min(z0, 13.8)], [z0 > 13 ? (x0 > 7.5 ? 7.95 : 6.9) : x0, FUNDO]);
    if (para !== 'm' && para !== atual) { const c = Math.abs(x0 - x1) < 9 ? perto((x0 + x1) / 2) : ca; pts.push([c, atual === 'f' ? FRENTE : FUNDO], [c, para === 'f' ? FRENTE : FUNDO]); atual = para; }
    if (para === 'm') pts.push([cb, atual === 'f' ? FRENTE : FUNDO], [cb, z1]);
    else if (para === 'f') pts.push([x1, FRENTE]);
    else pts.push([z1 > 13 ? (x1 > 7.5 ? 7.95 : 6.9) : x1, FUNDO]);
    if (para === 't' && z1 > 13) pts.push([x1 > 7.5 ? 8.2 : 6.9, x1 > 7.5 ? 12.7 : 13.8]);
    pts.push([x1, z1]);
    return pts;
  }

  function novoCliente() {
    const n = proximoCliente++, fregues = n <= 16 ? n : null, f = fregues ? FREGUESES[fregues] : null, lado = n % 2 ? -1 : 1;
    const ap = f ? f.aparencia : { corpo: r() * 6 | 0, largura: r() * 2 - 1, altura: r() * 2 - 1, rosto: r() * 8 | 0, idade: r() * 3 | 0, pele: r() * 8 | 0, cabelo: r() * 12 | 0, corCabelo: r() * 8 | 0, cima: r() * 8 | 0, corCima: r() * 16 | 0, baixo: r() * 5 | 0, corBaixo: r() * 10 | 0, sapato: r() * 4 | 0, corSapato: r() * 8 | 0, acessorios: r() < .3 ? [r() * 6 | 0] : [], assinatura: null };
    const x = n === 1 ? FACHADA.antenor[0] : lado < 0 ? CALCADA.x0 : CALCADA.x1;
    const p = pessoa('c' + n, 'cliente', x, CALCADA.meio, { fregues, aparencia: ap, altura: f ? f.altura : alturaDe(ap), rumo: lado < 0 ? Math.PI / 2 : -Math.PI / 2, estado: 'CHEGA' });
    const d = dentro.get(p.id), vagas = Object.keys(VAGAS).filter(v => v !== 'picole'), escolha = Array.from({ length: 1 + n % 3 }, (_, i) => vagas[(n * 5 + i * 4) % vagas.length]);
    d.passo = [1.25, .9, 1.6, 1][n % 4]; d.andar = ANDARES[n % 4];
    const T = d.tarefas;
    T.push({ anda: [[ENTRADA_X, CALCADA.meio], [ENTRADA_X, 1.6]], estado: 'CHEGA' });
    T.push({ faz: 'pegaBaixo', estado: 'ENTRA', fim: () => { p.temCesta = true; p.maoL = 'cestinha'; e.estoque.cestinhas = Math.max(0, e.estoque.cestinhas - 1); emite('pessoa.entrou', { id: p.id, fregues }); emite('estoque', { qual: 'cestinhas', n: e.estoque.cestinhas }); } });
    for (const v of escolha) {
      const g = VAGAS[v];
      T.push({ ate: [g.x, g.z], estado: 'ANDA' }, { vira: g.rumo, faz: DE_CLIENTE[voltaAcao++ % DE_CLIENTE.length], estado: 'EXAMINA', guarda: v });
      T.push({ faz: n % 2 ? 'pegaAlto' : 'pegaBaixo', estado: 'PEGA', alvo: v, fim: () => pega(p, v) });
      T.push({ faz: 'poeCesta', estado: 'PEGA', fim: () => { if (p.maoR) { p.cesta.push(p.maoR); p.maoR = null; } } });
    }
    if (n % 3) T.push({ fila: n % 3 === 1 ? 'padaria' : 'frios' });
    T.push({ faz: DE_CLIENTE[voltaAcao++ % DE_CLIENTE.length], estado: 'ANDA', guarda: 'cafe' });
    T.push({ fila: n % 4 === 3 ? 'caixa2' : 'caixa1' });
    T.push({ sai: lado });
    emite('pessoa.surgiu', { id: p.id });
    return p;
  }
  function pega(p, v) {
    const vao = e.vaos[v];
    if (!vao || vao.n < 1) { emite('pessoa.faltou', { id: p.id, item: v }); return; }
    vao.n--; p.maoR = v;
    emite('pessoa.pegou', { id: p.id, item: v, vao: v }); emite('vao', { vao: v, n: vao.n });
    if (VAGAS[v].movel === 'geladeiras') geladeira(limita(Math.floor((VAGAS[v].z - 5) / .95), 0, 7), true);
    if (vao.n === 0) depois(6, () => repoe(v));
  }
  function repoe(v) { e.vaos[v].n = 8; emite('vao', { vao: v, n: 8 }); }
  function geladeira(i, abre) { if (e.geladeiras[i] === abre) return; e.geladeiras[i] = abre; e.geladeirasDesde[i] = e.t; emite('geladeira', { porta: i, aberta: abre }); if (abre) depois(5, () => geladeira(i, false)); }

  /** Depois de esconde* e guarda*: o objeto passa a existir no corpo. */
  function prende(p, nome, vaga) {
    const m = /^(esconde|guarda)(CinturaF|CinturaT|Bolso|Bolsa)$/.exec(nome);
    if (!m || p.presos.length > 1) return;
    const lugar = /** @type {Preso['lugar']} */ (m[2][0].toLowerCase() + m[2].slice(1)), cabe = VAGAS[vaga] && PRODUTOS[vaga].roupa ? vaga : 'cafe';
    const item = m[1] === 'esconde' ? cabe : sorteia(Object.keys(PERTENCES));
    p.presos.push({ item, lugar, fora: .75, sobe: 0, etiqueta: false });
    if (m[1] === 'esconde') { dentro.get(p.id).escondeu = item; segredos.push({ nome: 'segredo.escondeu', t: e.t, id: p.id, item, lugar }); guardados.push({ quem: p.id, quadros: historico.slice(-60) }); }
  }

  function anda(p, d, pts, dt) {
    let resta = d.passo * dt; p.vel = d.passo;
    while (resta > 0 && d.i < pts.length) {
      const [x, z] = pts[d.i], dx = x - p.x, dz = z - p.z, q = dist(dx, dz);
      if (q > .001) p.rumo = normaliza(p.rumo + limita(normaliza(rumoDe(p.x, p.z, x, z) - p.rumo), -7 * dt, 7 * dt));
      if (q <= resta) { p.x = x; p.z = z; p.andou += q; resta -= q; d.i++; } else { p.x += dx / q * resta; p.z += dz / q * resta; p.andou += resta; resta = 0; }
    }
    if (d.i >= pts.length) { p.vel = 0; return true; }
    return false;
  }

  function vive(p, dt) {
    const d = dentro.get(p.id), T = d.tarefas[0];
    if (!T) return;
    if (T.estado) p.estado = T.estado;
    const acaba = () => { if (T.fim) T.fim(); d.tarefas.shift(); d.i = 0; d.comecou = false; p.corpo.acao = NADA; p.corpo.dur = 0; p.corpo.desde = e.t; };
    if (T.ate && !T.anda) T.anda = rota(p.x, p.z, T.ate[0], T.ate[1]);
    if (T.anda) {
      if (!d.comecou) { d.comecou = true; p.corpo.acao = d.andar || 'andar'; p.corpo.desde = e.t; p.corpo.dur = 0; p.corpo.olhar = { tipo: 'frente' }; }
      if (anda(p, d, T.anda, dt)) acaba();
    } else if (T.faz) {
      if (!d.comecou) { d.comecou = true; T.fimEm = e.t + acao(p, T.faz); p.corpo.alvo = T.alvo || null; p.corpo.expressao = sorteia(['neutro', 'feliz', 'procura', 'surpresa', 'triste', 'brava']); if (T.alvo) p.corpo.olhar = { tipo: 'ponto', x: VAGAS[T.alvo].x, y: 1.1, z: VAGAS[T.alvo].z }; }
      if (T.vira !== undefined) p.rumo = interpolaRumo(p.rumo, T.vira, .15);
      if (e.t >= T.fimEm) { prende(p, T.faz, T.guarda); acaba(); }
    } else if (T.fila) {
      /** @type {EstadoPosto} */ const posto = e.postos[T.fila];
      if (!d.naFila) {
        if (posto.fila.length >= 6) { p.corpo.acao = 'trocaPe'; return; }
        d.naFila = T.fila; posto.fila.push(p.id); p.estado = 'FILA'; p.fila = { posto: T.fila, lugar: posto.fila.length - 1 };
        d.caminho = rota(p.x, p.z, POSTOS_PLANTA[T.fila].fila[p.fila.lugar][0], POSTOS_PLANTA[T.fila].fila[p.fila.lugar][1]); d.i = 0;
        emite('pessoa.fila', { id: p.id, posto: T.fila, lugar: p.fila.lugar });
      }
      const lugar = posto.fila.indexOf(p.id);
      if (lugar < 0) { d.naFila = null; p.fila = null; p.pedido = null; acaba(); return; }
      if (lugar !== p.fila.lugar) { p.fila.lugar = lugar; const v = POSTOS_PLANTA[T.fila].fila[lugar]; d.caminho = [v]; d.i = 0; emite('pessoa.fila', { id: p.id, posto: T.fila, lugar }); }
      if (d.i < d.caminho.length) { p.corpo.acao = d.andar || 'andar'; anda(p, d, d.caminho, dt); d.chegou = d.i >= d.caminho.length; if (d.chegou) { acao(p, 'parado'); } }
      else {
        p.rumo = interpolaRumo(p.rumo, lugar === 0 ? POSTOS_PLANTA[T.fila].rumoCliente : rumoDe(p.x, p.z, ...POSTOS_PLANTA[T.fila].fila[lugar - 1]), .12);
        if (lugar === 0 && posto.cliente !== p.id && (posto.fase === 'LIVRE')) atende(posto, p);
        else if (lugar > 0 && (e.tick + lugar * 40) % 240 === 0) { const a = sorteia(['trocaPe', 'relogio', 'bufa', 'viraPorta']); acao(p, a); if (a === 'bufa') emite('pessoa.bufou', { id: p.id }); }
      }
    } else if (T.sai) {
      const x = p.x < 3 ? 1.95 : 4.2;
      T.anda = [[x, 1], [x, CALCADA.meio], [T.sai < 0 ? CALCADA.x0 : CALCADA.x1, CALCADA.meio]]; T.estado = 'SAI_BEM';
      p.temCesta = false; p.maoL = null; p.maoR = 'sacola'; p.cesta.length = 0;
      depois(4, () => emite('pessoa.saiu', { id: p.id, como: d.escondeu ? 'semPagar' : 'contente' }));
      T.fim = () => { emite('pessoa.sumiu', { id: p.id }); e.pessoas.splice(e.pessoas.indexOf(p), 1); dentro.delete(p.id); };
    }
  }

  // ───────── postos ─────────
  function atende(posto, p) {
    posto.cliente = p.id; posto.progresso = 0; muda(posto, 'CHEGOU'); p.estado = 'ATENDIDO';
    p.corpo.olhar = { tipo: 'pessoa', id: POSTOS_PLANTA[posto.posto].quem };
    let pedido;
    if (posto.posto === 'padaria') { const n = FREGUESES[p.fregues]?.costume.pao || 2 + (r() * 11 | 0); pedido = { tipo: 'pao', n }; Object.assign(pao, { pedido: n, saco: 0, noAr: 0, inclina: 0 }); }
    else if (posto.posto === 'frios') { const g = 100 + 50 * (r() * 5 | 0); pedido = { tipo: 'frios', g }; Object.assign(frios, { pedido: g, peso: 0, fatias: 0 }); }
    else {
      pedido = { tipo: 'caixa' };
      const o = /** @type {any} */ (posto.obra), itens = p.cesta.length ? p.cesta : ['pao'];
      o.esteira = itens.map(item => ({ id: proximoId++, item, preco: PRODUTOS[item].preco, passou: false }));
      Object.assign(o, { atual: o.esteira[0].id, total: 0, frase: 0, falhas: 0, pagamento: null });
    }
    p.pedido = pedido;
    emite('posto.chegou', { posto: posto.posto, id: p.id, pedido, sempre: false });
    depois(.4, () => { if (posto.fase === 'CHEGOU') { muda(posto, 'AUTO'); emite('posto.maos', { posto: posto.posto, quem: 'auto' }); } });
  }
  function naMao(posto) { if (posto.fase === 'AUTO' || posto.fase === 'CHEGOU') { muda(posto, 'NA_MAO'); emite('posto.maos', { posto: posto.posto, quem: 'mao' }); } return posto.fase === 'NA_MAO'; }
  function fecha(posto, resultado, valor) {
    if (posto.fase === 'FECHO') return;
    muda(posto, 'FECHO'); posto.progresso = 1;
    const id = posto.cliente;
    if (resultado) {
      posto.embalo = limita(posto.embalo + { cravou: 16, bom: 9, passou: -6 }[resultado], 0, 36);
      emite('posto.ponto', { posto: posto.posto, resultado, id, valor });
    }
    if (valor && posto.posto.startsWith('caixa')) e.caixa.venda += valor;
    depois(.35, () => { posto.fila = posto.fila.filter(x => x !== id); posto.cliente = null; posto.progresso = 0; muda(posto, 'LIVRE'); });
  }
  let solto = 0, paradoFrios = 0; const caindo = [];
  function trabalha(dt) {
    for (const nome of POSTOS) {
      const posto = e.postos[nome];
      if (nome === 'caixa2' && posto.fase === 'FECHADO' && posto.fila.length) abreCaixa2();
      if (!(olho.modo === 'POSTO' && olho.posto === nome) && !e.correria.canta) posto.embalo = Math.max(0, posto.embalo - dt);
      const nivel = posto.embalo <= 0 ? 0 : posto.embalo <= 12 ? 1 : posto.embalo <= 24 ? 2 : 3;
      if (nivel !== posto.nivel) { emite('posto.embalo', { posto: nome, nivel, antes: posto.nivel }); posto.nivel = nivel; }
      const quem = e.pessoas.find(p => p.id === POSTOS_PLANTA[nome].quem);
      if (quem) quem.corpo.floreio = nivel;
      if (posto.fase !== 'AUTO') continue;
      const c = /** @type {any} */ (posto.obra), dur = { padaria: 12, frios: 17 }[nome] || 6 + 2 * c.esteira.length;
      posto.progresso = limita(posto.progresso + dt * [1, 1.3, 1.6, 1.9][nivel] / dur);
      if (nome === 'padaria') pao.saco = Math.floor(pao.pedido * posto.progresso);
      else if (nome === 'frios') frios.peso = Math.round(frios.pedido * posto.progresso);
      else for (let i = 0; i < c.esteira.length; i++) if (!c.esteira[i].passou && posto.progresso > (i + 1) / (c.esteira.length + 1)) passa(posto, c.esteira[i]);
      if (posto.progresso >= 1) {
        if (nome === 'padaria') emite('pao.fechou', { n: pao.pedido, pedido: pao.pedido });
        if (nome === 'frios') emite('frios.fechou', { peso: frios.peso, pedido: frios.pedido });
        if (nome.startsWith('caixa')) { emite('caixa.pagamento', { posto: nome, tipo: 'pix', falta: 0 }); emite('caixa.fechou', { posto: nome, total: c.total }); }
        fecha(posto, null, c.total);
      }
    }
    // pão na mão
    const P = e.postos.padaria;
    if (P.fase === 'NA_MAO') {
      if (pao.inclina > 0 && pao.assadeira > 0) {
        solto += dt * (4 + 8 * limita((pao.inclina - .33) / .67));
        while (solto >= 1 && pao.assadeira > 0) { solto--; pao.assadeira--; pao.noAr++; caindo.push(e.t + .22); emite('pao.rolou', { n: pao.saco + pao.noAr }); }
      }
      while (caindo.length && caindo[0] <= e.t) { caindo.shift(); pao.noAr--; pao.saco++; emite('pao.caiu', { n: pao.saco, pedido: pao.pedido }); P.desde = e.t; }
      P.progresso = limita(pao.saco / pao.pedido);
      if (!pao.inclina && !pao.noAr && pao.saco >= pao.pedido && e.t - P.desde > .25) {
        const a = pao.saco - pao.pedido;
        if (a > 1) emite('pao.excesso', { n: a - 1 });
        emite('pao.fechou', { n: pao.saco, pedido: pao.pedido });
        fecha(P, a === 0 ? 'cravou' : a === 1 ? 'bom' : 'passou', pao.pedido);
      }
    }
    if (pao.assadeira === 0) { pao.assadeira = 12; pao.carrinho = pao.carrinho > 12 ? pao.carrinho - 12 : 60; emite('pao.assadeira', { resta: pao.carrinho }); }
    // frios na mão
    const F = e.postos.frios;
    frios.trava = Math.max(0, frios.trava - dt);
    if (F.fase === 'NA_MAO' && frios.peso >= frios.pedido - 8 && e.t - paradoFrios > .7) {
      const a = frios.peso - frios.pedido;
      emite('frios.fechou', { peso: frios.peso, pedido: frios.pedido });
      fecha(F, a <= 8 ? 'cravou' : a <= 30 ? 'bom' : 'passou', Math.round(frios.pedido * .06));
    }
  }
  function passa(posto, item) {
    const c = /** @type {any} */ (posto.obra);
    item.passou = true; c.total += item.preco; c.frase++;
    const falta = c.esteira.find(i => !i.passou); c.atual = falta ? falta.id : 0;
    emite('caixa.bip', { posto: posto.posto, item: item.item, nota: c.frase, frase: c.frase });
  }
  function abreCaixa2() {
    const c = e.postos.caixa2;
    if (c.fase !== 'FECHADO') return;
    muda(c, 'ABRINDO'); emite('caixa2.fase', { para: 'ABRINDO' });
    depois(2, () => { muda(c, 'LIVRE'); e.objetos.corrente = 'solta'; emite('caixa2.fase', { para: 'LIVRE' }); });
  }

  // ───────── o que acontece na loja ─────────
  function correria() { e.correria = { canta: true, ate: e.t + 8 }; emite('correria', { liga: true }); depois(8, () => { e.correria.canta = false; emite('correria', { liga: false }); }); }
  function apagao() {
    e.luz.piscando = true; e.luz.carga = 108; emite('luz', { estado: 'piscando' });
    depois(3, () => { e.luz.piscando = false; e.luz.apagao = true; e.objetos.quadro = false; emite('luz', { estado: 'apagao' }); });
    depois(11, luzVolta);
  }
  function luzVolta() { if (!e.luz.apagao) return; e.luz.apagao = false; e.luz.carga = 45; e.objetos.quadro = true; emite('luz', { estado: 'normal' }); }
  function suja(tipo, x, z) {
    const id = proximoId++, c = { id, tipo, x, z, r: tipo === 'poca' ? .35 : .4, desde: e.t, itens: tipo === 'poca' ? [] : ['cafe'] };
    e.chao.push(c); emite('chao', { id, tipo, x, z, liga: true }); depois(12, () => limpa(id));
  }
  function limpa(id) { const i = e.chao.findIndex(c => c.id === id); if (i < 0) return; const c = e.chao[i]; e.chao.splice(i, 1); emite('chao', { id, tipo: c.tipo, x: c.x, z: c.z, liga: false }); }
  function cheiro() { const id = proximoId++; e.cheiro = { id, ate: e.t + 25, x: 5.55, z: 14.65 }; emite('cheiro', { liga: true, x: 5.55, z: 14.65, raio: 6 }); depois(25, () => { e.cheiro = null; emite('cheiro', { liga: false, x: 5.55, z: 14.65, raio: 6 }); }); }
  function forno() {
    if (pao.forno !== 'VAZIO') return;
    const fases = [['CARREGANDO', 3], ['ASSANDO', 8], ['DOURADO', 6], ['ENTREGA', 4], ['VAZIO', 0]]; let t = 0;
    for (const [f, dur] of fases) { depois(t, () => { const de = pao.forno; pao.forno = f; pao.fornoP = 0; pao.fornoDur = dur; emite('forno.fase', { de, para: f, dourada: f === 'ENTREGA' }); if (f === 'ENTREGA') cheiro(); }); t += Number(dur); }
  }
  function meninas() {
    if (e.pessoas.some(p => p.tipo === 'menina')) return;
    for (const id of ['livia', 'cecilia']) {
      const p = pessoa(id, 'menina', id === 'livia' ? 8.9 : 9.4, CALCADA.meio, { altura: ELENCO[id].altura, estado: 'CORRE' }), d = dentro.get(id);
      d.passo = id === 'livia' ? 2.4 : 1.9; d.andar = 'correM';
      d.tarefas.push({ anda: [[ENTRADA_X, CALCADA.meio], [ENTRADA_X, 4]], estado: 'CORRE' });
      doGrupo('meninas').filter(a => a !== 'correM').forEach((a, i) => {
        const [x, z] = [[CORREDORES.C3, 8], [CORREDORES.C4, 10], [CORREDORES.C2, 9], [6.9, 4]][i % 4];
        d.tarefas.push({ ate: [x + (id === 'livia' ? 0 : .3), z], estado: 'CORRE' }, { faz: a, estado: 'CORRE', fim: () => emite('meninas', { quem: id, fez: 'corre', alvo: null }) });
      });
      d.tarefas.push({ ate: [ENTRADA_X, 4] }, { anda: [[ENTRADA_X, CALCADA.meio], [CALCADA.x1, CALCADA.meio]], fim: () => { emite('pessoa.sumiu', { id }); e.pessoas.splice(e.pessoas.indexOf(p), 1); dentro.delete(id); } });
      emite('pessoa.surgiu', { id });
    }
    emite('meninas', { quem: 'livia', fez: 'corre' });
  }
  function porta(palmos, motivo) { const antes = e.porta.palmos; e.porta.palmos = limita(palmos, 0, 6); if (palmos < antes) emite('porta.desceu', { palmos: e.porta.palmos, motivo, id: 'c1' }); else emite('porta.subiu', { palmos: e.porta.palmos }); }

  /** Dados de exemplo dos eventos que nada acima provoca sozinho; função = muda o estado de verdade. */
  const c1 = () => (e.pessoas.find(p => p.tipo === 'cliente' && p.z > 0) || e.pessoas[0]), onde = p => ({ x: p.x, z: p.z });
  const RODIZIO = {
    'correria': correria, 'luz': apagao, 'forno.fase': forno, 'meninas': meninas, 'chao': () => suja('poca', 6.9, 3.4), 'barulho': () => { suja('caixas', 8, 3.4); emite('barulho', { x: 8, z: 3.4, raio: 6, fonte: 'caixas' }); },
    'porta.desceu': () => { porta(Math.max(1, e.porta.palmos - 1), 'chateado'); depois(6, () => porta(5)); },
    'porta.alca': () => { e.porta.alca = true; emite('porta.alca', { pronta: true }); depois(8, () => { e.porta.alca = false; emite('porta.alca', { pronta: false }); }); },
    'faisca': () => { e.faisca = { tipo: 'onibus', fase: 'aviso', desde: e.t }; emite('faisca', { tipo: 'onibus', fase: 'aviso' }); depois(3, () => { e.faisca = { tipo: 'onibus', fase: 'ativa', desde: e.t }; emite('faisca', { tipo: 'onibus', fase: 'comeca' }); emite('barulho', { x: 6.9, z: 0, raio: 5, fonte: 'onibus' }); }); depois(10, () => { e.faisca = null; emite('faisca', { tipo: 'onibus', fase: 'acaba' }); }); },
    'dia.mare': () => ({ n: 1, fase: 'sobe' }), 'pessoa.devolveu': () => ({ id: c1().id, item: 'cafe', vao: 'cafe' }), 'pessoa.faltou': () => ({ id: c1().id, item: 'leite' }), 'pessoa.desistiu': () => ({ id: c1().id, motivo: 'espera' }), 'pessoa.ofendida': () => ({ id: c1().id }),
    'pessoa.trocouFila': () => ({ id: c1().id, de: 'caixa1', para: 'caixa2' }), 'pessoa.sorriu': () => ({ id: c1().id }), 'pessoa.perdida': () => { const p = c1(); p.perdida = true; emite('pessoa.perdida', { id: p.id }); depois(8, () => { p.perdida = false; }); },
    'pessoa.acenou': () => ({ id: c1().id }), 'pessoa.ajudada': () => ({ id: c1().id, por: 'rachel', resposta: 'tranquila' }), 'pessoa.conversa': () => { emite('pessoa.conversa', { a: c1().id, b: 'rachel', liga: true }); depois(4, () => emite('pessoa.conversa', { a: c1().id, b: 'rachel', liga: false })); },
    'pessoa.escorregou': () => { const p = c1(); emite('barulho', { ...onde(p), raio: 4, fonte: 'escorregao' }); return { id: p.id, ...onde(p) }; }, 'pessoa.impulso': () => ({ id: c1().id }), 'pessoa.encarada': () => ({ id: c1().id }),
    'fala': () => { const ks = Object.keys(FALAS), k = ks[voltaEvento % ks.length], quem = k.split('.')[0]; return { quem: ELENCO[quem] && e.pessoas.some(p => p.id === quem) ? quem : quem === 'equipe' ? 'rachel' : c1().id, chave: k, texto: FALAS[k] }; },
    'posto.quaseAcaba': () => ({ posto: 'padaria' }), 'posto.sempreMostra': () => ({ posto: 'padaria', n: 7 }), 'pao.avulso': () => { if (pao.prontos.length < pao.lugares) pao.prontos.push(6); return { n: 6, lugar: pao.prontos.length - 1 }; }, 'pao.faltou': () => ({}), 'pao.excesso': () => ({ n: 2 }),
    'frios.engasgou': () => ({}), 'frios.canta': () => { frios.canta = true; emite('frios.canta', { liga: true }); depois(3, () => { frios.canta = false; emite('frios.canta', { liga: false }); }); }, 'frios.peca': () => ({ resta: 800 }), 'frios.fatia': () => ({ g: 20, peso: frios.peso, tam: .8, ritmo: .7 }),
    'caixa.falha': () => ({ posto: 'caixa1', item: 'lata', porque: 'rapido' }), 'caixa.moeda': () => ({ posto: 'caixa1', valor: 2, falta: 1, voltou: false }), 'estoque': () => { e.estoque.engradados = Math.max(0, e.estoque.engradados - 1); return { qual: 'engradados', n: e.estoque.engradados }; },
    'gustavo': () => { emite('gustavo', { tarefa: 'repor', ref: 'cafe', fase: 'aceita' }); depois(2, () => emite('gustavo', { tarefa: 'repor', ref: 'cafe', fase: 'comeca' })); depois(6, () => { repoe('cafe'); emite('gustavo', { tarefa: 'repor', ref: 'cafe', fase: 'acaba' }); }); },
    'freguesia.presente': () => ({ fregues: 1, fase: 'deixa' }), 'puxao': () => ({ id: c1().id, item: 'cafe', deu: 'inocente' }), 'ensino': () => { ['olha', 'convida', 'mostra'].forEach((passo, i) => depois(i * 1.5, () => emite('ensino', { gesto: 'segurar', passo, alvo: 'posto:padaria' }))); },
    'comando.recusado': () => ({ c: 'forno', porque: 'exemplo' }),
  };
  function gira() {
    const nomes = Object.keys(RODIZIO), nome = nomes[voltaEvento++ % nomes.length], dados = RODIZIO[nome]();
    if (dados) emite(nome, dados);
  }

  // ───────── equipe e modo da Lívia ─────────
  const voltaDe = {};
  function equipe() {
    for (const id in LISTA) {
      const p = e.pessoas.find(x => x.id === id), d = dentro.get(id), lista = LISTA[id];
      if (e.t < (d.ate || 0)) continue;
      const nome = lista[(voltaDe[id] = (voltaDe[id] ?? -1) + 1) % lista.length];
      d.ate = e.t + acao(p, nome) + .6;
      p.corpo.olhar = voltaDe[id] % 3 ? { tipo: 'frente' } : { tipo: 'camera' };
    }
  }
  const JOGOS = /** @type {const} */ (['pao', 'levar', 'caixa', 'cecilia']);
  function rodadaLivia(n) {
    if (n > 7) { e.livia.jogo = 'fim'; emite('livia.acabou'); depois(2, () => { e.fase = 'FIM'; }); return; }
    const jogo = JOGOS[n % 4];
    e.livia = { rodada: n, jogo, feitos: 0, parado: 0, pedido: jogo === 'pao' ? 3 : jogo === 'levar' ? 'leite' : jogo === 'caixa' ? 4 : 'freezer', opcoes: jogo === 'levar' ? ['leite', 'suco', 'chocolate'] : jogo === 'cecilia' ? ['freezer', 'pilha', 'gondolaB', 'gondolaC'] : [] };
    emite('livia.rodada', { rodada: n });
  }
  function toqueLivia(alvo) {
    const l = e.livia; if (!l || l.jogo === 'fim') return;
    const certo = l.jogo === 'levar' || l.jogo === 'cecilia' ? alvo.endsWith(String(l.pedido)) : true, alvoN = typeof l.pedido === 'number' ? l.pedido : 1;
    l.parado = 0; emite('livia.toque', { certo, alvo });
    if (!certo) return;
    l.feitos++;
    if (l.jogo === 'pao') emite('livia.conta', { n: l.feitos }); if (l.jogo === 'caixa') emite('livia.nota', { i: l.feitos - 1 });
    if (l.feitos === alvoN) depois(1.5, () => rodadaLivia(l.rodada + 1));
  }

  // ───────── comandos ─────────
  /** @param {any} c */
  function comando(c) {
    const P = e.postos.padaria, F = e.postos.frios, recusa = porque => emite('comando.recusado', { c: c.c, porque });
    const caixa = e.postos[olho.posto === 'caixa2' ? 'caixa2' : 'caixa1'], C = /** @type {any} */ (caixa.obra);
    switch (c.c) {
      case 'camera': olho = c; if (c.modo === 'POSTO' && c.posto === 'caixa2') abreCaixa2(); break;
      case 'pao.inclina': if (P.cliente && naMao(P)) pao.inclina = c.v; else recusa('sem cliente'); break;
      case 'pao.pronto': if (pao.prontos[c.lugar] == null || !P.cliente) return recusa('sem saquinho'); pao.prontos.splice(c.lugar, 1); pao.saco = pao.pedido; emite('pao.fechou', { n: pao.pedido, pedido: pao.pedido }); fecha(P, 'cravou', pao.pedido); break;
      case 'frios.passada':
        if (!F.cliente || !naMao(F) || frios.trava > 0) return recusa('agora não');
        if (c.dur < .3) { frios.trava = 1.2; emite('frios.engasgou'); break; }
        { const g = Math.round(8 + 16 * c.tam); frios.peso += g; frios.fatias++; frios.peca = Math.max(0, frios.peca - g) || 800; paradoFrios = e.t; F.progresso = limita(frios.peso / frios.pedido); emite('frios.fatia', { g, peso: frios.peso, tam: c.tam, ritmo: .8 }); }
        break;
      case 'frios.peca': frios.peca = 800; frios.penduradas = Math.max(0, frios.penduradas - 1); emite('frios.peca', { resta: 800 }); break;
      case 'caixa.passa': {
        const item = C.esteira.find(i => i.id === c.item && !i.passou);
        if (!item || !caixa.cliente || !naMao(caixa)) return recusa('sem produto');
        if (c.ms < 60 || (item.item === 'ovos' && c.ms < 140)) { C.falhas++; C.frase = 0; emite('caixa.falha', { posto: caixa.posto, item: item.item, porque: c.ms < 60 ? 'rapido' : 'ovo' }); break; }
        passa(caixa, item); caixa.progresso = C.esteira.filter(i => i.passou).length / (C.esteira.length + 1);
        if (!C.atual) {
          const dinheiro = proximoId++ % 3 === 0;
          C.pagamento = { tipo: dinheiro ? 'dinheiro' : 'cartao', falta: dinheiro ? 3 : 0 }; emite('caixa.pagamento', { posto: caixa.posto, ...C.pagamento });
          if (!dinheiro) depois(.8, () => pago(caixa, C));
        }
        break;
      }
      case 'caixa.moeda': {
        if (!C.pagamento || !C.pagamento.falta) return recusa('sem troco');
        const voltou = c.valor > C.pagamento.falta; if (voltou) C.falhas++; else C.pagamento.falta -= c.valor;
        emite('caixa.moeda', { posto: caixa.posto, valor: c.valor, falta: C.pagamento.falta, voltou }); if (!C.pagamento.falta) pago(caixa, C); break;
      }
      case 'caixa.balas': if (C.pagamento && C.pagamento.falta && C.pagamento.falta <= 1) { C.pagamento.falta = 0; pago(caixa, C); } else recusa('falta mais de 1'); break;
      case 'posto.solta': { const p = e.postos[c.posto], desde = e.t; if (c.posto === 'padaria') pao.inclina = 0; depois(1.5, () => { if (p.fase === 'NA_MAO' && p.desde <= desde && !(p.posto.startsWith('caixa') && C.pagamento)) { muda(p, 'AUTO'); emite('posto.maos', { posto: p.posto, quem: 'auto' }); } }); break; }
      case 'ajuda': emite('fala', { quem: 'rachel', chave: 'equipe.ajuda', texto: FALAS['equipe.ajuda'] }); depois(.8, () => { const p = e.pessoas.find(x => x.id === c.pessoa); if (!p) return; const perdida = p.perdida; p.perdida = false; const k = perdida ? 'cliente.outroCorredor' : 'cliente.olhando'; emite('pessoa.ajudada', { id: p.id, por: 'rachel', resposta: perdida ? 'perdida' : 'tranquila' }); emite('fala', { quem: p.id, chave: k, texto: FALAS[k] }); }); break;
      case 'puxa': { const p = e.pessoas.find(x => x.id === c.pessoa), o = p && p.presos[c.preso]; if (!o) return recusa('nada ali'); const deu = PERTENCES[o.item] ? 'inocente' : 'certo'; p.presos.splice(c.preso, 1); if (deu === 'certo') dentro.get(p.id).escondeu = null; emite('puxao', { id: p.id, item: o.item, deu }); acao(p, deu === 'certo' ? 'pego' : 'ofendida'); break; }
      case 'forno': if (pao.forno === 'VAZIO') forno(); else recusa('ainda não'); break;
      case 'corrente': abreCaixa2(); break;
      case 'latinha': if (!e.objetos.latinha) return recusa('vazia'); e.objetos.latinha = false; acao(e.pessoas.find(p => p.id === 'vitoria'), 'bebeLata'); break;
      case 'quadro': luzVolta(); break;
      case 'gustavo': emite('gustavo', { tarefa: c.tipo, ref: c.ref, fase: 'aceita' }); depois(3, () => { if (c.tipo === 'repor') repoe(c.ref); else limpa(Number(c.ref)); emite('gustavo', { tarefa: c.tipo, ref: c.ref, fase: 'acaba' }); }); break;
      case 'geladeira': geladeira(c.porta, false); emite('barulho', { x: .7, z: 5.5 + c.porta * .95, raio: 3, fonte: 'geladeira' }); break;
      case 'picole': if (!e.estoque.picoles) return recusa('acabou'); e.estoque.picoles--; emite('estoque', { qual: 'picoles', n: e.estoque.picoles }); emite('pessoa.sorriu', { id: c.pessoa }); break;
      case 'livia.abraca': emite('meninas', { quem: 'livia', fez: 'abraca', alvo: c1().id }); break;
      case 'porta': if (c.abre != null && e.fase === 'ABRIR') { e.porta.curso = Math.max(e.porta.curso, c.abre); } else if (c.fecha != null && e.fase === 'FECHAR') e.porta.curso = Math.min(e.porta.curso, 1 - c.fecha); else if (c.palmos && e.porta.alca) { e.porta.alca = false; porta(e.porta.palmos + 1); } else recusa('agora não'); break;
      case 'livia.toque': toqueLivia(c.alvo); break;
      case 'livia.segura': if (c.liga) toqueLivia(c.alvo); break;
    }
  }
  function pago(caixa, C) { emite('caixa.fechou', { posto: caixa.posto, total: C.total }); C.pagamento = null; fecha(caixa, C.falhas > 1 ? 'passou' : C.falhas ? 'bom' : 'cravou', C.total); }

  // ───────── passo ─────────
  function passo() {
    const dt = PASSO;
    e.tick++; e.t = e.tick * PASSO;
    for (const p of e.pessoas) { p.xa = p.x; p.za = p.z; p.rumoa = p.rumo; }
    while (gravada.length && gravada[0].tick <= e.tick) fila.push(gravada.shift().c);
    const agora = fila; fila = [];
    for (const c of agora) { fita.push({ tick: e.tick, c }); comando(c); }
    for (let i = 0; i < agenda.length; i++) if (agenda[i].t <= e.t) { const a = agenda.splice(i, 1)[0]; i = -1; a.fn(); }

    if (e.fase === 'ABRIR') {
      if (e.t > 6) e.porta.curso = Math.min(1, e.porta.curso + dt);         // ninguém puxou: abre sozinha
      if (e.porta.curso >= 1 || e.t >= 8) {
        e.porta.curso = 1; e.porta.aberta = true; e.fase = 'LOJA'; desdeFase = e.t; emite('dia.abriu', { dia: e.dia, ar: e.ar, estreias: [] });
        if (e.modo === 'livia') rodadaLivia(0);
      }
    } else if (e.fase === 'LOJA') {
      e.x = limita((e.t - desdeFase) / duracao); e.hora = 7 + 12 * e.x;
      if (e.modo === 'livia') { if (e.livia) { e.livia.parado += dt; if (e.livia.parado > 10) { emite('livia.ajuda', { passo: 'puxa' }); toqueLivia(String(e.livia.pedido)); } } }
      else {
        if (e.pessoas.filter(p => p.tipo === 'cliente').length < CLIENTES && e.tick % 60 === 0) novoCliente();
        if (e.tick % 60 === 30 && e.t > desdeFase + 5) gira();
        if (e.x >= 1) { e.fase = 'ULTIMOS'; desdeFase = e.t; emite('dia.ultimos'); }
      }
    } else if (e.fase === 'ULTIMOS') {
      if (e.t - desdeFase > 40 || !e.pessoas.some(p => p.tipo === 'cliente')) { e.fase = 'FECHAR'; desdeFase = e.t; emite('dia.fechar'); }
    } else if (e.fase === 'FECHAR') {
      if (e.t - desdeFase > 10) e.porta.curso = Math.max(0, e.porta.curso - dt);
      if (e.porta.curso <= .02) { e.porta.curso = 0; e.porta.aberta = false; e.fase = 'FIM'; emite('dia.acabou'); }
    }
    if (pao.fornoDur) pao.fornoP = limita(pao.fornoP + dt / pao.fornoDur);
    if (e.modo !== 'livia') trabalha(dt);
    equipe();
    for (const p of e.pessoas.slice()) {
      vive(p, dt);
      p.zona = zonaDe(p.x, p.z);
      const s = p.vel > 0 ? limita(sen(p.andou * 3) * 1.6 - .6) : 0;        // a roupa sobe a cada dois passos
      for (const o of p.presos) { o.sobe = s; o.etiqueta = !PERTENCES[o.item] && s > .5; }
    }
    if (e.tick % 3 === 0) { historico.push(JSON.stringify(e.pessoas)); if (historico.length > 80) historico.shift(); }
    const pronta = saida; saida = entrega; saida.length = 0; entrega = pronta;   // duas listas em rodízio
    return pronta;
  }

  /** @returns {{pessoas:Pessoa[], quem:string}} */
  function replay(i, t) {
    const g = guardados[i] || { quem: 'c1', quadros: historico.length ? historico : [JSON.stringify(e.pessoas)] }, n = g.quadros.length - 1;
    const f = limita(t / 6) * n, k = Math.min(n, f | 0), a = JSON.parse(g.quadros[k]), b = JSON.parse(g.quadros[Math.min(n, k + 1)]);
    for (const p of a) {
      const q = b.find(x => x.id === p.id) || p, m = f - k;
      p.x = p.xa = interpola(p.x, q.x, m); p.z = p.za = interpola(p.z, q.z, m); p.rumo = p.rumoa = interpolaRumo(p.rumo, q.rumo, m); p.andou = interpola(p.andou, q.andou, m);
    }
    return { pessoas: a, quem: g.quem };
  }

  return {
    estado: e, passo, replay,
    comando(c) { fila.push(c); },
    resultado() {
      const inteiro = e.fase !== 'FECHOU_CEDO';
      const lista = Object.values(FREGUESES).slice(0, Math.min(16, proximoCliente - 1)).slice(0, 5);
      return {
        dia: e.dia, completo: inteiro, venda: e.caixa.venda, perdido: 0, saidas: { encantado: 6, contente: 5, neutro: 1, chateado: 0, semPagar: guardados.length ? 1 : 0 },
        carimbo: inteiro ? 2 : 0, motivo: inteiro ? null : 'espera', cantou: 1, fregueses: lista.map(f => { const antes = cfg.perfil.fregueses[f.n]?.v || 0; const nivel = v => v >= 6 ? 3 : v >= 3 ? 2 : v >= 1 ? 1 : 0; return { fregues: f.n, antes, depois: Math.min(6, antes + 1), nivelAntes: nivel(antes), nivelDepois: nivel(Math.min(6, antes + 1)), lembra: [['encantou', e.dia]] }; }),
        replays: guardados.length ? [0] : [], arAmanha: 'comum', faiscas: ['onibus'], modo: e.modo, semente: cfg.semente,
      };
    },
    resumo: () => numeroDe(JSON.stringify(e)).toString(16),
    qa: {
      segredos,
      quem: () => e.pessoas.filter(p => p.tipo === 'cliente').map(p => ({ pessoa: p.id, motivo: dentro.get(p.id).escondeu ? 'distraido' : null, tentacao: 0, escondeu: dentro.get(p.id).escondeu })),
      fita: () => fita,
      toca(f) { gravada = f.slice(); },
      provoca(nome) {
        const p = c1();
        const fn = { furto: () => { acao(p, 'escondeCinturaF'); prende(p, 'escondeCinturaF', 'cafe'); }, inocente: () => { acao(p, 'guardaCinturaF'); prende(p, 'guardaCinturaF', ''); }, apagao, poca: () => suja('poca', 6.9, 3.4), pedidao: RODIZIO.faisca, onibus: RODIZIO.faisca, meninas, entregador: RODIZIO.faisca, correria, porta0: () => { porta(0, 'chateado'); e.porta.curso = 0; e.porta.aberta = false; e.fase = 'FECHOU_CEDO'; emite('dia.fechouCedo'); } }[nome];
        if (!fn) return false; depois(0, fn); return true;   // vale no próximo passo, como um comando
      },
      hora(x) { desdeFase = e.t - x * duracao; e.x = x; e.hora = 7 + 12 * x; },
      ar(nome) { e.ar = nome; },
    },
  };
}
