// Sorteio da simulação (ARQUITETURA 6.4): sfc32, um fluxo por assunto, para que mudar um não mexa nos outros.
/** @import {Rng} from '../contratos/tipos.js' */

/** Semente (número) + nome do fluxo -> 32 bits. FNV-1a com um embaralhamento no fim. @param {number} semente @param {string|number} nome */
export function mistura(semente, nome) {
  let h = 2166136261 ^ (semente | 0);
  const s = String(nome) + ':' + String(semente);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}

/** @param {number} semente @param {string} fluxo @returns {Rng} */
export function criaRng(semente, fluxo) {
  let a = mistura(semente, fluxo), b = mistura(a, 'b'), c = mistura(b, 'c'), d = 1, vezes = 0;
  function r() {
    vezes++;
    const t = (a + b | 0) + d | 0;
    d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0; c = (c << 21 | c >>> 11) + t | 0;
    return (t >>> 0) / 4294967296;
  }
  for (let i = 0; i < 12; i++) r();
  /** @type {Rng} */
  const rng = {
    r,
    entre: (x, y) => x + (y - x) * r(),
    inteiro: n => Math.floor(r() * n),
    chance: p => r() < p,
    peso(lista, fn) {
      let soma = 0;
      for (let i = 0; i < lista.length; i++) soma += Math.max(0, fn(lista[i]));
      let v = r() * soma;
      for (let i = 0; i < lista.length; i++) { v -= Math.max(0, fn(lista[i])); if (v < 0) return lista[i]; }
      return lista[lista.length - 1];
    },
    // soma de 12 uniformes: média 0, desvio 1, sem seno nem logaritmo
    normal() { let s = -6; for (let i = 0; i < 12; i++) s += r(); return s; },
  };
  return Object.assign(rng, { conta: () => vezes });
}

export const FLUXOS = /** @type {const} */ (['publico', 'aparencia', 'furto', 'decisao', 'eventos']);
/** @param {number} semente */
export function criaFluxos(semente) {
  const f = /** @type {Record<typeof FLUXOS[number], Rng>} */ ({});
  for (const nome of FLUXOS) f[nome] = criaRng(semente, nome);
  return f;
}
