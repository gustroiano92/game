// Contratos x documentos: lê as tabelas do GDD e da ARQUITETURA e confere número por número.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { POSTOS_PLANTA, VAGAS, MOVEIS, OBSTACULOS, ENTRADA, SAIDAS, PONTOS, PORTA, RAIOS, zonaDe } from '../../src/contratos/planta.js';
import { PRODUTOS, VAOS } from '../../src/contratos/produtos.js';
import { FREGUESES, JEITOS } from '../../src/contratos/fregueses.js';
import { CAMERAS, GERAL, PERTO, PORTA_ATE_Z } from '../../src/contratos/cameras.js';
import { ACOES, OSSOS, DEFORMAM, MORPHS, MORPHS_LOD1, EXPRESSOES } from '../../src/contratos/nomes.js';
import { EVENTOS, EVENTOS_APP } from '../../src/contratos/eventos.js';
import { COMANDOS } from '../../src/contratos/comandos.js';
import { FALAS, falaPao } from '../../src/contratos/falas.js';

const raiz = new URL('../../', import.meta.url), le = f => fs.readFileSync(new URL(f, raiz), 'utf8');
const GDD = le('projeto/GDD.md'), ARQ = le('projeto/ARQUITETURA.md');
/** Texto de um título até o próximo do mesmo nível ou acima. */
function secao(doc, titulo) {
  const l = doc.split('\n'), i = l.findIndex(x => x.startsWith(titulo));
  assert.ok(i >= 0, 'sumiu a seção ' + titulo);
  const nivel = titulo.match(/^#+/)[0].length, f = l.findIndex((x, k) => k > i && /^#+ /.test(x) && x.match(/^#+/)[0].length <= nivel);
  return l.slice(i + 1, f < 0 ? undefined : f).join('\n');
}
const tabela = t => t.split('\n').filter(x => x.startsWith('|')).map(x => x.replace(/\\\|/g, '¦').split('|').slice(1, -1).map(c => c.trim().replace(/\*\*/g, ''))).filter(c => !/^-+$/.test(c[0])).slice(1);
const num = s => Number(s.replace(',', '.')), nums = s => (s.match(/-?\d+(?:,\d+)?/g) || []).map(num), pares = s => [...s.matchAll(/\((-?[\d,]+); (-?[\d,]+)\)/g)].map(m => [num(m[1]), num(m[2])]);
const crases = s => [...s.matchAll(/`([^`]+)`/g)].map(m => m[1]);
const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let contas = 0;
const igual = (a, b, m) => { contas++; assert.deepEqual(a, b, m); };

// Anexo A.1
const POSTO = { Padaria: 'padaria', Frios: 'frios', 'Caixa 1': 'caixa1', 'Caixa 2': 'caixa2' }, a1 = secao(GDD, '### A.1');
for (const [nome, quem, objeto, fila] of tabela(a1)) {
  const p = POSTOS_PLANTA[POSTO[nome]];
  igual(p.lugar, pares(quem)[0], nome); igual(p.fila, pares(fila), 'fila ' + nome);
  if (nome === 'Padaria') igual([p.objeto.assadeiraDe, p.objeto.assadeiraAte], [[5.45, 14.65], [5.65, 14.65]]); else igual(Object.values(p.objeto), pares(objeto), 'objeto ' + nome);
}
igual([ENTRADA.x0, ENTRADA.x1], nums(/entrada em X de ([^,]+(?:,\d)?) a \d/.exec(a1)[0]));
igual([SAIDAS.caixa1, SAIDAS.caixa2, PONTOS.cestinhas, PONTOS.forno, PONTOS.fornoPorta, PONTOS.carrinho], [[4.3, 0], [1.95, 0], [6.35, 1.1], [1.15, 16.6], [1.15, 15.6], [2.7, 14.25]]);
for (const p of [SAIDAS.caixa1, SAIDAS.caixa2, PONTOS.cestinhas, PONTOS.forno, PONTOS.fornoPorta, PONTOS.carrinho, PONTOS.quadro, PONTOS.quadroPega, PONTOS.freezer, PONTOS.freezerPega]) assert.ok(pares(a1).some(q => q[0] === p[0] && q[1] === p[1]), 'ponto ' + p);

// Anexo A.2
const deProduto = Object.fromEntries(Object.values(PRODUTOS).map(p => [p.nome, p])), linhas = tabela(secao(GDD, '### A.2'));
igual(linhas.length, Object.keys(PRODUTOS).length);
for (const [nome, preco, vaga, peso, roupa, leitor] of linhas) {
  const p = deProduto[nome]; assert.ok(p, 'produto ' + nome);
  igual(p.preco, nums(preco)[0], nome); igual(p.roupa, roupa === 'sim', nome); assert.ok(semAcento(leitor).startsWith(p.leitor.slice(0, 5)), nome + ' no leitor');
  if (p.vaga) { const v = VAGAS[p.vaga]; igual([v.x, v.z], pares(vaga)[0], 'vaga ' + nome); igual(v.zona, vaga.split(',')[0]); igual(zonaDe(v.x, v.z), v.zona, 'zona ' + nome); }
  if (/^\d/.test(peso)) igual(p.chance ? Math.round(p.chance * 100) : p.peso, nums(peso)[0], 'peso ' + nome);
}
igual(PRODUTOS.ovos.desde, 6); igual(PRODUTOS.frios.desde, 3); igual(VAOS.length, 13);

// jeitos, fregueses e conversas
for (const [nome, parte, passo, itens, k] of tabela(secao(GDD, '### 8.2'))) { const j = JEITOS[semAcento(nome)]; igual([Math.round(j.parte * 100), j.passo, j.itens, j.k], [nums(parte)[0], nums(passo)[0], nums(itens), nums(k)[0]], nome); }
const PROD = { cafe: 'cafe', leite: 'leite', lata: 'lata', ovos: 'ovos', suco: 'suco', biscoito: 'biscoito', chocolate: 'chocolate', sabao: 'sabao', salgadinho: 'salgadinho', arroz: 'arroz', 'garrafa grande': 'garrafa', congelado: 'congelado' };
const t14 = tabela(secao(GDD, '### 14.2')); igual(t14.length, 16);
for (const [n, nome, idade, jeito, costume, presente] of t14) {
  const f = FREGUESES[n]; igual([f.nome, f.idade, f.jeito], [nome, num(idade), semAcento(jeito).replace(/a$/, x => semAcento(jeito) === 'pesquisadora' || semAcento(jeito) === 'passeadora' ? '' : semAcento(jeito) === 'direta' ? 'o' : x)], nome);
  const c = { itens: [] };
  for (const parte of costume.split(', ')) { const [, q, o] = /^(\d+) (.+)$/.exec(parte); if (/^pão|^pães/.test(o)) c.pao = num(q); else if (o === 'g') c.frios = num(q); else c.itens.push(PROD[semAcento(o)]); }
  igual({ ...f.costume }, c, 'costume ' + nome);
  igual(f.presente ? semAcento(f.presente.nome) : '', semAcento(presente.split(':')[0]), 'presente ' + nome);
  assert.ok(Math.abs(1.68 + .18 * f.aparencia.altura - f.altura) < .001, 'altura ' + nome); igual(f.aparencia.assinatura, f.n);
}
const conversas = new Set([...secao(GDD, '### A.4').matchAll(/(\d+) com (\d+)/g)].flatMap(m => [m[1] + '-' + m[2], m[2] + '-' + m[1]]));
igual(new Set(Object.values(FREGUESES).flatMap(f => f.conversa.map(o => f.n + '-' + o))), conversas);

// Anexo B
const CAM = { Padaria: 'padaria', Frios: 'frios', 'Caixa 1': 'caixa1', 'Caixa 2': 'caixa2', 'Capa e porta': 'capa', 'Rua, janelas': 'ruaJanelas', 'Rua, equipe': 'ruaEquipe', 'Lívia, Levar': 'liviaLevar', 'Lívia, Cecilia': 'liviaCecilia' };
const camera = s => { const m = /p \(([^)]+)\) m \(([^)]+)\) (\d+)°/.exec(s); return m && { p: nums(m[1]), m: nums(m[2]), campo: num(m[3]) }; };
let cams = 0;
for (const [nome, emPe, deitado] of tabela(secao(GDD, '## Anexo B'))) {
  if (nome === 'Geral') { igual([GERAL.emPe.giro, GERAL.emPe.inclinacao, GERAL.emPe.campo, GERAL.margem * 100], nums(emPe).slice(0, 4)); igual([GERAL.deitado.giro, GERAL.deitado.inclinacao], nums(deitado)); continue; }
  if (nome === 'De perto') { igual([PERTO.dist, PERTO.altura, PERTO.mira, PERTO.campo.emPe, PERTO.campo.deitado], [...nums(emPe), ...nums(deitado)]); continue; }
  const c = CAMERAS[CAM[nome]], a = camera(emPe); cams++;
  igual(c.emPe, a, nome); igual(c.deitado, camera(deitado) || { ...a, campo: nums(deitado)[0] }, nome + ' deitado');
}
igual(cams, Object.keys(CAMERAS).length); igual(PORTA_ATE_Z, -6);

// porta (13.2) e falas (Anexo D)
igual(PORTA.borda, [0, 1.3, 1.65, 2, 2.35, 2.75, 3.3]); assert.match(secao(GDD, '### 13.2'), /2,75 \/ 2,35 \/ 2,0 \/ 1,65 \/ 1,3 \/ 0 para 5, 4, 3, 2, 1 e 0 palmos; escancarada, 3,3/);
const ditas = new Set([...Object.values(FALAS), falaPao(6)]);
for (const [, frases] of tabela(secao(GDD, '## Anexo D'))) for (const m of frases.matchAll(/"([^"]+)"/g)) { contas++; assert.ok(ditas.has(m[1]), 'fala: ' + m[1]); }
for (const f of ditas) assert.ok(f.split(' ').length <= 6, 'fala longa: ' + f);

// ARQUITETURA 7.1: caixas
const mapa = secao(ARQ, '### 7.1').replace(/```/g, '').split(/[|\n]/).map(s => s.trim()).filter(s => /^[a-z]\w+ [\d.]/.test(s));
let moveis = 0;
for (const s of mapa) {
  const [nome] = s.split(' '), v = (s.slice(nome.length).match(/\d*\.?\d+/g) || []).map(Number); moveis++;
  assert.ok(MOVEIS[nome], nome);
  if (nome === 'postesCorrente') igual(MOVEIS[nome].discos, [[1, .35, .1], [2.5, .35, .1]]);
  else if (nome.startsWith('bracos')) igual(MOVEIS[nome].caixas, [[v[0], v[1], .95, 1.45], [v[0], v[1], 2.65, 3.15]], nome);
  else igual(MOVEIS[nome].caixas, [v.slice(0, 4)], nome);
}
igual(moveis, Object.keys(MOVEIS).length);

