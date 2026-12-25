// Jardim: respirar junto com a flor. Ela abre quando o ar entra e fecha quando o ar sai.
// A cada respiração nasce uma florzinha na grama; no fim vem uma borboleta.
const RESPIRO = { vezes: 5, entra: 4000, sai: 5000 };

function abreJardim(ctx) {
  return Jogos.abre(async j => {
    const petala = c => `<svg viewBox="-38 -56 76 112"><ellipse rx="37" ry="55" fill="${c}"/></svg>`;
    const asa = '<svg viewBox="0 0 40 60"><path d="M2 30C6 4 34-4 38 12S26 34 2 30Z" fill="#8674cf"/><path d="M2 30c22-2 32 6 28 18S8 56 2 30Z" fill="#b3a5ea"/></svg>';
    const cores = ['#ef5da0', '#ff8a4d', '#fff', '#8674cf', '#ffc62e'];
    const [p1, p2, rosto, grao, grama, tAsa, tCorpo, ...flores] = await Promise.all([
      j.imagem(petala('#f9a3cb'), 76, 112), j.imagem(petala('#f27db4'), 76, 112),
      j.imagem(`<svg viewBox="-50 -50 100 100"><circle r="46" fill="#ffd34d"/><g stroke="${TRACO}" stroke-width="5" stroke-linecap="round"><path d="M-20-4q6-8 12 0m16 0q6-8 12 0M-12 12q12 12 24 0"/></g></svg>`, 100),
      j.imagem('<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="5" fill="#fff"/></svg>', 12),
      j.imagem('<svg viewBox="0 0 620 90"><path d="M0 34Q160 0 320 24T620 20V90H0Z" fill="#7cc79a"/><path d="M0 56Q180 26 360 48T620 42V90H0Z" fill="#58b880"/></svg>', 620, 90),
      j.imagem(asa, 40, 60),
      j.imagem(`<svg viewBox="0 0 24 60"><path d="M10 14Q8 4 3 3m11 11q2-10 7-11" stroke="${TRACO}" stroke-width="2.500" stroke-linecap="round"/><rect x="8" y="12" width="8" height="38" rx="4" fill="${TRACO}"/></svg>`, 24, 60),
      ...cores.map(c => j.imagem(`<svg viewBox="-13 -29 26 30">${florzinha(0, 0, c)}</svg>`, 52, 60))
    ]);
    if (!j.vivo) return;
    let feitas = 0, tam = 1, aberta = 0;

    const chao = j.poe(grama).setOrigin(.5, 1);
    const graos = Array.from({ length: j.calmo ? 0 : 12 }, (_, i) => Object.assign(j.poe(grao).setAlpha(0), { g: i / 12 * Math.PI * 2, longe: 190 + i * 37 % 60 }));
    const petalas = Array.from({ length: 8 }, (_, i) => j.poe(i % 2 ? p2 : p1).setOrigin(.5, 1.23).setAngle(i * 45));
    const cara = j.poe(rosto);
    const flor = j.cena.add.container(0, 0, [...petalas, cara]);
    const ordem = j.escreve('Fique pertinho da flor', 0, 0, 30);
    const jardim = [];
    const cheio = 1 / j.nitidez;

    const ondeNasce = i => ({ x: j.l / 2 + (i - (RESPIRO.vezes - 1) / 2) * Math.min(66, j.l / 5.5), y: j.a - 16 - i % 2 * 10 });
    // `aberta` vai de 0 a 1 e manda em todas as pétalas
    function mostraFlor() {
      petalas.forEach((p, i) => p.setScale(cheio * (.5 + .5 * aberta) * (i % 2 ? 1 : 1 - .06 * (1 - aberta))));
      cara.setScale(cheio * (.62 + .38 * aberta));
      for (const g of graos) {
        const r = (60 + (g.longe - 60) * (1 - aberta)) * tam;
        g.setPosition(flor.x + Math.cos(g.g) * r, flor.y + Math.sin(g.g) * r);
      }
    }
    j.arruma(() => {
      tam = Math.min(1.5, (j.l - 38) / 284, (j.a - 170) / 284);
      flor.setPosition(j.l / 2, 142 * tam + Math.max(0, (j.a - 170 - 284 * tam) / 2)).setScale(tam);
      ordem.setPosition(j.l / 2, j.a - 122);
      chao.setPosition(j.l / 2, j.a).setScale(cheio * Math.max(1, j.l / 620), cheio);
      jardim.forEach((f, i) => { const o = ondeNasce(i); f.setPosition(o.x, o.y); });
      mostraFlor();
    });

    const diz = (t, id) => { ordem.setText(t); if (id) fala(id); };
    const respira = (ate, ms, depois) => {
      j.cena.tweens.addCounter({ from: aberta, to: ate, duration: ms, ease: 'Sine.easeInOut', onUpdate: t => { aberta = t.getValue(); mostraFlor(); } });
      j.espera(ms + 400, depois);
    };
    function entra() {
      diz('Puxe o ar', 'puxe');
      if (graos.length) j.move({ targets: graos, alpha: .9, duration: 1200 });
      respira(1, RESPIRO.entra, sai);
    }
    function sai() {
      diz('Solte o ar', 'solte');
      if (graos.length) j.move({ targets: graos, alpha: 0, delay: RESPIRO.sai - 1600, duration: 1400 });
      respira(0, RESPIRO.sai, () => { nasce(); j.passos(++feitas, RESPIRO.vezes); feitas === RESPIRO.vezes ? borboleta() : j.espera(500, entra); });
    }
    function nasce() {
      const i = jardim.length, o = ondeNasce(i), f = j.poe(flores[i % flores.length], o.x, o.y).setOrigin(.5, 1).setScale(0);
      jardim.push(f); SOM.toca();
      j.move({ targets: f, scale: cheio, duration: 600, ease: 'Back.easeOut' });
    }
    function borboleta() {
      diz('');
      const e = j.poe(tAsa).setOrigin(0, .5), d = j.poe(tAsa).setOrigin(0, .5);
      const b = j.cena.add.container(-40, flor.y - 40, [e, d, j.poe(tCorpo)]).setDepth(10);
      d.setFlipX(true).setOrigin(1, .5);
      if (!j.calmo) j.move({ targets: [e, d], scaleX: cheio * .35, duration: 170, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      j.move({ targets: b, x: flor.x, duration: 1900, ease: 'Sine.easeInOut' });
      j.move({ targets: b, y: flor.y - 62 * tam, duration: 1900, ease: 'Back.easeInOut' });
      j.espera(2700, j.fim);
    }
    j.passos(0, RESPIRO.vezes);
    j.espera(3000, entra);
  }, ctx);
}
