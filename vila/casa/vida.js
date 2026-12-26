// A vida do lugar: quem mora ali segue a hora do dia, os móveis abrem, a luz apaga, dá para comer e brincar junto.
// Quem monta é mundo.js; o que cada lugar tem está em dados.js e escola.js (`vida`, `abre` e `jogos`).
const DE_COMER = ['leite', 'queijo', 'maca', 'banana', 'uva', 'morango', 'suco', 'biscoito', 'paozinho', 'bolinho', 'sopa', 'melancia', 'cenoura', 'pipoca', 'sorvete', 'raspadinha', 'cocoverde', 'rosquinha', 'croissant', 'baguete', 'bolo', 'pizza', 'hamburguer', 'batata', 'cachorroquente'];
const GOSTA_DE = { gato: 'peixe', pinguim: 'peixe', cachorro: 'osso', poodle: 'osso', coelho: 'cenoura', cavalo: 'cenoura', tartaruga: 'melancia', ourico: 'maca', pato: 'paozinho', papagaio: 'uva' };
// o que a casa faz em cada passo da Rotina; sem passo na hora, vale o relógio
const FASE_DO_PASSO = {
  acordar: 'manha', dentes: 'manha', vestir: 'manha', maos: 'comer', cafe: 'comer', comer: 'comer', almoco: 'comer', lanche: 'comer', jantar: 'comer', agua: 'comer', banho: 'banho',
  escola: 'ler', licao: 'ler', brincar: 'brincar', livre: 'brincar', passear: 'brincar', arrumar: 'brincar', pijama: 'calma', historia: 'calma', dormir: 'dormir'
};
const FASE_DA_HORA = [[6, 'dormir'], [8, 'manha'], [9, 'comer'], [12, 'brincar'], [13, 'comer'], [16, 'brincar'], [17, 'comer'], [18.5, 'brincar'], [19.5, 'banho'], [20.5, 'comer'], [21, 'calma'], [24, 'dormir']];
function faseDoDia() {
  const { agora } = diaDaRotina(), d = new Date(), h = d.getHours() + d.getMinutes() / 60;
  return (agora && FASE_DO_PASSO[agora.p]) || FASE_DA_HORA.find(([ate]) => h < ate)[1];
}

// Partes que abrem, em fração do desenho do móvel: [tipo, esquerda, cima, direita, baixo, o que tem dentro]
const ABRE = {
  criado: [['gaveta', .15, .53, .85, .84, 'lanterna']],
  comoda: [['gaveta', .1, .475, .9, .67, 'meia', 'camiseta'], ['gaveta', .1, .67, .9, .865, 'calca', 'meia']],
  balcao: [['gaveta', .05, .605, .95, .76, 'talher', 'biscoito'], ['esquerda', .05, .76, .5, .99, 'panela'], ['direita', .5, .76, .95, .99, 'banana']],
  piacozinha: [['gaveta', .05, .695, .95, .815, 'talher'], ['esquerda', .05, .815, .5, .99, 'esponja'], ['direita', .5, .815, .95, .99, 'copo']],
  armario: [['esquerda', .05, .38, .5, .975, 'biscoito', 'copo'], ['direita', .5, .38, .95, .975, 'paozinho', 'bolinho']],
  pia: [['esquerda', .1, .84, .5, .99, 'sabonete'], ['direita', .5, .84, .9, .99, 'escova']],
  escrivaninha: [['gaveta', .615, .615, .94, .8, 'lapiz', 'regua'], ['gaveta', .615, .8, .94, .97, 'caderno']]
};
// a boca da torneira e o fundo da pia, também em fração
const TORNEIRA = { pia: [.5, .1, .4], piacozinha: [.5, .12, .42] };
const NA_GELADEIRA = [['leite', 42, 121], ['suco', 70, 121], ['queijo', 97, 121], ['maca', 55, 79], ['uva', 84, 79], ['morango', 42, 177], ['melancia', 70, 177], ['cenoura', 97, 177]];
const svgInterruptor = aceso => `<svg viewBox="0 0 24 34"><rect y="2" width="24" height="32" rx="6" fill="#000" opacity=".12"/><rect width="24" height="32" rx="6" fill="#fffaf0"/><rect x="7" y="6" width="10" height="20" rx="4" fill="${aceso ? '#ffd34d' : '#8d94bb'}"/><rect x="8.500" y="${aceso ? 7.500 : 16.500}" width="7" height="8" rx="3" fill="#fff"/></svg>`;

