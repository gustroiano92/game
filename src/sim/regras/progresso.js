// Contas puras entre um dia e outro (GDD 13.4, 13.5, 14 e 19). Aguenta salvamento velho, incompleto ou estragado.
/** @import {Salvo, ResultadoDia, Perfil, FreguesSalvo} from '../../contratos/tipos.js' */
import { PARAMETROS } from './parametros.js';

const F = PARAMETROS.freguesia, FESTA = PARAMETROS.porta.festa;
const objeto = x => x !== null && typeof x === 'object' && !Array.isArray(x) ? x : {};
const numero = (x, padrao = 0, min = 0, max = 1e9) => typeof x === 'number' && isFinite(x) ? Math.min(max, Math.max(min, x)) : padrao;
const lista = x => Array.isArray(x) ? x : [];

/** @param {any} x @returns {FreguesSalvo} */
function freguesDe(x) {
  x = objeto(x);
  return {
    v: Math.round(numero(x.v, 0, 0, F.teto)), visitas: Math.floor(numero(x.visitas)), seguidos: Math.floor(numero(x.seguidos)), volta: Math.floor(numero(x.volta)),
    lembra: lista(x.lembra).filter(l => Array.isArray(l) && typeof l[0] === 'string').map(l => /** @type {[string,number]} */ ([l[0], numero(l[1])])).slice(0, F.lembrancas),
    sabe: lista(x.sabe).filter(s => s === 'pao' || s === 'frios'), presente: x.presente === true,
  };
}
/** Fregueses válidos, 1 a 16. @param {any} x @returns {Record<string,FreguesSalvo>} */
function freguesesDe(x) { const r = {}; x = objeto(x); for (let n = 1; n <= 16; n++) if (x[n] !== undefined) r[n] = freguesDe(x[n]); return r; }

/** Soma o dia ao salvamento. Devolve um novo; nunca mexe no que recebeu. @param {Salvo} s @param {ResultadoDia} r @returns {Salvo} */
export function aplicaResultado(s, r) {
  /** @type {any} */ const n = structuredClone(objeto(s));
  n.dia = Math.max(1, Math.floor(numero(n.dia, 1))); n.partidas = Math.floor(numero(n.partidas));
  n.cofrinho = numero(n.cofrinho); n.recorde = numero(n.recorde); n.fechouCedoSeguidos = Math.floor(numero(n.fechouCedoSeguidos)); n.festa = n.festa === true;
  n.dias = objeto(n.dias); n.fregueses = freguesesDe(n.fregueses); n.ensinado = objeto(n.ensinado); n.ultimasFaiscas = lista(n.ultimasFaiscas); n.ar = typeof n.ar === 'string' ? n.ar : 'comum';
  if (!r) return n;
  const ensinado = /** @type {any} */ (r).ensinado;
  if (ensinado && r.modo !== 'livia') for (const g in ensinado) n.ensinado[g] = Math.max(numero(n.ensinado[g]), numero(ensinado[g]));
  if (r.modo === 'qualquer') {
    const q = objeto(n.qualquer), data = String(r.semente), melhor = q.data !== data || r.venda > numero(q.venda);
    n.qualquer = { data, venda: melhor ? r.venda : numero(q.venda), carimbo: Math.max(q.data === data ? numero(q.carimbo) : 0, r.carimbo) };
    return n;
  }
  if (r.modo === 'livia') return n;

  n.cofrinho += r.venda; n.recorde = Math.max(n.recorde, r.venda);
  // quem já tinha vínculo 3 de manhã deixou o presente na abertura
  for (let k = 1; k <= 8; k++) if (n.fregueses[k] && n.fregueses[k].v >= F.presenteEm) n.fregueses[k].presente = true;
  const vieram = {};
  for (const f of lista(r.fregueses)) {
    const x = n.fregueses[f.fregues] || (n.fregueses[f.fregues] = freguesDe(null)); vieram[f.fregues] = true;
    x.v = Math.round(numero(f.depois, x.v, 0, F.teto)); x.visitas++;
    x.lembra = lista(f.lembra).slice(0, F.lembrancas);
    for (const q of lista(/** @type {any} */ (f).sabe)) if (!x.sabe.includes(q)) x.sabe.push(q);
    x.volta = x.lembra.some(l => l[0] === 'acusado' && l[1] === r.dia) ? r.dia + 1 + F.some : 0;
  }
  // `seguidos` conta dias do calendário: repetir o dia que fechou cedo não soma
  if (r.completo) for (const k in n.fregueses) n.fregueses[k].seguidos = vieram[k] ? n.fregueses[k].seguidos + 1 : 0;
  if (!r.completo) { n.fechouCedoSeguidos++; return n; }

  const antes = objeto(n.dias[r.dia]);
  n.dias[r.dia] = { carimbo: Math.max(numero(antes.carimbo), r.carimbo), venda: Math.max(numero(antes.venda), r.venda) };
  n.fechouCedoSeguidos = 0; n.ar = r.arAmanha; n.ultimasFaiscas = lista(r.faiscas).slice();
  if (r.dia === FESTA) n.festa = true;
  n.dia = Math.max(n.dia, r.dia + 1);
  return n;
}

/** O pedaço que a simulação lê. @param {Salvo} s @returns {Perfil} */
export function perfilDe(s) {
  const x = /** @type {any} */ (objeto(s)), fregueses = freguesesDe(x.fregueses);
  return structuredClone({
    fregueses, partidas: Math.floor(numero(x.partidas)), ar: typeof x.ar === 'string' ? x.ar : 'comum', ultimasFaiscas: lista(x.ultimasFaiscas).filter(t => typeof t === 'string'),
    fechouCedoSeguidos: Math.floor(numero(x.fechouCedoSeguidos)), ensinado: objeto(x.ensinado),
    presentes: [1, 2, 3, 4, 5, 6, 7, 8].filter(n => fregueses[n] && fregueses[n].presente),
  });
}
