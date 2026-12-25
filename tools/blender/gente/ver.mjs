// Folhas de prova de gente no Three.js:  node tools/blender/gente/ver.mjs --saida=/tmp/mix-A4 folhas.mjs nome1,nome2
// folhas.mjs exporta default {nome: {tela, cam:{p,m,f}, hora, gente:[{id|fregues|aparencia, x, z, g, lod, expr, pose, olhar}]}}
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..'), args = process.argv.slice(2), saida = (args.find(a => a.startsWith('--saida=')) || '--saida=/tmp/mix-A4').slice(8), [arq, quais] = args.filter(a => !a.startsWith('--'));
const folhas = (await import(pathToFileURL(path.resolve(arq)).href)).default;
fs.mkdirSync(saida, { recursive: true });
await build({ absWorkingDir: RAIZ, entryPoints: ['tools/blender/gente/ver-pagina.js'], outfile: path.join(saida, 'ver.js'), bundle: true, format: 'iife', logLevel: 'warning', define: { __MANIFESTO__: '{}', __FALSOS__: 'false' } });
const tipo = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const s = http.createServer((q, r) => {
  const u = decodeURI((q.url || '/').split('?')[0]);
  if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><style>*{margin:0}</style><body><script src="/ver.js"></script>'); }
  fs.readFile(u === '/ver.js' ? path.join(saida, 'ver.js') : path.join(RAIZ, u), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': tipo[path.extname(u)] || 'application/octet-stream' }); r.end(e ? '' : d); });
}).listen(0);
await new Promise(r => s.once('listening', r));
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const n = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let ruim = 0;
try {
  const p = await n.newPage({ viewport: { width: 1600, height: 1000 } });
  p.on('console', m => { const t = m.text(); if (!/GPU stall|swiftshader/i.test(t)) console.log('  ' + t.slice(0, 600)); });
  p.on('pageerror', e => { ruim++; console.log('ERRO', String(e.stack || e).slice(0, 800)); });
  await p.goto(`http://localhost:${/** @type {any} */ (s.address()).port}/`);
  await p.waitForFunction('window.pronta', null, { timeout: 60000 });
  for (const nome of quais ? quais.split(',') : Object.keys(folhas)) {
    const f = folhas[nome], [l, a] = f.tela || [900, 700];
    await p.setViewportSize({ width: l, height: a });
    const r = await p.evaluate(c => /** @type {any} */ (window).folha(c), f);
    await p.screenshot({ path: path.join(saida, nome + '.png') });
    console.log(path.join(saida, nome + '.png'), JSON.stringify(r));
  }
} finally { await n.close(); s.close(); }
process.exit(ruim ? 1 : 0);
