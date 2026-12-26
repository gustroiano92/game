// A escola: outro lugar do mundo, com as mesmas partes da casa (veja dados.js) e quatro atividades:
// arrumar a mochila, montar um nome com letras, pedir o que precisa e esperar a vez na fila.
const COMODOS_ESCOLA = [
  { id: 'entrada', nome: 'Entrada', fig: 'mochila', l: 430, cor: [2, 3], luz: [140, 104] },
  { id: 'classe', nome: 'Sala de aula', fig: 'letras', l: 570, cor: [4, 1], janela: [392, 22], luz: [36, 100] },
  { id: 'patio', nome: 'Pátio', fig: 'parquinho', l: 690, fundo: c => svgPatio(c), teto: () => ceuDeAgora()[0] }
];
const BASE_ESCOLA = {
  porta: ['entrada', 66, 0], capacho: ['entrada', 66, 252], cabide: ['entrada', 212, 116], banco: ['entrada', 212, 0], mochila: ['entrada', 212, 206], mural: ['entrada', 345, 146], estantebaixa: ['entrada', 330, 420], livros: ['entrada', 330, 314],
  lousa: ['classe', 186, 132], relogioparede: ['classe', 318, 84], mesaprof: ['classe', 170, 0], lapis: ['classe', 236, 178], estante: ['classe', 500, 0], tapete: ['classe', 300, 400],
  cadeira: ['classe', 130, 318], carteira: ['classe', 130, 348], cadeira2: ['classe', 290, 318], carteira2: ['classe', 290, 348], cadeira3: ['classe', 450, 318], carteira3: ['classe', 450, 348], cadeira4: ['classe', 210, 430], carteira4: ['classe', 210, 460], cadeira5: ['classe', 370, 430], carteira5: ['classe', 370, 460],
  arvorona: ['patio', 60, 0], arvore: ['patio', 640, 0], arbusto: ['patio', 420, 0], escorregador: ['patio', 170, 372], balanco: ['patio', 356, 330], areia: ['patio', 560, 380], piquenique: ['patio', 320, 470], bola: ['patio', 420, 420], lixeira: ['patio', 486, 0]
};
const ATIVIDADES_ESCOLA = {
  mochila: { nome: 'Arrumar a mochila', movel: 'mochila', fig: 'mochila', rotina: ['escola'], monta: j => fazMochila(j) },
  nome: { nome: 'Montar o nome', movel: 'lousa', fig: 'letras', rotina: ['licao'], monta: j => fazNome(j) },
  pedir: { nome: 'Pedir ajuda', movel: 'mesaprof', fig: 'mao', rotina: [], monta: j => fazPedir(j) },
  fila: { nome: 'Esperar a vez', movel: 'escorregador', fig: 'parquinho', rotina: [], monta: j => fazFila(j) }
};
MUNDO.escola = {
  nome: 'Escola', imagem: 'escola', medidas: MEDIDAS_ESCOLA, comodos: COMODOS_ESCOLA, base: BASE_ESCOLA, atividades: ATIVIDADES_ESCOLA, lembretes: {},
  aqui: 'Na escola', volta: 'Voltar para a escola',
  falas: ['oi', 'mochila', 'emcasa', 'fechemochila', 'letras', 'sede', 'banheiro', 'dificil', 'mao', 'podeir', 'ajudo', 'fila', 'vez', 'quem'].map(f => 'escola/' + f).concat('casa/nome', 'casa/verdade', 'casa/sozinha'),
  // na escola, o que fazem não depende da hora
  vida: {
    sempre: ['mesa:carteira:caderno', 'mesa:carteira:lapiz', 'mesa:carteira:livroazul', 'balanca:balanco', 'chao:areia:bola', 'chao:tapete:livrorosa', 'chao:tapete:peca', 'senta:banco:lancheira', 'mesa:piquenique:maca', 'perto:arvorona:coracao', 'perto:mural:coracao', 'visita', 'visita', 'passeia'],
    adulto: ['perto:lousa:letras', 'perto:lousa:letras', 'perto:mesaprof:livroazul', 'perto:estante:livros', 'visita', 'perto:tapete:coracao']
  },
  desenhos: () => ({ lousa: [svgLousa(), 220, 116], relogioparede: [svgRelogio(), 50, 50], mural: [svgMural(), 120, 92], mochila: [figCasa('mochila'), 62, 62], bola: [figCasa('bola'), 36, 36] }),
  // na mesa do pátio ela escolhe o lanche; sentada, pode dividir com os colegas
  reage(o, m) {
    if (o.tipo !== 'piquenique' || m.eu.mao) return false;
    m.abreRoda(o.x, m.topo(o), [['maca', 'Maçã'], ['biscoito', 'Biscoito'], ['suco', 'Suco']].map(([fig, nome]) => ({ fig, nome, faz: () => m.pega(fig) }))); return true;
  },
  // na primeira visita chegam uma professora, que ela pode mudar, e até duas crianças da casa; ela escolhe quem mais vem
  chega() {
    const c = casa(); if (c.escola) return;
    c.escola = true;
    for (const p of c.gente.filter(p => p.t === 'crianca' && p !== c.gente[0] && (p.em || ['casa']).includes('casa')).slice(0, 2)) p.em = [...(p.em || ['casa']), 'escola'];
    c.gente.push({ ...pessoaNova('adulto'), id: 'professora', papel: 'Professora', cabelo: 'straight02', corC: '#724133', pele: PELES[2], oculos: 'round', roupa: 'flor', corR: '#5db3e4', baixo: 'saia', corB: '#8674cf', corT: '#4b4f63', em: ['escola'], pos: { escola: ['classe', 60, 300] } });
    Vila.salva();
  }
};

