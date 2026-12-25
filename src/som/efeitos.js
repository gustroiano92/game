// Efeitos da loja, um por receita: o som é montado do que a coisa é feita (casca, papel, chapa, moeda), nunca de um apito qualquer.
import { TAXA, hz, chiado, vazio, filtra, soma, acaba, aquece, sopro, parciais, desliza } from './sintese.js';

/** Punhado de estalinhos: papel, casca, farelo. */
function graos(nome, dur, quantos, f0, f1, { queda = .0025, junta = 1 } = {}) {
  const x = vazio(dur), r = chiado(nome);
  for (let i = 0; i < quantos; i++) {
    const u = (r() + 1) / 2, t = Math.pow(u, junta) * (dur - .02), f = f0 + (f1 - f0) * (r() + 1) / 2;
    soma(x, filtra(sopro(nome + i, .016, { ataque: .0003, queda: queda * (.5 + (r() + 1) / 2) }), 'banda', f, 1.4), t, .4 + (r() + 1) * .5);
  }
  return x;
}
/** Pancada surda com um pouco de matéria: caixa, balcão, porta. */
function baque(nome, f, dur, { corpo = 1, materia = .5, brilho = 700 } = {}) {
  const x = desliza(dur, f * 1.7, f, { meia: .012, queda: dur / 4.5, vol: corpo });
  return aquece(soma(x, filtra(sopro(nome, dur, { ataque: .0006, queda: dur / 9 }), 'baixa', brilho), 0, materia * 2.4), 1.5);
}
/** Lâmina de aço da porta batendo na vizinha. */
function chapa(nome, dur = .22, tom = 1) {
  const x = parciais(dur, [[310, .7, .05], [523, .8, .06], [811, .7, .05], [1270, .6, .04], [1933, .5, .035], [2870, .35, .025], [4100, .2, .018]].map(([f, v, q]) => [f * tom, v, q * dur / .22]));
  return soma(x, filtra(sopro(nome, dur, { ataque: .0003, queda: .012 }), 'banda', 1700 * tom, .6), 0, 2.2);
}
const sino = (f, dur, q) => parciais(dur, [[f, 1, q], [f * 2.01, .5, q * .6], [f * 2.76, .4, q * .4], [f * 5.4, .2, q * .2]]);
/** Repete em volta: emenda o fim no começo, para ruído contínuo sem costura. */
function emenda(x, junta = .5) {
  const n = Math.round(junta * TAXA), y = x.slice(0, x.length - n);
  for (let i = 0; i < n; i++) { const k = i / n; y[i] = y[i] * Math.sqrt(k) + x[x.length - n + i] * Math.sqrt(1 - k); }
  return y;
}

