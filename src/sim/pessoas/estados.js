// Máquina de estados das pessoas e o que toda regra pode pedir ao corpo delas (ARQUITETURA 6.3).
/** @import {Mundo, PessoaInterna, Ponto, Posto} from '../../contratos/tipos.js' */
import { VAGAS, POSTOS_PLANTA } from '../../contratos/planta.js';
import { ACOES } from '../../contratos/nomes.js';
import { FALAS, falaPao } from '../../contratos/falas.js';

/** @typedef {{entra?:(m:Mundo,p:PessoaInterna,dados:any)=>void, passo?:(m:Mundo,p:PessoaInterna,dt:number)=>void, sai?:(m:Mundo,p:PessoaInterna,proximo:string)=>void,
 *   visivelComo?:string|((m:Mundo,p:PessoaInterna)=>string)}} Estado */
/** @type {Record<string, Estado>} */ const ESTADOS = {};

/** @param {string} nome @param {Estado} def */
export function registraEstado(nome, def) { ESTADOS[nome] = def; }
/** @param {string} nome */
export const estadoDe = nome => ESTADOS[nome];

/** Troca de estado: quem estava andando para, o gesto preso ao estado acaba. @param {Mundo} m @param {PessoaInterna} p @param {string} nome @param {any} [dados] */
export function muda(m, p, nome, dados) {
  const antes = ESTADOS[p.estado], depois = ESTADOS[nome];
  if (!depois) throw new Error('estado sem registro: ' + nome);
  if (antes && antes.sai) antes.sai(m, p, nome);
  para(m, p);
  p.estado = nome; p.desdeEstado = m.t; p.fazendo = null; p.gesto = null;
  if (depois.entra) depois.entra(m, p, dados || {});
}

/** @param {Mundo} m @param {PessoaInterna} p @param {Ponto|string} alvo ponto, ou nome de vaga
 * @param {{vel?:number, aoChegar?:(m:Mundo,p:PessoaInterna)=>void, rumo?:number, perto?:number, tolera?:number}} [o] rumo: para onde vira ao chegar */
export function vaiPara(m, p, alvo, { vel, aoChegar, rumo, perto = 0, tolera = .3 } = {}) {
  const v = typeof alvo === 'string' ? VAGAS[alvo] : alvo;
  p.destino = { x: v.x, z: v.z }; p.aoChegar = aoChegar || null; p.perto = perto; p.tolera = tolera;
  p.rumoAlvo = rumo !== undefined ? rumo : typeof alvo === 'string' ? VAGAS[alvo].rumo : null;
  p.velMax = vel || p.passo; p.parado = false; p.rota = null; p.recuo = null; p.querRota = true; p.rotaEm = 0;
}
/** @param {Mundo} m @param {PessoaInterna} p */
export function para(m, p) {
  if (p.parado) return;
  p.destino = null; p.rota = null; p.recuo = null; p.aoChegar = null; p.querRota = false; p.parado = true; p.paradoX = p.x; p.paradoZ = p.z; p.rumoAlvo = null;
}

/** Ação do estado, em ACOES: dura até trocar de ação ou de estado. dur 0 = contínua. @param {Mundo} m @param {PessoaInterna} p @param {string|null} acao @param {number} [dur] @param {string|null} [alvo] */
export function faz(m, p, acao, dur = 0, alvo = null) { p.fazendo = acao ? { acao, desde: m.t, dur, alvo } : null; }

/** Toca uma ação por cima do estado. Com trava, a pessoa fica no lugar e o estado espera.
 * @param {Mundo} m @param {PessoaInterna} p @param {string} acao @param {number} [dur]
 * @param {{alvo?:string|null, trava?:boolean, expressao?:string, contato?:(m:Mundo,p:PessoaInterna)=>void, fim?:(m:Mundo,p:PessoaInterna)=>void}} [o] */
export function gesto(m, p, acao, dur, { alvo = null, trava = true, expressao, contato, fim } = {}) {
  const a = ACOES[acao], d = dur || a.dur;
  p.gesto = { acao, desde: m.t, dur: d, alvo, trava, expressao: expressao || null, contato: contato || null, em: m.t + d * (a.contato || .5), fim: fim || null };
}
/** @param {Mundo} m @param {PessoaInterna} p @returns {boolean} true = o estado espera */
export function passoGesto(m, p) {
  const g = p.gesto; if (!g) return false;
  if (g.contato && m.t >= g.em) { const f = g.contato; g.contato = null; f(m, p); }
  if (p.gesto !== g) return !!p.gesto && p.gesto.trava;
  if (m.t >= g.desde + g.dur - 1e-6) { p.gesto = null; if (g.fim) g.fim(m, p); return !!p.gesto && p.gesto.trava; }
  return g.trava;
}

