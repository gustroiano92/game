// Roda no navegador, montada por ondas.mjs. Roteiros: [segundo, o que muda].
import { criaSom } from '../../src/som/index.js';
import { criaBarramento } from '../../src/comum/barramento.js';
import { EFEITOS } from '../../src/som/efeitos.js';
import { VOZES } from '../../src/som/murmurio.js';
import { FALAS } from '../../src/contratos/falas.js';

const POSTOS = ['padaria', 'frios', 'caixa1', 'caixa2'];
function estadoVazio() {
  const postos = {}; for (const p of POSTOS) postos[p] = { posto: p, nivel: 0, fase: 'LIVRE', obra: { trava: 0, canta: false } };
  const gente = Object.keys(VOZES).map((id, i) => ({ id, x: 2 + i, z: 6, altura: 1.7, vel: 0, andou: 0, aparencia: null }));
  return { modo: 'normal', pessoas: gente, postos, correria: { canta: false }, porta: { palmos: 5, curso: 1 }, luz: { apagao: false, piscando: false }, ar: 'comum', livia: null };
}
const nivel = (p, n) => ({ e }) => { e.postos[p].nivel = n; };
const app = para => ({ b }) => b.emite('app.estado', { de: '', para });
const ROTEIROS = {
  musica: { dur: 118, passos: [
    [0, app('CAPA'), 'capa'], [20, app('LOJA'), 'base'], [28, nivel('padaria', 1), 'surdo 1'], [33, nivel('padaria', 3), 'surdo 3'], [38, nivel('frios', 1), 'cavaco 1'], [43, nivel('frios', 3), 'cavaco 3'],
    [48, nivel('caixa1', 1), 'tamborim 1'], [53, nivel('caixa1', 3), 'tamborim 3'], [58, nivel('caixa2', 2), 'agogo 2'], [63, ({ e }) => { e.correria.canta = true; }, 'correria'], [82, ({ e }) => { e.correria.canta = false; }, 'depois'],
    [87, ({ b }) => b.emite('posto.quaseAcaba', { posto: 'padaria' }), 'quase acaba'], [90, ({ e }) => { e.postos.padaria.nivel = 0; e.postos.caixa1.nivel = 0; e.postos.caixa2.nivel = 0; }, 'so cavaco'], [94, ({ e }) => { e.porta.palmos = 1; }, 'ultimo palmo'],
    [99, app('RUA'), 'rua'], [108, ({ e, b }) => { e.modo = 'livia'; e.porta.palmos = 5; e.livia = { jogo: 'pao', pedido: 3 }; b.emite('app.estado', { de: '', para: 'LOJA' }); }, 'livia']] },
  // cada instrumento sozinho, nos três níveis (com a porta no último palmo a base some)
  naipes: { dur: 62, passos: [[0, ({ e, b }) => { e.porta.palmos = 1; b.emite('app.estado', { de: '', para: 'LOJA' }); }, 'nada'],
    ...POSTOS.flatMap((p, i) => [1, 2, 3].map(n => [1 + i * 15 + (n - 1) * 5, ({ e }) => { for (const k of POSTOS) e.postos[k].nivel = k === p ? n : 0; }, p + ' ' + n]))] },
  efeitos: { dur: 0, passos: [] },
  dia: { dur: 30, passos: [[0, app('LOJA'), 'loja cheia'], ...Array.from({ length: 26 }, (_, i) => [1 + i, ({ b, e }) => {
    e.postos.padaria.nivel = 3; e.postos.frios.nivel = 2; e.postos.caixa1.nivel = 3; e.postos.caixa2.nivel = 2; e.correria.canta = i > 8 && i < 17;
    b.emite('pao.caiu', { n: i % 10 + 1, pedido: 10 }); b.emite('caixa.bip', { posto: 'caixa1', nota: i % 8, item: 'lata' }); b.emite('frios.fatia', { tam: .8, g: 20, peso: 40 });
    if (i % 5 === 0) b.emite('fala', { quem: 'rachel', texto: 'Quentinho, hein?' }); if (i === 12) b.emite('porta.desceu', { palmos: 3 }); if (i % 4 === 0) b.emite('posto.ponto', { posto: 'padaria', resultado: 'cravou' }); if (i % 6 === 3) b.emite('caixa.fechou', { posto: 'caixa1' }); }, 'c' + i])] },
};
{ // cada efeito sozinho, com meio segundo de silêncio
  const R = ROTEIROS.efeitos; let t = .3;
  const VAR = { miolo: '0', marimba: '67', saco: '0', bandeja: '0', fatia: '0', bipe: '83', moeda: '1', chapa: '0', passo: '00', impressora: '0', papel: '0', vento: '0' }, dur = { onibus: 6, estrondo: 2.2, latinha: 1.8, gaveta: 1.7, sino: 1.9, caixas: 1.8, cofre: 1.6, apagao: 1.6, vapor: 1.5, fogos: 1.5, quadro: 1.4 };
  for (const k in EFEITOS) { if (['zumbido', 'rua', 'chuva', 'motor', 'canta'].includes(k)) continue; const chave = VAR[k] ? k + ':' + VAR[k] : k; R.passos.push([t, ({ s }) => s.toca(chave), k]); t += dur[k] || 1.1; }
  for (const f of ['rachel.quentinho', 'tatiane.passou', 'vitoria.proximo', 'vitoria.cpf', 'kethelyn.livre', 'gustavo.indo', 'livia.guardou', 'cecilia.pao']) { R.passos.push([t, ({ b }) => b.emite('fala', { quem: f.split('.')[0], texto: FALAS[f] }), 'fala ' + f]); t += 2.6; }
  R.dur = Math.ceil(t + 1);
}
function wav(buf) {
  const n = buf.length, c = [buf.getChannelData(0), buf.getChannelData(1)], v = new DataView(new ArrayBuffer(44 + n * 4)), t = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  t(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, n * 4, true);
  let estouro = 0;
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const x = c[k][i]; if (Math.abs(x) > 1) estouro++; v.setInt16(44 + i * 4 + k * 2, Math.max(-1, Math.min(1, x)) * 32767, true); }
  const u = new Uint8Array(v.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return { b64: btoa(s), estouro };
}
/** @type {any} */ (window).toca = async nome => {
  const { dur, passos } = ROTEIROS[nome], ctx = new OfflineAudioContext(2, dur * 44100, 44100), b = criaBarramento({ agora: () => ctx.currentTime }), e = estadoVazio();
  const s = criaSom({ barramento: b, contexto: ctx }), mundo = { b, e, s }, fila = [...passos], q = { estado: e, dt: .05, t: 0, camera: null };
  await s.destrava();
  const anda = () => { while (fila.length && fila[0][0] <= ctx.currentTime + .001) fila.shift()[1](mundo); s.quadro(q); };
  anda();
  for (let t = .05; t < dur - .05; t += .05) ctx.suspend(t).then(() => { anda(); ctx.resume(); });
  const { b64, estouro } = wav(await ctx.startRendering());
  if (estouro) console.log(nome + ': ' + estouro + ' amostras acima do teto');
  return { wav: b64, dur, marcas: passos.map(p => [p[0], p[2]]) };
};
