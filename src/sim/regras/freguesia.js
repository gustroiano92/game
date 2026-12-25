// Os 16 fregueses: quem vem, o de sempre, a memória e o vínculo (GDD 14).
/** @import {M} from './ponte.js' */
/** @import {PessoaInterna, Perfil, Rng, Saida} from '../../contratos/tipos.js' */
import { FREGUESES } from '../../contratos/fregueses.js';
import { ENTRADA, CALCADA } from '../../contratos/planta.js';
import { nivelDoVinculo } from './parametros.js';
import { novaPessoa, some, vaiPara, gesto, humor } from './ponte.js';

const VAZIO = { v: 0, visitas: 0, seguidos: 0, volta: 0, lembra: [], presente: false };
/** @param {Perfil} perfil @param {number} n */
export const salvoDe = (perfil, n) => perfil.fregueses[n] || VAZIO;

/** Sorteia quem vem hoje. @param {Rng} rng @param {number} dia @param {any} P @param {Perfil} perfil @returns {number[]} */
export function quemVem(rng, dia, P, perfil) {
  const F = P.freguesia, total = P.fregueses(dia), vem = [];
  const pode = n => { const s = salvoDe(perfil, n); return s.volta <= dia && (s.seguidos < F.seguidos || n === 1 && dia <= F.antenorAte); };
  if (dia <= F.antenorAte) vem.push(1);
  if (dia === P.porta.festa) for (let n = 1; n <= 16; n++) if (salvoDe(perfil, n).v >= F.festa && !vem.includes(n)) vem.push(n);
  while (vem.length < total) {
    const resta = Object.keys(FREGUESES).map(Number).filter(n => !vem.includes(n) && pode(n));
    if (!resta.length) break;
    vem.push(rng.peso(resta, n => 1 + F.pesoVinculo * salvoDe(perfil, n).v));
  }
  return vem;
}
/** Diz só "O de sempre!"? No dia 2, o Seu Antenor já diz. @param {Rng} rng @param {number} n @param {number} dia @param {any} P @param {Perfil} perfil */
export function dizSempre(rng, n, dia, P, perfil) {
  const s = salvoDe(perfil, n), costume = FREGUESES[n].costume;
  if (!costume.pao && !costume.frios) return false;
  if (n === 1 && dia === 2) return true;
  return s.visitas + 1 >= P.freguesia.sempreVisita && s.v >= 1 && rng.chance(P.freguesia.sempre);
}
/** Humor e hábitos que a última visita deixou. @param {any} ficha @param {number} n @param {any} P @param {Perfil} perfil */
export function lembrancas(ficha, n, P, perfil) {
  const s = salvoDe(perfil, n), L = P.humor.lembra;
  ficha.memoria = s.lembra.map(l => l[0]);
  ficha.humor += P.humorPorNivel * nivelDoVinculo(s.v);
  for (const [qual] of s.lembra) {
    if (qual === 'encantou') ficha.humor += L.encantou;
    else if (qual === 'esperou') ficha.humor += L.esperou;
    else if (qual === 'acusado') { ficha.humor += L.acusado; ficha.magoa = true; }
    else if (qual.startsWith('faltou:')) ficha.confere = qual.slice(7);
  }
}
/** @param {M} m @param {PessoaInterna} p */
const anota = (m, p) => p.fregues ? m.r.freguesia.hoje[p.fregues] || (m.r.freguesia.hoje[p.fregues] = { extra: 0, sabe: [], lembra: [], como: null, dobra: false }) : null;

