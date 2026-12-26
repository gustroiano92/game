// O que existe na Casa: cômodos, móveis, lojinha e atividades. A escola (escola.js) tem as mesmas partes.
// Um lugar novo é um item de MUNDO, e entraEm(id) põe as partes dele nas variáveis abaixo.
// Medidas em unidades do mundo (96 = 1 metro). `y` é a borda da frente do móvel no chão; 0 encosta na parede.
const CHAO = 190, FUNDO = 500; // onde a parede encontra o chão, e a borda de baixo do desenho
let lugar, COMODOS, BASE, ATIVIDADES, LEMBRETES, LARGURA = 0;
const COMODOS_CASA = [
  { id: 'quarto', nome: 'Quarto', fig: 'cama', l: 610, cor: [0, 0], janela: [72, 20], luz: [226, 138] },
  { id: 'banheiro', nome: 'Banheiro', fig: 'banho', l: 390, cor: [3, 4], janela: [196, 16], luz: [138, 100] },
  { id: 'cozinha', nome: 'Cozinha', fig: 'panela', l: 540, cor: [2, 3], janela: [330, 14], luz: [394, 92] },
  { id: 'sala', nome: 'Sala', fig: 'sofa', l: 580, cor: [4, 1], janela: [180, 18], luz: [262, 84] },
  { id: 'cinema', nome: 'Cinema', fig: 'claquete', l: 470, cor: [5, 7], luz: [36, 104] }
];
const comodo = id => COMODOS.find(c => c.id === id);

