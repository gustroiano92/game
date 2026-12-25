// Contas de enquadramento: para onde a câmera vai em cada situação (GDD 4 e Anexo B). Só números na planta, sem Three.
/** @import {Posto} from '../contratos/tipos.js' */
import { CAMERAS, GERAL, PERTO, PORTA_ATE_Z, quantoDeitado } from '../contratos/cameras.js';
import { limita, interpola, suave } from '../comum/mat.js';

/** Onde a lente está e para onde olha. X, Y, Z na planta; rumo 0 = fundo; inclina = quanto olha para baixo, em rad; campo vertical em graus; rola em rad.
 * @typedef {{x:number, y:number, z:number, rumo:number, inclina:number, campo:number, rola:number}} Pose */

/** @returns {Pose} */
export const novaPose = () => ({ x: 0, y: 0, z: 0, rumo: 0, inclina: 0, campo: 46, rola: 0 });
/** @param {Pose} d @param {Pose} o */
export function copiaPose(d, o) { d.x = o.x; d.y = o.y; d.z = o.z; d.rumo = o.rumo; d.inclina = o.inclina; d.campo = o.campo; d.rola = o.rola; return d; }

/** Vira a pose para um ponto. @param {Pose} s */
export function olhaPara(s, mx, my, mz) {
  const dx = mx - s.x, dy = my - s.y, dz = mz - s.z;
  s.rumo = Math.atan2(dx, dz); s.inclina = Math.atan2(-dy, Math.hypot(dx, dz) || 1e-6);
  return s;
}

/** Câmera fixa do Anexo B, já na proporção da tela. @param {string} nome @param {number} proporcao @param {Pose} s */
export function poseFixa(nome, proporcao, s) {
  const { emPe: a, deitado: b } = CAMERAS[nome], k = quantoDeitado(proporcao);
  s.x = interpola(a.p[0], b.p[0], k); s.y = interpola(a.p[1], b.p[1], k); s.z = interpola(a.p[2], b.p[2], k);
  olhaPara(s, interpola(a.m[0], b.m[0], k), interpola(a.m[1], b.m[1], k), interpola(a.m[2], b.m[2], k));
  s.campo = interpola(a.campo, b.campo, k); s.rola = 0;
  // mais estreito que 390 x 844 (celular comprido): abre o campo para não cortar os lados
  if (proporcao < .44) s.campo = Math.atan(Math.tan(s.campo * Math.PI / 360) * .44 / proporcao) * 360 / Math.PI;
  return s;
}

/** Quanto a visão geral chega mais perto do que o encaixe inteiro. Em pé a loja sobra em cima e embaixo e as pessoas ficam pequenas:
 * chega perto e o resto se arrasta (DIRETOR 4). */
const PERTO_GERAL = { emPe: 1.32, deitado: 1.06 };
/** Altura em px que uma pessoa precisa ter na visão geral para se ler o humor dela. */
const PESSOA_PX = 52;

/** Tudo que só depende da tela na visão geral; recalculado em tamanho().
 * @typedef {{base:Pose, dist:number, meioX:number, meioZ:number, mPorPx:number, mPorPxZ:number, escalaFigura:number}} EncaixeGeral */

/** @param {number} proporcao @param {number} alto px @returns {EncaixeGeral} */
export function encaixeGeral(proporcao, alto) {
  const k = quantoDeitado(proporcao), giro = interpola(GERAL.emPe.giro, GERAL.deitado.giro, k), i = interpola(GERAL.emPe.inclinacao, GERAL.deitado.inclinacao, k), campo = GERAL.emPe.campo;
  const f = [-Math.sin(giro) * Math.cos(i), -Math.sin(i), Math.cos(giro) * Math.cos(i)], d = [Math.cos(giro), 0, Math.sin(giro)];
  const c = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]];   // para cima da tela
  const meia = Math.tan(campo * Math.PI / 360), cabe = 1 - 2 * GERAL.margem, tv = meia * cabe, th = tv * proporcao;
  const em = (p, e) => p[0] * e[0] + p[1] * e[1] + p[2] * e[2];
  // no eixo u: |u - cu| <= (w - cw) * t para todo ponto; cada par de limites dá a profundidade máxima da lente e o centro
  const eixo = (e, t) => { let a = -Infinity, b = -Infinity; for (const p of GERAL.encaixa) { const u = em(p, e), w = em(p, f); a = Math.max(a, u - t * w); b = Math.max(b, -u - t * w); } return { fundo: -(a + b) / (2 * t), centro: (a - b) / 2 }; };
  const h = eixo(d, th), v = eixo(c, tv), w = Math.min(h.fundo, v.fundo);
  // meio do chão: serve de alvo e de distância
  const meio = [4.5, 0, 7.4], mu = em(meio, d), mv = em(meio, c), mw = em(meio, f), inteira = mw - w, zoom = interpola(PERTO_GERAL.emPe, PERTO_GERAL.deitado, k), dist = inteira / zoom;
  // chegando perto, o centro escorrega do encaixe para o meio do chão; em pé desce um pouco, porque o alto da tela é da interface
  const cu = mu + (h.centro - mu) / zoom, cv = mv + (v.centro - mv) / zoom + interpola(.9, 0, k), cw = mw - dist;
  const base = novaPose();
  [base.x, base.y, base.z] = [0, 1, 2].map(n => d[n] * cu + c[n] * cv + f[n] * cw);
  base.rumo = -giro; base.inclina = i; base.campo = campo;
  const px = alto / (2 * meia * dist), sobra = 1 - 1 / zoom;
  // a metade visível em x encolhe com o zoom; o que saiu é o que se pode arrastar, e mais um respiro
  return {
    base, dist, meioX: 4.6 * sobra + .25, meioZ: 8 * sobra * .55 + .3, mPorPx: 1 / px, mPorPxZ: 1 / (px * Math.sin(i)),
    escalaFigura: limita(PESSOA_PX / (1.65 * Math.cos(i) * px), 1, GERAL.escalaFigura),
  };
}