// ARQUITETURA 8 e 9: nomes e campos
const cmd = new Set(tabela(secao(ARQ, '## 8.')).flatMap(l => crases(l[0]))); igual(new Set(Object.keys(COMANDOS)), cmd);
const ev = {};
for (const [nomes, dados] of tabela(secao(ARQ, '### 9.2'))) {
  if (nomes === '`livia.*`') { Object.assign(ev, { 'livia.rodada': ['rodada'], 'livia.toque': ['certo', 'alvo'], 'livia.conta': ['n'], 'livia.nota': ['i'], 'livia.ajuda': ['passo'], 'livia.acabou': [] }); continue; }
  const n = crases(nomes), partes = dados.split(' · ').length === n.length || n.length === 1 ? (n.length === 1 ? [dados] : dados.split(' · ')) : dados.replace(/^· /, ' · ').split('·');
  n.forEach((x, i) => { const p = partes.length === 1 ? partes[0] : partes[i] || ''; const c = crases(p)[0]; ev[x] = c ? c.split(/,\s*/).map(k => k.split(':')[0].replace(/[\[\]?]/g, '').trim()).filter(Boolean) : []; });
}
igual(new Set(Object.keys(EVENTOS)), new Set(Object.keys(ev)));
for (const k in ev) { contas++; const tem = EVENTOS[k].split(' ').map(x => x.replace('?', '')); for (const c of ev[k]) assert.ok(tem.includes(c), `${k}: falta o campo ${c}`); }
igual(new Set(Object.keys(EVENTOS_APP)), new Set([...secao(ARQ, '### 9.4').matchAll(/`([\w.]+) \{/g)].map(m => m[1])));

// ARQUITETURA 11 e 12.3
const acoes = new Set(tabela(secao(ARQ, '### 12.3')).flatMap(l => crases(l[1])).flatMap(s => s.split(' ')).filter(s => !s.includes('gesto(')));
igual(new Set(Object.keys(ACOES)), acoes); for (const k in ACOES) if (ACOES[k].reserva) assert.ok(ACOES[ACOES[k].reserva] && !ACOES[ACOES[k].reserva].reserva, 'reserva de ' + k);
const arte11 = secao(ARQ, '### 11.4').match(/`(pisca_L [^`]+)`[\s\S]*?LOD 1: `([^`]+)`[\s\S]*?ARTE 5\.4\): `([^`]+)`/);
igual(MORPHS, arte11[1].split(' ')); igual(MORPHS_LOD1, arte11[2].split(' ')); igual(new Set(Object.keys(EXPRESSOES)), new Set([...arte11[3].split(' '), 'quase']));
for (const k in EXPRESSOES) for (const m in EXPRESSOES[k].m) assert.ok(MORPHS.includes(m), k + ': ' + m);
igual([Object.keys(OSSOS).length, DEFORMAM.length], [47, 40]);
const esqueleto = JSON.parse(le('src/contratos/esqueleto.json')).ossos; igual(Object.fromEntries(Object.entries(esqueleto).map(([k, o]) => [k, o.pai])), OSSOS);

// nada em cima de nada: vagas, filas e postos livres dos móveis com o raio de quem fica ali
const distancia = (o, x, z) => o.r ? Math.hypot(x - o.x0, z - o.z0) - o.r : Math.hypot(Math.max(o.x0 - x, 0, x - o.x1), Math.max(o.z0 - z, 0, z - o.z1));
const livre = (nome, [x, z], raio, fora = []) => { for (const o of OBSTACULOS) if (!fora.includes(o.movel) && o.so !== 'presa') { contas++; assert.ok(distancia(o, x, z) >= raio - 1e-9, `${nome} a ${distancia(o, x, z).toFixed(3)} m de ${o.movel}`); } };
for (const k in VAGAS) livre('vaga ' + k, [VAGAS[k].x, VAGAS[k].z], RAIOS.pessoa);
for (const k in POSTOS_PLANTA) { const p = POSTOS_PLANTA[k]; livre('posto ' + k, p.lugar, k === 'caixa2' ? RAIOS.kethelyn : 0, ['banco']); p.fila.forEach((v, i) => { livre(`fila ${k} ${i}`, v, RAIOS.espremido); if (i) assert.ok(Math.hypot(v[0] - p.fila[i - 1][0], v[1] - p.fila[i - 1][1]) >= RAIOS.conforto - 1e-9, `fila ${k}: lugares ${i - 1} e ${i} colados`); }); }

// lei 5: segredo da simulação só em src/sim e src/app/qa.js (ARQUITETURA 9.3)
for (const f of fs.readdirSync(new URL('src/', raiz), { recursive: true }).map(String)) {
  if (!f.endsWith('.js') || /^(sim|substitutos|contratos)\b/.test(f) || f === 'app/qa.js') continue;
  const t = le('src/' + f).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''); for (const p of [/\bmotivo\b/, /\btentacao\b/, /\bsegredos?\b/, /\.qa\b/]) { if (p.source.includes('motivo') && /^(ui|som)\//.test(f)) continue; assert.ok(!p.test(t), `src/${f} mexe em segredo da simulação (${p})`); }
}
console.log(`${contas} conferências`);
