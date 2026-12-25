// Material comum dos objetos do primeiro plano: peças do postos.glb, telas pintadas, voos, montes instanciados e partículas.
/** @import {Recursos, FabricaMaterial} from '../contratos/tipos.js' */
/** @import {Mola} from '../camera/molas.js' */
import * as THREE from 'three';
import { limita } from '../comum/mat.js';

/** Material do arquivo -> fábrica única. O jogo troca os pintados (corte, mostrador, tela...) ao montar. */
const TINTAS = {
  pao: ['produto', { porVertice: true, rug: .5 }], inox: ['solido', { porVertice: true, rug: .34, metal: .75 }], lamina: ['solido', { porVertice: true, rug: .22, metal: .8 }],
  fosco: ['solido', { porVertice: true, rug: .72 }], laca: ['solido', { porVertice: true, rug: .3, verniz: .7 }], papel: ['solido', { porVertice: true, rug: .92, dupla: true }],
  madeira: ['solido', { porVertice: true, rug: .7 }], sacola: ['solido', { porVertice: true, rug: .85 }], vidro: ['vidro', { opacidade: .22 }], vidro_leitor: ['solido', { porVertice: true, rug: .12 }],
};
/** Tamanho virtual do monte de um InstancedMesh vazio: o desenho nunca some por culpa da caixa. */
const SEM_CORTE = m => { m.frustumCulled = false; return m; };

/** Malha comprimida -> números inteiros de volta a metros, sem a escala escondida no nó. @param {THREE.Mesh} m */
function aplaina(m) {
  const g = new THREE.BufferGeometry(), o = m.geometry, n3 = new THREE.Matrix3().getNormalMatrix(m.matrixWorld), v = new THREE.Vector3();
  for (const k of ['position', 'normal', 'uv', 'color']) {
    const a = o.getAttribute(k); if (!a) continue;
    const t = k === 'uv' ? 2 : 3, d = new Float32Array(a.count * t);
    for (let i = 0; i < a.count; i++) {
      for (let j = 0; j < t; j++) d[i * t + j] = a.getComponent(i, j);
      if (k === 'position') v.fromArray(d, i * 3).applyMatrix4(m.matrixWorld).toArray(d, i * 3); else if (k === 'normal') v.fromArray(d, i * 3).applyMatrix3(n3).normalize().toArray(d, i * 3);
    }
    g.setAttribute(k, new THREE.BufferAttribute(d, t));
  }
  if (o.index) g.setIndex(o.index.clone());
  const morfs = o.morphAttributes.position;
  if (morfs) {
    const e = new THREE.Vector3().setFromMatrixScale(m.matrixWorld);
    g.morphAttributes.position = morfs.map(a => { const d = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { d[i * 3] = a.getX(i) * e.x; d[i * 3 + 1] = a.getY(i) * e.y; d[i * 3 + 2] = a.getZ(i) * e.z; } return new THREE.BufferAttribute(d, 3); });
    g.morphTargetsRelative = true;
  }
  g.computeBoundingSphere();
  return g;
}

/** @param {{recursos:Recursos, material:FabricaMaterial}} cfg */
export async function criaKit({ recursos, material }) {
  const gltf = await recursos.pega('postos/postos.glb');
  /** @type {Map<string, {g:THREE.BufferGeometry, tinta:string, morfs:any}[]>} */ const pecas = new Map();
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((/** @type {any} */ m) => {
    if (!m.isMesh) return;
    let no = m; while (no.parent && no.parent !== gltf.scene) no = no.parent;
    const l = pecas.get(no.name) || []; l.push({ g: aplaina(m), tinta: m.material.name.replace('mat_', ''), morfs: m.morphTargetDictionary }); pecas.set(no.name, l);
  });
  const tinta = (nome, trocas) => trocas && trocas[nome] || material(TINTAS[nome] ? TINTAS[nome][0] : 'solido', TINTAS[nome] ? TINTAS[nome][1] : { porVertice: true });
  const partes = nome => { const p = pecas.get('es_' + nome); if (!p) throw new Error('peça que não veio no arquivo: es_' + nome); return p; };

  const kit = {
    material,
    /** Objeto pronto para pôr na cena. trocas: {tinta: material}. @param {string} nome @param {Record<string,THREE.Material>} [trocas] @param {THREE.Object3D} [pai] */
    peca(nome, trocas, pai) {
      const g = new THREE.Group(); g.name = 'postos_' + nome;
      for (const p of partes(nome)) { const m = new THREE.Mesh(p.g, tinta(p.tinta, trocas)); if (p.morfs) { m.morphTargetInfluences = Object.keys(p.morfs).map(() => 0); m.morphTargetDictionary = p.morfs; } g.add(m); }
      if (pai) pai.add(g);
      return g;
    },
    geometria: nome => partes(nome)[0].g,
    /** @param {string} nome @param {number} max @param {THREE.Object3D} pai @param {Record<string,THREE.Material>} [trocas] */
    monte(nome, max, pai, trocas) { const p = partes(nome)[0], m = SEM_CORTE(new THREE.InstancedMesh(p.g, tinta(p.tinta, trocas), max)); m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); pai.add(m); return m; },
    /** Escreve um morph em todos os pedaços. @param {THREE.Object3D} g */
    morfa(g, nome, v) { for (const m of /** @type {THREE.Mesh[]} */ (g.children)) { const i = m.morphTargetDictionary && m.morphTargetDictionary[nome]; if (i !== undefined) m.morphTargetInfluences[i] = v; } },
    mola: () => /** @type {Mola} */ ({ x: 0, v: 0 }),
  };
  return kit;
}
/** @typedef {Awaited<ReturnType<typeof criaKit>>} Kit */

