// Ir ao banheiro, em passos: bater, fechar a porta, usar o vaso, se limpar, dar descarga, lavar e secar as mãos.
// Sempre com privacidade: enquanto a porta está fechada, a tela fica do lado de fora; depois só aparecem os objetos.
const PORTA = '<rect width="190" height="340" rx="6" fill="#c98d59"/><g fill="#d9a06c" stroke="#a96f3f" stroke-width="3"><rect x="22" y="24" width="146" height="124" rx="8"/><rect x="22" y="178" width="146" height="136" rx="8"/></g><circle cx="168" cy="166" r="10" fill="#ffd34d" stroke="#d99b1c" stroke-width="3"/>';
const TOALHA = '<svg viewBox="0 0 100 110"><path d="M8 6h84v92H8Z" fill="#ffd9e4"/><path d="M8 72h84v12H8Z" fill="#ef5da0"/><path d="M12 98v9m10-9v9m10-9v9m10-9v9m10-9v9m10-9v9m10-9v9m10-9v9M88 98v9" stroke="#ef9cc2" stroke-width="4"/><path d="M8 6h84v10H8Z" fill="#fff" opacity=".5"/></svg>';
async function fazBanheiro(j) {
  const { cena } = j, k = kit(j, 7), eu = euDaCasa(), dorme = ms => new Promise(ok => j.espera(ms, ok));
  await carregaMoveis(j); if (!j.vivo) return;
  // ---------- a porta ----------
  const dentro = await k.peca(`<svg viewBox="0 0 214 352"><rect width="214" height="352" rx="10" fill="#fff"/><rect x="12" y="12" width="190" height="340" fill="#cdeef2"/><path d="M12 252h190v100H12Z" fill="#d5e6ee"/><g stroke="#fff" stroke-width="3" opacity=".8"><path d="M12 72h190M12 132h190M12 192h190M59 12v240M107 12v240M155 12v240"/></g></svg>`, 214, 352, .5, .49); if (!j.vivo) return;
  const g = await poePessoa(j, eu, 1.550); if (!j.vivo) return; k.lugar(g.c, .17, .86, 1, 1); g.c.setDepth(8);
  cena.events.on('update', t => g.c.active && mexePessoa(g, t / 1000, j.calmo));
  // a porta gira pelo lado esquerdo
  const porta = j.poe(await j.imagem(`<svg viewBox="0 0 190 340">${PORTA}</svg>`, 190, 340)).setOrigin(0, .5); if (!j.vivo) return;
  k.lugar(porta, [.5, -95], .502).setDepth(5);
  const placa = await k.peca(`<svg viewBox="0 0 90 56"><rect width="90" height="56" rx="12" fill="#d2595c"/><svg x="25" y="8" width="40" height="40" viewBox="0 0 32 32">${FIG_CASA.privada}</svg></svg>`, 90, 56, .5, .36); if (!j.vivo) return; placa.setDepth(6).setVisible(false);
  const mao = await k.peca(figCasa('punho'), 70, 70, .5, .47); if (!j.vivo) return; mao.setDepth(7).setAlpha(.9);
  const pulsa = o => j.move({ targets: o, alpha: { from: 1, to: .45 }, duration: 750, yoyo: true, repeat: -1 });
  const gira = abre => new Promise(ok => { const s = k.u / j.nitidez; nota(abre ? 220 : 300, 0, .12, 'triangle', .08); nota(abre ? 300 : 200, .12, .12, 'triangle', .08); j.move({ targets: porta, scaleX: abre ? s * .14 : s, duration: 520, ease: 'Sine.easeInOut', onComplete: ok }); });
  const toque = o => new Promise(ok => { o.setInteractive(); o.once('pointerup', () => { acordaSom(); o.disableInteractive(); ok(); }); });
  let brilho = pulsa(mao); k.diz('Primeiro, bata na porta', 'bata');
  await toque(porta); brilho.stop(); mao.setAlpha(1);
  for (let i = 0; i < 3; i++) j.espera(i * 230, () => { nota(150, 0, .06, 'square', .09); j.move({ targets: mao, scale: mao.scale * .85, duration: 80, yoyo: true }); });
  k.passo(1); await dorme(1100); if (!j.vivo) return;
  k.tira(mao); await gira(true); if (!j.vivo) return;
  const p = k.posto(g.c); g.anda = true; g.vira = 1; Object.assign(p, { x: .5, y: .78, e: .86 });
  await new Promise(ok => j.move({ targets: g.c, x: j.l * .5, y: j.a * .78, scale: .86 * k.u, duration: 1100, onComplete: ok })); if (!j.vivo) return; g.anda = false; g.c.setDepth(3);
  k.diz('Agora, feche a porta', 'porta');
  const dedo = await k.peca(figCasa('dedo'), 60, 60, [.5, -70], .55); if (!j.vivo) return; dedo.setDepth(9); brilho = pulsa(dedo);
  const zona = cena.add.zone(0, 0, 214, 352).setDepth(9); k.lugar(zona, .5, .49, 1, 1); zona.setInteractive();
  await new Promise(ok => zona.once('pointerup', () => { acordaSom(); ok(); })); k.tira(zona); brilho.stop(); k.tira(dedo); await gira(false); if (!j.vivo) return;
  k.tira(g.c); placa.setVisible(true); SOM.toca(); k.passo(2);
  // ---------- lá dentro, sozinha e com calma ----------
  k.diz('Use o vaso, com calma', 'calma');
  let saiu = false; const pronto = await j.botao('Pronto', () => { if (saiu) return; saiu = true; SOM.toca(); papel(); }); if (!j.vivo) return; k.lugar(pronto, .5, .93, .9, 1); pronto.setDepth(20);
  j.espera(4200, () => { if (!saiu) k.diz('Se precisar, chame um adulto de confiança', 'ajuda'); });

  // ---------- papel, só com os objetos ----------
  async function papel() {
    [dentro, porta, placa, pronto].forEach(o => k.tira(o)); k.passo(3);
    const cesto = k.movel('lixeira', .74, .86, 2.300).setDepth(2), rolo = (await k.peca(figCasa('rolo'), 190, 190, .4, .36)).setDepth(3); if (!j.vivo) return;
    k.diz('Limpe bem. Depois, papel no lixo', 'papel');
    const folha = (await k.peca('<svg viewBox="0 0 80 90"><path d="M6 4q34 8 68 0v78q-34 8-68 0Z" fill="#fff" stroke="#c9d3e4" stroke-width="3"/><path d="M8 44q32 7 64 0" stroke="#c9d3e4" stroke-width="3" stroke-dasharray="6 5"/></svg>', 88, 99, .3, .62)).setDepth(20); if (!j.vivo) return;
    j.move({ targets: folha, alpha: { from: 0, to: 1 }, duration: 400 }); const alvo = { x: .74, y: .74, e: .4 };
    k.solta(folha, alvo, async () => { j.move({ targets: folha, alpha: 0, duration: 250 }); await dorme(600); if (!j.vivo) return; [folha, rolo, cesto].forEach(o => k.tira(o)); descarga(); }, 120); k.dica(folha, alvo);
  }
  async function descarga() {
    k.passo(4); const vaso = k.movel('vaso', .5, .86, 2.700).setDepth(2), dedo = (await k.peca(figCasa('dedo'), 60, 60, [.5, -88], .47)).setDepth(9); if (!j.vivo) return;
    k.diz('Agora, dê a descarga', 'descarga'); const b = pulsa(dedo);
    await toque(vaso); b.stop(); k.tira(dedo); [520, 430, 350, 280, 230, 200].forEach((f, i) => nota(f, i * .16, .3, 'sine', .07)); som.agua(); k.bolhas(j.l / 2, j.a * .66, 8);
    await dorme(1700); if (!j.vivo) return; k.tira(vaso); lava();
  }
  async function lava() {
    k.passo(5); const cor = eu.pele, maos = await k.peca(`<svg viewBox="0 0 32 32">${FIG_CASA.maos.replaceAll('#FFC83D', cor).replaceAll('#ffc83d', cor)}</svg>`, 200, 200, .5, .42); if (!j.vivo) return;
    const sabao = (await k.peca(figCasa('sabonete'), 96, 96, .5, .84)).setDepth(20); if (!j.vivo) return; const nelas = { x: .5, y: .44 };
    k.diz('Lave as mãos', 'maos');
    k.solta(sabao, nelas, async () => {
      som.agua(); k.bolhas(j.l / 2, j.a * .42, 12); j.move({ targets: maos, angle: { from: -6, to: 6 }, duration: 220, yoyo: true, repeat: 4 }); await dorme(1900); if (!j.vivo) return;
      maos.setAngle(0); k.tira(sabao); k.passo(6); const pano = (await k.peca(TOALHA, 110, 121, .5, .84)).setDepth(20); if (!j.vivo) return;
      k.diz('Seque bem as mãos', 'seque'); k.solta(pano, nelas, async () => { j.move({ targets: pano, x: { from: pano.x - 14, to: pano.x + 14 }, duration: 180, yoyo: true, repeat: 3 }); await dorme(1300); if (j.vivo) k.termina(.5, .42); }); k.dica(pano, nelas);
    }); k.dica(sabao, nelas);
  }
}