// ---------- desenhos ----------
const svgLousa = () => '<svg viewBox="0 0 220 116"><rect width="220" height="108" rx="8" fill="#b57a48"/><rect x="8" y="8" width="204" height="90" rx="4" fill="#3d7d62"/><g stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".85"><path d="m26 70 14-40 14 40M31 57h18"/><path d="M76 30v40h12q12 0 12-10.500T88 49H76h10q11 0 11-9.500T86 30Z"/><path d="M146 38q-8-9-18-6-11 5-10 18 1 14 12 18 10 2 16-6"/></g><path d="M168 66c-16-11-10-22-3-20 3 0 4 4 4 4s1-4 4-4c7-2 13 9-5 20Z" fill="#ffd34d"/><rect x="20" y="102" width="180" height="10" rx="4" fill="#8a5a34"/><rect x="60" y="98" width="20" height="6" rx="2" fill="#fff"/><rect x="86" y="98" width="14" height="6" rx="2" fill="#ffd34d"/></svg>';
function svgRelogio() {
  const d = new Date(), m = d.getMinutes(), h = d.getHours() % 12 + m / 60;
  return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#e94b4b"/><circle cx="50" cy="50" r="39" fill="#fff"/><g stroke="#33251f" stroke-width="5" stroke-linecap="round"><path d="M50 16v6M50 78v6M16 50h6M78 50h6"/></g><g stroke="#33251f" stroke-linecap="round"><path d="M50 50V31" stroke-width="7" transform="rotate(${h * 30} 50 50)"/><path d="M50 50V22" stroke-width="5" transform="rotate(${m * 6} 50 50)"/></g><circle cx="50" cy="50" r="5" fill="#e94b4b"/></svg>`;
}
const svgMural = () => `<svg viewBox="0 0 120 92"><rect width="120" height="92" rx="8" fill="#b57a48"/><rect x="6" y="6" width="108" height="80" rx="4" fill="#e6c79a"/><g><rect x="14" y="14" width="40" height="32" rx="3" fill="#fff" transform="rotate(-4 34 30)"/><path d="M20 40q14-16 28 0Z" fill="#58b880"/><circle cx="42" cy="23" r="5" fill="#ffc62e"/><rect x="66" y="12" width="40" height="34" rx="3" fill="#cfe6f7" transform="rotate(5 86 29)"/><path d="M86 41c-16-10-10-21-3-19 2 0 3 3 3 3s1-3 3-3c7-2 13 9-3 19Z" fill="#ef5da0"/><rect x="38" y="52" width="46" height="28" rx="3" fill="#fff6d6"/></g><g transform="translate(49 54)">${figCasa('escola').replace('<svg ', '<svg width="24" height="24" ')}</g><g fill="#e94b4b"><circle cx="34" cy="13" r="3"/><circle cx="86" cy="12" r="3"/><circle cx="61" cy="52" r="3"/></g></svg>`;
function svgPatio(c) {
  const l = c.l, [ceu, astros] = ceuDeAgora(), noite = ceu === '#27316f', grama = noite ? '#6fae80' : '#9ad48d', moita = noite ? '#3f8359' : '#58b16f';
  return `<svg viewBox="0 0 ${l} ${FUNDO}"><rect width="${l}" height="${CHAO + 10}" fill="${ceu}"/><g transform="translate(250 10) scale(1.250)">${astros}</g>${noite ? '' : '<g fill="#fff" opacity=".85"><path d="M430 60a15 15 0 0 1 28-9 13 13 0 0 1 24 9Z"/><path d="M80 44a13 13 0 0 1 25-8 12 12 0 0 1 22 8Z"/></g>'}
    <path d="M0 150Q90 104 190 146T400 138T600 142T${l} 128V210H0Z" fill="${moita}" opacity=".55"/>
    <g fill="${moita}">${Array.from({ length: Math.ceil(l / 46) }, (_, i) => `<circle cx="${i * 46 + 18}" cy="168" r="30"/>`).join('')}<path d="M0 168h${l}v28H0Z"/></g>
    <g fill="#fffaf0">${Array.from({ length: Math.ceil(l / 30) }, (_, i) => `<path d="M${i * 30 + 5} ${CHAO + 6}v-42l9-9 9 9v42Z"/>`).join('')}<path d="M0 ${CHAO - 26}h${l}v7H0ZM0 ${CHAO - 8}h${l}v7H0Z"/></g>
    <rect y="${CHAO + 4}" width="${l}" height="${FUNDO - CHAO}" fill="${grama}"/><path d="M0 ${CHAO + 4}h${l}v8H0Z" fill="#000" opacity=".07"/>
    <path d="M0 300Q120 280 220 330T470 400T${l} 470V${FUNDO}H470Q330 470 220 420T0 392Z" fill="#f3dcae" opacity=".8"/>
    <g stroke="${moita}" stroke-width="3" stroke-linecap="round" opacity=".7"><path d="m40 236 4-9 4 9m190-6 4-9 4 9m260 20 4-9 4 9m110 40 4-9 4 9M60 460l4-9 4 9m90 10 4-9 4 9M600 300l4-9 4 9"/></g>
    <g fill="#fff"><circle cx="260" cy="260" r="4"/><circle cx="626" cy="262" r="4"/><circle cx="110" cy="452" r="4"/><circle cx="470" cy="300" r="4"/></g><g fill="#ff9ac1"><circle cx="34" cy="262" r="4"/><circle cx="250" cy="482" r="4"/><circle cx="560" cy="250" r="4"/></g><rect width="7" height="${CHAO + 6}" fill="#fff"/></svg>`;
}

