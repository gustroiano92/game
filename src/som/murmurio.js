// Voz sem palavra: o murmúrio que acompanha cada fala e o burburinho da freguesia. A boca segue as letras do texto de verdade
// (vogal vira vogal, s chia, p estala), então dá para "ouvir" o português sem entender.
import { TAXA, chiado, vazio, filtra, soma, acaba } from './sintese.js';

/** Ressonâncias da boca por vogal, em Hz (adulto). */
const VOGAIS = { a: [760, 1300, 2550], e: [470, 1900, 2600], i: [310, 2250, 3000], o: [500, 900, 2500], u: [340, 760, 2400] };
const SEM_ACENTO = { á: 'a', â: 'a', ã: 'a', à: 'a', é: 'e', ê: 'e', í: 'i', ó: 'o', ô: 'o', õ: 'o', ú: 'u', ç: 's' };

/** tom em Hz; boca = tamanho (1 adulto grave, 1,35 criança); pressa em s por vogal; ar 0..1 = soprosa; melodia = quanto a voz passeia. */
export const VOZES = {
  gustavo:  { tom: 122, boca: .97, passo: .082, ar: .35, melodia: 1.1 },
  rachel:   { tom: 242, boca: 1.16, passo: .088, ar: .12, melodia: 1.7 },
  tatiane:  { tom: 214, boca: 1.13, passo: .096, ar: .18, melodia: 1.2 },
  vitoria:  { tom: 186, boca: 1.1, passo: .125, ar: .2, melodia: .35 },
  kethelyn: { tom: 228, boca: 1.17, passo: .08, ar: .2, melodia: 1.4 },
  livia:    { tom: 335, boca: 1.36, passo: .092, ar: .12, melodia: 1.9 },
  cecilia:  { tom: 380, boca: 1.45, passo: .11, ar: .15, melodia: 2 },
};
/** Cliente: voz tirada da pessoa, sempre a mesma. @param {{id:string, altura:number, aparencia?:any}} p @param {number} n número estável do id */
export function vozDe(p, n) {
  const idoso = p.aparencia && p.aparencia.idade === 2, u = (n % 97) / 97, v = (n % 53) / 53, grave = p.altura > 1.7;
  return { tom: (grave ? 112 : 196) + u * (grave ? 36 : 44) + (idoso ? 14 : 0), boca: grave ? .95 + v * .06 : 1.09 + v * .08, passo: idoso ? .112 : .084 + v * .018, ar: idoso ? .4 : .15 + u * .15, melodia: .8 + v * .8 };
}

