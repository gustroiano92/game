// Captura do jogo sem depender de tempo real: congela, começa, avança e fotografa (ARQUITETURA 23).
//   node tools/foto.mjs --saida=/tmp/mix-A3 --para=/tmp/mix-A3/geral.png --tela=390x844 --avanca=20 --vai=POSTO:padaria
//   --capa (não começa o dia)  --dia=1 --semente=1 --modo=normal|livia  --url="falso=gente&linhas=1&nivel=A"  --js="__jogo.provoca('poca')"
//   --espera=nome.do.evento   --vai= GERAL | POSTO:nome | PERTO:id | RUA:equipe | PORTA
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
/** Software: nunca medir velocidade aqui. */
export const abreNavegador = () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
/** @param {string} t 'POSTO:padaria' */
export function destino(t) { const [modo, x] = t.split(':'); return { modo, ...(modo === 'POSTO' ? { posto: x } : modo === 'PERTO' ? { pessoa: x } : x ? { quadro: x } : {}) }; }

/** Abre novo.html já com a capa pronta e o laço congelado. */
export async function abre(navegador, url, { l = 390, a = 844, extra = '' } = {}) {
  const p = await navegador.newPage({ viewport: { width: l, height: a }, deviceScaleFactor: 1, hasTouch: true });
  const console_ = [];
  p.on('console', m => { if (m.type() === 'error') console_.push(m.text().slice(0, 400)); });
  p.on('pageerror', e => console_.push('página: ' + String(e.stack || e).slice(0, 600)));
  await p.goto(`${url}novo.html?qa=1${extra ? '&' + extra : ''}`);
  await p.waitForFunction('window.__jogo && window.__jogo.pronto', null, { timeout: 60000 });
  await p.evaluate(() => Promise.race([window.__jogo.pronto, new Promise((_, r) => setTimeout(() => r(new Error('a capa não ficou pronta em 90 s: ' + window.__jogo.erros.join(' | '))), 90000))]));
  await p.evaluate(() => window.__jogo.congela(true));
  return { p, erros: async () => [...await p.evaluate(() => [...window.__jogo.erros, ...window.__jogo.avisos]), ...console_] };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const o = Object.fromEntries(process.argv.slice(2).map(a => { const m = /^--([\w-]+)(?:=([\s\S]*))?$/.exec(a); if (!m) throw new Error('não entendi ' + a); return [m[1], m[2] ?? '1']; }));
  const s = await serve({ saida: o.saida || 'dist' }), n = await abreNavegador(), [l, a] = (o.tela || '390x844').split('x').map(Number);
  let ruim = 0;
  try {
    const { p, erros } = await abre(n, s.url, { l, a, extra: o.url || '' });
    if (!o.capa) {
      await p.evaluate(c => window.__jogo.comeca(c), { dia: Number(o.dia || 1), semente: Number(o.semente || 1), modo: o.modo || 'normal' });
      if (o.avanca) await p.evaluate(t => { window.__jogo.avanca(t); }, Number(o.avanca));
      if (o.espera) console.log(o.espera, await p.evaluate(e => window.__jogo.ate(e), o.espera) ? 'aconteceu' : 'NÃO aconteceu');
    }
    if (o.js) { const v = await p.evaluate(o.js); if (v !== undefined) console.log(JSON.stringify(v)); }
    if (o.vai) await p.evaluate(d => { window.__jogo.vai(d); window.__jogo.avanca(1 / 30); }, destino(o.vai));
    const para = path.resolve(o.para || path.join(o.saida || '/tmp', 'foto.png'));
    await p.screenshot({ path: para });
    const e = await erros(); ruim = e.length;
    console.log(para, JSON.stringify(await p.evaluate(() => { const m = window.__jogo.medidas(); return { app: window.__jogo.app(), chamadas: m.chamadas, triangulos: m.triangulos, faltando: window.__jogo.faltando }; })));
    for (const x of e) console.log('ERRO', x);
  } finally { await n.close(); s.fecha(); }
  process.exit(ruim ? 1 : 0);
}
