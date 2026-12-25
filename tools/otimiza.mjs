// Bruto do Blender -> recurso do jogo (ARQUITETURA 21.2). A ordem das etapas importa.
//   node tools/otimiza.mjs /opt/estudio/obra/loja/loja.glb recursos/cena/loja.glb [--max=2048]
//   node tools/otimiza.mjs luz-moveis-a.png recursos/cena/luz-moveis-a.webp       imagem solta: luz quase sem perda, o resto q82; --q=90 troca por perda controlada
// Nunca: flatten, join, instance, palette, simplify nem o comando pronto `gltf-transform optimize`: perdem nome de nó ou estragam morph.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, prune, quantize, reorder, resample, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const args = process.argv.slice(2), [entrada, saida] = args.filter(a => !a.startsWith('--')), numero = n => Number((args.find(a => a.startsWith(`--${n}=`)) || '=0').split('=')[1]), max = numero('max'), q = numero('q');
if (!entrada || !saida) { console.error('uso: node tools/otimiza.mjs <bruto> <saida> [--max=2048]'); process.exit(1); }
fs.mkdirSync(path.dirname(path.resolve(saida)), { recursive: true });
const kb = f => (fs.statSync(f).size / 1024).toFixed(0) + ' KB', EH_LUZ = /(^|[_-])luz\d*([-_.]|$)/;

if (!/\.glb$|\.gltf$/.test(entrada)) {
  let im = sharp(entrada);
  if (max) im = im.resize(max, max, { fit: 'inside', withoutEnlargement: true });
  await im.webp(EH_LUZ.test(path.basename(saida)) && !q ? { lossless: true, nearLossless: true, quality: 60, effort: 6 } : { quality: q || 82, smartSubsample: true, effort: 6 }).toFile(saida);
  console.log(`${saida}  ${kb(entrada)} -> ${kb(saida)}`);
  process.exit(0);
}

await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = (await io.read(entrada)).setLogger(new Logger(Logger.Verbosity.WARN)), raiz = doc.getRoot();
const temEsqueleto = raiz.listSkins().length > 0, soClipes = raiz.listAnimations().length > 0 && !raiz.listMeshes().length;

await doc.transform(dedup(), prune({ keepAttributes: true, keepLeaves: true, keepSolidTextures: true }), weld(), resample({ tolerance: 1e-4 }));

let tiradas = 0;
if (raiz.listAnimations().length) {
  // só giro dos ossos e posição do quadril (12.2)
  for (const a of raiz.listAnimations()) for (const c of a.listChannels()) {
    const alvo = c.getTargetNode(), nome = alvo ? alvo.getName() : '', p = c.getTargetPath();
    if (p === 'rotation' && !nome.startsWith('soq_')) continue;
    if (p === 'translation' && nome === 'quadril') continue;
    const s = c.getSampler(); c.dispose(); if (s && !a.listChannels().some(x => x.getSampler() === s)) s.dispose(); tiradas++;
  }
  await doc.transform(prune({ keepAttributes: true, keepLeaves: true, keepSolidTextures: true }));
}

const webp = (slots, quality) => textureCompress({ encoder: sharp, targetFormat: 'webp', slots, quality, ...(max ? { resize: [max, max] } : {}) });
if (raiz.listTextures().length) await doc.transform(webp(/^(?!normal|occlusion)/, 82), webp(/^(normal|occlusion)/, 90));

if (!soClipes) await doc.transform(reorder({ encoder: MeshoptEncoder, target: 'size' }));
await doc.transform(quantize({ quantizationVolume: temEsqueleto && !soClipes ? 'scene' : 'mesh', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(saida, doc);
const tri = raiz.listMeshes().reduce((t, m) => t + m.listPrimitives().reduce((s, p) => s + (p.getIndices() || p.getAttribute('POSITION')).getCount() / 3, 0), 0);
console.log(`${saida}  ${kb(entrada)} -> ${kb(saida)}  ${tri} triângulos${raiz.listAnimations().length ? `, ${raiz.listAnimations().length} clipes, ${tiradas} faixas proibidas apagadas` : ''}${soClipes ? ' (só clipes)' : ''}`);