/** @param {string} texto @param {{tom:number, boca:number, passo:number, ar:number, melodia:number}} voz @param {string} [semente] */
export function fala(texto, voz, semente = texto) {
  const letras = [...texto.toLowerCase()].map(c => SEM_ACENTO[c] || c), r = chiado(semente), fim = texto.trim().slice(-1), reticencia = /\.\.\.\s*$/.test(texto);
  // 1. letras -> trechos [tipo, vogal, duração]
  /** @type {[string, string, number][]} */ const trechos = [];
  let vogal = 'a';
  for (let i = 0; i < letras.length; i++) {
    const c = letras[i], n = letras[i + 1];
    if (VOGAIS[c]) { if (letras[i - 1] === c) continue; vogal = c; trechos.push(['v', c, voz.passo * (VOGAIS[n] ? .75 : 1.1)]); }
    else if ('sxzfjv'.includes(c) || (c === 'c' && n === 'h')) { trechos.push(['s', vogal, .055]); if (c === 'c') i++; }
    else if ('ptkcqbdg'.includes(c)) { trechos.push(['t', vogal, 'bdg'.includes(c) ? .032 : .05]); if (c === 'q' && n === 'u') i++; }
    else if ('mnlr'.includes(c)) trechos.push(['m', vogal, c === 'r' ? .03 : .05]);
    else if (c === 'h' && (i === 0 || VOGAIS[letras[i - 1]])) trechos.push(['h', VOGAIS[n] ? n : 'a', .05]);
    else if (' ,.'.includes(c) && trechos.length && i < letras.length - 1) trechos.push(['p', vogal, c === ' ' ? .02 : .11]);
  }
  const vogais = trechos.filter(t => t[0] === 'v').length || 1, dur = trechos.reduce((s, t) => s + t[2], 0) + .12, x = vazio(dur);
  // 2. canta os trechos
  const res = [0, 0, 0, 0, 0, 0], f = [...VOGAIS[vogal]];
  let i = 0, fase = 0, a = 0, ruido = 0, nv = 0, tom = voz.tom * (fim === '!' ? 1.12 : 1), alvoTom = tom, z = 0;
  for (const [tipo, v, d] of trechos) {
    if (tipo === 'v') {
      const k = nv++ / vogais, ultima = nv === vogais;
      alvoTom = voz.tom * (1 + voz.melodia * (.09 * Math.sin(k * 5 + r()) - .07 * k + (fim === '!' ? .1 : 0) + (ultima ? (fim === '?' ? .3 : -.1) : 0)));
    }
    const dd = tipo === 'v' && nv === vogais ? d * (reticencia ? 2.6 : 1.7) : d, n = Math.min(x.length - i, Math.round(dd * TAXA)), w = VOGAIS[v];
    for (let j = 0; j < n; j++, i++) {
      const qv = tipo === 'v' ? 1 : tipo === 'm' ? .38 : 0, qr = tipo === 's' ? .5 : tipo === 'h' ? .35 : tipo === 't' ? (j > n - 175 ? .7 : 0) : 0;
      a += (qv - a) * .0062; ruido += (qr - ruido) * .0165; tom += (alvoTom - tom) * .00083;
      if (i % 24 === 0) for (let k = 0; k < 3; k++) f[k] += (w[k] * voz.boca - f[k]) * .035;
      fase += tom * (1 + .012 * Math.sin(i / TAXA * 34)) / TAXA; if (fase >= 1) fase -= 1;
      // garganta: pulso arredondado, com ar misturado
      const g = (fase < .6 ? Math.sin(Math.PI * fase / .6) ** 2 : 0) - .3, dg = g - z; z = g;
      const h = r(), e = a * (dg * 9 + g * .3 + h * voz.ar * .22);
      let y = 0;
      for (let k = 0; k < 3; k++) {
        const c = 2 * Math.PI * f[k] / TAXA, b = [.9835, .9753, .9644][k], o = e * [.047, .041, .028][k] + 2 * b * Math.cos(c) * res[k * 2] - b * b * res[k * 2 + 1];
        res[k * 2 + 1] = res[k * 2]; res[k * 2] = o; y += o * [1, .75, .5][k];
      }
      x[i] = y + h * ruido * .22;
    }
  }
  filtra(x, 'baixa', 5200, .6); filtra(x, 'alta', 130);
  return acaba(x, .8, .03);
}

/** Burburinho: gente conversando baixinho pela loja. Laço de 7 s, sem costura.
 * @param {number} quantos @returns {Generator<void, Float32Array>} */
export function* burburinho(quantos) {
  const dur = 7, x = vazio(dur), r = chiado('povo' + quantos), silabas = ['ma', 'ne', 'la', 'to', 'que', 'mas', 'pa', 'vi', 'do', 'sa', 'co', 'mi', 'ra', 'nu', 'te'];
  for (let g = 0; g < quantos; g++) {
    const u = (r() + 1) / 2, voz = { tom: u < .5 ? 108 + u * 70 : 180 + u * 50, boca: u < .5 ? .96 : 1.12, passo: .09 + (r() + 1) * .015, ar: .25, melodia: 1.3 };
    let t = (r() + 1) * .9;
    while (t < dur) {
      let s = ''; const n = 3 + Math.floor((r() + 1) * 4);
      for (let k = 0; k < n; k++) s += silabas[Math.floor((r() + 1) / 2 * silabas.length) % silabas.length] + (r() > .55 ? ' ' : '');
      const v = fala(s + (r() > .4 ? '?' : '.'), voz, s + g), i0 = Math.round(t * TAXA), vol = .5 + (r() + 1) * .25;
      for (let i = 0; i < v.length; i++) x[(i0 + i) % x.length] += v[i] * vol;   // o que passa do fim volta para o começo
      yield;
      t += v.length / TAXA + .5 + (r() + 1) * .9;
    }
  }
  filtra(x, 'baixa', 1700); filtra(x, 'baixa', 2600);
  return acaba(x, .6, 0);
}
