// Fumaça do A8 (ARQUITETURA 24): capa -> dia 1 com robô -> cupom -> replay -> dia 2 em 4 telas; modo da Lívia; versão nova só na capa; contexto perdido; peso.
//   node testes/tela/fumaca.mjs --saida=/tmp/mix-A8 [--so=dia|cedo|livia|comum|versao|contexto|peso] [--tela=390x844] [--fotos=/tmp/mix-A8/fumaca] [--url=falso=ui]
// Nada aqui espera tempo real, fora as pausas da rua, que o próprio teste adianta.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { serve } from '../../tools/serve.mjs';
import { abre, abreNavegador } from '../../tools/foto.mjs';
import { RAIZ, TETO, faz } from '../../tools/manifesto.mjs';

const o = Object.fromEntries(process.argv.slice(2).map(a => { const m = /^--([\w-]+)=([\s\S]*)$/.exec(a); if (!m) throw new Error('não entendi ' + a); return [m[1], m[2]]; }));
const saida = o.saida || 'dist', so = o.so ? o.so.split(',') : null, telas = (o.tela || '390x844,844x390,320x568,1440x900').split(',').map(t => t.split('x').map(Number));
const falhas = [];
const confere = (nome, certo, detalhe = '') => { console.log(`${certo ? 'certo ' : 'FALHOU'} ${nome}${detalhe ? '  ' + detalhe : ''}`); if (!certo) falhas.push(nome); };
const quer = n => !so || so.includes(n);
const app = p => p.evaluate(() => window.__jogo.app());
const foto = async (p, nome) => { if (o.fotos) { fs.mkdirSync(o.fotos, { recursive: true }); await p.screenshot({ path: path.join(o.fotos, nome + '.png') }); } };

/** Adianta a rua ou o replay até o app mostrar a tela pedida ou chegar ao estado pedido. */
async function adianta(p, chegou, vezes = 80) {
  for (let i = 0; i < vezes; i++) {
    const s = await p.evaluate(() => ({ app: window.__jogo.app(), tela: window.__jogo.tela() }));
    if (chegou(s)) return s;
    await p.evaluate(() => { window.__jogo.avanca(.2); window.__jogo.segue(); });
    await p.waitForTimeout(20);
  }
  return null;
}
/** Roda até a fase FIM, em pedaços para a apresentação participar. */
async function ateOFim(p, max = 500) {
  const visto = new Set();
  for (let t = 0; t < max; t += 15) {
    for (const n of await p.evaluate(() => [...new Set(window.__jogo.avanca(15).map(e => e.nome))])) visto.add(n);
    if (!['ABRIR', 'LOJA', 'ULTIMOS', 'FECHAR'].includes(await app(p))) return visto;
  }
  return null;
}

