// Confere os .glb prontos (ARQUITETURA 21.3): nomes, esqueleto, morphs, UV da luz, clipes, triângulos, peso e móvel fora do obstáculo.
//   node tools/confere-glb.mjs                      tudo em recursos/
//   node tools/confere-glb.mjs recursos/gente/rachel.glb ...
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { RAIZ } from './manifesto.mjs';
import { ACESSORIOS, ACOES, ELENCO, MORPHS, MORPHS_FORMA, MORPHS_LOD1, OSSOS, PARTES_CLIENTE, PECAS_MOVEIS } from '../src/contratos/nomes.js';
import { MOVEIS } from '../src/contratos/planta.js';
import { PERTENCES, PRODUTOS } from '../src/contratos/produtos.js';

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

/** Teto em KB por arquivo (seção 20). */
const PESO = { 'cena/loja.glb': 1000, 'cena/rua.glb': 500, 'cena/produtos.glb': 400, 'cena/festa.glb': 900, 'gente/clientes-base.glb': 700, 'gente/clientes.glb': 2000, 'clipes/base.glb': 300, 'clipes/mais.glb': 600, 'postos/postos.glb': 400 };
for (const k in ELENCO) PESO[ELENCO[k].arquivo] = 280;
/** Triângulos por LOD (11.5 e ARTE 19.1). */
const TRI = { elenco: [24000, 8000, 1500], cliente: [12000, 5000, 1200] };
const FOLGA_MOVEL = .03, OUTROS_PR = ['cestinha', 'sacola', 'etiqueta', 'saquinho'];

const ate = (n, zero = 0) => n === 0 ? '' : `_(${Array.from({ length: n }, (_, i) => i + zero).join('|')})`;
const partes = Object.entries(PARTES_CLIENTE).map(([p, n]) => p + ate(n)).concat(`ac_(${ACESSORIOS.join('|')})`, 'ass' + ate(16, 1));
const MALHAS_CLIENTE = new RegExp(`^m[12]?_(${partes.join('|')})$`), MALHAS_ELENCO = /^m_(corpo|rosto|cabelo|oculos|lod1|lod2)$/;
const PM = new RegExp(`^pm_(${Object.entries(PECAS_MOVEIS).map(([p, n]) => p + (p === 'presente' ? ate(n, 1) : ate(n))).join('|')})$`);

const gira = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))) * 180 / Math.PI;
const triDe = m => m.listPrimitives().reduce((s, p) => s + (p.getIndices() || p.getAttribute('POSITION')).getCount() / 3, 0);
const morphsDe = m => /** @type {string[]} */ (m.getExtras().targetNames) || [];

// giro de repouso de referência: o do boneco, feito direto de contratos/esqueleto.json
const referencia = {};
for (const n of (await io.read(path.join(RAIZ, 'src/substitutos/boneco.glb'))).getRoot().listNodes()) if (n.getName() in OSSOS) referencia[n.getName()] = n.getRotation();

