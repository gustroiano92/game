// Monta o pacote do jogo (ARQUITETURA 22.1).
//   node tools/monta.mjs --saida=/tmp/mix-A3           cada agente na sua pasta; dist/ só o A8
//   --dev          com mapa de código e sem minificar
//   --sem-falsos   deixa src/substitutos de fora (?falso= deixa de valer); é o modo de publicar
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { build } from 'esbuild';
import { RAIZ, faz } from './manifesto.mjs';

const args = process.argv.slice(2), tem = n => args.includes('--' + n), valor = (n, padrao) => (args.find(a => a.startsWith(`--${n}=`)) || `=${padrao}`).split('=').slice(1).join('=');
const estranho = args.find(a => !/^--(saida=.+|dev|sem-falsos)$/.test(a));
if (estranho) { console.error('opção desconhecida: ' + estranho); process.exit(1); }

const saida = path.resolve(RAIZ, valor('saida', 'dist')), dev = tem('dev'), falsos = !tem('sem-falsos'), t0 = Date.now();
const r = await build({
  absWorkingDir: RAIZ, entryPoints: ['src/app/entrada.js'], outfile: path.join(saida, 'jogo.js'), bundle: true, format: 'iife', target: ['es2020', 'safari15'],
  minify: !dev, sourcemap: dev ? 'inline' : false, metafile: true, legalComments: 'none', charset: 'utf8', logLevel: 'warning',
  define: { __MANIFESTO__: JSON.stringify(faz({ falsos }).mapa), __FALSOS__: String(falsos) },
}).catch(() => process.exit(1));

const dados = fs.readFileSync(path.join(saida, 'jogo.js')), kb = n => (n / 1024).toFixed(0) + ' KB', gz = zlib.gzipSync(dados, { level: 9 }).length;
console.log(`${path.join(saida, 'jogo.js')}  ${kb(dados.length)}, ${kb(gz)} com gzip, em ${Date.now() - t0} ms`);
const grupos = {};
for (const [f, { bytesInOutput: b }] of Object.entries(Object.values(r.metafile.outputs)[0].inputs)) { const g = f.startsWith('src/') ? f.split('/').slice(0, 2).join('/') : 'three'; grupos[g] = (grupos[g] || 0) + b; }
if (!dev) console.log(Object.entries(grupos).sort((a, b) => b[1] - a[1]).map(([k, b]) => `${k} ${kb(b)}`).join(' | '));
if (!dev && gz > 260 * 1024) console.warn('ATENÇÃO: passou do teto de 260 KB com gzip');
// quem ainda é substituto no caminho definitivo
const vivos = Object.entries(r.metafile.inputs).filter(([f, i]) => f.startsWith('src/') && !/^src\/(substitutos|app)\//.test(f) && i.imports.some(x => x.path.startsWith('src/substitutos/'))).map(([f]) => f);
if (vivos.length) console.log('ainda no substituto: ' + vivos.join(' '));
