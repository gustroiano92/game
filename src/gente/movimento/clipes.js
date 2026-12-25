// Os clipes de recursos/clipes viram tabelas de 30 quadros por segundo, uma por ação, no primeiro uso. Ler um instante é uma mistura de duas linhas.
/** @import {Recursos} from '../../contratos/tipos.js' */
import { ACOES } from '../../contratos/nomes.js';
import { anotaFalta } from '../../comum/util.js';
import { DOBRA, PASSADAS } from './medidas.js';
import { I, N, NOMES, PAI, REPOUSO, fk, gira, mistura, poeRepouso, vezes } from './esqueleto.js';

/** @typedef {{nome:string, dur:number, F:number, laco:boolean, contato:number|null, camada:string, passada:number, vel:number, lado:boolean,
 *   q:Float32Array, quadril:Float32Array, tem:Uint8Array, apoio:Uint8Array}} Clipe   apoio por quadro: bit 1 = pé esquerdo no chão, bit 2 = direito */

const QPS = 30, ARQUIVOS = { 1: 'clipes/base.glb', 2: 'clipes/mais.glb' };
const FINAIS = /** @type {[number, number, {eixo:number[], a:number, b:number}][]} */ ([]);
for (const l of ['L', 'R']) for (const d of ['dedos', 'indicador', 'polegar']) FINAIS.push([I[`${d}1_${l}`], I[`${d}2_${l}`], DOBRA[`${d}_${l}`]]);
/** Do tornozelo ao calcanhar e à bola do pé, no corpo de referência. */
export const CALCANHAR = [0, -.085, -.052], BOLA = [0, -.085, .1298], CHAO = .085;

/** @param {Recursos} recursos */
export function criaClipes(recursos) {
  /** @type {Record<number, Map<string, any>|null>} */ const crus = { 1: null, 2: null };
  /** @type {Map<string, Clipe>} */ const prontos = new Map();
  /** @type {string[]} */ const espera = [];

  const chega = etapa => recursos.pega(/** @type {any} */ (ARQUIVOS)[etapa]).then(gltf => {
    if (!REPOUSO.pronto) { const nos = {}; gltf.scene.traverse(o => { nos[o.name] = o; }); poeRepouso(n => nos[n]); }
    crus[etapa] = new Map(gltf.animations.map(a => [a.name, a]));
    for (const a of gltf.animations) espera.push(a.name);
  }, () => { crus[etapa] = new Map(); });   // arquivo que não veio: cada nome é anotado quando fizer falta

  /** @returns {Clipe|null} */
  function pega(nome) {
    let c = prontos.get(nome);
    if (c) return c;
    const a = ACOES[nome], cru = a && crus[a.etapa] && /** @type {Map<string,any>} */ (crus[a.etapa]).get(nome);
    if (!cru || !REPOUSO.pronto) return null;
    c = adensa(nome, cru); prontos.set(nome, c);
    return c;
  }
  return {
    pronto: Promise.all([chega(1), chega(2)]).then(() => {}),
    base: () => !!crus[1] && REPOUSO.pronto,
    pega,
    /** O clipe da ação, ou o que a substitui. null só antes de base.glb chegar. @param {string} nome */
    resolve(nome) {
      const c = pega(nome); if (c) return c;
      const a = ACOES[nome];
      if (a && a.reserva) { const r = pega(a.reserva); if (r) return r; }
      if (!a || crus[a.etapa]) anotaFalta('clipe:' + nome);
      return pega('parado');
    },
    /** Prepara um clipe por quadro, sem engasgo no primeiro uso. */
    adianta() { while (espera.length) { const n = /** @type {string} */ (espera.pop()); if (!prontos.has(n)) { pega(n); return; } } },
  };
}
/** @typedef {ReturnType<typeof criaClipes>} Clipes */

const t = new Float32Array(16);

