// Malha de navegação de 0,10 m sobre a planta: folga até móvel e parede, custo por classe de corpo e visada (ARQUITETURA 7).
import { OBSTACULOS, LOJA, PORTA_ESTOQUE } from '../../contratos/planta.js';

export const LADO = .1, X0 = -7, Z0 = -1.4, NX = 231, NZ = 188, N = NX * NZ;
export const iDe = x => Math.floor((x - X0) / LADO + .5);
export const jDe = z => Math.floor((z - Z0) / LADO + .5);
export const xDe = i => X0 + i * LADO;
export const zDe = j => Z0 + j * LADO;
export function celula(x, z) {
  const i = iDe(x), j = jDe(z);
  return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i;
}

/** Quanto do lado de fora se anda: calçada e um passo de rua. Atrás da porta do estoque, um quartinho. */
const RUA = { z0: -1.25 }, ESTOQUE = { x0: .2, x1: 2.3, z1: 17.2 };

// Paredes viram caixas, para valerem na mesma conta dos móveis.
const PAREDES = [
  [-20, 0, 0, 18], [LOJA.largura, 30, 0, 18],
  [-1, PORTA_ESTOQUE.x0, LOJA.fundo, LOJA.fundo + .12], [PORTA_ESTOQUE.x1, 10, LOJA.fundo, LOJA.fundo + .12],
  [-1, ESTOQUE.x0, LOJA.fundo, 18], [ESTOQUE.x1, 10, LOJA.fundo, 18], [-1, 10, ESTOQUE.z1, 18],
].map(([x0, x1, z0, z1]) => ({ movel: 'parede', x0, x1, z0, z1, r: 0, altura: 3.3, so: null }));

/** Tudo o que é duro e fixo. A corrente (so 'presa') fica de fora: é ligada e desligada em rota.js e aqui em `corrente`. */
const FIXOS = [...PAREDES, ...OBSTACULOS.filter(o => o.so !== 'presa')];
const CORRENTE = OBSTACULOS.filter(o => o.so === 'presa');

const ate = (o, x, z) => {
  const dx = x < o.x0 ? o.x0 - x : x > o.x1 ? x - o.x1 : 0, dz = z < o.z0 ? o.z0 - z : z > o.z1 ? z - o.z1 : 0;
  return Math.sqrt(dx * dx + dz * dz) - o.r;
};

// Baldes de 0,5 m com os obstáculos a menos de 0,6 m: a conta exata de parede olha só 2 ou 3 caixas.
const B = .5, BX = 48, BZ = 40, baldes = Array.from({ length: BX * BZ }, () => /** @type {any[]} */ ([]));
for (let j = 0; j < BZ; j++) for (let i = 0; i < BX; i++) {
  const x = X0 + (i + .5) * B, z = Z0 + (j + .5) * B;
  for (const o of FIXOS) if (ate(o, x, z) < .6 + .36) baldes[j * BX + i].push(o);
}
const NADA = [];
const balde = (x, z) => { const i = Math.floor((x - X0) / B), j = Math.floor((z - Z0) / B); return i < 0 || j < 0 || i >= BX || j >= BZ ? NADA : baldes[j * BX + i]; };

/** Folga exata do ponto até o obstáculo mais perto (até 0,6 m). cliente: o banco da Vitoria conta. */
export function folga(x, z, cliente = true) {
  let m = .6;
  const l = balde(x, z);
  for (let k = 0; k < l.length; k++) { if (l[k].so === 'cliente' && !cliente) continue; const d = ate(l[k], x, z); if (d < m) m = d; }
  return z < RUA.z0 ? Math.min(m, z - RUA.z0) : m;
}
/** Empurra (x, z) para fora de móvel e parede; escreve em `saida`. */
export function tiraDaParede(x, z, raio, cliente, saida) {
  for (let volta = 0; volta < 3; volta++) {
    const l = balde(x, z);
    let mexeu = false;
    for (let k = 0; k < l.length; k++) {
      const o = l[k];
      if (o.so === 'cliente' && !cliente) continue;
      const px = x < o.x0 ? o.x0 : x > o.x1 ? o.x1 : x, pz = z < o.z0 ? o.z0 : z > o.z1 ? o.z1 : z, dx = x - px, dz = z - pz, q = dx * dx + dz * dz, r = raio + o.r;
      if (q >= r * r) continue;
      mexeu = true;
      if (q > 1e-9) { const d = Math.sqrt(q); x = px + dx / d * r; z = pz + dz / d * r; }
      else {                                            // centro dentro do móvel: sai pela face mais perto
        const e = x - o.x0, f = o.x1 - x, g = z - o.z0, h = o.z1 - z, m = Math.min(e, f, g, h);
        if (m === e) x = o.x0 - r; else if (m === f) x = o.x1 + r; else if (m === g) z = o.z0 - r; else z = o.z1 + r;
      }
    }
    if (!mexeu) break;
  }
  if (z < RUA.z0) z = RUA.z0;
  saida.x = x; saida.z = z;
  return saida;
}

