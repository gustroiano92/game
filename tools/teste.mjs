// Roda os testes de Node: contratos, simulação e o que mais houver em testes/*/*.teste.mjs. Playwright fica em npm run tela.
//   node tools/teste.mjs [parte do nome]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { RAIZ } from './manifesto.mjs';

const filtro = process.argv[2] || '', pasta = path.join(RAIZ, 'testes');
const lista = fs.readdirSync(pasta, { recursive: true }).map(String).filter(f => /\.teste\.mjs$/.test(f) && f.includes(filtro)).sort();
let ruins = 0;
for (const f of lista) {
  const t0 = Date.now(), r = spawnSync(process.execPath, [path.join(pasta, f)], { cwd: RAIZ, encoding: 'utf8', timeout: 115000 }), certo = r.status === 0;
  console.log(`${certo ? 'certo ' : 'FALHOU'} ${f}  ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  if (!certo) { ruins++; console.log((r.stdout + r.stderr + (r.error ? String(r.error) : '')).split('\n').slice(-40).join('\n')); }
}
console.log(`${lista.length - ruins} de ${lista.length} arquivos de teste certos`);
process.exit(ruins || !lista.length ? 1 : 0);