/** @param {string} nome @param {any} cru AnimationClip @returns {Clipe} */
function adensa(nome, cru) {
  const a = ACOES[nome], dur = cru.duration, F = Math.round(dur * QPS) + 1, q = new Float32Array(F * N * 4), quadril = new Float32Array(F * 3), tem = new Uint8Array(N);
  for (let f = 0; f < F; f++) { q.set(REPOUSO.q, f * N * 4); quadril[f * 3 + 1] = REPOUSO.p[4]; quadril[f * 3] = REPOUSO.p[3]; quadril[f * 3 + 2] = REPOUSO.p[5]; }
  for (const faixa of cru.tracks) {
    const [osso, o] = faixa.name.split('.'), i = I[osso], ts = faixa.times, v = faixa.values;
    if (i === undefined) continue;
    const giro = o === 'quaternion', n = giro ? 4 : 3;
    tem[i] = 1;
    for (let f = 0, k = 0; f < F; f++) {
      const s = f / QPS;
      while (k < ts.length - 2 && ts[k + 1] <= s) k++;
      const j = Math.min(k + 1, ts.length - 1), w = ts[j] > ts[k] ? Math.max(0, Math.min(1, (s - ts[k]) / (ts[j] - ts[k]))) : 0;
      if (giro) mistura(v, k * 4, v, j * 4, w, q, (f * N + i) * 4);
      else for (let c = 0; c < 3; c++) quadril[f * 3 + c] = v[k * n + c] * (1 - w) + v[j * n + c] * w;
    }
  }
  for (const [um, dois, d] of FINAIS) if (tem[um]) { tem[dois] = 1; for (let f = 0; f < F; f++) dobraFinal(q, f * N * 4, um, dois, d); }
  const m = PASSADAS[nome], c = { nome, dur, F, laco: a.laco, contato: a.contato, camada: a.camada, passada: m ? m.passada : 0, vel: m ? m.vel : 0, lado: nome === 'passaDeLado', q, quadril, tem, apoio: new Uint8Array(F) };
  if (a.camada === 'corpo') achaApoio(c);
  return c;
}

/** A segunda dobra do dedo não vem no arquivo: sai do ângulo da primeira. */
function dobraFinal(q, o, um, dois, { eixo, a, b }) {
  const g = REPOUSO.gW, mao = PAI[um] * 4;
  // giro da primeira, nos eixos do corpo em repouso: gMao * q * conj(gUm)
  vezes(g, mao, q, o + um * 4, t, 0);
  t[4] = -g[um * 4]; t[5] = -g[um * 4 + 1]; t[6] = -g[um * 4 + 2]; t[7] = g[um * 4 + 3];
  vezes(t, 0, t, 4, t, 8);
  const ang = 2 * Math.atan2(t[8] * eixo[0] + t[9] * eixo[1] + t[10] * eixo[2], t[11]), curto = ang > Math.PI ? ang - 2 * Math.PI : ang < -Math.PI ? ang + 2 * Math.PI : ang;
  const h = (a * Math.PI / 180 + b * curto) / 2, s = Math.sin(h);
  t[8] = eixo[0] * s; t[9] = eixo[1] * s; t[10] = eixo[2] * s; t[11] = Math.cos(h);
  vezes(t, 4, t, 8, t, 0);
  vezes(t, 0, g, dois * 4, q, o + dois * 4);
}

/** Quadros em que cada pé está no chão e parado (descontado o andar do clipe). @param {Clipe} c */
function achaApoio(c) {
  const p = new Float32Array(REPOUSO.p), W = new Float32Array(N * 4), P = new Float32Array(N * 3), s = new Float32Array(3), pontos = [];
  const vx = c.lado ? c.passada / c.dur : 0, vz = c.lado ? 0 : c.passada / c.dur;
  for (let f = 0; f < c.F; f++) {
    p.set(c.quadril.subarray(f * 3, f * 3 + 3), 3);
    fk(c.q.subarray(f * N * 4, (f + 1) * N * 4), p, W, P);
    const l = [];
    for (const pe of [I.pe_L, I.pe_R]) for (const d of [CALCANHAR, BOLA]) {
      solaDe(W, pe, d, s); l.push(P[pe * 3] + s[0] + vx * f / QPS, P[pe * 3 + 1] + s[1], P[pe * 3 + 2] + s[2] + vz * f / QPS);
    }
    pontos.push(l);
  }
  for (let f = 0; f < c.F; f++) {
    const a = Math.max(0, f - 1), b = Math.min(c.F - 1, f + 1), s0 = (b - a) / QPS || 1;
    for (let k = 0; k < 4; k++) {
      const v = Math.hypot(pontos[b][k * 3] - pontos[a][k * 3], pontos[b][k * 3 + 2] - pontos[a][k * 3 + 2]) / s0;
      if (pontos[f][k * 3 + 1] < .022 && v < .3) c.apoio[f] |= k < 2 ? 1 : 2;
    }
  }
}
/** Ponto da sola (medido no pé reto) levado pelo giro do pé. */
export function solaDe(W, pe, d, s) {
  const g = REPOUSO.gW, o = pe * 4;
  t[12] = -g[o]; t[13] = -g[o + 1]; t[14] = -g[o + 2]; t[15] = g[o + 3];
  gira(t, 12, d[0], d[1], d[2], s, 0);
  gira(W, o, s[0], s[1], s[2], s, 0);
}

