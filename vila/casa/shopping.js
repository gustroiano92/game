// O shopping: outro lugar do mundo (veja dados.js). Loja de brinquedos, onde ela paga o preço certo e o brinquedo vai para o quarto dela;
// loja de roupas, com provador; escada rolante; e praça de alimentação, com senha e mesas para dividir o lanche. Também treina pedir ajuda
// a quem trabalha ali, se um dia ela se perder.
const COMODOS_SHOPPING = [
  { id: 'entrada', nome: 'Entrada', fig: 'mapa', l: 640, cor: [1, 3], luz: [128, 104] },
  { id: 'brinquedos', nome: 'Brinquedos', fig: 'ursinho', l: 560, cor: [7, 5], luz: [536, 104] },
  { id: 'roupas', nome: 'Roupas', fig: 'camiseta', l: 560, cor: [5, 2], luz: [20, 104] },
  { id: 'praca', nome: 'Lanches', fig: 'pizza', l: 640, cor: [2, 3], janela: [590, 18], luz: [186, 104] }
];
const BASE_SHOPPING = {
  porta: ['entrada', 66, 0], capacho: ['entrada', 66, 252], mapa: ['entrada', 200, 122], banco: ['entrada', 200, 0], fonte: ['entrada', 250, 430], escada: ['entrada', 480, 246], vasinho: ['entrada', 606, 0], lixeira: ['entrada', 44, 460],
  gondola: ['brinquedos', 90, 216], itens1: ['brinquedos', 90, 216], gondola2: ['brinquedos', 242, 216], itens2: ['brinquedos', 242, 216], placa1: ['brinquedos', 420, 82], ursao: ['brinquedos', 420, 246], tapetexadrez: ['brinquedos', 180, 440], caixinha: ['brinquedos', 440, 420], registradora: ['brinquedos', 440, 376], cavalinho: ['brinquedos', 180, 430],
  provador: ['roupas', 100, 222], espelho: ['roupas', 212, 134], arara: ['roupas', 330, 236], manequim: ['roupas', 462, 230], placa2: ['roupas', 330, 72], tapete: ['roupas', 300, 430], pufe: ['roupas', 300, 410], arara2: ['roupas', 460, 430], monstera: ['roupas', 60, 470],
  escada2: ['praca', 104, 250], lanches: ['praca', 330, 236], painel: ['praca', 494, 96], mesa: ['praca', 240, 432], mesa2: ['praca', 480, 440], lixeira2: ['praca', 494, 0], vasinho2: ['praca', 604, 0]
};
const ATIVIDADES_SHOPPING = {
  brinquedo: { nome: 'Comprar um brinquedo', movel: 'gondola2', fig: 'ursinho', rotina: [], monta: j => fazBrinquedo(j) },
  provar: { nome: 'Provar roupas', movel: 'provador', fig: 'camiseta', rotina: [], monta: j => fazProvar(j) },
  lanchar: { nome: 'Pedir um lanche', movel: 'lanches', fig: 'ingresso', rotina: [], monta: j => fazPedido(j) },
  ajuda: { nome: 'Pedir ajuda', movel: 'mapa', fig: 'cracha', rotina: [], monta: j => fazAjuda(j) }
};

// ---------- os brinquedos: figura, e onde fica no quarto depois de comprado ----------
// O que ela comprou fica em Vila.e.casa.tem, como os móveis da lojinha, com o nome 'brinquedo-<figura>'.
const BRINQUEDOS = { ursinho: [560, 330], boneca: [580, 385], robo: [540, 425], dinossauro: [480, 335], trem: [470, 470], carro: [530, 480], foguete: [585, 460], tambor: [470, 395] };
const ehBrinquedo = m => m.startsWith('brinquedo-'), temBrinquedo = b => !!casa().tem['brinquedo-' + b];
for (const [b, [x, y]] of Object.entries(BRINQUEDOS)) { const m = 'brinquedo-' + b; BASE_CASA[m] = ['quarto', x, y]; PEQUENOS.push(m); FIXOS.push(m); }
const desenhosDaCasa = MUNDO.casa.desenhos;
MUNDO.casa.desenhos = () => ({ ...desenhosDaCasa(), ...Object.fromEntries(Object.keys(BRINQUEDOS).filter(temBrinquedo).map(b => ['brinquedo-' + b, [figCasa(b), 46, 46]])) });
// cada brinquedo faz uma coisa
MUNDO.casa.reage = (o, m) => {
  if (!ehBrinquedo(o.tipo)) return false; const b = o.tipo.slice(10), { j } = m; if (o.brinca && o.brinca.isPlaying()) return true; m.eu.alegre = m.agora() + 1.500;
  const vai = cfg => { o.brinca = j.move({ targets: o.i, yoyo: true, ease: 'Sine.easeInOut', ...cfg }); };
  if (b === 'trem' || b === 'carro') { (b === 'trem' ? [660, 660, 880] : [180, 220, 280]).forEach((f, i) => nota(f, i * .16, .14, b === 'trem' ? 'sine' : 'triangle', .07)); vai({ x: o.x - 110, duration: 900 }); }
  else if (b === 'foguete') { nota(300, 0, .5, 'sine', .06); nota(600, .3, .5, 'sine', .05); vai({ y: o.y - 110, duration: 900 }); m.sobe('estrela', o.x, o.y, 2, 20); }
  else if (b === 'tambor') { [0, .22, .44, .55, .66].forEach(t => nota(130, t, .12, 'triangle', .14)); vai({ scaleY: o.i.scaleY * .88, duration: 110, repeat: 3 }); m.sobe('musica', o.x, o.y - 40, 2, 22); }
  else { som.pula(); vai({ angle: 10, duration: 160, repeat: 2, onComplete: () => o.i.setAngle(0) }); m.sobe('coracao', o.x, o.y - 40, 2, 22); }
  return true;
};

