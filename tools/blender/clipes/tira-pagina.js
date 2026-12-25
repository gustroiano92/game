import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/** Bolinhas onde os objetos se prendem, para conferir se a mao chega: vermelha = cintura, azul = bolso, verde = bolsa. */
const MARCAS = { soq_cinturaF: '#e02020', soq_cinturaT: '#e02020', soq_bolso: '#2040ff', soq_bolsa: '#10a040', soq_mao_L: '#ffcc00', soq_mao_R: '#ffcc00' };

window.tira = async ({ clipes, n, vistas, l, a, de, ate, perto, andando }) => {
  const leitor = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [corpo, anim] = await Promise.all([leitor.loadAsync('/corpo.glb'), leitor.loadAsync('/clipes.glb')]);
  const cena = new THREE.Scene(); cena.background = new THREE.Color('#c9d2da');
  cena.add(corpo.scene, new THREE.HemisphereLight('#fff', '#8a8078', 1.6));
  const sol = new THREE.DirectionalLight('#fff', 2); sol.position.set(1.5, 3, 2); cena.add(sol);
  const grade = new THREE.GridHelper(4, 16, '#667', '#99a'); cena.add(grade);
  corpo.scene.traverse(m => { if (m.isSkinnedMesh) { m.frustumCulled = false; m.material = new THREE.MeshLambertMaterial({ vertexColors: !!m.geometry.attributes.color, color: m.geometry.attributes.color ? '#fff' : '#b99' }); } });
  for (const k in MARCAS) { const os = corpo.scene.getObjectByName(k); if (os) os.add(new THREE.Mesh(new THREE.SphereGeometry(.014), new THREE.MeshBasicMaterial({ color: MARCAS[k], depthTest: false }))); }
  const nomes = clipes.length ? clipes : anim.animations.map(c => c.name), linhas = nomes.flatMap(c => vistas.map(v => [c, v]));
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(l * n, a * linhas.length);
  r.setScissorTest(true);
  const cam = new THREE.PerspectiveCamera(perto ? 20 : 26, l / a, .1, 30), mix = new THREE.AnimationMixer(corpo.scene), alvo = new THREE.Vector3(0, perto ? 1.12 : .84, .05);
  const dirs = { tq: [1.1, .35, 1.5], tqe: [-1.1, .35, 1.5], lado: [2, .1, 0], ladod: [-2, .1, 0], frente: [0, .15, 2], costas: [-.5, .3, -1.8], alto: [.4, 2.2, .9] };
  linhas.forEach(([nome, vista], j) => {
    const c = anim.animations.find(x => x.name === nome); if (!c) { console.error('sem clipe ' + nome); return; }
    mix.stopAllAction(); const ac = mix.clipAction(c); ac.play();
    const d = new THREE.Vector3(...(dirs[vista] || vista.split("_").map(Number))).normalize().multiplyScalar(perto ? 3.1 : 4.3); cam.position.copy(alvo).add(d); cam.lookAt(alvo);
    for (let i = 0; i < n; i++) {
      ac.time = Math.min(c.duration - 1e-4, c.duration * (de + (ate - de) * (n > 1 ? i / (n - 1) : 0))); mix.update(0);
      grade.position.z = andando ? -((ac.time * andando) % .25) : 0;
      r.setViewport(i * l, (linhas.length - 1 - j) * a, l, a); r.setScissor(i * l, (linhas.length - 1 - j) * a, l, a); r.render(cena, cam);
    }
  });
  const c2 = document.createElement('canvas'); c2.width = l * n; c2.height = a * linhas.length;
  const g = c2.getContext('2d'); g.drawImage(r.domElement, 0, 0); g.font = 'bold 13px sans-serif'; g.fillStyle = '#102';
  linhas.forEach(([nome, v], j) => { const c = anim.animations.find(x => x.name === nome); g.fillText(`${nome} ${v} ${c ? c.duration.toFixed(2) + 's' : ''}`, 5, j * a + 15); });
  return c2.toDataURL('image/png');
};
