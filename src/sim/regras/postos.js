// O que os três postos têm em comum (GDD 6): fases, mãos, ordens para o corpo e o fecho.
/** @import {M} from './ponte.js' */
/** @import {Posto, Resultado, PessoaInterna, EstadoPosto} from '../../contratos/tipos.js' */
import { POSTOS_PLANTA } from '../../contratos/planta.js';
import { FALAS } from '../../contratos/falas.js';
import { muda, humor, fala } from './ponte.js';
import { ponto, olhando } from './embalo.js';
import { cravou } from './freguesia.js';

/** Folga dos pontos: "Mais tempo" e a ajuda silenciosa alargam as janelas. @param {M} m */
export function janela(m) {
  return (m.cfg.opcoes && m.cfg.opcoes.maisTempo ? m.P.maisTempo.janela : 1) * (m.cfg.perfil.fechouCedoSeguidos >= m.P.ajudaCalada.apos ? m.P.ajudaCalada.janela : 1);
}
/** Quanto o humor cai por segundo na fila, antes do `k` da pessoa. @param {M} m */
export function esperaDoDia(m) {
  return m.P.espera(m.e.dia) * (m.cfg.opcoes && m.cfg.opcoes.maisTempo ? m.P.maisTempo.espera : 1) * (m.cfg.perfil.fechouCedoSeguidos >= m.P.ajudaCalada.apos ? m.P.ajudaCalada.espera : 1);
}

/** Ordem para o corpo de alguém (ver ponte.js). @param {M} m @param {string} quem @param {string|null} acao @param {number} [dur] @param {string} [estado] @param {string|null} [alvo] */
export function ordena(m, quem, acao, dur = 0, estado = '', alvo = null) {
  if (!acao) { delete m.ordens[quem]; return; }
  const o = m.ordens[quem];
  if (o && o.acao === acao && !o.dur && !dur) return;             // contínua: não recomeça
  m.ordens[quem] = { acao, estado, desde: m.t, dur, alvo };
}
/** Tira as ordens que já terminaram. @param {M} m */
export function venceOrdens(m) {
  for (const id in m.ordens) { const o = m.ordens[id]; if (o.dur && m.t >= o.desde + o.dur) delete m.ordens[id]; }
}
/** @param {M} m @param {string} quem @param {string} chave */
export function diz(m, quem, chave) { const p = m.pessoa(quem); if (p && FALAS[chave] !== undefined) fala(m, p, chave); }

/** @param {Posto} posto @param {boolean} liberado @param {any} obra @returns {EstadoPosto} */
export const novoPosto = (posto, liberado, obra) => ({ posto, liberado, fase: 'LIVRE', desde: 0, embalo: 0, nivel: 0, cliente: null, fila: [], progresso: 0, obra });
/** @param {M} m @param {EstadoPosto} e @param {EstadoPosto['fase']} fase */
export function fase(m, e, fase) { e.fase = fase; e.desde = m.t; }