// ---------- desenhos ----------
// crachá com a foto de quem trabalha ali
FIG_CASA.cracha = '<path d="M8 0l6 9h4l6-9h-4l-4 6-4-6Z" fill="#3f6fd0"/><rect x="13" y="7" width="6" height="5" rx="1.500" fill="#8fa0b8"/><rect x="4" y="10" width="24" height="21" rx="4" fill="#5db3e4"/><rect x="6" y="12" width="20" height="17" rx="2.500" fill="#fff"/><circle cx="16" cy="17" r="3.500" fill="#d08b5b"/><path d="M10 26q0-5 6-5t6 5Z" fill="#3f6fd0"/>';
const ITENS_SHOPPING = {
  itens1: [141, 225, 34, [...fileira('ursinho', 3, 38, 48, 33), ...fileira('trem', 3, 38, 83, 33), ...fileira('boneca', 3, 38, 117, 33), ...fileira('tambor', 3, 38, 152, 33)]],
  itens2: [141, 225, 34, [...fileira('robo', 3, 38, 48, 33), ...fileira('dinossauro', 3, 38, 83, 33), ...fileira('foguete', 3, 38, 117, 33), ...fileira('carro', 3, 38, 152, 33)]]
};
const svgItensShopping = m => { const [l, a, t, lista] = ITENS_SHOPPING[m]; return `<svg viewBox="0 0 ${l} ${a}">${lista.map(([k, x, y]) => soFig(k, x - t / 2, y - t / 2, t)).join('')}</svg>`; };
const MAPA_SHOPPING = `<svg viewBox="0 0 104 84"><rect width="104" height="84" rx="10" fill="#4b4f63"/><rect x="6" y="6" width="92" height="72" rx="6" fill="#fffaf0"/><path d="M12 12h38v28H12Z" fill="#b9d8f5"/><path d="M54 12h38v28H54Z" fill="#e8dcfa"/><path d="M12 44h80v28H12Z" fill="#fff0c4"/>${soFig('ursinho', 19, 14, 24)}${soFig('camiseta', 61, 14, 24)}${soFig('pizza', 18, 46, 24)}${soFig('batata', 46, 46, 24)}<circle cx="82" cy="58" r="6" fill="#e94b4b"/></svg>`;
const FONTE = '<svg viewBox="0 0 190 140"><ellipse cx="95" cy="112" rx="93" ry="27" fill="#a9b4c8"/><ellipse cx="95" cy="104" rx="93" ry="27" fill="#d5dce8"/><ellipse cx="95" cy="103" rx="80" ry="20" fill="#5db3e4"/><ellipse cx="95" cy="107" rx="66" ry="13" fill="#8fd0f0"/><path d="M85 60h20l7 44H78Z" fill="#c3cddd"/><ellipse cx="95" cy="60" rx="38" ry="10" fill="#a9b4c8"/><ellipse cx="95" cy="56" rx="38" ry="10" fill="#d5dce8"/><ellipse cx="95" cy="56" rx="30" ry="6.500" fill="#8fd0f0"/><g stroke="#c9ecfa" stroke-width="5" stroke-linecap="round" fill="none"><path d="M95 54V20M95 22q-22-10-26 30M95 22q22-10 26 30M60 62q-14 8-16 34M130 62q14 8 16 34"/></g><g fill="#ffd34d"><ellipse cx="52" cy="110" rx="5" ry="3"/><ellipse cx="120" cy="113" rx="5" ry="3"/><ellipse cx="84" cy="116" rx="5" ry="3"/></g></svg>';
// a escada que sobe, de pé contra a parede: a pessoa entra embaixo, à esquerda, e some lá em cima
const PE_ESCADA = [34, 214], TOPO_ESCADA = [206, 76], DEGRAUS = Array.from({ length: 9 }, (_, i) => `<path d="M${46 + i * 19} ${206 - i * 15}h22v15H${46 + i * 19}Z" fill="${i % 2 ? '#8d97ad' : '#a7b1c6'}"/><path d="M${46 + i * 19} ${207 - i * 15}h22" stroke="#ffd34d" stroke-width="3"/>`).join('');
const ESCADA = `<svg viewBox="0 0 250 224"><rect x="196" y="6" width="54" height="86" rx="6" fill="#33406b"/><rect x="202" y="12" width="48" height="80" fill="#fff0c4"/><path d="M190 92h60v132h-60Z" fill="#c3cddd"/><path d="M8 214h52L222 86v138H8Z" fill="#c3cddd"/>${DEGRAUS}<path d="M8 206h44v16H8Z" fill="#6b7690"/><path d="M12 214h36" stroke="#ffd34d" stroke-width="3"/>
  <path d="M20 206v-32q0-10 12-10h16L206 42h30" stroke="#d6effa" stroke-width="26" opacity=".5" stroke-linejoin="round" fill="none"/><path d="M16 200v-40q0-16 16-16h12L202 22h36" stroke="#33251f" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M96 190h40m-14-12 14 12-14 12" transform="rotate(-38 116 190)" stroke="#58b880" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;
// a que desce, vista do andar de cima: os degraus vão para baixo do chão
const ESCADA_DESCE = `<svg viewBox="0 0 190 120"><rect y="36" width="190" height="84" rx="10" fill="#8fa0b8"/><path d="M54 48h126v62H54Z" fill="#33406b"/>${Array.from({ length: 6 }, (_, i) => `<path d="M${54 + i * 19} ${48 + i * 3}h19v${62 - i * 3}h-19Z" fill="${['#a7b1c6', '#949fb8', '#7f8aa6', '#6a7592', '#56607e', '#454e6c'][i]}"/><path d="M${54 + i * 19} ${48 + i * 3}v${62 - i * 3}" stroke="#ffd34d" stroke-width="3" opacity="${1 - i * .15}"/>`).join('')}<rect x="8" y="46" width="44" height="66" rx="4" fill="#c3cddd"/>
  <path d="M18 40V20q0-10 10-10h70l80 26" stroke="#d6effa" stroke-width="16" opacity=".55" fill="none"/><path d="M14 40V16q0-10 10-10h76l82 26" stroke="#33251f" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M16 79h26m-10-10 10 10-10 10" stroke="#58b880" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;
