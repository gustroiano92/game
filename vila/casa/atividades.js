// Tarefas do dia a dia em passos curtos, em Phaser. Uma instrução por vez, sem tempo e sem erro:
// o que cai fora do lugar volta sozinho, e tocar em vez de arrastar também leva a peça até o lugar.
const LOUCA = {
  prato: '<circle cx="60" cy="60" r="58" fill="#fff"/><circle cx="60" cy="60" r="58" stroke="#c9d3e4" stroke-width="3"/><circle cx="60" cy="60" r="38" fill="#eef2f8"/>',
  garfo: '<path d="M10 6v28q0 12 12 14v62M34 6v28q0 12-12 14M22 6v32" stroke="#8fa0b8" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>',
  faca: '<path d="M14 6q18 10 18 46v14H14Z" fill="#b9c6d8"/><path d="M14 6v104" stroke="#8fa0b8" stroke-width="8" stroke-linecap="round"/>',
  copo: '<path d="M6 6h58l-7 84a6 6 0 0 1-6 5H19a6 6 0 0 1-6-5Z" fill="#d6effa"/><path d="M10 34h50l-5 54a5 5 0 0 1-5 4H20a5 5 0 0 1-5-4Z" fill="#5db3e4"/><path d="M6 6h58l-7 84a6 6 0 0 1-6 5H19a6 6 0 0 1-6-5Z" stroke="#8fbfd8" stroke-width="4" stroke-linejoin="round"/>'
};
// fatias vistas de cima, um pouco de lado: 150 x 70
const FATIAS = {
  pao: '<path d="M8 34Q8 6 40 8h70q32-2 32 26-2 12-14 14v6q0 8-8 8H30q-8 0-8-8v-6Q10 46 8 34Z" fill="#b8742c"/><path d="M8 28Q8 2 40 4h70q32-2 32 24-2 12-14 14v4q0 8-8 8H30q-8 0-8-8v-4Q10 40 8 28Z" fill="#dc9a4e"/><path d="M16 27q0-17 26-16h66q26-1 26 16-2 8-14 10v3q0 5-6 5H36q-6 0-6-5v-3Q18 35 16 27Z" fill="#ffe7bd"/>',
  queijo: '<path d="M14 30 44 8h88l6 24-28 26H20Z" fill="#e8a918"/><path d="M14 26 44 4h88l6 22-28 24H20Z" fill="#ffd34d"/><g fill="#eeb52c"><ellipse cx="56" cy="22" rx="9" ry="5"/><ellipse cx="96" cy="34" rx="11" ry="6"/><ellipse cx="102" cy="14" rx="6" ry="3"/></g>',
  tomate: [[46, 22], [104, 24], [74, 40]].map(([x, y]) => `<g transform="translate(${x} ${y})"><ellipse cy="4" rx="32" ry="16" fill="#b8282c"/><ellipse rx="32" ry="16" fill="#e8443f"/><ellipse rx="25" ry="11" fill="#ff8a7a"/><g fill="#ffd9a0"><ellipse cx="-11" rx="4" ry="2.500"/><ellipse cx="11" rx="4" ry="2.500"/><ellipse cy="-5" rx="4" ry="2"/><ellipse cy="5" rx="4" ry="2"/></g></g>`).join(''),
  alface: '<path d="M4 34q2-14 14-12 2-14 18-10 8-12 22-6 12-8 24 0 14-6 22 4 14-4 18 10 16 0 18 14-2 14-18 12-6 10-20 4-10 10-24 4-14 8-26-2-14 6-24-4-20 2-24-14Z" fill="#4aa35a"/><path d="M18 34q14-14 36-10 24-10 46 0 18-4 30 10-14 10-32 6-24 8-46 0-22 4-34-6Z" fill="#86cf6d"/>',
  ovo: '<path d="M10 36q0-22 32-24 14-12 42-6 34-4 52 16 8 26-26 32-28 12-52 4-44 4-48-22Z" fill="#e4e0d8"/><path d="M10 31q0-22 32-24 14-12 42-6 34-4 52 16 8 26-26 32-28 12-52 4-44 4-48-22Z" fill="#fff"/><ellipse cx="78" cy="28" rx="25" ry="14" fill="#ffb01f"/><ellipse cx="72" cy="23" rx="9" ry="4" fill="#ffe08a"/>',
  presunto: '<path d="M12 34Q8 8 60 8t80 24q0 22-52 24T12 34Z" fill="#c9596b"/><path d="M12 29Q8 4 60 4t80 23q0 22-52 24T12 29Z" fill="#f59aa8"/><path d="M34 22q24-10 48 0m-30 14q28 8 56-6" stroke="#fbc4cc" stroke-width="5" stroke-linecap="round"/>',
  pepino: [[34, 26], [76, 18], [118, 28], [62, 42], [100, 44]].map(([x, y]) => `<g transform="translate(${x} ${y})"><ellipse cy="3" rx="21" ry="12" fill="#2f7d43"/><ellipse rx="21" ry="12" fill="#58b880"/><ellipse rx="17" ry="9" fill="#d9f2c4"/></g>`).join('')
};
const PASTA = '<rect x="24" y="2" width="22" height="16" rx="4" fill="#d5dce8"/><path d="M14 16h42l6 92H8Z" fill="#fff"/><path d="M12 48h46l4 36H9Z" fill="#ef5da0"/><path d="M35 78c-14-9-9-19-3-17 2 0 3 3 3 3s1-3 3-3c6-2 11 8-3 17Z" fill="#fff"/><rect x="5" y="104" width="60" height="12" rx="4" fill="#c3cddd"/>';

