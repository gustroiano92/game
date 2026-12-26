// O mercado: outro lugar do mundo (veja dados.js). As tarefas seguem a ordem de verdade: pegar o que está na lista, passar no
// caixa, pagar contando as moedas e, em casa, guardar tudo. `casa().carrinho` e `casa().sacola` levam as compras de uma para a outra.
// produto: [nome, preço em moedas de 1, vai na geladeira, no armário]. A fala do nome é a de falas/comida/.
const PRODUTOS = {
  maca: ['Maçã', 1, 1, 1], banana: ['Banana', 1, 0, 1], laranja: ['Laranja', 1, 1, 1], uva: ['Uva', 3, 1, 0], morango: ['Morango', 3, 1, 0],
  leite: ['Leite', 3, 1, 0], queijo: ['Queijo', 4, 1, 0], suco: ['Suco', 3, 1, 0], ovo: ['Ovo', 2, 1, 0], peixe: ['Peixe', 5, 1, 0],
  pao: ['Pão', 1, 0, 1], arroz: ['Arroz', 4, 0, 1], biscoito: ['Biscoito', 2, 0, 1], bolo: ['Bolo', 5, 1, 0]
};
const COMODOS_MERCADO = [
  { id: 'entrada', nome: 'Entrada', fig: 'loja', l: 470, cor: [2, 3], luz: [142, 104] },
  { id: 'feira', nome: 'Frutas', fig: 'maca', l: 500, cor: [4, 3], janela: [250, 16], luz: [28, 100] },
  { id: 'corredor', nome: 'Prateleiras', fig: 'leite', l: 600, cor: [3, 4], luz: [574, 100] },
  { id: 'caixas', nome: 'Caixa', fig: 'sacola', l: 430, cor: [6, 3], janela: [330, 18], luz: [30, 100] }
];
// `itens` são os produtos desenhados na frente de cada móvel, com o mesmo tamanho e o mesmo lugar dele
const BASE_MERCADO = {
  porta: ['entrada', 66, 0], capacho: ['entrada', 66, 252], carrinho: ['entrada', 200, 262], padaria: ['entrada', 356, 238], itens1: ['entrada', 356, 238], placa1: ['entrada', 356, 92], lixeira: ['entrada', 40, 450], monstera: ['entrada', 420, 460],
  caixote: ['feira', 66, 240], itens2: ['feira', 66, 240], caixote2: ['feira', 180, 240], itens3: ['feira', 180, 240], caixote3: ['feira', 320, 240], itens4: ['feira', 320, 240], caixote4: ['feira', 434, 240], itens5: ['feira', 434, 240], bancada: ['feira', 250, 410], peso: ['feira', 218, 362], itens6: ['feira', 282, 372],
  gondola: ['corredor', 90, 216], itens7: ['corredor', 90, 216], gondola2: ['corredor', 242, 216], itens8: ['corredor', 242, 216], refrigerador: ['corredor', 390, 255], itens9: ['corredor', 390, 255], refrigerador2: ['corredor', 516, 255], itens0: ['corredor', 516, 255],
  esteira: ['caixas', 180, 360], registradora: ['caixas', 226, 318], placa2: ['caixas', 180, 92], banco: ['caixas', 350, 0], monstera2: ['caixas', 372, 470]
};
const ATIVIDADES_MERCADO = {
  lista: { nome: 'Fazer compras', movel: 'carrinho', fig: 'lista', rotina: [], monta: j => fazCompras(j) },
  frutas: { nome: 'Contar as frutas', movel: 'bancada', fig: 'maca', rotina: [], monta: j => fazFrutas(j) },
  pagar: { nome: 'Pagar no caixa', movel: 'esteira', fig: 'sacola', rotina: [], monta: j => fazCaixa(j) }
};