const camisetaDe = (c, x, y, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-6-8q6-8 6-2" stroke="#8fa0b8" stroke-width="3" fill="none"/><path d="M-12-4 0 1 12-4 24 4 17 16l-6-4v28h-22V12l-6 4L-24 4Z" fill="${c}"/><path d="M-6-2Q0 4 6-2" stroke="#000" stroke-width="2" opacity=".2" fill="none"/></g>`;
const vestidoDe = (c, x, y) => `<g transform="translate(${x} ${y})"><path d="M-9-4 0 0 9-4 7 12 20 44q-20 8-40 0L-7 12Z" fill="${c}"/><path d="M-7 12H7" stroke="#fff" stroke-width="4" opacity=".7"/></g>`;
const svgArara = cores => `<svg viewBox="0 0 170 146"><path d="M14 142V16M156 142V16" stroke="#8fa0b8" stroke-width="7" stroke-linecap="round"/><path d="M8 16h154" stroke="#6b7690" stroke-width="7" stroke-linecap="round"/><path d="M4 142h22M146 142h22" stroke="#6b7690" stroke-width="7" stroke-linecap="round"/>${cores.map((c, i) => i % 3 === 2 ? vestidoDe(c, 38 + i * 24, 32) : camisetaDe(c, 38 + i * 24, 32, 1.150)).join('')}</svg>`;
const PROVADOR = '<svg viewBox="0 0 150 196"><rect x="4" y="10" width="142" height="180" rx="8" fill="#c98d59"/><rect x="16" y="24" width="118" height="166" fill="#8a5a34"/><rect width="150" height="20" rx="8" fill="#b57a48"/><path d="M14 26h122" stroke="#d5dce8" stroke-width="5"/><path d="M18 28h114l3 154q-10 8-19 0-10 8-19 0-10 8-19 0-10 8-19 0-10 8-20 0-9 8-19 0-10 8-24 0Z" fill="#ef5da0"/><path d="M38 30l-3 150M57 30l-1 152M75 30v152M93 30l1 152M112 30l3 150" stroke="#c43f80" stroke-width="4" opacity=".6"/></svg>';
const MANEQUIM = `<svg viewBox="0 0 90 170"><path d="M45 100v58" stroke="#8fa0b8" stroke-width="7"/><ellipse cx="45" cy="160" rx="26" ry="8" fill="#6b7690"/><ellipse cx="45" cy="16" rx="13" ry="15" fill="#f0d9b8"/><path d="M40 28h10v12H40Z" fill="#e0c49c"/><path d="M24 42q21-8 42 0l6 30-10 4-3-10v14l14 40q-28 12-56 0l14-40V66l-3 10-10-4Z" fill="#5db3e4"/><path d="M31 80h28" stroke="#ffd34d" stroke-width="6"/><g fill="#fff"><circle cx="34" cy="104" r="4"/><circle cx="50" cy="96" r="4"/><circle cx="56" cy="114" r="4"/><circle cx="40" cy="118" r="4"/></g></svg>`;
const LANCHES = `<svg viewBox="0 0 230 200"><path d="M14 50v100M216 50v100" stroke="#a5373b" stroke-width="10"/><rect x="18" y="50" width="194" height="84" fill="#fff0c4"/>${['pizza', 'hamburguer', 'batata', 'cachorroquente'].map((k, i) => soFig(k, 24 + i * 46, 64, 42)).join('')}<rect x="4" y="122" width="222" height="76" rx="10" fill="#d2595c"/><rect y="116" width="230" height="16" rx="8" fill="#fffaf0"/><path d="M20 150h190v34H20Z" fill="#c9484c"/><circle cx="115" cy="167" r="13" fill="#ffd34d"/>
  ${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 23} 18h23v30a11.500 11.500 0 0 1-23 0Z" fill="${i % 2 ? '#fff' : '#ef6a6d'}"/>`).join('')}<path d="M10 4h210l10 20H0Z" fill="#c9484c"/></svg>`;
const svgPainel = n => `<svg viewBox="0 0 110 74"><path d="M24 0v10M86 0v10" stroke="#8fa0b8" stroke-width="4"/><rect y="8" width="110" height="66" rx="10" fill="#33251f"/><rect x="7" y="15" width="96" height="52" rx="5" fill="#4b4f63"/><text x="55" y="55" font-family="sans-serif" font-size="38" font-weight="700" text-anchor="middle" fill="#ffd34d">${n}</text></svg>`;

// ---------- andar na escada rolante e no cavalinho ----------
// sobe para a praça ou desce para a entrada. Vale para ela e para quem mora ali
function andaDeEscada(o, g, m) {
  const sobe = o.m === 'escada', { j, eu } = m, dela = () => g === eu, i = o.i.getTopLeft(), e = o.i.displayWidth / (sobe ? 250 : 190), em = ([x, y]) => ({ x: i.x + x * e, y: i.y + y * e });
  const de = em(sobe ? PE_ESCADA : [30, 88]), ate = em(sobe ? TOPO_ESCADA : [150, 150]), fim = m.objetos.get(sobe ? 'escada2' : 'escada'); if (!fim) return false;
  m.levanta(g); g.volta = { x: g.x, y: g.y }; g.pose = 'escada'; g.fundo = o.i.depth + .5; g.x = de.x; g.y = de.y; g.vira = 1; g.gesto = { t: 'abraco', lado: 1, ate: m.agora() + 3.400 };
  if (dela()) { som.pula(); m.avisa('Segure no corrimão'); for (let n = 0; n < 6; n++) nota(150, .3 + n * .4, .3, 'triangle', .025); }
  const some = v => { g.c.setAlpha(v); g.sombra.setAlpha(v); }, t = { a: 0 }, anda = j.move({
    targets: t, a: 1, delay: 300, duration: 2600, onUpdate: () => { g.x = de.x + (ate.x - de.x) * t.a; g.y = de.y + (ate.y - de.y) * t.a; some(Math.min(1, (1 - t.a) * 5)); },
    onComplete: () => { g.volta = m.naFrente(fim); m.levanta(g); g.espera = 2; g.alegre = m.agora() + 1; if (dela()) { SOM.pronto(); m.avisa(sobe ? 'Você subiu! Aqui tem lanche' : 'Você desceu!'); } }
  });
  g.aoSair = [() => { anda.stop(); some(1); g.gesto = null; }]; return true;
}
function andaDeCavalinho(o, g, m) {
  if (!m.senta(o, g)) return false; const y = o.i.y, gy = g.y, t = { a: 0 }, { j } = m;
  if (g === m.eu) { som.musica(); m.sobe('musica', o.x, m.topo(o), 3); }
  const vaivem = j.move({ targets: t, a: Math.PI * 2, duration: 1500, repeat: -1, onUpdate: () => { const d = Math.sin(t.a) * 9; o.i.y = y - 9 + d; g.y = gy - 9 + d; } });
  g.aoSair = [() => { vaivem.stop(); o.i.y = y; }]; return true;
}

let lanchePronto = ''; // o lanche que ela acabou de pedir: volta com ela, na mão, para a praça
MUNDO.shopping = {
  nome: 'Shopping', imagem: 'shopping', medidas: MEDIDAS_SHOPPING, comodos: COMODOS_SHOPPING, base: BASE_SHOPPING, atividades: ATIVIDADES_SHOPPING, lembretes: {},
  aqui: 'No shopping', volta: 'Voltar para o shopping',
  falas: ['casa/comer', 'casa/paramesa', 'casa/nome', 'casa/sozinha', 'mercado/pague', 'mercado/pago', 'escola/ajudo', 'comida/pizza', 'comida/hamburguer', 'comida/batata', 'comida/cachorroquente', 'comida/suco', 'comida/sorvete'],
  vida: {
    sempre: ['cavalinho:cavalinho', 'escada:escada', 'perto:gondola:coracao', 'perto:gondola:ursinho', 'perto:ursao:coracao', 'perto:fonte:gota', 'perto:arara:camiseta', 'senta:pufe', 'senta:banco', 'mesa:mesa:pizza', 'mesa:mesa:batata', 'mesa:mesa:suco', 'visita', 'visita', 'passeia'],
    adulto: ['escada:escada', 'perto:arara:camiseta', 'perto:arara:vestido', 'perto:mapa', 'perto:lanches:hamburguer', 'senta:banco', 'senta:pufe', 'mesa:mesa:hamburguer', 'mesa:mesa:suco', 'perto:gondola:presente', 'visita', 'visita'],
    guarda: ['perto:mapa:coracao', 'perto:porta', 'perto:fonte', 'perto:escada']
  },
  // o que uma pessoa pode usar além dos móveis de sempre: por ela, solta em cima, ou por conta própria
  usos: { escada: andaDeEscada, cavalinho: andaDeCavalinho },
  traz: () => { const k = lanchePronto; lanchePronto = ''; return k; },
  naFrente: o => o.tipo === 'escada' ? { x: o.x - (o.m === 'escada' ? 92 : 66), y: Math.min(PE_MAX, o.y + 14) } : o.tipo === 'cavalinho' ? { x: o.x + 60, y: Math.min(PE_MAX, o.y + 6) } : null,
  desenhos: () => ({
    ...Object.fromEntries(Object.entries(ITENS_SHOPPING).map(([m, [l, a]]) => [m, [svgItensShopping(m), l, a]])), mapa: [MAPA_SHOPPING, 104, 84], fonte: [FONTE, 190, 140, 46], escada: [ESCADA, 250, 224, 46], escada2: [ESCADA_DESCE, 190, 120, 60],
    placa1: [svgPlaca(['ursinho', 'robo'], '#5db3e4'), 96, 56], placa2: [svgPlaca(['camiseta', 'vestido'], '#8674cf'), 96, 56], registradora: [REGISTRADORA, 74, 66], cavalinho: [figCasa('cavalinho'), 118, 118],
    provador: [PROVADOR, 146, 191, 26], arara: [svgArara(['#ef5da0', '#5db3e4', '#ffd34d', '#58b880', '#8674cf']), 170, 146, 22], arara2: [svgArara(['#ff9a3d', '#3f6fd0', '#ef5da0', '#ffd34d', '#58b880']), 170, 146, 22], manequim: [MANEQUIM, 90, 170, 20],
    lanches: [LANCHES, 230, 200, 34], painel: [svgPainel(7), 96, 65]
  }),
  // na primeira visita chegam o guarda, que ela pode mudar, e até duas pessoas da casa; ela escolhe quem mais vem
  chega() {
    const c = casa(); if (c.shopping) return;
    c.shopping = true;
    for (const p of c.gente.filter(p => p.t !== 'bicho' && p !== c.gente[0] && (p.em || ['casa']).includes('casa')).slice(0, 2)) p.em = [...(p.em || ['casa']), 'shopping'];
    if (c.gente.length < GENTE_MAX) c.gente.push({ ...GUARDA, em: ['shopping'], pos: { shopping: ['entrada', 150, 300] } });
    Vila.salva();
  },
  reage(o, m) {
    const t = o.tipo, { eu, j } = m;
    if (t === 'escada') { andaDeEscada(o, eu, m); return true; }
    if (t === 'cavalinho') { if (eu.movel === o) m.levanta(eu); else andaDeCavalinho(o, eu, m); return true; }
    if (t === 'mapa') { // para onde ela quer ir
      m.aperta(o); SOM.toca(); m.abreRoda(o.x, m.topo(o) + 60, COMODOS.slice(1).map(c => ({ fig: c.fig, nome: c.nome, faz: () => { SOM.toca(); if (c.id !== 'praca') return m.vai(eu, { x: c.x + c.l / 2, y: 340 }); const e = m.objetos.get('escada'); m.vai(eu, m.naFrente(e), () => andaDeEscada(e, eu, m)); } }))); return true;
    }
    if (t === 'fonte') { // uma moedinha de faz de conta e um pedido
      if (o.moeda) return true; o.moeda = true; som.pula(); m.avisa('Faça um pedido!');
      j.imagem(MOEDA_1, 22).then(tx => { if (!j.vivo) return; const i = j.poe(tx).setDepth(o.i.depth + 60), v = { t: 0 }, de = { x: eu.x, y: eu.y - eu.alto * .6 }, ate = { x: o.x + 30, y: o.y - 34 }; j.move({ targets: v, t: 1, duration: 800, onUpdate: () => i.setPosition(de.x + (ate.x - de.x) * v.t, de.y + (ate.y - de.y) * v.t - Math.sin(v.t * Math.PI) * 70).setAngle(v.t * 540), onComplete: () => { i.destroy(); o.moeda = false; som.agua(); m.sobe('gota', ate.x, ate.y, 3, 20); m.sobe('estrela', o.x, m.topo(o) + 30, 3, 24); eu.alegre = m.agora() + 1.800; } }); }); return true;
    }
    if (t === 'lanches') { m.abreRoda(o.x, m.topo(o) + 24, [['pizza', 'Pizza'], ['batata', 'Batata'], ['sorvete', 'Sorvete'], ['suco', 'Suco']].map(([fig, nome]) => ({ fig, nome, faz: () => m.pega(fig) }))); return true; }
    if (t === 'ursao') { m.aperta(o); eu.alegre = m.agora() + 1.800; nota(523, 0, .25, 'sine', .07); nota(659, .2, .3, 'sine', .07); m.sobe('coracao', o.x, m.topo(o) + 30, 3); return true; }
    if (t === 'itens') {
      const [l, , , lista] = ITENS_SHOPPING[o.m], p = o.i.getTopLeft(), e = o.i.displayWidth / l, x = (m.ultimo.x - p.x) / e, y = (m.ultimo.y - p.y) / e, [k] = lista.reduce((a, b) => Math.hypot(a[1] - x, a[2] - y) <= Math.hypot(b[1] - x, b[2] - y) ? a : b);
      som.pula(); m.sobe(k, m.ultimo.x, m.ultimo.y, 1, 46); return true;
    }
    if (t === 'provador') { nota(300, 0, .12, 'triangle', .07); m.aperta(o); m.sobe('camiseta', o.x, m.topo(o) + 30, 2, 28); return true; }
    if (t === 'arara' || t === 'manequim') { nota(700, 0, .05, 'triangle', .05); nota(820, .07, .05, 'triangle', .05); j.move({ targets: o.i, angle: { from: -2, to: 2 }, duration: 160, yoyo: true, repeat: 2, onComplete: () => o.i.setAngle(0) }); m.sobe(t === 'arara' ? 'camiseta' : 'vestido', o.x, m.topo(o) + 20, 1, 34); return true; }
    if (t === 'registradora') { m.aperta(o); nota(1180, 0, .09, 'square', .035); m.sobe('sacola', o.x, m.topo(o), 1, 30); return true; }
    if (t === 'painel' || t === 'placa') { m.aperta(o); nota(880, 0, .2, 'sine', .07); nota(660, .2, .3, 'sine', .07); return true; }
    return false;
  }
};
const GUARDA = { ...pessoaNova('adulto'), id: 'guarda', papel: 'Guarda', cabelo: 'sides', corC: '#2c1b18', pele: PELES[4], roupa: 'estrela', corR: '#3f6fd0', baixo: 'calca', corB: '#33406b', corT: '#33251f' };

// ---------- comprar um brinquedo, pagando o preço ----------
const nota$ = (v, c, c2) => `<svg viewBox="0 0 74 42"><rect y="3" width="74" height="39" rx="6" fill="${c2}"/><rect width="74" height="39" rx="6" fill="${c}"/><rect x="5" y="5" width="64" height="29" rx="4" stroke="#fff" stroke-width="2" opacity=".7" fill="none"/><circle cx="37" cy="19.500" r="14" fill="#fff" opacity=".9"/><text x="37" y="27" font-family="sans-serif" font-size="21" font-weight="700" text-anchor="middle" fill="${c2}">${v}</text></svg>`;
const DINHEIRO = { 1: [MOEDA_1, 46, 46], 5: [nota$(5, '#a58be0', '#6d50b3'), 74, 42], 10: [nota$(10, '#f08a8a', '#b8474d'), 74, 42] };
async function fazBrinquedo(j) {
  // com a prática os preços crescem e, com eles, chegam a nota de 5 e a de 10
  const sabe = quantoSabe('mercado/pague'), [de, ate, tipos] = [[2, 4, [1]], [4, 7, [1]], [6, 10, [1, 5]], [8, 15, [1, 5, 10]], [11, 20, [1, 5, 10]]][sabe], k = kit(j, 2), { cena } = j, dorme = ms => new Promise(ok => j.espera(ms, ok));
  const nomes = embaralha(Object.keys(BRINQUEDOS)).sort((a, b) => temBrinquedo(a) - temBrinquedo(b)).slice(0, 6), [tCarta, tEtiqueta, tCerto] = await Promise.all([cartao(j, 108, 124), j.imagem('<svg viewBox="0 0 52 32"><path d="M10 0h36a6 6 0 0 1 6 6v20a6 6 0 0 1-6 6H10L0 16Z" fill="#ffd34d"/><circle cx="10" cy="16" r="3" fill="#fff"/></svg>', 52, 32), j.imagem(figCasa('certo'), 28)]); if (!j.vivo) return;
  k.diz('Escolha um brinquedo', 'shopping/escolha'); const cartas = [];
  const escolhido = await new Promise(async ok => {
    let foi = false;
    for (const [i, b] of nomes.entries()) {
      const preco = de + Math.random() * (ate - de + 1) | 0, c = cena.add.container(0, 0, [j.poe(tCarta), j.poe(await j.imagem(figCasa(b), 74), 0, -18), j.poe(tEtiqueta, 0, 38), j.escreve(String(preco), 4, 37, 22)]).setSize(108, 124).setInteractive(); if (!j.vivo) return;
      if (temBrinquedo(b)) c.add(j.poe(tCerto, 38, -46)); // esse já está no quarto dela
      k.lugar(c, [.5, (i % 3 - 1) * 118], i < 3 ? .36 : .62, 1, 1); cartas.push(c); c.on('pointerdown', () => { if (foi) return; foi = true; acordaSom(); SOM.toca(); k.semDica(); ok({ b, preco, c }); });
    }
  }); if (!j.vivo) return;
  const { b, preco, c } = escolhido; k.passo(1); for (const o of cartas) if (o !== c) k.tira(o); await k.leva(c, .5, .24, .95, 420); if (!j.vivo) return;

  (await k.peca('<svg viewBox="0 0 350 214"><rect width="350" height="214" rx="22" fill="#fffaf0"/><rect x="8" y="8" width="334" height="198" rx="16" stroke="#e9dcc0" stroke-width="4" stroke-dasharray="10 9" fill="none"/></svg>', 350, 214, .5, .565)).setDepth(1); if (!j.vivo) return;
  const tD = {}, bolso = {}; for (const v of tipos) tD[v] = await j.imagem(...DINHEIRO[v]); const visor = cena.add.container(0, 0, [j.poe(await j.imagem('<svg viewBox="0 0 92 62"><rect width="92" height="62" rx="14" fill="#4b4f63"/><rect x="7" y="7" width="78" height="48" rx="8" fill="#dff5df"/></svg>', 92, 62)), j.escreve('0', 0, 0, 34)]); if (!j.vivo) return;
  k.lugar(visor, [.5, 128], .24, 1, 1).setDepth(3); let soma = 0, livre = true; const postas = [], falta = () => preco - soma, melhor = () => [...tipos].reverse().find(v => v <= falta());
  const chama = () => { const v = melhor(); if (v) k.dica(bolso[v], { x: k.posto(bolso[v]).x, y: .87, toca: true }); };
  k.diz(`Pague ${preco}`, 'mercado/pague');
  await new Promise(async ok => {
    for (const [i, v] of tipos.entries()) {
      const o = cena.add.container(0, 0, [j.poe(await cartao(j, 100, 84)), j.poe(tD[v])]).setSize(100, 84).setInteractive(); if (!j.vivo) return; bolso[v] = o; k.lugar(o, [.5, (i - (tipos.length - 1) / 2) * 114], .87, 1, 1).setDepth(8);
      o.on('pointerdown', () => {
        if (!livre || !falta()) return; acordaSom(); k.semDica();
        if (v > falta()) { nota(300, 0, .1, 'sine', .06); k.diz('Esse passa do preço', '', false, true); j.espera(1600, () => { if (falta()) k.diz(`Pague ${preco}`, '', false, true); }); const x = o.x; j.move({ targets: o, x: { from: x - 6, to: x + 6 }, duration: 80, yoyo: true, repeat: 2, onComplete: () => { o.x = x; } }); return chama(); }
        const n = postas.length, m = k.lugar(j.poe(tD[v]), k.posto(o).x, .87).setDepth(20); postas.push(m); soma += v; visor.list[1].setText(String(soma)); fala('contas/n' + soma); nota(480 + soma * 22, 0, .08, 'sine', .07);
        const e = v > 1 ? .82 : preco > 10 ? .86 : 1; k.leva(m, [.5, (n % 5 - 2) * 64], .565 + ((n / 5 | 0) - (preco > 15 ? 1.500 : preco > 10 ? 1 : preco > 5 ? .5 : 0)) * (preco > 15 ? .085 : .1), e, 260);
        if (falta()) return chama(); livre = false; k.aprendeu(); j.espera(900, ok);
      });
    }
    chama();
  }); if (!j.vivo) return;
  k.diz('Tudo pago! Obrigada!', 'mercado/pago'); SOM.pronto(); casa().tem['brinquedo-' + b] = true; Vila.salva(); for (const o of [...postas, ...Object.values(bolso), visor]) k.tira(o);
  const sacola = (await k.peca(figCasa('sacola'), 170, 170, .5, .6)).setDepth(12), item = (await k.peca(figCasa(b), 92, 92, .5, .24)).setDepth(11); if (!j.vivo) return; k.tira(c);
  await dorme(900); if (!j.vivo) return; await k.leva(item, .5, .56, .7, 700); if (!j.vivo) return; k.tira(item); som.pula(); k.diz('Ele vai para o seu quarto!', '', false, true); await dorme(1900); if (j.vivo) k.termina(.5, .6);
}

// ---------- provar roupas ----------
async function fazProvar(j) {
  const eu = euDaCasa(), veste = { ...eu }, k = kit(j, 2), { cena } = j, outras = (l, atual, n) => embaralha(l.filter(x => x !== atual)).slice(0, n); let boneco = null, trocando = false, feito = false;
  cena.events.on('update', t => boneco && mexePessoa(boneco, t / 1000, j.calmo));
  (await k.peca('<svg viewBox="0 0 240 300"><rect width="240" height="300" rx="120" fill="#fff"/><rect x="10" y="10" width="220" height="280" rx="110" fill="#d6effa"/><path d="M60 40q-26 30-28 90" stroke="#fff" stroke-width="12" stroke-linecap="round" fill="none"/></svg>', 240, 300, .5, .355)).setDepth(1);
  const quem = async () => { const g = await poePessoa(j, veste, Math.min(2, 236 / alturaDe(eu))); if (!j.vivo) return; const antes = boneco; boneco = g; k.lugar(g.c, .5, .595, 1, 1); g.c.setDepth(5); if (antes) k.tira(antes.c); };
  await quem(); if (!j.vivo) return;
  // duas camisetas, duas peças de baixo, um tênis e um enfeite; tocar de novo volta para a roupa dela
  const [c1, c2] = outras(CORES_ROUPA, eu.corR, 2), [e1, e2] = outras(Object.keys(ESTAMPAS), eu.roupa, 2), [b1, b2] = outras(CORES_ROUPA.filter(c => c !== '#ffffff'), eu.corB, 2), [t1, t2] = embaralha(Object.keys(BAIXOS)), [tenis] = outras(CORES_ROUPA, eu.corT, 1), [oculos] = outras(OCULOS.slice(1), eu.oculos, 1), [enfeite] = outras(Object.keys(ENFEITES_CABELO).slice(1), eu.enfeite, 1), usaOculos = Math.random() < .5;
  const rosto = o => [svgCabeca({ ...eu, ...o }), [36, 10, 192, 192], [66, 66]];
  const PECAS = [[{ corR: c1, roupa: e1 }, 'camiseta'], [{ corR: c2, roupa: e2 }, 'camiseta'], [usaOculos ? { oculos } : { enfeite }, 'rosto'], [{ corB: b1, baixo: t1 }, 'baixo'], [{ corB: b2, baixo: t2 }, 'baixo'], [{ corT: tenis }, 'tenis']];
  const fundo = await cartao(j, 112, 80), marca = await j.imagem(figCasa('certo'), 26), pano = (await k.peca(svgCortina, 190, 227, [.5, -95], .38)).setOrigin(0, .5).setDepth(9).setVisible(false), certos = []; if (!j.vivo) return;
  const usa = o => Object.entries(o).every(([c, v]) => veste[c] === v), confere = () => certos.forEach((c, i) => c.setVisible(usa(PECAS[i][0])));
  let pronto = null; const NELA = { x: .5, y: .4 };
  async function troca(o) { // a cortina fecha enquanto ela troca
    trocando = true; const s = k.u * k.posto(pano).z; pano.setVisible(true); nota(300, 0, .12, 'triangle', .07); await new Promise(ok => j.move({ targets: pano, scaleX: { from: s * .1, to: s }, duration: 380, onComplete: ok })); if (!j.vivo) return;
    const tira = usa(o); for (const [c, v] of Object.entries(o)) veste[c] = tira ? eu[c] : v; await quem(); if (!j.vivo) return; confere(); await new Promise(ok => j.espera(350, ok)); if (!j.vivo) return;
    nota(360, 0, .12, 'triangle', .07); await new Promise(ok => j.move({ targets: pano, scaleX: { from: s, to: s * .1 }, duration: 380, onComplete: ok })); if (!j.vivo) return;
    pano.setVisible(false); trocando = false; boneco.alegre = cena.time.now / 1000 + 1.300; j.brilha(j.l / 2, j.a * .36, 80, 7); k.passo(1); if (!pronto.visible) { pronto.setVisible(true); k.diz('Prove outra ou leve essa', '', false, true); }
  }
  async function oferece(i, primeira) {
    const [o, tipo] = PECAS[i], [desenho, vb, [l, a]] = tipo === 'rosto' ? rosto(o) : pecaDeRoupa(tipo, { ...eu, ...o }), x = [.5, (i % 3 - 1) * 120], y = .705 + (i / 3 | 0) * .13;
    if (primeira) { k.lugar(j.poe(fundo), x, y).setDepth(3); certos[i] = k.lugar(j.poe(marca), [.5, x[1] + 44], y - .045).setDepth(25).setVisible(false); }
    const p = (await k.peca(`<svg viewBox="${vb.join(' ')}">${desenho}</svg>`, l, a, x, y - .004, Math.min(1, 66 / a))).setDepth(20); if (!j.vivo || feito) return;
    // enquanto a cortina está fechada, a peça só volta para o lugar
    k.solta(p, NELA, async () => { k.tira(p); oferece(i); if (!trocando && !feito) await troca(o); }, 150); if (primeira && !i) k.dica(p, NELA);
  }
  pronto = (await j.botao('Vou levar!', () => {
    if (feito || trocando) return; feito = true; acordaSom(); SOM.toca(); k.semDica(); for (const c of ['roupa', 'corR', 'baixo', 'corB', 'corT', 'oculos', 'enfeite']) if (veste[c] !== eu[c]) eu[c] = veste[c]; Vila.salva(); boneco.alegre = 1e9; pronto.setVisible(false); j.espera(300, () => k.termina(.5, .36));
  })).setVisible(false).setDepth(30); if (!j.vivo) return; k.lugar(pronto, .5, .945, .92, 1);
  k.diz('Arraste a roupa para provar', 'shopping/prove'); for (let i = 0; i < 6; i++) await oferece(i, true); confere();
}

// ---------- pedir um lanche: escolher, esperar a senha e levar a bandeja ----------
async function fazPedido(j) {
  const sabe = quantoSabe('shopping/senha'), [de, ate] = [[3, 5], [5, 10], [8, 13], [11, 17], [14, 20]][sabe], minha = de + Math.random() * (ate - de + 1) | 0, k = kit(j, 3), { cena } = j, dorme = ms => new Promise(ok => j.espera(ms, ok));
  const NOMES = { pizza: 'Pizza', hamburguer: 'Hambúrguer', batata: 'Batata', cachorroquente: 'Cachorro\nquente', suco: 'Suco', sorvete: 'Sorvete' }, tCarta = await cartao(j, 112, 128); await carregaMoveis(j); if (!j.vivo) return;
  k.diz('O que você quer comer?', 'casa/comer'); const cartas = [];
  const lanche = await new Promise(async ok => {
    let foi = false;
    for (const [i, [f, nome]] of Object.entries(NOMES).entries()) {
      const t = j.escreve(nome, 0, 38, nome.includes('\n') ? 15 : 18).setAlign('center').setLineSpacing(-3), c = cena.add.container(0, 0, [j.poe(tCarta), j.poe(await j.imagem(figCasa(f), 72), 0, -16), t]).setSize(112, 128).setInteractive(); if (!j.vivo) return; t.setScale(Math.min(1, 98 / t.width));
      k.lugar(c, [.5, (i % 3 - 1) * 120], i < 3 ? .38 : .65, 1, 1); cartas.push(c); c.on('pointerdown', () => { if (foi) return; foi = true; acordaSom(); SOM.toca(); fala('comida/' + f); ok(f); });
    }
  }); if (!j.vivo) return; k.passo(1); await dorme(700); if (!j.vivo) return; cartas.forEach(o => k.tira(o));

  // a senha: o painel chama um número por vez, até chegar no dela
  let vez = Math.max(1, minha - 3), livre = false; const g = await poePessoa(j, { ...pessoaNova('adulto'), cabelo: 'bun', corR: '#ff9a3d', pele: PELES[3] }, 1.500); if (!j.vivo) return; k.lugar(g.c, .5, .735, 1, 1).setDepth(3); cena.events.on('update', t => mexePessoa(g, t / 1000, j.calmo));
  const balcao = (await k.peca('<svg viewBox="0 0 400 130" preserveAspectRatio="none"><path d="M0 0h400v130H0Z" fill="#d2595c"/><path d="M0 0h400v18H0Z" fill="#fffaf0"/><path d="M0 46h400v50H0Z" fill="#c9484c"/></svg>', 1400, 130, .5, .665)).setDepth(6);
  const painel = cena.add.container(0, 0, [j.poe(await j.imagem('<svg viewBox="0 0 190 116"><rect width="190" height="116" rx="20" fill="#33251f"/><rect x="10" y="10" width="170" height="96" rx="12" fill="#4b4f63"/></svg>', 190, 116)), j.escreve(String(vez), 0, 0, 74, '#ffd34d')]), senha = cena.add.container(0, 0, [j.poe(await j.imagem('<svg viewBox="0 0 170 116"><path d="M10 0h150a10 10 0 0 1 10 10v30a18 18 0 0 0 0 36v30a10 10 0 0 1-10 10H10a10 10 0 0 1-10-10V76a18 18 0 0 0 0-36V10A10 10 0 0 1 10 0Z" fill="#fffaf0"/><path d="M30 14h110v88H30Z" stroke="#ef5da0" stroke-width="4" stroke-dasharray="8 7" fill="none"/></svg>', 170, 116)), j.escreve(String(minha), 0, 0, 60)]).setSize(170, 116).setInteractive(); if (!j.vivo) return;
  k.lugar(painel, .5, .225, 1, 1).setDepth(4); k.lugar(senha, .5, .87, 1, 1).setDepth(10); som.pula(); k.diz('Sua senha é ' + minha, 'shopping/senha'); fala('contas/n' + minha); await dorme(2300); if (!j.vivo) return;
  k.diz('Espere o seu número', '', false, true);
  await new Promise(ok => {
    let acabou = false; const ALVO = { x: .5, y: .87, toca: true };
    const chama = () => { nota(880, 0, .25, 'sine', .09); nota(660, .22, .35, 'sine', .08); painel.list[1].setText(String(vez)); const s = k.u; j.move({ targets: painel, scale: { from: s * 1.120, to: s }, duration: 260 }); j.espera(500, () => { if (j.vivo && !acabou) fala('contas/n' + vez); }); if (vez === minha) { livre = true; k.dica(senha, ALVO); } else j.espera(2700, () => { vez++; chama(); }); };
    senha.on('pointerdown', () => { if (acabou) return; acordaSom(); k.semDica(); if (livre) { acabou = true; k.aprendeu(); SOM.pronto(); return ok(); } nota(330, 0, .1, 'sine', .06); k.diz('Ainda não é a sua vez', '', false, true); j.espera(1700, () => { if (!acabou) k.diz('Espere o seu número', '', false, true); }); });
    chama();
  }); if (!j.vivo) return; k.passo(2); g.alegre = cena.time.now / 1000 + 2; k.tira(senha);

  // a bandeja vai para a mesa; depois, no shopping, ela já está com o lanche na mão
  const bandeja = cena.add.container(0, 0, [j.poe(await j.imagem('<svg viewBox="0 0 170 70"><ellipse cx="85" cy="40" rx="84" ry="28" fill="#8a5a34"/><ellipse cx="85" cy="34" rx="84" ry="28" fill="#c98d59"/><ellipse cx="85" cy="33" rx="50" ry="16" fill="#fff"/></svg>', 170, 70), 0, 30), j.poe(await j.imagem(figCasa(lanche), 92), 0, -6)]).setSize(180, 130); if (!j.vivo) return;
  k.lugar(bandeja, .5, .57, 1, 1).setDepth(20); const mesa = k.movel('mesa', .5, .985, 1.500).setDepth(8), NELA = { x: .5, y: .81, e: .85 }; mesa.setAlpha(0); j.move({ targets: mesa, alpha: 1, duration: 300 }); k.diz('Leve para a mesa', 'casa/leve');
  await new Promise(ok => { k.solta(bandeja, NELA, ok, 130); k.dica(bandeja, NELA); }); if (!j.vivo) return; lanchePronto = lanche; k.termina(.5, .75);
}

// ---------- pedir ajuda: parar, achar quem trabalha ali e dizer o nome ----------
async function fazAjuda(j) {
  const k = kit(j, 3), { cena } = j, dorme = ms => new Promise(ok => j.espera(ms, ok)), gente = [], ela = elaMesma(); let anda = null;
  cena.events.on('update', t => { for (const g of gente) mexePessoa(g, t / 1000, j.calmo); });
  const entra = async (p, x, y, e) => { const g = await poePessoa(j, p, e); if (!j.vivo) return g; k.lugar(g.c, x, y, 1, 1).setDepth(5); gente.push(g); return g; }, sai = g => { gente.splice(gente.indexOf(g), 1); k.tira(g.c); };
  await k.peca('<svg viewBox="0 0 400 260" preserveAspectRatio="none"><path d="M0 0h400v260H0Z" fill="#dfe7f2"/><path d="M0 0h400v10H0Z" fill="#c3cddd"/></svg>', 1400, 260, .5, .78); if (!j.vivo) return;

  const eu = await entra(ela, -.1, .62, 1.700); if (!j.vivo) return; eu.anda = true; await k.leva(eu.c, .3, .62, 1, 1000); if (!j.vivo) return;
  k.diz('Se você se perder, pare!', 'shopping/pare'); anda = j.move({ targets: eu.c, x: j.l * .62, duration: 9000, onUpdate: () => { const p = k.posto(eu.c); p.x = eu.c.x / j.l; } });
  const pare = cena.add.container(0, 0, [j.poe(await j.imagem('<svg viewBox="0 0 150 150"><path d="M46 4h58l42 42v58l-42 42H46L4 104V46Z" fill="#c9484c"/><path d="M49 12h52l37 37v52l-37 37H49l-37-37V49Z" stroke="#fff" stroke-width="5" fill="none"/></svg>', 150, 150)), j.escreve('PARE', 0, 0, 40, '#fff')]).setSize(150, 150).setInteractive(); if (!j.vivo) return;
  k.lugar(pare, .5, .84, .95, 1).setDepth(20); k.dica(pare, { x: .5, y: .84, toca: true });
  await new Promise(ok => pare.once('pointerdown', ok)); if (!j.vivo) return; acordaSom(); k.semDica(); k.aprendeu(); anda.stop(); eu.anda = false; SOM.toca(); k.passo(1); k.tira(pare); await k.leva(eu.c, .5, .985, .82, 600); if (!j.vivo) return; eu.c.setDepth(12);

  // quem trabalha no shopping usa crachá
  k.diz('Quem usa crachá pode ajudar', 'shopping/cracha'); const guarda = casa().gente.find(p => p.id === 'guarda') || GUARDA, tCracha = await j.imagem(figCasa('cracha'), 40); if (!j.vivo) return;
  const lista = embaralha([guarda, { ...pessoaNova('adulto'), cabelo: 'straight02', corR: '#ff9a3d', corB: '#8674cf' }, { ...pessoaNova('idoso'), corR: '#58b880' }]), tres = [];
  for (const [i, p] of lista.entries()) { const g = await entra(p, .19 + i * .31, .6, 1.450); if (!j.vivo) return; if (p === guarda) g.c.add(j.poe(tCracha, 0, g.yB + 30 * g.k)); tres.push(g); }
  const g = tres[lista.indexOf(guarda)], xg = .19 + lista.indexOf(guarda) * .31;
  await new Promise(ok => {
    const ALVO = { x: xg, y: .5, toca: true }; let foi = false; k.dica(g.c, ALVO);
    for (const q of tres) { const z = cena.add.zone(0, 0, 108, 210).setDepth(30); q.zona = k.lugar(z, k.posto(q.c).x, .45, 1, 1).setInteractive(); z.on('pointerdown', () => {
      if (foi) return; acordaSom(); k.semDica(); if (q === g) { foi = true; k.aprendeu(); SOM.toca(); return ok(); }
      nota(330, 0, .1, 'sine', .06); k.diz('Procure o crachá', '', false, true); const x = q.c.x; j.move({ targets: q.c, x: { from: x - 5, to: x + 5 }, duration: 90, yoyo: true, repeat: 2, onComplete: () => { q.c.x = x; } }); k.dica(g.c, ALVO); }); }
  }); if (!j.vivo) return; k.passo(2); g.alegre = cena.time.now / 1000 + 1.500; for (const q of tres) { k.tira(q.zona); if (q !== g) sai(q); } await Promise.all([k.leva(g.c, .68, .62, 1.150, 600), k.leva(eu.c, .28, .62, .95, 600)]); if (!j.vivo) return;

  k.diz('Diga o seu nome', 'shopping/nome'); const nome = ela.nome || 'Meu nome', carta = cena.add.container(0, 0, [j.poe(await j.imagem('<svg viewBox="0 0 280 110"><path d="M60 26 76 2l20 24Z" fill="#fff"/><rect y="22" width="280" height="86" rx="26" fill="#fff"/></svg>', 280, 110)), j.escreve(nome, 0, 11, 38)]).setSize(280, 110).setInteractive(); if (!j.vivo) return;
  carta.list[1].setScale(Math.min(1, 244 / carta.list[1].width)); k.lugar(carta, .5, .82, 1, 1).setDepth(20); k.dica(carta, { x: .5, y: .84, toca: true });
  await new Promise(ok => carta.once('pointerdown', ok)); if (!j.vivo) return; acordaSom(); k.semDica(); k.aprendeu(); SOM.toca(); if (Voz.tem('gente-' + ela.id)) fala('gente-' + ela.id); await k.leva(carta, .4, .2, .85, 450); await dorme(1300); if (!j.vivo) return; k.tira(carta);
  k.diz('Claro! Eu ajudo você', 'escola/ajudo', false, true); g.alegre = cena.time.now / 1000 + 1.500; await dorme(1900); if (!j.vivo) return;
  // e a pessoa que veio com ela chega
  const adulto = casa().gente.find(p => p.t === 'adulto' && !p.papel && p !== ela) || pessoaNova('adulto'), a = await entra(adulto, 1.200, .66, 1.700); if (!j.vivo) return; a.c.setDepth(6); a.anda = true; a.vira = -1; await Promise.all([k.leva(a.c, .5, .64, .86, 1200), k.leva(eu.c, .19, .64, .84, 900), k.leva(g.c, .82, .64, .95, 900)]); if (!j.vivo) return; a.anda = false;
  a.alegre = eu.alegre = g.alegre = 1e9; SOM.pronto(); k.diz('Achou! Você está segura', '', false, true); await dorme(1800); if (j.vivo) k.termina(.4, .45);
}