// ---------- arrumar a mochila ----------
const GARRAFA = '<svg viewBox="0 0 32 32"><rect x="12" y="2" width="8" height="5" rx="2" fill="#3f6fd0"/><path d="M10 7h12v3q3 2 3 6v11a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V16q0-4 3-6Z" fill="#7cc8ee"/><path d="M7 18h18v7H7Z" fill="#fff"/><path d="M16 24c-5-3-3-6-1-5.500.7 0 1 1 1 1s.3-1 1-1c2-.5 4 2.500-1 5.500Z" fill="#ef5da0"/></svg>';
async function fazMochila(j) {
  const k = kit(j, 5), dia = new Date().getDate(), VAO = ['caderno', 'lapiz', 'lancheira', 'garrafa', 'livroazul', 'regua'], FICAM = ['tv', 'frigideira', 'ursinho'];
  const fig = n => n === 'garrafa' ? GARRAFA : figCasa(n);
  // o caderno e o lápis vão sempre; o resto muda com o dia
  const lista = ['caderno', 'lapiz', VAO[2 + dia % 4], VAO[2 + (dia + 1) % 4]], todos = [...lista, FICAM[dia % 3], FICAM[(dia + 1) % 3]];
  const ordem = [3, 4, 0, 1, 5, 2].map(i => todos[i]);
  (await k.peca('<svg viewBox="0 0 330 92"><rect y="4" width="330" height="88" rx="20" fill="#d9c6a0"/><rect width="330" height="86" rx="20" fill="#fffaf0"/></svg>', 330, 92, .5, .2)).setDepth(1); if (!j.vivo) return;
  const certos = [], tCerto = await j.imagem(figCasa('certo'), 26);
  for (const [i, n] of lista.entries()) { (await k.peca(fig(n), 54, 54, [.5, (i - 1.500) * 82], .195)).setDepth(2); if (!j.vivo) return; }
  const mochila = (await k.peca(figCasa('mochila'), 190, 190, .5, .5)).setDepth(10); if (!j.vivo) return;
  let foram = 0; const pecas = [], alvo = { x: .5, y: .5, e: .5 };
  const proxima = () => { const p = pecas.find(p => !p.foi && lista.includes(p.n)); if (p) k.dica(p.o, alvo); };
  for (const [i, n] of ordem.entries()) {
    const lugarDela = [.18 + i % 3 * .32, i < 3 ? .77 : .92], o = (await k.peca(fig(n), 74, 74, ...lugarDela)).setDepth(20); if (!j.vivo) return;
    const p = { o, n, foi: false }; pecas.push(p);
    const liga = () => k.solta(o, alvo, async () => {
      if (!lista.includes(n)) {
        // não está na lista: volta sozinho, sem erro
        fala('escola/emcasa'); await k.leva(o, ...lugarDela, 1, 600); if (!j.vivo) return;
        o.setAlpha(.45); p.foi = true; return proxima();
      }
      p.foi = true; som.pula(); o.setDepth(9); j.move({ targets: o, alpha: 0, duration: 300 });
      const s = mochila.scaleX; j.move({ targets: mochila, scaleX: s * 1.060, scaleY: s * .94, duration: 130, yoyo: true });
      certos.push(k.lugar(j.poe(tCerto), [.5, (lista.indexOf(n) - 1.500) * 82 + 18], .235).setDepth(3)); k.passo(++foram);
      if (foram === lista.length) fecha(); else proxima();
    }, 120);
    liga();
  }
  k.diz('Ponha na mochila o que está na lista', 'mochila'); proxima();
  function fecha() {
    k.semDica(); for (const p of pecas) if (!lista.includes(p.n)) { p.o.disableInteractive(); j.move({ targets: p.o, alpha: 0, duration: 400 }); }
    j.espera(700, () => {
      k.diz('Agora, feche a mochila', 'fechemochila'); mochila.setInteractive();
      const chama = j.move({ targets: mochila, scale: mochila.scale * 1.050, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      mochila.once('pointerup', () => { chama.stop(); mochila.disableInteractive(); SOM.toca(); j.move({ targets: mochila, y: mochila.y - 24, duration: 220, yoyo: true, ease: 'Sine.easeOut' }); k.termina(.5, .5); });
    });
  }
}

// ---------- montar um nome ----------
// usa o nome de quem ela criou; as letras apagadas mostram onde cada uma vai
const letrasDe = nome => [...nome.trim().split(/\s+/)[0].toUpperCase()].filter(c => /\p{L}/u.test(c));
function escolheNome() {
  const comNome = casa().gente.filter(p => { const n = letrasDe(p.nome || '').length; return n >= 2 && n <= 9; }), vez = Vila.hoje().feitos.escola || 0;
  if (comNome.length) { const p = comNome[vez % comNome.length]; return { p, letras: letrasDe(p.nome) }; }
  const [fig, palavra] = [['bola', 'BOLA'], ['gato', 'GATO'], ['pato', 'PATO'], ['sofa', 'SOFÁ']][vez % 4]; return { fig, letras: [...palavra] };
}
async function fazNome(j) {
  const { p, fig, letras } = escolheNome(), n = letras.length, k = kit(j, n), lado = Math.min(62, 340 / n - 5), CORES = ['#ef5da0', '#3f8fe0', '#58b880', '#ff9a3d', '#8674cf'];
  let boneco = null;
  if (p) { boneco = await poePessoa(j, p, p.t === 'bicho' ? 3 : 1.700); if (!j.vivo) return; k.lugar(boneco.c, .5, .5, 1, 1); boneco.c.setDepth(5); j.cena.events.on('update', t => mexePessoa(boneco, t / 1000, j.calmo)); }
  else { (await k.peca(figCasa(fig), 170, 170, .5, .32)).setDepth(5); if (!j.vivo) return; }
  const base = await j.imagem(`<svg viewBox="0 0 60 60"><rect x="2" y="2" width="56" height="56" rx="12" fill="#fffaf0" stroke="#c9a877" stroke-width="3" stroke-dasharray="7 6"/></svg>`, lado);
  const casas = [], x0 = i => .5 + (i - (n - 1) / 2) * (lado + 5) / 375;
  for (const [i, letra] of letras.entries()) {
    const c = j.cena.add.container(0, 0, [j.poe(base), j.escreve(letra, 0, 0, lado * .68, '#d8c3a0')]); if (!j.vivo) return;
    k.lugar(c, x0(i), .6, 1, 1); c.setDepth(3); casas.push({ letra, x: x0(i), y: .6, cheia: false });
  }
  const ordem = letras.map((l, i) => [l, (i * 5 + 3) % 11 + i / 20]).sort((a, b) => a[1] - b[1]).map(a => a[0]), pecas = []; let postas = 0;
  if (n > 1 && ordem.join() === letras.join()) ordem.reverse();
  const linhas = n > 5 ? 2 : 1, porLinha = Math.ceil(n / linhas), tam = 60;
  // a letra vai para a casa livre mais perto que tem a mesma letra
  const casaPara = (letra, o) => casas.filter(c => c.letra === letra && !c.cheia).sort((a, b) => Math.abs(a.x * j.l - o.x) - Math.abs(b.x * j.l - o.x))[0];
  const proxima = () => { const c = casas.find(c => !c.cheia), q = c && pecas.find(q => !q.posta && q.letra === c.letra); if (q) k.dica(q.o, c); };
  for (const [i, letra] of ordem.entries()) {
    const f = await j.imagem(`<svg viewBox="0 0 60 60"><rect y="4" width="60" height="56" rx="13" fill="${escuro(CORES[i % 5])}"/><rect width="60" height="55" rx="13" fill="${CORES[i % 5]}"/></svg>`, tam); if (!j.vivo) return;
    const l = i / porLinha | 0, daLinha = Math.min(porLinha, n - l * porLinha), o = j.cena.add.container(0, 0, [j.poe(f), j.escreve(letra, 0, -2, 42, '#fff')]).setSize(tam, tam);
    k.lugar(o, .5 + (i % porLinha - (daLinha - 1) / 2) * .19, linhas > 1 ? .76 + l * .14 : .83, 1, 1); o.setDepth(20);
    const q = { o, letra, posta: false }, alvo = { get x() { return (casaPara(letra, o) || casas[0]).x; }, y: .6, e: lado / tam }; pecas.push(q);
    k.solta(o, alvo, () => {
      const c = casaPara(letra, o); c.cheia = true; q.posta = true; o.setDepth(10); k.leva(o, c.x, c.y, lado / tam, 120);
      k.passo(++postas); postas === n ? acabou() : proxima();
    }, 75);
  }
  k.diz('Ponha cada letra no lugar', 'letras'); proxima();
  function acabou() {
    const id = p && 'gente-' + p.id; if (boneco) boneco.alegre = 1e9;
    j.espera(400, () => { if (id && Voz.tem(id)) fala(id); k.termina(.5, .6); });
  }
}

// ---------- pedir ajuda ----------
async function fazPedir(j) {
  const PEDIDOS = [['sede', 'Deu sede! O que você vai pedir?', 'gota', 'Água', 'copo', 'podeir'], ['banheiro', 'Vontade de ir ao banheiro!', 'duvida', 'Banheiro', 'privada', 'podeir'], ['dificil', 'A lição está difícil!', 'aulas', 'Ajuda', 'mao', 'ajudo']];
  const k = kit(j, PEDIDOS.length * 2), eu = await poePessoa(j, euDaCasa(), 1.500), dona = casa().gente.find(p => p.id === 'professora') || { ...pessoaNova('adulto'), cabelo: 'bun' }, prof = await poePessoa(j, dona, 1.450); if (!j.vivo) return;
  k.lugar(eu.c, .27, .67, 1, 1).setDepth(5); k.lugar(prof.c, .74, .67, 1, 1).setDepth(5);
  let mao = false, passo = 0;
  j.cena.events.on('update', t => { mexePessoa(eu, t / 1000, j.calmo); mexePessoa(prof, t / 1000 + 1, j.calmo); if (mao) eu.bracos[1].angle = -135; });
  const balao = await j.imagem('<svg viewBox="0 0 90 96"><path d="M34 80h22l-6 14Z" fill="#fff"/><rect width="90" height="84" rx="24" fill="#fff"/></svg>', 90, 96), cartaz = await cartao(j, 108, 118); if (!j.vivo) return;
  const pensa = async (f, x, y) => { const c = j.cena.add.container(0, 0, [j.poe(balao), j.poe(await j.imagem(figCasa(f), 56), 0, -7)]); if (!j.vivo) return c; k.lugar(c, x, y, 1, 1).setDepth(8); return c; };
  async function pede(i) {
    if (i === PEDIDOS.length) return k.termina(.5, .4);
    const [id, texto, sente, , , resposta] = PEDIDOS[i], nuvem = await pensa(sente, .27, .24); if (!j.vivo) return;
    k.diz(texto, id); const cartas = []; let escolheu = false;
    for (const [n, [, , , nome, figura]] of PEDIDOS.entries()) {
      const c = j.cena.add.container(0, 0, [j.poe(cartaz), j.poe(await j.imagem(figCasa(figura), 62), 0, -16), j.escreve(nome, 0, 36, 19)]).setSize(108, 118).setInteractive(); if (!j.vivo) return;
      k.lugar(c, .18 + n * .32, .86, 1, 1).setDepth(20); cartas.push(c);
      c.on('pointerup', async () => {
        if (escolheu) return; acordaSom(); SOM.toca();
        // outra carta: a certa balança, e a pergunta volta
        if (n !== i) { fala('escola/' + id); const x = cartas[i].x; return j.move({ targets: cartas[i], x: { from: x - 6, to: x + 6 }, duration: 90, yoyo: true, repeat: 3, onComplete: () => { cartas[i].x = x; } }); }
        escolheu = true; k.passo(++passo); for (const o of cartas) if (o !== c) k.tira(o); await k.leva(c, .5, .86); if (!j.vivo) return;
        j.espera(300, () => levanta(i, c, nuvem, resposta));
      });
    }
  }
  function levanta(i, carta, nuvem, resposta) {
    k.tira(carta); k.diz('Levante a mão e espere', 'mao'); let foi = false;
    j.imagem(figCasa('mao'), 84).then(t => {
      if (!j.vivo) return; const b = k.lugar(j.poe(t), .5, .86).setDepth(20).setInteractive(), z = b.scale, chama = j.move({ targets: b, scale: z * 1.100, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      const sobe = () => {
        if (foi) return; foi = true; acordaSom(); SOM.toca(); chama.stop(); b.disableInteractive(); k.leva(b, .44, .49, .55, 350); mao = true;
        // um pouquinho de espera, como na sala de verdade
        j.espera(2600, async () => {
          const sim = await pensa('certo', .74, .215); if (!j.vivo) return; prof.alegre = 0; k.diz(resposta === 'ajudo' ? 'Claro! Eu ajudo você' : 'Claro! Pode ir', resposta);
          mao = false; k.tira(b); eu.alegre = j.cena.time.now / 1000 + 1.800; k.passo(++passo); k.tira(nuvem);
          j.espera(2600, () => { k.tira(sim); pede(i + 1); });
        });
      };
      b.on('pointerup', sobe);
    });
  }
  pede(0);
}

// ---------- esperar a vez ----------
async function fazFila(j) {
  await carregaMoveis(j); if (!j.vivo) return;
  const daqui = genteDaqui().filter(p => p !== euDaCasa() && p.t === 'crianca').slice(0, 2);
  // se ainda não há colegas, dois aparecem só para brincar
  const extras = [{ cabelo: 'shortCurly', corR: '#e94b4b', pele: PELES[3] }, { cabelo: 'bob', corR: '#8674cf', roupa: 'estrela' }].map(o => ({ ...pessoaNova(), ...o }));
  const k = kit(j, 6), turma = [...daqui, ...extras].slice(0, 2).concat(euDaCasa()), fila = [];
  (await k.peca('<svg viewBox="0 0 420 300"><ellipse cx="210" cy="150" rx="210" ry="150" fill="#9ad48d"/></svg>', 520, 300, .5, .82)).setDepth(0); if (!j.vivo) return;
  const brinquedo = k.movel('escorregador', .76, .78, 1.150).setDepth(500);
  for (const p of turma) { const g = await poePessoa(j, p, 1.150); if (!j.vivo) return; fila.push(g); }
  const eu = fila[2], lugarDaFila = i => ({ x: .5 - i * .165, y: .8 + i * .045 }), poe = (g, q) => { g.q = q; k.lugar(g.c, q.x, q.y, 1, 1); g.c.setDepth(600 + q.y * 100); };
  fila.forEach((g, i) => poe(g, lugarDaFila(i)));
  j.cena.events.on('update', t => fila.forEach(g => mexePessoa(g, t / 1000, j.calmo)));
  const seta = j.poe(await j.imagem('<svg viewBox="0 0 50 44"><path d="M8 6h34a6 6 0 0 1 5 9L30 38a6 6 0 0 1-10 0L3 15a6 6 0 0 1 5-9Z" fill="#ffb01f" stroke="#fff" stroke-width="4"/></svg>', 42, 37)).setDepth(900).setVisible(false); if (!j.vivo) return;
  let minhaVez = false, feitos = 0, avisou = 0;
  const vaiAte = async (g, x, y, ms) => { g.anda = true; g.vira = x > g.q.x ? 1 : -1; await k.leva(g.c, x, y, 1, ms); g.anda = false; g.q = { x, y }; };
  async function escorrega(g) {
    await vaiAte(g, .9, .66, 700); if (!j.vivo) return; g.c.setDepth(499); const topoY = .78 - brinquedo.displayHeight * .62 / j.a;
    await k.leva(g.c, .76, topoY, 1, 700); if (!j.vivo) return; g.c.setDepth(501); g.pose = 'sentada'; g.pernas.forEach(p => { p.setAngle(0); p.scaleY = .62 / j.nitidez; }); g.alegre = 1e9; som.pula();
    j.move({ targets: g.c, y: .8 * j.a, duration: 900, ease: 'Quad.easeIn' }); await new Promise(ok => j.espera(950, ok)); if (!j.vivo) return;
    g.pose = ''; g.pernas.forEach(p => p.setScale(1 / j.nitidez)); g.alegre = j.cena.time.now / 1000 + .6; poe(g, { x: .76, y: .8 }); SOM.toca(); k.passo(++feitos);
  }
  async function roda() {
    while (feitos < 6) {
      const g = fila[0]; if (!j.vivo) return;
      if (g === eu) { minhaVez = true; k.diz('Agora é a sua vez!', 'vez'); seta.setVisible(true); return; }
      await new Promise(ok => j.espera(feitos ? 500 : 2200, ok)); if (!j.vivo) return;
      await umaVez(g); if (!j.vivo) return;
    }
  }
  async function umaVez(g) {
    await escorrega(g); if (!j.vivo) return;
    if (feitos === 6) { eu.alegre = 1e9; return k.termina(.76, .6); }
    // quem desceu volta para o fim da fila, e todos dão um passo
    fila.push(fila.shift()); await Promise.all(fila.map((g, i) => { const q = lugarDaFila(i); g.c.setDepth(600 + q.y * 100); return vaiAte(g, q.x, q.y, i === 2 ? 1300 : 700); }));
  }
  j.cena.events.on('update', t => { if (minhaVez) seta.setPosition(eu.c.x, eu.c.y - eu.alto * k.u - 26 + Math.sin(t / 200) * 4); });
  j.cena.input.on('pointerup', async p => {
    acordaSom(); const x = p.x / j.nitidez, y = p.y / j.nitidez, nela = Math.abs(x - eu.c.x) < 60 * k.u && y < eu.c.y + 20 && y > eu.c.y - eu.alto * k.u - 50, noBrinquedo = brinquedo.getBounds().contains(x, y);
    if (!nela && !noBrinquedo) return;
    if (!minhaVez) { if (feitos < 6 && performance.now() - avisou > 4000 && fila[0] !== eu) { avisou = performance.now(); fala('escola/fila'); } return; }
    minhaVez = false; seta.setVisible(false); SOM.toca(); k.diz('');
    await umaVez(eu); if (j.vivo && feitos < 6) { k.diz('Espere a sua vez na fila', 'fila'); roda(); }
  });
  k.diz('Espere a sua vez na fila', 'fila'); roda();
}
