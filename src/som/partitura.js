// "O Mix da Vila", choro-samba em sol maior, 104 por minuto, feito para este jogo. Dados puros: quem toca é musica.js.
// Compasso de 2/4 = 8 casas de semicolcheia. A forma são 48 compassos: A A' B A' e uma parte menor de 16.

export const BPM = 104;
/** s por semicolcheia */
export const CASA = 60 / BPM / 4;

/** baixo (e quinta), dedos do violão, cordas do cavaquinho. Vozes vizinhas andam pouco de um acorde ao outro. */
export const ACORDES = {
  G:   { b: [43, 50], v: [59, 62, 64], c: [71, 74, 76, 79] },
  Gb:  { b: [47, 43], v: [59, 62, 67], c: [71, 74, 79] },
  E7:  { b: [40, 47], v: [56, 62, 65], c: [71, 74, 77, 80] },
  Am:  { b: [45, 40], v: [60, 64, 67], c: [72, 76, 79] },
  D7:  { b: [50, 45], v: [60, 64, 66], c: [72, 76, 78] },
  Bm:  { b: [47, 42], v: [57, 62, 66], c: [69, 74, 78] },
  C:   { b: [48, 43], v: [57, 60, 64], c: [69, 72, 76, 79] },
  Cm:  { b: [48, 43], v: [57, 60, 63], c: [69, 72, 75, 79] },
  A7:  { b: [45, 40], v: [55, 61, 66], c: [73, 76, 79] },
  A7c: { b: [49, 45], v: [57, 64, 67], c: [73, 76, 79] },
  Em:  { b: [40, 47], v: [59, 62, 67], c: [71, 74, 76, 79] },
  Emd: { b: [50, 47], v: [55, 59, 64], c: [71, 76, 79] },
  B7:  { b: [47, 42], v: [57, 63, 66], c: [69, 75, 78] },
  B7d: { b: [51, 47], v: [57, 59, 66], c: [69, 75, 78] },
  B9:  { b: [47, 42], v: [57, 60, 63], c: [72, 75, 78] },
  Fm:  { b: [42, 48], v: [57, 60, 64], c: [69, 72, 76] },
};

/** Uma parte: acordes (um por compasso; 'Am/D7' divide no meio) e a melodia, 8 casas por compasso: nota começa, '-' segura, '.' cala. */
const A = {
  h: 'G E7 Am D7 Bm E7 Am D7',
  m: `b4 . d5 e5 - g5 - e5 | d5 - b4 g#4 - b4 d5 f5 | e5 - - c5 - a4 - . | . a4 c5 e5 - d5 c5 a4 |
      b4 - d5 f#5 - a5 - f#5 | g#5 - f5 e5 - d5 b4 - | c5 . e5 g5 - e5 c5 a4 | c5 - a4 f#4 - a4 - a#4`,
};
const A2 = {
  h: 'G E7 Am D7 Bm E7 Am/D7 G',
  m: `b4 . d5 e5 - g5 - e5 | d5 - b4 g#4 - b4 d5 f5 | e5 - - c5 - a4 - . | . a4 c5 e5 - d5 c5 a4 |
      b4 - d5 f#5 - a5 - f#5 | g#5 - f5 e5 - d5 c5 b4 | a4 c5 e5 g5 f#5 - e5 c5 | b4 - g4 - - - . .`,
};
const B = {
  h: 'C Cm Gb E7 A7 A7c Am D7',
  m: `g5 - - e5 - c5 - e5 | g5 - - d#5 - c5 - d#5 | d5 - - b4 - g4 - b4 | d5 - e5 f5 - e5 d5 b4 |
      c#5 - - e5 - g5 - e5 | a5 - g5 e5 - c#5 - a4 | c5 - e5 g5 - f#5 e5 c5 | d5 - - - . a4 . a#4`,
};
const C = {
  h: 'Em Em B7d B7 Emd A7c C B7',
  m: `e5 - - b4 - g4 - b4 | e5 - f#5 g5 - f#5 e5 - | d#5 - - b4 - a4 - b4 | f#5 - - d#5 - b4 - - |
      d5 - - b4 - g4 - b4 | c#5 - e5 g5 - f#5 e5 c#5 | c5 - - e5 - g5 - e5 | f#5 - d#5 b4 - - . b4`,
};
const C2 = {
  h: 'Em Em Fm B9 C A7c Am D7',
  m: `e5 - - b4 - e5 - g5 | b5 - a5 g5 - f#5 e5 - | a5 - - e5 - c5 - e5 | f#5 - - d#5 - c5 b4 - |
      e5 - g5 a5 - g5 e5 - | g5 - e5 c#5 - a4 - - | c5 - e5 g5 - e5 c5 a4 | f#5 - e5 d5 - c5 . a#4`,
};
const PARTES = { A, A2, B, C, C2 };
/** @type {(keyof typeof PARTES)[]} */
export const FORMA = ['A', 'A2', 'B', 'A2', 'C', 'C2'];