// ---------- desenhos ----------
const soFig = (k, x, y, l) => `<svg x="${x}" y="${y}" width="${l}" height="${l}" viewBox="0 0 32 32">${FIG_CASA[k]}</svg>`;
// [largura, altura, tamanho, [produto, x, y do meio]...]
const fileira = (k, n, x, y, passo) => Array.from({ length: n }, (_, i) => [k, x + i * passo, y]);
const monte = k => [...fileira(k, 3, 27, 16, 24), ...fileira(k, 4, 17, 29, 23)];
const GELADO = (de, l) => l.flatMap((k, i) => fileira(k, 3, 34, 73 + i * 36, 28));
const ITENS = {
  itens1: [137, 102, 30, [...fileira('pao', 2, 24, 18, 32), ...fileira('bolo', 2, 88, 18, 30), ...fileira('pao', 2, 24, 36, 32), ...fileira('biscoito', 2, 88, 36, 30)]],
  itens2: [103, 84, 27, monte('maca')], itens3: [103, 84, 29, monte('banana')], itens4: [103, 84, 27, monte('laranja')], itens5: [103, 84, 28, monte('uva')],
  itens6: [60, 34, 27, fileira('morango', 2, 16, 17, 27)],
  itens7: [141, 225, 29, [...fileira('arroz', 4, 33, 50, 25), ...fileira('biscoito', 4, 33, 84, 25), ...fileira('pao', 4, 33, 118, 25), ...fileira('arroz', 4, 33, 153, 25)]],
  itens8: [141, 225, 29, [...fileira('biscoito', 4, 33, 50, 25), ...fileira('suco', 4, 33, 84, 25), ...fileira('arroz', 4, 33, 118, 25), ...fileira('suco', 4, 33, 153, 25)]],
  itens9: [123, 185, 28, GELADO(0, ['leite', 'queijo', 'leite'])], itens0: [123, 185, 28, GELADO(0, ['peixe', 'ovo', 'suco'])]
};
const VIDRO = '<rect x="13" y="48" width="97" height="124" rx="9" fill="#bfe3ef"/><path d="M17 91h89M17 127h89" stroke="#8dbccd" stroke-width="4"/>', REFLEXO = '<path d="M24 52h18L20 96V60q0-6 4-8Z" fill="#fff" opacity=".7"/><rect x="104" y="92" width="6" height="36" rx="3" fill="#8fa0b8"/>';
const svgItens = m => { const [l, a, t, lista] = ITENS[m], gelo = l === 123; return `<svg viewBox="0 0 ${l} ${a}">${gelo ? VIDRO : ''}${lista.map(([k, x, y]) => soFig(k, x - t / 2, y - t / 2, t)).join('')}${gelo ? REFLEXO : ''}</svg>`; };
const svgPlaca = (k, cor) => `<svg viewBox="0 0 96 56"><path d="M20 0v12M76 0v12" stroke="#8fa0b8" stroke-width="4"/><rect y="10" width="96" height="46" rx="12" fill="${cor}"/><rect x="6" y="16" width="84" height="34" rx="8" fill="#fff"/>${k.map((f, i) => soFig(f, 48 - k.length * 17 + i * 34 + 2, 18, 30)).join('')}</svg>`;
const REGISTRADORA = '<svg viewBox="0 0 74 66"><path d="M44 18V8" stroke="#6b7690" stroke-width="5"/><rect x="28" y="0" width="38" height="16" rx="4" fill="#4b4f63"/><rect x="32" y="3" width="30" height="10" rx="2" fill="#9be29b"/><path d="M12 18h50l8 30H4Z" fill="#5db3e4"/><g fill="#fff"><rect x="17" y="23" width="9" height="6" rx="2"/><rect x="30" y="23" width="9" height="6" rx="2"/><rect x="43" y="23" width="9" height="6" rx="2"/><rect x="15" y="33" width="10" height="6" rx="2"/><rect x="30" y="33" width="10" height="6" rx="2"/></g><rect x="44" y="33" width="12" height="6" rx="2" fill="#ffd34d"/><rect y="46" width="74" height="20" rx="5" fill="#3f8fc0"/><rect x="28" y="53" width="18" height="5" rx="2.500" fill="#d6effa"/></svg>';
const BALANCINHA = '<svg viewBox="0 0 66 62"><path d="M4 8h58q-3 14-16 14H20Q7 22 4 8Z" fill="#c3cddd"/><path d="M2 6h62" stroke="#8fa0b8" stroke-width="5" stroke-linecap="round"/><path d="M28 20h10v8H28Z" fill="#8fa0b8"/><path d="M12 58q0-32 21-32t21 32Z" fill="#ef5da0"/><circle cx="33" cy="44" r="12" fill="#fff"/><path d="M33 44l5-7" stroke="#33251f" stroke-width="3" stroke-linecap="round"/><rect x="6" y="56" width="54" height="6" rx="3" fill="#c43f80"/></svg>';
const MOEDA_1 = '<svg viewBox="0 0 48 48"><circle cx="24" cy="25" r="22" fill="#b98514"/><circle cx="24" cy="23" r="22" fill="#ffd34d"/><circle cx="24" cy="23" r="15" fill="#e4e9f1"/><path d="M20 18l6-4v18" stroke="#4b4f63" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const BURACO = '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#f1e6cf" stroke="#cdb98d" stroke-width="3" stroke-dasharray="6 5"/></svg>';

