// Clipe bruto -> clipe do jogo: node tools/blender/clipes/junta.mjs <bruto.glb> <saida.glb>
// Com mais de mil faixas curtas, o que pesa é a descrição de cada uma, não a chave. O otimiza.mjs dá um bloco comprimido por faixa;
// aqui todos os giros vão num bloco só, as posições noutro e os tempos noutro, comprimidos com meshopt.
import fs from 'node:fs';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const [entrada, saida] = process.argv.slice(2);
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const BITS = 12;
const b = fs.readFileSync(entrada), nj = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + nj).toString()), bin = b.subarray(28 + nj);
const le = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = a.count * { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type]; return new Float32Array(bin.buffer.slice(bin.byteOffset + v.byteOffset, bin.byteOffset + v.byteOffset + n * 4)); };

const giros = [], posicoes = [], tempos = [], acessos = [], jaTem = new Map();
const soma = { giros: 0, posicoes: 0, tempos: 0 };
function poe(i, tipo) {
  const d = le(i), chave = tipo + Buffer.from(d.buffer).toString('base64');
  if (jaTem.has(chave)) return jaTem.get(chave);
  const [porChave, bytes, vista] = { giros: [4, 8, 0], posicoes: [3, 12, 1], tempos: [1, 4, 2] }[tipo], n = d.length / porChave;
  const a = { bufferView: vista, ...(soma[tipo] ? { byteOffset: soma[tipo] * bytes } : {}), count: n };
  if (tipo === 'giros') { giros.push(firma(d)); Object.assign(a, { componentType: 5122, normalized: true, type: 'VEC4' }); }
  if (tipo === 'posicoes') { posicoes.push(d); Object.assign(a, { componentType: 5126, type: 'VEC3' }); }
  if (tipo === 'tempos') { tempos.push(d); Object.assign(a, { componentType: 5126, type: 'SCALAR', min: [d[0]], max: [d[d.length - 1]] }); }
  soma[tipo] += n;
  acessos.push(a); jaTem.set(chave, acessos.length - 1);
  return acessos.length - 1;
}
/** Tamanho do quatérnio depois de ir e voltar do arquivo. */
function norma(q) {
  const c = MeshoptEncoder.encodeGltfBuffer(MeshoptEncoder.encodeFilterQuat(q, 1, 8, BITS), 1, 8, 'ATTRIBUTES'), r = new Uint8Array(8);
  MeshoptDecoder.decodeGltfBuffer(r, 1, 8, c, 'ATTRIBUTES', 'QUATERNION');
  return Math.hypot(...new Int16Array(r.buffer).map(v => v)) / 32767;
}
/** Laço: a ponta arredondada para um tamanho um tico menor que 1 parece giro de 1 grau a quem compara as pontas sem normalizar. Escolhe o vizinho que não encolhe. */
function firma(d) {
  const n = d.length - 4;
  if (!n || [0, 1, 2, 3].some(i => Math.abs(d[i] - d[n + i]) > 1e-6)) return d;
  const r = new Float32Array(d), q = new Float32Array(4);
  for (let k = 0; k < 400; k++) {
    for (let i = 0; i < 4; i++) q[i] = d[i] + (k ? Math.sin(k * (i + 1) * 1.7) * 6e-7 * k : 0);
    const m = Math.hypot(...q); for (let i = 0; i < 4; i++) q[i] /= m;
    if (norma(q) >= .999997) { r.set(q, 0); r.set(q, n); return r; }
  }
  return d;
}
const animations = j.animations.map(an => ({
  name: an.name,
  channels: an.channels,
  samplers: an.samplers.map((s, k) => ({ input: poe(s.input, 'tempos'), output: poe(s.output, an.channels.find(c => c.sampler === k).target.path === 'rotation' ? 'giros' : 'posicoes') })),
}));
const junta = l => { const r = new Float32Array(l.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of l) { r.set(x, p); p += x.length; } return r; };

const vistas = [], blocos = [];
let pos = 0;
function bloco(dado, conta, passo, filtro) {
  const c = Buffer.from(MeshoptEncoder.encodeGltfBuffer(dado, conta, passo, 'ATTRIBUTES')), cheio = Buffer.concat([c, Buffer.alloc((4 - c.length % 4) % 4)]);
  const e = { buffer: 0, byteLength: c.length, byteStride: passo, count: conta, mode: 'ATTRIBUTES' };
  if (pos) e.byteOffset = pos;
  if (filtro) e.filter = filtro;
  vistas.push({ buffer: 1, byteLength: conta * passo, extensions: { EXT_meshopt_compression: e } });
  blocos.push(cheio); pos += cheio.length;
}
bloco(MeshoptEncoder.encodeFilterQuat(junta(giros), soma.giros, 8, BITS), soma.giros, 8, 'QUATERNION');
bloco(MeshoptEncoder.encodeFilterExp(junta(posicoes), soma.posicoes, 12, 12), soma.posicoes, 12, 'EXPONENTIAL');
bloco(new Uint8Array(junta(tempos).buffer), soma.tempos, 4);
let inicio = 0;
for (const v of vistas) { if (inicio) v.byteOffset = inicio; inicio += v.byteLength + (4 - v.byteLength % 4) % 4; }

const doc = {
  asset: { version: '2.0' }, extensionsUsed: ['EXT_meshopt_compression', 'KHR_mesh_quantization'], extensionsRequired: ['EXT_meshopt_compression', 'KHR_mesh_quantization'],
  scene: 0, scenes: j.scenes, nodes: j.nodes.map(n => n.rotation ? { ...n, rotation: n.rotation.map(v => +v.toFixed(6)) } : n), animations, accessors: acessos, bufferViews: vistas,
  buffers: [{ byteLength: pos }, { byteLength: inicio, extensions: { EXT_meshopt_compression: { fallback: true } } }],
};
let texto = Buffer.from(JSON.stringify(doc)); texto = Buffer.concat([texto, Buffer.alloc((4 - texto.length % 4) % 4, 32)]);
const cabeca = Buffer.alloc(20); cabeca.writeUInt32LE(0x46546C67, 0); cabeca.writeUInt32LE(2, 4); cabeca.writeUInt32LE(28 + texto.length + pos, 8); cabeca.writeUInt32LE(texto.length, 12); cabeca.writeUInt32LE(0x4E4F534A, 16);
const meio = Buffer.alloc(8); meio.writeUInt32LE(pos, 0); meio.writeUInt32LE(0x004E4942, 4);
fs.writeFileSync(saida, Buffer.concat([cabeca, texto, meio, ...blocos]));
console.log(`${saida}  ${animations.length} clipes, ${acessos.length} faixas, ${soma.giros} chaves; descrição ${(texto.length / 1024).toFixed(0)} KB, dados ${(pos / 1024).toFixed(0)} KB, total ${((28 + texto.length + pos) / 1024).toFixed(0)} KB`);
