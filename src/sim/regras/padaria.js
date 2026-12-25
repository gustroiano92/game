// Padaria, com a Rachel (GDD 6.1): soltar na hora.
/** @import {M} from './ponte.js' */
/** @import {PessoaInterna, Padaria} from '../../contratos/tipos.js' */
/** @import {Comando} from '../../contratos/comandos.js' */
import { PRODUTOS } from '../../contratos/produtos.js';
import { muda, humor, fala } from './ponte.js';
import { velocidade, olhando } from './embalo.js';
import * as posto from './postos.js';
import { faltaDoForno } from './forno.js';
import { mostrou } from './freguesia.js';
import { perde } from './economia.js';

const RACHEL = 'rachel';
/** @param {M} m */ const E = m => m.e.postos.padaria;
/** @param {M} m @returns {Padaria} */ const O = m => /** @type {Padaria} */ (m.e.postos.padaria.obra);

/** Pães que ainda há, do balcão ao carrinho. @param {M} m */
export const paes = m => { const o = O(m); return o.assadeira + o.embaixo * m.P.pao.assadeira + o.carrinho; };

/** @param {M} m @param {PessoaInterna} p */
export function atende(m, p) {
  const e = E(m), o = O(m), r = m.r.padaria, item = p.lista.find(i => i.item === 'pao' && !i.feito), n = item ? item.n : 1;
  if (posto.ocupado(m, e, p)) return;
  posto.chega(m, e, p, p.sempre ? { tipo: 'sempre' } : { tipo: 'pao', n });
  if (!p.sempre) fala(m, p, 'cliente.pao'); else fala(m, p, 'cliente.sempre');
  if (r.avulso && o.saco + o.noAr >= n) guardaAvulso(m);          // o saquinho avulso já passou do pedido: vai para o apoio
  r.avulso = false; o.pedido = n; r.conversou = false; r.pronto = -1; r.olha = 0;
}

/** O saquinho sem dono vai para o apoio, com o número à caneta. @param {M} m */
function guardaAvulso(m) {
  const o = O(m), n = o.saco;
  if (n > 0 && o.prontos.length < o.lugares) {
    o.prontos.push(n); o.escrevendo = n; m.r.padaria.escreveAte = m.t + m.P.pao.escreve;
    posto.ordena(m, RACHEL, 'escreve', m.P.pao.escreve);
    m.emite('pao.avulso', { n, lugar: o.prontos.length - 1 });
  } else devolve(m, n);
  o.saco = 0; m.r.padaria.avulso = false;
}
/** Pão que volta do saquinho para a assadeira. @param {M} m @param {number} n */
function devolve(m, n) {
  const o = O(m), cabe = Math.min(n, m.P.pao.assadeira - o.assadeira);
  o.assadeira += cabe; o.carrinho += n - cabe;
}
/** Assadeira vazia: reserva em 0,7 s ou viagem ao carrinho em 4,5 s. Devolve false se não há mais pão. @param {M} m */
function repoeAssadeira(m) {
  const o = O(m), r = m.r.padaria;
  if (o.assadeira > 0 || r.ate > m.t) return true;
  if (o.embaixo > 0) { r.ate = m.t + m.P.pao.troca; r.faz = 'troca'; posto.ordena(m, RACHEL, 'trocaAssadeira', m.P.pao.troca, 'TROCA_ASSADEIRA'); return true; }
  if (o.carrinho > 0) { busca(m); return true; }
  return false;
}
/** @param {M} m */
function busca(m) {
  const r = m.r.padaria;
  r.ate = m.t + m.P.pao.busca; r.faz = 'busca';
  posto.ordena(m, RACHEL, 'buscaAssadeira', m.P.pao.busca, 'BUSCA_ASSADEIRA', 'carrinhoRachel');
}
/** @param {M} m */
function acabouViagem(m) {
  const o = O(m), r = m.r.padaria, A = m.P.pao.assadeira;
  if (r.faz === 'troca') { o.embaixo--; o.assadeira = A; m.emite('pao.assadeira', { resta: o.embaixo }); }
  else if (r.faz === 'busca') {
    while (o.embaixo < m.P.pao.reserva && o.carrinho >= A) { o.carrinho -= A; o.embaixo++; }
    if (!o.embaixo && !o.assadeira && o.carrinho) { o.assadeira = o.carrinho; o.carrinho = 0; }   // resto de uma assadeira aberta
    m.emite('pao.assadeira', { resta: o.embaixo });
  }
  r.faz = null; r.ate = 0; o.fresco = m.t < r.frescoAte;
}
/** Um pão passa da borda. @param {M} m */
function rola(m) {
  const o = O(m);
  o.assadeira--; o.noAr++; m.r.padaria.quedas.push(m.t + m.P.pao.queda);
  m.emite('pao.rolou', { n: o.saco + o.noAr });
}
/** @param {M} m */
function cai(m) {
  const o = O(m), r = m.r.padaria;
  while (r.quedas.length && r.quedas[0] <= m.t + 1e-9) { r.quedas.shift(); o.noAr--; o.saco++; r.caiu = m.t; m.emite('pao.caiu', { n: o.saco, pedido: r.avulso ? 0 : o.pedido }); }
}