MUNDO.mercado = {
  nome: 'Mercado', imagem: 'mercado', medidas: MEDIDAS_MERCADO, comodos: COMODOS_MERCADO, base: BASE_MERCADO, atividades: ATIVIDADES_MERCADO, lembretes: {}, produtos: true,
  chama: 'Chamar para o mercado', tira: 'Tirar do mercado', volta: 'Voltar para o mercado',
  proxima: () => (casa().carrinho || []).length ? ['pagar', 'Agora, vá até o caixa', 'mercado/vaaocaixa'] : null,
  falas: ['oi', 'lista', 'foradalista', 'vaaocaixa', 'passe', 'pague', 'pago', 'frutas', 'quem'].map(f => 'mercado/' + f).concat('casa/nome', 'casa/sozinha', Object.keys(PRODUTOS).map(p => 'comida/' + p)),
  vida: {
    sempre: ['perto:caixote:maca', 'perto:caixote:banana', 'perto:gondola:biscoito', 'perto:refrigerador:suco', 'perto:padaria:pao', 'perto:gondola:coracao', 'senta:banco:suco', 'visita', 'visita', 'passeia'],
    adulto: ['perto:caixote:laranja', 'perto:caixote:uva', 'perto:gondola:arroz', 'perto:refrigerador:leite', 'perto:refrigerador:queijo', 'perto:padaria:pao', 'perto:bancada:morango', 'perto:esteira:sacola', 'senta:banco', 'visita'],
    atendente: ['atras:esteira:coracao', 'atras:esteira', 'atras:esteira:sacola']
  },
  desenhos: () => ({
    ...Object.fromEntries(Object.entries(ITENS).map(([m, [l, a]]) => [m, [svgItens(m), l, a]])), carrinho: [figCasa('carrinho'), 104, 104], registradora: [REGISTRADORA, 74, 66], peso: [BALANCINHA, 60, 56],
    placa1: [svgPlaca(['pao', 'croissant'], '#e08a3c'), 96, 56], placa2: [svgPlaca(['sacola'], '#58b880'), 96, 56]
  }),
  // na primeira visita chegam a pessoa do caixa, que ela pode mudar, e todos que ela já criou para a casa, menos os bichos
  chega() {
    const c = casa(); if (c.mercado) return;
    c.mercado = true;
    for (const p of c.gente) if (p.t !== 'bicho' && p !== c.gente[0] && (p.em || ['casa']).includes('casa')) p.em = [...(p.em || ['casa']), 'mercado'];
    if (c.gente.length < GENTE_MAX) c.gente.push({ ...pessoaNova('adulto'), id: 'atendente', papel: 'Caixa', cabelo: 'shortFlat', corC: '#2c1b18', pele: PELES[3], roupa: 'listras', corR: '#58b880', baixo: 'calca', corB: '#4b4f63', corT: '#33251f', em: ['mercado'], pos: { mercado: ['caixas', 110, 285] } });
    Vila.salva();
  },
  // tocar em um produto diz e mostra o nome dele
  reage(o, m) {
    const t = o.tipo;
    if (t === 'itens') {
      const [l, , , lista] = ITENS[o.m], p = o.i.getTopLeft(), e = o.i.displayWidth / l, x = (m.ultimo.x - p.x) / e, y = (m.ultimo.y - p.y) / e;
      const [k] = lista.reduce((a, b) => Math.hypot(a[1] - x, a[2] - y) <= Math.hypot(b[1] - x, b[2] - y) ? a : b);
      som.pula(); m.avisa(PRODUTOS[k][0].toUpperCase(), 'comida/' + k); m.sobe(k, m.ultimo.x, m.ultimo.y, 1, 44);
      if (o.m === 'itens1') m.oferece({ ...o, tipo: 'padaria', i: o.i }); return true;
    }
    if (t === 'registradora' || t === 'esteira') { m.aperta(o); nota(1180, 0, .09, 'square', .035); m.sobe('sacola', o.x, m.topo(o), 1, 30); return true; }
    if (t === 'peso') { m.aperta(o); nota(420, 0, .1, 'sine', .08); nota(520, .12, .14, 'sine', .08); m.sobe('maca', o.x, m.topo(o) - 6, 1, 30); return true; }
    if (t === 'carrinho') { SOM.toca(); m.j.move({ targets: o.i, x: o.x + 26, duration: 420, yoyo: true, ease: 'Sine.easeInOut' }); return true; }
    if (t === 'refrigerador') { m.aperta(o); nota(420, 0, .2, 'sine', .05); return true; }
    return false;
  }
};