// onde cada móvel começa: [cômodo, x dentro dele, y]
const BASE_CASA = {
  cama: ['quarto', 72, 0], criado: ['quarto', 168, 0], abajur: ['quarto', 168, 200], comoda: ['quarto', 318, 0], espelho: ['quarto', 318, 98], tapeteamarelo: ['quarto', 205, 395], urso: ['quarto', 150, 345], caixa: ['quarto', 400, 430], escrivaninha: ['quarto', 500, 0], pintado1: ['quarto', 458, 116], pintado2: ['quarto', 542, 116],
  pia: ['banheiro', 82, 0], espelhopia: ['banheiro', 82, 104], vaso: ['banheiro', 196, 0], papel: ['banheiro', 245, 150], banheira: ['banheiro', 316, 0], tapeterosa: ['banheiro', 200, 380], pato: ['banheiro', 255, 345], lixeira: ['banheiro', 32, 330],
  geladeira: ['cozinha', 72, 0], balcao: ['cozinha', 206, 0], armario: ['cozinha', 206, 86], torradeira: ['cozinha', 236, 186], piacozinha: ['cozinha', 342, 0], fogao: ['cozinha', 474, 0], coifa: ['cozinha', 474, 74], panela: ['cozinha', 452, 178], mesa: ['cozinha', 230, 420], cadeiracozinha: ['cozinha', 350, 420],
  luminaria: ['sala', 44, 0], sofa: ['sala', 178, 0], relogio: ['sala', 322, 0], estante: ['sala', 402, 0], porta: ['sala', 512, 192], tapetexadrez: ['sala', 210, 420], mesinha: ['sala', 215, 370], flores: ['sala', 188, 352], telefone: ['sala', 246, 356], monstera: ['sala', 52, 470], radio: ['sala', 372, 400],
  telao: ['cinema', 212, 164], pipoqueira: ['cinema', 408, 0], poltrona2: ['cinema', 140, 345], poltrona3: ['cinema', 284, 345]
};
// Fazem parte de uma atividade: mudam de lugar, mas não vão para a caixa.
const FIXOS = ['porta', 'comoda', 'espelho', 'caixa', 'pia', 'balcao', 'mesa', 'cama', 'banheira', 'escrivaninha', 'telefone', 'pintado1', 'pintado2', 'telao', 'pipoqueira', 'poltrona2', 'poltrona3'];
const PAREDE = ['espelho', 'espelhopia', 'papel', 'armario', 'coifa', 'quadro', 'retrato', 'prateleira', 'cortina', 'cabide', 'lousa', 'relogioparede', 'mural', 'pintado', 'telao', 'placa', 'mapa', 'painel'];
const TAPETES = ['tapeteamarelo', 'tapeteazul', 'tapeterosa', 'tapetexadrez', 'tapetelistrado', 'tapete', 'capacho'];
// Não atrapalham o caminho e podem ficar em cima de outro móvel.
const PEQUENOS = ['abajur', 'luz', 'urso', 'livros', 'almofada', 'despertador', 'computador', 'pato', 'toalhas', 'panela', 'torradeira', 'chaleira', 'radio', 'flores', 'jiboia', 'cacto', 'lapis', 'bola', 'mochila', 'telefone', 'itens', 'registradora', 'peso', 'protetor', 'balde', 'concha', 'caranguejo', 'rolo', 'tigela', 'farinha', 'sino', 'cavalinho'];
// o que não vem na casa: preço em moedas da vila (0 já é dela)
const LOJA = {
  livros: 0, almofada: 0, tapeteazul: 0, jiboia: 0, pufe: 0, retrato: 0, chaleira: 5, cacto: 5, toalhas: 5, luz: 10, despertador: 10, tapetelistrado: 10, prateleira: 10, quadro: 10, mesalado: 10, iuca: 10, espada: 10, cortina: 10,
  cadeira: 15, estantebaixa: 15, balanco: 20, poltrona: 20, mesaredonda: 20, computador: 25, poltronaclara: 25, sofalaranja: 30, areia: 30, lareira: 35, beliche: 40, escorregador: 40
};
const NOMES_MOVEL = {
  livros: 'Livros', almofada: 'Almofada', tapeteazul: 'Tapete azul', jiboia: 'Plantinha', pufe: 'Pufe', retrato: 'Quadrinho', chaleira: 'Chaleira', cacto: 'Cacto', toalhas: 'Toalhas', luz: 'Abajur laranja', despertador: 'Despertador', tapetelistrado: 'Tapete laranja', prateleira: 'Prateleira', quadro: 'Quadro', mesalado: 'Mesinha redonda', iuca: 'Palmeira', espada: 'Planta alta', cortina: 'Cortina',
  cadeira: 'Cadeira azul', estantebaixa: 'Estante baixa', balanco: 'Cadeira de balanço', poltrona: 'Poltrona azul', mesaredonda: 'Mesa xadrez', escrivaninha: 'Escrivaninha', computador: 'Computador', poltronaclara: 'Poltrona clara', sofalaranja: 'Sofá laranja', areia: 'Caixa de areia', lareira: 'Lareira', beliche: 'Beliche', escorregador: 'Escorregador',
  porta: 'Porta', cama: 'Cama', criado: 'Criado-mudo', abajur: 'Abajur', comoda: 'Cômoda', espelho: 'Espelho', espelhopia: 'Espelho da pia', tapeteamarelo: 'Tapete amarelo', urso: 'Ursinho', caixa: 'Caixa de brinquedos', pia: 'Pia', vaso: 'Vaso', papel: 'Papel', banheira: 'Banheira', tapeterosa: 'Tapete rosa', pato: 'Patinho', lixeira: 'Lixeira', geladeira: 'Geladeira', balcao: 'Balcão', armario: 'Armário', torradeira: 'Torradeira', piacozinha: 'Pia da cozinha', fogao: 'Fogão', coifa: 'Coifa', panela: 'Panela', mesa: 'Mesa', cadeiracozinha: 'Cadeira', luminaria: 'Luminária', sofa: 'Sofá', relogio: 'Relógio', estante: 'Estante', tapetexadrez: 'Tapete xadrez', mesinha: 'Mesinha', flores: 'Flores', monstera: 'Planta grande', radio: 'Rádio'
};
// 'carteira2' é mais uma 'carteira'
const modelo = m => m === 'espelhopia' ? 'espelho' : m.replace(/\d$/, '');
const medida = m => lugar.medidas[modelo(m)];
const PAREDES = [['#ffd9e4', 'bolinhas'], ['#d9e2ff', 'liso'], ['#fff0c4', 'listras'], ['#cdeef2', 'liso'], ['#d8f0dd', 'listras'], ['#e8dcfa', 'estrelas'], ['#ffdccf', 'liso'], ['#b9d8f5', 'nuvens']];
const PISOS = [['#e3b98a', 'tabua'], ['#cf9a6a', 'tabua'], ['#f0d9b8', 'tabua'], ['#f3ead9', 'azulejo'], ['#d5e6ee', 'azulejo'], ['#f6cfdc', 'liso'], ['#bfe3c4', 'liso'], ['#cfc4ec', 'liso']];