const s = await serve({ saida }), n = await abreNavegador();
try {
  if (quer('dia')) for (const [l, a] of telas) {
    const t0 = Date.now(), eu = `dia ${l}x${a}: `, { p, erros } = await abre(n, s.url, { l, a, extra: 'robo=bom' + (o.url ? '&' + o.url : '') });
    confere(eu + 'capa', await app(p) === 'CAPA'); await foto(p, `capa-${l}`);
    // abre arrastando a porta de verdade, sem gancho
    const alca = await p.evaluate(() => window.__jogo.alvo('porta.alca'));
    if (alca) { await p.mouse.move(alca.x, alca.y); await p.mouse.down(); await p.evaluate(() => window.__jogo.avanca(.1)); for (let i = 1; i <= 8; i++) { await p.mouse.move(alca.x, alca.y - i * a / 16); await p.evaluate(() => window.__jogo.avanca(.1)); } await p.mouse.up(); }
    await p.evaluate(() => window.__jogo.ate(() => window.__jogo.app() === 'LOJA', 20));
    confere(eu + 'abriu puxando a porta', !!alca && await app(p) === 'LOJA');
    await p.evaluate(() => window.__jogo.avanca(40)); await foto(p, `geral-${l}`);
    for (const posto of ['padaria', 'caixa1', 'frios', 'caixa2']) { await p.evaluate(q => window.__jogo.vai({ modo: 'POSTO', posto: q }), posto); await p.evaluate(() => window.__jogo.avanca(3)); await foto(p, `${posto}-${l}`); }
    await p.evaluate(() => window.__jogo.vai({ modo: 'GERAL' }));
    const visto = await ateOFim(p);
    confere(eu + 'dia inteiro', !!visto, visto ? `${visto.size} eventos diferentes, acabou em ${await app(p)}` : `parou em ${await app(p)}`);
    await foto(p, `rua-${l}`);
    confere(eu + 'cupom', !!await adianta(p, x => x.tela === 'cupom')); await foto(p, `cupom-${l}`);
    const dia1 = await p.evaluate(() => window.__jogo.estado().dia);
    await p.evaluate(() => window.__jogo.segue());
    confere(eu + 'volta à capa', !!await adianta(p, x => x.app === 'CAPA'));
    confere(eu + 'capa do dia seguinte', await p.evaluate(() => window.__jogo.estado().dia) === dia1 + 1);
    await p.evaluate(() => window.__jogo.comeca({ dia: 2, semente: 2 })); await p.evaluate(() => window.__jogo.avanca(30));
    confere(eu + 'dia 2', await app(p) === 'LOJA');
    const e = await erros(); confere(eu + 'sem erro nem aviso', !e.length, e.length ? '\n   ' + e.slice(0, 12).join('\n   ') : `${((Date.now() - t0) / 1000).toFixed(0)} s`);
    await p.close();
  }
  if (quer('cedo')) {
    const { p, erros } = await abre(n, s.url, { extra: o.url || '' });
    await p.evaluate(() => window.__jogo.comeca()); await p.evaluate(() => { window.__jogo.avanca(40); window.__jogo.provoca('porta0'); window.__jogo.avanca(1); });
    confere('fechou cedo: estado', await app(p) === 'FECHOU_CEDO');
    confere('fechou cedo: cupom', !!await adianta(p, x => x.tela === 'cupom')); await p.evaluate(() => window.__jogo.segue());
    confere('fechou cedo: repete o mesmo dia', !!await adianta(p, x => x.app === 'CAPA') && await p.evaluate(() => window.__jogo.estado().dia) === 1);
    const e = await erros(); confere('fechou cedo: sem erro nem aviso', !e.length, e.join('\n')); await p.close();
  }
  if (quer('livia')) {
    const { p, erros } = await abre(n, s.url, { extra: o.url || '' });
    await p.evaluate(() => window.__jogo.comeca({ modo: 'livia', semente: 3 })); await p.evaluate(() => window.__jogo.avanca(4)); await foto(p, 'livia');
    confere('livia: até o fim sem tocar em nada', await p.evaluate(() => window.__jogo.ate('livia.acabou', 900)));
    await p.evaluate(() => window.__jogo.ate(() => window.__jogo.app() === 'RUA', 60));
    confere('livia: cupom', await p.evaluate(() => window.__jogo.tela()) === 'cupom'); await foto(p, 'livia-cupom');
    await p.evaluate(() => window.__jogo.segue()); confere('livia: volta à capa', !!await adianta(p, x => x.app === 'CAPA'));
    const e = await erros(); confere('livia: sem erro nem aviso', !e.length, e.length ? '\n   ' + e.slice(0, 12).join('\n   ') : ''); await p.close();
  }
  if (quer('contexto')) {
    const { p, erros } = await abre(n, s.url, { extra: o.url || '' });
    await p.evaluate(() => window.__jogo.comeca()); await p.evaluate(() => window.__jogo.avanca(10));
    await p.evaluate(async () => {
      const x = /** @type {any} */ (document.querySelector('#palco canvas')).getContext('webgl2').getExtension('WEBGL_lose_context'), c = document.querySelector('#palco canvas');
      const vez = nome => new Promise(r => c.addEventListener(nome, () => setTimeout(r, 0), { once: true }));
      const a = vez('webglcontextlost'); x.loseContext(); await a; const b = vez('webglcontextrestored'); setTimeout(() => x.restoreContext(), 50); await b;
    });
    confere('contexto perdido: volta na pausa', await app(p) === 'PAUSA');
    await p.evaluate(() => { window.__jogo.pausa(false); window.__jogo.avanca(5); });
    const e = (await erros()).filter(x => !/context/i.test(x)); confere('contexto perdido: segue o dia', await app(p) === 'LOJA' && !e.length, e.join('\n')); await p.close();
  }
  if (quer('comum')) {
    // sem ?qa=1, em tempo real, como quem joga: a capa abre, a porta sobe no dedo e nada de gancho aparece
    const p = await n.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true }), url = s.url + 'novo.html' + (o.url ? '?' + o.url : '');
    await p.goto(url); await p.waitForTimeout(2500);
    confere('sem qa: só versao, erros e faltando', (await p.evaluate(() => Object.keys(window.__jogo).sort().join())) === 'erros,faltando,versao');
    confere('sem qa: sem erro', !(await p.evaluate(() => window.__jogo.erros.length)), (await p.evaluate(() => window.__jogo.erros)).join('\n')); await foto(p, 'comum'); await p.close();
    // sem WebGL2: avisa e não baixa nada
    const q = await n.newPage({ viewport: { width: 390, height: 844 } }), pedidos = []; q.on('request', r => { if (/recursos\//.test(r.url())) pedidos.push(r.url()); });
    await q.addInitScript(() => { const de = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = /** @type {any} */ (function (t, ...x) { return /webgl/.test(t) ? null : de.call(this, t, ...x); }); });
    await q.goto(url); await q.waitForTimeout(800); const texto = await q.evaluate(() => document.getElementById('ui').innerText);
    confere('sem WebGL2: avisa e não baixa recurso', /3D/.test(texto) && !pedidos.length && !(await q.evaluate(() => window.__jogo.erros.length)), texto.replace(/\s+/g, ' ')); await foto(q, 'sem-webgl'); await q.close();
  }
  if (quer('versao')) {
    let nova = '30';
    const v = await serve({ saida, troca: c => c === 'versao.txt' ? nova : c === 'novo.html' ? fs.readFileSync(path.join(RAIZ, 'novo.html'), 'utf8').replace('dist/jogo.js"', 'dist/jogo.js?v=30"') : null });
    const p = await n.newPage({ viewport: { width: 390, height: 844 } });
    // o jogo confere no máximo a cada 30 s: o teste adianta o relógio da página em vez de esperar
    await p.addInitScript(() => { const de = performance.now.bind(performance); /** @type {any} */ (window).__soma = 0; performance.now = () => de() + /** @type {any} */ (window).__soma; });
    await p.goto(v.url + 'novo.html?qa=1'); await p.waitForFunction('window.__jogo && window.__jogo.pronto'); await p.evaluate(() => window.__jogo.pronto);
    const olha = () => p.evaluate(() => { /** @type {any} */ (window).__soma += 40000; document.dispatchEvent(new Event('visibilitychange')); });
    await olha(); await p.waitForTimeout(400); confere('versão igual: não recarrega', p.url().endsWith('?qa=1'));
    await p.evaluate(() => { window.__jogo.congela(true); return window.__jogo.comeca(); });
    nova = '31'; await olha(); await p.waitForTimeout(400); confere('versão nova no meio do dia: não recarrega', p.url().endsWith('?qa=1') && await app(p) === 'LOJA');
    await p.evaluate(() => window.__jogo.capa()).catch(() => {}); await p.waitForURL('**/novo.html?n=31', { timeout: 10000 }).catch(() => {}); confere('versão nova na capa: recarrega', p.url().endsWith('?n=31'));
    await p.waitForFunction('window.__jogo'); let voltas = 0; p.on('framenavigated', () => voltas++); await p.waitForTimeout(1500); confere('versão nova: uma vez só, sem laço', voltas === 0);
    await p.close(); v.fecha();
  }
} finally { await n.close(); s.fecha(); }
if (quer('peso')) {
  const kb = b => (b / 1024).toFixed(0) + ' KB', { itens } = faz(), e2 = itens.filter(i => i.e === 2).reduce((x, i) => x + i.b, 0), tudo = itens.reduce((x, i) => x + i.b, 0);
  const gz = zlib.gzipSync(fs.readFileSync(path.resolve(RAIZ, saida, 'jogo.js')), { level: 9 }).length;
  confere('peso: pacote até 260 KB com gzip', gz <= 260 * 1024, kb(gz));
  confere('peso: etapa 2 até 6 MB', e2 + gz <= TETO[2], kb(e2)); confere('peso: tudo até 12 MB', tudo + gz <= TETO.tudo, kb(tudo));
}
console.log(falhas.length ? `\n${falhas.length} falha(s)` : '\nfumaça verde');
process.exit(falhas.length ? 1 : 0);
