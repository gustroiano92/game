// Tira de quadros dos clipes no boneco, para olhar: uma linha por clipe e vista, tempo da esquerda para a direita.
//   node tools/blender/clipes/tira.mjs <clipes.glb> <saida.png> --clipes=pegaAlto,poeCesta [--n=8] [--vista=tq,lado,frente,costas] [--perto=1] [--l=150] [--a=260] [--de=0 --ate=1] [--corpo=recursos/gente/rachel.glb]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(AQUI, '../../..');
const { chromium } = createRequire(import.meta.url)('playwright');
const pos = process.argv.slice(2).filter(a => !a.startsWith('--')), o = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => a.slice(2).split('=')));
const corpo = path.resolve(RAIZ, o.corpo || 'src/substitutos/boneco.glb');
const pacote = (await build({ entryPoints: [path.join(AQUI, 'tira-pagina.js')], bundle: true, write: false, format: 'iife' })).outputFiles[0].text;
const arquivos = { '/': '<!doctype html><meta charset=utf8><body style="margin:0;background:#c9d2da"><script src="/p.js"></script>', '/p.js': pacote, '/corpo.glb': fs.readFileSync(corpo), '/clipes.glb': fs.readFileSync(pos[0]) };
const s = http.createServer((q, r) => { const v = arquivos[q.url.split('?')[0]]; r.writeHead(v ? 200 : 404, { 'content-type': q.url === '/' ? 'text/html' : q.url === '/p.js' ? 'text/javascript' : 'application/octet-stream' }); r.end(v || ''); });
await new Promise(r => s.listen(0, '127.0.0.1', () => r(0)));
const n = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await n.newPage({ viewport: { width: 1600, height: 1000 } });
  p.on('pageerror', e => console.log('ERRO', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('console', m.text()); });
  await p.goto(`http://127.0.0.1:${s.address().port}/`);
  const url = await p.evaluate(c => window.tira(c), { clipes: (o.clipes || '').split(',').filter(Boolean), n: Number(o.n || 8), vistas: (o.vista || 'tq').split(','), l: Number(o.l || 150), a: Number(o.a || 250), de: Number(o.de || 0), ate: Number(o.ate || 1), perto: o.perto === '1', andando: Number(o.vel || 0) });
  fs.mkdirSync(path.dirname(path.resolve(pos[1])), { recursive: true });
  fs.writeFileSync(pos[1], Buffer.from(url.split(',')[1], 'base64'));
  console.log(pos[1]);
} finally { await n.close(); s.close(); }