const SEMITOM = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export function midi(n) { const m = /^([a-g])(#?)(\d)$/.exec(n); return 12 * (Number(m[3]) + 1) + SEMITOM[m[1]] + (m[2] ? 1 : 0); }
/** Texto -> [[casa, casas, midi], ...] */
export function le(m) {
  const notas = []; let i = 0;
  for (const c of m.split(/[\s|]+/)) { if (!c) continue; if (c === '-') { if (notas.length) notas[notas.length - 1][1]++; } else if (c !== '.') notas.push([i, 1, midi(c)]); i++; }
  return notas;
}
/** Tudo aberto em compassos: harmonia[compasso] = [acorde na 1ª metade, acorde na 2ª]. */
export const HARMONIA = FORMA.flatMap(p => PARTES[p].h.split(' ').map(x => { const [a, b] = x.split('/'); return [a, b || a]; }));
export const MELODIA = FORMA.map(p => le(PARTES[p].m));
export const COMPASSOS = HARMONIA.length;

/** O refrão em notas soltas: é o que os bipes do caixa cantam quando a frase emenda. */
export const TEMA = MELODIA[0].map(n => n[2]);

// ─────────────── Batidas: 16 casas = dois compassos ───────────────
export const VIOLAO = ['x..x..x...x..x..', 'x..x..x...x..x.x', 'x..x.x.x..x.x.x.'];
/** b/c = para baixo e para cima com força; m = de leve; x = abafado */
export const CAVACO = ['', '..b..b....b..c..', 'bxbxbcxbxbxcxbcx', 'bxbcxcbxbcxcxbcb'];
export const TAMBORIM = ['', 'f.f.ff.f.f.f.ff.', 'fdfdffdfdfdfdffd', 'fvfvffvfvfvfvffv'];
export const AGOGO = ['', 'a.a.b..a........', 'a.a.bb.a.a.b.bb.', 'a.aabb.a.aab.bba'];
/** g grave no dois, a agudo no um, m mão */
export const SURDO = ['', '....g.......g...', 'a...g..ma...g..m', 'a.m.g..aa..ag.a.'];
export const PANDEIRO = 'pjtjPjtjpjtjPjtj';

/** Cantigas tradicionais, de domínio público, em sol maior: uma por rodada de caixa do modo da Lívia. [midi, casas] */
export const CANTIGAS = [
  // Marcha soldado, cabeça de papel, quem não marchar direito vai preso pro quartel
  [[74, 2], [74, 2], [74, 2], [71, 2], [67, 6], [71, 2], [74, 2], [74, 2], [72, 2], [71, 2], [69, 6], [69, 2], [72, 2], [72, 2], [72, 2], [69, 2], [69, 2], [66, 4], [74, 2], [72, 2], [72, 2], [71, 2], [69, 2], [67, 8]],
  // Brilha, brilha, estrelinha, quero ver você brilhar
  [[67, 2], [67, 2], [74, 2], [74, 2], [76, 2], [76, 2], [74, 4], [72, 2], [72, 2], [71, 2], [71, 2], [69, 2], [69, 2], [67, 8]],
];
