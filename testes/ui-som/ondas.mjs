// Toca o som do jogo fora do ar (OfflineAudioContext) e grava WAV, para medir e escutar. É o módulo de verdade, não uma cópia.
//   node testes/ui-som/ondas.mjs --para=/tmp/mix-A7/som [--so=musica|efeitos|dia]
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { abreNavegador } from '../../tools/foto.mjs';
import { RAIZ } from '../../tools/manifesto.mjs';

const o = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('='))), para = o.para || '/tmp/mix-A7/som';
fs.mkdirSync(para, { recursive: true });
const r = await build({ entryPoints: [path.join(RAIZ, 'testes/ui-som/ondas-pagina.js')], bundle: true, format: 'iife', write: false, target: 'es2022', logLevel: 'warning' });
const n = await abreNavegador();
try {
  const p = await n.newPage(); p.on('pageerror', e => console.log('ERRO', e.stack)); p.on('console', m => console.log(m.text()));
  await p.goto('about:blank'); await p.addScriptTag({ content: r.outputFiles[0].text });
  for (const nome of o.so ? o.so.split(',') : ['musica', 'efeitos', 'dia']) {
    const t0 = Date.now(), res = await p.evaluate(x => /** @type {any} */ (window).toca(x), nome);
    fs.writeFileSync(path.join(para, nome + '.wav'), Buffer.from(res.wav, 'base64'));
    fs.writeFileSync(path.join(para, nome + '.json'), JSON.stringify(res.marcas));
    console.log(nome, res.dur + ' s de som em', Date.now() - t0, 'ms');
  }
} finally { await n.close(); }