// ---------- fazer compras ----------
const embaralha = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const n = Math.random() * (i + 1) | 0; [l[i], l[n]] = [l[n], l[i]]; } return l; };
const quantoSabe = f => (casa().sabe || {})[f] || 0;
async function fazCompras(j) {
  // com a prática a lista cresce e, depois, fica só com a palavra; a figura volta quando ela toca nela
  const sabe = quantoSabe('mercado/lista'), n = sabe > 1 ? 4 : 3, soPalavra = sabe > 2, tudo = embaralha(Object.keys(PRODUTOS)), lista = tudo.slice(0, n), naLoja = embaralha(tudo.slice(0, 6)), k = kit(j, n);
  const folha = await k.peca('<svg viewBox="0 0 346 104"><rect y="4" width="346" height="100" rx="18" fill="#d9c6a0"/><rect width="346" height="98" rx="18" fill="#fffaf0"/></svg>', 346, 104, .5, .205), tCerto = await j.imagem(figCasa('certo'), 26); if (!j.vivo) return; folha.setDepth(1);
  const passo = 330 / n, colunas = [];
  for (const [i, p] of lista.entries()) {
    const f = j.poe(await j.imagem(figCasa(p), 50), 0, -16), t = j.escreve(PRODUTOS[p][0].toUpperCase(), 0, soPalavra ? 0 : 29, soPalavra ? 21 : 18); if (!j.vivo) return;
    t.setScale(Math.min(1, (passo - 8) / t.width)); f.setVisible(!soPalavra);
    const c = cena0(j).add.container(0, 0, [f, t]).setSize(passo, 90).setInteractive(); k.lugar(c, [.5, (i - (n - 1) / 2) * passo], .205, 1, 1).setDepth(2);
    c.on('pointerup', () => { acordaSom(); fala('comida/' + p); if (soPalavra) { f.setVisible(true); t.y = 29; j.espera(3500, () => { if (f.active) { f.setVisible(false); t.y = 0; } }); } }); colunas.push(c);
  }
  (await k.peca('<svg viewBox="0 0 350 214"><rect width="350" height="214" rx="14" fill="#b57a48"/><rect x="10" y="10" width="330" height="194" rx="8" fill="#8a5a34"/><path d="M10 92h330v14H10ZM10 190h330v14H10Z" fill="#c98d59"/></svg>', 350, 214, .5, .5)).setDepth(1); if (!j.vivo) return;
  const carrinho = (await k.peca(figCasa('carrinho'), 150, 150, .5, .86)).setDepth(10); if (!j.vivo) return;
  const alvo = { x: .5, y: .8, e: .55 }, pecas = []; let foram = 0;
  const proxima = () => { const p = pecas.find(p => !p.foi && lista.includes(p.p)); if (p) k.dica(p.o, alvo); };
  for (const [i, p] of naLoja.entries()) {
    const x = [.5, (i % 3 - 1) * 112], y = i < 3 ? .405 : .58, o = (await k.peca(figCasa(p), 72, 72, x, y)).setDepth(20); if (!j.vivo) return;
    const item = { o, p, foi: false }; pecas.push(item);
    k.solta(o, alvo, async () => {
      if (!lista.includes(p)) { // não está na lista: volta sozinho, sem erro
        k.diz('Esse não está na lista', 'mercado/foradalista', false, true); await k.leva(o, x, y, 1, 600); if (!j.vivo) return;
        o.setAlpha(.4); item.foi = true; j.espera(1500, () => { if (foram < n) k.diz('Ponha no carrinho o que está na lista', '', false, true); }); return proxima();
      }
      item.foi = true; som.pula(); o.setDepth(9); k.leva(o, [.5, foram * 26 - 38], .835, .5, 200); fala('comida/' + p);
      const s = carrinho.scaleX; j.move({ targets: carrinho, scaleX: s * 1.050, scaleY: s * .95, duration: 130, yoyo: true });
      const c = colunas[lista.indexOf(p)]; c.add(j.poe(tCerto, passo / 2 - 22, -30)); k.passo(++foram);
      if (foram < n) return proxima();
      k.semDica(); casa().carrinho = lista; Vila.salva(); for (const q of pecas) if (!lista.includes(q.p)) { q.o.disableInteractive(); }
      j.espera(1300, () => k.termina(.5, .8));
    }, 115);
  }
  k.diz('Ponha no carrinho o que está na lista', 'mercado/lista'); proxima();
}
const cena0 = j => j.cena;

