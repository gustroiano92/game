// A padaria: outro lugar do mundo (veja dados.js). Ela faz o pão do começo ao fim, e quem mexe no forno é um adulto; enfeita um
// bolo, que fica exposto; e atende no balcão, contando o que cada pessoa pediu. O pão que ela fez vai para a vitrine.
const COMODOS_PADARIA = [
  { id: 'balcao', nome: 'Balcão', fig: 'pao', l: 560, cor: [2, 3], luz: [142, 104] },
  { id: 'cozinha', nome: 'Cozinha', fig: 'tigela', l: 540, cor: [3, 4], janela: [236, 16], luz: [494, 100] },
  { id: 'mesinhas', nome: 'Mesinhas', fig: 'bolo', l: 540, cor: [6, 1], janela: [150, 18], luz: [290, 100] }
];
const BASE_PADARIA = {
  porta: ['balcao', 66, 0], capacho: ['balcao', 66, 252], gondola: ['balcao', 228, 216], itens1: ['balcao', 228, 216], placa: ['balcao', 372, 96], cardapio: ['balcao', 506, 0], vitrine: ['balcao', 330, 400], registradora: ['balcao', 414, 274], sino: ['balcao', 238, 272], flores: ['balcao', 326, 272], monstera: ['balcao', 46, 470], lixeira: ['balcao', 510, 460],
  forno: ['cozinha', 100, 0], piacozinha: ['cozinha', 280, 0], balcao: ['cozinha', 424, 0], farinha: ['cozinha', 392, 192], itens2: ['cozinha', 456, 192], bancada: ['cozinha', 270, 400], tigela: ['cozinha', 228, 348], rolo: ['cozinha', 304, 350],
  bolodela: ['mesinhas', 66, 262], radio: ['mesinhas', 372, 206], mesalado: ['mesinhas', 372, 262], monstera2: ['mesinhas', 484, 0], mesa: ['mesinhas', 176, 420], mesa2: ['mesinhas', 420, 430]
};
const ATIVIDADES_PADARIA = {
  pao: { nome: 'Fazer pão', movel: 'bancada', fig: 'pao', rotina: [], monta: j => fazPao(j) },
  bolo: { nome: 'Enfeitar o bolo', movel: 'bolodela', fig: 'bolo', rotina: [], monta: j => fazBolo(j) },
  atender: { nome: 'Atender', movel: 'vitrine', fig: 'sacola', rotina: [], monta: j => fazAtender(j) }
};
// pães que ela pode fazer: a figura, e o nome que aparece
const FORMAS_PAO = { pao: 'Pão', baguete: 'Baguete', croissant: 'Croissant', rosquinha: 'Rosquinha' };

