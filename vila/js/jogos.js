// Base de todos os jogos: abre o Phaser no palco e entrega a cada jogo as mesmas peças.
// O Phaser só é baixado quando a vila abre, e um único jogo dele serve para todos: cada atividade é uma cena.
//
// Um jogo novo é uma função monta(j), e o item dele em lugares.js abre com Jogos.abre(monta, ctx). O `j` tem:
//   cena, l, a               a cena do Phaser e o tamanho da área, em pixels de CSS
//   passos, fim              as bolinhas do alto e o final com estrela e moedas
//   imagem(svg, l, a)        promessa de uma textura feita de um SVG
//   poe(textura, x, y)       coloca a textura na cena, no tamanho certo
//   escreve, botao, brilha   texto, botão grande e estrelinhas
//   move, espera             animação e tempo de espera
//   arruma(f)                chama f agora e quando a tela muda de tamanho
const Jogos = (() => {
  const ARQUIVO = 'js/phaser-4.3.0.min.js';
  const NITIDEZ = Math.min(window.devicePixelRatio || 1, 2);
  const CALMO = matchMedia('(prefers-reduced-motion:reduce)');
  const texturas = new Map(); // svg e tamanho -> promessa da textura
  let chegando = null, contador = 0;

  // baixa e liga o Phaser; pode ser chamada antes, para o primeiro jogo abrir na hora
  function prepara() {
    return chegando ||= liga().catch(erro => { chegando = null; throw erro; });
  }
  async function liga() {
    if (!window.Phaser) await new Promise((ok, erro) => {
      const s = document.createElement('script');
      s.src = ARQUIVO; s.onload = ok;
      s.onerror = () => { s.remove(); erro(new Error('Phaser não carregou')); };
      document.head.append(s);
    });
    await document.fonts.load('800 22px "Baloo 2"').catch(() => {});
    const game = new Phaser.Game({
      type: Phaser.AUTO, parent: null, width: 300, height: 300, transparent: true, banner: false,
      audio: { noAudio: true }, // os sons são os de som.js e voz.js
      scale: { mode: Phaser.Scale.NONE, zoom: 1 / NITIDEZ },
      input: { keyboard: false, gamepad: false }, autoFocus: false
    });
    if (!game.isRunning) await new Promise(ok => game.events.once('ready', ok));
    return game;
  }

  function imagem(game, svg, l, a = l) {
    const L = Math.ceil(l * NITIDEZ), A = Math.ceil(a * NITIDEZ), k = `${L}x${A} ${svg}`;
    if (!texturas.has(k)) texturas.set(k, (async () => {
      const i = new Image();
      await new Promise((ok, erro) => {
        i.onload = ok; i.onerror = () => erro(new Error('desenho não abriu'));
        i.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace(/<svg [^>]*/, t => `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${A}"${t.slice(4)}${/ fill=/.test(t) ? '' : ' fill="none"'}`));
      });
      const tela = document.createElement('canvas'); tela.width = L; tela.height = A;
      tela.getContext('2d').drawImage(i, 0, 0, L, A);
      const nome = 'd' + ++contador;
      game.textures.addCanvas(nome, tela);
      return nome;
    })());
    return texturas.get(k);
  }
  // guarda só as texturas usadas há pouco: o aparelho mais antigo tem pouca memória
  function limpaTexturas(game) {
    for (const [k, t] of [...texturas].slice(0, -60)) { texturas.delete(k); t.then(n => game.textures.remove(n), () => {}); }
  }

  function pecas(game, cena, ctx, area) {
    const arrumacoes = [];
    const j = {
      cena, passos: ctx.passos, calmo: CALMO.matches, nitidez: NITIDEZ, vivo: true,
      l: area.clientWidth, a: 0,
      fim: () => setTimeout(() => j.vivo && ctx.fim()), // fora do quadro que o Phaser está desenhando
      imagem: (svg, l, a) => imagem(game, svg, l, a),
      poe: (t, x = 0, y = 0) => cena.add.image(x, y, t).setScale(1 / NITIDEZ),
      escreve: (t, x, y, tamanho = 22, cor = TRACO) => cena.add.text(x, y, t, { fontFamily: '"Baloo 2"', fontStyle: '800', fontSize: tamanho + 'px', color: cor, resolution: NITIDEZ, padding: { x: 2, y: 4 } }).setOrigin(.5),
      move: cfg => cena.tweens.add(cfg),
      espera: (ms, f) => cena.time.delayedCall(ms, f),
      arruma(f) { arrumacoes.push(f); f(); },
      async botao(t, aoTocar) {
        const l = 300, a = 58;
        const fundo = await imagem(game, `<svg viewBox="0 0 ${l} ${a}"><rect width="${l}" height="${a}" rx="18" fill="#9c3236"/><path d="M0 18A18 18 0 0 1 18 0H${l - 18}a18 18 0 0 1 18 18v17a18 18 0 0 1-18 18H18A18 18 0 0 1 0 35Z" fill="#c9484c"/></svg>`, l, a);
        const b = cena.add.container(0, 0, [j.poe(fundo), j.escreve(t, 0, -3, 22, '#fff')]).setSize(l, a).setInteractive();
        b.on('pointerup', aoTocar);
        return b;
      },
      // poucas estrelinhas, que saem devagar e somem
      async brilha(x, y, raio = 60, n = 7) {
        if (j.calmo) return;
        const t = await imagem(game, `<svg viewBox="0 0 80 80">${FIGURAS.estrela}</svg>`, 20);
        if (!j.vivo) return;
        const e = cena.add.particles(x, y, t, { speed: raio * 1.4, angle: { start: 0, end: 360, steps: n }, scale: { start: 1 / NITIDEZ, end: .2 }, alpha: { start: 1, end: 0 }, rotate: { start: 0, end: 60 }, lifespan: 900, emitting: false }).setDepth(50);
        e.explode(n);
        j.espera(1200, () => e.destroy());
      },
      mede() {
        j.l = area.clientWidth;
        const s = getComputedStyle(area);
        j.a = area.clientHeight - parseFloat(s.paddingBottom);
        game.scale.resize(Math.round(j.l * NITIDEZ), Math.round(j.a * NITIDEZ));
        cena.cameras.main.setOrigin(0, 0).setZoom(NITIDEZ);
        for (const f of arrumacoes) f();
      }
    };
    return j;
  }

  // abre um jogo no palco e devolve a função que o fecha
  function abre(monta, ctx) {
    const { area } = ctx, nome = 'cena' + ++contador;
    let j = null, fechado = false, game = null, olho = null;
    area.innerHTML = '<p class="esperaJogo">Abrindo...</p>';
    async function comeca() {
      try {
        game = await prepara();
        if (fechado) return;
        limpaTexturas(game);
        area.innerHTML = '';
        area.append(game.canvas);
        game.canvas.setAttribute('role', 'img');
        game.canvas.setAttribute('aria-label', 'Jogo');
        game.loop.wake();
        const cena = await new Promise(ok => game.scene.add(nome, { create() { ok(this); } }, true));
        if (fechado) return;
        j = pecas(game, cena, ctx, area);
        j.mede();
        await monta(j);
        if (fechado) return;
        olho = new ResizeObserver(() => { if (area.clientWidth !== j.l || Math.abs(area.clientHeight - parseFloat(getComputedStyle(area).paddingBottom) - j.a) > 1) j.mede(); else game.scale.refresh(); });
        olho.observe(area);
      } catch (erro) {
        if (fechado) return;
        console.error(erro);
        area.innerHTML = '<div class="esperaJogo"><p>O jogo não abriu.</p><button type="button" class="botao">Tentar de novo</button></div>';
        area.querySelector('button').onclick = () => { SOM.toca(); encerra(); fechado = false; area.innerHTML = '<p class="esperaJogo">Abrindo...</p>'; comeca(); };
      }
    }
    function encerra() {
      fechado = true;
      if (j) j.vivo = false;
      if (olho) olho.disconnect();
      if (!game) return;
      game.scene.remove(nome);
      game.canvas.remove();
      game.loop.sleep();
    }
    comeca();
    return encerra;
  }
  return { prepara, abre };
})();