// Tarefas de verdade, em passos curtos. `movel` é onde a tarefa acontece; `rotina`, os passos da Rotina que combinam com ela.
const ATIVIDADES_CASA = {
  dentes: { nome: 'Escovar os dentes', movel: 'pia', fig: 'escova', rotina: ['dentes'], monta: j => fazDentes(j) },
  banheiro: { nome: 'Ir ao banheiro', movel: 'vaso', fig: 'privada', rotina: [], monta: j => fazBanheiro(j) },
  lanche: { nome: 'Fazer um lanche', movel: 'balcao', fig: 'sanduiche', rotina: ['lanche', 'cafe'], monta: j => fazLanche(j) },
  mesa: { nome: 'Arrumar a mesa', movel: 'mesa', fig: 'talher', rotina: ['almoco', 'jantar', 'comer'], monta: j => fazMesa(j) },
  vestir: { nome: 'Trocar de roupa', movel: 'comoda', fig: 'camiseta', rotina: ['vestir', 'pijama'], monta: j => fazVestir(j) },
  guardar: { nome: 'Guardar os brinquedos', movel: 'caixa', fig: 'bola', rotina: ['arrumar'], monta: j => fazGuardar(j) },
  // só aparece quando ela traz compras do mercado (mercado.js)
  compras: { nome: 'Guardar as compras', movel: 'geladeira', fig: 'sacola', rotina: [], quando: () => !!(casa().sacola || []).length, monta: j => fazGuardarCompras(j) }
};
// passos da Rotina que só chamam a atenção para um móvel, na hora deles
const LEMBRETES_CASA = { banho: ['banheira', 'banho'], dormir: ['cama', 'sono'] };