function kit(j, total) {
  const { cena } = j, postos = [], z = 1 / j.nitidez;
  const placa = cena.add.graphics().setDepth(79), ordem = j.escreve('', 0, 0, 25).setDepth(80), dica = { t: null, i: null, tempo: null, pulso: null };
  // quem já fez um passo sem ajuda espera mais pela dica na próxima vez: a ajuda vai sumindo aos poucos
  let u = 1, passoAgora = null, mostrou = false, ajudou = false;
  function escrita() {
    const f = Math.min(1, u * 1.200); // com o aparelho deitado, a faixa também diminui
    ordem.setScale(Math.min(f, (j.l - 44) / Math.max(1, ordem.width))).setPosition(j.l / 2, 4 + 26 * f); placa.clear();
    const l = ordem.displayWidth + 32; if (ordem.text) placa.fillStyle(0xfffaf0, 1).fillRoundedRect(j.l / 2 - l / 2, 4 + 4 * f, l, 44 * f, 22 * f);
  }
  // tudo é colocado por fração da tela, para caber de pé, deitado e no iPad; x: [fração, distância] mantém peças juntas
  const arruma = p => p.o.setPosition(Array.isArray(p.x) ? p.x[0] * j.l + p.x[1] * u : p.x * j.l, p.y * j.a).setScale(p.e * u * p.z);
  j.arruma(() => {
    u = Math.min(j.l / 375, j.a / 560); escrita();
    postos.forEach(arruma);
  });
  const k = {
    get u() { return u; },
    // de fração, ou [fração, distância], para ponto da tela
    px: x => Array.isArray(x) ? x[0] * j.l + x[1] * u : x * j.l,
    // `deLado`: um recado no meio do passo, que chama um adulto e não muda o passo
    // `solto`: um recado que não muda o passo nem conta como ajuda
    diz(t, id, deLado, solto) { ordem.setText(t); escrita(); if (!id) return; if (solto) return void fala(id); const f = id.includes('/') ? id : lugar.id + '/' + id; if (deLado) ajudou = true; else if (f !== passoAgora) { passoAgora = f; mostrou = false; } fala(f); },
    // o passo terminou: guarda se foi sem a mão mostrar
    aprendeu() {
      if (!passoAgora) return; const c = casa(), sabe = c.sabe || (c.sabe = {}), n = sabe[passoAgora] || 0, novo = mostrou ? Math.max(0, n - 1) : Math.min(4, n + 1);
      if (novo !== n) { sabe[passoAgora] = novo; Vila.salva(); } passoAgora = null;
    },
    // `z` é a escala natural da imagem: 1/nitidez para desenho, metade disso para móvel
    lugar(o, x, y, e = 1, zz = z) { let p = postos.find(p => p.o === o); if (!p) postos.push(p = { o }); Object.assign(p, { x, y, e, z: p.z || zz }); arruma(p); return o; },
    posto: o => postos.find(p => p.o === o),
    tira(o) { const i = postos.findIndex(p => p.o === o); if (i >= 0) postos.splice(i, 1); o.destroy(); },
    async peca(svg, l, a, x, y, e = 1) { const i = j.poe(await j.imagem(svg, l, a)); return j.vivo ? k.lugar(i, x, y, e) : i; },
    movel(m, x, y, e = 1) { return k.lugar(poeMovel(j, m), x, y, e, .5); },
    leva(o, x, y, e = 1, ms = 420) {
      const p = k.posto(o); Object.assign(p, { x, y, e });
      return new Promise(ok => j.move({ targets: o, x: k.px(x), y: y * j.a, scale: e * u * p.z, duration: ms, ease: 'Sine.easeInOut', onComplete: ok }));
    },
    // arrastar ou tocar: os dois levam ao alvo. `alvo` é { x, y } em fração da tela
    solta(o, alvo, chegou, raio = 95, errou = null) {
      let ini = null, acabou = false;
      o.setInteractive({ draggable: true });
      const fim = () => { acabou = true; o.disableInteractive(); k.semDica(); k.aprendeu(); SOM.toca(); chegou(); };
      o.on('dragstart', () => { acordaSom(); k.semDica(); ini = { x: o.x, y: o.y, longe: 0 }; o.setDepth(60); });
      o.on('drag', (p, x, y) => { if (!ini) return; ini.longe = Math.max(ini.longe, Math.hypot(x - ini.x, y - ini.y)); o.setPosition(x, y); });
      o.on('dragend', async () => {
        if (!ini || acabou) return; const i = ini; ini = null;
        const perto = Math.hypot(o.x - k.px(alvo.x), o.y - alvo.y * j.a) < raio * u;
        if (i.longe < 12 || perto) { acabou = true; o.disableInteractive(); await k.leva(o, alvo.x, alvo.y, alvo.e || k.posto(o).e, perto ? 160 : 480); if (j.vivo) fim(); }
        else { const c = k.posto(o); j.move({ targets: o, x: k.px(c.x), y: c.y * j.a, duration: 320, ease: 'Sine.easeOut', onComplete: () => o.setDepth(20) }); if (errou) errou(o.x / j.l, o.y / j.a); k.dica(o, alvo); }
      });
    },
    // ela tenta primeiro. Depois de um tempinho parada, a peça se mexe; só mais tarde uma mão mostra o caminho.
    // com `alvo.toca`, a mão mostra onde tocar em vez de para onde levar
    dica(o, alvo) {
      k.semDica(); const espera = 4000 + 2000 * ((casa().sabe || {})[passoAgora] || 0);
      dica.tempo = j.espera(espera, () => {
        if (!o.active) return; const s = o.scale;
        dica.pulso = { o, s, t: j.move({ targets: o, scale: s * 1.080, duration: 380, yoyo: true, repeat: 3, repeatDelay: 120, ease: 'Sine.easeInOut' }) };
        const meu = dica.tempo = j.espera(5000, async () => {
          const t = await j.imagem(figCasa('dedo'), 54); if (!j.vivo || dica.tempo !== meu || !o.active) return;
          mostrou = ajudou = true; const ate = { x: k.px(alvo.x) + 14, y: alvo.y * j.a + 24 }, de = alvo.toca ? { x: ate.x + 16, y: ate.y + 26 } : { x: o.x + 14, y: o.y + 24 }, i = dica.i = j.poe(t).setDepth(90).setAlpha(0);
          dica.t = j.move({ targets: i, x: { from: de.x, to: ate.x }, y: { from: de.y, to: ate.y }, alpha: { from: 1, to: .7 }, duration: alvo.toca ? 700 : 1500, hold: 300, repeat: alvo.toca ? 4 : 2, repeatDelay: alvo.toca ? 300 : 900, ease: 'Sine.easeInOut', onComplete: () => k.dica(o, alvo) });
        });
      });
    },
    semDica() {
      if (dica.tempo) dica.tempo.remove(); if (dica.t) dica.t.stop(); if (dica.i) dica.i.destroy();
      if (dica.pulso) { dica.pulso.t.stop(); if (dica.pulso.o.active) dica.pulso.o.setScale(dica.pulso.s); }
      dica.t = dica.i = dica.tempo = dica.pulso = null;
    },
    async bolhas(x, y, n = 6) {
      const t = await j.imagem(figCasa('bolhas'), 40); if (!j.vivo) return;
      for (let i = 0; i < n; i++) { const b = j.poe(t, x + (Math.random() - .5) * 120 * u, y + (Math.random() - .5) * 60 * u).setDepth(70).setAlpha(0); j.move({ targets: b, y: b.y - 60, alpha: { from: 1, to: 0 }, delay: i * 90, duration: 1100, onComplete: () => b.destroy() }); }
    },
    passo: n => j.passos(n, total),
    async termina(x = .5, y = .45) { k.semDica(); if (ajudou) k.diz(''); else k.diz('Você fez tudo sozinha!', 'casa/sozinha'); j.passos(total, total); SOM.perfeito(2); j.brilha(x * j.l, y * j.a, 120, 9); j.espera(ajudou ? 1500 : 2300, j.fim); }
  };
  j.passos(0, total);
  return k;
}
const cartao = (j, l, a) => j.imagem(`<svg viewBox="0 0 ${l} ${a}"><rect width="${l}" height="${a}" rx="18" fill="#dcd3c4"/><rect width="${l}" height="${a - 6}" rx="18" fill="#fffaf0"/></svg>`, l, a);

