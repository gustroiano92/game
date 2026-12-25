// Servidor de desenvolvimento: a raiz do projeto, com dist/ vindo da pasta em que você montou.
//   node tools/serve.mjs --saida=/tmp/mix-A3 --porta=8103     porta = 8100 + número do agente
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RAIZ } from './manifesto.mjs';

const TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webmanifest: 'application/manifest+json', txt: 'text/plain; charset=utf-8', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', glb: 'model/gltf-binary', bin: 'application/octet-stream' };

/** @param {{saida?:string, porta?:number, troca?:(caminho:string)=>string|null}} [o] porta 0 = qualquer livre; troca: resposta de teste no lugar de um arquivo
 * @returns {Promise<{porta:number, url:string, fecha:()=>void}>} */
export function serve({ saida = 'dist', porta = 0, troca } = {}) {
  const pacote = path.resolve(RAIZ, saida);
  const s = http.createServer((req, res) => {
    let caminho;
    try { caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, ''); } catch { res.writeHead(400).end(); return; }
    if (caminho === '' || caminho.endsWith('/')) caminho += 'index.html';
    const cabeca = { 'content-type': TIPOS[caminho.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' };
    const falso = troca && troca(caminho);
    if (falso != null) { res.writeHead(200, cabeca).end(falso); return; }
    const dentro = caminho.startsWith('dist/'), base = dentro ? pacote : RAIZ, arq = path.join(base, dentro ? caminho.slice(5) : caminho);
    if (arq !== base && !arq.startsWith(base + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(arq, (e, d) => { if (e) res.writeHead(404).end('não achei ' + caminho); else res.writeHead(200, cabeca).end(d); });
  });
  return new Promise((ok, erro) => { s.once('error', erro); s.listen(porta, '127.0.0.1', () => { const p = /** @type {any} */ (s.address()).port; ok({ porta: p, url: `http://127.0.0.1:${p}/`, fecha: () => { s.close(); s.closeAllConnections(); } }); }); });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const valor = (n, padrao) => (process.argv.find(a => a.startsWith(`--${n}=`)) || `=${padrao}`).split('=')[1];
  const s = await serve({ saida: valor('saida', 'dist'), porta: Number(valor('porta', 8108)) });
  console.log(`${s.url}novo.html?qa=1   (processo ${process.pid})`);
}