async function poeVida(m) {
  const { j, aoIr, objetos, gente, vai, levanta, encolhe, senta, sentaMesa, balanca, dorme, toma, nada, desce, sobe, aperta, topo, naFrente, apresenta, comodoDe, vista, foca, agora, troca } = m, { cena } = j;
  let eu = m.eu; // muda em `seja`
  const figura = (k, l) => j.imagem(figCasa(k), l), sorteia = l => l[Math.random() * l.length | 0], perto = x => Math.abs(x - eu.x) < 480;
  const avisa = (texto, id) => { aoIr('avisa', texto); if (id) fala(id); };
  const topoDe = o => o.i.getTopLeft();
  const [aceso, apagado, disco, balaoMesa] = await Promise.all([j.imagem(svgInterruptor(true), 24, 34), j.imagem(svgInterruptor(false), 24, 34),
    j.imagem('<svg viewBox="0 0 64 68"><circle cx="32" cy="36" r="31" fill="#000" opacity=".16"/><circle cx="32" cy="32" r="31" fill="#fff"/></svg>', 64, 68),
    j.imagem('<svg viewBox="0 0 60 70"><path d="M30 69 21 54h18Z" fill="#ffb01f"/><circle cx="30" cy="30" r="29" fill="#ffb01f"/><circle cx="30" cy="30" r="24" fill="#fff"/></svg>', 54, 63)]);
  if (lugar.abre && !cena.textures.exists('aberto')) {
    const i = new Image(); i.src = 'casa/aberto.webp?v=' + Vila.VERSAO;
    await new Promise(ok => { i.onload = i.onerror = ok; });
    if (i.width && !cena.textures.exists('aberto')) { const t = cena.textures.addImage('aberto', i); for (const [n, [, , , , , , x, y, l, a]] of Object.entries(MEDIDAS_ABERTO)) t.add(n, 0, x, y, l, a); }
  }
  if (!j.vivo) return;

  // ---------- a luz de cada cômodo ----------
  const luzes = new Map();
  for (const c of COMODOS) if (c.luz) luzes.set(c.id, {
    c, escuro: false, i: j.poe(aceso, c.x + c.luz[0], c.luz[1]).setDepth(1),
    sombra: cena.add.rectangle(c.x, FUNDO, c.l, 1500, 0x1c2250, .45).setOrigin(0, 1).setDepth(940).setVisible(false)
  });
  const escuro = x => { const l = luzes.get(comodoDe(x).id); return !!l && l.escuro; };
  function apaga(l, sim) {
    l.escuro = sim; l.sombra.setVisible(sim); l.i.setTexture(sim ? apagado : aceso).setDepth(sim ? 942 : 1);
    for (const o of objetos.values()) if (o.luz && comodoDe(o.x) === l.c) o.luz.setDepth(sim ? 941 : o.i.depth + .2);
  }

  // ---------- o que está à mão: comida, coisas de dentro dos móveis ----------
  let extras = []; // { i, faz, dono }: figuras soltas que ela pode tocar
  let ultimo = { x: 0, y: 0 };
  function some(filtro) { extras = extras.filter(e => { if (!filtro(e)) return true; e.i.destroy(); return false; }); }
  async function mostra(k, x, y, fundo, dono, l = 26) {
    const t = await figura(k, l); if (!j.vivo) return;
    const i = j.poe(t, x, y).setDepth(fundo), s = i.scale;
    j.move({ targets: i, scale: { from: s * .4, to: s }, duration: 260, ease: 'Back.easeOut' });
    const e = { i, dono, faz: () => tocaCoisa(k, e) }; extras.push(e); return e;
  }
  function tocaCoisa(k, e) {
    if (DE_COMER.includes(k)) { some(x => x === e); return pega(k); }
    som.pula(); j.move({ targets: e.i, y: e.i.y - 16, duration: 200, yoyo: true, ease: 'Sine.easeOut' });
    if (k === 'lanterna') lanterna();
  }
  let facho = null;
  async function lanterna() {
    if (facho) { facho.destroy(); facho = null; return; }
    const t = await j.imagem('<svg viewBox="0 0 200 200"><defs><radialGradient id="g"><stop offset="0" stop-color="#fff6c9" stop-opacity=".95"/><stop offset="1" stop-color="#fff2b0" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="100" r="100" fill="url(#g)"/></svg>', 200);
    if (j.vivo && !facho) facho = j.poe(t, eu.x, eu.y - 50).setDepth(941).setAlpha(.6);
  }
  async function naMao(g, k, l = 30, parte = null) {
    larga(g); g.mao = k; g.parte = parte; const t = await (parte ? j.imagem(svgComida(k, 0, parte), l) : figura(k, l)); if (!j.vivo || g.mao !== k) return;
    g.coisa = j.poe(t, g.bracos[1].x + 7, g.yB + corpoDe(g.p).braco * g.k); g.c.add(g.coisa); if (g.pose === 'dorme' || g.pose === 'banho') g.coisa.setVisible(false);
  }
  function larga(g) { if (g.coisa) g.coisa.destroy(); g.coisa = null; g.mao = ''; g.parte = null; }
  const naMesa = []; // o balão que mostra para onde levar a comida
  async function pega(k) {
    SOM.toca(); await naMao(eu, k, 34); if (!j.vivo) return;
    const cine = k === 'pipoca', alvo = cine ? 'poltrona' : objetos.get('mesa') ? 'mesa' : 'piquenique';
    for (const o of objetos.values()) if (o.tipo === alvo && (!cine || noCinema(o)) && !naMesa.length) { const f = await figura(k, 30); if (!j.vivo || !eu.mao) return; naMesa.push({ o, c: cena.add.container(o.x, topo(o) - 22, [j.poe(balaoMesa), j.poe(f, 0, -4)]).setDepth(945) }); }
    if (cine) avisa('Agora, escolha uma poltrona!'); else avisa('Agora, leve para a mesa!', 'casa/paramesa');
  }
  const semBalao = () => { while (naMesa.length) naMesa.pop().c.destroy(); };
  // come de verdade, em quatro mordidas (mordida.js); à mesa, o prato vazio fica um pouco
  function come(g, o = null) {
    const k = g.mao, i = g.coisa, parte = g.parte; if (!i) return; g.mao = ''; g.coisa = g.parte = null; if (g === eu) semBalao(); if (g.come) return i.destroy();
    const para = comeDeVerdade(j, g, k, o, i, { parte, ela: g === eu, som: () => g === eu || perto(g.x), fim: () => { g.alegre = agora() + 1.800; if (perto(g.x)) sobe('coracao', g.x, g.y - g.alto, 2); if (g === eu) SOM.pronto(); } });
    g.espera = Math.max(g.espera || 0, 13); (g.aoSair ||= []).push(para); g.paraDeComer = para;
    if (g === eu && o && !parte) chamaParaComer(o, k); return k;
  }
  // quando ela come à mesa, quem está por perto vem comer junto
  function chamaParaComer(o, k) {
    const g = gente.filter(q => q !== eu && q.p.t !== 'bicho' && !q.pose && !q.preso && !q.dorme && !q.come && Math.abs(q.x - o.x) < 700).sort((a, b) => Math.abs(a.x - o.x) - Math.abs(b.x - o.x))[0]; if (!g || !vagas(o)) return;
    larga(g); g.espera = 20; vai(g, naFrente(o), () => { if (!sentaMesa(o, g)) return; g.espera = 16; naMao(g, k, 26).then(() => { if (j.vivo && g.pose) come(g, o); }); });
  }

  // ---------- dividir a comida ----------
  const MESAS = ['mesa', 'mesaredonda', 'carteira'];
  let dividindo = false;
  const amigosPerto = () => gente.filter(q => q !== eu && q.p.t !== 'bicho' && !q.dorme && !q.preso && !q.come && (!q.pose || q.pose === 'sentada') && Math.abs(q.x - eu.x) < 520).sort((a, b) => Math.abs(a.x - eu.x) - Math.abs(b.x - eu.x)).slice(0, 3);
  // com amigos por perto, ela escolhe: comer ou dividir. Se não escolher, come
  function querComer(o = null) {
    const k = eu.mao, dela = eu.coisa, amigos = amigosPerto(); if (!k || dividindo) return; if (!amigos.length) return come(eu, o);
    semBalao(); abreRoda(eu.x, eu.y - eu.alto - 14, [{ svg: figCasa(k), nome: 'Comer', faz: () => come(eu, o) }, { svg: svgDividida(k), nome: 'Dividir', faz: () => divide(amigosPerto()) }]);
    j.espera(9500, () => { if (dela && eu.coisa === dela && !dividindo && !eu.anda && (!o || eu.movel === o)) come(eu, o); });
  }
  // quem vai receber chega perto, a comida vira partes iguais, contadas em voz alta, e ela é a última a pegar a sua
  async function divide(amigos) {
    const k = eu.mao, movel = eu.pose === 'sentada' ? eu.movel : null, naMesaDela = movel && MESAS.includes(movel.tipo), dorme = ms => new Promise(ok => j.espera(ms, ok)); if (!k || dividindo) return; if (!amigos.length) return come(eu, naMesaDela ? movel : null);
    dividindo = true; semBalao(); SOM.toca(); avisa('Um pouco para cada um!'); const meio = movel ? movel.x : eu.x, folga = movel ? movel.w / 2 : 0, y = movel ? Math.min(PE_MAX, movel.y + 8) : eu.y; let vez = 0;
    const lados = Math.abs(amigos[0].x - meio) < 1 || amigos[0].x > meio ? [1, -1, 2] : [-1, 1, -2];
    const chegam = amigos.map(g => new Promise(ok => {
      if (movel && g.movel === movel) { g.espera = 40; return ok(); } larga(g);
      const emPe = () => { const s = lados[vez++], lado = Math.sign(s); prende(g, 40); vai(g, { x: Math.max(30, Math.min(LARGURA - 30, meio + lado * ((folga ? folga + 50 : 80) + (Math.abs(s) - 1) * 64))), y }, () => { g.vira = g.x > eu.x ? -1 : 1; ok(); }); g.corre = 2.200; };
      if (!movel || vagas(movel) - amigos.filter(q => q.vemSentar).length <= 0) return emPe();
      g.vemSentar = true; prende(g, 40); vai(g, naFrente(movel), () => { g.vemSentar = false; g.preso = false; if (!(naMesaDela ? sentaMesa : senta)(movel, g)) return emPe(); g.espera = 40; ok(); }); g.corre = 2.200;
    }));
    await Promise.race([Promise.all(chegam), dorme(6000)]); if (!j.vivo) return; amigos = amigos.filter(g => gente.includes(g)); amigos.forEach(g => { g.vemSentar = false; });
    const acaba = () => { dividindo = false; for (const g of amigos) if (g.preso) g.presoAte = agora() + 11; }; if (eu.mao !== k) return acaba();
    const todos = [...amigos, eu], t = todos.length, figs = await Promise.all(todos.map((_, i) => j.imagem(svgComida(k, 0, [i, t]), 46))); if (!j.vivo) return; if (eu.mao !== k) return acaba();
    larga(eu); som.pula(); const cx = eu.x, cy = Math.max(vista()[2] + 80, eu.y - eu.alto - 26), partes = figs.map((f, i) => { const p = j.poe(f, cx + (i - (t - 1) / 2) * 8, cy).setDepth(946); j.move({ targets: p, x: cx + (i - (t - 1) / 2) * 44, duration: 420, ease: 'Back.easeOut' }); return p; });
    await dorme(750); if (!j.vivo) return;
    for (const [i, g] of todos.entries()) {
      nota(440 + i * 60, 0, .1, 'sine', .08); fala('contas/n' + (i + 1)); j.move({ targets: partes[i], x: g.x + 8, y: g.y - g.alto * .4, scale: partes[i].scale * .7, duration: 380, ease: 'Sine.easeInOut' });
      await dorme(400); if (!j.vivo) return; partes[i].destroy(); await naMao(g, k, 34, [i, t]); if (!j.vivo) return; g.alegre = agora() + 1; await dorme(380); if (!j.vivo) return;
    }
    acaba(); sobe('coracao', eu.x, eu.y - eu.alto, 3);
    todos.forEach(g => { come(g, g.pose === 'sentada' && g.movel && MESAS.includes(g.movel.tipo) ? g.movel : null); if (g !== eu && g.preso) g.presoAte = agora() + 11; });
  }

  // ---------- portas e gavetas ----------
  function fecha(o) {
    if (!o.partes) return; for (const p of o.partes) if (p) p.forEach(i => i.destroy()); o.partes = null; o.i.setVisible(true); some(e => e.dono === o);
    if (o.fechar) o.fechar.remove(); o.fechar = null;
  }
  const fechaDepois = o => { if (o.fechar) o.fechar.remove(); o.fechar = j.espera(16000, () => fecha(o)); };
  const parteEm = (o, q) => { const p = topoDe(o), l = o.i.displayWidth, a = o.i.displayHeight; return (ABRE[o.tipo] || []).findIndex(([, x, y, x2, y2]) => q.x > p.x + x * l - 3 && q.x < p.x + x2 * l + 3 && q.y > p.y + y * a - 3 && q.y < p.y + y2 * a + 5); };
  function abreParte(o, n) {
    o.partes ||= []; fechaDepois(o);
    if (o.partes[n]) { SOM.toca(); o.partes[n].forEach(i => i.destroy()); o.partes[n] = null; return some(e => e.dono === o && e.parte === n); }
    const [tipo, fx, fy, fx2, fy2, ...dentro] = ABRE[o.tipo][n], p = topoDe(o), l = o.i.displayWidth, a = o.i.displayHeight, d = o.i.depth;
    const x = p.x + fx * l, y = p.y + fy * a, w = (fx2 - fx) * l, h = (fy2 - fy) * a, f = o.i.frame, gaveta = tipo === 'gaveta';
    const vao = cena.add.rectangle(x, y, w, h, 0x4a2c1c).setOrigin(0).setDepth(d + .1);
    const frente = cena.add.image(o.i.x, o.i.y, o.i.texture.key, f.name).setOrigin(o.i.originX, o.i.originY).setScale(o.i.scaleX, o.i.scaleY).setDepth(d + .3).setCrop(fx * f.width, fy * f.height, (fx2 - fx) * f.width, (fy2 - fy) * f.height);
    nota(gaveta ? 210 : 300, 0, .08, 'triangle', .08); nota(gaveta ? 260 : 240, .07, .08, 'triangle', .06);
    if (gaveta) j.move({ targets: frente, y: o.i.y + 13, duration: 240, ease: 'Sine.easeOut' });
    else { const dobra = tipo === 'esquerda' ? x : x + w; j.move({ targets: frente, scaleX: o.i.scaleX * .2, x: dobra - (dobra - o.i.x) * .2, duration: 260, ease: 'Sine.easeOut' }); }
    o.partes[n] = [vao, frente];
    const tam = Math.min(27, gaveta ? 24 : h - 2);
    dentro.forEach((k, i) => mostra(k, x + w * (i + 1) / (dentro.length + 1), gaveta ? y + 5 : y + h / 2, d + .2, o, tam).then(e => { if (e) { e.parte = n; if (!o.partes || !o.partes[n]) some(e2 => e2 === e); } }));
  }
  function abreGeladeira(o) {
    if (o.partes) { SOM.toca(); return fecha(o); }
    if (!cena.textures.exists('aberto')) return aperta(o);
    const p = topoDe(o), d = o.i.depth; nota(300, 0, .1, 'triangle', .08); nota(420, .1, .2, 'sine', .05);
    o.partes = [[cena.add.image(p.x, p.y, 'aberto', 'geladeira').setOrigin(0).setScale(.5).setDepth(d + .1)]]; o.i.setVisible(false); fechaDepois(o);
    NA_GELADEIRA.forEach(([k, x, y]) => mostra(k, p.x + x, p.y + y, d + .2, o));
    avisa('O que você quer comer?', 'casa/comer');
  }
  // depois da descarga, a pia chama; lavar as mãos é sempre uma festa de bolhas
  function chamaPia() {
    const o = objetos.get('pia'); if (!o || naMesa.length) return;
    figura('sabonete', 30).then(f => { if (j.vivo && !naMesa.length) naMesa.push({ o, c: cena.add.container(o.x, topo(o) - 22, [j.poe(balaoMesa), j.poe(f, 0, -4)]).setDepth(946) }); });
    avisa('Lave as mãos', 'casa/maos');
  }
  function lavaMaos(o) {
    semBalao(); agua(o); [400, 900, 1400].forEach(ms => j.espera(ms, () => sobe('bolhas', o.x, o.y - 60, 3, 26)));
    j.espera(2300, () => { eu.alegre = agora() + 2; SOM.pronto(); j.brilha(eu.x, eu.y - 60, 60, 7); });
  }
  function agua(o, quieta = false) {
    if (o.jato) return; const p = topoDe(o), [x, y, y2] = TORNEIRA[o.tipo], a = o.i.displayHeight;
    o.jato = cena.add.rectangle(p.x + x * o.i.displayWidth, p.y + y * a + 8, 6, (y2 - y) * a, 0x9fdcf7, .95).setOrigin(.5, 0).setDepth(o.i.depth + .3); if (!quieta) som.agua(); sobe('bolhas', o.x, p.y + y2 * a, 3, 22);
    if (!quieta) j.espera(700, som.agua); j.espera(2200, () => { o.jato.destroy(); o.jato = null; });
  }
  // o fogão só liga com um adulto do lado; sem adulto na casa, ele não liga
  function vapor(x, y) { for (let i = 0; i < 4; i++) { const c = cena.add.circle(x + (i - 1.500) * 9, y, 7, 0xffffff, .7).setDepth(901); j.move({ targets: c, y: y - 46, scale: 1.800, alpha: 0, delay: i * 260, duration: 1300, onComplete: () => c.destroy() }); } }
  function fogao() {
    const o = [...objetos.values()].find(o => o.tipo === 'fogao'), a = eu.p.t === 'adulto' ? eu : gente.filter(g => g.p.t === 'adulto').sort((a, b) => Math.abs(a.x - o.x) - Math.abs(b.x - o.x))[0];
    if (o.partes || o.cozinha) return; avisa('O fogão é só com um adulto', 'casa/fogao');
    if (!a) return aperta(o);
    o.cozinha = true; if (a !== eu) { prende(a, 40); vai(eu, { x: o.x - 100, y: o.y + 40 }, () => { eu.vira = 1; }); }
    a.chamado = o; vai(a, { x: o.x + 26, y: o.y + 18 }, () => {
      a.chamado = null;
      const pan = [...objetos.values()].find(p => p.tipo === 'panela' && Math.abs(p.x - o.x) < 70), x = pan ? pan.x : o.x, y = pan ? topo(pan) : topo(o) + 20;
      vapor(x, y); nota(180, 0, .5, 'triangle', .03); j.espera(1500, () => vapor(x, y));
      j.espera(3000, () => {
        o.cozinha = false; if (a.preso || a === eu) { a.alegre = agora() + 2; a.presoAte = agora() + 3; }
        if (!cena.textures.exists('aberto') || o.partes) return;
        const p = topoDe(o), d = o.i.depth; SOM.pronto(); if (a !== eu || !a.anda) vai(a, { x: o.x + 96, y: o.y + 34 });
        o.partes = [[cena.add.image(p.x, p.y, 'aberto', 'fogao').setOrigin(0).setScale(.5).setDepth(d + .1)]]; o.i.setVisible(false); fechaDepois(o);
        mostra('bolinho', o.x, p.y + 122, d + .6, o, 34); mostra('sopa', x, y - 4, d + 3, o, 34); avisa('O que você quer comer?', 'casa/comer');
      });
    });
  }
  // piscina só com um adulto: o mais perto vem junto e entra na água; o salva-vidas fica na borda, olhando
  let disseAdulto = -99;
  function comAdulto(o, depois) {
    if (eu.p.t === 'adulto') return depois(); // ela é o adulto agora
    const l = gente.filter(g => g.p.t === 'adulto').sort((a, b) => (a.p.id === 'salvavidas') - (b.p.id === 'salvavidas') || Math.abs(a.x - o.x) - Math.abs(b.x - o.x)), a = l[0], piscina = o.tipo === 'piscina', x = o.x + (piscina ? (eu.x > o.x ? -60 : 60) : 125);
    avisa('Na água, sempre com um adulto', agora() - disseAdulto > 60 ? 'parque/adulto' : ''); disseAdulto = agora(); if (!a) return aperta(o);
    if (a.movel === o || (!a.pose && !a.anda && Math.hypot(a.x - x, a.y - o.y) < 60)) { if (!a.pose) prende(a, 14); return depois(); } if (o.chamando) return; o.chamando = true; larga(a); prende(a, 40); a.chamado = o; eu.vira = Math.sign(a.x - eu.x) || 1;
    vai(a, { x, y: o.y + 16 }, () => { o.chamando = false; a.chamado = null; if (!a.preso) return; if (!piscina || a.p.id === 'salvavidas') a.presoAte = agora() + 14; else { solta(a); nada(o, a); a.espera = 25; } if (!eu.anda && !eu.pose && Math.abs(eu.x - o.x) < o.w / 2 + 70) depois(); });
    a.corre = 2.200;
  }
  // o que os objetos de cada lugar podem usar (`reage` e `usos`, em MUNDO)
  const kitDoLugar = () => ({ aperta, sobe, avisa, topo, ultimo, eu, agora, oferece, naMao, pega, querComer, abreRoda, comAdulto, aoIr, nada, desce, levanta, senta, vai, naFrente, objetos, j });
  // o que deve acontecer antes de ela andar até o objeto
  function antes(o) { if (!['fogao', 'panela', 'coifa'].includes(o.tipo)) return false; fogao(); return true; }

  // ---------- escolhas em volta de alguém ou de um objeto ----------
  let roda = null;
  function fechaRoda() { if (!roda) return; roda.c.destroy(); if (roda.g) solta(roda.g); roda = null; }
  async function abreRoda(x, y, opcoes, g = null) {
    fechaRoda(); if (!opcoes.length) return; const minha = roda = { c: cena.add.container(0, 0).setDepth(970), g, ate: agora() + 9, op: [] };
    const figs = await Promise.all(opcoes.map(o => j.imagem(o.svg || figCasa(o.fig), 38))); if (!j.vivo || roda !== minha) return;
    const passo = 74, l = passo * opcoes.length, [v1, v2, v3] = vista(), x0 = Math.max(v1 + l / 2 + 4, Math.min(v2 - l / 2 - 4, x)), y0 = Math.max(v3 + 92, y - 46);
    opcoes.forEach((o, i) => {
      const t = j.escreve(o.nome, 0, 43, 15), f = cena.add.graphics(); f.fillStyle(0xfffaf0, 1).fillRoundedRect(-t.width / 2 - 6, 33, t.width + 12, 20, 9);
      const b = cena.add.container(x0 + (i - (opcoes.length - 1) / 2) * passo, y0, [j.poe(disco, 0, 2), j.poe(figs[i], 0, -1), f, t]).setScale(.3); minha.c.add(b);
      j.move({ targets: b, scale: 1, delay: i * 70, duration: 240, ease: 'Back.easeOut' }); minha.op.push({ b, faz: o.faz });
    });
  }
  // quem foi chamado e parou no caminho libera o objeto
  const dispensa = g => { if (g.chamado) g.chamado.chamando = g.chamado.cozinha = false; g.chamado = null; };
  const prende = (g, s = 10) => { dispensa(g); g.preso = true; g.presoAte = agora() + s; g.rota = []; g.anda = false; g.depois = null; };
  const solta = g => { g.preso = false; g.espera = Math.max(g.espera, 2); };

  // os jogos que nascem do objeto (JOGOS_DO_MUNDO, em dados.js)
  function oferece(o) {
    const op = (JOGOS_DO_MUNDO[o.tipo] || []).map(jogoDoMundo).filter(Boolean).map(a => ({ svg: a.svg, nome: a.nome, faz: () => { SOM.toca(); foca(o, () => aoIr('jogo', a.id)); } }));
    if (op.length) abreRoda(o.x, Math.min(topo(o) - 8, eu.pose ? eu.y - eu.alto - 12 : 999), op);
    return op.length > 0;
  }

  // ---------- junto com os outros ----------
  const comGesto = (g, t, s, lado = 1) => { g.gesto = { t, lado, ate: agora() + s }; };
  function abraca(g) {
    SOM.toca(); if (!g.pose && g.p.t !== 'bicho') { const lado = Math.sign(g.x - eu.x) || 1; prende(g, 3.500); comGesto(eu, 'abraco', 2.600, lado); comGesto(g, 'abraco', 2.600, -lado); j.move({ targets: eu, x: g.x - lado * 38, y: g.y + 1, duration: 300 }); }
    nota(523, .2, .25, 'sine', .07); nota(659, .4, .35, 'sine', .07); sobe('coracao', (g.x + eu.x) / 2, g.y - g.alto, 3);
  }
  function danca() {
    som.musica(); j.espera(1900, som.musica); const c = comodoDe(eu.x);
    for (const g of gente) if (comodoDe(g.x) === c && !g.dorme && g.pose !== 'banho' && (!g.pose || g === eu || !g.mao)) { levanta(g); if (g !== eu) prende(g, 4.500); comGesto(g, 'danca', 4, 1); }
    sobe('musica', eu.x, eu.y - eu.alto, 3);
  }
  async function joga(g) {
    SOM.toca(); const t = await figura('bola', 28); if (!j.vivo) return;
    const b = j.poe(t).setDepth(935), bicho = g.p.t === 'bicho', v = { t: 0 }, lado = Math.sign(g.x - eu.x) || 1; prende(g, 14);
    const lanca = (de, para, ms, alto, fim) => j.move({ targets: v, t: { from: 0, to: 1 }, duration: ms, onStart: () => som.pula(), onUpdate: () => b.setPosition(de.x + (para.x - de.x) * v.t, de.y + (para.y - de.y) * v.t - Math.sin(v.t * Math.PI) * alto).setAngle(v.t * 360), onComplete: fim });
    const mao = p => ({ x: p.x, y: p.y - p.alto * .55 });
    if (bicho) {
      const cai = { x: Math.max(40, Math.min(LARGURA - 40, eu.x + lado * 170)), y: Math.max(PE_MIN + 10, Math.min(PE_MAX, eu.y + 10)) }; let n = 0;
      const vez = () => lanca(mao(eu), cai, 800, 60, () => { vai(g, cai, () => { b.setVisible(false); vai(g, { x: eu.x + lado * 44, y: eu.y }, () => { b.setVisible(true).setPosition(g.x, g.y - 8); sobe('coracao', g.x, g.y - g.alto, 1); eu.alegre = agora() + 1; if (++n < 2) j.espera(500, vez); else j.espera(700, () => { b.destroy(); solta(g); }); }); g.corre = 2.200; }); g.corre = 2.200; }); vez();
    } else {
      let n = 0; const vez = () => { const [a, c] = n % 2 ? [g, eu] : [eu, g]; lanca(mao(a), mao(c), 750, 70, () => { c.alegre = agora() + .6; if (++n < 6) j.espera(180, vez); else { b.destroy(); eu.alegre = g.alegre = agora() + 1.500; solta(g); } }); };
      eu.vira = lado; vez();
    }
  }
  async function daComida(g, k) {
    if (g.p.t !== 'bicho') { g.alegre = agora() + 1; await naMao(g, k); if (!j.vivo) return; prende(g, 12); return come(g); }
    const lado = Math.sign(g.x - eu.x) || 1, t = await figura(k, 26); if (!j.vivo) return;
    prende(g, 6); const i = j.poe(t, g.x - lado * 22, g.y + 2).setDepth(g.y + 3); g.vira = -lado; som.pula();
    const fases = await Promise.all([1, 2, 3].map(n => j.imagem(svgComida(k, n), 26))); if (!j.vivo) return;
    [1, 2, 3].forEach(n => j.espera(n * 750, () => { if (!i.active) return; nota(240 + n * 30, 0, .05, 'triangle', .06); i.setTexture(fases[n - 1]); g.i.setScale(g.i.scaleX, g.i.scaleX * .9); j.espera(150, () => g.i.setScale(g.i.scaleX)); }));
    j.espera(3000, () => { i.destroy(); sobe('coracao', g.x, g.y - g.alto, 3); });
  }
  // bicho só come a comida dele: com a de gente, vira o rosto com carinho e mostra do que gosta. A dela continua na mão
  const comidaDele = g => GOSTA_DE[g.p.bicho] || 'maca';
  function soDeGente(g) {
    const lado = Math.sign(g.x - eu.x) || 1; prende(g, 4); g.vira = lado; SOM.toca(); avisa('Bicho come a comida dele'); sobe('coracao', g.x, g.y - g.alto, 1);
    j.espera(900, () => sobe(comidaDele(g), g.x, g.y - g.alto, 1, 30)); j.espera(2200, () => { if (g.preso) g.vira = -lado; });
  }
  // quem vai embora sai do lugar, mas continua guardado em Personagens, do mesmo jeito
  const tchauDe = g => g.p === elaMesma() ? null : ({ fig: 'mao', nome: 'Tchau', faz: () => tchau(g) });
  function tchau(g) {
    SOM.toca(); tiraDaqui(g.p); Vila.salva(); g.alegre = agora() + 1.200; eu.alegre = agora() + 1.200; prende(g, 60); avisa('Tchau! Até logo!');
    j.espera(1100, () => {
      const p = objetos.get('porta'), lado = Math.sign(g.x - eu.x) || 1;
      vai(g, p ? naFrente(p) : { x: g.x + lado * 420, y: g.y }, () => j.move({ targets: [g.c, g.sombra], alpha: 0, duration: 400, onComplete: () => { levanta(g); larga(g); g.c.setVisible(false); const i = gente.indexOf(g); if (i > 0) gente.splice(i, 1); } })); g.corre = 2.200;
    });
  }
  // ela passa a ser outra pessoa: anda, come, brinca e faz as atividades com ela. Quem ela era volta a viver sozinha
  const serDe = g => ({ svg: `<svg viewBox="36 10 192 192" fill="none">${svgCabeca(g.p)}</svg>`, nome: g.p === elaMesma() ? 'Ser eu' : nomeCurto(g.p) && nomeCurto(g.p).length < 8 ? 'Ser ' + nomeCurto(g.p) : 'Trocar', faz: () => seja(g) });
  function seja(g) {
    if (g === eu || dividindo || !gente.includes(g) || g.p.t === 'bicho') return;
    fechaRoda(); const era = eu; if (era.mao) come(era); semBalao(); dispensa(era); era.rota = []; era.anda = false; era.depois = null; if (!era.come) levanta(era); era.espera = Math.max(era.espera || 0, 3);
    dispensa(g); g.rota = []; g.anda = false; g.depois = null; g.preso = false; g.gesto = null; g.c.setAngle(0); if (!g.come) levanta(g); g.dorme = g.cochila = false; if (g.mao && !DE_COMER.includes(g.mao)) larga(g);
    eu = g; troca(g); apresenta(g); som.pula(); sobe('estrela', g.x, g.y - g.alto, 3); const nome = nomeCurto(g.p); avisa(g.p === elaMesma() ? 'Você voltou a ser você!' : nome ? `Agora você é ${nome}!` : 'Agora, passeie por aí!');
  }
  // um personagem que ela arrastou e soltou em cima de um móvel usa o móvel
  function usa(g, o) {
    const t = o.tipo; if (g.p.t === 'bicho' || !vagas(o) || (['piscina', 'toboagua'].includes(t) && g.p === elaMesma() && !prontaParaAgua())) return;
    const doLugar = lugar.usos && lugar.usos[t], f = doLugar ? (o, g) => doLugar(o, g, kitDoLugar()) : MESAS.includes(t) ? sentaMesa : t === 'balanco' && !lugar.loja ? balanca : SENTA[t] ? senta : { cama: dorme, beliche: dorme, banheira: toma, piscina: nada, toboagua: desce }[t]; if (!f) return;
    prende(g, 14); vai(g, naFrente(o), () => { if (!f(o, g)) return; g.espera = 14; if (f === dorme) { g.dorme = true; (g.aoSair ||= []).push(() => { g.dorme = false; }); } });
  }
  function encontra(g) {
    fechaRoda(); if (dividindo) return;
    if (g === eu && eu.mao) { SOM.toca(); return querComer(); }
    if (g === eu) { apresenta(eu); return abreRoda(eu.x, eu.y - eu.alto - 34, [{ fig: 'musica', nome: 'Dançar', faz: danca }, ...(eu.p === elaMesma() ? [] : [serDe(gente[0])])]); }
    const bicho = g.p.t === 'bicho'; if (!g.pose) prende(g);
    const lado = eu.x < g.x ? -1 : 1, base = g.pose ? g.volta : g;
    vai(eu, { x: base.x + lado * (Math.min(70, g.largo) / 2 + 26), y: base.y }, () => {
      if (!g.pose) { g.vira = lado; prende(g); } eu.vira = -lado;
      if (eu.mao) { // dividir com quem ela tocou, ou dar tudo
        if (bicho && eu.mao !== comidaDele(g)) return soDeGente(g);
        const k = eu.mao, da = () => { if (eu.mao !== k) return; larga(eu); semBalao(); daComida(g, k); }; if (bicho || g.dorme || !DE_COMER.includes(k)) return da();
        return abreRoda(g.x, Math.min(g.y - g.alto, eu.y - eu.alto) - 20, [{ svg: svgDividida(k), nome: 'Dividir', faz: () => divide([g]) }, { svg: figCasa(k), nome: 'Dar tudo', faz: da }], g.pose ? null : g);
      }
      if (!g.dorme) apresenta(g); else { SOM.toca(); if (perto(g.x)) sobe('sono', g.x, g.y - g.alto, 1, 26); }
      const op = g.dorme ? [{ fig: 'coracao', nome: 'Carinho', faz: () => abraca(g) }, { fig: 'sol', nome: 'Acordar', faz: () => { g.acordado = agora() + 180; levanta(g); g.alegre = agora() + 2; SOM.pronto(); prende(g, 3); } }]
        : bicho ? [{ fig: 'coracao', nome: 'Carinho', faz: () => { abraca(g); prende(g, 2); g.i.setAngle(8); } }, { fig: comidaDele(g), nome: 'Comida', faz: () => daComida(g, comidaDele(g)) }, { fig: 'bola', nome: 'Bola', faz: () => joga(g) }, tchauDe(g)]
          : g.pose ? [serDe(g), { fig: 'abraco', nome: 'Abraço', faz: () => abraca(g) }, { fig: 'musica', nome: 'Dançar', faz: danca }, tchauDe(g)]
            : [serDe(g), { fig: 'abraco', nome: 'Abraço', faz: () => abraca(g) }, { fig: 'bola', nome: 'Bola', faz: () => joga(g) }, tchauDe(g)];
      abreRoda(g.x, Math.min(g.y - g.alto, eu.y - eu.alto) - 20, op.filter(Boolean), g.pose ? null : g);
    });
  }

  // ---------- quem mora aqui decide o que fazer ----------
  let fase = faseDoDia(), olhou = 0;
  const vagas = o => (LUGARES_DE[o.tipo] || [0]).length - (o.donos || []).filter(Boolean).length;
  const emCasa = (g, f, x = g.x, y = g.y - g.alto, n = 1, l = 24) => { if (perto(x)) sobe(f, x, y, n, l); };
  function noChao(g) { g.volta = { x: g.x, y: g.y }; g.pose = 'sentada'; g.y += 8; encolhe(g); }
  function passeia(g) { vai(g, { x: g.x + (Math.random() - .5) * 340, y: PE_MIN + 20 + Math.random() * (PE_MAX - PE_MIN - 30) }); g.espera = 2 + Math.random() * 5; return true; }
  // `item` é um texto curto: 'o que fazer:em que móvel:com que figura'
  function tenta(g, item) {
    const [que, tipo, fig] = item.split(':'), demora = s => { g.espera = s + Math.random() * s; };
    if ((que === 'nada' || que === 'desce') && g.p === elaMesma() && !prontaParaAgua()) return false; // vivendo sozinha, também só entra na água pronta
    if (que === 'desce' && g.p.idade === 'bebe') return false;
    if (que === 'passeia') return passeia(g);
    if (que === 'visita') {
      const q = sorteia(gente.filter(q => q !== g && !q.pose && !q.anda && !q.preso && !q.gesto)); if (!q) return false; const lado = g.x < q.x ? -1 : 1;
      vai(g, { x: q.x + lado * 50, y: q.y }, () => { g.vira = -lado; demora(4); if (Math.hypot(q.x - g.x, q.y - g.y) > 90) return; q.vira = lado; g.alegre = agora() + 1.300; if (q !== eu && !q.pose) { q.alegre = agora() + 1.300; q.espera = Math.max(q.espera, 3); } emCasa(g, 'coracao', (g.x + q.x) / 2); }); return true;
    }
    if (que === 'banheiro') { // quem dá a descarga vai direto para a pia
      const v = objetos.get('vaso'), p = objetos.get('pia'); if (!v || !p || p.jato) return false;
      vai(g, { x: v.x, y: v.y + 20 }, () => { emCasa(g, 'gota', v.x, topo(v) + 50, 2, 16); g.espera = 99; j.espera(1200, () => {
        if (g === eu || g.preso || g.pose || g.anda) { g.espera = 2; return; }
        vai(g, { x: p.x + 40, y: p.y + 18 }, () => { if (perto(p.x)) agua(p, true); emCasa(g, 'bolhas', p.x, p.y - 60, 3, 24); g.espera = 4; j.espera(2300, () => { g.alegre = agora() + 1.300; }); });
      }); }); return true;
    }
    if (que === 'chao' && !tipo) { noChao(g); demora(9); return true; }
    const o = sorteia([...objetos.values()].filter(o => o.tipo === tipo && (['perto', 'chao'].includes(que) || vagas(o) > 0))); if (!o) return false;
    if (que === 'perto') {
      const p = naFrente(o); vai(g, { x: p.x + (Math.random() - .5) * 50, y: p.y + Math.random() * 14 }, () => { demora(4); g.vira = o.x > g.x ? 1 : -1; if (fig) { emCasa(g, fig); if (lugar.produtos) naMao(g, fig, 24); else if (DE_COMER.includes(fig)) naMao(g, fig).then(() => j.vivo && come(g)); } }); return true;
    }
    if (que === 'atras') { vai(g, { x: o.x - 20 + (Math.random() - .5) * 40, y: o.y - o.d - 16 }, () => { demora(6); if (fig) emCasa(g, fig); }); return true; }
    if (que === 'chao') { vai(g, { x: o.x + (Math.random() - .5) * o.w * .8, y: Math.min(PE_MAX - 8, o.y - Math.random() * 40) }, () => { noChao(g); demora(9); if (fig) naMao(g, fig, 24); }); return true; }
    vai(g, naFrente(o), () => {
      const f = { senta, cochila: senta, mesa: sentaMesa, balanca, dorme, banho: toma, nada, desce }[que] || ((o, g) => lugar.usos[que](o, g, kitDoLugar()));
      if (!f(o, g)) { g.espera = 1; return; }
      demora(que === 'banho' ? 12 : 9); g.aoSair ||= [];
      if (que === 'cochila') cochila(g); if (que === 'dorme') { g.dorme = true; g.aoSair.push(() => { g.dorme = false; }); }
      if (fig) naMao(g, fig, 26).then(() => { if (!j.vivo || !g.pose) return; if (DE_COMER.includes(fig)) come(g, que === 'mesa' ? o : null); });
    });
    return true;
  }
  function cochila(g) { g.dorme = g.cochila = true; (g.aoSair ||= []).push(() => { g.dorme = g.cochila = false; }); }
  function escolhe(g) {
    const f = g.acordado > agora() ? 'brincar' : fase;
    if (g.dorme && f === 'dormir') { g.espera = 14; if (g.cochila || g.p.t === 'bicho') emCasa(g, 'sono', g.x + 14, g.y - g.alto, 1, 22); return; }
    if (g.p.t === 'bicho') return bicho(g, f);
    if (g.come) { g.espera = 2; return; } larga(g); levanta(g); g.espera = 3;
    const v = lugar.vida, l = [...(v[g.p.id] || (g.p.t === 'adulto' && v.adulto) || v[f] || v.sempre)];
    if (f !== 'dormir') l.sort(() => Math.random() - .5);
    for (const item of l) if (tenta(g, item)) return;
    if (f === 'dormir') { noChao(g); cochila(g); g.espera = 10; } else passeia(g);
  }
  function bicho(g, f) {
    g.dorme = false; g.espera = 3 + Math.random() * 5;
    const tapete = sorteia([...objetos.values()].filter(o => TAPETES.includes(o.tipo) && o.tipo !== 'capacho')), r = Math.random();
    if (f === 'dormir' || r < .15) { const p = tapete ? { x: tapete.x + (Math.random() - .5) * tapete.w * .6, y: Math.min(PE_MAX, tapete.y - 8) } : g; return vai(g, p, () => { g.dorme = f === 'dormir'; g.espera = 12; emCasa(g, 'sono', g.x + 12, g.y - g.alto, 1, 22); }); }
    if (r < .5 && comodoDe(eu.x) === comodoDe(g.x) && !eu.pose) return vai(g, { x: eu.x + (g.x < eu.x ? -46 : 46), y: Math.min(PE_MAX, eu.y + 8) });
    if (r < .7 && tenta(g, 'visita')) return;
    passeia(g);
  }

  // ---------- a sala de cinema ----------
  const noCinema = o => comodoDe(o.x).id === 'cinema';
  // ela senta, a luz apaga e o telão abre os filmes liberados. Pipoca e filme não rendem moedas (termos do YouTube)
  function sessao(o) {
    const telao = objetos.get('telao'), estado = estadoDoCinema(), lugarDela = o || [...objetos.values()].find(p => p.tipo === 'poltrona' && noCinema(p) && vagas(p) > 0) || objetos.get('poltrona2');
    if (estado !== 'aberto') { if (estado === 'amanha') avisa('O cinema abre amanhã!', 'cinema/amanha'); else avisa('O cinema está fechado'); return outraCoisa(); }
    vai(eu, naFrente(lugarDela), () => {
      if (!senta(lugarDela)) return; semBalao(); const l = luzes.get('cinema');
      j.espera(500, () => { if (!eu.pose) return; som.luz(); apaga(l, true); telao.i.setDepth(941); });
      j.espera(1500, () => { if (eu.pose) foca(telao, () => aoIr('jogo', 'cinema')); });
    });
  }
  // depois do filme, ou com o cinema fechado, a casa oferece outra coisa para fazer
  function outraCoisa() {
    const op = ['pintar', 'jardim'].map(jogoDoMundo).filter(Boolean).map(a => ({ svg: a.svg, nome: a.nome, faz: () => { SOM.toca(); aoIr('jogo', a.id); } }));
    abreRoda(eu.x, eu.y - eu.alto - 30, [...op, { fig: 'musica', nome: 'Dançar', faz: danca }]);
  }
  function pipoqueira(o) {
    aperta(o); for (let i = 0; i < 9; i++) j.espera(i * 130, () => { nota(500 + Math.random() * 400, 0, .04, 'triangle', .06); sobe('pipoca', o.x + (Math.random() - .5) * 40, topo(o) + 60, 1, 16); });
    j.espera(1300, () => pega('pipoca'));
  }

  // ---------- os objetos ----------
  function reage(o) {
    const t = o.tipo; if (o.i.visible === false && !o.partes) return true;
    if (lugar.reage && lugar.reage(o, kitDoLugar())) return true;
    if (t === 'porta') { nota(660, 0, .25, 'sine', .09); nota(523, .28, .35, 'sine', .09); aperta(o); j.espera(700, () => aoIr('gente')); return true; } // quem vem e quem vai
    if (t === 'telao') { sessao(); return true; }
    if (t === 'pipoqueira') { pipoqueira(o); return true; }
    if (t === 'poltrona' && noCinema(o) && eu.mao === 'pipoca' && estadoDoCinema() === 'aberto') { sessao(o); return true; }
    if (eu.mao && !dividindo && (SENTA[t] || MESAS.includes(t))) {
      const m = t === 'mesa' || t === 'mesaredonda' || t === 'carteira' ? o : null; if (m ? sentaMesa(o) : senta(o)) querComer(m); return true;
    }
    if (t === 'geladeira') { if (eu.mao) { larga(eu); semBalao(); } abreGeladeira(o); return true; }
    if (ABRE[t]) {
      const n = parteEm(o, ultimo); if (n >= 0) { abreParte(o, n); return true; }
      if (t === 'pia') { lavaMaos(o); return true; }
      if (TORNEIRA[t]) { agua(o); return true; }
      if (t !== 'escrivaninha') { const k = (o.partes || []).findIndex(p => !p), i = o.partes ? (k < 0 && o.partes.length < ABRE[t].length ? o.partes.length : k) : 0; if (i < 0) fecha(o); else abreParte(o, i); return true; }
    }
    if (['escrivaninha', 'carteira', 'mesa', 'mesaredonda', 'mesaprof'].includes(t)) { som.pula(); if (t !== 'mesaprof') sentaMesa(o); oferece(o); return true; }
    if (t === 'torradeira') { nota(700, 0, .06, 'square', .04); aperta(o); some(e => e.dono === o); mostra('paozinho', o.x, topo(o) - 6, o.i.depth + .5, o, 32); j.espera(12000, () => some(e => e.dono === o)); return true; }
    if (t === 'vaso') { aperta(o); [520, 430, 350, 280, 230].forEach((f, i) => nota(f, i * .13, .25, 'sine', .06)); sobe('gota', o.x, topo(o) + 50, 3, 18); j.espera(900, chamaPia); return true; }
    if (t === 'caixa') { aperta(o); SOM.toca(); ['bola', 'robo', 'boneca', 'ioio'].forEach((k, i) => j.espera(i * 170, () => sobe(k, o.x + (i - 1.500) * 26, topo(o) + 20, 1, 30))); oferece(o); return true; }
    if (t === 'telefone') { nota(880, 0, .1, 'sine', .07); nota(700, .12, .1, 'sine', .07); nota(880, .24, .1, 'sine', .07); aperta(o); oferece(o); return true; }
    oferece(o); return false;
  }

  for (const l of luzes.values()) if (lugar.vida.dormir && fase === 'dormir' && l.c !== comodoDe(eu.x)) apaga(l, true);
  // o que ela trouxe de uma atividade já vem na mão
  const trouxe = lugar.traz && lugar.traz(); if (trouxe) j.espera(500, () => pega(trouxe));
  // ao entrar, cada um já está no meio de alguma coisa: ninguém espera parado
  gente.forEach((g, i) => { if (g !== eu) g.espera = .3 + i * .35; });

  return {
    escuro, reage, antes, voltou: jogo => { if (jogo === 'cinema') j.espera(900, outraCoisa); }, encontra, seja, usa, fechaRoda, escolhe, mira: q => { ultimo = q; },
    segura: g => { dispensa(g); g.preso = true; g.presoAte = agora() + 3; },
    // o dedo está em uma opção da roda, ou a comida está sendo dividida: não é hora de arrastar ninguém
    ocupado: q => dividindo || !!(roda && roda.op.some(o => Math.abs(q.x - o.b.x) < 37 && q.y > o.b.y - 36 && q.y < o.b.y + 56)), comAlgo: () => !!eu.mao || dividindo,
    toque(q) {
      ultimo = q;
      if (roda) { const o = roda.op.find(o => Math.abs(q.x - o.b.x) < 37 && q.y > o.b.y - 36 && q.y < o.b.y + 56); fechaRoda(); if (o) { o.faz(); return true; } }
      const e = extras.filter(e => Math.hypot(q.x - e.i.x, q.y - e.i.y) < 26).sort((a, b) => Math.hypot(q.x - a.i.x, q.y - a.i.y) - Math.hypot(q.x - b.i.x, q.y - b.i.y))[0]; if (e) { e.faz(); return true; }
      for (const l of luzes.values()) if (Math.abs(q.x - l.i.x) < 24 && Math.abs(q.y - l.i.y) < 28) { vai(eu, { x: l.i.x, y: PE_MIN }, () => { som.luz(); apaga(l, !l.escuro); }); return true; }
      return false;
    },
    quadro() {
      const t = agora(); if (t > olhou) { olhou = t + 20; const f = faseDoDia(); if (f !== fase) { fase = f; for (const g of gente) if (g !== eu && !g.preso) g.espera = Math.min(g.espera, Math.random() * 6); } }
      if (roda && t > roda.ate) fechaRoda();
      for (const g of gente) { if (g.preso && t > g.presoAte) solta(g); if (g.gesto && t > g.gesto.ate) { g.gesto = null; g.c.setAngle(0); } }
      for (const b of naMesa) b.c.y = topo(b.o) - 22 + (j.calmo ? 0 : Math.sin(t * 4) * 4);
      if (facho) facho.setPosition(eu.x, eu.y - 50);
    },
    para() {
      fechaRoda(); semBalao(); for (const o of objetos.values()) fecha(o); some(() => true); if (facho) lanterna();
      for (const g of gente) { if (g.paraDeComer) g.paraDeComer(); larga(g); g.preso = false; g.gesto = null; g.dorme = g.cochila = false; g.c.setAngle(0); } for (const l of luzes.values()) apaga(l, false);
    }
  };
}