// ---------- escovar os dentes ----------
async function fazDentes(j) {
  const eu = euDaCasa(), A = AVATAR, k = kit(j, 4), dentes = (y, a) => Array.from({ length: 6 }, (_, i) => `<rect x="${90.500 + i * 14}" y="${y}" width="13" height="${a}" rx="3.500" fill="#fff"/>`).join('');
  // o rosto de quem ela criou, bem de perto e de boca aberta
  const rosto = pinta(`<path d="${CABECA}" fill="{pele}"/><g fill="#ff6f7d" opacity=".3"><circle cx="86" cy="112" r="8"/><circle cx="178" cy="112" r="8"/></g><g transform="translate(0 -17)">${A.eyes.default}${A.eyebrows.defaultNatural}</g>${A.top[eu.cabelo] || ''}<g transform="translate(0 -17)">${A.accessories[eu.oculos] || ''}</g>
    <rect x="86" y="105" width="92" height="42" rx="19" fill="#7a1633"/><path d="M104 143q28-14 56 0-12 5-28 5t-28-5Z" fill="#ff7d9b"/><clipPath id="b"><rect x="87" y="106" width="90" height="40" rx="18"/></clipPath><g clip-path="url(#b)">${dentes(106, 14)}${dentes(133, 13)}</g><rect x="86" y="105" width="92" height="42" rx="19" stroke="#c4505f" stroke-width="3"/>`, eu);
  await carregaMoveis(j);
  const noRosto = (x, y) => ({ x: .5 + ((x - 132) / 216 * 460) * k.u / j.l, y: .4 + ((y - 109) / 190 * 404.600) * k.u / j.a }), meio = noRosto(132, 99);
  await k.peca(`<svg viewBox="24 -6 216 210">${rosto}</svg>`, 460, 447.200, meio.x, meio.y);
  if (!j.vivo) return;
  const sujeira = [], tSuja = await j.imagem('<svg viewBox="0 0 20 20"><path d="M4 8q2-6 8-4 6 2 4 8-4 6-9 3-5-2-3-7Z" fill="#e3c06a"/></svg>', 21), tEspuma = await j.imagem('<svg viewBox="0 0 40 30"><g fill="#fff"><circle cx="12" cy="17" r="10"/><circle cx="24" cy="13" r="11"/><circle cx="31" cy="20" r="8"/></g><g fill="#d9f0fa"><circle cx="15" cy="15" r="3"/><circle cx="27" cy="19" r="3"/></g></svg>', 48, 36);
  if (!j.vivo) return;
  for (const [x, y] of [[98, 113], [118, 115], [140, 112], [165, 114], [104, 139], [126, 140], [148, 138], [163, 140]]) {
    const q = noRosto(x, y); sujeira.push(Object.assign(k.lugar(j.poe(tSuja), q.x, q.y).setDepth(5), { falta: 1, xy: [x, y] }));
  }
  const pia = k.movel('pia', .25, .97, 1.050).setDepth(15);
  const escova = (await k.peca(`<svg viewBox="0 0 32 32">${FIG_CASA.escova}</svg>`, 128, 128, .74, .87)).setDepth(20); if (!j.vivo) return;
  k.diz('Molhe a escova', 'molhe'); const naPia = { x: .32, y: .79 }; k.solta(escova, naPia, poePasta); k.dica(escova, naPia);
  async function poePasta() {
    som.agua(); k.bolhas(escova.x - 30, escova.y, 4); k.passo(1);
    await new Promise(ok => j.espera(700, ok)); await k.leva(escova, .74, .87); if (!j.vivo) return;
    k.lugar(pia, -.6, .97, 1.050);
    const tubo = (await k.peca(`<svg viewBox="0 0 70 118">${PASTA}</svg>`, 76, 128, .22, .87)).setDepth(21); if (!j.vivo) return;
    k.diz('Ponha a pasta', 'pasta'); const naEscova = { x: .6, y: .75 }; escova.removeAllListeners();
    k.solta(tubo, naEscova, async () => {
      j.move({ targets: tubo, scaleX: tubo.scaleX * .85, duration: 200, yoyo: true });
      const gota = await j.imagem('<svg viewBox="0 0 50 30"><path d="M4 20Q2 8 14 10 20 0 28 8q12-4 14 6 6 10-8 12H14Q6 26 4 20Z" fill="#5fd0d8"/><path d="M12 14q8-4 14 0" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>', 44, 26);
      await new Promise(ok => j.espera(450, ok)); if (!j.vivo) return;
      escova.pasta = j.poe(gota).setDepth(22).setAngle(45); await k.leva(tubo, -.4, .87); if (j.vivo) escovar();
    }); k.dica(tubo, naEscova);
  }
  // a ponta com as cerdas fica em cima e à esquerda, para o dedo não cobrir o dente
  const ponta = () => ({ x: escova.x - 36 * k.u, y: escova.y - 36 * k.u });
  function escovar() {
    k.passo(2); k.diz('Escove todos os dentes', 'escove');
    let ultimo = null, tocado = 0, limpou = false; const espumas = [];
    const anda = () => {
      const q = ponta(), foi = ultimo ? Math.hypot(q.x - ultimo.x, q.y - ultimo.y) : 0; ultimo = q;
      if (escova.pasta) escova.pasta.setPosition(q.x - 4, q.y - 4).setScale(k.u / j.nitidez);
      if (!foi || limpou) return;
      for (const s of sujeira) if (s.falta > 0 && Math.hypot(s.x - q.x, s.y - q.y) < 36 * k.u) {
        s.falta -= foi / (120 * k.u); s.setAlpha(Math.max(0, s.falta)); if (escova.pasta) { escova.pasta.destroy(); escova.pasta = null; }
        if (performance.now() - tocado > 170) { tocado = performance.now(); nota(300 + Math.random() * 80, 0, .07, 'sine', .05); }
        if (s.falta <= 0) { const p = k.posto(s); espumas.push(k.lugar(j.poe(tEspuma), p.x, p.y).setDepth(6)); SOM.toca(); }
      }
      if (sujeira.every(s => s.falta <= 0)) { limpou = true; escova.disableInteractive(); k.semDica(); j.espera(500, () => enxagua(espumas)); }
    };
    escova.setInteractive({ draggable: true });
    escova.on('dragstart', () => { acordaSom(); k.semDica(); }); escova.on('drag', (p, x, y) => { escova.setPosition(x, y); anda(); });
    const falta = () => { const s = sujeira.find(s => s.falta > 0), p = s && k.posto(s); return p && { x: p.x + 36 * k.u / j.l, y: p.y + 36 * k.u / j.a }; };
    escova.on('dragend', () => { if (!limpou) k.dica(escova, falta()); }); anda(); k.dica(escova, falta());
    // tocar no dente também escova
    const toque = p => {
      const x = p.x / j.nitidez, y = p.y / j.nitidez, s = !limpou && !escova.vaiSozinha && sujeira.find(s => s.falta > 0 && Math.hypot(s.x - x, s.y - y) < 46 * k.u);
      if (!s || Math.hypot(x - escova.x, y - escova.y) < 60 * k.u) return;
      escova.vaiSozinha = true; k.semDica(); const ax = s.x + 36 * k.u, ay = s.y + 36 * k.u;
      j.move({ targets: escova, x: ax, y: ay, duration: 260, onUpdate: anda, onComplete: () => j.move({ targets: escova, x: { from: ax - 14 * k.u, to: ax + 14 * k.u }, duration: 130, yoyo: true, repeat: 3, onUpdate: anda, onComplete: () => { escova.vaiSozinha = false; } }) });
    };
    j.cena.input.on('pointerup', toque);
  }
  async function enxagua(espumas) {
    k.passo(3); if (escova.pasta) escova.pasta.destroy(); k.leva(escova, 1.500, .87);
    const copo = (await k.peca(`<svg viewBox="0 0 70 100">${LOUCA.copo}</svg>`, 84, 120, .5, .87)).setDepth(20); if (!j.vivo) return;
    k.diz('Agora, enxágue a boca', 'enxague'); const boca = noRosto(132, 128);
    k.solta(copo, boca, async () => {
      som.agua(); k.bolhas(copo.x, copo.y, 8); for (const e of espumas) j.move({ targets: e, alpha: 0, duration: 700 });
      await new Promise(ok => j.espera(800, ok)); await k.leva(copo, .5, 1.300); if (!j.vivo) return;
      k.termina(boca.x, boca.y);
    }); k.dica(copo, boca);
  }
}