/** A pessoa ouviu um barulho há pouco e está de cabeça virada? @param {any} m @param {{x:number,z:number}} p */
export function distraida(m, p) {
  const l = m.barulhos;
  for (let k = 0; k < l.length; k++) { const b = l[k], dx = b.x - p.x, dz = b.z - p.z; if (m.t - b.t < 2 && dx * dx + dz * dz < b.raio * b.raio) return true; }
  return false;
}
const ALCANCE = 3;
/** Há presença aqui (GDD 5.1)? A câmera num posto ou de perto, ou alguém da equipe, a até 3 m e sem móvel alto no meio.
 * Mede do posto ou da pessoa acompanhada, nunca da lente. @param {Mundo} m @param {number} x @param {number} z @returns {boolean} */
export function presenca(m, x, z) {
  const aqui = { x, z }, o = m.olho;
  const alcanca = (a, b) => { const dx = a - x, dz = b - z; return dx * dx + dz * dz <= ALCANCE * ALCANCE && m.nav.ve({ x: a, z: b }, aqui); };
  if (!o.emViagem) {
    if (o.modo === 'POSTO' && o.posto) { const l = POSTOS_PLANTA[o.posto].lugar; if (alcanca(l[0], l[1])) return true; }
    if (o.modo === 'PERTO' && o.pessoa) { const p = m.pessoa(o.pessoa); if (p && alcanca(p.x, p.z)) return true; }
  }
  for (const p of m.gente) if (p.tipo === 'equipe' && alcanca(p.x, p.z) && !distraida(m, p)) return true;
  return false;
}

/** Único jeito de mexer no humor. @param {Mundo} m @param {PessoaInterna} p @param {number} delta @param {string} [causa] */
export function humor(m, p, delta, causa) {
  if (p.tipo !== 'cliente' || p.humorPreso) return;
  p.humor = Math.max(0, Math.min(100, p.humor + delta));
  if (delta >= 5) p.alegreAte = m.t + 2.5; else if (delta <= -5) p.tristeAte = m.t + 2;
  if (causa) p.causaHumor = causa;
}

const MUDEZ = 8, NA_TELA = 2.4;
/** Uma fala por pessoa a cada 8 s, duas na tela. @param {any} m @param {PessoaInterna|string} quem @param {string} chave @param {{n?:number}} [o] @returns {boolean} falou */
export function fala(m, quem, chave, o = {}) {
  const p = typeof quem === 'string' ? m.pessoa(quem) : quem;
  if (!p || m.t - p.falou < MUDEZ && p.falou >= 0) return false;
  while (m.falas.length && m.t - m.falas[0] > NA_TELA) m.falas.shift();
  if (m.falas.length >= 2) return false;
  const texto = chave === 'cliente.pao' ? falaPao(o.n || (p.pedido && p.pedido.n) || 1) : FALAS[chave];
  if (!texto) return false;
  p.falou = m.t; m.falas.push(m.t);
  m.emite('fala', { quem: p.id, chave, texto, x: p.x, z: p.z });
  return true;
}

/** Vagas, cantos e apoios: um por pessoa, tomado antes de andar. @param {any} m @param {string} nome @param {PessoaInterna} p */
export function reserva(m, nome, p) {
  const dono = m.reservas[nome];
  if (dono && dono !== p.id && m.pessoa(dono)) return false;
  solta(m, p); m.reservas[nome] = p.id; p.vaga = nome;
  return true;
}
/** @param {any} m @param {string} nome @param {PessoaInterna} p */
export const livre = (m, nome, p) => { const d = m.reservas[nome]; return !d || d === p.id || !m.pessoa(d); };
/** @param {any} m @param {PessoaInterna} p */
export function solta(m, p) { if (p.vaga && m.reservas[p.vaga] === p.id) delete m.reservas[p.vaga]; p.vaga = null; }

/** Não faz nada sozinha: quem manda é a regra, com vaiPara e gesto. */
registraEstado('ROTEIRO', { visivelComo: (m, p) => p.comoAparece || 'ANDA' });
/** @param {Mundo} m @param {Posto} posto */
export const olhandoPosto = (m, posto) => m.olho.modo === 'POSTO' && m.olho.posto === posto && !m.olho.emViagem;