// ---------- desenhos ----------
const ITENS_PADARIA = {
  itens1: [141, 225, 32, [...fileira('baguete', 4, 33, 50, 25), ...fileira('pao', 4, 33, 84, 25), ...fileira('croissant', 4, 33, 118, 25), ...fileira('pao', 4, 33, 153, 25)]],
  itens2: [70, 40, 34, [['ovo', 16, 21], ['leite', 48, 19]]]
};
const svgItensPadaria = m => { const [l, a, t, lista] = ITENS_PADARIA[m]; return `<svg viewBox="0 0 ${l} ${a}">${lista.map(([k, x, y]) => soFig(k, x - t / 2, y - t / 2, t)).join('')}</svg>`; };
// a vitrine de vidro; na prateleira de cima fica a última fornada dela
function svgVitrine() {
  const minha = (casa().fornada || []).filter(p => FORMAS_PAO[p]).slice(-6), cima = minha.length ? minha : ['pao', 'pao', 'croissant', 'croissant'], passo = 206 / cima.length;
  return `<svg viewBox="0 0 250 134"><rect x="2" y="84" width="246" height="50" rx="10" fill="#b57a48"/><path d="M2 98h246" stroke="#8a5a34" stroke-width="4"/><g fill="#c98d59"><rect x="16" y="106" width="64" height="20" rx="6"/><rect x="93" y="106" width="64" height="20" rx="6"/><rect x="170" y="106" width="64" height="20" rx="6"/></g>
    <rect x="8" y="6" width="234" height="82" rx="10" fill="#d6effa"/><path d="M8 46h234" stroke="#8dbccd" stroke-width="4"/>${cima.map((k, i) => soFig(k, 22 + (i + .5) * passo - 17, 11, 34)).join('')}${['rosquinha', 'bolinho', 'biscoito', 'rosquinha', 'bolinho', 'bolo'].map((k, i) => soFig(k, 20 + i * 36, 50, 34)).join('')}
    <path d="M22 14h20L24 60V20q0-6-2-6Z" fill="#fff" opacity=".6"/><rect x="8" y="6" width="234" height="82" rx="10" stroke="#8fbfd8" stroke-width="4" fill="none"/><rect y="0" width="250" height="11" rx="5" fill="#fffaf0"/></svg>`;
}
const FARINHA = '<svg viewBox="0 0 70 84"><path d="M10 14q25 8 50 0l6 58q0 10-10 10H14Q4 82 4 72Z" fill="#fffaf0"/><path d="M10 14q25 8 50 0l1 12q-26 9-52 0Z" fill="#e9dcc0"/><path d="M12 4q23 7 46 0l2 11q-25 8-50 0Z" fill="#f5ead2"/><circle cx="35" cy="52" r="17" fill="#ffd34d"/><path d="M35 64V42m0 6q-9 0-9-9 9 0 9 9Zm0 0q9 0 9-9-9 0-9 9Zm0 10q-9 0-9-9 9 0 9 9Zm0 0q9 0 9-9-9 0-9 9Z" stroke="#b8742c" stroke-width="2.500" fill="#e2a04a" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// o bolo, em 260 x 190, com o meio em (130, 110); a cobertura é da cor que ela escolher
const COBERTURAS = ['#ff9ec4', '#fffaf0', '#8a4b2a', '#8fd0f0', '#b9e59a', '#ffd97a'];
function svgBolo(cor) {
  const c = COBERTURAS.includes(cor) ? cor : COBERTURAS[0], e = escuro(c), andar = (x, y, l, a, r) => `<path d="M${x - l / 2} ${y}v${a}a${l / 2} ${r} 0 0 0 ${l} 0V${y}Z" fill="#e2a45a"/><path d="M${x - l / 2} ${y + a * .62}a${l / 2} ${r} 0 0 0 ${l} 0" stroke="#fff3d6" stroke-width="7" fill="none"/>
    <path d="M${x - l / 2} ${y}${Array.from({ length: 6 }, (_, i) => { const f = Math.sin((i + .5) / 6 * Math.PI) * r, g = Math.sin((i + 1) / 6 * Math.PI) * r; return `Q${x - l / 2 + (i + .5) * l / 6} ${y + f + 40 + i % 2 * 10} ${x - l / 2 + (i + 1) * l / 6} ${y + g + 10}`; }).join('')}V${y}Z" fill="${e}"/><ellipse cx="${x}" cy="${y}" rx="${l / 2}" ry="${r}" fill="${c}"/><ellipse cx="${x - l * .12}" cy="${y - r * .3}" rx="${l * .26}" ry="${r * .32}" fill="#fff" opacity=".35"/>`;
  return `<svg viewBox="0 0 260 190"><ellipse cx="130" cy="156" rx="130" ry="32" fill="#c9d3e4"/><ellipse cx="130" cy="150" rx="130" ry="32" fill="#fff"/>${andar(130, 92, 216, 54, 26)}${andar(130, 40, 140, 44, 18)}</svg>`;
}
const soFigura = (k, l) => [l, l, `<svg width="${l}" height="${l}" viewBox="0 0 32 32">${FIG_CASA[k]}</svg>`];
const PECAS_BOLO = { morango: soFigura('morango', 38), cereja: soFigura('cereja', 38), vela: soFigura('vela', 50), coracao: soFigura('coracao', 32), estrela: soFigura('estrela', 34), confeito: soFigura('confeito', 34), pirulito: soFigura('pirulito', 46) };
const svgPecaBolo = p => { const [l, a, d] = PECAS_BOLO[p]; return `<svg viewBox="0 0 ${l} ${a}">${d}</svg>`; };
const BOLO_NOVO = { cor: COBERTURAS[0], pecas: [['morango', -34, -60], ['morango', 0, -54], ['morango', 34, -60]] };
// a nuvem guarda a cor e as peças em separado, então uma pode chegar sem a outra
const boloDela = () => { const b = casa().bolo; return b ? { cor: COBERTURAS.includes(b.cor) ? b.cor : COBERTURAS[0], pecas: Array.isArray(b.pecas) ? b.pecas : [] } : BOLO_NOVO; };
// o bolo dela no pedestal
function svgPedestal() {
  const b = boloDela();
  return `<svg viewBox="-150 -170 300 360"><path d="M-20 60h40l10 100h-60Z" fill="#c3cddd"/><ellipse cy="164" rx="70" ry="18" fill="#8fa0b8"/><ellipse cy="160" rx="70" ry="18" fill="#c3cddd"/><svg x="-130" y="-110" width="260" height="190" viewBox="0 0 260 190">${svgBolo(b.cor).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>${[...b.pecas].filter(([p]) => PECAS_BOLO[p]).sort((a, c) => a[2] - c[2]).map(([p, x, y]) => { const [l, a, d] = PECAS_BOLO[p]; return `<g transform="translate(${+x - l / 2} ${+y - a})">${d}</g>`; }).join('')}</svg>`;
}
// a massa antes de assar: a mesma figura, bem clarinha
const claro = c => { const n = parseInt(c.length === 4 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1), 16), f = [255, 240, 208]; return '#' + [16, 8, 0].map((d, i) => Math.round((n >> d & 255) * .3 + f[i] * .7).toString(16).padStart(2, '0')).join(''); };
const figCrua = k => `<svg viewBox="0 0 32 32">${FIG_CASA[k].replace(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi, claro)}</svg>`;