// uma fala depois da outra; a próxima fala da tela interrompe
const falaJunto = async (...ids) => { for (const id of ids) if (!Vila.e.voz || !await Voz.traz(id) || !await Voz.toca(id)) return; };
// o primeiro passo de quem vai cozinhar; devolve false se ela saiu no meio
async function lavaAsMaos(j, k) {
  const maos = await k.peca(`<svg viewBox="0 0 32 32">${FIG_CASA.maos.replaceAll('#FFC83D', euDaCasa().pele).replaceAll('#ffc83d', euDaCasa().pele)}</svg>`, 200, 200, .5, .42); if (!j.vivo) return false;
  const sabonete = (await k.peca(figCasa('sabonete'), 96, 96, .5, .84)).setDepth(20); if (!j.vivo) return false;
  const nasMaos = { x: .5, y: .44 }; k.diz('Lave as mãos', 'casa/maos');
  await new Promise(ok => { k.solta(sabonete, nasMaos, ok); k.dica(sabonete, nasMaos); });
  som.agua(); k.bolhas(j.l / 2, j.a * .42, 12); await new Promise(ok => j.espera(1500, ok)); if (!j.vivo) return false; k.tira(sabonete); k.tira(maos); return true;
}

// ---------- fazer um lanche ----------
async function fazLanche(j) {
  const k = kit(j, 5); await carregaMoveis(j); if (!j.vivo) return;
  const noPrato = n => ({ x: .5, y: .4 - n * .036, e: 1.150 }), fatia = async (f, x, y, e) => (await k.peca(`<svg viewBox="0 0 150 72">${FATIAS[f]}</svg>`, 150, 72, x, y, e));
  let pilha = [], prato = null;
  async function pao() {
    k.passo(1); prato = k.movel('prato', .5, .51, 1.900);
    const p = (await fatia('pao', .5, .82, 1.100)).setDepth(20); if (!j.vivo) return;
    k.diz('Pegue o pão', 'pao'); k.solta(p, noPrato(0), () => { p.setDepth(10); pilha.push(p); recheio(); }); k.dica(p, noPrato(0));
  }
  async function recheio() {
    k.passo(2); k.diz('Escolha o recheio', 'recheio');
    const nomes = ['queijo', 'presunto', 'ovo', 'tomate', 'alface', 'pepino'], bandeja = [], fundo = await cartao(j, 112, 80); if (!j.vivo) return;
    let pronto = null, acabou = false;
    const oferece = async (n, i) => {
      const x = .18 + i % 3 * .32, y = .69 + (i / 3 | 0) * .135, f = (await fatia(n, x, y, .6)).setDepth(20); if (!j.vivo || acabou) return f.destroy();
      bandeja[i] = f; if (pilha.length > 4) return f.setAlpha(.35);
      k.solta(f, noPrato(pilha.length), () => {
        f.setDepth(10 + pilha.length); pilha.push(f); bandeja[i] = null; oferece(n, i);
        // o próximo cai em cima deste
        bandeja.forEach((b, n2) => { if (b && n2 !== i) { k.tira(b); bandeja[n2] = null; oferece(nomes[n2], n2); } });
        if (pronto && !pronto.visible) { pronto.setVisible(true); }
      }, 130);
    };
    const fundos = nomes.map((n, i) => k.lugar(j.poe(fundo), .18 + i % 3 * .32, .69 + (i / 3 | 0) * .135).setDepth(3));
    pronto = (await j.botao('Pronto', () => { if (acabou) return; acabou = true; SOM.toca(); bandeja.forEach(b => b && k.tira(b)); fundos.forEach(f => k.tira(f)); k.tira(pronto); fecha(); })).setVisible(false).setDepth(30);
    if (!j.vivo) return; k.lugar(pronto, .5, .945, .92, 1);
    nomes.forEach(oferece);
  }
  async function fecha() {
    k.passo(3); const p = (await fatia('pao', .5, .82, 1.100)).setDepth(40); if (!j.vivo) return;
    k.diz('Feche com o outro pão', 'feche'); const alvo = noPrato(pilha.length); k.solta(p, alvo, () => { p.setDepth(10 + pilha.length); pilha.push(p); mesa(); }); k.dica(p, alvo);
  }
  async function mesa() {
    k.passo(4); await new Promise(ok => j.espera(500, ok)); if (!j.vivo) return;
    // o lanche vira uma peça só e vai para a mesa
    const tudo = j.cena.add.container(0, 0).setDepth(45), junta = [prato, ...pilha], bx = j.l / 2, by = j.a * .5;
    for (const o of junta) { const x = o.x - bx, y = o.y - by, e = o.scale; const i = k.posto(o); i.o = { setPosition: () => ({ setScale() {} }) }; tudo.add(o.setPosition(x / k.u, y / k.u).setScale(e / k.u)); }
    tudo.setSize(230, 160); k.lugar(tudo, .5, .5, 1, 1);
    const m = k.movel('mesaredonda', .5, .52, 2.100).setDepth(1).setAlpha(0); j.move({ targets: m, alpha: 1, duration: 400 });
    await k.leva(tudo, .5, .84, .8); if (!j.vivo) return;
    k.diz('Leve para a mesa', 'leve'); const alvo = { x: .5, y: .33, e: .72 }; k.solta(tudo, alvo, () => k.termina(.5, .36), 130); k.dica(tudo, alvo);
  }
  if (await lavaAsMaos(j, k)) pao();
}

