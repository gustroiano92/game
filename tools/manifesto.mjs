// recursos/ -> nome: {h: hash curto, b: bytes, e: etapa}, já na ordem de baixar (ARQUITETURA 20).
//   node tools/manifesto.mjs             escreve recursos/manifesto.json e mostra o peso por etapa
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Etapa 2: antes da capa. Etapa 3: por trás, nesta ordem. */
const ETAPA2 = [
  'cena/loja.glb', 'cena/rua.glb', /^cena\/luz-.*\.webp$/, 'cena/luz.json', 'cena/sondas.bin', 'cena/produtos.glb', 'cena/rotulos.webp', 'cena/icones-produtos.webp',
  'gente/rachel.glb', 'gente/vitoria.glb', 'gente/kethelyn.glb', 'gente/tatiane.glb', 'gente/gustavo.glb', 'gente/livia.glb', 'gente/clientes-base.glb', 'clipes/base.glb', 'postos/postos.glb',
];
const ETAPA3 = ['gente/cecilia.glb', 'gente/clientes.glb', 'clipes/mais.glb', 'cena/festa.glb', 'cena/rotulos-2k.webp', 'gente/retratos.webp'];
/** Teto de download em bytes (ARQUITETURA 20). */
export const TETO = { 2: 6e6, tudo: 12e6 };

const acha = (lista, nome) => lista.findIndex(r => typeof r === 'string' ? r === nome : r.test(nome));

/** @param {{falsos?:boolean}} [o] falsos: inclui os .glb de src/substitutos, sob demanda (etapa 0) */
export function faz({ falsos = false } = {}) {
  const itens = [];
  const junta = (pasta, prefixo) => {
    if (!fs.existsSync(pasta)) return;
    for (const f of fs.readdirSync(pasta, { recursive: true }).map(String).sort()) {
      if (!/\.(glb|webp|png|json|bin)$/.test(f) || f === 'manifesto.json') continue;
      const nome = prefixo + f.split(path.sep).join('/'), dados = fs.readFileSync(path.join(pasta, f));
      const a = acha(ETAPA2, nome), b = acha(ETAPA3, nome), e = prefixo ? 0 : a >= 0 ? 2 : 3;
      itens.push({ nome, ordem: prefixo ? 999 : a >= 0 ? a : 100 + (b >= 0 ? b : 99), h: crypto.createHash('sha256').update(dados).digest('hex').slice(0, 10), b: dados.length, e, previsto: !!prefixo || a >= 0 || b >= 0 });
    }
  };
  junta(path.join(RAIZ, 'recursos'), '');
  if (falsos) junta(path.join(RAIZ, 'src/substitutos'), 'substitutos/');
  itens.sort((x, y) => x.ordem - y.ordem || (x.nome < y.nome ? -1 : 1));
  return { itens, mapa: Object.fromEntries(itens.map(({ nome, h, b, e }) => [nome, { h, b, e }])) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { itens, mapa } = faz(), mb = v => (v / 1e6).toFixed(2) + ' MB', soma = e => itens.filter(i => !e || i.e === e).reduce((s, i) => s + i.b, 0);
  fs.mkdirSync(path.join(RAIZ, 'recursos'), { recursive: true });
  fs.writeFileSync(path.join(RAIZ, 'recursos/manifesto.json'), JSON.stringify(mapa, null, 1) + '\n');
  for (const i of itens) console.log(`etapa ${i.e}  ${mb(i.b).padStart(9)}  ${i.nome}${i.previsto ? '' : '   (nome fora da ARQUITETURA 3.2)'}`);
  console.log(`etapa 2: ${mb(soma(2))}   etapa 3: ${mb(soma(3))}   total: ${mb(soma(0))}`);
}
