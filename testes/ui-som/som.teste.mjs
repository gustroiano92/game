// Afinação, saúde e tamanho das amostras; a partitura cabe na forma; tudo o que o jogo pede tem receita.
import assert from 'node:assert/strict';
import { agora, rol, escada, existe } from '../../src/som/amostras.js';
import { TAXA, hz } from '../../src/som/sintese.js';
import { FORMA, HARMONIA, MELODIA, ACORDES, COMPASSOS, TAMBORIM, CAVACO, AGOGO, SURDO, VIOLAO, PANDEIRO, TEMA, CANTIGAS } from '../../src/som/partitura.js';
import { fala, VOZES, vozDe } from '../../src/som/murmurio.js';
import { FALAS } from '../../src/contratos/falas.js';

/** Frequência por autocorrelação com interpolação, perto da esperada. */
function mede(x, f, de = .06, dur = .12) {
  const i0 = Math.round(de * TAXA), n = Math.round(dur * TAXA), T = TAXA / f, r = l => { let s = 0; for (let i = 0; i < n; i++) s += x[i0 + i] * x[i0 + i + l]; return s; };
  const vezes = Math.max(1, Math.floor(.02 * f)), c = Math.round(T * vezes); let m = c, v = -Infinity;
  for (let l = Math.round(c - T * .4); l <= c + T * .4; l++) { const q = r(l); if (q > v) { v = q; m = l; } }
  const a = r(m - 1), b = r(m), d = r(m + 1), p = m + .5 * (a - d) / (a - 2 * b + d);
  return TAXA * vezes / p;
}
const cents = (a, b) => 1200 * Math.log2(a / b);

let mb = 0, n = 0;
for (const k of rol()) {
  const x = agora(k); mb += x.length * 4 / 1e6; n++;
  let pico = 0, soma = 0; for (const v of x) { assert(Number.isFinite(v), k + ' tem número inválido'); pico = Math.max(pico, Math.abs(v)); soma += v; }
  assert(pico > .2 && pico <= .981, `${k}: pico ${pico}`); assert(Math.abs(soma / x.length) < .02, `${k}: descentrada ${soma / x.length}`);
}
assert(mb < 40, `amostras ocupam ${mb.toFixed(1)} MB`);
let pior = 0;
for (const [k, m] of [['dedo:40', 40], ['dedo:43', 43], ['dedo:51', 51], ['violao:64', 64], ['cavaco:b:72', 72], ['cavaco:b:79', 79], ['ponta:83', 83], ['marimba:67', 67], ['marimba:79', 79], ['bipe:83', 83], ['caixinha:86', 86]]) {
  const c = cents(k.startsWith('bipe') ? mede(agora(k), hz(m), .005, .02) : mede(agora(k), hz(m)), hz(m)); pior = Math.max(pior, Math.abs(c)); assert(Math.abs(c) < 9, `${k} desafinado em ${c.toFixed(1)} cents`);
}
const fl = agora('frase:flauta:0'); { const c = cents(mede(fl, hz(76), 16 * .1442 + .1, .08), hz(76)); assert(Math.abs(c) < 25, `flauta a ${c.toFixed(1)} cents`); }
assert.equal(COMPASSOS, 48); assert.equal(FORMA.length, 6);
for (const [a, b] of HARMONIA) assert(ACORDES[a] && ACORDES[b]);
for (const p of MELODIA) { const f = p[p.length - 1]; assert(f[0] + f[1] <= 64); assert(p.every((q, i) => !i || q[0] >= p[i - 1][0] + p[i - 1][1])); }
for (const b of [...TAMBORIM, ...CAVACO, ...AGOGO, ...SURDO, ...VIOLAO, PANDEIRO]) assert(b === '' || b.length === 16, b);
// a cada 5 pães, a mesma nota uma oitava acima
assert.equal(escada(5) - escada(0), 12); assert.equal(escada(9) - escada(4), 12);
for (const m of TEMA) assert(existe('bipe') && agora('bipe:' + (m + 12)).length);
assert(CANTIGAS.length === 2);
for (const [k, t] of Object.entries(FALAS)) { const quem = k.split('.')[0], x = fala(t, VOZES[quem] || vozDe({ id: 'c1', altura: 1.6 }, 77)); assert(x.length / TAXA > .15 && x.length / TAXA < 4.5, `${k}: ${x.length / TAXA} s`); for (const v of x) assert(Number.isFinite(v)); }
console.log(`som: ${n} amostras, ${mb.toFixed(1)} MB, desafinação máxima ${pior.toFixed(1)} cents`);
