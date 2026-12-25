// Câmeras (GDD 4 e Anexo B), direção da luz de gente (ARTE 16.2) e o que cada uma enxerga (GDD 4.4). Sem Three.
// p = posição e m = mira em [X, Y, Z] da planta; campo = vertical, em graus.
/** @import {Posto, Zona} from './tipos.js' */

/** Proporções (largura / altura) em que o Anexo B foi conferido. No meio, interpola; acima da deitada, mantém o campo vertical. */
export const PROPORCAO = { emPe: 390 / 844, deitado: 844 / 390 };

/** ladoLuz: -1 ou +1 no X da planta: a luz vem do lado contrário ao de quem trabalha no posto.
 * @typedef {{p:number[], m:number[], campo:number}} Quadrinho
 * @type {Record<string, {emPe:Quadrinho, deitado:Quadrinho, ladoLuz:-1|1}>} */
export const CAMERAS = {
  padaria:      { emPe: { p: [5.62, 2.25, 18.6], m: [5.55, 1.12, 13], campo: 46 }, deitado: { p: [5.7, 2.15, 17.6], m: [5.6, 1.15, 13], campo: 36 }, ladoLuz: -1 },
  frios:        { emPe: { p: [8.02, 2, 18.6], m: [7.95, 1.08, 13], campo: 46 },    deitado: { p: [8.05, 1.98, 17.6], m: [7.75, 1.12, 13], campo: 36 }, ladoLuz: 1 },
  caixa1:       { emPe: { p: [3.35, 2.45, -2.9], m: [3.42, 1, 3.4], campo: 46 },   deitado: { p: [3.35, 2.3, -1.5], m: [3.75, 1, 3.4], campo: 36 }, ladoLuz: 1 },
  caixa2:       { emPe: { p: [1.28, 2.45, -2.9], m: [1.38, 1, 3.4], campo: 46 },   deitado: { p: [1.25, 2.3, -1.5], m: [1.75, 1, 3.4], campo: 36 }, ladoLuz: 1 },
  capa:         { emPe: { p: [4.9, 1.7, -10], m: [4.9, 1.9, 0], campo: 46 },       deitado: { p: [4.5, 1.7, -9.5], m: [4.9, 1.9, 0], campo: 46 }, ladoLuz: 1 },
  ruaJanelas:   { emPe: { p: [4.5, 1.7, -.6], m: [4.5, 1.85, -9], campo: 68 },     deitado: { p: [4.5, 1.7, -.6], m: [4.5, 1.85, -9], campo: 40 }, ladoLuz: 1 },
  ruaEquipe:    { emPe: { p: [4.2, 1.5, -7.8], m: [4.2, .95, -1.3], campo: 46 },   deitado: { p: [4.2, 1.5, -7.8], m: [4.2, .95, -1.3], campo: 26 }, ladoLuz: 1 },
  liviaLevar:   { emPe: { p: [4.78, 1.55, .9], m: [4.78, .95, 5.7], campo: 46 },   deitado: { p: [4.78, 1.55, .9], m: [4.78, .95, 5.7], campo: 30 }, ladoLuz: 1 },
  liviaCecilia: { emPe: { p: [6.8, 3.2, -8], m: [6.8, .9, 4], campo: 46 },         deitado: { p: [6.8, 2.6, -5], m: [6.8, .9, 4], campo: 34 }, ladoLuz: 1 },
};

/** Visão geral: a distância é a que enquadra `encaixa` com a margem. giro positivo = a câmera fica do lado de X grande e olha
 * um pouco para X pequeno (rumo = -giro); inclinacao = quanto olha para baixo, em rad. `encaixa` é o contorno do jogo atual. */
export const GERAL = {
  emPe: { giro: .2, inclinacao: .98, campo: 32 }, deitado: { giro: .3, inclinacao: .66, campo: 32 }, margem: .04, ladoLuz: 1,
  encaixa: [[0, 2.3, 0], [0, 2.2, 16], [9, 2.2, 16], [9, 0, 16], [0, 0, -1], [9, 0, -1.6], [9.1, 1.3, 5.7]],
  escalaFigura: 1.5,
};
/** De perto: a dist metros da pessoa, chegando pelo lado da rua. */
export const PERTO = { dist: 2.6, altura: 1.45, mira: 1.05, campo: { emPe: 40, deitado: 32 }, ladoLuz: 1 };
/** PORTA usa a câmera da capa; ao arrastar a porta, aproxima até este Z. */
export const PORTA_ATE_Z = -6;
/** Câmera do poste, para o replay: fixa, gira até quem escondeu. */
export const POSTE = { p: [5.1, 2.6, 2.8], dur: 6, ladoLuz: 1 };