// ---------- arrumar a mesa ----------
async function fazMesa(j) {
  const itens = [['prato', 120, 120, .47, .41, 1.050], ['garfo', 44, 116, .17, .41, 1.050], ['faca', 44, 116, .75, .43, 1], ['copo', 70, 100, .84, .235, .75]], k = kit(j, itens.length);
  const toalha = await k.peca('<svg viewBox="0 0 340 270"><rect width="340" height="270" rx="26" fill="#d2595c"/><rect x="12" y="12" width="316" height="246" rx="18" stroke="#fff" stroke-width="5" stroke-dasharray="14 12"/></svg>', 340, 270, .5, .37); if (!j.vivo) return;
  toalha.setDepth(0); let postas = 0; const fila = [];
  k.diz('');
  for (const [n, l, a, x, y, e] of itens) {
    const svg = `<svg viewBox="0 0 ${l} ${a}">${LOUCA[n]}</svg>`, i = fila.length;
    // a marca do lugar é a mesma figura, clarinha
    const marca = await k.peca(svg.replace(/(fill|stroke)="#[0-9a-f]+"/g, '$1="#8a2a30"'), l, a, x, y, e); if (!j.vivo) return;
    marca.setDepth(1).setAlpha(.45);
    const p = (await k.peca(svg, l, a, [.5, .13, .3, .86][i], .8, [.8, .95, .95, .85][i])).setDepth(20); if (!j.vivo) return;
    fila.push({ p, alvo: { x, y, e }, marca });
  }
  k.diz('Ponha cada coisa no lugar', 'lugar');
  const proxima = () => { const f = fila.find(f => !f.pronto); if (f) k.dica(f.p, f.alvo); };
  for (const f of fila) k.solta(f.p, f.alvo, () => { f.pronto = true; f.p.setDepth(10); f.marca.setVisible(false); j.brilha(f.p.x, f.p.y, 50, 5); k.passo(++postas); postas === fila.length ? j.espera(500, () => k.termina(.5, .4)) : proxima(); });
  proxima();
}

