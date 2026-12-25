// Página de prova: monta gente de verdade (montador + material da cena) e fotografa em poses fixas. Chamada por ver.mjs.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { criaMontador } from '../../../src/gente/corpos/montador.js';
import { material, LUZ } from '../../../src/cena/materiais.js';
import { FREGUESES } from '../../../src/contratos/fregueses.js';

const leitor = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), prontos = new Map();
const recursos = {
  async pega(n) {
    if (prontos.has(n)) return prontos.get(n);
    try {
      const v = n.endsWith('.webp') ? await new THREE.TextureLoader().loadAsync('/recursos/' + n).then(t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; return t; }) : await leitor.loadAsync('/recursos/' + n);
      prontos.set(n, v); return v;
    } catch (e) { console.log('sem ' + n); return null; }
  }, ja: n => prontos.get(n) ?? null, tem: () => true, url: n => n,
};
const HORAS = {
  meio: { c: [.62, .60, 1.02, .34, .70, .50], t: [1, .98, .95], kc: [.86, .84, .80] },
  tarde: { c: [.55, .42, .74, .30, .72, .40], t: [1.10, .92, .74], kc: [.98, .80, .58] },
  noite: { c: [.42, .42, .78, .24, .36, .34], t: [.98, 1, 1.04], kc: [.62, .64, .68] },
};
const render = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
render.toneMapping = THREE.NeutralToneMapping; render.toneMappingExposure = .72;
document.body.appendChild(render.domElement);
const montador = criaMontador({ recursos: /** @type {any} */ (recursos), material, qualidade: /** @type {any} */ ({ perfil: {} }) });
const g = Math.PI / 180, qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();

/** gira ossos em eixos do corpo (x direita da tela com a pessoa de frente, y cima, z frente), graus */
function posa(b, pose) {
  for (const n of Object.keys(b.ossos)) {
    const r = pose[n]; if (!r) continue;
    const o = b.ossos[n];
    if (n === 'quadril' && r.length > 3) o.position.y += r[3];
    b.ossos.raiz.updateWorldMatrix(true, true);
    o.parent.getWorldQuaternion(qa); b.raiz.getWorldQuaternion(qb); qa.premultiply(qb.invert());
    qc.setFromEuler(new THREE.Euler(r[0] * g, r[1] * g, r[2] * g, 'XYZ'));
    o.quaternion.premultiply(qa.clone().invert().multiply(qc).multiply(qa));
  }
}
/** @param {any} c */
window.folha = async c => {
  await montador.pronto.catch(e => console.log('pronto: ' + e));
  if (c.precisa) await Promise.all(c.precisa.map(n => recursos.pega(n)));
  const [w, h] = c.tela || [900, 700], cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(c.cam?.f || 28, w / h, .05, 60), H = HORAS[c.hora || 'meio'];
  render.setPixelRatio(c.dpr || 1); render.setSize(w, h); cena.background = new THREE.Color(c.fundo || '#9ba2a6');
  const p = c.cam?.p || [0, 1.2, 6], m = c.cam?.m || [0, .9, 0];
  cam.position.set(p[0], p[1], p[2]); cam.lookAt(m[0], m[1], m[2]); cam.updateMatrixWorld();
  const frente = new THREE.Vector3(p[0] - m[0], 0, p[2] - m[2]).normalize(), lado = new THREE.Vector3(frente.z, 0, -frente.x), s = c.lado || -1;
  LUZ.uKd.value.copy(frente).multiplyScalar(Math.cos(35 * g) * Math.cos(35 * g)).addScaledVector(lado, s * Math.sin(35 * g) * Math.cos(35 * g)).add(new THREE.Vector3(0, Math.sin(35 * g), 0)).normalize();
  LUZ.uKc.value.fromArray(H.kc);
  const luz = new Float32Array(18); for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) luz[i * 3 + k] = H.c[i] * H.t[k] * (c.claro || 1);
  if (!c.semChao) { const ch = new THREE.Mesh(new THREE.CircleGeometry(14, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#a9adad' })); cena.add(ch); }
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x2 = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d')), gr = x2.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(20,14,12,.7)'); gr.addColorStop(.5, 'rgba(20,14,12,.3)'); gr.addColorStop(1, 'rgba(20,14,12,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64);
  const mancha = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }), feitos = [], conta = [];
  for (const q of c.gente) {
    const pessoa = q.id && !q.id.startsWith('c') || q.id === 'cecilia' ? { id: q.id } : { id: 'c1', tipo: 'cliente', fregues: q.fregues || null, aparencia: q.aparencia || (q.fregues ? FREGUESES[q.fregues].aparencia : null) };
    const b = /** @type {any} */ (montador.monta(/** @type {any} */ (pessoa)));
    if (!b) { console.log('não montou', JSON.stringify(q).slice(0, 80)); continue; }
    if (c.silhueta) for (const o of b.malhas) o.material = new THREE.MeshBasicMaterial({ color: '#000' });
    b.raiz.position.set(q.x || 0, 0, q.z || 0); b.raiz.rotation.y = (q.g || 0) * g;
    b.lod(q.lod || 0); b.luz(luz);
    if (q.expr) b.expressao(q.expr, 1);
    if (q.morphs) { Object.assign(b.expressao && {}, {}); for (const n in q.morphs) b.rosto.morphTargetInfluences[b.rosto.morphTargetDictionary[n]] = q.morphs[n]; }
    if (q.olhar) b.olhar(q.olhar[0], q.olhar[1]);
    if (q.pisca) b.pisca(...q.pisca);
    posa(b, { braco_L: [0, 0, -26], braco_R: [0, 0, 26], antebraco_L: [-14, 0, 0], antebraco_R: [-14, 0, 0], ...(q.pose || {}) });
    cena.add(b.raiz); feitos.push(b);
    const s2 = new THREE.Mesh(new THREE.PlaneGeometry(.95, .75).rotateX(-Math.PI / 2), mancha); s2.position.set(q.x || 0, .004, q.z || 0); if (!c.semChao) cena.add(s2);
    conta.push(b.malhas.filter(o => o.visible).reduce((t, o) => t + o.geometry.index.count / 3, 0));
  }
  await render.compileAsync(cena, cam); render.render(cena, cam);
  for (const b of feitos) montador.devolve(b);
  return { tris: conta, chamadas: render.info.render.calls };
};
/** quantas aparências montam sem falhar */
window.montador = montador; window.FREGUESES = FREGUESES; window.pronta = true;
