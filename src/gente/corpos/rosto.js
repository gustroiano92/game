// Expressões: receita de EXPRESSOES (contratos/nomes.js) -> pesos dos morphs, no LOD 0 e no LOD 1. Olho gira por osso.
import * as THREE from 'three';
import { EXPRESSOES, MORPHS, MORPHS_LOD1, VITORIA_NAO, VITORIA_SORRI } from '../../contratos/nomes.js';

/** Limites do globo (ARTE 5.3). */
const LADO = 28 * Math.PI / 180, ALTO = 20 * Math.PI / 180;
const ei = new THREE.Euler(), qi = new THREE.Quaternion();

/** @param {string} id @param {{rosto:THREE.SkinnedMesh, lod1:THREE.SkinnedMesh|null, ossos:Record<string,THREE.Bone>, padrao:string}} o */
export function criaRosto(id, { rosto, lod1, ossos, padrao }) {
  const p = Object.fromEntries(MORPHS.map(n => [n, 0])), fala = { abre: 0, bico: 0 }, pisca = { L: 0, R: 0 }, quieto = { L: ossos.olho_L.quaternion.clone(), R: ossos.olho_R.quaternion.clone() };
  const receita = nome => {
    if (id === 'vitoria' && VITORIA_NAO.includes(nome)) { anota(`Vitoria não faz cara de "${nome}"`); return EXPRESSOES.emburrada.m; }
    const e = EXPRESSOES[nome];
    if (!e) { anota(`expressão desconhecida: "${nome}"`); return EXPRESSOES[padrao].m; }
    return e.m;
  };
  function aplica() {
    if (id === 'vitoria' && p.sorri > VITORIA_SORRI) p.sorri = VITORIA_SORRI;
    const L = Math.max(pisca.L, p.pisca_L), R = Math.max(pisca.R, p.pisca_R), meio = 1 - Math.max(L, R), abre = Math.max(p.abre, fala.abre), w = /** @type {number[]} */ (rosto.morphTargetInfluences), d = /** @type {Record<string,number>} */ (rosto.morphTargetDictionary);
    for (const n of MORPHS) w[d[n]] = p[n];
    // pálpebra a meio, arregalada ou brava em cima de olho fechado passaria da linha de baixo
    w[d.pisca_L] = L; w[d.pisca_R] = R; w[d.pal] = p.pal * meio; w[d.arreg] = p.arreg * meio; w[d.palinf] = p.palinf * meio; w[d.brava] = p.brava * (.4 + .6 * meio);
    w[d.abre] = abre; w[d.bico] = Math.max(p.bico, fala.bico);
    if (lod1) {
      const u = /** @type {number[]} */ (lod1.morphTargetInfluences), k = /** @type {Record<string,number>} */ (lod1.morphTargetDictionary);
      for (const n of MORPHS_LOD1) u[k[n]] = n === 'pisca' ? Math.max((L + R) / 2, p.pal * .62 * meio) : n === 'abre' ? abre : p[n];
      u[k.brava] = Math.max(p.brava, 0) - p.triste * .55;
    }
  }
  const poe = (a, b, k) => { for (const n of MORPHS) p[n] = (a[n] || 0) * (1 - k) + (b[n] || 0) * k; aplica(); };
  return {
    /** força 0 = cara padrão da pessoa, 1 = a receita inteira. @param {string} nome @param {number} forca */
    expressao(nome, forca = 1) { poe(EXPRESSOES[padrao].m, receita(nome), forca); },
    /** passa de uma expressão para outra. @param {string} de @param {string} para @param {number} k 0..1 */
    mistura(de, para, k) { poe(receita(de), receita(para), k); },
    /** @param {number} l @param {number} r 0 aberto, 1 fechado; por cima da expressão */
    pisca(l, r = l) { pisca.L = l; pisca.R = r; aplica(); },
    /** boca do murmúrio; vale a maior entre ela e a da expressão. @param {number} abre @param {number} bico */
    fala(abre, bico = 0) { fala.abre = abre; fala.bico = bico; aplica(); },
    /** @param {number} lado -1..1, + = direita da pessoa @param {number} alto -1..1, + = cima */
    olhar(lado, alto) {
      // o osso do olho aponta para a frente (+Y do osso) com +Z para cima: girar em Z leva para os lados, em X para cima
      qi.setFromEuler(ei.set(alto * ALTO, 0, -lado * LADO));
      ossos.olho_L.quaternion.copy(quieto.L).multiply(qi); ossos.olho_R.quaternion.copy(quieto.R).multiply(qi);
    },
    pesos: p,
  };
}

function anota(texto) {
  const j = /** @type {any} */ (globalThis).__jogo;
  if (j && j.erros && !j.erros.includes(texto)) j.erros.push(texto);
}
