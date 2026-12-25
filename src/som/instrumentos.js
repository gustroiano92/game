// Os instrumentos da banda da loja. Cada um devolve uma amostra pronta (Float32Array) a partir de uma chave curta.
import { TAXA, hz, chiado, vazio, filtra, soma, acaba, aquece, sopro, parciais, desliza, corda } from './sintese.js';

/** Caixa do violão: duas ressonâncias de ar e uma de tampo. */
function corpoDeViolao(x) { filtra(x, 'pico', 104, 1.6, 5); filtra(x, 'pico', 212, 1.8, 4); filtra(x, 'pico', 430, 1.4, 2.5); filtra(x, 'prateleira', 3600, .7, -7); return filtra(x, 'alta', 68); }
function corpoDeCavaco(x) { filtra(x, 'alta', 190); filtra(x, 'pico', 420, 1.5, 4); filtra(x, 'pico', 960, 1.3, 3.5); filtra(x, 'pico', 2700, 1, 4); return filtra(x, 'baixa', 8800, .6); }

/** Acorde rasgado: as notas entram uma a uma. @param {number[]} notas @param {(m:number)=>Float32Array} toca */
function rasga(notas, dur, passo, toca) {
  const x = vazio(dur);
  notas.forEach((m, i) => soma(x, toca(m), i * passo, 1 - i * .06));
  return x;
}
const lista = s => s.split('_').map(Number);

/** @type {Record<string, (o:string)=>Float32Array>} chave 'violao:55_59_64' etc. */
export const INSTRUMENTOS = {
  /** Acorde puxado com três ou quatro dedos juntos, abafado logo: o "tchac" do samba. */
  violao(o) {
    const x = rasga(lista(o), .62, .006, m => corda(m, .6, { brilho: .42, t60: 1.5, onde: .24, unha: .16, nome: 'violao' })), corta = .30 * TAXA;
    for (let i = Math.floor(corta); i < x.length; i++) x[i] *= Math.exp(-(i - corta) / (.045 * TAXA));
    return acaba(corpoDeViolao(x), .8);
  },
  /** O mesmo acorde deixado soar: fins de frase, capa, rua. */
  aberto(o) { return acaba(corpoDeViolao(rasga(lista(o), 2.6, .045, m => corda(m, 2.5, { brilho: .5, t60: 3.6, onde: .22, unha: .14, nome: 'aberto' }))), .8, .3); },
  /** Dedo solto, melodia e baixo. */
  dedo(o) { const m = Number(o); return acaba(corpoDeViolao(corda(m, 1.5, { brilho: m < 52 ? .5 : .55, t60: m < 52 ? 2.4 : 2, onde: .17, unha: .12, nome: 'dedo' })), .85, .12); },
  /** Cavaquinho. 'b:' para baixo, 'c:' para cima, 'x:' abafado com a mão. */
  cavaco(o) {
    const [jeito, notas] = o.split(':'), n = lista(notas);
    if (jeito === 'c') n.reverse();
    const seco = jeito === 'x', x = rasga(n, seco ? .09 : .5, jeito === 'b' ? .0085 : .006, m => corda(m, seco ? .08 : .48, { brilho: seco ? .3 : .93, t60: seco ? .07 : .75, onde: .12, unha: seco ? .5 : .3, nome: 'cavaco' }));
    return acaba(corpoDeCavaco(x), .8);
  },
  /** Cavaquinho solando: uma corda só. */
  ponta(o) { return acaba(corpoDeCavaco(corda(Number(o), .5, { brilho: .95, t60: .8, onde: .1, unha: .28, nome: 'ponta' })), .8, .05); },
  /** Surdo. 'g' = pancada grave e solta (o dois do samba); 'a' = resposta mais aguda; 'm' = mão na pele. */
  surdo(o) {
    if (o === 'm') { const x = desliza(.16, 150, 104, { meia: .012, queda: .035 }); soma(x, filtra(sopro('mao', .05, { queda: .01 }), 'baixa', 900), 0, .5); return acaba(aquece(x, 1.6), .7); }
    const f = o === 'g' ? hz(38) : hz(43), x = desliza(o === 'g' ? .8 : .5, f * 1.75, f, { meia: .02, queda: o === 'g' ? .23 : .13, ataque: .0015 });
    soma(x, desliza(.3, f * 2.6, f * 1.59, { meia: .012, queda: .055 }), 0, .32);
    soma(x, filtra(sopro('baqueta', .05, { queda: .007 }), 'baixa', 1500), 0, .8);
    return acaba(aquece(x, 2.2), .95, .05);
  },
  /** Tamborim. 'f' forte, 'v' de virada (carreteiro), 'd' dedo por baixo da pele. */
  tamborim(o) {
    const f = o === 'd' ? 560 : 690, x = parciais(.2, [[f, 1, o === 'f' ? .042 : .022], [f * 1.59, .7, .03], [f * 2.14, .55, .022], [f * 2.65, .4, .016], [f * 3.6, .28, .01]]);
    soma(x, filtra(sopro('taquinho', .03, { ataque: .0003, queda: o === 'f' ? .0035 : .0025 }), 'alta', 1900), 0, o === 'd' ? .25 : 1.1);
    return acaba(x, o === 'd' ? .5 : .85);
  },
  /** Agogô afinado no tom da loja: 'a' = ré, 'b' = sol. */
  agogo(o) {
    const f = o === 'a' ? hz(86) : hz(79), x = parciais(.6, [[f, 1, .13], [f * 1.503, .5, .08], [f * 2.02, .32, .07], [f * 2.74, .5, .05], [f * 4.11, .22, .03], [f * 5.4, .14, .018]]);
    soma(x, filtra(sopro('vareta', .02, { ataque: .0002, queda: .002 }), 'alta', 3000), 0, .5);
    return acaba(x, .8, .1);
  },
  /** Pandeiro. 'p' polegar, 'j' platinela, 't' tapa. */
  pandeiro(o) {
    const x = vazio(o === 'p' ? .34 : .2), r = chiado('platinela' + o), k = Math.exp(-1 / ((o === 't' ? .045 : .03) * TAXA));
    let e = 1; const prata = vazio(.2), w = [5230, 6870, 8110, 9540].map(f => TAU * f / TAXA);
    for (let i = 0; i < prata.length; i++) { prata[i] = (r() * .5 + (Math.sin(w[0] * i) + Math.sin(w[1] * i) + Math.sin(w[2] * i) + Math.sin(w[3] * i)) * r() * .4) * e; e *= k; }
    soma(x, filtra(prata, 'alta', 4200), 0, o === 'p' ? .35 : 1);
    if (o === 'p') soma(x, desliza(.34, 150, 88, { meia: .015, queda: .085 }), 0, 1.2);
    if (o === 't') soma(x, filtra(sopro('tapa', .07, { queda: .014 }), 'banda', 1500, .8), 0, 3);
    return acaba(x, .8);
  },
  /** Ganzá: areia na lata. 'f' acento, 'l' leve. */
  ganza(o) { const x = sopro('ganza' + o, .12, { ataque: o === 'f' ? .012 : .022, queda: o === 'f' ? .03 : .018 }); return acaba(filtra(filtra(x, 'alta', 4600), 'pico', 7200, 1.2, 5), .7); },
  /** Palma de três pessoas que não combinaram direito. */
  palma() { const x = vazio(.2); [0, .009, .021].forEach((t, i) => soma(x, filtra(sopro('palma' + i, .14, { ataque: .0004, queda: .016 }), 'banda', 1150 + i * 260, 1.1), t, 1 - i * .15)); return acaba(x, .8); },
  /** Caixinha de música: modo da Lívia, janelas, acertos. */
  caixinha(o) {
    const f = hz(Number(o)), x = parciais(1.5, [[f, 1, .42], [f * 2.005, .22, .3], [f * 2.76, .3, .12], [f * 5.4, .16, .05], [f * 8.9, .07, .02]]);
    soma(x, filtra(sopro('dente', .012, { ataque: .0002, queda: .002 }), 'alta', 4000), 0, .18);
    return acaba(x, .7, .2);
  },
};
const TAU = Math.PI * 2;

