// Confere os tipos de todo o src. Com um caminho, mostra só os erros dali: node tools/tipos.mjs src/cena
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { RAIZ } from './manifesto.mjs';

const filtros = process.argv.slice(2).map(f => path.relative(RAIZ, path.resolve(RAIZ, f)));
const r = spawnSync(path.join(RAIZ, 'node_modules/.bin/tsc'), ['-p', RAIZ, '--pretty', 'false'], { cwd: RAIZ, encoding: 'utf8' });
if (r.error) throw r.error;
// linha recuada é continuação do erro de cima
const erros = [];
for (const l of (r.stdout + r.stderr).split('\n').filter(Boolean)) if (/^\s/.test(l) && erros.length) erros[erros.length - 1] += '\n' + l; else erros.push(l);
const meus = filtros.length ? erros.filter(e => filtros.some(f => e.startsWith(f))) : erros;
for (const e of meus) console.log(e);
console.log(meus.length ? `${meus.length} erro(s) de tipo` : `tipos: certo${filtros.length ? ' em ' + filtros.join(' ') + (erros.length ? ` (${erros.length} erro(s) fora dali)` : '') : ''}`);
process.exit(meus.length ? 1 : 0);