/** Tela pintada que vira textura. `chave` igual = não repinta. @param {number} l @param {number} a @param {(c:CanvasRenderingContext2D, l:number, a:number, d:any)=>void} desenha */
export function criaTela(l, a, desenha) {
  const canvas = document.createElement('canvas'); canvas.width = l; canvas.height = a;
  const c = canvas.getContext('2d'), mapa = new THREE.CanvasTexture(canvas); mapa.flipY = false; mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = 4;
  let chave = '', dados = null;
  const pinta = () => { c.save(); c.clearRect(0, 0, l, a); desenha(c, l, a, dados); c.restore(); mapa.needsUpdate = true; };
  // a letra pode chegar depois da primeira pintura
  if (document.fonts) document.fonts.load('700 40px "Baloo 2"').then(() => { if (chave) pinta(); }, () => {});
  return { mapa, mostra(d) { const k = JSON.stringify(d); if (k === chave) return; chave = k; dados = d; pinta(); } };
}
export const LETRA = (px, peso = 800) => `${peso} ${px}px "Baloo 2", "Arial Rounded MT Bold", system-ui, sans-serif`;

const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), s4 = new THREE.Vector3(), p4 = new THREE.Vector3();
/** @param {THREE.InstancedMesh} m */
export function poeNoMonte(m, i, x, y, z, rx, ry, rz, e = 1, ey = e, ez = e) { m.setMatrixAt(i, m4.compose(p4.set(x, y, z), q4.setFromEuler(e4.set(rx, ry, rz)), s4.set(e, ey, ez))); }

/** Nuvens e migalhas: bolinhas que nascem, voam, crescem e somem. @param {Kit} kit @param {THREE.Object3D} pai */
export function criaPoeira(kit, pai, max = 48) {
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), kit.material('solido', { cor: '#ffffff', rug: 1 }), max), cor = new THREE.Color(); m.frustumCulled = false; m.count = 0; pai.add(m);
  const vivas = Array.from({ length: max }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 9, dura: 1, r: .01, cai: 0, cresce: true, cor: 0xffffff })); let vez = 0;
  return {
    /** @param {{x:number,y:number,z:number}} o @param {{n?:number, forca?:number, sobe?:number, r?:number, dura?:number, cai?:number, cresce?:boolean, cores?:number[]}} p */
    sopra(o, { n = 6, forca = .3, sobe = .25, r = .022, dura = .5, cai = 0, cresce = true, cores = [0xfff3dc] } = {}) {
      for (let i = 0; i < n; i++) {
        const v = vivas[vez++ % max], a = Math.random() * 6.28, f = forca * (.4 + Math.random() * .6);
        v.x = o.x + Math.cos(a) * .02; v.y = o.y; v.z = o.z + Math.sin(a) * .02; v.vx = Math.cos(a) * f; v.vz = Math.sin(a) * f; v.vy = sobe * (.5 + Math.random()); v.t = 0; v.dura = dura * (.7 + Math.random() * .5); v.r = r * (.6 + Math.random() * .7); v.cai = cai; v.cresce = cresce; v.cor = cores[i % cores.length];
      }
    },
    quadro(dt) {
      let n = 0;
      for (const v of vivas) {
        if (v.t >= v.dura) continue;
        v.t += dt; const k = limita(v.t / v.dura), some = 1 - k * k * k, freio = v.cai ? 1 : Math.pow(.05, dt);
        v.vy -= v.cai * dt; v.vx *= freio; v.vz *= freio; if (!v.cai) v.vy *= freio;
        v.x += v.vx * dt; v.y += v.vy * dt; v.z += v.vz * dt;
        poeNoMonte(m, n, v.x, v.y, v.z, k * 5, v.t * 7, 0, Math.max(1e-4, v.r * (v.cresce ? .5 + 1.3 * k : 1) * some)); m.setColorAt(n++, cor.setHex(v.cor));
      }
      m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    },
  };
}

/** Voo com arco de um ponto a outro. @param {THREE.Vector3} s @param {THREE.Vector3} a @param {THREE.Vector3} b */
export function arco(s, a, b, k, alto) { s.lerpVectors(a, b, k); s.y += Math.sin(Math.PI * k) * alto; return s; }
/** Passa um pouco e volta: tudo que "aparece" usa isto. */
export const estoura = k => k >= 1 ? 1 : 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);