// ---------- pagar no caixa ----------
async function fazCaixa(j) {
  const c = casa(), compras = (c.carrinho || []).filter(p => PRODUTOS[p]), itens = compras.length ? compras : embaralha(['pao', 'leite', 'banana', 'biscoito', 'maca']).slice(0, 2), total = itens.reduce((s, p) => s + PRODUTOS[p][1], 0), k = kit(j, itens.length + 1);
  const { cena } = j;
  (await k.peca('<svg viewBox="0 0 360 120"><rect width="360" height="96" rx="16" fill="#6b7690"/><rect x="8" y="10" width="344" height="66" rx="8" fill="#4b4f63"/><path d="M50 10v66M96 10v66M142 10v66M188 10v66M234 10v66M280 10v66M326 10v66" stroke="#5d6379" stroke-width="4"/><rect y="84" width="360" height="36" rx="10" fill="#8fa0b8"/></svg>', 360, 120, .5, .66)).setDepth(1);
  const leitor = (await k.peca('<svg viewBox="0 0 70 92"><rect x="4" width="62" height="92" rx="10" fill="#d5dce8"/><rect x="12" y="10" width="46" height="62" rx="6" fill="#33251f"/><path d="M18 41h34" stroke="#ff5a4d" stroke-width="5" stroke-linecap="round"/></svg>', 70, 92, [.5, 19], .635)).setDepth(2);
  const visor = await k.peca('<svg viewBox="0 0 190 92"><rect width="190" height="92" rx="16" fill="#4b4f63"/><rect x="10" y="10" width="170" height="72" rx="9" fill="#dff5df"/></svg>', 190, 92, .5, .27), tMoeda = await j.imagem(MOEDA_1, 46); if (!j.vivo) return; visor.setDepth(2);
  const conta = cena.add.container(0, 0, [j.poe(tMoeda, -42, 0).setScale(1.050 / j.nitidez), j.escreve('0', 26, 0, 52)]), numero = conta.list[1]; k.lugar(conta, .5, .27, 1, 1).setDepth(3);
  const sacola = (await k.peca(figCasa('sacola'), 118, 118, [.5, 131], .62)).setDepth(15); if (!j.vivo) return;
  const pecas = [], alvo = { x: [.5, 19], y: .6, e: 1 }; let soma = 0, foram = 0;
  for (const [i, p] of itens.entries()) { // cada produto mostra o preço
    const tF = await j.imagem(figCasa(p), 62), etiqueta = await j.imagem('<svg viewBox="0 0 34 26"><rect width="34" height="26" rx="8" fill="#ffd34d"/></svg>', 34, 26); if (!j.vivo) return;
    const o = cena.add.container(0, 0, [j.poe(tF), j.poe(etiqueta, 18, 26), j.escreve(String(PRODUTOS[p][1]), 18, 26, 19)]).setSize(76, 82); k.lugar(o, [.5, (itens.length - 1 - i) * 36 - 152], .6 + (i % 2) * .045, .74, 1).setDepth(20); pecas.push(o);
  }
  const vez = () => {
    const o = pecas[foram], p = itens[foram]; o.setDepth(22);
    k.solta(o, alvo, async () => {
      nota(1180, 0, .1, 'square', .04); soma += PRODUTOS[p][1]; numero.setText(String(soma)); const s = conta.scale; j.move({ targets: conta, scale: s * 1.150, duration: 140, yoyo: true }); fala('comida/' + p);
      j.move({ targets: leitor, alpha: .6, duration: 100, yoyo: true }); await dorme(260); if (!j.vivo) return;
      o.setDepth(14); await k.leva(o, [.5, 131], .6, .5, 420); if (!j.vivo) return; o.setVisible(false); som.pula(); k.passo(++foram);
      if (foram < itens.length) vez(); else j.espera(900, paga);
    }, 110); k.dica(o, alvo);
  };
  const dorme = ms => new Promise(ok => j.espera(ms, ok));
  k.diz('Passe as compras no caixa', 'mercado/passe'); vez();

  // uma moeda para cada lugar vazio: contar com o dedo e com a voz
  async function paga() {
    pecas.forEach(o => k.tira(o)); const colunas = total > 10 ? 7 : 5, linhas = Math.ceil(total / colunas), passo = total > 10 ? 47 : 56, tBuraco = await j.imagem(BURACO, 46), bandeja = [];
    const fundo = await k.peca(`<svg viewBox="0 0 350 180"><rect width="350" height="180" rx="22" fill="#fffaf0"/></svg>`, 350, 180, .5, .57); if (!j.vivo) return; fundo.setDepth(24);
    k.lugar(visor, .5, .235, .72, 1 / j.nitidez); k.lugar(conta, .5, .235, .72, 1); k.lugar(sacola, [.5, 135], .23, .7);
    for (let i = 0; i < total; i++) {
      const nesta = Math.min(colunas, total - (i / colunas | 0) * colunas), p = { x: [.5, (i % colunas - (nesta - 1) / 2) * passo], y: .57 + ((i / colunas | 0) - (linhas - 1) / 2) * (passo / 560) };
      bandeja.push(p); k.lugar(j.poe(tBuraco), p.x, p.y, total > 10 ? .9 : 1.050).setDepth(25);
    }
    const bolsa = (await k.peca('<svg viewBox="0 0 170 104"><path d="M22 30Q30 4 85 4t63 26Z" fill="#c43f80"/><rect x="4" y="26" width="162" height="76" rx="24" fill="#ef5da0"/><path d="M4 48h162" stroke="#c43f80" stroke-width="5"/><circle cx="85" cy="50" r="9" fill="#ffd34d"/></svg>', 170, 104, .5, .9)).setDepth(30), monteM = []; if (!j.vivo) return;
    for (let i = 0; i < 3; i++) monteM.push(k.lugar(j.poe(tMoeda), [.5, (i - 1) * 38], .815, 1).setDepth(29));
    let n = 0; const zona = cena.add.zone(0, 0, 210, 150).setDepth(40); k.lugar(zona, .5, .88, 1, 1); zona.setInteractive(); k.diz('Conte as moedas para pagar', 'mercado/pague'); numero.setText(String(total)); k.dica(bolsa, { x: .5, y: .84, toca: true });
    zona.on('pointerdown', () => {
      if (n >= total) return; acordaSom(); k.semDica(); const p = bandeja[n++], m = k.lugar(j.poe(tMoeda), .5, .82, 1).setDepth(35), q = k.posto(m), px = k.px(p.x);
      Object.assign(q, { x: p.x, y: p.y, e: total > 10 ? .9 : 1.050 }); j.move({ targets: m, x: px, y: p.y * j.a, scale: q.e * k.u * q.z, duration: 260, ease: 'Sine.easeOut' });
      nota(500 + n * 25, 0, .08, 'sine', .07); fala('contas/n' + n); const t = j.escreve(String(n), 0, 0, 20); t.setPosition(px, p.y * j.a).setDepth(36).setAlpha(0); j.move({ targets: t, alpha: { from: 1, to: 0 }, y: p.y * j.a - 34, delay: 240, duration: 800, onComplete: () => t.destroy() });
      if (n < total) return k.dica(bolsa, { x: .5, y: .84, toca: true });
      zona.disableInteractive(); k.aprendeu(); monteM.forEach(o => k.tira(o));
      j.espera(1300, () => {
        k.diz('Tudo pago! Obrigada!', 'mercado/pago'); SOM.caixa ? SOM.caixa() : SOM.pronto(); c.sacola = itens; c.carrinho = []; Vila.salva(); j.brilha(j.l / 2, j.a * .57, 110, 10); j.espera(2200, () => k.termina(.5, .57));
      });
    });
  }
}

