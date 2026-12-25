// Sobe a versão: soma 1 em versao.txt e troca juntos os ?v= do index.html (ARQUITETURA 22.3). Só o A8, na virada e depois dela.
//   node tools/versao.mjs --ensaio     mostra sem gravar
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ } from './manifesto.mjs';

const ensaio = process.argv.includes('--ensaio'), txt = path.join(RAIZ, 'versao.txt'), html = path.join(RAIZ, 'index.html');
const atual = fs.readFileSync(txt, 'utf8').trim();
if (!/^\d+$/.test(atual)) { console.error(`versao.txt não é número: "${atual}"`); process.exit(1); }
const nova = Number(atual) + 1;
let trocas = 0;
const pagina = fs.readFileSync(html, 'utf8').replace(/((?:src|href)="[^"?]+\?v=)\d+(")/g, (_, a, b) => { trocas++; return a + nova + b; });
if (!trocas) { console.error('index.html não tem nenhum ?v='); process.exit(1); }
if (!ensaio) { fs.writeFileSync(html, pagina); fs.writeFileSync(txt, nova + '\n'); }
console.log(`${ensaio ? 'ensaio: ' : ''}versão ${atual} -> ${nova}, ${trocas} endereço(s) no index.html`);
