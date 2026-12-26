// Pintar: escolher a cor e tocar na parte do desenho. O que foi pintado fica guardado.
const TINTAS = [['vermelho', '#e94b4b'], ['laranja', '#ff9a3d'], ['amarelo', '#ffd34d'], ['verde', '#58b880'], ['azul', '#3f8fe0'], ['roxo', '#8d78dd'], ['rosa', '#f27db4'], ['marrom', '#9a6238']];
// cada pedaço é [nome, forma]; `traço` vai por cima e não se pinta. Quando fica pronto, o desenho ganha vida:
// `mexe` são os pedaços que se movem (sem ele, todos menos o fundo) e `jeito` é um dos JEITOS_PINTAR
const DESENHOS = {
  peixe: { nome: 'Peixe', jeito: 'nada', mexe: [1, 2, 3, 4], partes: [
    ['água', '<rect x="4" y="4" width="292" height="292" rx="28"/>'],
    ['rabo', '<path d="M206 150 272 92q-16 58 0 116Z"/>'],
    ['barbatana', '<path d="M104 96q36-54 82-34l-14 46Z"/>'],
    ['corpo', '<path d="M32 152q44-72 112-72 60 0 84 72-24 72-84 72-68 0-112-72Z"/>'],
    ['listra', '<path d="M122 82q34 70 0 140l36 1q34-71 0-142Z"/>'],
    ['planta', '<path d="M236 292q-26-30-4-58 16 22 14 58Zm20 0q-6-40 24-58 4 34-8 58Z"/>'],
    ['pedra', '<path d="M24 292q4-40 46-40t50 40Z"/>']],
    traço: '<circle cx="78" cy="138" r="9" fill="#33251f" stroke="none"/><path d="M50 172q14 12 28 4"/>' },
  casa: { nome: 'Casa', jeito: 'gira', mexe: [1], centro: [242, 60], partes: [
    ['céu', '<rect x="4" y="4" width="292" height="292" rx="28"/>'],
    ['sol', '<circle cx="242" cy="60" r="32"/>'],
    ['grama', '<path d="M4 232q146-30 292 0v36a28 28 0 0 1-28 28H32a28 28 0 0 1-28-28Z"/>'],
    ['chaminé', '<path d="M86 58h28v60H86Z"/>'],
    ['parede', '<path d="M66 138h152v114H66Z"/>'],
    ['telhado', '<path d="M42 142 142 62l100 80Z"/>'],
    ['porta', '<path d="M86 252v-62a21 21 0 0 1 42 0v62Z"/>'],
    ['janela', '<rect x="150" y="168" width="48" height="44" rx="6"/>']],
    traço: '<path d="M174 168v44m-24-22h48"/><circle cx="118" cy="214" r="3" fill="#33251f"/>' },
  borboleta: { nome: 'Borboleta', jeito: 'voa', partes: [
    ['céu', '<rect x="4" y="4" width="292" height="292" rx="28"/>'],
    ['asa de cima, à esquerda', '<path d="M142 142C120 60 40 36 32 84s40 76 110 58Z"/>'],
    ['asa de cima, à direita', '<path d="M158 142c22-82 102-106 110-58s-40 76-110 58Z"/>'],
    ['asa de baixo, à esquerda', '<path d="M142 150c-66-10-94 34-76 70s70 14 76-70Z"/>'],
    ['asa de baixo, à direita', '<path d="M158 150c66-10 94 34 76 70s-70 14-76-70Z"/>'],
    ['bolinha esquerda', '<circle cx="76" cy="94" r="18"/>'],
    ['bolinha direita', '<circle cx="224" cy="94" r="18"/>'],
    ['corpo', '<rect x="138" y="96" width="24" height="126" rx="12"/>']],
    traço: '<path d="M144 98q-6-34-28-42m40 42q6-34 28-42"/>' },
  sorvete: { nome: 'Sorvete', jeito: 'balanca', centro: [150, 280], partes: [
    ['fundo', '<rect x="4" y="4" width="292" height="292" rx="28"/>'],
    ['casquinha', '<path d="m92 164 58 116 58-116Z"/>'],
    ['bola da esquerda', '<circle cx="112" cy="136" r="44"/>'],
    ['bola da direita', '<circle cx="188" cy="136" r="44"/>'],
    ['bola de cima', '<circle cx="150" cy="86" r="44"/>'],
    ['cereja', '<circle cx="150" cy="36" r="16"/>']],
    traço: '<path d="M150 22q4-10 16-12M116 212l54-40m-34 80 56-54M130 172l50 48"/>' }
};
const desenho = (id, vivo) => {
  const d = DESENHOS[id], p = Vila.e.pintura[id] || {};
  return `<svg viewBox="0 0 300 300" fill="none" stroke="${TRACO}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"${vivo ? '' : ' aria-hidden="true"'}>${d.partes.map(([nome, forma], i) =>
    `<g class="parte" fill="${TINTAS[p[i]]?.[1] || '#fff'}"${vivo ? ` data-p="${i}" role="button" tabindex="0" aria-label="${nome}"` : ''}>${forma}</g>`).join('')}<g pointer-events="none">${d.traço}</g></svg>`;
};