// ---------- trocar de roupa ----------
// uma peça de roupa solta: [desenho, quadro, tamanho]; `p` tem as cores e os modelos
const pecaDeRoupa = (tipo, p) => ({
  camiseta: () => [svgTronco({ ...p, t: 'crianca', idade: '', alt: 0, corpo: 0, corB: '#fffaf0' }), [82, 166, 100, 76], [100, 76]],
  baixo: () => [p.baixo === 'saia' ? `<path d="M22 8H78L94 74Q50 86 6 74Z" fill="${p.corB}"/><path d="M22 8h56v12H20Z" fill="${escuro(p.corB)}"/>` : `<path d="M20 8h60l6 ${p.baixo === 'calca' ? 76 : 46}H56L50 40l-6 ${p.baixo === 'calca' ? 44 : 14}H14Z" fill="${p.corB}"/><path d="M20 8h60v11H20Z" fill="${escuro(p.corB)}"/>`, [0, 0, 100, 90], [100, 90]],
  tenis: () => [[4, 52].map(x => `<path d="M${x} 60V38q0-14 16-14 4 14 16 14 12 2 10 22Z" fill="${p.corT}"/><path d="M${x + 1} 61h41" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M${x + 16} 34l8-4" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`).join(''), [0, 14, 100, 60], [100, 60]]
})[tipo]();
async function fazVestir(j) {
  const eu = euDaCasa(), k = kit(j, 3), veste = { ...eu, ...PIJAMA }; let boneco = null, limpa = [];
  const quem = async () => { const g = await poePessoa(j, veste, Math.min(2.250, 294 / alturaDe(eu))); if (!j.vivo) return; const antes = boneco; boneco = g; k.lugar(g.c, .5, .64, 1, 1); g.c.setDepth(5); if (antes) k.tira(antes.c); };
  await quem(); if (!j.vivo) return;
  j.cena.events.on('update', t => boneco && mexePessoa(boneco, t / 1000, j.calmo));
  // a peça que ela já usa e mais duas, que mudam com o dia
  const dia = new Date().getDate(), varia = (atual, l, n) => { const outras = l.filter(c => c !== atual), i = (dia * 2 + n * 3) % (outras.length - 1); return [atual, outras[i], outras[i + 1]]; };
  const estampas = Object.keys(ESTAMPAS);
  // cada etapa oferece três peças; a primeira é a que ela usou por último
  const ETAPAS = [
    ['Escolha a camiseta', 'camiseta', varia(eu.corR, CORES_ROUPA, 0).map((c, i) => ({ corR: c, roupa: i ? estampas[(dia + i * 2) % estampas.length] : eu.roupa })), 'camiseta', .43],
    ['Escolha a parte de baixo', 'baixo', varia(eu.corB, CORES_ROUPA.filter(c => c !== '#ffffff'), 1).map((c, i) => ({ corB: c, baixo: i ? Object.keys(BAIXOS)[(dia + i) % 3] : eu.baixo })), 'baixo', .55],
    ['Agora, o tênis', 'tenis', varia(eu.corT, CORES_ROUPA, 2).map(c => ({ corT: c })), 'tenis', .62]
  ];
  async function etapa(n) {
    k.passo(n); if (n === ETAPAS.length) { Object.assign(eu, { roupa: veste.roupa, corR: veste.corR, baixo: veste.baixo, corB: veste.corB, corT: veste.corT }); Vila.salva(); boneco.alegre = 1e9; return j.espera(500, () => k.termina(.5, .35)); }
    const [t, id, ops, tipo, y] = ETAPAS[n], fundo = await cartao(j, 112, 116); if (!j.vivo) return;
    let escolheu = false; limpa = [];
    for (const [i, o] of ops.entries()) {
      const x = .18 + i * .32; limpa.push(k.lugar(j.poe(fundo), x, .845).setDepth(3));
      const [desenho, vb, [l, a]] = pecaDeRoupa(tipo, { ...veste, ...o }), p = (await k.peca(`<svg viewBox="${vb.join(' ')}">${desenho}</svg>`, l, a, x, .84, .92)).setDepth(20); if (!j.vivo) return; limpa.push(p);
      k.solta(p, { x: .5, y, e: .92 }, async () => {
        if (escolheu) return; escolheu = true; Object.assign(veste, o); const tudo = limpa; limpa = [];
        await quem(); if (!j.vivo) return; tudo.forEach(q => k.tira(q)); j.brilha(j.l / 2, j.a * y, 70, 7); j.espera(700, () => etapa(n + 1));
      }, 130);
      if (!i) k.dica(p, { x: .5, y });
    }
    k.diz(t, id);
  }
  etapa(0);
}