MUNDO.padaria = {
  nome: 'Padaria', imagem: 'padaria', medidas: MEDIDAS_PADARIA, comodos: COMODOS_PADARIA, base: BASE_PADARIA, atividades: ATIVIDADES_PADARIA, lembretes: {},
  aqui: 'Na padaria', volta: 'Voltar para a padaria',
  falas: ['casa/maos', 'casa/paramesa', 'casa/nome', 'casa/sozinha', 'parque/sinal', 'mercado/foradalista', 'mercado/pago', 'comida/ovo', 'comida/leite', 'comida/pao', 'comida/bolo', 'comida/biscoito', 'comida/suco'],
  vida: {
    sempre: ['mesa:mesa:paozinho', 'mesa:mesa:bolo', 'mesa:mesa:rosquinha', 'mesa:mesa:suco', 'perto:vitrine:coracao', 'perto:gondola:pao', 'perto:bolodela:coracao', 'perto:radio:musica', 'visita', 'visita', 'passeia'],
    adulto: ['mesa:mesa:paozinho', 'mesa:mesa:croissant', 'mesa:mesa:suco', 'perto:gondola:coracao', 'perto:vitrine:coracao', 'perto:bolodela:coracao', 'visita', 'visita'],
    padeira: ['atras:vitrine:coracao', 'atras:vitrine', 'perto:forno:pao', 'perto:bancada:coracao', 'perto:balcao:tigela', 'perto:piacozinha:bolhas']
  },
  desenhos: () => ({
    ...Object.fromEntries(Object.entries(ITENS_PADARIA).map(([m, [l, a]]) => [m, [svgItensPadaria(m), l, a]])), vitrine: [svgVitrine(), 250, 134, 34], registradora: [REGISTRADORA, 74, 66], sino: [figCasa('sino'), 38, 38],
    placa: [svgPlaca(['pao', 'bolo'], '#e08a3c'), 96, 56], farinha: [FARINHA, 46, 55], tigela: [figCasa('tigela'), 54, 54], bolodela: [svgPedestal(), 125, 150, 24]
  }),
  // na primeira visita chegam quem faz o pão, que ela pode mudar, e até duas pessoas da casa; ela escolhe quem mais vem
  chega() {
    const c = casa(); if (c.padaria) return;
    c.padaria = true;
    for (const p of c.gente.filter(p => p.t !== 'bicho' && p !== c.gente[0] && (p.em || ['casa']).includes('casa')).slice(0, 2)) p.em = [...(p.em || ['casa']), 'padaria'];
    if (c.gente.length < GENTE_MAX) c.gente.push({ ...pessoaNova('adulto'), id: 'padeira', papel: 'Padeira', cabelo: 'bun', corC: '#724133', pele: PELES[1], roupa: 'coracao', corR: '#ffffff', baixo: 'calca', corB: '#e08a3c', corT: '#33251f', em: ['padaria'], pos: { padaria: ['balcao', 330, 330] } });
    Vila.salva();
  },
  reage(o, m) {
    const t = o.tipo, { eu } = m;
    if (t === 'vitrine') {
      if (eu.mao) return false;
      m.abreRoda(o.x, m.topo(o) + 10, [['paozinho', 'Pão'], ['rosquinha', 'Rosquinha'], ['bolo', 'Bolo'], ['suco', 'Suco']].map(([fig, nome]) => ({ fig, nome, faz: () => m.pega(fig) }))); return true;
    }
    if (t === 'itens') { m.aperta(o); som.pula(); if (o.m === 'itens1') m.avisa('PÃO', 'comida/pao'); else m.sobe('ovo', o.x, m.topo(o), 1, 30); return true; }
    if (t === 'forno') { m.aperta(o); nota(220, 0, .3, 'sine', .05); m.avisa('O forno é só com um adulto', ''); return true; }
    if (t === 'registradora') { m.aperta(o); nota(1180, 0, .09, 'square', .035); m.sobe('sacola', o.x, m.topo(o), 1, 30); return true; }
    if (t === 'sino') { m.aperta(o); nota(1560, 0, .5, 'sine', .08); nota(2340, 0, .3, 'sine', .03); m.sobe('musica', o.x, m.topo(o), 1, 26); return true; }
    if (t === 'bolodela') { m.aperta(o); som.pula(); m.sobe('estrela', o.x, m.topo(o) + 20, 3, 26); return true; }
    if (['bancada', 'tigela', 'rolo', 'farinha', 'balcao', 'gondola', 'placa', 'mesalado'].includes(t)) { m.aperta(o); som.pula(); m.sobe({ gondola: 'pao', mesalado: 'coracao' }[t] || 'tigela', o.x, m.topo(o) + 6, 1, 28); return true; }
    return false;
  }
};
// o adulto que ajuda no forno: quem faz o pão, ou outro adulto que ela trouxe
const adultoDaPadaria = () => { const l = casa().gente.filter(p => p.t === 'adulto' && (p.em || ['casa']).includes('padaria')); return l.find(p => p.id === 'padeira') || l[0] || { ...pessoaNova('adulto'), id: 'padeira' }; };