/** Quem está sendo atendido, ou null se a pessoa foi embora no meio. @param {M} m @param {EstadoPosto} e */
export function cliente(m, e) {
  if (!e.cliente) return null;
  const p = m.pessoa(e.cliente);
  return p && p.estado === 'ATENDIDO' ? p : null;
}
/** Quem chegou ao lugar 0 com o posto ainda ocupado (caixa 2 abrindo, fecho do anterior). @param {M} m @param {EstadoPosto} e @returns {PessoaInterna|null} */
export function esperando(m, e) {
  const T = m.r.trabalho[e.posto], p = T.espera && m.pessoa(T.espera);
  if (!T.espera || e.fase !== 'LIVRE') return null;
  T.espera = null;
  return p && p.estado === 'ATENDIDO' ? p : null;
}
/** @param {M} m @param {EstadoPosto} e @param {PessoaInterna} p @returns {boolean} true = ficou para já já */
export function ocupado(m, e, p) { if (e.fase === 'LIVRE') return false; m.r.trabalho[e.posto].espera = p.id; return true; }
/** Alguém chegou ao lugar 0. @param {M} m @param {EstadoPosto} e @param {PessoaInterna} p @param {any} pedido */
export function chega(m, e, p, pedido) {
  const T = m.r.trabalho[e.posto];
  e.cliente = p.id; e.progresso = 0; fase(m, e, 'CHEGOU');
  T.auto = 0; T.tocou = m.t; T.solta = 0; T.fimEm = 0; T.serve = null; T.olhado = 0;
  p.pedido = pedido;
  ordena(m, p.id, pedido.tipo === 'sempre' ? 'acena' : pedido.tipo === 'caixa' ? null : pedido.n && pedido.n <= 12 ? 'mostraDedos' : 'pedeCom', 1.4, 'ATENDIDO', POSTOS_PLANTA[e.posto].quem);
  m.emite('posto.chegou', { posto: e.posto, id: p.id, pedido, sempre: pedido.tipo === 'sempre', x: p.x, z: p.z });
}
/** O dedo tocou no trabalho: AUTO vira NA_MAO. @param {M} m @param {EstadoPosto} e @returns {boolean} está na mão */
export function pegaNaMao(m, e) {
  const T = m.r.trabalho[e.posto];
  T.tocou = m.t; T.solta = 0;
  if (e.fase === 'NA_MAO') return true;
  if (e.fase !== 'AUTO' && e.fase !== 'CHEGOU') return false;
  fase(m, e, 'NA_MAO'); m.emite('posto.maos', { posto: e.posto, quem: 'mao' });
  return true;
}
/** Volta ao automático se a câmera saiu ou se ficou 1,5 s sem toque. @param {M} m @param {EstadoPosto} e @param {boolean} [ocupada] o serviço está andando sozinho */
export function talvezSolte(m, e, ocupada = false) {
  const T = m.r.trabalho[e.posto];
  if (e.fase !== 'NA_MAO' || ocupada && olhando(m, e.posto)) return false;
  if (olhando(m, e.posto) && m.t - T.tocou < m.P.posto.larga) return false;
  fase(m, e, 'AUTO'); m.emite('posto.maos', { posto: e.posto, quem: 'auto' });
  return true;
}
/** CHEGOU vira AUTO depois de mostrar o pedido. @param {M} m @param {EstadoPosto} e */
export function comeca(m, e) {
  if (e.fase !== 'CHEGOU' || m.t - e.desde < m.P.posto.chegou) return;
  fase(m, e, 'AUTO'); m.emite('posto.maos', { posto: e.posto, quem: 'auto' });
}
/** Com mais da metade feita sem você, o melhor é Bom. @param {M} m @param {EstadoPosto} e @param {Resultado} r @returns {Resultado} */
export const teto = (m, e, r) => r === 'cravou' && m.r.trabalho[e.posto].auto > m.P.posto.meio ? 'bom' : r;

/** Serviço pronto: FECHO de 0,35 s e a pessoa segue. resultado null = automático.
 * @param {M} m @param {EstadoPosto} e @param {PessoaInterna} p @param {Resultado|null} resultado
 * @param {{valor?:number, humor?:number, causa?:string, dur?:number, para?:string, enche?:boolean}} o */
export function fecha(m, e, p, resultado, o) {
  const T = m.r.trabalho[e.posto];
  e.progresso = 1; fase(m, e, 'FECHO');
  T.fimEm = m.t + (o.dur || m.P.posto.fecho); T.serve = { id: p.id, para: o.para || 'DECIDE' };
  if (resultado) {
    ponto(m, e.posto, resultado, p, o);
    if (resultado === 'cravou') cravou(m, p, e.posto);
  } else m.r.conta.auto++;
  if (o.humor) humor(m, p, o.humor, o.causa || 'auto');
  m.r.conta.atendidos[e.posto]++;
}
/** Fim do FECHO: solta a pessoa e o posto. @returns {boolean} soltou agora @param {M} m @param {EstadoPosto} e */
export function conclui(m, e) {
  const T = m.r.trabalho[e.posto];
  if (e.fase !== 'FECHO' || m.t < T.fimEm) return false;
  const p = m.pessoa(T.serve.id);
  if (p) { p.pedido = null; if (p.estado === 'ATENDIDO') muda(m, p, T.serve.para); }
  e.cliente = null; e.progresso = 0; T.serve = null; T.livreDesde = m.t; fase(m, e, 'LIVRE');
  return true;
}
/** A pessoa foi embora no meio. @param {M} m @param {EstadoPosto} e */
export function abandona(m, e) {
  const p = m.pessoa(e.cliente);
  if (p) p.pedido = null;
  e.cliente = null; e.progresso = 0; m.r.trabalho[e.posto].serve = null; m.r.trabalho[e.posto].livreDesde = m.t; fase(m, e, 'LIVRE');
}
/** @param {M} m @param {string} c @param {string} porque */
export function recusa(m, c, porque) { m.emite('comando.recusado', { c, porque }); return true; }