// ---------- guardar os brinquedos ----------
async function fazGuardar(j) {
  const itens = [['bola', .2, .3, 0], ['livroazul', .52, .2, 1], ['robo', .82, .32, 0], ['peca', .5, .42, 0], ['livrorosa', .22, .5, 1], ['ioio', .8, .5, 0], ['livroverde', .52, .58, 1]], k = kit(j, itens.length);
  await carregaMoveis(j); if (!j.vivo) return;
  (await k.peca('<svg viewBox="0 0 330 260"><ellipse cx="165" cy="130" rx="165" ry="130" fill="#8fc6e8"/><ellipse cx="165" cy="130" rx="128" ry="98" fill="#a9d6f0"/></svg>', 340, 268, .5, .39)).setDepth(0); if (!j.vivo) return;
  k.movel('caixa', .26, .985, 1.350).setDepth(2); k.movel('estantebaixa', .74, .985, 1.180).setDepth(2);
  const alvos = [{ x: .26, y: .83 }, { x: .74, y: .87 }], conta = [0, 0], fila = []; let feitos = 0;
  for (const [n, x, y, onde] of itens) { const p = (await k.peca(figCasa(n), 76, 76, x, y)).setDepth(20); if (!j.vivo) return; fila.push({ p, onde }); }
  k.diz('Brinquedos na caixa, livros na estante', 'guardar');
  const proxima = () => { const f = fila.find(f => !f.pronto); if (f) k.dica(f.p, alvos[f.onde]); };
  for (const f of fila) k.solta(f.p, alvos[f.onde], async () => {
    f.pronto = true; const n = conta[f.onde]++, a = alvos[f.onde]; som.pula(); f.p.setDepth(f.onde ? 5 : 3 + n);
    k.leva(f.p, a.x + (f.onde ? (n - 1) * .095 : (n - 1.500) * .06), a.y + (f.onde ? .015 : -.012), f.onde ? .5 : .62, 220);
    k.passo(++feitos); feitos === fila.length ? j.espera(700, () => k.termina(.5, .5)) : proxima();
  }, 105);
  proxima();
}

