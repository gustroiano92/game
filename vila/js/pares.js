// Pares: achar as figuras iguais. Não tem tempo nem erro; começa com 2 pares e cresce aos poucos.
// Quando o par aparece, as duas figuras ganham vida e continuam se mexendo na carta.
const TAMANHOS_PARES = [2, 2, 3, 3, 4, 4, 6];
// jeito de cada figura se mexer; as outras balançam. Tudo devagar.
const JEITOS_PARES = {
  bola: { y: -9, duration: 480, ease: 'Quad.easeOut' }, maca: { y: -7, duration: 520, ease: 'Quad.easeOut' }, pao: { y: -7, duration: 520, ease: 'Quad.easeOut' },
  peixe: { x: { from: -6, to: 6 }, duration: 1100 }, estrela: { angle: { from: -16, to: 16 }, duration: 1300 }, balanca: { angle: { from: -8, to: 8 }, duration: 900 }
};

function abrePares(ctx) {
  const nivel = Vila.e.niveis.pares || 0;
  const n = TAMANHOS_PARES[Math.min(nivel, TAMANHOS_PARES.length - 1)];
  const embaralha = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
  // o desenho do dia sempre aparece, e nunca junto de outro com o mesmo nome
  const prontas = Object.keys(FIGURAS_PRONTAS).filter(k => FIGURAS_PRONTAS[k][0] !== (NOMES_FIGURA.dia || '').toLowerCase());
  const tipos = embaralha([...Object.keys(FIGURAS).filter(k => k !== 'dia'), ...prontas]).slice(0, n);
  if (FIGURAS.dia) tipos[0] = 'dia';
  const desenhoDe = k => FIGURAS[k] ? figura(k) : `<svg viewBox="0 0 32 32">${FIGURAS_PRONTAS[k][1]}</svg>`;
  const L = 129, A = 150; // a carta em tamanho cheio; na tela ela só diminui

  return Jogos.abre(async j => {
    const carta = (cor, base, extra = '') => `<svg viewBox="0 0 ${L} ${A}"><rect width="${L}" height="${A}" rx="20" fill="${base}"/><path d="M0 20A20 20 0 0 1 20 0H${L - 20}a20 20 0 0 1 20 20v${A - 46}a20 20 0 0 1-20 20H20A20 20 0 0 1 0 ${A - 26}Z" fill="${cor}"/>${extra}</svg>`;
    const [verso, frente, par, ...figuras] = await Promise.all([
      j.imagem(carta('#4d5cc4', '#3e4aa6', `<svg x="22" y="29" width="85" height="85" viewBox="0 0 80 80">${FIGURAS.estrela}</svg>`), L, A),
      j.imagem(carta('#fff', '#dfe3f7'), L, A),
      j.imagem(carta('#fff', '#fff', `<rect x="3" y="3" width="${L - 6}" height="${A - 6}" rx="17" stroke="#58b880" stroke-width="6"/>`), L, A),
      ...tipos.map(k => j.imagem(desenhoDe(k), 100))
    ]);
    if (!j.vivo) return;
    let abertas = [], achados = 0, volta = null;
    j.passos(0, n);

    const cartas = embaralha([...tipos, ...tipos]).map(k => {
      const fundo = j.poe(verso), fig = j.poe(figuras[tipos.indexOf(k)]).setVisible(false);
      const c = j.cena.add.container(0, 0, [fundo, fig]).setSize(L, A).setInteractive();
      return Object.assign(c, { k, fundo, fig, aberta: false, par: false, tam: 1 });
    });
    j.arruma(() => {
      const emPe = j.a >= j.l, menor = n === 6 ? 3 : 2, maior = n * 2 / menor;
      const col = emPe ? menor : maior, lin = emPe ? maior : menor, vao = 14;
      const tam = Math.min(1.15, (j.l - vao * (col - 1)) / col / L, (j.a - vao * (lin - 1)) / lin / A);
      cartas.forEach((c, i) => {
        c.tam = tam;
        c.setScale(tam).setPosition(j.l / 2 + (i % col - (col - 1) / 2) * (L * tam + vao), j.a / 2 + ((i / col | 0) - (lin - 1) / 2) * (A * tam + vao));
      });
    });

    function vira(c, aberta) {
      c.aberta = aberta;
      if (c.giro) c.giro.stop();
      c.giro = j.move({ targets: c, scaleX: 0, duration: 110, ease: 'Sine.easeIn', onComplete: () => {
        c.fundo.setTexture(aberta ? frente : verso); c.fig.setVisible(aberta);
        c.giro = j.move({ targets: c, scaleX: c.tam, duration: 140, ease: 'Back.easeOut' });
      } });
    }
    const pula = c => j.move({ targets: c, scale: { from: c.tam, to: c.tam * 1.08 }, duration: 160, yoyo: true, ease: 'Sine.easeInOut' });
    function ganhaVida(c) {
      c.fundo.setTexture(par);
      pula(c);
      j.brilha(c.x, c.y, L * c.tam * .75);
      if (!j.calmo) j.move({ targets: c.fig, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', ...(JEITOS_PARES[c.k] || JEITOS_PARES.balanca) });
    }
    const fecha = () => { if (volta) volta.remove(); volta = null; abertas.forEach(c => vira(c, false)); abertas = []; };

    for (const c of cartas) c.on('pointerdown', () => {
      if (c.par) { SOM.toca(); return pula(c); } // par achado também responde ao toque
      if (c.aberta) return;
      if (abertas.length === 2) fecha();
      SOM.toca(); vira(c, true); abertas.push(c);
      if (abertas.length < 2) return;
      if (abertas[0].k !== c.k) { volta = j.espera(1700, fecha); return; }
      const dupla = abertas; abertas = [];
      dupla.forEach(d => { d.par = true; });
      j.espera(330, () => {
        dupla.forEach(ganhaVida); SOM.pronto(); j.passos(++achados, n);
        if (achados < n) return;
        Vila.e.niveis.pares = nivel + 1;
        j.espera(900, () => cartas.forEach((d, i) => j.espera(i * 70, () => pula(d))));
        j.espera(2300, j.fim);
      });
    });
  }, ctx);
}
