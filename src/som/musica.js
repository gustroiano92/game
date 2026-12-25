// A banda da loja: violão e ganzá são o chão; cada posto no embalo traz o seu instrumento; na Correria Gostosa entra o tema.
/** @import {Posto} from '../contratos/tipos.js' */
/** @import {Mesa} from './mesa.js' */
import { sorteioDeEnfeite } from '../comum/util.js';
import { CASA, ACORDES, HARMONIA, MELODIA, COMPASSOS, VIOLAO, CAVACO, TAMBORIM, AGOGO, SURDO, PANDEIRO } from './partitura.js';

/** Cada posto, um instrumento (GDD 18.2). */
const POSTOS = /** @type {Posto[]} */ (['padaria', 'frios', 'caixa1', 'caixa2']);
const VOLUME = { padaria: .21, frios: .46, caixa1: .42, caixa2: .26 };
const NIVEL = [0, .5, .82, 1];
/** O balanço: a 2ª e a 4ª semicolcheias chegam um fio antes. */
const GINGA = [0, .004, -.007, -.013];
const ADIANTE = .16;

/** jeito: o que está tocando. 'loja' o dia; 'capa' violão e assobio; 'rua' violão manso; 'livia' caixinha de música; 'calado' nada.
 * @typedef {'loja'|'capa'|'rua'|'livia'|'calado'} JeitoDaMusica */