/** Classes de corpo. Cliente (e as meninas) não entra atrás de balcão nem no estoque; a Kethelyn é magra e passa no vão de 45 cm.
 * @type {Record<string, {raio:number, cliente:boolean}>} */
export const CLASSES = { cliente: { raio: .265, cliente: true }, equipe: { raio: .265, cliente: false }, magra: { raio: .19, cliente: false } };

/** Onde só a equipe anda: [x0, x1, z0, z1]. */
const DA_EQUIPE = [[0, 9, 14.22, 18], [0, 1, .9, 3.2], [2.33, 3, .9, 3.2]];
const dentroDe = (l, x, z) => { for (const [x0, x1, z0, z1] of l) if (x > x0 && x < x1 && z > z0 && z < z1) return true; return false; };
/** Corredor dos caixas: é para quem paga, não para atalho. */
const DE_QUEM_PAGA = [[1.55, 2.4, .2, 3.3], [3.55, 4.75, .2, 3.3]];
/** Em frente à vitrine a fila é estreita: quem chega entra pela ponta de trás (X pequeno) e quem sai segue em frente. */
export const MAO_UNICA = { x0: 4.2, x1: 6.45, z0: 13.36, z1: 14.2, custo: 1.6 };

/** custo[classe][celula]: 0 = não passa; 1 = livre; mais = evita. */
export const CUSTO = /** @type {Record<string, Float32Array>} */ ({});
export const DUTO = new Uint8Array(N);          // 1 = faixa de mão única
for (const nome in CLASSES) {
  const { raio, cliente } = CLASSES[nome], c = CUSTO[nome] = new Float32Array(N);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = xDe(i), z = zDe(j), k = j * NX + i, f = folga(x, z, cliente);
    if (f < raio - 1e-6 || z < RUA.z0 + .1 || cliente && dentroDe(DA_EQUIPE, x, z)) continue;
    let v = 1;
    if (f < .4) v += (.4 - f) * 4;
    if (cliente && dentroDe(DE_QUEM_PAGA, x, z)) v += 2;
    if (z < 0 && (x < -.2 || x > 9.2) && z < -1.05) v += 2;
    c[k] = v;
    if (cliente && x > MAO_UNICA.x0 && x < MAO_UNICA.x1 && z > MAO_UNICA.z0 && z < MAO_UNICA.z1) DUTO[k] = 1;
  }
}
/** Células que a corrente presa fecha. */
export const DA_CORRENTE = [];
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) for (const o of CORRENTE) if (ate(o, xDe(i), zDe(j)) < .2) DA_CORRENTE.push(j * NX + i);
export const barraCorrente = (x, z) => { for (const o of CORRENTE) if (ate(o, x, z) < .2) return true; return false; };

/** Visada em linha reta: só tampa móvel com topo na altura pedida ou acima. */
export function visada(a, b, altura = 1.3) {
  const dx = b.x - a.x, dz = b.z - a.z;
  for (let k = 0; k < FIXOS.length; k++) {
    const o = FIXOS[k];
    if (o.altura < altura || o.r) continue;
    let t0 = 0, t1 = 1;
    if (dx > -1e-9 && dx < 1e-9) { if (a.x < o.x0 || a.x > o.x1) continue; }
    else { let p = (o.x0 - a.x) / dx, q = (o.x1 - a.x) / dx; if (p > q) { const s = p; p = q; q = s; } if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) continue; }
    if (dz > -1e-9 && dz < 1e-9) { if (a.z < o.z0 || a.z > o.z1) continue; }
    else { let p = (o.z0 - a.z) / dz, q = (o.z1 - a.z) / dz; if (p > q) { const s = p; p = q; q = s; } if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) continue; }
    // pessoa encostada no próprio balcão não tampa a si mesma: só vale se atravessa um pedaço de verdade
    if ((t1 - t0) * Math.sqrt(dx * dx + dz * dz) > .06) return false;
  }
  return true;
}