// loja: dá para comprar e mudar móveis; quadro: o dia da Rotina na parede; desenhos: objetos feitos em SVG
const MUNDO = {
  casa: {
    nome: 'Casa', proxima: () => (casa().sacola || []).length ? ['compras', 'Vamos guardar as compras', 'mercado/guarde'] : null, imagem: 'moveis', medidas: MEDIDAS, comodos: COMODOS_CASA, base: BASE_CASA, atividades: ATIVIDADES_CASA, lembretes: LEMBRETES_CASA, loja: true, quadro: true, abre: true,
    // os desenhos que ela terminou em Pintar vão para a parede do quarto
    desenhos: () => ({ porta: [PORTA_DA_CASA, 96, 172], telao: [svgTelao(), 262, 142], pipoqueira: [PIPOQUEIRA, 92, 176], telefone: [figCasa('telefone'), 40, 40], ...Object.fromEntries((casa().quadros || []).filter(id => DESENHOS[id]).map((id, i) => ['pintado' + (i + 1), [svgPintado(id), 74, 74]])) }),
    aqui: 'Na casa', volta: 'Voltar para a casa',
    falas: ['oi', 'molhe', 'pasta', 'escove', 'enxague', 'maos', 'pao', 'recheio', 'feche', 'leve', 'camiseta', 'baixo', 'tenis', 'lugar', 'guardar', 'quem', 'nome', 'moveis', 'verdade', 'comer', 'paramesa', 'fogao', 'bata', 'porta', 'calma', 'papel', 'descarga', 'seque', 'ajuda', 'esfregue', 'aguanasmaos', 'limpinhas', 'qualnumero', 'maispapel', 'papellimpo', 'sozinha'].map(f => 'casa/' + f).concat('cinema/amanha', 'mercado/guarde', 'mercado/gelado', 'mercado/armario'),
    // o que os moradores fazem em cada hora do dia: 'o que:em que móvel:com que figura'
    vida: {
      manha: ['banheiro', 'perto:pia:escova', 'perto:pia:bolhas', 'perto:comoda:camiseta', 'perto:espelho:coracao', 'mesa:mesa:leite', 'mesa:mesa:paozinho', 'mesa:mesa:banana', 'senta:sofa', 'visita'],
      comer: ['banheiro', 'mesa:mesa:sopa', 'mesa:mesa:banana', 'mesa:mesa:sopa', 'senta:cadeiracozinha:biscoito', 'perto:balcao:maca', 'perto:piacozinha:bolhas', 'mesa:mesaredonda:leite', 'senta:sofa:biscoito'],
      brincar: ['banheiro', 'chao:tapeteamarelo:robo', 'chao:tapeteamarelo:boneca', 'chao:tapetexadrez:peca', 'chao:tapeteazul:ioio', 'perto:radio:musica', 'mesa:escrivaninha:pincel', 'senta:sofa:livroazul', 'perto:estante:livros', 'perto:monstera:gota', 'mesa:mesa:maca', 'senta:sofa:biscoito', 'perto:geladeira:uva', 'balanca:balanco', 'chao:areia:bola', 'visita', 'visita', 'passeia'],
      banho: ['banho:banheira', 'perto:pia:bolhas', 'perto:comoda:camiseta', 'senta:sofa:livroverde', 'chao:tapetexadrez:peca', 'senta:poltrona:livrorosa', 'visita'],
      ler: ['mesa:escrivaninha:caderno', 'senta:sofa:livroazul', 'senta:poltrona:livrorosa', 'mesa:mesa:caderno', 'perto:estante:livros', 'chao:tapeteamarelo:livroverde', 'chao:tapetexadrez:livroazul'],
      calma: ['banheiro', 'senta:sofa:livrorosa', 'senta:poltrona:livroazul', 'senta:poltronaclara:livroverde', 'chao:tapeteamarelo:livroazul', 'chao:tapetexadrez:livroverde', 'perto:espelho:coracao', 'senta:poltrona:pipoca', 'visita'],
      dormir: ['dorme:beliche', 'cochila:sofalaranja', 'cochila:sofa', 'cochila:poltrona', 'cochila:poltronaclara']
    }
  }
};
// Os jogos e apps que nascem de cada objeto, em qualquer lugar. Para ligar um jogo novo, ponha o id dele
// (de LUGARES ou de APPS, em js/) no objeto; ele abre com abreDoMundo, em js/vila.js, e na volta ela está de novo ali.
const JOGOS_DO_MUNDO = {
  escrivaninha: ['pintar', 'calculadora'], carteira: ['pintar', 'calculadora'], computador: ['calculadora'], caixa: ['pares'], estante: ['hoje'], estantebaixa: ['hoje'], livros: ['hoje'],
  monstera: ['jardim'], flores: ['jardim'], arvorona: ['jardim'], telefone: ['ligar', 'liz'], radio: ['musica'], retrato: ['fotos'], pintado: ['pintar'], telao: ['cinema'], padaria: ['correria'], cardapio: ['correria']
};
// o que só existe dentro do mundo, sem lugar na vila nem app
const SO_NO_MUNDO = [{ id: 'correria', nome: 'Correria', url: '../?vila' }, { id: 'cinema', nome: 'Cinema', pronta: () => Cinema.pronto(), abre: c => abreCinema(c) }];
// 'aberto', 'amanha' (os filmes de hoje acabaram) ou 'fechado' (nada liberado pelo adulto)
// CINEMA_NA_CASA: com false, a criança vê a sala com o telão apagado, e o adulto ainda pode experimentar os filmes em Adultos
const CINEMA_NA_CASA = true;
const estadoDoCinema = () => !CINEMA_NA_CASA || !Cinema.pronto() ? 'fechado' : Cinema.resta() || Cinema.comecado() ? 'aberto' : 'amanha';
const doMundo = id => LUGARES.find(l => l.id === id) || APPS.find(a => a.id === id) || SO_NO_MUNDO.find(a => a.id === id);
const FIG_JOGO = { pares: 'peca', pintar: 'paleta', jardim: 'planta', mercado: 'carrinho', correria: 'pao', cinema: 'claquete' };
// só aparece o que o adulto não escondeu
function jogoDoMundo(id) {
  const l = LUGARES.find(l => l.id === id), a = doMundo(id);
  if (!a || (l ? Vila.e.escondidos[id] : !appAberto(a))) return null;
  return { id, nome: a.nome, svg: FIG_JOGO[id] ? figCasa(FIG_JOGO[id]) : `<svg viewBox="0 0 80 80">${ICONES[id]}</svg>` };
}
const svgTelao = () => {
  const on = estadoDoCinema() === 'aberto';
  return `<svg viewBox="0 0 262 142"><rect x="14" y="8" width="234" height="128" rx="6" fill="#33251f"/><rect x="22" y="16" width="218" height="112" rx="3" fill="${on ? '#cfe6f7' : '#4b4f63'}"/>${on ? '<path d="M22 100q50-40 104-14t114-16v55a3 3 0 0 1-3 3H25a3 3 0 0 1-3-3Z" fill="#7cc79a"/><circle cx="196" cy="42" r="14" fill="#ffd34d"/><circle cx="131" cy="72" r="25" fill="#fff"/><path d="M123 58v28l24-14Z" fill="#c9484c"/>' : ''}
    <path d="M0 0h42q-2 84-30 140H0ZM262 0h-42q2 84 30 140h12Z" fill="#c9484c"/><path d="M14 0q0 80-8 140M28 0q-2 80-18 136M248 0q0 80 8 140M234 0q2 80 18 136" stroke="#9c3236" stroke-width="4"/><path d="M0 0h262v12q-16 12-32.750 0-16 12-32.750 0-16 12-32.750 0-16 12-32.750 0-16 12-32.750 0-16 12-32.750 0-16 12-32.750 0-16 12-32.750 0Z" fill="#ef6a6d"/></svg>`;
};
const PORTA_DA_CASA = '<svg viewBox="0 0 96 172"><rect width="96" height="172" rx="8" fill="#fffaf0"/><rect x="9" y="9" width="78" height="163" rx="5" fill="#3f8fe0"/><rect x="20" y="94" width="56" height="62" rx="6" fill="#3579c4"/><rect x="20" y="22" width="56" height="58" rx="28" fill="#cfeefb"/><path d="M48 22v58M20 52h56" stroke="#fff" stroke-width="5"/><circle cx="77" cy="90" r="5" fill="#ffd34d"/></svg>';
const PIPOQUEIRA = '<svg viewBox="0 0 92 176"><path d="M6 24 46 2l40 22Z" fill="#c9484c"/><path d="M6 24 19 17l7 7ZM40 5l6-3 6 3 4 19H36ZM86 24 73 17l-7 7Z" fill="#fff"/><rect x="8" y="24" width="76" height="72" fill="#e4f4fb"/><path d="M8 96V70q8-9 16-3 6-10 16-3 8-9 17 0 8-8 15 2 7-4 12 4v26Z" fill="#fff6d8" stroke="#e0b95a" stroke-width="2.500"/><g fill="#ffd34d"><circle cx="24" cy="80" r="4"/><circle cx="44" cy="76" r="4"/><circle cx="62" cy="82" r="4"/><circle cx="36" cy="88" r="3"/><circle cx="74" cy="86" r="3"/></g><path d="M34 24h24l-4 14H38Z" fill="#8fa0b8"/><path d="M8 24v72M84 24v72" stroke="#c9484c" stroke-width="6"/><path d="M14 30v34" stroke="#fff" stroke-width="5" stroke-linecap="round"/><rect x="2" y="96" width="88" height="52" rx="5" fill="#c9484c"/><rect x="14" y="106" width="64" height="30" rx="5" fill="#ffd34d"/><path d="M46 110l3.500 7 7.500 1-5.500 5 1.500 8-7-4-7 4 1.500-8-5.500-5 7.500-1Z" fill="#fff"/><g fill="#4b4f63"><circle cx="20" cy="160" r="15"/><circle cx="72" cy="160" r="15"/></g><g fill="#d5dce8"><circle cx="20" cy="160" r="7"/><circle cx="72" cy="160" r="7"/></g></svg>';
const svgPintado = id => `<svg viewBox="0 0 74 74"><rect width="74" height="74" rx="8" fill="#c98d59"/><rect x="6" y="6" width="62" height="62" rx="4" fill="#fff"/><svg x="8" y="8" width="58" height="58" ${desenho(id).slice(5)}</svg>`;
function entraEm(id) {
  lugar = MUNDO[id]; lugar.id = id;
  ({ comodos: COMODOS, base: BASE, atividades: ATIVIDADES, lembretes: LEMBRETES } = lugar);
  LARGURA = 0; for (const c of COMODOS) { c.x = LARGURA; LARGURA += c.l; }
}