/** Tempos em s e ângulos em graus (GDD 20 e 4). */
export const VIAGEM = { mergulho: .45, salto: .5, volta: .35, perto: .5, livia: 1.2, calma: .2, voltaSozinha: 2.5, voltaAteDia: 3, espia: 25, aproxima: .05 };
/** Tempo lento, só no puxão certo. */
export const LENTO = { escala: .35, dur: .6 };

/** @param {number} proporcao @returns {number} 0 em pé, 1 deitado */
export const quantoDeitado = proporcao => Math.min(1, Math.max(0, (proporcao - PROPORCAO.emPe) / (PROPORCAO.deitado - PROPORCAO.emPe)));

/** Nome em CAMERAS para um destino; null para GERAL, PERTO e POSTE, que se calculam.
 * @param {{modo:string, posto?:Posto|null, quadro?:string|null}} d */
export function nomeDaCamera(d) {
  if (d.modo === 'POSTO') return d.posto || null;
  if (d.modo === 'CAPA' || d.modo === 'PORTA') return 'capa';
  if (d.modo === 'RUA') return d.quadro === 'equipe' ? 'ruaEquipe' : 'ruaJanelas';
  if (d.modo === 'LIVIA') return d.posto || (d.quadro === 'cecilia' ? 'liviaCecilia' : 'liviaLevar');
  return null;
}

/** @param {string} nome @param {number} proporcao @returns {Quadrinho} */
export function cameraEm(nome, proporcao) {
  const { emPe: a, deitado: b } = CAMERAS[nome], k = quantoDeitado(proporcao), mix = (u, v) => u + (v - u) * k;
  return { p: a.p.map((v, i) => mix(v, b.p[i])), m: a.m.map((v, i) => mix(v, b.m[i])), campo: mix(a.campo, b.campo) };
}

/** Versor da pessoa para a luz principal, na planta [X, Y, Z]: 35° para o lado e 35° acima do eixo da câmera (ARTE 16.2).
 * @param {number[]} p @param {number[]} m @param {number} lado -1 ou 1, em X da planta */
export function luzDeGente(p, m, lado) {
  const dx = p[0] - m[0], dz = p[2] - m[2], plano = Math.hypot(dx, dz) || 1e-6, a35 = 35 * Math.PI / 180;
  // gira o caminho pessoa -> câmera para o lado pedido
  let melhor = null;
  for (const s of [-1, 1]) {
    const r = Math.atan2(dx, dz) + s * a35, x = Math.sin(r);
    if (!melhor || (x - melhor.x) * lado > 0) melhor = { x, z: Math.cos(r) };
  }
  const e = Math.min(80 * Math.PI / 180, Math.atan2(p[1] - m[1], plano) + a35);
  return [melhor.x * Math.cos(e), Math.sin(e), melhor.z * Math.cos(e)];
}

/** Zonas à vista (GDD 4.4). GERAL vê todas, sem detalhe. @type {Record<Posto, Zona[]>} */
export const VE = { caixa2: ['C1', 'FE'], caixa1: ['C2', 'FE', 'FD'], padaria: ['C3', 'T'], frios: ['C4', 'T'] };
const CORREDOR = ['C1', 'C2', 'C3', 'C4'];
/** @param {{modo:string, posto:Posto|null, espia:number}} olho @param {Zona|null} [daPessoa] zona de quem está sendo acompanhado
 * @returns {Zona[]} espia: -1 esquerda e 1 direita DA TELA; padaria e frios olham para a rua, então ali a direita é X menor */
export function zonasVistas(olho, daPessoa) {
  if (olho.modo === 'GERAL') return ['C1', 'C2', 'C3', 'C4', 'FE', 'FD', 'T', 'RUA'];
  if (olho.modo === 'PERTO') return daPessoa ? [daPessoa] : [];
  if (olho.modo !== 'POSTO' || !olho.posto) return [];
  const v = VE[olho.posto];
  if (!olho.espia) return v;
  const vira = olho.posto === 'padaria' || olho.posto === 'frios' ? -olho.espia : olho.espia;
  const viz = /** @type {Zona} */ (CORREDOR[CORREDOR.indexOf(v[0]) + vira]);
  return viz ? [...v, viz] : v;
}