/** Assadeira inclinada pelo dedo. @param {M} m @param {number} dt */
function despeja(m, dt) {
  const o = O(m), r = m.r.padaria, P = m.P.pao;
  if (o.inclina <= 0 || r.ate > m.t) return;
  if (!o.assadeira) { if (!repoeAssadeira(m)) o.inclina = 0; return; }
  if (r.avulso && o.saco + o.noAr >= P.avulsoMax) return;
  const k = Math.max(0, (o.inclina - P.segura) / (1 - P.segura));
  r.solto += dt * (P.devagar + (P.depressa - P.devagar) * k) * (o.fresco ? P.fresco : 1) / posto.janela(m);
  for (;;) {
    const custa = o.assadeira <= P.soquinho ? (o.assadeira % 2 ? 1.6 : .4) : 1;      // os 4 últimos vêm aos soquinhos
    if (r.solto < custa || !o.assadeira || r.avulso && o.saco + o.noAr >= P.avulsoMax) break;
    r.solto -= custa; rola(m);
  }
}

/** @param {M} m @param {PessoaInterna} p @param {'cravou'|'bom'|'passou'|null} resultado @param {number} dur */
function entrega(m, p, resultado, dur) {
  const e = E(m), o = O(m), r = m.r.padaria, P = m.P.pao, item = /** @type {any} */ (p.lista.find(i => i.item === 'pao' && !i.feito));
  if (item) { item.feito = true; item.preco = o.pedido * PRODUTOS.pao.preco; }
  p.cesta.push('pao');
  m.emite('pao.fechou', { n: o.saco, pedido: o.pedido });
  posto.ordena(m, RACHEL, e.nivel === 3 ? 'giraCostas' : 'giraSaquinho', dur + .25, resultado ? 'NA_MAO' : 'AUTO', p.id);
  const conversa = r.conversou ? P.conversa : 0;
  posto.fecha(m, e, p, resultado ? posto.teto(m, e, resultado) : null, { valor: o.pedido, dur, humor: resultado ? 0 : P.autoHumor + conversa, enche: p.pedidao });
  o.saco = 0; o.noAr = 0; r.quedas.length = 0; o.inclina = 0;
}
/** Não há pão nem fornada perto. @param {M} m @param {PessoaInterna} p */
function semPao(m, p) {
  const e = E(m), o = O(m), r = m.r.padaria, item = p.lista.find(i => i.item === 'pao' && !i.feito);
  if (faltaDoForno(m) < m.P.pao.esperaForno) { posto.ordena(m, RACHEL, 'arrumaPao', .5); return; }
  devolve(m, o.saco); o.saco = 0;
  if (item) item.feito = true;
  m.r.conta.faltou++;
  posto.ordena(m, RACHEL, 'abreBracos', m.P.pao.abreBracos); posto.diz(m, RACHEL, 'rachel.acabou');
  m.emite('pao.faltou', {}); m.emite('pessoa.faltou', { id: p.id, item: 'pao' });
  humor(m, p, m.P.humor.faltou, 'faltou');
  r.semAte = 0; posto.abandona(m, e); muda(m, p, 'DECIDE');
}