// como o desenho pronto se mexe, em unidades do desenho de 300 x 300; tudo devagar
const JEITOS_PINTAR = {
  nada: { x: { de: -9, ate: 9 }, y: { de: 3, ate: -3 }, duration: 1500 },
  voa: { scaleX: { de: 1, ate: .72 }, y: { de: 4, ate: -6 }, duration: 520 },
  gira: { scale: { de: 1, ate: 1.18 }, duration: 1100 },
  balanca: { angle: { de: -5, ate: 5 }, duration: 1100 },
  pula: { y: { de: 0, ate: -9 }, duration: 620 }
};

// os dois últimos desenhos prontos ficam na parede do quarto, na casa
const guardaNoQuarto = id => { const c = Vila.e.casa; c.quadros = [id, ...(c.quadros || []).filter(q => q !== id)].slice(0, 2); Vila.salva(); };

// `direto` abre um desenho sem passar pela escolha
function abrePintar(ctx, direto) {
  return Jogos.abre(async j => {
    let cor = 0, tela = null, sorteio = 0; // tela: o que está na cena agora, para apagar ao trocar
    const troca = () => { const c = j.cena.add.container(); if (tela) tela.destroy(); return tela = c; };

    async function escolher() {
      const meu = ++sorteio;
      j.passos(0, 0);
      const ids = desenhosParaPintar(), L = 160, A = 192;
      const fundo = await j.imagem(`<svg viewBox="0 0 ${L} ${A}"><rect width="${L}" height="${A}" rx="22" fill="#fff"/></svg>`, L, A);
      const quadros = await Promise.all(ids.map(id => j.imagem(desenho(id), 140)));
      if (!j.vivo || meu !== sorteio) return;
      const c = troca();
      const cartoes = ids.map((id, i) => {
        const q = j.cena.add.container(0, 0, [j.poe(fundo), j.poe(quadros[i], 0, -16), j.escreve(DESENHOS[id].nome, 0, 74, 21)]).setSize(L, A).setInteractive();
        q.on('pointerup', () => { SOM.toca(); pinta(id); });
        c.add(q);
        return q;
      });
      j.arruma(() => {
        if (tela !== c) return;
        const col = j.a >= j.l ? 2 : Math.min(4, ids.length), lin = Math.ceil(ids.length / col), vao = 14;
        const tam = Math.min(1.5, (j.l - vao * (col - 1)) / col / L, (j.a - vao * (lin - 1)) / lin / A);
        cartoes.forEach((q, i) => q.setScale(tam).setPosition(j.l / 2 + (i % col - (col - 1) / 2) * (L * tam + vao), j.a / 2 + ((i / col | 0) - (lin - 1) / 2) * (A * tam + vao)));
      });
    }

    async function pinta(id) {
      const meu = ++sorteio, d = DESENHOS[id], total = d.partes.length, LADO = 300;
      if (!direto) fala('cores');
      // desenho terminado recomeça em branco
      if (Object.keys(Vila.e.pintura[id] || {}).length === total) Vila.e.pintura[id] = {};
      const p = Vila.e.pintura[id] ||= {};
      const quantas = () => Object.keys(p).length;
      j.passos(quantas(), total);

      // cada pedaço são duas imagens: a forma branca, que recebe a cor, e o contorno
      const svg = (dentro, traco) => `<svg viewBox="0 0 300 300"><g stroke="${traco}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="#fff">${dentro}</g></svg>`;
      const contorno = f => svg(f, TRACO).replace('fill="#fff"', 'fill="none"');
      const [folha, pote, anel, gota, traco, botao, ...formas] = await Promise.all([
        j.imagem('<svg viewBox="0 0 316 316"><rect width="316" height="316" rx="32" fill="#fff"/></svg>', 316),
        j.imagem('<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="#fff"/></svg>', 64),
        j.imagem(`<svg viewBox="0 0 76 76"><circle cx="38" cy="38" r="34" fill="#fff" stroke="${TRACO}" stroke-width="5"/></svg>`, 76),
        j.imagem('<svg viewBox="0 0 24 32"><path d="M12 1C17 10 23 15 23 21a11 10 0 0 1-22 0C1 15 7 10 12 1Z" fill="#fff"/></svg>', 24, 32),
        j.imagem(contorno(d.traço), LADO), j.botao('Pronto!', () => { if (acabou) { guardaNoQuarto(id); j.fim(); } }),
        ...d.partes.flatMap(([, f]) => [j.imagem(svg(f, 'none'), LADO), j.imagem(contorno(f), LADO)])
      ]);
      if (!j.vivo || meu !== sorteio) return;
      let acabou = false, espalha = null;
      const c = troca(), hex = i => Phaser.Display.Color.HexStringToColor(TINTAS[i]?.[1] || '#ffffff').color;

      const mexe = d.mexe || d.partes.map((_, i) => i).slice(1), [cx, cy] = d.centro || [150, 150];
      const parado = j.cena.add.container(), vivo = j.cena.add.container(cx - 150, cy - 150);
      const partes = d.partes.map((_, i) => {
        const grupo = mexe.includes(i) ? vivo : parado, x = grupo === vivo ? 150 - cx : 0, y = grupo === vivo ? 150 - cy : 0;
        const forma = j.poe(formas[i * 2], x, y).setTint(hex(p[i]));
        grupo.add([forma, j.poe(formas[i * 2 + 1], x, y)]);
        return { grupo, forma, x, y };
      });
      const ultimo = d.jeito === 'gira' ? parado : vivo;
      ultimo.add(j.poe(traco, ultimo === vivo ? 150 - cx : 0, ultimo === vivo ? 150 - cy : 0));
      const quadro = j.cena.add.container(0, 0, [j.poe(folha), parado, vivo]).setSize(LADO, LADO).setInteractive();

      const selo = j.poe(anel), potes = TINTAS.map((_, i) => {
        const b = j.poe(pote).setTint(hex(i)).setInteractive();
        b.on('pointerdown', () => { if (acabou) return; SOM.toca(); cor = i; marca(); j.move({ targets: b, scale: { from: b.tam * .85, to: b.tam }, duration: 220, ease: 'Back.easeOut' }); });
        return b;
      });
      const marca = () => selo.setPosition(potes[cor].x, potes[cor].y);
      botao.setVisible(false);
      c.add([quadro, selo, ...potes, botao]);
      j.arruma(() => {
        if (tela !== c) return;
        const emPe = j.a >= j.l;
        const lado = emPe ? Math.min(j.l, j.a - 244) : Math.min(j.a, j.l * .46), tam = lado / 316;
        const cor4 = Math.min(1, (emPe ? j.l : j.l - lado - 24) / 316);
        const alto = emPe ? Math.max(0, (j.a - lado - 232) / 2) : (j.a - lado) / 2;
        quadro.setScale(tam).setPosition(emPe ? j.l / 2 : lado / 2, alto + lado / 2);
        const x0 = emPe ? j.l / 2 : (j.l + lado + 24) / 2, y0 = emPe ? alto + lado + 48 : j.a / 2 - 80;
        potes.forEach((b, i) => { b.tam = cor4 / j.nitidez; b.setScale(b.tam).setPosition(x0 + (i % 4 - 1.5) * 80 * cor4, y0 + (i / 4 | 0) * 78 * cor4); });
        selo.setScale(cor4 / j.nitidez); marca();
        botao.setPosition(x0, y0 + 78 * cor4 + 74);
        botao.setScale(cor4);
      });

      // a tinta se espalha a partir do dedo: um círculo que cresce, recortado pela forma
      const meia = 300, molde = document.createElement('canvas'); molde.width = molde.height = meia;
      const nomeMolde = 'tinta' + meu, tex = j.cena.textures.addCanvas(nomeMolde, molde), lapis = molde.getContext('2d');
      const imagemDe = i => j.cena.textures.get(formas[i * 2]).getSourceImage();
      c.once('destroy', () => j.cena.textures.remove(nomeMolde));
      const terminaTinta = () => { if (espalha) { const e = espalha; espalha = null; e.anima.remove(); e.img.destroy(); partes[e.i].forma.setTint(hex(p[e.i])); } };
      function derrama(i, x, y) {
        terminaTinta();
        const parte = partes[i], img = j.cena.add.image(parte.x, parte.y, nomeMolde).setTint(hex(cor));
        img.setDisplaySize(LADO, LADO);
        parte.grupo.addAt(img, parte.grupo.getIndex(parte.forma) + 1);
        const pintaAte = r => {
          lapis.globalCompositeOperation = 'source-over'; lapis.clearRect(0, 0, meia, meia); lapis.fillStyle = '#fff';
          lapis.beginPath(); lapis.arc(x, y, r, 0, 7); lapis.fill();
          lapis.globalCompositeOperation = 'destination-in'; lapis.drawImage(imagemDe(i), 0, 0, meia, meia);
          tex.refresh();
        };
        pintaAte(1);
        espalha = { i, img };
        espalha.anima = j.cena.tweens.addCounter({ from: 4, to: 430, duration: 620, ease: 'Sine.easeIn', onUpdate: t => pintaAte(t.getValue()), onComplete: terminaTinta });
      }
      const toque = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      toque.canvas.width = toque.canvas.height = 1;
      const onde = (x, y) => { // o pedaço mais à frente debaixo do dedo
        for (let i = total - 1; i >= 0; i--) {
          const o = imagemDe(i), k = o.width / 300;
          toque.clearRect(0, 0, 1, 1); toque.drawImage(o, x * k, y * k, 1, 1, 0, 0, 1, 1);
          if (toque.getImageData(0, 0, 1, 1).data[3] > 60) return i;
        }
        return -1;
      };
      quadro.on('pointerdown', dedo => {
        if (acabou) return;
        const tam = quadro.scale, x = (dedo.worldX - quadro.x) / tam + 150, y = (dedo.worldY - quadro.y) / tam + 150, i = onde(x, y);
        if (i < 0) return;
        p[i] = cor; SOM.toca(); Vila.salva(); j.passos(quantas(), total);
        const g = j.poe(gota, potes[cor].x, potes[cor].y).setTint(hex(cor)).setDepth(20);
        j.move({ targets: g, x: dedo.worldX, y: dedo.worldY, duration: j.calmo ? 1 : 190, ease: 'Sine.easeIn', onComplete: () => g.destroy() });
        derrama(i, x, y);
        if (quantas() === total) termina();
      });
      function termina() {
        acabou = true; viraAdesivo(id);
        j.espera(750, () => {
          SOM.pronto(); fala('lindo');
          botao.setVisible(true); const tam = botao.scale;
          j.move({ targets: botao, scale: { from: tam * .6, to: tam }, duration: 350, ease: 'Back.easeOut' });
          j.brilha(quadro.x, quadro.y, 150 * quadro.scale, 10);
          if (j.calmo) return;
          const { duration, ...jeito } = JEITOS_PINTAR[d.jeito] || JEITOS_PINTAR.pula, base = { x: vivo.x, y: vivo.y };
          const cfg = { targets: vivo, duration, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' };
          for (const [k, v] of Object.entries(jeito)) cfg[k] = { from: (base[k] || 0) + v.de, to: (base[k] || 0) + v.ate };
          j.move(cfg);
        });
      }
    }
    await (direto ? pinta(direto) : escolher());
  }, ctx);
}
