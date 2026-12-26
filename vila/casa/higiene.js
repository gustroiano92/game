// Ir ao banheiro, em passos: bater, fechar a porta, usar o vaso, usar o papel, dar descarga e, sempre em seguida, lavar as mãos.
// Sempre com privacidade: enquanto a porta está fechada, a tela fica do lado de fora; depois só aparecem os objetos.
const PORTA = '<rect width="190" height="340" rx="6" fill="#c98d59"/><g fill="#d9a06c" stroke="#a96f3f" stroke-width="3"><rect x="22" y="24" width="146" height="124" rx="8"/><rect x="22" y="178" width="146" height="136" rx="8"/></g><circle cx="168" cy="166" r="10" fill="#ffd34d" stroke="#d99b1c" stroke-width="3"/>';
const TOALHA = '<svg viewBox="0 0 100 110"><path d="M8 6h84v92H8Z" fill="#ffd9e4"/><path d="M8 72h84v12H8Z" fill="#ef5da0"/><path d="M12 98v9m10-9v9m10-9v9m10-9v9m10-9v9m10-9v9m10-9v9m10-9v9M88 98v9" stroke="#ef9cc2" stroke-width="4"/><path d="M8 6h84v10H8Z" fill="#fff" opacity=".5"/></svg>';
async function fazBanheiro(j) {
  const { cena } = j, k = kit(j, 9), eu = euDaCasa(), dorme = ms => new Promise(ok => j.espera(ms, ok));
  await carregaMoveis(j); if (!j.vivo) return;
  // ---------- a porta ----------
  const batente = async () => j.poe(await j.imagem(`<svg viewBox="0 0 214 352"><rect width="214" height="352" rx="10" fill="#fff"/><rect x="12" y="12" width="190" height="340" fill="#cdeef2"/><path d="M12 252h190v100H12Z" fill="#d5e6ee"/><g stroke="#fff" stroke-width="3" opacity=".8"><path d="M12 72h190M12 132h190M12 192h190M59 12v240M107 12v240M155 12v240"/></g></svg>`, 214, 352)), dentro = k.lugar(await batente(), .5, .49); if (!j.vivo) return;
  const g = await poePessoa(j, eu, 1.550); if (!j.vivo) return; k.lugar(g.c, .17, .86, 1, 1); g.c.setDepth(8);
  cena.events.on('update', t => g.c.active && mexePessoa(g, t / 1000, j.calmo));
  // a porta gira pelo lado esquerdo
  const folha = async () => k.lugar(j.poe(await j.imagem(`<svg viewBox="0 0 190 340">${PORTA}</svg>`, 190, 340)).setOrigin(0, .5), [.5, -95], .502).setDepth(5), porta = await folha(); if (!j.vivo) return;
  const placa = await k.peca(`<svg viewBox="0 0 90 56"><rect width="90" height="56" rx="12" fill="#d2595c"/><svg x="25" y="8" width="40" height="40" viewBox="0 0 32 32">${FIG_CASA.privada}</svg></svg>`, 90, 56, .5, .36); if (!j.vivo) return; placa.setDepth(6).setVisible(false);
  const mao = await k.peca(figCasa('punho'), 70, 70, .5, .47); if (!j.vivo) return; mao.setDepth(7).setAlpha(.9);
  const gira = (abre, p = porta) => new Promise(ok => { const s = k.u / j.nitidez; nota(abre ? 220 : 300, 0, .12, 'triangle', .08); nota(abre ? 300 : 200, .12, .12, 'triangle', .08); j.move({ targets: p, scaleX: abre ? s * .14 : s, duration: 520, ease: 'Sine.easeInOut', onComplete: ok }); });
  // espera o toque; a dica só vem se ela ficar parada
  const toque = (o, onde) => new Promise(ok => { o.setInteractive(); o.once('pointerup', () => { acordaSom(); o.disableInteractive(); k.semDica(); k.aprendeu(); ok(); }); if (onde) k.dica(o, { ...onde, toca: true }); });
  k.diz('Primeiro, bata na porta', 'bata'); await toque(porta, { x: .5, y: .5 }); mao.setAlpha(1);
  for (let i = 0; i < 3; i++) j.espera(i * 230, () => { nota(150, 0, .06, 'square', .09); j.move({ targets: mao, scale: mao.scale * .85, duration: 80, yoyo: true }); });
  k.passo(1); await dorme(1100); if (!j.vivo) return;
  k.tira(mao); await gira(true); if (!j.vivo) return;
  const p = k.posto(g.c); g.anda = true; g.vira = 1; Object.assign(p, { x: .5, y: .78, e: .86 });
  await new Promise(ok => j.move({ targets: g.c, x: j.l * .5, y: j.a * .78, scale: .86 * k.u, duration: 1100, onComplete: ok })); if (!j.vivo) return; g.anda = false; g.c.setDepth(3);
  k.diz('Agora, feche a porta', 'porta');
  const zona = cena.add.zone(0, 0, 214, 352).setDepth(9); k.lugar(zona, .5, .49, 1, 1);
  await toque(zona, { x: [.5, -84], y: .55 }); k.tira(zona); await gira(false); if (!j.vivo) return;
  k.tira(g.c); placa.setVisible(true); SOM.toca(); k.passo(2);
  // ---------- lá dentro, sozinha e com calma ----------
  k.diz('Use o vaso, com calma', 'calma');
  const base = await cartao(j, 138, 104), cartas = []; let escolheu = false; if (!j.vivo) return;
  for (const [n, f] of ['gota', 'coco'].entries()) {
    const c = cena.add.container(0, 0, [j.poe(base), j.poe(await j.imagem(figCasa(f), 58), -28, -3), j.escreve(String(n + 1), 36, -3, 50)]).setSize(138, 104).setInteractive(); if (!j.vivo) return;
    k.lugar(c, .28 + n * .44, .89, 1, 1).setDepth(20); cartas.push(c);
    c.on('pointerup', () => { if (escolheu) return; escolheu = true; acordaSom(); SOM.toca(); (n ? variosPapeis : papel)(); });
  }
  j.espera(3200, () => { if (!escolheu) k.diz('Número 1 ou número 2?', 'qualnumero'); });

  // ---------- papel, só com os objetos ----------
  const naLixeira = { x: .74, y: .74, e: .4 };
  async function poeRolo() {
    [dentro, porta, placa, ...cartas].forEach(o => k.tira(o)); k.passo(3);
    const cesto = k.movel('lixeira', .74, .86, 2.300).setDepth(2), rolo = (await k.peca(figCasa('rolo'), 190, 190, .4, .36)).setDepth(3); return [cesto, rolo];
  }
  // uma folha; `marca` vai de 0 (limpa) a 1
  const poeFolha = async (marca, y = .62) => (await k.peca(`<svg viewBox="0 0 80 90"><path d="M6 4q34 8 68 0v78q-34 8-68 0Z" fill="#fff" stroke="#c9d3e4" stroke-width="3"/><path d="M8 44q32 7 64 0" stroke="#c9d3e4" stroke-width="3" stroke-dasharray="6 5"/>${marca ? `<ellipse cx="40" cy="50" rx="${22 * marca}" ry="${15 * marca}" fill="#b98a5e" opacity=".75"/>` : ''}</svg>`, 88, 99, .3, y)).setDepth(20);
  const joga = folha => new Promise(ok => { k.solta(folha, naLixeira, async () => { j.move({ targets: folha, alpha: 0, duration: 250 }); await dorme(600); if (!j.vivo) return; k.tira(folha); ok(); }, 120); k.dica(folha, naLixeira); });
  async function papel() {
    const cena1 = await poeRolo(); if (!j.vivo) return; k.diz('Limpe bem. Depois, papel no lixo', 'papel');
    const f = await poeFolha(0); if (!j.vivo) return; j.move({ targets: f, alpha: { from: 0, to: 1 }, duration: 400 });
    await joga(f); cena1.forEach(o => k.tira(o)); descarga();
  }
  // um papel de cada vez, até sair limpo. A quantidade muda, para ela olhar o papel e não contar
  async function variosPapeis() {
    const cena2 = await poeRolo(); if (!j.vivo) return; const [, rolo] = cena2, marcas = Math.random() < .5 ? [1, .5, 0] : [1, .7, .35, 0];
    let ordem = null, pediu = false;
    const manda = (t, id) => { ordem = [t, id]; pediu = false; k.diz(t, id); };
    const ajuda = await j.botao('Chamar um adulto', () => { if (pediu) return; pediu = true; SOM.toca(); const era = ordem; k.diz('Se precisar, chame um adulto de confiança', 'ajuda', true); j.espera(5000, () => { if (ajuda.active && ordem === era) { pediu = false; k.diz(...era); } }); }); if (!j.vivo) return;
    k.lugar(ajuda, .31, .94, .7, 1).setDepth(19);
    for (const [i, m] of marcas.entries()) {
      manda(...(i ? ['Pegue mais papel', 'maispapel'] : ['Limpe bem. Depois, papel no lixo', 'papel'])); await toque(rolo, { x: .32, y: .4 }); if (!j.vivo) return;
      // a folha limpa sai do rolo, some embaixo da tela e volta para ela olhar
      const nova = await poeFolha(0, .45); if (!j.vivo) return; SOM.toca(); await k.leva(nova, .3, 1.200, 1, 700); if (!j.vivo) return; k.tira(nova); await dorme(700);
      const f = await poeFolha(m, 1.200); if (!j.vivo) return; await k.leva(f, .3, .62, 1.150, 600); if (!j.vivo) return;
      if (!m) { manda('O papel saiu limpo!', 'papellimpo'); SOM.pronto(); j.brilha(j.l * .3, j.a * .6, 70, 7); }
      await joga(f); if (!j.vivo) return;
    }
    ordem = null; [...cena2, ajuda].forEach(o => k.tira(o)); descarga();
  }
  // ---------- descarga e mãos, sempre juntas: a pia já está na cena e chama logo depois da água ----------
  async function descarga() {
    k.passo(4); const vaso = k.movel('vaso', .27, .82, 2).setDepth(2), pia = k.movel('pia', .7, .84, 1.350).setDepth(2);
    k.diz('Agora, dê a descarga', 'descarga'); await toque(vaso, { x: [.27, -66], y: .5 }); if (!j.vivo) return; k.passo(5); [520, 430, 350, 280, 230, 200].forEach((f, i) => nota(f, i * .16, .3, 'sine', .07)); som.agua(); k.bolhas(j.l * .27, j.a * .62, 8);
    await dorme(1500); if (!j.vivo) return;
    k.diz('Lave as mãos', 'maos'); const sabao = (await k.peca(figCasa('sabonete'), 74, 74, .7, .46)).setDepth(9); if (!j.vivo) return;
    const s = pia.scale, b = j.move({ targets: pia, scale: s * 1.050, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }), b2 = j.move({ targets: sabao, angle: { from: -12, to: 12 }, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    await Promise.race([toque(pia), toque(sabao)]); b.stop(); b2.stop(); SOM.toca(); [vaso, pia, sabao].forEach(o => k.tira(o)); lava();
  }
  async function lava() {
    const cor = eu.pele, maos = (await k.peca(`<svg viewBox="0 0 32 32">${FIG_CASA.maos.replaceAll('#FFC83D', cor).replaceAll('#ffc83d', cor)}</svg>`, 230, 230, .5, .42)).setDepth(5); if (!j.vivo) return;
    const sabao = (await k.peca(figCasa('sabonete'), 96, 96, .5, .84)).setDepth(20), tEspuma = await j.imagem('<svg viewBox="0 0 60 46"><g fill="#fff"><circle cx="17" cy="27" r="15"/><circle cx="36" cy="19" r="17"/><circle cx="47" cy="30" r="12"/><circle cx="29" cy="33" r="12"/></g><g fill="#cfeefa"><circle cx="22" cy="22" r="4"/><circle cx="40" cy="28" r="5"/><circle cx="37" cy="12" r="3"/></g></svg>', 66, 51); if (!j.vivo) return;
    const nelas = { x: .5, y: .44 }, espumas = []; k.diz('Lave as mãos', 'maos');
    k.solta(sabao, nelas, async () => { som.agua(); k.bolhas(j.l / 2, j.a * .42, 8); j.move({ targets: sabao, alpha: 0, duration: 300 }); await dorme(500); if (j.vivo) esfrega(); }); k.dica(sabao, nelas);
    // esfregar com o dedo faz a espuma crescer; tocar também vale
    function esfrega() {
      const ONDE = [[-74, -14], [-46, 22], [-20, -30], [4, 12], [30, -22], [54, 20], [78, -10], [-60, 48], [-4, 44], [50, 46], [-34, -4], [22, 32]]; let foi = 0, antes = null, acabou = false;
      k.passo(6); k.diz('Esfregue bem as mãos', 'esfregue'); maos.setInteractive(); const guia = cena.add.container(0, 0); k.lugar(guia, .62, .46, 1, 1); k.dica(guia, { x: .38, y: .42 });
      const mais = () => {
        if (acabou) return; const [x, y] = ONDE[espumas.length], e = k.lugar(j.poe(tEspuma), [.5, x], .42 + y / 560).setDepth(10), t = e.scale; espumas.push(e); k.semDica();
        j.move({ targets: e, scale: { from: t * .3, to: t }, duration: 240, ease: 'Back.easeOut' }); nota(420 + espumas.length * 35, 0, .09, 'sine', .07); if (espumas.length % 3 === 0) k.bolhas(j.l / 2, j.a * .36, 4);
        if (espumas.length === ONDE.length) { acabou = true; k.aprendeu(); maos.disableInteractive(); k.tira(guia); k.passo(7); j.espera(700, enxagua); }
      };
      maos.on('pointerdown', () => { acordaSom(); mais(); });
      maos.on('pointermove', p => { if (!p.isDown) { antes = null; return; } if (antes) foi += Math.hypot(p.x - antes.x, p.y - antes.y) / j.nitidez; antes = { x: p.x, y: p.y }; maos.setAngle(Math.sin(foi / 14) * 4); if (foi > 46 * k.u) { foi = 0; mais(); } });
    }
    async function enxagua() {
      maos.setAngle(0); const pia = k.movel('pia', .5, .99, 1.500).setDepth(12);
      k.diz('Agora, passe água', 'aguanasmaos'); await toque(pia, { x: [.5, 34], y: .76 }); if (!j.vivo) return; som.agua(); j.espera(500, som.agua);
      const gotas = await j.imagem(figCasa('gota'), 24); if (!j.vivo) return;
      for (let i = 0; i < 16; i++) { const g = j.poe(gotas, j.l / 2 + (Math.random() - .5) * 170 * k.u, j.a * .24).setDepth(11).setAlpha(0); j.move({ targets: g, y: j.a * .6, alpha: { from: 1, to: 0 }, delay: i * 80, duration: 700, onComplete: () => g.destroy() }); }
      espumas.forEach((e, i) => j.move({ targets: e, alpha: 0, y: e.y + 60, delay: 200 + i * 70, duration: 600 })); await dorme(1800); if (!j.vivo) return; espumas.forEach(e => k.tira(e)); k.tira(pia); seca();
    }
    async function seca() {
      k.passo(8); const pano = (await k.peca(TOALHA, 110, 121, .5, .84)).setDepth(20); if (!j.vivo) return;
      k.diz('Seque bem as mãos', 'seque'); k.solta(pano, nelas, async () => {
        j.move({ targets: pano, x: { from: pano.x - 14, to: pano.x + 14 }, duration: 180, yoyo: true, repeat: 3 }); await dorme(1300); if (!j.vivo) return; k.tira(pano);
        k.diz('Mãos limpinhas!', 'limpinhas'); SOM.pronto(); const s = maos.scale; j.move({ targets: maos, scale: s * 1.150, duration: 260, yoyo: true, repeat: 2, ease: 'Sine.easeInOut' }); j.brilha(j.l / 2, j.a * .4, 110, 10); await dorme(1700); if (!j.vivo) return; k.tira(maos); sai();
      }); k.dica(pano, nelas);
    }
  }
  // de mãos limpas, a porta abre e ela sai contente
  async function sai() {
    k.lugar(await batente(), .5, .49); const p = await folha(); if (!j.vivo) return; const eu2 = await poePessoa(j, eu, 1.550); if (!j.vivo) return; k.lugar(eu2.c, .5, .78, .86, 1); eu2.c.setDepth(3); cena.events.on('update', t => eu2.c.active && mexePessoa(eu2, t / 1000, j.calmo));
    k.diz(''); await dorme(300); await gira(true, p); if (!j.vivo) return; eu2.c.setDepth(8); eu2.anda = true; await k.leva(eu2.c, .5, .88, 1, 900); eu2.anda = false; eu2.alegre = 1e9; k.termina(.5, .5);
  }
}