/** Um Cravou apaga a mágoa; acertar "o de sempre" vale mais um. @param {M} m @param {PessoaInterna} p @param {string} posto */
export function cravou(m, p, posto) {
  const f = anota(m, p);
  if (!f) return;
  repara(m, p);
  if (p.sempre && (posto === 'padaria' || posto === 'frios') && !f.sempre) { f.sempre = true; f.extra++; }
}
/** Mágoa de quem foi acusado some e devolve 1 de vínculo. O A1 chama no "Posso ajudar?". @param {M} m @param {PessoaInterna} p @returns {boolean} */
export function repara(m, p) {
  const f = anota(m, p);
  if (!f || !p.magoa) return false;
  p.magoa = false; f.extra++;
  return true;
}
/** Gentileza com quem hesitou. @param {M} m @param {PessoaInterna} p */
export function gentil(m, p) { const f = anota(m, p); if (f) f.extra++; }
/** O jogador viu ou soube o número. @param {M} m @param {PessoaInterna} p @param {'pao'|'frios'} qual */
export function mostrou(m, p, qual) { const f = anota(m, p); if (f && !f.sabe.includes(qual)) f.sabe.push(qual); }
/** Achou o que faltou da outra vez: "Chegou!". O A1 chama ao pegar o item. @param {M} m @param {PessoaInterna} p @param {string} item @returns {boolean} */
export function conferiu(m, p, item) {
  if (p.confere !== item) return false;
  p.confere = null; humor(m, p, m.P.humor.lembra.chegou, 'chegou');
  return true;
}
/** @param {M} m @param {PessoaInterna} p @param {Saida} como */
export function saiuDaLoja(m, p, como) {
  const f = anota(m, p);
  if (!f) return;
  f.como = como; f.dobra = m.e.porta.palmos >= m.P.porta.escancarada && m.e.dia !== m.P.porta.festa; f.acusado = p.desistiu === 'acusado';
  for (const i of /** @type {any[]} */ (p.lista)) if (i.feito && (i.item === 'pao' || i.item === 'frios') && i.preco !== undefined && !f.sabe.includes(i.item)) f.sabe.push(i.item);
  if (como === 'encantado') f.lembra.push('encantou');
  if (como === 'chateado') f.lembra.push(p.desistiu === 'acusado' ? 'acusado' : p.desistiu === 'espera' ? 'esperou' : 'faltou:' + ((p.lista.find(i => !i.feito) || p.lista[0] || {}).item || 'pao'));
  if (como === 'contente') { const falta = p.faltou && p.faltou[0]; if (falta) f.lembra.push('faltou:' + falta); }
  if (p.lembra && p.lembra.ajudadoPor) f.lembra.push('ajudado');
}
/** Vínculo antes e depois. @param {M} m */
export function balanco(m) {
  const T = m.P.freguesia, saida = [];
  if (m.e.modo !== 'normal') return saida;
  for (const chave in m.r.freguesia.hoje) {
    const n = Number(chave), f = m.r.freguesia.hoje[chave], antes = salvoDe(m.cfg.perfil, n).v;
    if (!m.r.freguesia.vieram.includes(n)) continue;
    const muda = f.extra + (f.como === 'encantado' ? f.dobra ? 2 : 1 : f.como === 'chateado' ? f.acusado ? -2 : -1 : 0);
    const depois = Math.max(0, Math.min(T.teto, antes + muda)), velhas = salvoDe(m.cfg.perfil, n).lembra.filter(l => l[0] !== 'acusado' && !f.lembra.includes(l[0]));
    saida.push({ fregues: n, antes, depois, nivelAntes: nivelDoVinculo(antes), nivelDepois: nivelDoVinculo(depois),
      lembra: [...f.lembra.map(l => [l, m.e.dia]), ...velhas].slice(0, T.lembrancas), ...{ sabe: f.sabe.slice() } });
  }
  return saida;
}

export const freguesia = {
  nome: 'freguesia', repara, conferiu,
  /** @param {M} m */
  inicia(m) {
    m.e.presentes = (m.cfg.perfil.presentes || []).slice();
    const novos = m.e.modo === 'normal' ? [1, 2, 3, 4, 5, 6, 7, 8].filter(n => !m.e.presentes.includes(n) && salvoDe(m.cfg.perfil, n).v >= m.P.freguesia.presenteEm) : [];
    m.r.freguesia = { hoje: {}, vieram: [], presentes: novos, fase: null, em: 1 };
  },
  /** De manhã, quem chegou ao vínculo 3 traz o presente, um de cada vez. @param {M} m */
  passo(m) {
    const r = m.r.freguesia;
    for (const p of m.gente) if (p.fregues && !p.visita && p.z > .15 && !r.vieram.includes(p.fregues)) { r.vieram.push(p.fregues); anota(m, p); }
    if (!r.presentes.length || m.t < r.em || m.e.porta.curso < .7) return;
    const n = r.presentes[0], F = FREGUESES[n];
    if (!r.fase) {
      r.fase = 'chega'; r.em = m.t + 2.4;
      const p = novaPessoa(m, { id: 'p' + n, tipo: 'cliente', fregues: n, aparencia: F.aparencia, altura: F.altura, x: ENTRADA.x1 + 1, z: CALCADA.meio, rumo: -Math.PI / 2, estado: 'ROTEIRO', visita: true });
      vaiPara(m, p, { x: 6.9, z: .75 }, { vel: 1.5 });
      m.emite('freguesia.presente', { fregues: n, fase: 'chega' });
    } else if (r.fase === 'chega') {
      r.fase = 'deixa'; r.em = m.t + 1.6;
      const p = m.pessoa('p' + n);
      if (p) gesto(m, p, 'entregaPresente', 1.6, { trava: true });
      m.e.presentes.push(n); if (n === 1) /** @type {any} */ (m.e.postos.padaria.obra).lugares = m.P.pao.lugaresApoio;
      m.emite('freguesia.presente', { fregues: n, fase: 'deixa' });
    } else {
      r.presentes.shift(); r.fase = null; r.em = m.t + .3;
      const p = m.pessoa('p' + n);
      if (p) vaiPara(m, p, { x: CALCADA.x1, z: CALCADA.meio }, { vel: 1.4, aoChegar: (mm, q) => some(mm, q) });
    }
  },
};