/** @type {Record<string, (v:string)=>Float32Array>} chave 'nome' ou 'nome:variante' */
export const EFEITOS = {
  // ── padaria ──
  /** Casca batendo em pão, dentro do papel. */
  miolo(v) { const x = vazio(.13); soma(x, baque('miolo' + v, 165 + Number(v) * 14, .09, { materia: .35 }), 0, .8); soma(x, graos('casca' + v, .09, 7, 1500, 4200), .002, 1.3); return acaba(x, .8); },
  /** A nota do pão: madeira de marimba. */
  marimba(m) { const f = hz(Number(m)); return acaba(soma(parciais(.6, [[f, 1, .14], [f * 3.93, .32, .035], [f * 9.2, .12, .012]], .0012), filtra(sopro('baqueta' + m, .02, { queda: .003 }), 'baixa', 1800), 0, .3), .75, .05); },
  saco(v) { return acaba(filtra(graos('saco' + v, .42, 46, 1400, 6200, { queda: .004, junta: .8 }), 'pico', 2600, 1, 5), .7, .05); },
  risco() { const x = sopro('risco', .42, { ataque: .01, queda: 5 }), r = chiado('mao'); let a = 0; for (let i = 0; i < x.length; i++) { const t = i / TAXA; a += (Math.max(0, Math.sin(t * 46)) * (.6 + .4 * Math.sin(t * 13)) - a) * .004; x[i] *= a + r() * .01; } return acaba(filtra(filtra(x, 'banda', 3100, 1.1), 'alta', 900), .5, .03); },
  bandeja(v) { const x = vazio(.6); [0, .055, .1].forEach((t, i) => soma(x, parciais(.45, [[392, .7, .09], [661, .9, .13], [1043, .7, .1], [1610, .6, .07], [2417, .4, .05], [3350, .25, .03]].map(([f, a, q]) => [f * (1 + i * .012), a, q])), t, [1, .4, .22][i])); soma(x, baque('band' + v, 130, .12), 0, .7); return acaba(x, .75, .1); },
  /** Timer do forno: martelinho batendo no sino. */
  sino() { const x = vazio(1.5); for (let i = 0; i < 9; i++) soma(x, sino(2349, 1, .16), i * .068, i ? .7 : 1); return acaba(filtra(x, 'pico', 1174, 2, 4), .7, .3); },
  vapor() { const x = sopro('vapor', 1, { ataque: .06, queda: .25 }); return acaba(filtra(filtra(x, 'alta', 1800), 'baixa', 7500), .5, .2); },
  fornoAbre() { const x = vazio(.7); soma(x, baque('forno', 95, .3, { brilho: 500 }), 0, 1); soma(x, chapa('forno2', .25, .6), .02, .4); soma(x, filtra(sopro('bafo', .6, { ataque: .08, queda: .16 }), 'baixa', 900), .06, .9); return acaba(x, .8, .15); },

  // ── frios ──
  /** A fatia: o disco assobia, a carne chia e cai no papel. */
  fatia(v) {
    const d = .30, x = vazio(d + .1), r = chiado('fatia' + v); let f = 0;
    for (let i = 0; i < d * TAXA; i++) { const k = i / (d * TAXA), a = Math.sin(Math.PI * Math.min(1, k * 1.05)) ** 1.4; f += Math.PI * 2 * (880 + 260 * k) / TAXA; x[i] = (r() * .9 + Math.sin(f) * .11 + Math.sin(f * 2.51) * .06) * a; }
    filtra(x, 'banda', 3000 + Number(v) * 260, .7); soma(x, baque('cai' + v, 190, .07, { materia: .7, brilho: 1600 }), d - .03, .35);
    return acaba(x, .7, .03);
  },
  /** Motorzinho da máquina girando. Laço. */
  motor() { const x = vazio(2.5), r = chiado('motor'); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / TAXA; p += Math.PI * 2 * (118 + Math.sin(t * 5.03) * .8) / TAXA; x[i] = Math.sin(p) + .5 * Math.sin(2 * p + 1) + .35 * Math.sin(3 * p) + .2 * Math.sin(7 * p) * (1 + .4 * Math.sin(t * 31)) + r() * .28; } return acaba(emenda(filtra(x, 'baixa', 1700), .4), .5, 0); },
  /** O disco cantando no fio contínuo: sol e ré, os dois do tom. Laço. */
  canta() { const x = vazio(2.4); let a = 0, b = 0; for (let i = 0; i < x.length; i++) { const t = i / TAXA; a += Math.PI * 2 * 784 / TAXA; b += Math.PI * 2 * 1174.7 / TAXA; x[i] = (Math.sin(a) * .6 + Math.sin(b) * .45 + Math.sin(a * 3) * .06) * (.8 + .2 * Math.sin(t * Math.PI * 2 * 7.5)); } return acaba(emenda(x, .4), .45, 0); },
  engasga() { const x = vazio(.75), r = chiado('engasga'); let p = 0; for (let i = 0; i < x.length; i++) { const k = i / x.length; p += Math.PI * 2 * (125 - 88 * Math.sqrt(k)) / TAXA; const s = p % (Math.PI * 2) < 2.2 ? 1 : -.5; x[i] = (s * .6 + r() * .5 * (s > 0 ? 1 : .2)) * (1 - k) ** .7; } return acaba(filtra(aquece(x, 1.4), 'baixa', 2600), .7, .05); },
  dobra() { return acaba(soma(graos('dobra', .34, 26, 900, 3800, { queda: .006 }), filtra(sopro('dobra2', .3, { ataque: .05, queda: .07 }), 'banda', 1500, .8), .05, .8), .6, .05); },
  peca() { const x = vazio(.6); soma(x, baque('peca', 88, .32, { materia: .9, brilho: 500 }), .1, 1); soma(x, sopro('barbante', .1, { ataque: .02, queda: .03 }), 0, .16); soma(x, chapa('gancho', .2, 1.5), .02, .2); soma(x, chapa('trava', .16, 1.1), .32, .35); return acaba(x, .85, .1); },

  // ── caixa ──
  /** Leitor: um bipe redondo que serve de instrumento. */
  bipe(m) { const f = hz(Number(m)), x = vazio(.13); for (let i = 0; i < x.length; i++) { const t = i / TAXA, a = Math.min(1, t / .002) * (t < .055 ? 1 : Math.exp(-(t - .055) / .018)), w = Math.PI * 2 * f * t; x[i] = a * (Math.sin(w) + .3 * Math.sin(3 * w) + .11 * Math.sin(5 * w)); } return acaba(filtra(x, 'baixa', 6500), .6); },
  falha() { const x = vazio(.24); for (let i = 0; i < x.length; i++) { const t = i / TAXA, a = Math.min(1, t / .004) * Math.exp(-t / .09); x[i] = a * (Math.sign(Math.sin(t * 2 * Math.PI * 147)) + Math.sign(Math.sin(t * 2 * Math.PI * 139))) * .5; } return acaba(filtra(filtra(x, 'baixa', 1100), 'alta', 120), .55, .03); },
  ovo() { const x = vazio(.5); soma(x, graos('casquinha', .07, 16, 2500, 6500), 0, 1.6); soma(x, baque('ovo', 210, .1, { materia: .8, brilho: 1400 }), .015, .8); const g = filtra(sopro('gema', .34, { ataque: .02, queda: .07 }), 'banda', 620, 1.4); soma(x, g, .06, 2.2); soma(x, desliza(.16, 420, 160, { meia: .05, queda: .05 }), .08, .3); return acaba(x, .8, .05); },
  /** A gaveta: trava, trilho, sino e o dinheiro sacudindo. */
  gaveta() { const x = vazio(1.15); soma(x, chapa('trava', .1, 1.4), 0, .5); soma(x, sopro('trilho', .16, { ataque: .05, queda: .05 }), .02, .12); soma(x, baque('fundo', 120, .16, { materia: .8, brilho: 1200 }), .13, .9); soma(x, sino(1976, .95, .24), .1, .5); soma(x, sino(2349, .9, .22), .17, .42); [.16, .2, .235, .28].forEach((t, i) => soma(x, sino(4300 + i * 510, .1, .02), t, .12)); return acaba(x, .8, .15); },
  moeda(v) { const p = Number(v) <= 1 ? 1.16 : 1, x = vazio(.7); [0, .075, .125].forEach((t, i) => soma(x, parciais(.55, [[3150 * p, .8, .09], [5230 * p, 1, .12], [7480 * p, .5, .07], [9900 * p, .3, .04]]), t, [1, .35, .16][i])); soma(x, filtra(sopro('quina', .02, { queda: .002 }), 'alta', 2500), 0, .5); return acaba(x, .55, .1); },
  nota() { return acaba(soma(filtra(sopro('nota', .2, { ataque: .012, queda: .03 }), 'banda', 2400, .8), graos('nota2', .15, 9, 2500, 6000), .02, .8), .55, .03); },
  bala() { const x = vazio(.5); [0, .06, .14].forEach((t, i) => soma(x, parciais(.3, [[2480 + i * 130, 1, .05], [4660, .6, .035], [7320, .3, .02]]), t, 1 - i * .28)); soma(x, graos('papelzinho', .2, 14, 4000, 9000), .15, .5); return acaba(x, .55, .05); },
  plim() { const x = vazio(.8); soma(x, sino(hz(86), .5, .1), 0, .8); soma(x, sino(hz(91), .7, .17), .09, 1); return acaba(x, .6, .1); },

  // ── porta de aço ──
  chapa(v) { return acaba(chapa('chapa' + v, .2, .92 + Number(v) * .07), .7, .03); },
  /** Um palmo a menos. */
  estrondo() {
    const x = vazio(1.7); [0, .045, .085, .12].forEach((t, i) => soma(x, chapa('desce' + i, .2, 1.1 - i * .07), t, .35 + i * .08));
    soma(x, baque('chao', 58, .7, { corpo: 1.4, materia: 1, brilho: 420 }), .16, 1.3); soma(x, chapa('bate', 1, .55), .16, 1.1); soma(x, chapa('bate2', .7, .83), .165, .7);
    [.3, .38, .45, .53, .62].forEach((t, i) => soma(x, chapa('treme' + i, .3, .75 + i * .04), t, .22 - i * .035));
    soma(x, filtra(sopro('poeira', 1.1, { ataque: .01, queda: .2 }), 'baixa', 700), .16, .5);
    return acaba(x, .97, .3);
  },
  alca() { const x = vazio(.55); [0, .07, .16, .22, .33].forEach((t, i) => soma(x, chapa('alca' + i, .18, 2 + (i % 2) * .22), t, .5 - i * .08)); return acaba(x, .5, .05); },

  // ── gente ──
  /** 0 tênis, 1 chinelo, 2 sapato */
  passo(v) {
    const tipo = v[0], n = 'p' + v, x = vazio(.14);
    soma(x, baque(n, tipo === '2' ? 135 : 95, .07, { materia: .4, brilho: tipo === '2' ? 1500 : 480 }), 0, 1);
    soma(x, filtra(sopro(n + 's', .1, { ataque: .008, queda: tipo === '1' ? .03 : .014 }), 'banda', tipo === '1' ? 1300 : 2300, .7), tipo === '1' ? .035 : .006, tipo === '1' ? 1.2 : .45);
    return acaba(x, .6, .03);
  },
  bufa() { const x = sopro('bufa', .62, { ataque: .05, queda: .16 }), r = chiado('labio'); for (let i = 0; i < x.length; i++) { const t = i / TAXA; x[i] *= t < .16 ? .7 + .5 * Math.sin(t * 190 + r() * .3) : 1; } return acaba(filtra(filtra(x, 'banda', 760, .8), 'baixa', 2400), .55, .1); },
  escorrega() { const x = vazio(.7); let p = 0; for (let i = 0; i < .26 * TAXA; i++) { const k = i / (.26 * TAXA); p += Math.PI * 2 * (680 + 900 * k + 50 * Math.sin(k * 60)) / TAXA; x[i] = (Math.sin(p) + .4 * Math.sin(2 * p) + .25 * Math.sin(3 * p)) * Math.sin(Math.PI * k) * .45; } soma(x, baque('opa', 90, .2, { materia: .8 }), .36, .9); soma(x, graos('sacola', .22, 14, 1200, 4500), .38, .6); return acaba(x, .7, .05); },
  vupt() { const x = sopro('vupt', .34, { ataque: .1, queda: .045 }); filtra(x, 'banda', 1500, .7); soma(x, filtra(sopro('pano', .05, { queda: .008 }), 'banda', 2600, .8), .13, 1.6); return acaba(x, .75, .03); },

  // ── loja ──
  geladeiraAbre() { const x = vazio(.45); soma(x, desliza(.1, 90, 210, { meia: .03, queda: .035 }), 0, .9); soma(x, filtra(sopro('borracha', .16, { ataque: .02, queda: .035 }), 'banda', 850, .8), .01, 1.4); soma(x, filtra(sopro('frio', .35, { ataque: .1, queda: .09 }), 'alta', 2600), .06, .3); return acaba(x, .6, .08); },
  geladeira() { const x = vazio(.6); soma(x, baque('gela', 78, .28, { materia: .8, brilho: 520 }), 0, 1); [.03, .055, .09, .13].forEach((t, i) => soma(x, parciais(.25, [[2100 + i * 340, 1, .03], [3900 + i * 410, .6, .025], [6100, .3, .015]]), t, .24 - i * .045)); return acaba(x, .85, .08); },
  caixas() { const x = vazio(1.3), r = chiado('tombo'); let t = 0; for (let i = 0; i < 6; i++) { soma(x, baque('papelao' + i, 82 + i * 17, .26, { materia: 1.2, brilho: 650 + i * 90 }), t, 1 - i * .11); soma(x, graos('atrito' + i, .12, 8, 700, 2600), t, .4); t += .11 + (r() + 1) * .05; } return acaba(x, .92, .1); },
  caixa() { const x = vazio(.5); soma(x, filtra(sopro('arrasta', .28, { ataque: .1, queda: .06 }), 'banda', 900, .7), 0, .9); soma(x, baque('pousa', 92, .2, { materia: 1, brilho: 600 }), .22, 1); return acaba(x, .7, .05); },
  cestinha() { const x = vazio(.6); [0, .08, .14, .19].forEach((t, i) => soma(x, soma(parciais(.16, [[540 + i * 70, 1, .018], [1180, .7, .014], [2050, .5, .01]]), filtra(sopro('plastico' + i, .06, { queda: .008 }), 'banda', 1800, .8), 0, 1.3), t, 1 - i * .24)); soma(x, sino(2700, .3, .04), .1, .13); return acaba(x, .75, .05); },
  corrente() { const x = vazio(.8), r = chiado('elo'); for (let i = 0; i < 15; i++) soma(x, parciais(.07, [[900 + r() * 260, 1, .01], [2100 + r() * 500, .7, .008], [3700, .3, .005]]), i * .036 + (r() + 1) * .008, .7 - i * .035); soma(x, chapa('gancho', .16, 1.7), 0, .5); return acaba(x, .6, .05); },
  quadro() { const x = vazio(.9); soma(x, chapa('chave', .1, .8), 0, .6); soma(x, baque('chave2', 140, .1, { brilho: 1600 }), 0, 1); const h = parciais(.8, [[60, .6, 3], [120, 1, 3], [240, .4, 3], [360, .25, 3]], .3); soma(x, h, .05, .35); return acaba(x, .7, .35); },
  apagao() { const x = vazio(1.1); let p = 0; for (let i = 0; i < x.length; i++) { const k = i / x.length; p += Math.PI * 2 * (24 + 190 * Math.pow(1 - k, 2.6)) / TAXA; x[i] = (Math.sin(p) + .5 * Math.sin(2 * p) + .35 * Math.sin(3 * p) + .2 * Math.sin(5 * p)) * (1 - k) ** 1.3; } soma(x, baque('rele', 150, .12, { brilho: 2000 }), 0, 1); return acaba(aquece(x, 1.6), .8, .1); },
  /** Lâmpada querendo ir embora. */
  pisca() { const x = vazio(.5), r = chiado('pisca'); let liga = 0; for (let i = 0; i < x.length; i++) { if (i % 940 === 0) liga = r() > -.1 ? 1 : 0; const s = Math.sin(i / TAXA * Math.PI * 240); x[i] = liga * (Math.sign(s) * Math.abs(s) ** .3 * .5 + r() * .15); } return acaba(filtra(filtra(x, 'alta', 300), 'baixa', 3600), .35, .05); },
  latinha() { const x = vazio(1.25); soma(x, chapa('lacre', .07, 2.2), 0, .8); soma(x, filtra(sopro('gas', .5, { ataque: .004, queda: .11 }), 'alta', 3500), .03, .7); [.62, .86].forEach((t, i) => soma(x, desliza(.13, 300 - i * 25, 170, { meia: .03, queda: .04 }), t, .75)); return acaba(x, .65, .05); },
  picole() { const x = vazio(.5); soma(x, graos('embalagem', .34, 34, 3000, 9000, { queda: .003 }), 0, 1); soma(x, desliza(.09, 340, 900, { meia: .02, queda: .02 }), .32, .9); return acaba(x, .6, .05); },
  rodo() { const x = vazio(.7); let p = 0; const r = chiado('rodo'); for (let i = 0; i < x.length; i++) { const k = (i / x.length * 2) % 1, a = Math.sin(Math.PI * k) ** 1.2; p += Math.PI * 2 * (430 + 190 * k) / TAXA; x[i] = a * (Math.sin(p) * .22 + r() * .6); } return acaba(filtra(x, 'banda', 1200, .6), .45, .04); },
  pinga() { const x = vazio(.3); soma(x, desliza(.09, 520, 1350, { meia: .018, queda: .022 }), 0, 1); soma(x, desliza(.07, 700, 1500, { meia: .014, queda: .014 }), .11, .45); return acaba(x, .5, .02); },
  buzina() { const x = vazio(.6); [0, .24].forEach(t => { const b = vazio(.17); for (let i = 0; i < b.length; i++) { const s = i / TAXA; b[i] = (Math.sign(Math.sin(s * 2 * Math.PI * 392)) + Math.sign(Math.sin(s * 2 * Math.PI * 494))) * .4 * Math.min(1, s / .006) * Math.min(1, (.17 - s) / .02); } soma(x, b, t); }); return acaba(filtra(filtra(x, 'baixa', 2300), 'alta', 300), .5); },
  /** O ônibus chega, suspira o freio e abre a porta. */
  onibus() {
    const x = vazio(5.5), r = chiado('diesel'); let p = 0, l = 0;
    for (let i = 0; i < x.length; i++) { const t = i / TAXA, a = Math.min(1, t / 2.2) * (t > 3.6 ? Math.exp(-(t - 3.6) / .8) : 1); p += Math.PI * 2 * (t < 2.4 ? 46 - t * 5 : 33) / TAXA; l += (r() - l) * .05; x[i] = a * (Math.sin(p) + .7 * Math.sin(2 * p + .5) + .5 * Math.sin(3 * p) + .35 * Math.sin(4 * p + 1) + .3 * Math.sin(6 * p) + l * 5 * (.7 + .3 * Math.sin(p / 2))); }
    filtra(x, 'baixa', 750); aquece(x, .7);
    soma(x, filtra(sopro('freio', .8, { ataque: .01, queda: .17 }), 'alta', 2600), 2.35, .55); soma(x, filtra(sopro('portinha', .5, { ataque: .03, queda: .1 }), 'banda', 1500, .7), 3.05, .9);
    return acaba(x, .85, .5);
  },

  // ── fim do dia e papel ──
  interruptor() { return acaba(soma(parciais(.05, [[1900, 1, .006], [3300, .7, .004]]), baque('int', 240, .04, { brilho: 2500 }), 0, .6), .5); },
  impressora(v) { const x = vazio(.16), r = chiado('agulha' + v); for (let i = 0; i < x.length; i++) { const t = i / TAXA; x[i] = (Math.sin(t * 2 * Math.PI * 236) > .2 ? r() : 0) * (.6 + .4 * Math.sin(t * 90 + Number(v) * 2)); } return acaba(filtra(filtra(x, 'pico', 2300, 1.5, 9), 'alta', 700), .38, .01); },
  rasga() { return acaba(soma(graos('rasga', .24, 40, 1800, 7000, { queda: .003 }), filtra(sopro('rasga2', .22, { ataque: .06, queda: .05 }), 'banda', 3300, .7), 0, 1), .55, .02); },
  carimbo() { const x = vazio(.3); soma(x, baque('carimbo', 86, .2, { corpo: 1.3, materia: 1, brilho: 900 }), 0, 1); soma(x, chapa('mola', .1, 1.3), .055, .16); return acaba(x, .9, .05); },
  papel(v) { const x = sopro('folha' + v, .3, { ataque: .07, queda: .05 }); filtra(x, 'banda', 2700, .55); return acaba(soma(x, graos('folha2' + v, .22, 9, 2500, 6500), .06, .7), .5, .04); },
  toque() { return acaba(soma(baque('toque', 260, .05, { materia: .5, brilho: 2200 }), parciais(.05, [[1240, .5, .008]]), 0, .5), .5); },
  surdinho() { return acaba(baque('surdinho', 120, .09, { materia: .25, brilho: 350 }), .5); },
  /** Placa de madeira balançando no barbante. */
  placa() { const x = vazio(.35); [0, .1, .17].forEach((t, i) => soma(x, soma(parciais(.09, [[430, 1, .014], [980, .6, .009], [1700, .3, .006]]), baque('placa' + i, 180, .05), 0, .6), t, 1 - i * .36)); return acaba(x, .6, .03); },
  cofre() { const x = vazio(1.1), r = chiado('cofre'); for (let i = 0; i < 12; i++) soma(x, parciais(.3, [[(2700 + r() * 500), .8, .05], [4900 + r() * 700, 1, .06], [7600, .4, .03]]), i * .055 + (r() + 1) * .012, .75 - i * .045); soma(x, baque('porco', 230, .1), 0, .5); return acaba(x, .55, .1); },
  vento(v) { const x = sopro('vento' + v, .42, { ataque: .15, queda: .07 }); return acaba(filtra(filtra(x, 'banda', v === '1' ? 620 : 440, .6), 'baixa', 1600), .5, .06); },
  fogos() { const x = vazio(1); soma(x, baque('fogos', 120, .16, { materia: 1.2, brilho: 1800 }), 0, 1); soma(x, graos('papelpicado', .8, 40, 2500, 8000, { junta: 1.8 }), .05, .5); return acaba(x, .75, .1); },

  // ── contínuos (laços) ──
  /** Geladeiras trabalhando e ar parado. */
  zumbido() { const x = vazio(6), r = chiado('ar'); let b = 0; for (let i = 0; i < x.length; i++) { const t = i / TAXA; b += (r() - b) * .02; x[i] = b * 2.6 + (.5 * Math.sin(t * 2 * Math.PI * 120) + .22 * Math.sin(t * 2 * Math.PI * 180.5) + .12 * Math.sin(t * 2 * Math.PI * 240)) * (.16 + .03 * Math.sin(t * 2.1)); } return acaba(emenda(filtra(x, 'alta', 70), .8), .4, 0); },
  /** Rua cedo: carro longe e passarinho no fio. */
  rua() {
    const x = vazio(11), r = chiado('longe'); let b = 0;
    for (let i = 0; i < x.length; i++) { const t = i / TAXA; b += (r() - b) * .03; x[i] = b * (1.1 + .7 * Math.sin(t * .57) + .4 * Math.sin(t * 1.3)); }
    filtra(x, 'baixa', 620);
    const pia = (t, f, vezes) => { for (let k = 0; k < vezes; k++) { const c = vazio(.11); let p = 0; for (let i = 0; i < c.length; i++) { const q = i / c.length; p += Math.PI * 2 * (f + 900 * Math.sin(q * Math.PI * (k % 2 ? 2 : 1)) - 300 * q) / TAXA; c[i] = Math.sin(p) * Math.sin(Math.PI * q) ** 1.5; } soma(x, c, t + k * .135, .1); } };
    pia(.9, 3300, 4); pia(3.4, 2700, 2); pia(4, 3500, 3); pia(6.8, 3100, 5); pia(8.9, 2600, 2);
    return acaba(emenda(x, 1), .5, 0);
  },
  chuva() { const x = vazio(5), r = chiado('chuva'); for (let i = 0; i < x.length; i++) x[i] = r() * .3; filtra(x, 'banda', 2600, .35); const g = graos('pingos', 4.9, 260, 1200, 5200, { queda: .003 }); soma(x, g, 0, .35); return acaba(emenda(x, .7), .5, 0); },
};