/** @returns {Promise<{erros:string[], avisos:string[], conta:string}>} */
async function confere(arq) {
  const erros = [], avisos = [], erro = m => erros.push(m), aviso = m => avisos.push(m), nome = path.relative(path.join(RAIZ, 'recursos'), path.resolve(arq)).split(path.sep).join('/');
  const r = (await io.read(arq)).getRoot(), nos = r.listNodes(), malhas = nos.filter(n => n.getMesh()), kb = fs.statSync(arq).size / 1024, ehClipe = nome.startsWith('clipes/');
  const elenco = Object.values(ELENCO).some(e => e.arquivo === nome) || nome.includes('substitutos/'), cliente = /clientes/.test(nome);

  const vistos = new Set();
  for (const n of nos) {
    const k = n.getName();
    if (vistos.has(k)) erro(`nó repetido: ${k}`); vistos.add(k);
    if (k in OSSOS || k === 'esqueleto') continue;
    if (/[ .:]/.test(k)) erro(`nome com ponto, espaço ou dois-pontos: "${k}"`);
    const m = /^(es|mv|pm|pr|pt|jn|m[12]?)_(.+)$/.exec(k);
    if (!m) { erro(`nome fora da tabela: "${k}"`); continue; }
    if (m[1] === 'mv' && !MOVEIS[m[2]]) erro(`${k}: móvel que não está em MOVEIS`);
    if (m[1] === 'pm' && !PM.test(k)) erro(`${k}: peça que não está em PECAS_MOVEIS`);
    if (m[1] === 'pr' && !PRODUTOS[m[2]] && !PERTENCES[m[2]] && !OUTROS_PR.includes(m[2])) aviso(`${k}: não é produto, pertence nem ${OUTROS_PR.join(', ')}`);
    if (m[1] === 'jn' && !/^jn_([1-9]|1[0-6])$/.test(k)) erro(`${k}: janela vai de 1 a 16`);
    if (/^m[12]?$/.test(m[1]) && !(cliente ? MALHAS_CLIENTE : MALHAS_ELENCO).test(k)) erro(`${k}: malha de gente fora da lista`);
    if (n.getScale().some(v => v < 0)) erro(`${k}: escala negativa`);
  }
  for (const m of r.listMaterials()) if (!m.getName().startsWith('mat_')) erro(`material sem mat_: "${m.getName()}"`);
  if (r.listExtensionsUsed().some(e => e.extensionName === 'KHR_lights_punctual') || r.listCameras().length) erro('luz ou câmera no arquivo');

  // esqueleto
  if (r.listSkins().length || ehClipe) {
    const ossos = nos.filter(n => n.getName() in OSSOS), faltam = Object.keys(OSSOS).filter(o => !vistos.has(o));
    if (faltam.length) erro('faltam ossos: ' + faltam.join(' '));
    for (const n of ossos) { const g = gira(n.getRotation(), referencia[n.getName()]); if (g > .5) erro(`${n.getName()}: repouso girado ${g.toFixed(1)} graus da referência`); }
    for (const n of ossos) { const pai = n.getParentNode(), k = pai ? pai.getName() : null, quer = OSSOS[n.getName()]; if (quer && k !== quer) erro(`${n.getName()}: pai é ${k}, devia ser ${quer}`); }
    if (nos.filter(n => n.getName() === 'raiz').length > 1) erro('mais de um esqueleto');
    for (const n of malhas) if (n.getSkin()) {   // todos os 47 viajam no esqueleto; soquete só não pode ter peso
      const js = n.getSkin().listJoints().map(j => j.getName()); if (js.length > 47) erro(`${n.getName()}: ${js.length} ossos no esqueleto`);
      const com = new Set(); for (const p of n.getMesh().listPrimitives()) { const J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'); for (let i = 0; J && i < J.getCount(); i++) { const j = J.getElement(i, []), w = W.getElement(i, []); for (let q = 0; q < 4; q++) if (w[q] > .01) com.add(js[j[q]]); } }
      for (const o of com) if (o.startsWith('soq_')) erro(`${n.getName()}: peso no soquete ${o}`);
    }
  }

  // malhas
  const lods = [{}, {}, {}];
  for (const n of malhas) {
    const k = n.getName(), m = n.getMesh(), t = triDe(m), morphs = morphsDe(m);
    if (k.startsWith('mv_') && m.listPrimitives().some(p => !p.getAttribute('TEXCOORD_1'))) erro(`${k}: sem UV1 (luz)`);
    if (/^m[12]?_/.test(k)) {
      if (!n.getSkin()) erro(`${k}: sem esqueleto`);
      if (k === 'm_rosto' || /^m_rosto_/.test(k)) { const f = MORPHS.filter(x => !morphs.includes(x)); if (f.length) erro(`${k}: faltam morphs ${f.join(' ')}`); }
      if (k === 'm_lod1' || /^m1_rosto_/.test(k)) { const f = MORPHS_LOD1.filter(x => !morphs.includes(x)); if (f.length) erro(`${k}: faltam morphs ${f.join(' ')}`); }
      if (/^m[12]?_(corpo|cima|baixo)_/.test(k)) { const f = MORPHS_FORMA.filter(x => !morphs.includes(x)); if (f.length) erro(`${k}: faltam morphs ${f.join(' ')}`); }
      if (m.listPrimitives().some(p => p.getAttribute('JOINTS_1'))) erro(`${k}: mais de 4 ossos por vértice`);
      if (m.listPrimitives().some(p => p.listTargets().some(x => x.getAttribute('NORMAL')))) aviso(`${k}: morph com normal, dobra a memória`);
      const lod = k === 'm_lod1' || k.startsWith('m1_') ? 1 : k === 'm_lod2' || k.startsWith('m2_') ? 2 : 0, grupo = cliente ? k.split('_')[1] : k;
      lods[lod][grupo] = Math.max(lods[lod][grupo] || 0, t);          // cliente: a maior peça de cada grupo
    }
    if (k.startsWith('mv_') && MOVEIS[k.slice(3)]) {
      // caixa da malha na planta: X = x, Z = -z. Aqui só se vê o contorno somado das caixas do móvel
      const b = getBounds(n), o = MOVEIS[k.slice(3)], cs = [...(o.caixas || []), ...(o.discos || []).map(([x, z, q]) => [x - q, x + q, z - q, z + q])];
      const c = [Math.min(...cs.map(v => v[0])), Math.max(...cs.map(v => v[1])), Math.min(...cs.map(v => v[2])), Math.max(...cs.map(v => v[3]))];
      const passa = [c[0] - b.min[0], b.max[0] - c[1], c[2] + b.max[2], -b.min[2] - c[3]], pior = Math.max(...passa);
      if (pior > FOLGA_MOVEL) erro(`${k}: passa ${(pior * 100).toFixed(0)} cm do obstáculo (${['X menor', 'X maior', 'Z menor', 'Z maior'][passa.indexOf(pior)]})`);
    }
  }
  if (elenco || cliente) lods.forEach((l, i) => { const t = Object.values(l).reduce((a, b) => a + b, 0), teto = TRI[cliente ? 'cliente' : 'elenco'][i]; if (t > teto) erro(`LOD ${i}: ${t} triângulos, teto ${teto}`); });
  if (elenco) for (const k of ['m_corpo', 'm_rosto']) if (!vistos.has(k)) erro('falta ' + k);

  // clipes
  if (ehClipe) {
    if (malhas.length) erro('arquivo de clipes com malha');
    const etapa = nome.includes('base') ? 1 : 2, tem = r.listAnimations().map(a => a.getName());
    for (const a of r.listAnimations()) {
      const k = a.getName(), acao = ACOES[k]; let fim = 0;
      if (!acao) { erro(`clipe ${k}: não está em ACOES`); continue; }
      for (const c of a.listChannels()) {
        const alvo = c.getTargetNode().getName(), p = c.getTargetPath(), t = c.getSampler().getInput(); fim = Math.max(fim, t.getMax([])[0]);
        if (!(p === 'rotation' && !alvo.startsWith('soq_')) && !(p === 'translation' && alvo === 'quadril')) erro(`clipe ${k}: faixa proibida ${alvo}.${p}`);
        if (t.getMin([])[0] > 1e-4) erro(`clipe ${k}: ${alvo} não começa no zero`);
        const v = c.getSampler().getOutput(), q0 = v.getElement(0, []), q1 = v.getElement(v.getCount() - 1, []);
        if (acao.laco && (p === 'rotation' ? gira(q0, q1) > 1 : Math.hypot(...q0.map((x, i) => x - q1[i])) > .005)) erro(`clipe ${k}: não fecha o laço em ${alvo}`);
      }
      if (Math.abs(fim - acao.dur) > .051) aviso(`clipe ${k}: ${fim.toFixed(2)} s, ACOES diz ${acao.dur.toFixed(2)}`);
      if (acao.etapa !== etapa) aviso(`clipe ${k}: é da etapa ${acao.etapa}`);
    }
    const faltam = Object.keys(ACOES).filter(k => ACOES[k].etapa === etapa && !tem.includes(k) && !ACOES[k].reserva);
    if (faltam.length) aviso(`faltam clipes sem reserva: ${faltam.join(' ')}`);
  }
  if (PESO[nome] && kb > PESO[nome]) erro(`${kb.toFixed(0)} KB, teto ${PESO[nome]}`);
  const tri = malhas.reduce((s, n) => s + triDe(n.getMesh()), 0);
  return { erros, avisos, conta: `${kb.toFixed(0)} KB, ${nos.length} nós, ${tri} triângulos${r.listAnimations().length ? `, ${r.listAnimations().length} clipes` : ''}` };
}

const pasta = path.join(RAIZ, 'recursos'), pedidos = process.argv.slice(2);
const lista = pedidos.length ? pedidos : fs.existsSync(pasta) ? fs.readdirSync(pasta, { recursive: true }).map(String).filter(f => f.endsWith('.glb')).sort().map(f => path.join(pasta, f)) : [];
let ruins = 0;
for (const f of lista) {
  const { erros, avisos, conta } = await confere(f).catch(e => ({ erros: ['não abre: ' + (e.stack || e)], avisos: [], conta: '' }));
  console.log(`${erros.length ? 'FALHOU' : 'certo '} ${path.relative(RAIZ, path.resolve(f))}  ${conta}`);
  for (const e of erros) console.log('   erro: ' + e); for (const a of avisos) console.log('   aviso: ' + a);
  if (erros.length) ruins++;
}
if (!lista.length) console.log('nenhum .glb em recursos/ ainda');
process.exit(ruins ? 1 : 0);