// ---------- o que ela criou ----------
const casa = () => {
  const c = Vila.e.casa;
  if (!c.gente.length) c.gente.push({ ...EU_NOVO, c: 'quarto', x: 205, y: 330 });
  return c;
};
const elaMesma = () => casa().gente[0];
// quem ela é agora: ela mesma ou uma pessoa que está neste lugar. Fica só na memória, e o progresso e as moedas são sempre dela
let souQuem = '';
const euDaCasa = () => casa().gente.find(p => p.id === souQuem && p.t !== 'bicho' && vemAqui(p)) || elaMesma();
const nomeCurto = p => p.nome || p.papel || '';
// cada personagem está em um lugar ou em vários (`em`); sem `em`, só na casa. Ela vai a todos.
const vemAqui = p => p === elaMesma() || (p.em || ['casa']).includes(lugar.id);
const tiraDaqui = p => { p.em = (p.em || ['casa']).filter(l => l !== lugar.id); }; // sai do lugar, mas não é apagada
const genteDaqui = () => casa().gente.filter(vemAqui);
// a posição na casa fica em c, x e y; a dos outros lugares, em `pos`
const ondeEsta = p => lugar.id === 'casa' ? [p.c, p.x, p.y] : (p.pos || {})[lugar.id] || [];
const poeEm = (p, n) => { if (lugar.id === 'casa') [p.c, p.x, p.y] = n; else p.pos = { ...p.pos, [lugar.id]: n }; };
const ondeFica = m => lugar.loja && casa().moveis[m] !== undefined ? casa().moveis[m] : BASE[m] || 0; // 0: guardado
const temMovel = m => m in BASE || LOJA[m] === 0 || !!casa().tem[m];
// a hora de agora na Rotina, só para ler; quem marca passo é a própria Rotina
const passoDaRotina = () => { const { agora } = diaDaRotina(); return agora && !agora.livre ? agora : null; };