/** @param {M} m @param {PessoaInterna} p @param {number} dt */
function sozinha(m, p, dt) {
  const e = E(m), o = O(m), r = m.r.padaria, P = m.P.pao, T = m.r.trabalho.padaria;
  o.inclina = 0;
  if (r.pronto < 0 && !o.saco && !p.pedidao) { const i = o.prontos.indexOf(o.pedido); if (i >= 0) { o.prontos.splice(i, 1); r.pronto = m.t; posto.ordena(m, RACHEL, 'giraSaquinho', P.autoPronto, 'AUTO', p.id); } }
  if (r.pronto >= 0) {
    e.progresso = Math.min(1, e.progresso + dt * velocidade(m, 'padaria') / P.autoPronto);
    if (e.progresso >= 1) { o.saco = o.pedido; r.pronto = -1; entrega(m, p, null, m.P.posto.fecho); }
    return;
  }
  if (r.ate > m.t) return;
  // 0..0,3 pega o saquinho; 0,3..0,85 despeja; o resto fecha e entrega
  const dur = P.auto + Math.max(0, o.pedido - P.assadeira) * P.porPao, antes = e.progresso, tem = o.saco + o.noAr;
  let vai = antes + dt * velocidade(m, 'padaria') / dur;
  const devia = Math.ceil(Math.min(1, Math.max(0, (vai - .3) / .55)) * o.pedido - 1e-9);
  if (tem < devia) {
    if (!o.assadeira) { if (!repoeAssadeira(m)) semPao(m, p); return; }
    posto.ordena(m, RACHEL, 'despeja', 0, 'AUTO');
    rola(m);
    if (tem + 1 < devia) vai = antes;                    // um pão por passo: espera o resto alcançar
  } else if (vai > .86) posto.ordena(m, RACHEL, null);
  T.auto += vai - antes; e.progresso = Math.min(1, vai);
  if (e.progresso < 1 || o.noAr) return;
  if (!r.conversou && p.humor >= P.conversaHumor && ++r.contentes % P.conversaCada === 0) {
    r.conversou = true; r.conversaAte = m.t + P.conversaDura; posto.ordena(m, RACHEL, 'conversa1', P.conversaDura, 'CONVERSA', p.id); posto.diz(m, RACHEL, 'rachel.quentinho');
  }
  if (r.conversaAte > m.t) return;
  entrega(m, p, null, m.P.posto.fecho);
}
/** @param {M} m @param {PessoaInterna} p @param {number} dt */
function naMao(m, p, dt) {
  const e = E(m), o = O(m), r = m.r.padaria, P = m.P.pao, T = m.r.trabalho.padaria;
  if (r.excessoAte) {
    if (m.t < r.excessoAte) return;
    r.excessoAte = 0; devolve(m, o.saco - o.pedido); o.saco = o.pedido;
    entrega(m, p, 'passou', m.P.posto.fecho); return;
  }
  despeja(m, dt);
  if (o.inclina > 0) { T.tocou = m.t; posto.ordena(m, RACHEL, 'despeja', 0, 'NA_MAO'); }
  e.progresso = Math.min(1, o.saco / o.pedido);
  if (!o.assadeira && r.ate <= m.t && !repoeAssadeira(m) && o.saco + o.noAr < o.pedido) { semPao(m, p); return; }
  if (o.inclina > 0 || o.noAr || r.ate > m.t) return;
  posto.ordena(m, RACHEL, null);
  if (o.saco >= o.pedido && m.t - r.caiu >= P.fecho) {
    const a = o.saco - o.pedido;
    if (a === 0) entrega(m, p, 'cravou', m.P.posto.fecho);
    else if (a <= P.brinde) { posto.diz(m, RACHEL, 'rachel.brinde'); perde(m, a); entrega(m, p, 'bom', m.P.posto.fecho); }
    else { r.excessoAte = m.t + P.excesso; m.emite('pao.excesso', { n: a }); posto.ordena(m, RACHEL, 'arrumaPao', P.excesso, 'NA_MAO'); }
    return;
  }
  if (posto.talvezSolte(m, e)) e.progresso = o.saco / o.pedido * .55 + (o.saco ? .3 : 0);
}