/** Lê o clipe na fase 0..1 para `sq` (47 giros locais) e `sp` (quadril). @param {Clipe} c @param {number} fase @param {Float32Array} sq @param {Float32Array} sp @returns {number} apoio */
export function amostra(c, fase, sq, sp) {
  const x = (fase < 0 ? 0 : fase > 1 ? 1 : fase) * (c.F - 1), f = Math.min(c.F - 2, Math.floor(x)), k = x - f, a = f * N * 4, b = a + N * 4, h = f * 3, q = c.q;
  for (let i = 0; i < N * 4; i += 4) if (c.tem[i >> 2]) mistura(q, a + i, q, b + i, k, sq, i); else { sq[i] = q[a + i]; sq[i + 1] = q[a + i + 1]; sq[i + 2] = q[a + i + 2]; sq[i + 3] = q[a + i + 3]; }
  for (let i = 0; i < 3; i++) sp[i] = c.quadril[h + i] * (1 - k) + c.quadril[h + 3 + i] * k;
  return c.apoio[k < .5 ? f : f + 1];
}
const PAR = NOMES.map(n => n.endsWith('_L') ? I[n.slice(0, -1) + 'R'] : n.endsWith('_R') ? I[n.slice(0, -1) + 'L'] : I[n]);
/** Troca esquerda e direita, no lugar. */
export function espelha(q, p) {
  for (let i = 0; i < N; i++) {
    const j = PAR[i]; if (j < i) continue;
    const a = i * 4, b = j * 4;
    for (let k = 0; k < 4; k++) { t[k] = q[a + k]; t[4 + k] = q[b + k]; }
    // no espelho do plano x, giro (x, y, z, w) no espaço da pessoa vira (x, -y, -z, w): aplicado à diferença em relação ao repouso do pai e do osso
    vira(t, 4, i, j, q, a); if (j !== i) vira(t, 0, j, i, q, b);
  }
  p[0] = -p[0];
}
const e = new Float32Array(16);
/** Local do osso `de` -> local do osso `para`, espelhado. */
function vira(f, of, para, de, s, os) {
  const g = REPOUSO.gW, pd = PAI[de] < 0 ? -1 : PAI[de] * 4, pp = PAI[para] < 0 ? -1 : PAI[para] * 4;
  // D = gPai * q * conj(gOsso): o giro do osso em relação ao pai, nos eixos do corpo
  if (pd < 0) { e[0] = f[of]; e[1] = f[of + 1]; e[2] = f[of + 2]; e[3] = f[of + 3]; } else vezes(g, pd, f, of, e, 0);
  e[4] = -g[de * 4]; e[5] = -g[de * 4 + 1]; e[6] = -g[de * 4 + 2]; e[7] = g[de * 4 + 3];
  vezes(e, 0, e, 4, e, 8);
  e[9] = -e[9]; e[10] = -e[10];
  vezes(e, 8, g, para * 4, e, 0);
  if (pp < 0) { for (let k = 0; k < 4; k++) s[os + k] = e[k]; } else { e[4] = -g[pp]; e[5] = -g[pp + 1]; e[6] = -g[pp + 2]; e[7] = g[pp + 3]; vezes(e, 4, e, 0, s, os); }
}
