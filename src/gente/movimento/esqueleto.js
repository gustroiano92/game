// Contas de esqueleto em vetores de números, sem objeto novo por quadro. Tudo no espaço da pessoa: x+ = esquerda dela, y para cima, z+ = frente.
import { OSSOS } from '../../contratos/nomes.js';

export const NOMES = Object.keys(OSSOS), N = NOMES.length;
/** @type {Record<string, number>} */ export const I = Object.fromEntries(NOMES.map((n, i) => [n, i]));
export const PAI = NOMES.map(n => OSSOS[n] ? I[/** @type {string} */ (OSSOS[n])] : -1);

/** Repouso de referência (corpo de 1,70 m), lido do arquivo de clipes. gW: giro de cada osso no corpo parado. */
export const REPOUSO = { q: new Float32Array(N * 4), p: new Float32Array(N * 3), gW: new Float32Array(N * 4), pW: new Float32Array(N * 3), pronto: false };

/** @param {(nome:string)=>{position:any, quaternion:any}|undefined} no */
export function poeRepouso(no) {
  for (let i = 0; i < N; i++) {
    const o = no(NOMES[i]); if (!o) return false;
    o.quaternion.toArray(REPOUSO.q, i * 4); o.position.toArray(REPOUSO.p, i * 3);
  }
  fk(REPOUSO.q, REPOUSO.p, REPOUSO.gW, REPOUSO.pW);
  return REPOUSO.pronto = true;
}

