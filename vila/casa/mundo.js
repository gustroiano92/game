// Um lugar para explorar, em Phaser (a casa, a escola): a pessoa anda até onde a criança toca e as coisas reagem.
// Tudo que está no chão tem profundidade igual ao `y`, para quem está atrás ficar atrás.
const CEL = 14, PE_MIN = CHAO + 14, PE_MAX = FUNDO - 14;
// onde cada pessoa fica no móvel, a partir do meio dele
const LUGARES_DE = { sofa: [-34, 34], sofalaranja: [-52, 0, 52], banco: [-28, 28], mesa: [-40, 40], piquenique: [-24, 24], piscina: [-130, -45, 40, 120] };
const SENTA = { sofa: 44, sofalaranja: 40, poltrona: 42, poltronaclara: 40, pufe: 30, balanco: 42, cadeira: 42, cadeiracozinha: 40, banco: 44, cadeiraprof: 42, piquenique: 30, espreguicadeira: 40, cavalinho: 78 };
const som = {
  agua() { for (let i = 0; i < 6; i++) nota(500 + (i * 37 % 5) * 90, i * .09, .12, 'sine', .05); },
  luz() { nota(880, 0, .06, 'sine', .08); }, pula() { nota(330, 0, .1, 'sine', .1); nota(495, .08, .12, 'sine', .1); },
  musica() { [523, 659, 784, 659, 698, 587, 523].forEach((f, i) => nota(f, i * .24, .3, 'sine', .09)); }, dorme() { [392, 330, 294, 262].forEach((f, i) => nota(f, i * .5, .7, 'sine', .07)); },
  pato() { nota(700, 0, .07, 'triangle', .09); nota(560, .08, .1, 'triangle', .09); }, passo() { nota(180, 0, .04, 'sine', .035); }
};