/** @param {Mesa} m */
export function criaMusica(m) {
  const { ctx } = m, r = sorteioDeEnfeite(104);
  // a banda toca atrás de um pano; na correria o pano abre
  const pano = ctx.createBiquadFilter(); pano.type = 'lowpass'; pano.frequency.value = 6500; pano.Q.value = .3; pano.connect(m.musica);
  const canal = {}, lado = { base: 0, padaria: 0, frios: .28, caixa1: -.32, caixa2: .42, tema: -.1, mao: -.18 };
  for (const k in lado) {
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null, g = m.ganho(0, p || pano);
    if (p) { p.pan.value = lado[k]; p.connect(pano); }
    canal[k] = g.gain;
    canal[k + '.no'] = g;
  }
  let casa = 0, proxima = 0, volta = 0, tocando = false;
  /** @type {JeitoDaMusica} */ let jeito = 'calado';
  const nivel = { padaria: 0, frios: 0, caixa1: 0, caixa2: 0 }, manca = { padaria: 0, frios: 0, caixa1: 0, caixa2: 0 };
  let correria = false, abre = false, tensao = false, baixinho = 1;
  /** @type {{f:AudioBufferSourceNode, g:GainNode}|null} */ let sopro = null;

  const acaso = v => (r() - .5) * v;
  /** Quem está perdendo o embalo erra o tempo, falta e desafina. */
  function bate(posto, chave, t, vol) {
    const tonto = manca[posto] > ctx.currentTime;
    if (tonto && r() < .3) return;
    m.nota(chave, canal[posto + '.no'], t + (tonto ? .02 + r() * .075 : acaso(.006)), vol * (1 + acaso(.16)) * (tonto ? .8 : 1), tonto ? .97 + r() * .02 : 1);
  }

  function toca(c, t) {
    const n = Math.floor(c / 8) % COMPASSOS, i = c % 8, dezesseis = c % 16, meio = i < 4 ? 0 : 1, ac = ACORDES[HARMONIA[n][meio]], seguinte = ACORDES[HARMONIA[(n + 1) % COMPASSOS][0]];
    const cheio = correria && jeito === 'loja', fimDeParte = n % 8 === 7;
    const base = canal['base.no'];

    if (jeito === 'livia') {
      // caixinha de música: arpejo de criança, uma nota a cada colcheia
      if (i % 2 === 0) { const v = ac.v; m.nota('caixinha:' + (v[[0, 2, 1, 2][i / 2]] + 12), base, t + acaso(.008), i ? .16 : .24); }
      if (i === 0) m.nota('dedo:' + ac.b[0], base, t, .5);
      if (i % 4 === 2) m.nota('ganza:l', base, t, .1);
      return;
    }
    if (jeito === 'capa' || jeito === 'rua') {
      // sozinho com o violão, sem pressa
      if (i === 0) m.nota('dedo:' + ac.b[0], base, t, .55);
      if (i === 4) m.nota('dedo:' + ac.b[1], base, t, .36);
      const des = jeito === 'capa' ? 'x..x..x.' : 'x.....x.';
      if (des[i] === 'x' && (i || n % 2)) m.nota('violao:' + ac.v.join('_'), base, t + acaso(.01), i ? .3 : .24);
      if (jeito === 'rua' && i === 0 && n % 2 === 0) m.nota('aberto:' + ac.v.join('_'), base, t, .34);
      if (jeito === 'capa' && i % 2 === 0) m.nota('ganza:l', base, t, .05);
      if (c % 64 === 0) entraTema(Math.floor(n / 8), t, 'assobio', jeito === 'capa' && Math.floor(n / 8) % 2 === 0 ? .20 : 0);
      return;
    }

    // ── chão: violão e ganzá (somem quando a porta está no último palmo) ──
    const desenho = VIOLAO[(Math.floor(n / 4) + (cheio ? 1 : 0)) % 3], adianta = dezesseis === 15 && desenho[15] === 'x';
    if (i === 0) m.nota('dedo:' + ac.b[0], base, t, .72);
    if (i === 4) m.nota('dedo:' + ac.b[1], base, t, .54);
    // baixaria: caminho de baixo para o compasso seguinte
    if (n % 4 === 3 && (i === 6 || i === 7)) m.nota('dedo:' + (seguinte.b[0] + (i === 6 ? -2 : -1)), base, t, cheio ? .6 : .42);
    if (desenho[dezesseis] === 'x') m.nota('violao:' + (adianta ? seguinte : ac).v.join('_'), base, t + acaso(.006), (i % 4 === 0 ? .36 : .46) + acaso(.06));
    m.nota('ganza:' + (i % 4 === 2 ? 'f' : 'l'), base, t + acaso(.004), i % 4 === 2 ? .15 : i % 2 ? .06 : .085);

    // ── postos ──
    const s = SURDO[cheio ? 3 : nivel.padaria][dezesseis];
    if (s && s !== '.') bate('padaria', 'surdo:' + s, t, s === 'g' ? 1 : s === 'a' ? .6 : .42);
    if (nivel.padaria === 1 && dezesseis === 0) bate('padaria', 'surdo:m', t, .5);

    const cv = CAVACO[cheio ? 3 : nivel.frios][dezesseis];
    if (cv && cv !== '.') bate('frios', 'cavaco:' + cv + ':' + ac.c.join('_'), t, cv === 'x' ? .26 : dezesseis % 8 === 2 || dezesseis % 8 === 5 ? 1 : .72);
    // no embalo cheio, o cavaquinho responde no fim da frase
    if (nivel.frios === 3 && !cheio && n % 4 === 3 && i >= 2) bate('frios', 'ponta:' + (ac.c[(i * 2) % ac.c.length] + (i % 3 ? 0 : 12)), t, .8);

    const virada = (nivel.caixa1 === 3 || cheio) && fimDeParte && i >= 4;
    const tb = virada ? 'f' : TAMBORIM[cheio ? 3 : nivel.caixa1][dezesseis];
    if (tb && tb !== '.') bate('caixa1', 'tamborim:' + tb, t, tb === 'f' ? (dezesseis % 4 ? .85 : 1) : tb === 'd' ? .3 : .42);

    const ag = AGOGO[cheio ? 3 : nivel.caixa2][dezesseis];
    if (ag && ag !== '.') bate('caixa2', 'agogo:' + ag, t, dezesseis ? .8 : 1);

    // ── Correria Gostosa: pandeiro, palma e o tema ──
    if (cheio) {
      const mao = canal['mao.no'], p = PANDEIRO[dezesseis];
      m.nota('pandeiro:' + p.toLowerCase(), mao, t + acaso(.005), p === 'P' ? 1 : p === 't' ? .62 : p === 'p' ? .5 : i % 2 ? .3 : .45);
      if ('..x..x....x..x..'[dezesseis] === 'x') m.nota('palma:', mao, t + acaso(.012), .5);
      if (!sopro) entraTema(Math.floor(n / 8), t, 'flauta', .42, (n % 8) * 8 + i);
      if (c % 64 === 0) entraTema(Math.floor(n / 8), t, 'flauta', .42);
    }
  }

  /** Põe a melodia da parte p no ar, já no ponto certo se entrou no meio. */
  function entraTema(p, t, com, vol, casas = 0) {
    if (sopro) { const s = sopro; sopro = null; s.g.gain.setTargetAtTime(0, t, .02); s.f.stop(t + .2); }
    if (!vol) return;
    const chave = `frase:${com}:${p % MELODIA.length}`;
    const f = ctx.createBufferSource(), g = ctx.createGain();
    f.buffer = m.amostra(chave); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (casas ? .06 : .004));
    f.connect(g); g.connect(canal['tema.no']); f.start(t, casas * CASA);
    f.onended = () => { if (sopro && sopro.f === f) sopro = null; };
    sopro = { f, g };
  }
  function calaTema(tempo = .1) { if (!sopro) return; sopro.g.gain.setTargetAtTime(0, ctx.currentTime, tempo); sopro.f.stop(ctx.currentTime + tempo * 6); sopro = null; }

  /** Volumes de cada canal, conforme o estado. */
  function mistura(tempo = .35) {
    const loja = jeito === 'loja', cheio = loja && correria;
    m.vai(canal.base, (jeito === 'calado' || (loja && tensao && !cheio) ? 0 : loja ? (cheio ? .78 : .74) : jeito === 'livia' ? .5 : .62) * baixinho, tempo);
    for (const p of POSTOS) m.vai(canal[p], (loja ? cheio ? VOLUME[p] * 1.08 : VOLUME[p] * NIVEL[nivel[p]] : 0) * baixinho, tempo);
    m.vai(canal.tema, (cheio || jeito === 'capa' ? 1 : 0) * baixinho, tempo); m.vai(canal.mao, (cheio ? .34 : 0) * baixinho, tempo);
    m.vai(pano.frequency, cheio ? 17000 : 6500, .5);
  }

  return {
    get jeito() { return jeito; },
    /** @param {JeitoDaMusica} novo */
    muda(novo) {
      if (novo === jeito) return;
      jeito = novo; calaTema();
      casa = 0; volta = 0; proxima = Math.max(proxima, ctx.currentTime + .12);   // jeito novo começa do começo, no próximo tempo
      mistura(.25);
    },
    /** @param {{niveis:Record<Posto,number>, correria:boolean, tensao:boolean}} o */
    estado({ niveis, correria: c, tensao: t }) {
      let mudou = c !== correria || t !== tensao;
      for (const p of POSTOS) if (niveis[p] !== nivel[p]) { if (niveis[p] > nivel[p]) manca[p] = 0; nivel[p] = niveis[p]; mudou = true; }
      if (!mudou) return;
      if (correria && !c) calaTema(.25);
      abre = c && !correria; correria = c; tensao = t;
      if (abre) { const q = proxima; for (let i = 0; i < 4; i++) m.nota('tamborim:f', canal['mao.no'], q + i * CASA / 2, .5 + i * .12); }
      mistura(c || abre ? .12 : .4);
    },
    /** Nos últimos 3 s do embalo. */
    falha(posto) { manca[posto] = ctx.currentTime + 3; },
    /** Abaixa a banda enquanto alguém fala (1 = normal). */
    baixinho(v) { if (v !== baixinho) { baixinho = v; mistura(.2); } },
    liga(b) { if (b === tocando) return; tocando = b; proxima = ctx.currentTime + .08; if (!b) calaTema(.05); },
    /** Agenda o que falta até ADIANTE s à frente. Chamar a cada quadro. */
    quadro() {
      if (!tocando || jeito === 'calado') return;
      const agora = ctx.currentTime;
      if (proxima < agora - .05) {   // a aba dormiu ou engasgou: pula para a frente sem despejar notas atrasadas
        const pula = Math.ceil((agora - proxima) / CASA); casa += pula; proxima += pula * CASA;
        if (sopro) calaTema(.03);
      }
      while (proxima < agora + ADIANTE) { toca(casa, proxima + GINGA[casa % 4]); casa++; proxima += CASA; }
    },
    /** Hora da próxima batida forte, para o que quiser cair no tempo. */
    get noTempo() { return proxima + ((4 - casa % 4) % 4) * CASA; },
  };
}
