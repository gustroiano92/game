// Miudezas da apresentação e da plataforma.

/** Espera em tempo real. A simulação nunca usa. @param {number} ms */
export const espera = ms => new Promise(r => setTimeout(r, ms));

/** Promessa com alça de fora. @template T */
export function promessa() {
  /** @type {(v?:T)=>void} */ let cumpre; /** @type {(e:any)=>void} */ let quebra;
  /** @type {Promise<T>} */ const p = new Promise((a, b) => { cumpre = /** @type {any} */ (a); quebra = b; });
  return { p, cumpre, quebra };
}

/** Gerador de enfeite (piscar, balançar), fora da simulação. @param {number} semente */
export function sorteioDeEnfeite(semente) {
  let s = semente >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

/** Número estável a partir de um texto (id de pessoa -> semente de enfeite). FNV-1a. @param {string} s */
export function numeroDe(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Anota o que faltou (clipe, arquivo, nó) em __jogo.faltando, uma vez por nome. @param {string} nome */
export function anotaFalta(nome) {
  const j = /** @type {any} */ (globalThis).__jogo;
  if (j && !j.faltando.includes(nome)) j.faltando.push(nome);
}
/** Anota erro em __jogo.erros e no console. @param {any} e @param {string} [onde] */
export function anotaErro(e, onde = '') {
  const j = /** @type {any} */ (globalThis).__jogo, texto = (onde ? onde + ': ' : '') + (e && e.stack || String(e));
  if (j && j.erros.length < 200) j.erros.push(texto);
  console.error(onde, e);
}

/** "R$ 24", "R$ 3,50". Centavo só ,50. @param {number} v */
export const reais = v => 'R$ ' + (Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',')).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
