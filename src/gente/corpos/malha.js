// Do .glb para malha de jogo: metros, cor linear com o canal da pele no alfa, brilho por ponto, um esqueleto por pessoa.
import * as THREE from 'three';

/** Canal gravado no alfa da cor (K/15) por tools/blender/gente/base.py. */
export const CANAL = { PANO: 0, PELE: 1, CIMA: 2, BAIXO: 3, SAPATO: 4, CABELO: 5, OLHO: 6, LISO: 7, ACESS: 8, SOBR: 9 };
/** Rugosidade por canal (ARTE 12). */
const RUG = [.8, .48, .82, .78, .6, .46, .16, .34, .7, .6];

const LINEAR = new Float32Array(1025);
for (let i = 0; i < 1025; i++) { const c = i / 1024; LINEAR[i] = c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }
/** sRGB 0..1 -> linear, por tabela */
export const linear = v => LINEAR[v <= 0 ? 0 : v >= 1 ? 1024 : (v * 1024 + .5) | 0];
/** '#RRGGBB' -> [r, g, b] em sRGB 0..1 */
export const hexa = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

const v = new THREE.Vector3(), m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3();

/** @typedef {{n:number, pos:Float32Array, nor:Float32Array, uv:Float32Array, cor:Float32Array, canal:Uint8Array, osso:Uint8Array, peso:Float32Array, indice:Uint32Array, morphs:Record<string,Float32Array>}} Bruta
 *  Malha solta em metros, na pose de repouso; morphs são deslocamentos. */
/** @typedef {{malhas:Record<string,Bruta>, ossos:{nome:string, pai:number, pos:THREE.Vector3, giro:THREE.Quaternion, mundo:THREE.Matrix4}[]}} Arquivo */

/** @param {any} gltf o que recursos.pega devolve @returns {Arquivo} */
export function abre(gltf) {
  /** @type {THREE.SkinnedMesh[]} */ const lista = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => { if (/** @type {any} */ (o).isSkinnedMesh) lista.push(/** @type {any} */ (o)); });
  const base = lista[0].skeleton.bones, ordem = new Map(base.map((b, i) => [b.name, i]));
  const ossos = base.map(b => ({ nome: b.name, pai: b.parent && ordem.has(b.parent.name) ? ordem.get(b.parent.name) : -1, pos: b.position.clone(), giro: b.quaternion.clone(), mundo: b.matrixWorld.clone() }));
  /** @type {Record<string,Bruta>} */ const malhas = {};
  for (const m of lista) {
    // a compactação guarda os pontos noutra escala e desconta no esqueleto: em repouso, osso x inversa devolve metros
    const s = m.skeleton, troca = s.bones.map(b => /** @type {number} */ (ordem.get(b.name)));
    malhas[m.name] = solta(m, m4.multiplyMatrices(s.bones[0].matrixWorld, s.boneInverses[0]), troca);
  }
  return { malhas, ossos };
}