// ---------- contar frutas na feira ----------
async function fazFrutas(j) {
  const sabe = quantoSabe('mercado/frutas'), faixa = [[3, 5], [4, 7], [6, 10], [8, 14], [12, 20]][sabe], n = faixa[0] + Math.random() * (faixa[1] - faixa[0] + 1) | 0, p = ['maca', 'banana', 'laranja', 'morango'][Math.random() * 4 | 0], k = kit(j, 1), { cena } = j;
  const cartaz = await k.peca('<svg viewBox="0 0 210 92"><rect y="4" width="210" height="88" rx="20" fill="#d9c6a0"/><rect width="210" height="86" rx="20" fill="#fffaf0"/></svg>', 210, 92, .5, .2), tF = await j.imagem(figCasa(p), 60), tP = await j.imagem(figCasa(p), 50); if (!j.vivo) return; cartaz.setDepth(1);
  const pedido = cena.add.container(0, 0, [j.escreve(String(n), -44, 0, 58), j.poe(tF, 36, 0)]); k.lugar(pedido, .5, .195, 1, 1).setDepth(2);
  // a sacola transparente mostra o que já foi posto, em fileiras de 5
  (await k.peca('<svg viewBox="0 0 300 220"><path d="M90 34q0-32 60-32t60 32" stroke="#58b880" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M10 34h280l-14 170q-1 14-16 14H40q-15 0-16-14Z" fill="#e6f6ea" stroke="#58b880" stroke-width="6" stroke-linejoin="round"/></svg>', 300, 220, .5, .5)).setDepth(3);
  (await k.peca('<svg viewBox="0 0 330 130"><rect y="24" width="330" height="106" rx="12" fill="#8a5a34"/><rect y="56" width="330" height="32" fill="#b57a48"/><rect y="92" width="330" height="38" rx="10" fill="#b57a48"/></svg>', 330, 130, .5, .92)).setDepth(18); if (!j.vivo) return;
  const caixa = []; for (let i = 0; i < 5; i++) caixa.push(k.lugar(j.poe(tP), [.5, (i - 2) * 58], .815, 1.100).setDepth(17));
  const zona = cena.add.zone(0, 0, 340, 150).setDepth(40); k.lugar(zona, .5, .88, 1, 1); zona.setInteractive();
  const linhas = Math.ceil(n / 5), passoY = Math.min(46, 170 / linhas), e = Math.min(1, passoY / 46 + .12), dica = () => k.dica(caixa[2], { x: .5, y: .815, toca: true }); let foi = 0;
  k.diz('Conte as frutas e ponha na sacola', 'mercado/frutas'); dica();
  zona.on('pointerdown', q => {
    if (foi >= n) return; acordaSom(); k.semDica(); const i = foi++, x0 = Math.max(.5 - 120 * k.u / j.l, Math.min(.5 + 120 * k.u / j.l, q.x / j.nitidez / j.l)), o = k.lugar(j.poe(tP), x0, .815, 1).setDepth(20), dest = k.posto(o), l = i / 5 | 0;
    Object.assign(dest, { x: [.5, (i % 5 - 2) * 48], y: .5 + (24 + (l - (linhas - 1) / 2) * passoY) / 560, e }); const px = k.px(dest.x), py = dest.y * j.a;
    j.move({ targets: o, x: px, y: py, scale: e * k.u * dest.z, duration: 320, ease: 'Sine.easeOut', onComplete: () => o.setDepth(5 + i / 100) }); nota(440 + foi * 25, 0, .08, 'sine', .07); fala('contas/n' + foi);
    const t = j.escreve(String(foi), 0, 0, 34); t.setPosition(px, py - 30 * k.u).setDepth(50); j.move({ targets: t, alpha: { from: 1, to: 0 }, y: py - 70 * k.u, delay: 300, duration: 800, onComplete: () => t.destroy() });
    if (foi < n) return dica();
    zona.disableInteractive(); k.aprendeu(); const s = pedido.scale; j.move({ targets: pedido, scale: s * 1.200, duration: 260, yoyo: true, repeat: 1 }); j.espera(1500, () => k.termina(.5, .5));
  });
}

