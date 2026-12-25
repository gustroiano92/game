// Oficina de som: toda amostra do jogo nasce aqui, em conta pura (Float32Array mono). Sem Web Audio: roda igual em Node e no navegador.
import { sorteioDeEnfeite, numeroDe } from '../comum/util.js';

/** 32 kHz: passa do que alto-falante de celular mostra e poupa um terço de memória e de conta. */
export const TAXA = 32000;
export const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);
const TAU = Math.PI * 2;

/** Ruído com semente: a mesma amostra sai sempre igual. @param {string} nome */
export function chiado(nome) { const s = sorteioDeEnfeite(numeroDe(nome)); s(); s(); return () => s() * 2 - 1; }
export const vazio = seg => new Float32Array(Math.ceil(seg * TAXA));

/** Filtro de segunda ordem (receitas do RBJ). tipo: 'baixa' | 'alta' | 'banda' | 'pico' | 'prateleira'. Mexe no próprio vetor. */
export function filtra(x, tipo, f, q = .707, ganho = 0) {
  const w = TAU * Math.min(f, TAXA * .45) / TAXA, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = Math.pow(10, ganho / 40);
  let b0, b1, b2, a0, a1, a2;
  if (tipo === 'baixa') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (tipo === 'alta') { b1 = -1 - c; b0 = b2 = -b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (tipo === 'banda') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (tipo === 'pico') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
  else { const r = 2 * Math.sqrt(A) * al; b0 = A * (A + 1 + (A - 1) * c + r); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - r); a0 = A + 1 - (A - 1) * c + r; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - r; }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; }
  return x;
}

/** Soma `o` em `x` a partir de `t` s. */
export function soma(x, o, t = 0, vol = 1) {
  const i0 = Math.round(t * TAXA), n = Math.min(o.length, x.length - i0);
  for (let i = Math.max(0, -i0); i < n; i++) x[i0 + i] += o[i] * vol;
  return x;
}
/** Leva o pico a `alvo` e tira o estalo das pontas. */
export function acaba(x, alvo = .9, ponta = .004) {
  let m = 1e-9; for (let i = 0; i < x.length; i++) { const a = x[i] < 0 ? -x[i] : x[i]; if (a > m) m = a; }
  const k = alvo / m, n = Math.min(x.length >> 1, Math.round(ponta * TAXA));
  for (let i = 0; i < x.length; i++) x[i] *= k;
  for (let i = 0; i < n; i++) { x[x.length - 1 - i] *= i / n; if (i < 24) x[i] *= i / 24; }
  return x;
}
/** Satura macio: dá harmônicos ao grave, para ele existir em alto-falante de celular. */
export function aquece(x, k) { const n = Math.tanh(k); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) / n; return x; }

/** Ruído com envelope: ataque e queda exponencial. */
export function sopro(nome, dur, { ataque = .002, queda = dur / 4, vol = 1 } = {}) {
  const x = vazio(dur), r = chiado(nome), na = Math.max(1, ataque * TAXA), k = Math.exp(-1 / (queda * TAXA));
  let e = 1;
  for (let i = 0; i < x.length; i++) { if (i < na) x[i] = r() * i / na * vol; else { x[i] = r() * e * vol; e *= k; } }
  return x;
}
/** Parciais que decaem: sino, madeira, metal. lista: [frequência, volume, queda em s, atraso?] */
export function parciais(dur, lista, ataque = .0008) {
  const x = vazio(dur), na = ataque * TAXA;
  for (const [f, v, queda] of lista) {
    if (f > TAXA * .45) continue;
    const w = TAU * f / TAXA, c = 2 * Math.cos(w), k = Math.exp(-1 / (queda * TAXA));
    let a = 0, b = Math.sin(w), e = v;   // seno por recorrência: barato para muitos parciais
    for (let i = 0; i < x.length; i++) { x[i] += a * e * (i < na ? i / na : 1); const n = c * b - a; a = b; b = n; e *= k; if (e < 1e-5) break; }
  }
  return x;
}
/** Seno que escorrega de f0 a f1. */
export function desliza(dur, f0, f1, { meia = .03, queda = dur / 4, ataque = .001, vol = 1 } = {}) {
  const x = vazio(dur), kf = Math.pow(.5, 1 / (meia * TAXA)), k = Math.exp(-1 / (queda * TAXA)), na = ataque * TAXA;
  let f = f0 - f1, p = 0, e = vol;
  for (let i = 0; i < x.length; i++) { x[i] = Math.sin(p) * e * (i < na ? i / na : 1); p += TAU * (f1 + f) / TAXA; f *= kf; e *= k; }
  return x;
}

/** Corda dedilhada (Karplus-Strong com afinação fracionária). brilho 0..1; t60 em s; onde = ponto do dedo na corda, 0..0,5. */
export function corda(midi, dur, { brilho = .5, t60 = 2, onde = .2, unha = .2, nome = 'corda' } = {}) {
  const f = hz(midi), x = vazio(dur), r = chiado(nome + midi), s = .5 + .5 * (1 - brilho) * .9;   // peso do vizinho no amortecedor
  const mistura = s / 2, atraso = TAXA / f - mistura, N = Math.floor(atraso - .2), frac = atraso - N, ap = (1 - frac) / (1 + frac), g = Math.pow(10, -3 / (f * t60));
  const linha = new Float32Array(N), p = Math.max(2, Math.round(N * onde));
  // a corda parte do desenho do dedo: um triângulo, com um pouco de unha
  for (let i = 0; i < N; i++) linha[i] = (i < p ? i / p : 1 - (i - p) / (N - p)) * 2 - 1;
  let media = 0; for (let i = 0; i < N; i++) media += linha[i] / N;
  let ant = 0;
  for (let i = 0; i < N; i++) { const v = linha[i] - media; linha[i] = v - ant * .92 + r() * unha; ant = v; }
  let j = 0, z = 0, a1 = 0, b1 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = linha[j];
    x[i] = v;
    const b = g * (v * (1 - mistura) + z * mistura); z = v;
    const y = ap * b + a1 - ap * b1; a1 = b; b1 = y;
    linha[j] = y;
    if (++j === N) j = 0;
  }
  return x;
}