// ---------- montar do jeito dela: o castelo de areia, o bolo ----------
// `pecas`: até 7, cada uma [largura, altura, ...]; `tinha`: o que ela já montou, [peça, x, y] a partir do meio; `area`: até onde
// uma peça pode ir, [x, y, x, y]; `outro`: [figura, função] do botão ao lado do Pronto
async function montaLivre(j, k, { pecas, svg, tinha, guarda: salvaLista, diz, onde, outro, area = null }) {
  const MEIO = .52, MAX = 18, nomes = Object.keys(pecas), tex = {}, postas = []; for (const p of nomes) { const [l, a] = pecas[p]; tex[p] = await j.imagem(svg(p), l, a); } if (!j.vivo) return;
  const bandeja = await k.peca('<svg viewBox="0 0 366 92"><rect y="5" width="366" height="87" rx="20" fill="#d9c6a0"/><rect width="366" height="86" rx="20" fill="#fffaf0"/></svg>', 366, 92, .5, .8); if (!j.vivo) return; bandeja.setDepth(200);
  const guarda = () => { salvaLista(postas.map(o => [o.p, Math.round((o.x - j.l / 2) / k.u), Math.round((o.y - j.a * MEIO) / k.u)])); Vila.salva(); };
  const tira = o => { postas.splice(postas.indexOf(o), 1); k.tira(o); }, prende = (v, a, b) => Math.max(a, Math.min(b, v));
  const limpaDica = () => { if (postas.length) k.semDica(); };
  function poe(p, x, y, som1 = true) { // x e y na tela
    const o = j.poe(tex[p]).setOrigin(.5, 1); o.p = p; postas.push(o); const [l, a] = pecas[p];
    const arruma = () => { let xx = prende(o.x, l / 2 * k.u, j.l - l / 2 * k.u), yy = prende(o.y, j.a * .1 + a * k.u, bandeja.y - 48 * k.u);
      if (area) { xx = prende(xx, j.l / 2 + area[0] * k.u, j.l / 2 + area[2] * k.u); yy = prende(yy, j.a * MEIO + area[1] * k.u, j.a * MEIO + area[3] * k.u); }
      k.lugar(o, xx / j.l, yy / j.a); o.setDepth(10 + o.y / 10); };
    o.setPosition(x, y); arruma(); o.setInteractive({ draggable: true });
    o.on('dragstart', () => { acordaSom(); o.setDepth(300); }); o.on('drag', (_, x, y) => o.setPosition(x, y));
    o.on('dragend', () => { if (o.y > bandeja.y - 20 * k.u) { tira(o); som.pula(); } else { arruma(); SOM.toca(); } guarda(); });
    if (som1) { som.pula(); const s = o.scaleX; j.move({ targets: o, scaleY: { from: s * .7, to: s }, duration: 220, ease: 'Back.easeOut' }); } return o;
  }
  for (const [p, x, y] of tinha) if (pecas[p]) poe(p, j.l / 2 + x * k.u, j.a * MEIO + y * k.u, false);
  // tocar na peça põe uma no meio, uma ao lado da outra; arrastar põe onde ela quiser
  let vez = 0, primeira = null;
  for (const [i, p] of nomes.entries()) {
    const [l, a] = pecas[p], e = Math.min(44 / l, 62 / a, 1), o = j.poe(tex[p]), casa0 = [.5, (i - 3) * 50]; k.lugar(o, casa0, .795, e).setDepth(210); o.setInteractive({ draggable: true }); primeira ||= o; let longe = 0;
    o.on('dragstart', () => { acordaSom(); k.semDica(); longe = 0; o.setDepth(310).setScale(k.u / j.nitidez); });
    o.on('drag', (_, x, y) => { longe = Math.max(longe, Math.hypot(x - k.px(casa0), y - j.a * .795)); o.setPosition(x, y); });
    o.on('dragend', () => {
      const { x, y } = o, cheio = postas.length >= MAX; k.lugar(o, casa0, .795, e).setDepth(210); if (cheio) { SOM.toca(); return aperta(pronto); }
      if (longe < 12) { const [dx, dy] = onde[vez++ % onde.length]; poe(p, j.l / 2 + dx * k.u, j.a * MEIO + dy * k.u); } else if (y < bandeja.y - 40 * k.u) poe(p, x, y + a / 2 * k.u); else return; limpaDica(); guarda();
    });
  }
  const aperta = b => { const s = b.scale; j.move({ targets: b, scale: s * 1.100, duration: 140, yoyo: true, repeat: 1 }); };
  const botao = async (svg, l, x, faz) => { const b = (await k.peca(svg, l, 56, x, .935)).setDepth(220).setInteractive(); b.on('pointerup', () => { acordaSom(); faz(); }); return b; };
  const pronto = await botao('<svg viewBox="0 0 190 56"><rect width="190" height="56" rx="18" fill="#9c3236"/><rect width="190" height="50" rx="18" fill="#c9484c"/></svg>', 190, [.5, 52], () => {
    if (!postas.length) return k.dica(primeira, { x: .5, y: MEIO }); guarda(); pronto.disableInteractive(); k.aprendeu(); k.passo(1); j.brilha(j.l / 2, j.a * MEIO, 130, 12); k.termina(.5, MEIO);
  }); if (!j.vivo) return;
  k.lugar(j.escreve('Pronto', 0, 0, 24, '#fff'), [.5, 52], .93, 1, 1).setDepth(221);
  const m = { postas, tira, guarda }, lado = await botao(`<svg viewBox="0 0 90 56"><rect width="90" height="56" rx="18" fill="#cdb98d"/><rect width="90" height="50" rx="18" fill="#fffaf0"/><svg x="25" y="5" width="40" height="40" viewBox="0 0 32 32">${FIG_CASA[outro[0]]}</svg></svg>`, 90, [.5, -102], () => outro[1](m, lado)); if (!j.vivo) return;
  k.diz(...diz); if (!postas.length) k.dica(primeira, { x: .5, y: MEIO });
}
