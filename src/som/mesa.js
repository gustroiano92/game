// Mesa de som: barramentos, limitador, eco curto de loja e o armário de amostras (feitas quando pedidas, guardadas para sempre).
import { TAXA, chiado, filtra } from './sintese.js';

/** @typedef {ReturnType<typeof criaMesa>} Mesa */

/** @param {BaseAudioContext} ctx @param {(chave:string)=>Float32Array} faz */
export function criaMesa(ctx, faz) {
  const ganho = (v, ...para) => { const g = ctx.createGain(); g.gain.value = v; for (const p of para) g.connect(p); return g; };
  // teto da mistura: segura o pico da correria sem bombear a música
  const teto = ctx.createDynamicsCompressor();
  teto.threshold.value = -9; teto.knee.value = 6; teto.ratio.value = 14; teto.attack.value = .002; teto.release.value = .16;
  const saida = ganho(.86, ctx.destination); teto.connect(saida);
  const geral = ganho(1, teto);

  // eco: sala pequena, azulejo e prateleira cheia; 0,55 s
  const taxa = ctx.sampleRate, k = TAXA / taxa, ir = ctx.createBuffer(2, Math.round(.55 * taxa), taxa);   // o eco é o único que exige a taxa do aparelho
  for (let c = 0; c < 2; c++) {
    const x = ir.getChannelData(c), r = chiado('eco' + c);
    for (let i = 0; i < x.length; i++) x[i] = r() * Math.exp(-i / (.1 * taxa)) * Math.min(1, i / 260);
    filtra(x, 'baixa', 4200 * k); filtra(x, 'alta', 260 * k);
  }
  const sala = ctx.createConvolver(); sala.normalize = true; sala.buffer = ir;
  const eco = ganho(.5, geral); sala.connect(eco);

  const musica = ganho(1, geral), efeitos = ganho(1, geral), ambiente = ganho(1, efeitos), tela = ganho(1, geral);
  const ecoMusica = ganho(.16, sala), ecoEfeitos = ganho(.2, sala);
  musica.connect(ecoMusica); efeitos.connect(ecoEfeitos);

  /** @type {Map<string, AudioBuffer>} */ const armario = new Map();
  function amostra(chave) {
    let b = armario.get(chave);
    if (!b) { const x = faz(chave); b = ctx.createBuffer(1, x.length, TAXA); b.copyToChannel(/** @type {any} */ (x), 0); armario.set(chave, b); }
    return b;
  }
  /** Muda um ganho sem estalo. @param {AudioParam} p */
  function vai(p, v, tempo = .08, quando = ctx.currentTime) { p.cancelScheduledValues(quando); p.setTargetAtTime(v, quando, tempo / 3); }

  return {
    ctx, geral, musica, efeitos, ambiente, tela, amostra, tem: k => armario.has(k), ganho, vai,
    /** Uma nota da banda. @param {AudioNode} destino */
    nota(chave, destino, quando, vol = 1, taxa = 1) {
      const f = ctx.createBufferSource(), g = ctx.createGain();
      f.buffer = amostra(chave); f.playbackRate.value = taxa; g.gain.value = vol;
      f.connect(g); g.connect(destino); f.start(Math.max(quando, ctx.currentTime));
      return { f, g };
    },
    /** Aparelho fraco: sem eco. */
    seco(liga) { ecoMusica.gain.value = liga ? 0 : .16; ecoEfeitos.gain.value = liga ? 0 : .2; if (liga) { try { sala.disconnect(); } catch { /* já está solto */ } } else sala.connect(eco); },
  };
}