/** @param {THREE.SkinnedMesh} m @param {THREE.Matrix4} paraMetros @param {number[]} troca @returns {Bruta} */
function solta(m, paraMetros, troca) {
  const g = m.geometry, a = g.attributes, n = a.position.count;
  const b = { n, pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), uv: new Float32Array(n * 2), cor: new Float32Array(n * 3), canal: new Uint8Array(n), osso: new Uint8Array(n * 4), peso: new Float32Array(n * 4),
    indice: Uint32Array.from(/** @type {THREE.BufferAttribute} */ (g.index).array), morphs: /** @type {Record<string,Float32Array>} */ ({}) };
  n3.getNormalMatrix(paraMetros);
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(a.position, i).applyMatrix4(paraMetros).toArray(b.pos, i * 3);
    v.fromBufferAttribute(a.normal, i).applyMatrix3(n3).normalize().toArray(b.nor, i * 3);
    if (a.uv) { b.uv[i * 2] = a.uv.getX(i); b.uv[i * 2 + 1] = a.uv.getY(i); }
    b.cor[i * 3] = a.color.getX(i); b.cor[i * 3 + 1] = a.color.getY(i); b.cor[i * 3 + 2] = a.color.getZ(i);
    b.canal[i] = Math.round(a.color.getW(i) * 15);
    let soma = 0;
    for (let q = 0; q < 4; q++) { const w = a.skinWeight.getComponent(i, q); b.osso[i * 4 + q] = troca[a.skinIndex.getComponent(i, q)]; b.peso[i * 4 + q] = w; soma += w; }
    for (let q = 0; q < 4; q++) b.peso[i * 4 + q] /= soma || 1;
  }
  const nomes = m.morphTargetDictionary || {}, e = paraMetros.elements;
  for (const nome in nomes) {
    const t = g.morphAttributes.position[nomes[nome]], d = new Float32Array(n * 3), rel = g.morphTargetsRelative;
    for (let i = 0; i < n; i++) {
      let x = t.getX(i), y = t.getY(i), z = t.getZ(i);
      if (!rel) { x -= a.position.getX(i); y -= a.position.getY(i); z -= a.position.getZ(i); }
      d[i * 3] = e[0] * x + e[4] * y + e[8] * z; d[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z; d[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z;
    }
    b.morphs[nome] = d;
  }
  return b;
}

/** Junta malhas soltas numa geometria só. tinta(canal, saida) troca a cor sorteada: devolve false para manter a do arquivo, true para multiplicar por saida (sRGB).
 * @param {Bruta[]} partes @param {string[]} [morphs] @param {(canal:number, saida:number[])=>boolean} [tinta] */
export function geometria(partes, morphs = [], tinta) {
  const n = partes.reduce((s, p) => s + p.n, 0), ni = partes.reduce((s, p) => s + p.indice.length, 0);
  const pos = new Float32Array(n * 3), nor = new Int16Array(n * 3), uv = new Uint16Array(n * 2), cor = new Uint16Array(n * 4), rug = new Uint8Array(n), osso = new Uint8Array(n * 4), peso = new Uint16Array(n * 4);
  const ind = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), alvos = morphs.map(() => new Float32Array(n * 3)), t = [1, 1, 1];
  let o = 0, k = 0;
  for (const p of partes) {
    pos.set(p.pos, o * 3); osso.set(p.osso, o * 4);
    for (let i = 0; i < p.n * 3; i++) nor[o * 3 + i] = Math.round(p.nor[i] * 32767);
    for (let i = 0; i < p.n * 2; i++) uv[o * 2 + i] = Math.round(Math.min(1, Math.max(0, p.uv[i])) * 65535);
    for (let i = 0; i < p.n * 4; i++) peso[o * 4 + i] = Math.round(p.peso[i] * 65535);
    for (let i = 0; i < p.n; i++) {
      const c = p.canal[i], j = (o + i) * 4, usa = tinta ? tinta(c, t) : false;
      for (let q = 0; q < 3; q++) cor[j + q] = Math.round(linear(p.cor[i * 3 + q]) * (usa ? linear(t[q]) : 1) * 65535);
      cor[j + 3] = c === CANAL.PELE ? 65535 : 0;
      rug[o + i] = Math.round((RUG[c] ?? .8) * 255);
    }
    for (let i = 0; i < p.indice.length; i++) ind[k + i] = p.indice[i] + o;
    morphs.forEach((m, q) => { const d = p.morphs[m]; if (d) alvos[q].set(d, o * 3); });
    o += p.n; k += p.indice.length;
  }
  const g = new THREE.BufferGeometry(), poe = (nome, dados, itens, norma = false) => g.setAttribute(nome, new THREE.BufferAttribute(dados, itens, norma));
  poe('position', pos, 3); poe('normal', nor, 3, true); poe('uv', uv, 2, true); poe('color', cor, 4, true); poe('rug', rug, 1, true); poe('skinIndex', osso, 4); poe('skinWeight', peso, 4, true);
  g.setIndex(new THREE.BufferAttribute(ind, 1));
  if (morphs.length) { g.morphTargetsRelative = true; g.morphAttributes.position = alvos.map((d, q) => { const a = new THREE.BufferAttribute(d, 3); a.name = morphs[q]; return a; }); }
  g.computeBoundingSphere();
  return g;
}

/** Um esqueleto novo, em repouso. desloca(i, pos, mundo) pode mexer na posição local dos ossos antes de fechar.
 * @param {Arquivo['ossos']} ossos @param {(i:number, pos:THREE.Vector3)=>void} [desloca] */
export function esqueleto(ossos, desloca) {
  const bs = ossos.map((o, i) => { const b = new THREE.Bone(); b.name = o.nome; b.position.copy(o.pos); b.quaternion.copy(o.giro); if (desloca) desloca(i, b.position); return b; });
  ossos.forEach((o, i) => { if (o.pai >= 0) bs[o.pai].add(bs[i]); });
  const raiz = /** @type {THREE.Bone} */ (bs.find((_, i) => ossos[i].pai < 0));
  raiz.updateMatrixWorld(true);
  return { raiz, esqueleto: new THREE.Skeleton(bs) };
}

/** @param {THREE.BufferGeometry} g @param {THREE.Material} mat @param {THREE.Skeleton} esq @param {string} nome @param {string[]} [morphs] */
export function vestida(g, mat, esq, nome, morphs = []) {
  const m = new THREE.SkinnedMesh(g, mat);
  m.name = nome;
  m.bind(esq, new THREE.Matrix4());
  if (morphs.length) { m.morphTargetDictionary = Object.fromEntries(morphs.map((n, i) => [n, i])); m.morphTargetInfluences = morphs.map(() => 0); }
  m.frustumCulled = false;       // quem corta por pessoa é a camada de cima, que sabe a pose
  return m;
}
