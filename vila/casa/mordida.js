// Comer de verdade: a comida vai à boca, some um pedaço a cada mordida e, na mesa, sobra o prato vazio.
// O que é de beber baixa no copo, e a sopa baixa no prato fundo. Quem chama é `come`, em vida.js.
const DE_BEBER = { leite: '#ffffff', suco: '#ff9a3d', cocoverde: '#e9f7ee' };
const MORDIDAS = [[], [[27, 6, 8]], [[27, 6, 9], [25, 17, 8], [16, 3, 7]], [[27, 6, 10], [25, 18, 10], [15, 5, 9], [4, 3, 7], [27, 28, 7]]];
// não se corta: cada um recebe uma porção menor
const PORCAO = ['sorvete', 'raspadinha', 'pipoca', 'uva', 'morango', 'batata'];
// onde fica o pedaço `i` de `t` na figura: metades, terços (o do meio é mais estreito, para dar a mesma quantidade) ou quartos
const PEDACO = (i, t) => t === 4 ? [i % 2 * 16, (i >> 1) * 16, 16, 16] : t === 3 ? [[0, 0, 12.200, 32], [12.200, 0, 7.600, 32], [19.800, 0, 12.200, 32]][i] : [i * 16, 0, 16, 32];
// o pedaço de quem dividiu, no meio do quadro, com as mordidas de cima para baixo
function svgPedaco(k, n, [i, t]) {
  const [x, y, l, a] = PEDACO(i, t), y0 = 16 - a / 2, corte = y0 + a * (.1 + n * .2), r = l / 5;
  return `<svg viewBox="0 0 32 32"><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32"><rect x="${16 - l / 2}" y="${y0}" width="${l}" height="${a}" fill="#fff"/>${n ? `<rect width="32" height="${corte}" fill="#000"/>${[-1, 0, 1].map(d => `<circle cx="${16 + d * l / 3}" cy="${corte}" r="${r}" fill="#000"/>`).join('')}` : ''}</mask><g mask="url(#m)"><g transform="translate(${16 - l / 2 - x} ${y0 - y})">${FIG_CASA[k]}</g></g></svg>`;
}
// a figura do botão Dividir: a comida em duas partes
const svgDividida = k => { const f = DE_BEBER[k] || k === 'sopa' || PORCAO.includes(k) ? svgComida(k, 0, [0, 2]).replace(/^<svg[^>]*>|<\/svg>$/g, '') : ''; return f ? `<svg viewBox="4 0 44 32"><g>${f}</g><g transform="translate(20 0)">${f}</g></svg>` : `<svg viewBox="-5 -3 42 38"><clipPath id="a"><rect width="16" height="32"/></clipPath><clipPath id="b"><rect x="16" width="16" height="32"/></clipPath><g transform="translate(-4 0)"><g clip-path="url(#a)">${FIG_CASA[k]}</g></g><g transform="translate(4 0)"><g clip-path="url(#b)">${FIG_CASA[k]}</g></g></svg>`; };
// a comida depois de `n` mordidas (de 0 a 3), em 32 x 32; `parte` é [qual, de quantas], quando ela dividiu
function svgComida(k, n = 0, parte = null) {
  if (parte && PORCAO.includes(k)) { const l = 34 / Math.sqrt(parte[1]); return `<svg viewBox="0 0 32 32"><svg x="${16 - l / 2}" y="${16 - l / 2}" width="${l}" height="${l}" ${svgComida(k, n).slice(5)}</svg>`; }
  if (parte && !DE_BEBER[k] && k !== 'sopa') return svgPedaco(k, n, parte);
  if (DE_BEBER[k]) { const cheio = parte ? (1 - 1 / parte[1]) * 13 : 0, y = 8 + cheio + n * (18 - cheio) / 3; return `<svg viewBox="0 0 32 32"><path d="M7 3h18l-2 25a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2Z" fill="#d6effa"/><path d="M${7.400 + (y - 3) * .08} ${y}H${24.600 - (y - 3) * .08}L23 27a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2Z" fill="${DE_BEBER[k]}"/><path d="M7 3h18l-2 25a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2Z" stroke="#8fbfd8" stroke-width="1.500" fill="none"/></svg>`; }
  if (k === 'sopa') return `<svg viewBox="0 0 32 32"><path d="M2 13h28q-1 14-14 14T2 13Z" fill="#5db3e4"/><ellipse cx="16" cy="13" rx="14" ry="5.500" fill="#fff"/><ellipse cx="16" cy="13.500" rx="12" ry="4.200" fill="#dcebf3"/><ellipse cx="16" cy="${13.500 + n * .5}" rx="${12 - n * 2.600}" ry="${4.200 - n * .9}" fill="#f0862f"/>${n < 3 ? `<g transform="translate(16 14)"><circle cx="${-5 + n}" r="1.300" fill="#58b880"/><circle cx="${4 - n}" cy="-1" r="1.300" fill="#ffd34d"/></g>` : ''}</svg>`;
  const f = FIG_CASA[k]; if (!n) return `<svg viewBox="0 0 32 32">${f}</svg>`;
  return `<svg viewBox="0 0 32 32"><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32"><rect width="32" height="32" fill="#fff"/>${MORDIDAS[n].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#000"/><circle cx="${x - r * .7}" cy="${y + r * .7}" r="${r * .4}" fill="#000"/>`).join('')}</mask><g mask="url(#m)">${f}</g></svg>`;
}
const PRATO_FUNDO = '<svg viewBox="0 0 64 30"><ellipse cx="32" cy="17" rx="31" ry="12" fill="#c9d3e4"/><ellipse cx="32" cy="14" rx="31" ry="12" fill="#fff"/><ellipse cx="32" cy="14" rx="20" ry="7" fill="#e6ecf4"/></svg>';
const PRATO_VAZIO = PRATO_FUNDO.replace('</svg>', '<g fill="#d9a45c"><circle cx="24" cy="13" r="1.600"/><circle cx="37" cy="16" r="1.300"/><circle cx="33" cy="11" r="1"/><circle cx="42" cy="13" r="1.400"/></g></svg>');
const COLHER = '<svg viewBox="0 0 20 44"><path d="M10 16v25" stroke="#8fa0b8" stroke-width="4" stroke-linecap="round"/><ellipse cx="10" cy="9" rx="7.500" ry="8" fill="#b9c6d8"/><ellipse cx="10" cy="9" rx="5" ry="5.500" fill="#f0862f"/></svg>';

// `o` é a mesa, ou nada quando come com a mão. `velha` é a comida que já estava na mão. Devolve como parar no meio
function comeDeVerdade(j, g, k, o, velha, { ela, som: comSom, fim, parte }) {
  const { cena } = j, bebe = !!DE_BEBER[k], sopa = k === 'sopa', b = corpoDe(g.p), tam = o ? 48 : 38, coisas = []; let vivo = true;
  const dorme = ms => new Promise(ok => j.espera(ms, ok)), calma = ela ? 1 : 1.400;
  const para = () => { if (!vivo) return; vivo = false; coisas.forEach(i => i.destroy()); if (velha.active) velha.destroy(); g.levaMao = 0; g.cara = null; g.come = false; g.piscou = null; };
  g.come = true;
  (async () => {
    const cara = boca => j.imagem(`<svg viewBox="0 0 264 284">${svgCabeca({ ...g.p, boca })}</svg>`, 264 * g.k, 284 * g.k);
    const [fases, boca1, boca2, mastiga, tMao, tPrato, tVazio, tColher] = await Promise.all([Promise.all([0, 1, 2, 3].map(n => j.imagem(svgComida(k, n, parte), tam))), cara('smile'), cara('eating'), cara('twinkle'),
      j.imagem(`<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="${g.p.pele}"/></svg>`, 17), j.imagem(PRATO_FUNDO, 72, 34), j.imagem(PRATO_VAZIO, 72, 34), j.imagem(COLHER, 18, 40)]);
    if (!j.vivo || !vivo || !velha.active) return para();
    // na mesa, tudo fica na cena; de pé ou sentada longe da mesa, a comida segue o corpo
    const noColo = !o, base = noColo ? { x: velha.x, y: velha.y } : { x: g.x, y: o.y - o.i.displayHeight * .72 }, boca = noColo ? { x: 9, y: (152 - b.pe) * g.k } : { x: g.x + 4, y: g.y + (152 - b.pe) * g.k };
    const poe = (t, x, y, d) => { const i = j.poe(t, x, y); if (noColo) g.c.add(i); else i.setDepth(o.i.depth + d); coisas.push(i); return i; };
    velha.destroy(); const prato = noColo ? null : poe(tPrato, base.x, base.y + 6, 1);
    const comida = poe(fases[0], base.x, base.y - (noColo || sopa ? 0 : 10), 1.100), mao = poe(tMao, base.x + 9, base.y + 6, 1.200).setVisible(false), colher = sopa && !noColo ? poe(tColher, base.x + 16, base.y - 6, 1.150) : null;
    const move = colher || comida, casa0 = { x: move.x, y: move.y }, v = { t: 0 };
    const vai = para1 => new Promise(ok => j.move({ targets: v, t: para1, duration: 380 * calma, ease: 'Sine.easeInOut', onUpdate: () => {
      if (!vivo || !move.active) return; const x = casa0.x + (boca.x - casa0.x) * v.t, y = casa0.y + (boca.y + (bebe ? -2 : 4) - casa0.y) * v.t;
      move.setPosition(x, y).setAngle(bebe ? -38 * v.t : 0); mao.setPosition(x + (colher ? 2 : 11), y + (colher ? 16 : 9)).setVisible(comida.visible && v.t > (noColo ? .3 : .02)); g.levaMao = v.t;
    }, onComplete: ok }));
    await dorme(500);
    for (let n = 1; n <= 4; n++) {
      if (!vivo) return; g.cara = boca1; g.piscou = null; await vai(1); if (!vivo) return;
      if (n < 4) comida.setTexture(fases[n]); else if (!sopa && !bebe) comida.setVisible(false); else if (bebe) comida.setTexture(fases[3]);
      if (n === 4 && sopa) comida.setTexture(fases[3]);
      if (comSom()) { if (bebe || sopa) { nota(260 + n * 20, 0, .1, 'sine', .07); nota(200 + n * 20, .1, .1, 'sine', .06); } else { nota(210, 0, .04, 'square', .03); nota(150, .05, .05, 'triangle', .07); } }
      if (!bebe && !sopa) for (let i = 0; i < 3; i++) { const m = cena.add.circle(boca.x + (i - 1) * 5, boca.y + 6, 1.800, 0xd9a45c); if (noColo) g.c.add(m); else m.setDepth(o.i.depth + 1.300); coisas.push(m); j.move({ targets: m, y: m.y + 26, x: m.x + (i - 1) * 6, alpha: 0, duration: 520, ease: 'Quad.easeIn' }); }
      if (bebe) await dorme(450); await vai(0); if (!vivo) return;
      // mastiga com a boca cheia
      for (let i = 0; i < (bebe ? 1 : 4); i++) { g.cara = i % 2 ? mastiga : boca2; g.piscou = null; await dorme(210 * calma); if (!vivo) return; }
    }
    g.cara = null; g.piscou = null; g.levaMao = 0; mao.setVisible(false); if (colher) colher.setAngle(60);
    if (noColo) comida.setVisible(false); else if (prato && !sopa && !bebe) prato.setTexture(tVazio);
    fim(); g.come = false; if (!noColo) await dorme(5500); para();
  })();
  return para;
}