const ceuDeAgora = (h = new Date().getHours()) => h < 5 || h >= 19 ? ['#27316f', '<circle cx="62" cy="22" r="11" fill="#ffe08a"/><g fill="#fff"><circle cx="18" cy="16" r="1.800"/><circle cx="36" cy="34" r="1.800"/><circle cx="24" cy="54" r="1.800"/></g>'] : h < 17 ? ['#8fcbe6', '<circle cx="64" cy="20" r="11" fill="#ffd34d"/><path d="M12 34a7 7 0 0 1 13-4 6 6 0 0 1 11 4Z" fill="#fff"/>'] : ['#f0a792', '<circle cx="44" cy="54" r="13" fill="#ffd34d"/>'];
function svgComodo(c) {
  if (c.fundo) return c.fundo(c);
  const [ip, ic] = (lugar.loja && casa().cor[c.id]) || c.cor, [parede, papel] = PAREDES[ip] || PAREDES[0], [piso, tipo] = PISOS[ic] || PISOS[0], l = c.l, h = new Date().getHours();
  const PAPEIS = {
    liso: '', bolinhas: '<circle cx="12" cy="12" r="4" fill="#fff" opacity=".6"/><circle cx="36" cy="36" r="4" fill="#fff" opacity=".6"/>', listras: '<path d="M12 0v48M36 0v48" stroke="#fff" stroke-width="11" opacity=".45"/>',
    estrelas: '<path d="m14 6 2.500 5 5.500.8-4 3.900 1 5.500-5-2.600-5 2.600 1-5.500-4-3.900 5.500-.8Zm24 24 2 4 4.500.6-3.300 3.200.8 4.500-4-2.100-4 2.100.8-4.500-3.300-3.200 4.500-.6Z" fill="#fff" opacity=".75"/>', nuvens: '<path d="M8 26a6 6 0 0 1 6-8 8 8 0 0 1 15 0 6 6 0 0 1 5 8Z" fill="#fff" opacity=".7"/>'
  };
  const CHAOS = {
    liso: '', tabua: `<g stroke="${escuro(piso)}" stroke-width="2" opacity=".55"><path d="M0 1H120M0 31H120M30 0V31M90 31V60"/></g>`, azulejo: '<path d="M0 0H60V30H0ZM60 30H120V60H60Z" fill="#fff" opacity=".5"/>'
  };
  const ceu = ceuDeAgora(h), [jx, jy] = c.janela || [0, 0];
  return `<svg viewBox="0 0 ${l} ${FUNDO}"><defs><pattern id="p" width="48" height="48" patternUnits="userSpaceOnUse">${PAPEIS[papel]}</pattern><pattern id="c" width="120" height="60" patternUnits="userSpaceOnUse" y="${CHAO}">${CHAOS[tipo]}</pattern><clipPath id="j"><rect width="84" height="72" rx="6"/></clipPath></defs>
    <rect width="${l}" height="${CHAO}" fill="${parede}"/><rect width="${l}" height="${CHAO}" fill="url(#p)"/><rect y="${CHAO}" width="${l}" height="${FUNDO - CHAO}" fill="${piso}"/><rect y="${CHAO}" width="${l}" height="${FUNDO - CHAO}" fill="url(#c)"/>
    <rect y="${CHAO}" width="${l}" height="12" fill="#000" opacity=".07"/><rect y="${CHAO - 11}" width="${l}" height="12" fill="#fff"/>
    ${c.janela ? `<g transform="translate(${jx - 42} ${jy})"><rect x="-6" y="-6" width="96" height="84" rx="10" fill="#fff"/><g clip-path="url(#j)"><rect width="84" height="72" fill="${ceu[0]}"/>${ceu[1]}<path d="M0 60q24-14 46-4t38-4v24H0Z" fill="#7cc79a"/></g><path d="M42 0v72M0 36h84" stroke="#fff" stroke-width="5"/><rect x="-11" y="76" width="106" height="8" rx="4" fill="#fff"/><path d="M-9 84h102" stroke="#000" stroke-width="3" opacity=".08"/></g>` : ''}
    <rect width="7" height="${CHAO}" fill="#fff"/><rect x="${l - 7}" width="7" height="${CHAO}" fill="#fff"/><rect x="7" width="4" height="${CHAO}" fill="#000" opacity=".06"/></svg>`;
}
// quadro na parede do quarto: cada passo feito de verdade na Rotina ganha uma estrela
function svgQuadroDia() {
  const l = diaDaRotina().l.filter(p => !p.livre).slice(0, 12), col = 4, lin = Math.max(2, Math.ceil(l.length / col));
  return [`<svg viewBox="0 0 104 ${lin * 23 + 12}"><rect width="104" height="${lin * 23 + 12}" rx="9" fill="#c98d59"/><rect x="5" y="5" width="94" height="${lin * 23 + 2}" rx="5" fill="#fffaf0"/>${l.map((p, i) => {
    const x = 8 + i % col * 22.500, y = 7 + (i / col | 0) * 23, feito = p.s === 'feito';
    return `<svg x="${x}" y="${y}" width="20" height="20" viewBox="0 0 80 80" opacity="${feito ? 1 : .4}">${(PASSOS_ROTINA[p.p] || PASSOS_ROTINA.brincar)[1]}</svg>${feito ? `<svg x="${x + 9}" y="${y + 9}" width="14" height="14" viewBox="0 0 80 80">${FIGURAS.estrela}</svg>` : ''}`;
  }).join('')}</svg>`, 104, lin * 23 + 12];
}
async function carregaMoveis(j) {
  const t = j.cena.textures;
  const nome = lugar.imagem, medidas = lugar.medidas;
  if (t.exists(nome)) return;
  const i = new Image(); i.src = `casa/${nome}.webp?v=` + Vila.VERSAO;
  await new Promise((ok, erro) => { i.onload = ok; i.onerror = () => erro(new Error('móveis não abriram')); });
  if (t.exists(nome)) return;
  const f = t.addImage(nome, i);
  for (const [m, [, , , , , , x, y, l, a]] of Object.entries(medidas)) f.add(m, 0, x, y, l, a);
}
const poeMovel = (j, m, x = 0, y = 0, e = 1) => { const [, , ox, oy] = medida(m); return j.cena.add.image(x, y, lugar.imagem, modelo(m)).setOrigin(ox, Math.min(oy, 1)).setScale(e / 2); };
entraEm('casa');