// ---------- fazer pão ----------
async function fazPao(j) {
  const k = kit(j, 5), { cena } = j, dorme = ms => new Promise(ok => j.espera(ms, ok)); let gente = null;
  cena.events.on('update', t => gente && mexePessoa(gente, t / 1000, j.calmo));
  await carregaMoveis(j); if (!j.vivo || !await lavaAsMaos(j, k)) return;
  k.passo(1);
  const mesa = (await k.peca('<svg viewBox="0 0 400 330" preserveAspectRatio="none"><path d="M0 0h400v330H0Z" fill="#c98d59"/><path d="M0 0h400v14H0Z" fill="#e0ab78"/><path d="M0 120h400M0 226h400" stroke="#b57a48" stroke-width="4"/></svg>', 1400, 330, .5, .75)).setDepth(0); if (!j.vivo) return;

  // farinha, ovo e leite na tigela
  const fundo = (await k.peca('<svg viewBox="0 0 250 150"><ellipse cx="125" cy="44" rx="123" ry="40" fill="#3f8fc0"/><ellipse cx="125" cy="46" rx="108" ry="31" fill="#2f77a4"/></svg>', 250, 150, .5, .5)).setDepth(4), mistura = (await k.peca('<svg viewBox="0 0 200 56"><ellipse cx="100" cy="28" rx="98" ry="26" fill="#f3dcae"/><path d="M40 26q30-16 60-4t60-4" stroke="#fff3d6" stroke-width="8" stroke-linecap="round" fill="none"/></svg>', 200, 56, .5, .46, .2)).setDepth(5).setVisible(false);
  const frente = (await k.peca('<svg viewBox="0 0 250 150"><path d="M2 46q6 92 78 102h90q72-10 78-102-34 38-123 38T2 46Z" fill="#5db3e4"/><path d="M2 46q34 38 123 38t123-38" stroke="#a9def0" stroke-width="7" fill="none"/><path d="M30 92q14 34 44 44" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".5"/></svg>', 250, 150, .5, .5)).setDepth(9); if (!j.vivo) return;
  const DENTRO = { x: .5, y: .4, e: .7 }, coisas = []; let foram = 0;
  for (const [i, n] of ['farinha', 'ovo', 'leite'].entries()) { const o = (await k.peca(n === 'farinha' ? FARINHA : figCasa(n), n === 'farinha' ? 80 : 88, n === 'farinha' ? 96 : 88, .2 + i * .3, .84)).setDepth(20); if (!j.vivo) return; coisas.push({ o, n }); }
  const proxima = () => { const c = coisas.find(c => !c.foi); if (c) k.dica(c.o, DENTRO); };
  k.diz('Ponha tudo na tigela', 'padaria/tigela');
  await new Promise(ok => {
    for (const c of coisas) k.solta(c.o, DENTRO, async () => {
      c.foi = true; if (c.n !== 'farinha') fala('comida/' + c.n); await dorme(150); if (!j.vivo) return; c.o.setDepth(6); await k.leva(c.o, .5, .48, .15, 260); if (!j.vivo) return; k.tira(c.o); som.pula();
      mistura.setVisible(true); k.leva(mistura, .5, .46, .4 + ++foram * .2, 260); if (foram < 3) proxima(); else j.espera(700, ok);
    }, 130);
    proxima();
  }); if (!j.vivo) return;

  // amassar: tocar ou esfregar, sem pressa
  k.passo(2); for (const o of [fundo, frente, mistura]) k.tira(o);
  const massa = (await k.peca('<svg viewBox="0 0 230 150"><ellipse cx="115" cy="138" rx="104" ry="12" fill="#8a5a34" opacity=".25"/><path d="M12 104Q4 44 62 30q54-32 108-2 58 14 50 76-6 38-104 38T12 104Z" fill="#e6c88e"/><path d="M12 96Q6 40 62 26q54-32 108-2 58 14 50 72-6 34-104 34T12 96Z" fill="#f6dfae"/><path d="M58 52q24-18 54-14M150 60q16 6 22 18" stroke="#fff3d6" stroke-width="9" stroke-linecap="round" fill="none"/></svg>', 230, 150, .5, .56)).setDepth(6); if (!j.vivo) return;
  k.diz('Amasse a massa', 'padaria/amasse'); const alvoMassa = { x: .5, y: .56, toca: true };
  await new Promise(ok => {
    let n = 0, livre = true, de = null; const zona = cena.add.zone(0, 0, 330, 260).setDepth(40); k.lugar(zona, .5, .56, 1, 1).setInteractive(); k.dica(massa, alvoMassa);
    const aperta = () => {
      if (!livre || n >= 7) return; livre = false; n++; k.semDica(); acordaSom(); nota(150 + n * 14, 0, .12, 'sine', .12); const p = k.posto(massa), s = k.u * p.z;
      j.move({ targets: massa, scaleX: s * (n % 2 ? 1.220 : .9), scaleY: s * (n % 2 ? .76 : 1.140), duration: 150, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => { livre = true; if (n < 7) return k.dica(massa, alvoMassa); zona.disableInteractive(); k.tira(zona); k.aprendeu(); j.brilha(massa.x, massa.y, 90, 8); j.espera(500, ok); } });
    };
    zona.on('pointerdown', p => { de = p.x; aperta(); }); zona.on('pointermove', p => { if (p.isDown && de !== null && Math.abs(p.x - de) > 60) { de = p.x; aperta(); } });
  }); if (!j.vivo) return;

  // escolher a forma: não tem certo nem errado
  k.passo(3); const cartas = [], fundoCarta = await cartao(j, 82, 96); if (!j.vivo) return; let forma = '';
  k.diz('Escolha a forma', 'padaria/forma'); const NA_MASSA = { x: .5, y: .54, e: 1 };
  for (const [i, f] of Object.keys(FORMAS_PAO).entries()) { const x = [.5, (i - 1.500) * 88], c = k.lugar(j.poe(fundoCarta), x, .85).setDepth(10), o = (await k.peca(figCasa(f), 66, 66, x, .845)).setDepth(20); if (!j.vivo) return; cartas.push(c, o); }
  await new Promise(ok => Object.keys(FORMAS_PAO).forEach((f, i) => { const o = cartas[i * 2 + 1]; k.solta(o, NA_MASSA, () => { if (forma) return; forma = f; if (f === 'pao') fala('comida/pao'); ok(); }, 140); if (!i) k.dica(o, NA_MASSA); }));
  if (!j.vivo) return; cartas.forEach(o => k.tira(o)); k.tira(massa);
  const [tCru, tAssado] = await Promise.all([j.imagem(figCrua(forma), 84), j.imagem(figCasa(forma), 84)]), tForma = await j.imagem('<svg viewBox="0 0 270 96"><rect y="8" width="270" height="88" rx="18" fill="#4b4f63"/><rect width="270" height="86" rx="18" fill="#6b7690"/><rect x="12" y="10" width="246" height="64" rx="10" fill="#8fa0b8"/></svg>', 270, 96); if (!j.vivo) return;
  const paes = [-80, 0, 80].map(x => j.poe(tCru, x, -8)), assadeira = cena.add.container(0, 0, [j.poe(tForma), ...paes]).setSize(270, 110).setDepth(30); k.lugar(assadeira, .5, .54, 1, 1); som.pula(); j.brilha(j.l / 2, j.a * .54, 100, 8); await dorme(900); if (!j.vivo) return;

  // quem põe e tira do forno é o adulto
  k.passo(4); k.lugar(mesa.setDepth(6), .5, .92); const forno = k.movel('forno', [.5, 78], .67, 1.250).setDepth(3), luz = async verde => { const i = (await k.peca(`<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="#4b4f63"/><circle cx="20" cy="20" r="13" fill="${verde ? '#5fe08a' : '#ff5a4d'}"/></svg>`, 40, 40, [.5, 78], .33)).setDepth(8); return i; };
  const g = await poePessoa(j, adultoDaPadaria(), 1.900); if (!j.vivo) return; k.lugar(g.c, [.5, -96], .72, 1, 1); g.c.setDepth(5); gente = g; g.alegre = 1e9;
  await k.leva(assadeira, .5, .84, .9); if (!j.vivo) return;
  k.diz('Dê para o adulto pôr no forno', 'padaria/adulto'); const NELE = { x: [.5, -76], y: .56, e: .5 };
  await new Promise(ok => { k.solta(assadeira, NELE, ok, 150); k.dica(assadeira, NELE); }); if (!j.vivo) return;
  await dorme(300); if (!j.vivo) return; await k.leva(assadeira, [.5, 70], .57, .3, 700); if (!j.vivo) return; assadeira.setVisible(false); nota(180, 0, .12, 'triangle', .1);
  let sinal = await luz(false); if (!j.vivo) return; k.diz('Espere o sinal verde', 'parque/sinal'); const s = forno.scaleX, treme = j.calmo ? null : j.move({ targets: forno, scaleX: s * 1.015, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  for (let i = 0; i < 5; i++) { await dorme(850); if (!j.vivo) return; nota(420, 0, .04, 'sine', .04); const v = j.poe(await j.imagem('<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#fff" opacity=".7"/></svg>', 26)).setPosition(forno.x + (i - 2) * 14 * k.u, j.a * .42).setDepth(7); if (!j.vivo) return; j.move({ targets: v, y: v.y - 60 * k.u, alpha: 0, duration: 1100, onComplete: () => v.destroy() }); }
  if (treme) treme.stop(); k.tira(sinal); sinal = await luz(true); if (!j.vivo) return; nota(1320, 0, .4, 'sine', .1); nota(1760, .18, .5, 'sine', .08); k.aprendeu();
  await dorme(700); if (!j.vivo) return; paes.forEach(p => p.setTexture(tAssado)); assadeira.setVisible(true).setDepth(30); await k.leva(assadeira, [.5, -76], .56, .5, 600); if (!j.vivo) return; await k.leva(assadeira, .5, .82, 1.050, 700); if (!j.vivo) return;
  const c = casa(); c.fornada = [...(c.fornada || []), forma, forma, forma].slice(-6); Vila.salva(); k.termina(.5, .8);
}

// ---------- enfeitar o bolo ----------
async function fazBolo(j) {
  const k = kit(j, 1), tinha = casa().bolo ? boloDela() : { cor: COBERTURAS[0], pecas: [] }; let cor = tinha.cor, trocando = false;
  const bolo = await k.peca(svgBolo(cor), 260, 190, .5, .52); if (!j.vivo) return; bolo.setDepth(1).setOrigin(.5, 110 / 190);
  await montaLivre(j, k, {
    pecas: PECAS_BOLO, svg: svgPecaBolo, tinha: tinha.pecas, guarda: l => { casa().bolo = { cor, pecas: l }; }, diz: ['Enfeite o seu bolo', 'padaria/enfeite'], area: [-112, -62, 112, 66],
    onde: [[-36, -62], [0, -52], [36, -62], [-88, 0], [88, 0], [-50, 14], [50, 14], [0, 18], [-20, -76], [20, -76]],
    // o pincel troca a cor da cobertura
    outro: ['pincel', async m => {
      if (trocando) return; trocando = true; cor = COBERTURAS[(COBERTURAS.indexOf(cor) + 1) % COBERTURAS.length]; const t = await j.imagem(svgBolo(cor), 260, 190); if (!j.vivo) return; trocando = false;
      bolo.setTexture(t); som.pula(); const s = k.u * k.posto(bolo).z; j.move({ targets: bolo, scaleY: { from: s * .94, to: s }, duration: 220, ease: 'Back.easeOut' }); m.guarda();
    }]
  });
}

// ---------- atender no balcão ----------
async function fazAtender(j) {
  const sabe = quantoSabe('padaria/pedido'), PEDIDOS = 2, k = kit(j, PEDIDOS), { cena } = j, dorme = ms => new Promise(ok => j.espera(ms, ok)), tipos = ['pao', 'bolo', 'biscoito', 'suco'];
  const [de, ate] = [[2, 4], [3, 6], [2, 4], [3, 7], [5, 10]][sabe], c = casa(), aqui = c.gente.filter(p => p.t !== 'bicho' && p !== c.gente[0] && p.id !== 'padeira' && (p.em || ['casa']).includes('padaria')), fregueses = embaralha(aqui);
  while (fregueses.length < PEDIDOS) fregueses.push({ ...pessoaNova(fregueses.length ? 'crianca' : 'adulto'), corR: fregueses.length ? '#ffd34d' : '#8674cf', cabelo: fregueses.length ? 'fro' : 'shortFlat' });
  let gente = null; cena.events.on('update', t => gente && mexePessoa(gente, t / 1000, j.calmo));
  (await k.peca('<svg viewBox="0 0 400 300" preserveAspectRatio="none"><path d="M0 0h400v300H0Z" fill="#b57a48"/><path d="M0 0h400v18H0Z" fill="#fffaf0"/><path d="M0 18h400v8H0Z" fill="#8a5a34" opacity=".4"/></svg>', 1400, 300, .5, .8)).setDepth(6);
  const tF = {}, tCarta = await cartao(j, 82, 90), tMoeda = await j.imagem(MOEDA_1, 46); for (const t of tipos) tF[t] = await j.imagem(figCasa(t), 58); if (!j.vivo) return;
  const cartas = {}; tipos.forEach((t, i) => { const x = [.5, (i - 1.500) * 88], f = k.lugar(j.poe(tCarta), x, .87).setDepth(8), o = k.lugar(j.poe(tF[t]), x, .865).setDepth(9); f.setInteractive(); cartas[t] = { o, x }; f.on('pointerdown', () => toca(t)); });
  const sacola = (await k.peca(figCasa('sacola'), 128, 128, .5, .665)).setDepth(12); if (!j.vivo) return;
  let pedido = [], livre = false, balao = null, fim = null;
  const falta = () => pedido.find(p => p.foi < p.n), ajuda = () => { const p = falta(); if (p) k.dica(cartas[p.t].o, { x: cartas[p.t].x, y: .865, toca: true }); };
  function toca(t) {
    if (!livre) return; acordaSom(); k.semDica(); const p = pedido.find(p => p.t === t), o = cartas[t].o;
    if (!p) { k.diz('Esse não está na lista', 'mercado/foradalista', false, true); j.espera(1500, () => { if (livre) k.diz('Veja o pedido', '', false, true); }); return ajuda(); }
    if (p.foi >= p.n) { nota(300, 0, .06, 'sine', .05); const s = p.linha.scale; j.move({ targets: p.linha, scale: s * 1.150, duration: 160, yoyo: true }); return ajuda(); } // desse já tem o que a pessoa pediu
    const n = ++p.foi, i = j.poe(tF[t], o.x, o.y).setDepth(11).setScale(o.scaleX); fala('contas/n' + n); nota(440 + n * 25, 0, .08, 'sine', .07);
    j.move({ targets: i, x: sacola.x, y: sacola.y - 30 * k.u, scale: o.scaleX * .5, duration: 300, ease: 'Sine.easeInOut', onComplete: () => { i.destroy(); const s = k.u * k.posto(sacola).z; j.move({ targets: sacola, scaleY: { from: s * .92, to: s }, duration: 140 }); } });
    p.conta.setText(`${n}`); if (n === p.n) p.certo.setVisible(true);
    if (falta()) return ajuda(); livre = false; j.espera(1100, fim);
  }
  const tCerto = await j.imagem(figCasa('certo'), 26); if (!j.vivo) return;
  for (let v = 0; v < PEDIDOS; v++) {
    const p = fregueses[v], g = await poePessoa(j, p, 1.900); if (!j.vivo) return; g.c.setDepth(4); k.lugar(g.c, 1.350, .62, 1, 1); gente = g; g.anda = true; g.vira = -1; await k.leva(g.c, [.5, 96], .62, 1, 900); if (!j.vivo) return; g.anda = false;
    pedido = embaralha(tipos).slice(0, sabe > 1 ? 2 : 1).map(t => ({ t, n: de + Math.random() * (ate - de + 1) | 0, foi: 0 }));
    // o balão mostra quantos a pessoa quer; embaixo, quantos já estão na sacola
    const L = pedido.length, A = 78 * L + 16, tB = await j.imagem(`<svg viewBox="0 0 190 ${A}"><path d="M150 ${A / 2 - 14}l38 14-38 14Z" fill="#fff"/><rect width="164" height="${A}" rx="24" fill="#fff"/></svg>`, 190, A); if (!j.vivo) return;
    balao = cena.add.container(0, 0, [j.poe(tB, 12, 0)]).setDepth(5); pedido.forEach((q, i) => {
      const y = (i - (L - 1) / 2) * 78, f = j.poe(tF[q.t], 32, y - 6), certo = j.poe(tCerto, 64, y + 20).setVisible(false); q.conta = j.escreve('0', 32, y + 27, 20); q.certo = certo; q.linha = cena.add.container(0, 0, [j.escreve(String(q.n), -32, y, 56), f, q.conta, certo]); balao.add(q.linha);
    });
    k.lugar(balao, [.5, -88], .3, 1, 1); som.pula(); k.diz('Veja o pedido', 'padaria/pedido'); falaJunto(...pedido.flatMap(q => ['contas/n' + q.n, 'comida/' + q.t])); livre = true; ajuda();
    await new Promise(ok => { fim = ok; }); if (!j.vivo) return;
    if (v === PEDIDOS - 1) k.aprendeu(); g.alegre = 1e9; k.tira(balao); SOM.pronto(); await k.leva(sacola, [.5, 96], .5, .6, 500); if (!j.vivo) return;
    const m = k.lugar(j.poe(tMoeda), [.5, 80], .5, 1).setDepth(13); k.leva(m, [.5, -120], .64, 1, 600); if (v === PEDIDOS - 1) k.diz('Tudo pago! Obrigada!', 'mercado/pago', false, true); nota(1180, .5, .1, 'sine', .07); nota(1560, .6, .2, 'sine', .06);
    await dorme(v === PEDIDOS - 1 ? 2100 : 1000); if (!j.vivo) return; k.passo(v + 1); if (v === PEDIDOS - 1) return k.termina(.5, .4);
    sacola.setVisible(false); k.tira(m); g.anda = true; g.vira = 1; await k.leva(g.c, 1.350, .62, 1, 800); if (!j.vivo) return; gente = null; k.tira(g.c); k.lugar(sacola, .5, .665, 1).setVisible(true);
  }
}
