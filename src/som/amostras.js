// Armário: chave -> onda. As receitas rodam aos poucos durante a carga e a capa; se alguém pede antes da hora, sai na hora.
import { INSTRUMENTOS, frase } from './instrumentos.js';
import { EFEITOS } from './efeitos.js';
import { burburinho } from './murmurio.js';
import { CASA, ACORDES, MELODIA, HARMONIA, TEMA, CANTIGAS } from './partitura.js';

const POUCOS = 4, MUITOS = 11;
/** @param {string} chave 'nome:variante' @returns {Generator<void, Float32Array>} */
function* receita(chave) {
  const i = chave.indexOf(':'), nome = i < 0 ? chave : chave.slice(0, i), v = i < 0 ? '' : chave.slice(i + 1);
  if (nome === 'frase') {
    const [jeito, parte] = v.split(':'), assobio = jeito === 'assobio';
    // na boca, a música fica mais ligada; na flauta, as notas soltas do choro respiram
    const notas = MELODIA[Number(parte)].map(([casa, casas, m]) => [casa * CASA, casas * CASA * (casas === 1 && !assobio ? .82 : .97), m + 12 * (assobio ? 1 : 0), casa % 4 === 0 ? 1 : .8]);
    return yield* frase(jeito, /** @type {any} */ (notas), 64 * CASA + .25);
  }
  if (nome === 'povo') return yield* burburinho(v === 'muitos' ? MUITOS : POUCOS);
  const faz = INSTRUMENTOS[nome] || EFEITOS[nome];
  if (!faz) throw new Error('som sem receita: ' + chave);
  return faz(v);
}
/** @param {string} chave @returns {Float32Array} */
export function agora(chave) { const g = receita(chave); let p = g.next(); while (!p.done) p = g.next(); return /** @type {Float32Array} */ (p.value); }
export const existe = nome => nome in INSTRUMENTOS || nome in EFEITOS || nome === 'frase' || nome === 'povo';

/** As cinco notas da loja, subindo: a cada 5 pães, uma oitava. @param {number} n 0 em diante */
export const escada = n => 67 + 12 * Math.floor(n / 5) + [0, 2, 4, 7, 9][n % 5];

/** Tudo o que o jogo toca, do mais urgente ao que pode esperar. */
export function rol() {
  const l = [], v = (nome, ...k) => { for (const x of k) l.push(nome + ':' + x); };
  l.push('toque', 'papel:0', 'placa', 'vento:0', 'vento:1'); v('chapa', 0, 1, 2); l.push('estrondo', 'alca', 'zumbido', 'rua');
  const usados = [...new Set(HARMONIA.flat())];
  for (const a of usados) { v('dedo', ...ACORDES[a].b, ACORDES[a].b[0] - 1, ACORDES[a].b[0] - 2); v('violao', ACORDES[a].v.join('_')); }
  v('ganza', 'f', 'l'); v('frase', 'assobio:0', 'assobio:2', 'assobio:4');
  for (let n = 0; n < 13; n++) v('marimba', escada(n));
  v('miolo', 0, 1, 2); v('saco', 0, 1); v('bandeja', 0); v('bipe', ...new Set(TEMA.map(m => m + 12)));
  v('caixinha', 79, 83, 86, 88, 91); v('passo', '00', '01', '10', '11', '20', '21'); v('povo', 'poucos', 'muitos');
  l.push('gaveta', 'plim', 'falha', 'risco', 'sino', 'vapor', 'fornoAbre', 'bufa', 'geladeiraAbre', 'geladeira', 'caixa', 'surdinho', 'rasga', 'carimbo', 'cofre', 'interruptor');
  v('surdo', 'g', 'a', 'm'); v('tamborim', 'f', 'd', 'v'); v('pandeiro', 'p', 'j', 't'); l.push('palma:');
  for (const a of usados) { const n = ACORDES[a].c.join('_'); v('cavaco', 'b:' + n, 'c:' + n, 'x:' + n); }
  v('frase', ...MELODIA.map((_, i) => 'flauta:' + i)); v('agogo', 'a', 'b');
  v('fatia', 0, 1, 2); l.push('motor', 'canta', 'engasga', 'dobra', 'peca', 'nota', 'bala'); v('moeda', 1, 2);
  l.push('ovo', 'escorrega', 'vupt', 'caixas', 'cestinha', 'corrente', 'quadro', 'apagao', 'pisca', 'latinha', 'picole', 'rodo', 'pinga', 'buzina', 'onibus', 'chuva', 'fogos');
  v('impressora', 0, 1, 2); v('caixinha', ...new Set(CANTIGAS.flat().map(n => n[0])));
  for (const a of usados) v('aberto', ACORDES[a].v.join('_'));
  return [...new Set(l)];
}

/** Cozinha: faz as receitas em fatias curtas, sem travar a tela. */
export function criaCozinha() {
  /** @type {Map<string, Float32Array>} */ const prontos = new Map(), fila = rol();
  /** @type {{chave:string, g:Generator<void, Float32Array>}|null} */ let fogo = null;
  let folga = 14, relogio = 0;
  function mexe() {
    relogio = 0;
    const t0 = performance.now();
    while (performance.now() - t0 < folga) {
      if (!fogo) { const chave = fila.shift(); if (!chave) return; if (prontos.has(chave)) continue; fogo = { chave, g: receita(chave) }; }
      const p = fogo.g.next();
      if (p.done) { prontos.set(fogo.chave, /** @type {Float32Array} */ (p.value)); fogo = null; }
    }
    relogio = window.setTimeout(mexe, 24);
  }
  return {
    comeca() { if (!relogio) relogio = window.setTimeout(mexe, 60); },
    /** ms de trabalho por fatia: menos com o jogo correndo. */
    folga(ms) { folga = ms; },
    /** @param {string} chave */
    pega(chave) {
      const x = prontos.get(chave) || agora(chave);
      prontos.delete(chave); const i = fila.indexOf(chave); if (i >= 0) fila.splice(i, 1);
      return x;
    },
    get falta() { return fila.length; },
  };
}