// ─────────── quatérnios em vetor: s = saída, os = posição na saída ───────────
/** s = a * b @param {ArrayLike<number>} a @param {ArrayLike<number>} b @param {Float32Array} s */
export function vezes(a, oa, b, ob, s, os) {
  const ax = a[oa], ay = a[oa + 1], az = a[oa + 2], aw = a[oa + 3], bx = b[ob], by = b[ob + 1], bz = b[ob + 2], bw = b[ob + 3];
  s[os] = aw * bx + ax * bw + ay * bz - az * by;
  s[os + 1] = aw * by - ax * bz + ay * bw + az * bx;
  s[os + 2] = aw * bz + ax * by - ay * bx + az * bw;
  s[os + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
/** s = conj(a) * b */
export function tira(a, oa, b, ob, s, os) {
  const ax = -a[oa], ay = -a[oa + 1], az = -a[oa + 2], aw = a[oa + 3], bx = b[ob], by = b[ob + 1], bz = b[ob + 2], bw = b[ob + 3];
  s[os] = aw * bx + ax * bw + ay * bz - az * by;
  s[os + 1] = aw * by - ax * bz + ay * bw + az * bx;
  s[os + 2] = aw * bz + ax * by - ay * bx + az * bw;
  s[os + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
/** s = v girado por q */
export function gira(q, oq, x, y, z, s, os) {
  const qx = q[oq], qy = q[oq + 1], qz = q[oq + 2], qw = q[oq + 3], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  s[os] = x + qw * tx + qy * tz - qz * ty;
  s[os + 1] = y + qw * ty + qz * tx - qx * tz;
  s[os + 2] = z + qw * tz + qx * ty - qy * tx;
}
/** s = de a para b, k 0..1, pelo caminho curto (nlerp) */
export function mistura(a, oa, b, ob, k, s, os) {
  const d = a[oa] * b[ob] + a[oa + 1] * b[ob + 1] + a[oa + 2] * b[ob + 2] + a[oa + 3] * b[ob + 3], j = 1 - k, g = d < 0 ? -k : k;
  const x = a[oa] * j + b[ob] * g, y = a[oa + 1] * j + b[ob + 1] * g, z = a[oa + 2] * j + b[ob + 2] * g, w = a[oa + 3] * j + b[ob + 3] * g, n = 1 / Math.sqrt(x * x + y * y + z * z + w * w);
  s[os] = x * n; s[os + 1] = y * n; s[os + 2] = z * n; s[os + 3] = w * n;
}
/** s = giro de `ang` rad em torno de (x, y, z), que já vem com tamanho 1 */
export function deEixo(x, y, z, ang, s, os) { const h = Math.sin(ang / 2); s[os] = x * h; s[os + 1] = y * h; s[os + 2] = z * h; s[os + 3] = Math.cos(ang / 2); }
/** s = menor giro que leva u em v (tamanho 1) */
export function entre(ux, uy, uz, vx, vy, vz, s, os) {
  let w = 1 + ux * vx + uy * vy + uz * vz, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
  if (w < 1e-5) { w = 0; x = -uy; y = ux; z = 0; if (Math.abs(ux) + Math.abs(uy) < 1e-3) { x = 0; y = -uz; z = uy; } }
  const n = 1 / Math.sqrt(x * x + y * y + z * z + w * w);
  s[os] = x * n; s[os + 1] = y * n; s[os + 2] = z * n; s[os + 3] = w * n;
}

/** Giros locais + posições locais -> giros e lugares no espaço da pessoa. @param {Float32Array} q @param {Float32Array} p @param {Float32Array} W @param {Float32Array} P */
export function fk(q, p, W, P) {
  for (let i = 0; i < N; i++) {
    const m = PAI[i], a = i * 4, b = i * 3;
    if (m < 0) { for (let k = 0; k < 4; k++) W[a + k] = q[a + k]; for (let k = 0; k < 3; k++) P[b + k] = p[b + k]; continue; }
    vezes(W, m * 4, q, a, W, a);
    gira(W, m * 4, p[b], p[b + 1], p[b + 2], P, b);
    P[b] += P[m * 3]; P[b + 1] += P[m * 3 + 1]; P[b + 2] += P[m * 3 + 2];
  }
}

const t = new Float32Array(16);
/** Dá ao osso i o giro G (no espaço da pessoa), mexendo no local. @param {Float32Array} q @param {Float32Array} W */
export function poeMundo(q, W, i, G, og) { tira(W, PAI[i] * 4, G, og, q, i * 4); for (let k = 0; k < 4; k++) W[i * 4 + k] = G[og + k]; }

/** Soma ao giro local do osso um giro pequeno dado nos eixos do corpo em repouso (rad): curva = para a frente, lado = para a direita dela, giro = para a esquerda dela. */
export function soma(q, i, curva, lado, giro) {
  const a = Math.sqrt(curva * curva + lado * lado + giro * giro);
  if (a < 1e-5) return;
  const g = REPOUSO.gW, o = i * 4;
  t[4] = -g[o]; t[5] = -g[o + 1]; t[6] = -g[o + 2]; t[7] = g[o + 3];
  gira(t, 4, curva / a, giro / a, lado / a, t, 8);
  deEixo(t[8], t[9], t[10], a, t, 0);
  vezes(q, o, t, 0, q, o);
}

const v = new Float32Array(24);
/** Dois ossos (a -> b -> ponta c) levados até o alvo, guardando o plano da dobra que a pose já tem. dobra: para onde a junta do meio vai se o membro estiver reto.
 * Muda W e P de a, b; o giro de c fica com quem chama. Devolve quanto faltou (m). @param {Float32Array} q @param {Float32Array} W @param {Float32Array} P */
export function doisOssos(q, W, P, a, b, c, tx, ty, tz, livre, dx, dy, dz) {
  const A = a * 3, B = b * 3, C = c * 3;
  let ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], wx = P[C] - P[B], wy = P[C + 1] - P[B + 1], wz = P[C + 2] - P[B + 2];
  const la = Math.sqrt(ux * ux + uy * uy + uz * uz), lb = Math.sqrt(wx * wx + wy * wy + wz * wz);
  let vx = tx - P[A], vy = ty - P[A + 1], vz = tz - P[A + 2], d = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1e-6;
  const quer = d, max = (la + lb) * livre, min = Math.abs(la - lb) + .02; d = d > max ? max : d < min ? min : d;
  // eixo da dobra: o que a pose tem; membro reto usa a direção de dobra
  let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, n = Math.sqrt(nx * nx + ny * ny + nz * nz) / (la * lb);
  if (n < .08) { const cx = P[C] - P[A], cy = P[C + 1] - P[A + 1], cz = P[C + 2] - P[A + 2]; nx = nx * n / .08 + (dy * cz - dz * cy) * (.08 - n); ny = ny * n / .08 + (dz * cx - dx * cz) * (.08 - n); nz = nz * n / .08 + (dx * cy - dy * cx) * (.08 - n); }
  n = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= n; ny /= n; nz /= n;
  const cosAgora = (ux * wx + uy * wy + uz * wz) / (la * lb), agora = Math.acos(cosAgora > 1 ? 1 : cosAgora < -1 ? -1 : cosAgora);
  const cosNovo = (d * d - la * la - lb * lb) / (2 * la * lb), novo = Math.acos(cosNovo > 1 ? 1 : cosNovo < -1 ? -1 : cosNovo);
  // dobra a junta do meio
  deEixo(nx, ny, nz, novo - agora, t, 0);
  gira(t, 0, wx, wy, wz, v, 0);
  vezes(t, 0, W, b * 4, t, 4);
  // e gira tudo para a ponta cair na direção do alvo
  const ex = ux + v[0], ey = uy + v[1], ez = uz + v[2], e = 1 / (Math.sqrt(ex * ex + ey * ey + ez * ez) || 1);
  vx /= quer; vy /= quer; vz /= quer;
  entre(ex * e, ey * e, ez * e, vx, vy, vz, t, 8);
  vezes(t, 8, t, 4, t, 4);
  vezes(t, 8, W, a * 4, t, 12);
  poeMundo(q, W, a, t, 12); poeMundo(q, W, b, t, 4);
  gira(t, 8, ux, uy, uz, v, 3);
  P[B] = P[A] + v[3]; P[B + 1] = P[A + 1] + v[4]; P[B + 2] = P[A + 2] + v[5];
  P[C] = P[A] + vx * d; P[C + 1] = P[A + 1] + vy * d; P[C + 2] = P[A + 2] + vz * d;
  return quer - d;
}