// ---------- em casa: guardar as compras ----------
async function fazGuardarCompras(j) {
  const c = casa(), itens = (c.sacola || []).filter(p => PRODUTOS[p]), k = kit(j, itens.length); await carregaMoveis(j); if (!j.vivo) return;
  k.movel('geladeira', .26, .66, 1.250).setDepth(2); k.movel('armario', .74, .5, 1.150).setDepth(2);
  const sacola = (await k.peca(figCasa('sacola'), 120, 120, .5, .89)).setDepth(5); if (!j.vivo) return;
  const LUGAR = [{ x: .26, y: .46, e: .5 }, { x: .74, y: .4, e: .5 }]; let foram = 0;
  k.diz('Vamos guardar as compras', 'mercado/guarde');
  async function vez() {
    if (foram === itens.length) { c.sacola = []; Vila.salva(); return k.termina(.5, .5); }
    const p = itens[foram], [, , gela, seco] = PRODUTOS[p], o = (await k.peca(figCasa(p), 84, 84, .5, .8)).setDepth(20); if (!j.vivo) return; fala('comida/' + p);
    const s = sacola.scaleX; j.move({ targets: sacola, scaleY: s * .92, duration: 120, yoyo: true });
    const certo = gela ? 0 : 1, chegou = async () => { som.pula(); await k.leva(o, k.posto(o).x, k.posto(o).y, .1, 260); if (!j.vivo) return; j.brilha(o.x, o.y, 50, 6); k.tira(o); k.passo(++foram); j.espera(400, vez); };
    k.solta(o, LUGAR[certo], chegou, 105, (x, y) => {
      // onde ela pôs também serve para esse produto; se não serve, a voz diz o lugar e ele volta
      const outro = 1 - certo, perto = Math.hypot((x - LUGAR[outro].x) * j.l, (y - LUGAR[outro].y) * j.a) < 105 * k.u; if (!perto) return;
      k.diz(certo ? 'Esse fica no armário' : 'Esse fica na geladeira', certo ? 'mercado/armario' : 'mercado/gelado', false, true);
    }); k.dica(o, LUGAR[certo]);
  }
  j.espera(1700, vez);
}