export const padaria = {
  nome: 'padaria', atende,
  /** @param {M} m */
  inicia(m) {
    const P = m.P.pao;
    m.r.padaria = { quedas: [], caiu: -9, solto: 0, ate: 0, faz: null, avulso: false, escreveAte: 0, pronto: -1, conversou: false, conversaAte: 0, contentes: 0, excessoAte: 0, frescoAte: 0, olha: 0 };
    m.e.postos.padaria = posto.novoPosto('padaria', true, /** @type {Padaria} */ ({
      pedido: 0, saco: 0, noAr: 0, inclina: 0, assadeira: P.assadeira, carrinho: P.carrinho, fresco: false, prontos: [], embaixo: P.reserva,
      lugares: m.e.presentes.includes(1) ? P.lugaresApoio : P.lugares, forno: 'VAZIO', fornoP: 0, escrevendo: null }));
  },
  /** @param {M} m @param {number} dt */
  passo(m, dt) {
    const e = E(m), o = O(m), r = m.r.padaria, P = m.P.pao;
    if (o.escrevendo !== null && m.t >= r.escreveAte) o.escrevendo = null;
    if (r.ate && m.t >= r.ate) acabouViagem(m);
    cai(m);
    if (posto.conclui(m, e)) { o.pedido = 0; return; }
    if (e.fase === 'FECHO') return;
    const p = posto.cliente(m, e);
    if (e.cliente && !p) { devolve(m, o.saco + o.noAr); o.saco = o.noAr = 0; r.quedas.length = 0; o.pedido = 0; o.inclina = 0; r.excessoAte = 0; posto.ordena(m, RACHEL, null); posto.abandona(m, e); return; }
    if (!p) {
      const novo = posto.esperando(m, e);
      if (novo) { atende(m, novo); return; }
      if (olhando(m, 'padaria') && o.inclina > 0) { if (!r.avulso && o.prontos.length < o.lugares) r.avulso = true; if (r.avulso) { despeja(m, dt); posto.ordena(m, RACHEL, 'despeja', 0, 'NA_MAO'); } }
      else {
        o.inclina = 0;
        if (r.avulso && !o.noAr && m.t - r.caiu >= P.fecho) guardaAvulso(m);
        else if (!r.avulso && !e.fila.length && !r.ate && m.t - m.r.trabalho.padaria.livreDesde > P.buscaApos) {
          if (!o.assadeira) repoeAssadeira(m); else if (o.embaixo < P.reserva && o.carrinho >= P.assadeira) busca(m);
        }
      }
      return;
    }
    posto.comeca(m, e);
    if (p.sempre && olhando(m, 'padaria') && !p.mostrou) { r.olha += dt; if (r.olha >= P.sempreMostra) { p.mostrou = true; mostrou(m, p, 'pao'); posto.ordena(m, RACHEL, 'contaDedos', 1.6); m.emite('posto.sempreMostra', { posto: 'padaria', n: o.pedido }); } }
    if (e.fase === 'AUTO') sozinha(m, p, dt); else if (e.fase === 'NA_MAO') naMao(m, p, dt);
  },
  /** @param {M} m @param {any} c */
  comando(m, c) {
    const e = E(m), o = O(m), r = m.r.padaria;
    if (c.c === 'pao.inclina') {
      if (!olhando(m, 'padaria')) return c.v > 0 ? posto.recusa(m, c.c, 'longe') : ((o.inclina = 0), true);
      const p = posto.cliente(m, e);
      if (p) {
        if (e.fase === 'FECHO' || r.excessoAte || r.conversaAte > m.t) return c.v > 0 ? posto.recusa(m, c.c, 'agora não') : true;
        if (c.v > 0) { if (e.fase !== 'NA_MAO') r.solto = 0; posto.pegaNaMao(m, e); }
        if (e.fase === 'NA_MAO') { if (!o.inclina) r.solto = 0; o.inclina = c.v; }
        return true;
      }
      if (c.v > 0 && !r.avulso && o.prontos.length >= o.lugares) return posto.recusa(m, c.c, 'apoio cheio');
      if (!o.inclina) r.solto = 0;
      o.inclina = c.v; return true;
    }
    if (c.c === 'pao.pronto') {
      const p = posto.cliente(m, e), n = o.prontos[c.lugar];
      if (!olhando(m, 'padaria') || n === undefined || !p || e.fase === 'FECHO' || r.excessoAte) return posto.recusa(m, c.c, 'agora não');
      if (n !== o.pedido) return posto.recusa(m, c.c, 'outro número');
      o.prontos.splice(c.lugar, 1);
      devolve(m, o.saco + o.noAr); r.quedas.length = 0; o.noAr = 0; o.saco = n; m.r.trabalho.padaria.auto = 0;
      posto.pegaNaMao(m, e); entrega(m, p, 'cravou', m.P.pao.entregaPronto);
      return true;
    }
    return false;
  },
};