/** Visão geral deslocada pelo arrasto, em m na planta. @param {EncaixeGeral} g @param {Pose} s */
export function poseGeral(g, ax, az, s) { copiaPose(s, g.base); s.x += ax; s.z += az; return s; }

/** De perto, chegando pelo lado da rua e girando em volta da pessoa. @param {Pose} s @param {number} altura da pessoa, m */
export function posePerto(x, z, altura, giro, proporcao, s) {
  const baixo = limita(altura / 1.65, .55, 1.1), k = suave((proporcao - .7) / .6), d = PERTO.dist * interpola(1, baixo, .5);
  s.x = x + Math.sin(giro) * d; s.y = PERTO.altura * interpola(1, baixo, .7); s.z = z - Math.cos(giro) * d;
  olhaPara(s, x, PERTO.mira * baixo, z);
  s.campo = interpola(PERTO.campo.emPe, PERTO.campo.deitado, k); s.rola = 0;
  return s;
}

/** Capa que chega perto conforme a porta sobe. @param {Pose} s */
export function posePorta(proporcao, curso, s) {
  poseFixa('capa', proporcao, s);
  const e = suave(curso), mx = 4.9, mz = 0;
  s.z = interpola(s.z, PORTA_ATE_Z, e);
  return olhaPara(s, mx, interpola(1.9, 1.55, e), mz);
}

/** Passeio da abertura (GDD 2): a câmera entra, passa pela equipe e sobe. Cada ponto: segundo, lente e mira na planta.
 * Os corredores e a altura desviam do freezer, do poste e das gôndolas. */
const PASSEIO = [
  { t: 0,   p: [4.7, 1.65, -5.6],  m: [4.4, 1.5, 0],      campo: 46 },
  { t: 1.1, p: [4.35, 1.6, -1.5],  m: [2.9, 1.42, 2],     campo: 46 },
  { t: 2.1, p: [4.2, 1.58, .9],    m: [2.6, 1.42, 2.05],  campo: 42 },   // Vitoria
  { t: 3,   p: [4.1, 1.72, 3.1],   m: [.95, 1.35, 2.7],   campo: 44 },   // Kethelyn
  { t: 3.9, p: [3.72, 1.85, 6.2],  m: [4.1, 1.4, 11.5],   campo: 50 },
  { t: 4.9, p: [4.3, 1.8, 10.6],   m: [6, 1.42, 15.3],    campo: 44 },   // Rachel
  { t: 5.9, p: [4.6, 2.3, 10.9],   m: [6.1, 1.35, 15.3],  campo: 40 },
];
export const PASSEIO_DUR = PASSEIO[PASSEIO.length - 1].t;
const catmull = (a, b, c, d, k) => .5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k);

/** @param {number} t s desde que a porta acabou de subir @param {Pose} s */
export function posePasseio(t, proporcao, s) {
  const n = PASSEIO.length;
  t = limita(t, 0, PASSEIO_DUR);
  let i = 0; while (i < n - 2 && PASSEIO[i + 1].t <= t) i++;
  const a = PASSEIO[Math.max(0, i - 1)], b = PASSEIO[i], c = PASSEIO[i + 1], d = PASSEIO[Math.min(n - 1, i + 2)], k = (t - b.t) / (c.t - b.t);
  const v = (q, j) => catmull(a[q][j], b[q][j], c[q][j], d[q][j], k);
  s.x = v('p', 0); s.y = v('p', 1); s.z = v('p', 2); s.rola = 0;
  olhaPara(s, v('m', 0), v('m', 1), v('m', 2));
  s.campo = catmull(a.campo, b.campo, c.campo, d.campo, k) * (proporcao > 1 ? .82 : 1);
  return s;
}

/** No troco a lente se debruça sobre a gaveta: as peças têm de caber no dedo. @param {Posto} posto @param {Pose} s */
export function debrucaNaGaveta(posto, k, proporcao, s) {
  if (k <= 0) return s;
  const x = posto === 'caixa2' ? 1.28 : 3.28, l = quantoDeitado(proporcao);
  const ax = s.x, ay = s.y, az = s.z, r = s.rumo, inc = s.inclina, campo = s.campo;
  s.x = x; s.y = interpola(1.98, 1.72, l); s.z = interpola(-1.32, -1.12, l);
  olhaPara(s, x + .06, interpola(1.06, 1, l), 1.15);
  s.x = interpola(ax, s.x, k); s.y = interpola(ay, s.y, k); s.z = interpola(az, s.z, k);
  s.rumo = interpola(r, s.rumo, k); s.inclina = interpola(inc, s.inclina, k); s.campo = campo;
  return s;
}
