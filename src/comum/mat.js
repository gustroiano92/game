// Contas usadas em todo lugar. Sem Three, sem DOM: a simulação importa daqui.
// sen, cosseno, atan2, expo e ln só usam + - * / e Math.sqrt/floor, que são iguais bit a bit em todo navegador (ARQUITETURA 6.4).

export const PI = Math.PI, TAU = Math.PI * 2;

/** Planta -> Three. Única porta: ninguém escreve -z à mão. Serve qualquer objeto com x, y, z (Vector3).
 * @template {{x:number,y:number,z:number}} V @param {number} X @param {number} Z @param {number} [Y] @param {V} [saida] @returns {V} */
export function paraTres(X, Z, Y = 0, saida = /** @type {any} */ ({ x: 0, y: 0, z: 0 })) {
  saida.x = X; saida.y = Y; saida.z = -Z;
  return saida;
}
/** Three -> planta. {x, y, z} com y = altura. @param {{x:number,y:number,z:number}} v @param {{x:number,y:number,z:number}} [saida] */
export function paraPlanta(v, saida = { x: 0, y: 0, z: 0 }) {
  const z = -v.z;
  saida.x = v.x; saida.y = v.y; saida.z = z;
  return saida;
}
/** Rumo da planta -> rotation.y do Three. @param {number} r */
export const rumoParaY = r => PI - r;

export const limita = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const interpola = (a, b, k) => a + (b - a) * k;
/** 0..1 com partida e chegada macias. */
export const suave = k => { k = limita(k); return k * k * (3 - 2 * k); };
/** Aproxima a de b com meia-vida em s, igual em qualquer taxa de quadros. */
export const persegue = (a, b, meiaVida, dt) => b + (a - b) * Math.pow(.5, dt / meiaVida);

/** Ângulo em -PI..PI. */
export function normaliza(r) { r = r - TAU * Math.floor(r / TAU); return r > PI ? r - TAU : r; }
/** Interpola rumos pelo caminho curto. */
export const interpolaRumo = (a, b, k) => a + normaliza(b - a) * k;

/** Distância de (dx, dz). */
export const dist = (dx, dz) => Math.sqrt(dx * dx + dz * dz);

function senoCurto(x) {   // |x| <= PI/4
  const q = x * x;
  return x * (1 + q * (-1 / 6 + q * (1 / 120 + q * (-1 / 5040 + q * (1 / 362880 - q / 39916800)))));
}
function cossenoCurto(x) {
  const q = x * x;
  return 1 + q * (-1 / 2 + q * (1 / 24 + q * (-1 / 720 + q * (1 / 40320 + q * (-1 / 3628800 + q / 479001600)))));
}
/** @param {number} x rad */
export function sen(x) {
  const n = Math.floor(x / (PI / 2) + .5), r = x - n * (PI / 2);
  switch (((n % 4) + 4) % 4) { case 0: return senoCurto(r); case 1: return cossenoCurto(r); case 2: return -senoCurto(r); default: return -cossenoCurto(r); }
}
/** @param {number} x rad */
export const cosseno = x => sen(x + PI / 2);

function arco(x) {   // 0 <= x <= 1; reduz para |x| <= tan(PI/16) duas vezes por x/(1+raiz(1+x²))
  x = x / (1 + Math.sqrt(1 + x * x)); x = x / (1 + Math.sqrt(1 + x * x));
  const q = x * x;
  return 4 * x * (1 + q * (-1 / 3 + q * (1 / 5 + q * (-1 / 7 + q * (1 / 9 + q * (-1 / 11 + q * (1 / 13 - q / 15)))))));
}
/** Mesma ordem do Math.atan2. O rumo de (dx, dz) é atan2(dx, dz). */
export function atan2(y, x) {
  const ay = y < 0 ? -y : y, ax = x < 0 ? -x : x;
  if (ax === 0 && ay === 0) return 0;
  let a = ay <= ax ? arco(ay / ax) : PI / 2 - arco(ax / ay);
  if (x < 0) a = PI - a;
  return y < 0 ? -a : a;
}
/** Rumo de quem anda de (x0, z0) para (x1, z1). */
export const rumoDe = (x0, z0, x1, z1) => atan2(x1 - x0, z1 - z0);

const LN2 = 0.6931471805599453;
/** e elevado a x. */
export function expo(x) {
  if (x < -700) return 0;
  const n = Math.floor(x / LN2 + .5), r = x - n * LN2;
  let s = 1, p = 1;
  for (let i = 1; i <= 13; i++) { p = p * r / i; s += p; }
  for (let i = 0; i < n; i++) s *= 2;
  for (let i = 0; i > n; i--) s /= 2;
  return s;
}
/** Logaritmo natural, x > 0. */
export function ln(x) {
  let n = 0;
  while (x > 1.4142135623730951) { x /= 2; n++; }
  while (x < .7071067811865476) { x *= 2; n--; }
  const y = (x - 1) / (x + 1), q = y * y;
  let s = 0, p = y;
  for (let i = 1; i <= 21; i += 2) { s += p / i; p *= q; }
  return 2 * s + n * LN2;
}
export const potencia = (a, b) => a <= 0 ? 0 : expo(b * ln(a));