const svgCortina = `<svg viewBox="0 0 156 186"><path d="M4 10h148v166q-9 10-18.500 0-9 10-18.500 0-9 10-18.500 0-9 10-18.500 0-9 10-18.500 0-9 10-18.500 0-9 10-18.500 0-9 10-18.500 0Z" fill="#8fcbe6"/><path d="M22.500 12v164M41 12v164M59.500 12v164M78 12v164M96.500 12v164M115 12v164M133.500 12v164" stroke="#5fa9cb" stroke-width="4" opacity=".55"/><g fill="#fff" opacity=".8">${[[32, 50], [87, 40], [124, 70], [50, 100], [105, 120], [30, 146], [70, 70], [140, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6"/>`).join('')}</g><rect width="156" height="9" rx="4.500" fill="#c3cddd"/></svg>`;

// `aoIr(que, valor)` avisa a tela em volta: abrir uma atividade, a Rotina ou os personagens
async function montaMundo(j, aoIr) {
  const { cena } = j, cam = cena.cameras.main;
  const figura32 = (k, l) => j.imagem(figCasa(k), l);
  const [, bolha, bolhaAgora, moedinha, brilhoLuz, cortina, ...fundos] = await Promise.all([
    carregaMoveis(j), j.imagem('<svg viewBox="0 0 60 70"><path d="M30 69 21 54h18Z" fill="#fff"/><circle cx="30" cy="30" r="28" fill="#fff"/></svg>', 48, 56),
    j.imagem('<svg viewBox="0 0 60 70"><path d="M30 69 21 54h18Z" fill="#ffb01f"/><circle cx="30" cy="30" r="29" fill="#ffb01f"/><circle cx="30" cy="30" r="24" fill="#fff"/></svg>', 60, 70),
    j.imagem('<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="14" fill="#e09b00"/><circle cx="15" cy="14" r="12.500" fill="#ffd34d"/><text x="15" y="20" font-family="sans-serif" font-size="16" font-weight="700" text-anchor="middle" fill="#8a5a00">5</text></svg>', 20),
    j.imagem('<svg viewBox="0 0 200 200"><defs><radialGradient id="g"><stop offset="0" stop-color="#fff2b0" stop-opacity=".85"/><stop offset="1" stop-color="#fff2b0" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="100" r="100" fill="url(#g)"/></svg>', 200),
    j.imagem(svgCortina, 156, 186), ...COMODOS.map(c => j.imagem(svgComodo(c), c.l, FUNDO))]);
  if (!j.vivo) return;

  // ---------- cenário ----------
  const teto = COMODOS.map(c => cena.add.rectangle(c.x + c.l / 2, 0, c.l, 900, 0xffffff).setOrigin(.5, 1).setDepth(-3));
  const paredes = COMODOS.map((c, i) => j.poe(fundos[i], c.x, 0).setOrigin(0, 0).setDepth(-2));
  const corDoTeto = () => COMODOS.forEach((c, i) => teto[i].setFillStyle(parseInt((c.teto ? c.teto() : (PAREDES[((lugar.loja && casa().cor[c.id]) || c.cor)[0]] || PAREDES[0])[0]).slice(1), 16)));
  corDoTeto();
  let quadroDia = null;
  if (lugar.quadro) { const [svgQ, lq, aq] = svgQuadroDia(); quadroDia = j.poe(await j.imagem(svgQ, lq, aq), 178, 62).setDepth(-1); }
  const desenhos = lugar.desenhos(), figuras = {}; // nome: [svg, largura, altura]
  for (const [m, [svg, l, a]] of Object.entries(desenhos)) figuras[m] = await j.imagem(svg, l, a);
  if (!j.vivo) return;

  let escala = 1, larguraVista = 375, alvoCam = 0, camLivre = false, arrumando = false, escolhido = null, fechando = false;
  const objetos = new Map(); // nome do móvel -> { m, i, x, y, w, d, luz }
  let parados = new Uint8Array(0);
  const COLS = Math.ceil(LARGURA / CEL), LINS = Math.ceil((PE_MAX - PE_MIN) / CEL) + 1;
  const celX = x => Math.max(0, Math.min(COLS - 1, Math.round(x / CEL))), celY = y => Math.max(0, Math.min(LINS - 1, Math.round((y - PE_MIN) / CEL)));

  function profundidade(o) {
    if (TAPETES.includes(o.tipo)) return 0;
    if (PAREDE.includes(o.tipo)) return 1;
    if (!PEQUENOS.includes(o.tipo)) return o.y;
    // em cima de outro móvel: fica na frente dele
    let d = o.y;
    for (const b of objetos.values()) if (b !== o && !PEQUENOS.includes(b.tipo) && !TAPETES.includes(b.tipo) && !PAREDE.includes(b.tipo) && Math.abs(o.x - b.x) < b.w / 2 && o.y <= b.y && o.y > b.y - b.i.displayHeight) d = Math.max(d, b.y + .5);
    return d;
  }
  function poeNoMundo(m) {
    const onde = ondeFica(m); if (!onde) return null;
    const [c, x, y] = onde, f = figuras[m]; if (!f && !medida(m)) return null;
    const [, , , , w, d] = f ? [0, 0, 0, 0, desenhos[m][1], desenhos[m][3] || 12] : medida(m), sala = comodo(c); if (!sala) return null;
    const o = { m, tipo: modelo(m), i: f ? j.poe(f).setOrigin(.5, 1) : poeMovel(j, m), x: sala.x + x, y: y || CHAO + d + 1, w, d };
    o.i.setPosition(o.x, o.y); objetos.set(m, o); return o;
  }
  function refazCaminhos() {
    for (const o of objetos.values()) o.i.setDepth(profundidade(o));
    parados = new Uint8Array(COLS * LINS);
    for (const o of objetos.values()) {
      if (PEQUENOS.includes(o.tipo) || TAPETES.includes(o.tipo) || PAREDE.includes(o.tipo)) continue;
      for (let c = celX(o.x - o.w / 2 - 6); c <= celX(o.x + o.w / 2 + 6); c++) for (let l = 0; l < LINS; l++) {
        const y = PE_MIN + l * CEL; if (y > o.y - o.d - 4 && y < o.y + 7) parados[l * COLS + c] = 1;
      }
    }
  }
  // Procura em largura a partir de quem anda: acha o ponto alcançável mais perto do pedido e devolve o caminho até ele.
  function caminho(de, para) {
    const ini = celY(de.y) * COLS + celX(de.x), veio = new Int32Array(COLS * LINS).fill(-1), fila = [ini]; veio[ini] = ini;
    let melhor = ini, perto = Infinity;
    for (let k = 0; k < fila.length; k++) {
      const n = fila[k], c = n % COLS, l = n / COLS | 0, d = Math.hypot(c * CEL - para.x, (PE_MIN + l * CEL - para.y) * 1.300);
      if (d < perto && !parados[n]) { perto = d; melhor = n; }
      for (const [dc, dl] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const c2 = c + dc, l2 = l + dl, v = l2 * COLS + c2;
        if (c2 < 0 || l2 < 0 || c2 >= COLS || l2 >= LINS || veio[v] >= 0 || (parados[v] && !parados[n])) continue;
        if (dc && dl && !parados[n] && (parados[l * COLS + c2] || parados[l2 * COLS + c])) continue;
        veio[v] = n; fila.push(v);
      }
    }
    const pontos = [];
    for (let n = melhor; n !== ini; n = veio[n]) pontos.unshift({ x: n % COLS * CEL, y: PE_MIN + (n / COLS | 0) * CEL });
    // corta as quinas quando dá para ir direto
    const direto = (a, b) => { const passos = Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 6); for (let i = 1; i < passos; i++) if (parados[celY(a.y + (b.y - a.y) * i / passos) * COLS + celX(a.x + (b.x - a.x) * i / passos)]) return false; return true; };
    const curto = []; let aqui = { x: de.x, y: de.y };
    for (let i = 0; i < pontos.length;) { let k = i; while (k + 1 < pontos.length && direto(aqui, pontos[k + 1])) k++; aqui = pontos[k]; curto.push(aqui); i = k + 1; }
    return curto;
  }

  for (const m of [...Object.keys(BASE), ...(lugar.loja ? Object.keys(LOJA) : [])]) poeNoMundo(m);
  refazCaminhos();

  // ---------- quem mora aqui ----------
  const gente = [];
  for (const p of genteDaqui()) {
    const g = await poePessoa(j, lugar.traje ? lugar.traje(p) : p); if (!j.vivo) return; g.p = p;
    const [c, x, y] = ondeEsta(p), sala = comodo(c) || COMODOS[0];
    const ideal = { x: sala.x + (x || 90 + gente.length * 67 % 260), y: y || 330 + gente.length % 3 * 45 }, rota = caminho(ideal, ideal), fim = rota[rota.length - 1] || ideal;
    Object.assign(g, { x: fim.x, y: fim.y, rota: [], vel: p.t === 'bicho' ? 80 : { bebe: 90, idoso: 108 }[p.idade] || 125, espera: .5 + Math.random() * 3, depois: null, sombra: cena.add.ellipse(0, 0, g.largo * .8, 11, 0x000000, .13) });
    gente.push(g);
  }
  let eu = gente.find(g => g.p === euDaCasa()) || gente[0]; // muda quando ela vira outra pessoa (`troca`)
  // o anel no chão mostra quem ela é, quando não é ela mesma
  const anel = cena.add.ellipse(0, 0, 62, 20).setStrokeStyle(5, 0xffb01f).setDepth(1.600).setVisible(false);
  const comodoDe = x => COMODOS.find(c => x < c.x + c.l) || COMODOS[COMODOS.length - 1];
  const centraliza = g => { g.c.setPosition(g.x, g.y).setDepth(g.fundo || g.y); g.sombra.setPosition(g.x, g.y).setDepth(Math.min(1.500, g.y)).setVisible(!g.pose); };
  gente.forEach(centraliza);

  function levanta(g = eu) {
    if (g.movel) { g.movel.donos = (g.movel.donos || []).map(d => d === g ? null : d); g.movel = null; }
    if (!g.pose) return;
    for (const f of g.aoSair || []) f(); g.aoSair = [];
    for (const f of g.c.list) f.setVisible(true);
    if (g.pernas) { g.pernas.forEach(p => p.setScale(1 / j.nitidez)); g.cabeca.setAngle(0); }
    g.pose = ''; g.fundo = 0; g.x = g.volta.x; g.y = g.volta.y; g.piscou = null;
  }
  function vai(g, para, depois = null) {
    levanta(g);
    g.rota = caminho(g, para); g.depois = depois; g.anda = g.rota.length > 0;
    const longe = g.rota.reduce((s, p, i) => s + Math.hypot(p.x - (i ? g.rota[i - 1] : g).x, p.y - (i ? g.rota[i - 1] : g).y), 0);
    g.corre = longe > 420 ? 2.200 : longe > 220 ? 1.500 : 1;
    if (g === eu) camLivre = false;
    if (!g.anda && depois) { g.depois = null; depois(); }
  }

  // ---------- as coisas reagem ----------
  const aperta = o => { if (o.pulo && o.pulo.isPlaying()) return; const s = o.i.scaleX; o.pulo = j.move({ targets: o.i, scaleY: s * .9, scaleX: s * 1.050, duration: 110, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => o.i.setScale(s) }); };
  async function sobe(k, x, y, n = 3, l = 20) {
    const t = await figura32(k, l); if (!j.vivo) return;
    for (let i = 0; i < n; i++) {
      const f = j.poe(t, x + (i - (n - 1) / 2) * 20, y).setDepth(900).setAlpha(0);
      j.move({ targets: f, alpha: { from: 1, to: 0 }, y: y - 55 - i * 8, x: f.x + (i % 2 ? 8 : -8), delay: i * 260, duration: 1500, ease: 'Sine.easeOut', onComplete: () => f.destroy() });
    }
  }
  // cada móvel tem um ou mais lugares; quem está em um deles só sai se ela quiser usar e não houver outro livre
  function pegaLugar(g, o) {
    const l = LUGARES_DE[o.tipo] || [0], donos = o.donos ||= []; let i = l.findIndex((_, i) => !donos[i]);
    if (i < 0) { if (g !== eu) return null; i = 0; const d = donos[0]; levanta(d); vai(d, { x: o.x + 90, y: o.y + 40 }); }
    donos[i] = g; g.movel = o; return l[i];
  }
  const encolhe = g => g.pernas.forEach(p => { p.setAngle(0); p.scaleY = .62 / j.nitidez; });
  function senta(o, g = eu) {
    const dx = pegaLugar(g, o); if (dx === null) return false;
    g.volta = { x: g.x, y: g.y }; g.pose = 'sentada'; g.x = o.x + dx; g.y = o.y - SENTA[o.tipo] * .55; g.fundo = o.i.depth + .5;
    encolhe(g); if (g === eu) som.pula(); return true;
  }
  function sentaMesa(o, g = eu) { // atrás da mesa, de frente para ela
    const dx = pegaLugar(g, o); if (dx === null) return false;
    g.volta = { x: g.x, y: g.y }; g.pose = 'sentada'; g.x = o.x + dx; g.y = o.y - o.i.displayHeight * (g.p.idade || g.p.alt ? .56 - (alturaDe(g.p) - 118.440) * .00435 : g.p.t === 'adulto' ? .4 : .56); // quem é menor senta mais alto
    g.fundo = o.i.depth - .5;
    encolhe(g); return true;
  }
  function balanca(o, g = eu) { // o balanço do pátio: vai e vem
    if (pegaLugar(g, o) === null) return false;
    g.volta = { x: o.x, y: Math.min(PE_MAX, o.y + 14) }; g.pose = 'sentada'; g.fundo = o.i.depth + .5; encolhe(g); if (g === eu) som.pula();
    const t = { a: 0 }, vaivem = j.move({ targets: t, a: { from: -1, to: 1 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onUpdate: () => { g.x = o.x + t.a * 26; g.y = o.y - 30 - t.a * t.a * 12; } });
    g.aoSair = [() => vaivem.stop()]; return true;
  }
  function nada(o, g = eu) { // na piscina: da cintura para cima, balançando na água
    const dx = pegaLugar(g, o); if (dx === null) return false;
    g.volta = { x: g.x, y: g.y }; g.pose = 'nada'; g.x = o.x + dx; const raso = o.y - 74 + Math.abs(dx) % 3 * 14; g.y = raso + 40; g.fundo = o.i.depth + .5 + raso / 1000; let desfaz = null;
    const t = { a: 0 }, boia = j.move({ targets: t, a: { from: -1, to: 1 }, duration: 1700 + Math.random() * 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onUpdate: () => { g.x = o.x + dx + t.a * 16; g.y = raso + (g.cintura || 40) + t.a * t.a * 4; } });
    naAgua(j, g).then(f => { if (g.pose === 'nada') desfaz = f; else f(); }); g.aoSair = [() => { boia.stop(); if (desfaz) desfaz(); }]; return true;
  }
  function desce(o, g = eu) { // sobe a escada e desce pela curva do toboágua, um de cada vez
    if (g !== eu && (o.donos || [])[0]) return false; if (pegaLugar(g, o) === null) return false;
    const p = (x, y) => { [g.x, g.y] = noTobo(o, x, y); }, t = { a: 0 }; g.volta = { x: noTobo(o, 200, 0)[0], y: Math.min(PE_MAX, o.y + 14) }; g.pose = 'escada'; g.fundo = o.i.depth + .5;
    let anda = j.move({ targets: t, a: 8, duration: 2000, onUpdate: () => { const [x, y] = degrau(Math.ceil(t.a), 8); p(x, y); }, onComplete: () => {
      t.a = 0; g.pose = 'sentada'; encolhe(g); g.alegre = agora + 9; if (g === eu) som.pula();
      anda = j.move({ targets: t, a: 1, delay: 500, duration: 2000, ease: 'Sine.easeIn', onUpdate: () => { const [x, y] = naDescida(t.a); p(x, y + 14); }, onComplete: () => { if (Math.abs(g.x - eu.x) < 480) sobe('gota', g.x, g.y - 20, 4, 20); if (g === eu) { som.agua(); SOM.pronto(); } g.alegre = agora + 1.500; levanta(g); g.espera = 2; } });
    } }); g.aoSair = [() => { anda.stop(); g.alegre = 0; }]; return true;
  }
  function soCabeca(g, x, y, fundo, pose) { // deitada ou na banheira: só o rosto aparece; y é o meio dele
    g.volta = { x: g.x, y: g.y }; g.pose = pose; g.c.list.forEach(p => p.setVisible(p === g.cabeca)); g.cabeca.setAngle(0);
    g.x = x; g.y = y - g.cabeca.y + 48 * g.k; g.fundo = fundo;
  }
  function dorme(o, g = eu) {
    if (pegaLugar(g, o) === null) return false;
    soCabeca(g, o.x, o.y - o.i.displayHeight * .68, o.i.depth + .5, 'dorme'); g.olhos(true);
    const ronca = cena.time.addEvent({ delay: g === eu ? 2400 : 4200, loop: true, callback: () => sobe('sono', o.x + 34, o.y - o.i.displayHeight * .85, 1, 26) });
    g.aoSair = [() => { ronca.remove(); g.olhos(false); }];
    if (g !== eu) return true;
    som.dorme(); const noite = cena.add.rectangle(LARGURA / 2, 0, LARGURA + 800, 2000, 0x1c2250, 0).setDepth(950);
    j.move({ targets: noite, fillAlpha: .45, duration: 1200 });
    g.aoSair.push(() => j.move({ targets: noite, fillAlpha: 0, duration: 500, onComplete: () => noite.destroy() })); return true;
  }
  function toma(o, g = eu) {
    if (pegaLugar(g, o) === null) return false;
    // banho é de cortina fechada: ninguém aparece, só a espuma
    soCabeca(g, o.x, o.y - o.i.displayHeight * .72, o.i.depth + .5, 'banho'); g.cabeca.setVisible(false);
    const pano = j.poe(cortina, o.x - 78, o.y - 22).setOrigin(0, 1).setDepth(o.i.depth + .6), s = pano.scaleX; j.move({ targets: pano, scaleX: { from: s * .15, to: s }, duration: 500, ease: 'Sine.easeOut' });
    const bolhas = () => sobe('bolhas', o.x, o.y - 175, 3, 24);
    const espuma = cena.time.addEvent({ delay: g === eu ? 1500 : 3200, loop: true, callback: () => { bolhas(); if (g === eu) som.agua(); } });
    if (g === eu) som.agua(); bolhas(); g.aoSair = [() => { espuma.remove(); pano.destroy(); }]; return true;
  }
  function acende(o) {
    som.luz();
    if (o.luz) { o.luz.destroy(); o.luz = null; return; }
    // no cômodo escuro, a luz do abajur fica por cima do escuro
    o.luz = j.poe(brilhoLuz, o.x, o.y - o.i.displayHeight * .75).setDepth(vida.escuro(o.x) ? 941 : o.i.depth + .2).setAlpha(.55);
  }
  function escorrega(o) {
    const g = eu; g.volta = { x: o.x, y: Math.min(PE_MAX, o.y + 12) }; g.pose = 'sentada'; g.x = o.x; g.y = o.y - o.i.displayHeight * .72; g.fundo = o.i.depth + .5; som.pula();
    const t = j.move({ targets: g, y: o.y - 8, delay: 500, duration: 800, ease: 'Quad.easeIn', onUpdate: () => centraliza(g), onComplete: () => { g.aoSair = []; levanta(g); centraliza(g); g.alegre = agora + 1.500; SOM.pronto(); } }); g.aoSair = [() => t.stop()];
  }
  const topo = o => o.y - o.i.displayHeight;
  function reage(o) {
    const m = o.tipo;
    if (vida.reage(o)) return;
    aperta(o);
    if (m === 'balanco' && !lugar.loja) return void balanca(o);
    if (SENTA[m]) return void senta(o);
    if (m === 'cama' || m === 'beliche') return void dorme(o);
    if (m === 'banheira') return void toma(o);
    if (m === 'escorregador') return escorrega(o);
    if (['abajur', 'luz', 'luminaria', 'lareira'].includes(m)) return acende(o);
    if (m === 'relogio' || m === 'relogioparede' || m === 'despertador') return void falaHora();
    if (m === 'espelho') return aoIr('gente');
    if (m === 'radio') { som.musica(); sobe('musica', o.x, topo(o)); eu.alegre = agora + 2; return; }
    if (m === 'pato') { som.pato(); return void sobe('bolhas', o.x, topo(o), 1); }
    if (m === 'urso') { som.pula(); eu.alegre = agora + 1.500; return void sobe('coracao', o.x, topo(o)); }
    if (['monstera', 'espada', 'iuca', 'jiboia', 'flores', 'cacto', 'arvore', 'arvorona', 'arbusto', 'cerca'].includes(m)) { som.agua(); j.move({ targets: o.i, angle: { from: -4, to: 4 }, duration: 260, yoyo: true, repeat: 2, ease: 'Sine.easeInOut', onComplete: () => o.i.setAngle(0) }); return void sobe('coracao', o.x, topo(o), 1); }
    if (m === 'bola') { som.pula(); const y = o.y; o.x = Math.max(30, Math.min(LARGURA - 30, o.x + (eu.x > o.x ? -70 : 70))); j.move({ targets: o.i, x: o.x, angle: '+=180', duration: 700, ease: 'Sine.easeOut' }); j.move({ targets: o.i, y: y - 40, duration: 350, yoyo: true, ease: 'Sine.easeOut' }); return; }
    if (m === 'areia') { som.pula(); eu.alegre = agora + 1.500; return void sobe('coracao', o.x, topo(o) + 20); }
    if (['estante', 'estantebaixa', 'livros'].includes(m)) { SOM.toca(); return void sobe('livros', o.x, topo(o) + 30, 1, 34); }
    som.pula();
  }
  function naFrente(o) {
    const dali = lugar.naFrente && lugar.naFrente(o); if (dali) return dali;
    if (PEQUENOS.includes(o.tipo)) return { x: o.x, y: Math.max(o.y + 12, o.i.depth + 12) };
    // o que abre ela usa do lado, para ver dentro
    if (o.tipo === 'geladeira') return { x: o.x + 112, y: o.y + 24 }; // com a mesa também à vista
    if (lugar.abre && ABRE[o.tipo] && o.tipo !== 'escrivaninha') {
      const chao = (o.tipo === 'armario' && objetos.get('balcao')) || o, perto = eu.x < o.x ? -1 : 1, y = chao.y + 20;
      const livre = lado => { const x = o.x + lado * (o.w / 2 + 24); return x > 20 && x < LARGURA - 20 && !parados[celY(y - 24) * COLS + celX(x)]; };
      const lado = livre(perto) ? perto : livre(-perto) ? -perto : perto;
      return { x: Math.max(24, o.x + lado * (o.w / 2 + 24)), y };
    }
    return PAREDE.includes(o.tipo) ? { x: o.x, y: PE_MIN } : { x: o.x, y: o.y + 16 };
  }

  // ---------- atividades: balãozinho com o que dá para fazer e quanto vale ----------
  const baloes = [], passo = passoDaRotina(), proxima = lugar.proxima && lugar.proxima();
  for (const [id, a] of Object.entries(ATIVIDADES)) {
    const o = objetos.get(a.movel); if (!o || (a.quando && !a.quando())) continue;
    const hora = (!!passo && a.rotina.includes(passo.p)) || (!!proxima && proxima[0] === id), l = hora ? 60 : 48;
    const c = cena.add.container(0, 0, [j.poe(hora ? bolhaAgora : bolha), j.poe(await figura32(a.fig, l * .56), 0, -l * .08), j.poe(moedinha, l * .4, l * .22)]).setSize(l + 14, l + 18);
    baloes.push({ c, o, id, hora, fase: baloes.length }); if (!j.vivo) return;
  }
  if (passo && LEMBRETES[passo.p]) {
    const [m, f] = LEMBRETES[passo.p], o = objetos.get(m);
    if (o) baloes.push({ c: cena.add.container(0, 0, [j.poe(bolhaAgora), j.poe(await figura32(f, 34), 0, -5)]).setSize(74, 78), o, hora: true, fase: 9 });
  }

  // ---------- nome de quem foi tocado ----------
  let placa = null;
  function apresenta(g) {
    g.alegre = agora + 2.500; SOM.toca();
    if (g.p.t === 'bicho') sobe('coracao', g.x, g.y - g.alto, 2);
    const id = 'gente-' + g.p.id; if (Voz.tem(id)) fala(id);
    if (placa) placa.c.destroy(); placa = null;
    if (!g.p.nome) return;
    const t = j.escreve(g.p.nome, 0, 0, 20), f = cena.add.graphics(); f.fillStyle(0xfffaf0, 1).fillRoundedRect(-t.width / 2 - 10, -16, t.width + 20, 32, 12);
    placa = { g, c: cena.add.container(0, 0, [f, t]).setDepth(960), ate: agora + 3 };
  }

  // ---------- vida própria, coisas que abrem e brincadeiras (vida.js) ----------
  const vida = await poeVida({
    j, aoIr, objetos, gente, eu, vai, levanta, encolhe, senta, sentaMesa, balanca, dorme, toma, nada, desce, sobe, aperta, topo, naFrente, apresenta, comodoDe, agora: () => agora,
    troca: g => { eu = g; souQuem = g.p === elaMesma() ? '' : g.p.id; camLivre = false; aoIr('quem'); }, foca, vista: () => [cam.scrollX, cam.scrollX + larguraVista, cam.scrollY]
  });
  if (!j.vivo) return;

  // ---------- toque ----------
  const noMundo = p => ({ x: p.x / cam.zoom + cam.scrollX, y: p.y / cam.zoom + cam.scrollY });
  const dentro = (q, i, folga = 0) => { const b = i.getBounds(); return q.x > b.x - folga && q.x < b.right + folga && q.y > b.y - folga && q.y < b.bottom + folga; };
  const objetoEm = (q, lista = [...objetos.values()]) => lista.filter(o => dentro(q, o.i, PEQUENOS.includes(o.tipo) ? 8 : 0)).sort((a, b) => b.i.depth - a.i.depth)[0];
  let ini = null;
  // arrastar um personagem é o jeito principal de andar: ele caminha atrás do dedo e, solto em cima de um objeto, usa o objeto.
  // A área de pegar é maior que o desenho, e a dela vem antes das outras
  let leva = null, levou = 0; // { g, dx, dy, x, y }: quem, a distância do dedo até os pés, e o dedo na tela
  const pegavel = (g, q, fx, fy) => !['escada', 'cabine'].includes(g.pose) && Math.abs(q.x - g.x) < fx && q.y > g.y - g.alto - fy && q.y < g.y + fy;
  const quemPega = q => vida.ocupado(q) ? null : pegavel(eu, q, 46, 26) ? eu : gente.filter(g => g !== eu && pegavel(g, q, 32, 10)).sort((a, b) => b.y - a.y)[0];
  function andaComDedo() {
    if (!leva || agora < levou) return; levou = agora + .12;
    const { g } = leva, q = noMundo(leva), para = { x: Math.max(20, Math.min(LARGURA - 20, q.x + leva.dx)), y: Math.max(PE_MIN, Math.min(PE_MAX, q.y + leva.dy)) }, longe = Math.hypot(para.x - g.x, para.y - g.y);
    if (g !== eu) vida.segura(g); if (longe < 10 && !g.pose) return;
    vai(g, para); g.corre = Math.max(1, Math.min(3.200, longe / 60));
  }
  function soltou(g, q) {
    const o = objetoEm(q, [...objetos.values()].filter(o => !TAPETES.includes(o.tipo) || o.tipo === 'areia'));
    if (g !== eu) { camLivre = true; return o && vida.usa(g, o); }
    const outro = gente.find(a => a !== eu && pegavel(a, q, 24, 4)); if (outro) return vida.encontra(outro);
    if (!o) return; vida.mira(q); if (!vida.antes(o)) vai(eu, naFrente(o), () => reage(o));
  }
  cena.input.on('pointerdown', p => {
    if (ini) return;
    const q = noMundo(p); ini = { id: p.id, x: p.x, y: p.y, q, scroll: cam.scrollX, andou: false, pega: null };
    if (!arrumando) { const g = fechando ? null : quemPega(q); if (g) ini.leva = { g, dx: g.x - q.x, dy: (g.pose ? g.volta.y : g.y) - q.y, x: p.x, y: p.y }; return; }
    const alguem = gente.find(g => q.x > g.x - 24 && q.x < g.x + 24 && q.y > g.y - g.alto && q.y < g.y + 4);
    const o = alguem ? null : objetoEm(q);
    ini.pega = alguem || o || null;
    if (o) escolhe(o); else if (alguem) escolhe(null);
  });
  cena.input.on('pointermove', p => {
    if (!ini || p.id !== ini.id) return;
    if (!ini.andou && Math.hypot(p.x - ini.x, p.y - ini.y) < 12 * j.nitidez) return;
    if (ini.leva) { if (!ini.andou) { leva = ini.leva; levou = 0; som.pula(); vida.fechaRoda(); } ini.andou = true; leva.x = p.x; leva.y = p.y; return; }
    ini.andou = true;
    const q = noMundo(p), a = ini.pega;
    if (a) arrasta(a, a.x + q.x - ini.q.x, a.y + q.y - ini.q.y), ini.q = q;
    else { camLivre = true; alvoCam = prende(ini.scroll - (p.x - ini.x) / cam.zoom); cam.scrollX = alvoCam; }
  });
  const solta = p => {
    if (!ini || p.id !== ini.id) return;
    const i = ini, l = leva; ini = leva = null;
    if (l) { if (!fechando) soltou(l.g, noMundo(p)); return; }
    if (arrumando) { if (i.andou && i.pega) largou(i.pega); return; }
    if (i.andou || fechando) return;
    toque(noMundo(p));
  };
  cena.input.on('pointerup', solta); cena.input.on('pointerupoutside', solta);
  // a câmera chega perto do objeto antes de o jogo dele abrir
  let foco = null;
  function foca(o, depois) {
    if (fechando) return; fechando = true; foco = { t: 0 };
    const x0 = cam.scrollX, y0 = cam.scrollY, x = o.x, y = o.y - o.i.displayHeight * .6;
    j.move({ targets: foco, t: 1, duration: j.calmo ? 10 : 650, ease: 'Sine.easeInOut', onUpdate: () => {
      const z = escala * (1 + foco.t * .9), l = j.l / z, a = j.a / z;
      cam.setZoom(j.nitidez * z); cam.scrollX = x0 + (x - l / 2 - x0) * foco.t; cam.scrollY = y0 + (y - a / 2 - y0) * foco.t;
    }, onComplete: depois });
  }
  function toque(q) {
    acordaSom();
    if (vida.toque(q)) return;
    const b = !vida.comAlgo() && baloes.find(b => b.c.visible && Math.abs(q.x - b.c.x) < b.c.width / 2 && Math.abs(q.y - b.c.y) < b.c.height / 2 + 4);
    if (b && !b.id) { SOM.toca(); return vai(eu, naFrente(b.o), () => reage(b.o)); }
    if (b) { SOM.toca(); return vai(eu, naFrente(b.o), () => { fechando = true; aoIr('atividade', b.id); }); }
    const g = [...gente].sort((a, b) => b.y - a.y).find(g => q.x > g.x - Math.max(22, g.largo / 2) && q.x < g.x + Math.max(22, g.largo / 2) && q.y > g.y - g.alto && q.y < g.y + 4);
    if (g) { if (g === eu && eu.pose) return vai(eu, eu.volta); return vida.encontra(g); }
    if (quadroDia && dentro(q, quadroDia)) { SOM.toca(); return aoIr('rotina'); }
    const o = objetoEm(q, [...objetos.values()].filter(o => !TAPETES.includes(o.tipo) || o.tipo === 'areia'));
    if (o && vida.antes(o)) return;
    if (o) return vai(eu, naFrente(o), () => reage(o));
    som.passo(); marca(q); vai(eu, { x: q.x, y: Math.max(PE_MIN, q.y) });
  }
  function marca(q) {
    const c = cena.add.ellipse(q.x, Math.max(PE_MIN, q.y), 34, 16).setStrokeStyle(4, 0xffffff, .9).setDepth(2);
    j.move({ targets: c, scale: { from: .4, to: 1.200 }, alpha: { from: 1, to: 0 }, duration: 600, onComplete: () => c.destroy() });
  }

  // ---------- arrumar a casa ----------
  const alca = cena.add.graphics().setDepth(940);
  function escolhe(o) {
    escolhido = o; alca.clear();
    if (o) { const b = o.i.getBounds(); alca.lineStyle(4, 0xc9484c, 1).strokeRoundedRect(b.x - 5, b.y - 5, b.width + 10, b.height + 10, 10); }
    aoIr('escolheu', o ? o.m : '');
  }
  function arrasta(a, x, y) {
    a.x = Math.max(20, Math.min(LARGURA - 20, x));
    a.y = a.m && PAREDE.includes(a.tipo) ? Math.max(a.i.displayHeight * .8, Math.min(CHAO - 8, y)) : Math.max(PE_MIN, Math.min(FUNDO - 4, y));
    if (a.i && a.m) { a.i.setPosition(a.x, a.y).setDepth(profundidade(a)); if (a.luz) { a.luz.destroy(); a.luz = null; } escolhe(a); } else { a.rota = []; a.anda = false; centraliza(a); }
  }
  function guardaLugar(o) {
    const c = comodoDe(o.x); casa().moveis[o.m] = [c.id, Math.round(o.x - c.x), Math.round(o.y)]; Vila.salva();
  }
  function largou(a) { SOM.toca(); if (a.m) { guardaLugar(a); aperta(a); } refazCaminhos(); }
  const meioDaVista = () => cam.scrollX + larguraVista / 2;

  // ---------- câmera e quadros ----------
  const prende = x => larguraVista >= LARGURA ? (LARGURA - larguraVista) / 2 : Math.max(0, Math.min(LARGURA - larguraVista, x));
  j.arruma(() => {
    escala = Math.min(j.a / FUNDO, Math.max(j.l / 375, j.a / (FUNDO + 90)));
    larguraVista = j.l / escala;
    cam.setZoom(j.nitidez * escala); cam.scrollY = FUNDO - j.a / escala;
    if (!camLivre) alvoCam = prende(eu.x - larguraVista / 2);
    cam.scrollX = prende(alvoCam);
  });
  let agora = 0, pisada = 0;
  const quadro = (t, ms) => {
    const dt = Math.min(ms, 60) / 1000; agora = t / 1000; andaComDedo();
    for (const g of gente) {
      if (g.anda && !(arrumando && g !== eu)) {
        let resta = g.vel * g.corre * dt;
        while (resta > 0 && g.rota.length) {
          const p = g.rota[0], dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy);
          if (Math.abs(dx) > 2) g.vira = Math.sign(dx);
          if (d <= resta) { g.x = p.x; g.y = p.y; g.rota.shift(); resta -= d; } else { g.x += dx / d * resta; g.y += dy / d * resta; resta = 0; }
        }
        if (g === eu && agora > pisada) { pisada = agora + .34 / g.corre; som.passo(); }
        if (!g.rota.length) { g.anda = false; const f = g.depois; g.depois = null; if (f) f(); }
      } else if (g !== eu && !arrumando && !g.preso && g.alegre < agora && (g.espera -= dt) < 0) {
        vida.escolhe(g);
      }
      centraliza(g); mexePessoa(g, agora, j.calmo);
    }
    vida.quadro(dt);
    const noAnel = leva ? leva.g : eu; anel.setPosition(noAnel.x, noAnel.y).setVisible(!noAnel.pose && (!!leva || (!!souQuem && eu.p.id === souQuem)));
    if (leva || (!camLivre && !arrumando)) alvoCam = prende((leva ? leva.g : eu).x - larguraVista / 2);
    if (!foco && (!ini || !ini.andou || leva)) cam.scrollX += (alvoCam - cam.scrollX) * Math.min(1, dt * 5);
    for (const b of baloes) {
      b.c.setVisible(!arrumando && !vida.comAlgo() && !(b.o.tipo === 'mesa' && (b.o.donos || []).some(Boolean))).setPosition(b.o.x + ({ vestir: -40, mesa: 66 }[b.id] || 0), Math.max(34, topo(b.o) - 16) + (j.calmo ? 0 : Math.sin(agora * 2 + b.fase) * 3)).setDepth(945);
      if (b.hora && !j.calmo) b.c.setScale(1 + Math.sin(agora * 3) * .06);
    }
    if (placa) { placa.c.setPosition(placa.g.x, placa.g.y - placa.g.alto - 18); if (agora > placa.ate) { placa.c.destroy(); placa = null; } }
  };
  cena.events.on('update', quadro);

  // a Rotina feita de verdade aparece aqui: estrela no quadro e festa ao entrar
  const feitos = diaDaRotina().l.filter(p => p.s === 'feito').length, v = casa().visto;
  if (quadroDia && feitos > (v.dia === Vila.chaveDia() ? v.n : 0)) {
    casa().visto = { dia: Vila.chaveDia(), n: feitos }; Vila.salva();
    j.espera(700, () => { eu.alegre = agora + 3; SOM.pronto(); j.brilha(eu.x, eu.y - 70, 70, 8); j.move({ targets: quadroDia, scale: quadroDia.scale * 1.120, duration: 260, yoyo: true, repeat: 1 }); });
  }

  return {
    vaiPara(id) { const c = comodo(id); SOM.toca(); vai(eu, { x: c.x + c.l / 2, y: 345 }); },
    voltou: jogo => vida.voltou(jogo),
    sejaElaMesma: () => vida.seja(gente[0]), // a primeira é sempre ela
    ondeEstou: () => comodoDe(arrumando ? meioDaVista() : eu.x).id,
    arruma(sim) {
      arrumando = sim; vida.para(); gente.forEach(g => levanta(g)); eu.anda = false; eu.rota = []; eu.depois = null;
      if (sim) { const c = comodoDe(eu.x); alvoCam = prende(c.x + c.l / 2 - larguraVista / 2); camLivre = true; }
      else { escolhe(null); refazCaminhos(); camLivre = false; for (const g of gente) if (parados[celY(g.y) * COLS + celX(g.x)]) vai(g, g); }
    },
    // o móvel comprado ou tirado da caixa aparece no meio do que ela está vendo
    traz(m) {
      let o = objetos.get(m);
      const x = Math.max(60, Math.min(LARGURA - 60, meioDaVista())), y = PAREDE.includes(m) ? 120 : 400;
      if (!o) { const c = comodoDe(x); casa().moveis[m] = [c.id, Math.round(x - c.x), y]; o = poeNoMundo(m); } else { o.x = x; o.y = y; o.i.setPosition(x, y); guardaLugar(o); }
      refazCaminhos(); escolhe(o); aperta(o); Vila.salva();
    },
    guarda(m) { const o = objetos.get(m); if (!o) return; if (o.luz) o.luz.destroy(); o.i.destroy(); objetos.delete(m); casa().moveis[m] = 0; Vila.salva(); escolhe(null); refazCaminhos(); },
    async pinta() { const c = comodo(comodoDe(meioDaVista()).id), i = COMODOS.indexOf(c), t = await j.imagem(svgComodo(c), c.l, FUNDO); if (j.vivo) { paredes[i].setTexture(t); corDoTeto(); } },
    salvaLugares() {
      let mudou = false;
      for (const g of gente) { const q = g.pose ? g.volta : g, c = comodoDe(q.x), n = [c.id, Math.round(q.x - c.x), Math.round(q.y)]; if (String(n) !== String(ondeEsta(g.p))) { poeEm(g.p, n); mudou = true; } }
      if (mudou) Vila.salva();
    },
    game: cena.game
  };
}