/** Frase inteira de sopro, com ligadura, respiração e vibrato: tocada de uma vez, soa como gente, não como tecla.
 * notas: [início s, duração s, midi, força 0..1]. jeito: 'flauta' | 'assobio' | 'boca' */
export function* frase(jeito, notas, dur) {
  const x = vazio(dur), r = chiado(jeito), fl = jeito === 'flauta', liga = Math.pow(.5, 1 / ((fl ? .008 : .016) * TAXA));
  let fase = 0, f = notas.length ? hz(notas[0][2]) : 440, env = 0, i = 0, vib = 0, n1 = 0, n2 = 0;
  const sobe = 1 / ((fl ? .022 : .035) * TAXA), desce = 1 / (.05 * TAXA);
  for (let k = 0; k < notas.length; k++) {
    const [t0, d, m, forca] = notas[k], ini = Math.round(t0 * TAXA), fim = Math.min(x.length, Math.round((t0 + d) * TAXA)), prox = notas[k + 1], ligada = prox && prox[0] - (t0 + d) < .02;
    const ate = Math.min(x.length, prox ? Math.round(prox[0] * TAXA) : fim + Math.round(.12 * TAXA)), alvo = hz(m);
    if (env < .05) f = alvo * (fl ? .985 : .955);   // ataca um fio abaixo e chega
    i = ini;
    for (; i < ate; i++) {
      const s = (i - ini) / TAXA, soa = i < fim;
      const quero = soa ? forca * (.86 + .14 * Math.min(1, s / .12)) * (fl && s < .03 ? .9 : 1) : 0;
      env += quero > env ? Math.min(quero - env, sobe) : -Math.min(env - quero, ligada && soa ? desce * .4 : desce);
      f = alvo + (f - alvo) * liga;
      vib += TAU * (fl ? 5.1 : 5.6) / TAXA;
      const fundo = Math.min(1, Math.max(0, (s - .16) / .25)), v = 1 + Math.sin(vib) * fundo * (fl ? .0042 : .0075);
      fase += TAU * f * v / TAXA;
      // sopro: ruído estreito em volta da nota (ressonador de dois polos que anda com ela)
      const w = TAU * f / TAXA, q = .979, ru = r() * (1 - q) * 2, y = ru + 2 * q * Math.cos(w) * n1 - q * q * n2; n2 = n1; n1 = y;
      const chiff = s < .045 ? (1 - s / .045) : 0;
      if (fl) x[i] = env * (Math.sin(fase) * .8 + Math.sin(2 * fase + .4) * (.2 + .22 * env) + Math.sin(3 * fase) * .13 * env + Math.sin(4 * fase) * .045 * env + Math.sin(5 * fase) * .02 * env) + y * env * (.5 + chiff * 2.2) * .55;
      else x[i] = env * (Math.sin(fase) + Math.sin(2 * fase) * .035) + y * env * (.9 + chiff);
      if ((i & 8191) === 0) yield;
    }
  }
  if (fl) filtra(x, 'prateleira', 5200, .7, -5);
  return acaba(x, .75, .02);
}
