// O que existe na Casa: cômodos, móveis, lojinha e atividades. Um lugar novo do mundo tem as mesmas partes.
// Medidas em unidades do mundo (96 = 1 metro). `y` é a borda da frente do móvel no chão; 0 encosta na parede.
const CHAO = 190, FUNDO = 500; // onde a parede encontra o chão, e a borda de baixo do desenho
const COMODOS = [
  { id: 'quarto', nome: 'Quarto', fig: 'cama', l: 410, cor: [0, 0], janela: [72, 20] },
  { id: 'banheiro', nome: 'Banheiro', fig: 'banho', l: 390, cor: [3, 4], janela: [196, 16] },
  { id: 'cozinha', nome: 'Cozinha', fig: 'panela', l: 540, cor: [2, 3], janela: [330, 14] },
  { id: 'sala', nome: 'Sala', fig: 'sofa', l: 460, cor: [4, 1], janela: [180, 18] }
];
let soma = 0;
for (const c of COMODOS) { c.x = soma; soma += c.l; }
const LARGURA = soma;
const comodo = id => COMODOS.find(c => c.id === id);

// onde cada móvel começa: [cômodo, x dentro dele, y]
const BASE = {
  cama: ['quarto', 72, 0], criado: ['quarto', 168, 0], abajur: ['quarto', 168, 200], comoda: ['quarto', 318, 0], espelho: ['quarto', 318, 98], tapeteamarelo: ['quarto', 205, 395], urso: ['quarto', 150, 345], caixa: ['quarto', 345, 420],
  pia: ['banheiro', 82, 0], espelhopia: ['banheiro', 82, 104], vaso: ['banheiro', 196, 0], papel: ['banheiro', 245, 150], banheira: ['banheiro', 316, 0], tapeterosa: ['banheiro', 200, 380], pato: ['banheiro', 255, 345], lixeira: ['banheiro', 32, 330],
  geladeira: ['cozinha', 72, 0], balcao: ['cozinha', 206, 0], armario: ['cozinha', 206, 86], torradeira: ['cozinha', 236, 186], piacozinha: ['cozinha', 342, 0], fogao: ['cozinha', 474, 0], coifa: ['cozinha', 474, 74], panela: ['cozinha', 452, 178], mesa: ['cozinha', 230, 420], cadeiracozinha: ['cozinha', 350, 420],
  luminaria: ['sala', 44, 0], sofa: ['sala', 178, 0], relogio: ['sala', 322, 0], estante: ['sala', 402, 0], tapetexadrez: ['sala', 210, 420], mesinha: ['sala', 215, 370], flores: ['sala', 215, 352], monstera: ['sala', 52, 470], radio: ['sala', 372, 400]
};
// Fazem parte de uma atividade: mudam de lugar, mas não vão para a caixa.
const FIXOS = ['comoda', 'espelho', 'caixa', 'pia', 'balcao', 'mesa', 'cama', 'banheira'];
const PAREDE = ['espelho', 'espelhopia', 'papel', 'armario', 'coifa', 'quadro', 'retrato', 'prateleira', 'cortina'];
const TAPETES = ['tapeteamarelo', 'tapeteazul', 'tapeterosa', 'tapetexadrez', 'tapetelistrado'];
// Não atrapalham o caminho e podem ficar em cima de outro móvel.
const PEQUENOS = ['abajur', 'luz', 'urso', 'livros', 'almofada', 'despertador', 'computador', 'pato', 'toalhas', 'panela', 'torradeira', 'chaleira', 'radio', 'flores', 'jiboia', 'cacto'];
// o que não vem na casa: preço em moedas da vila (0 já é dela)
const LOJA = {
  livros: 0, almofada: 0, tapeteazul: 0, jiboia: 0, pufe: 0, retrato: 0, chaleira: 5, cacto: 5, toalhas: 5, luz: 10, despertador: 10, tapetelistrado: 10, prateleira: 10, quadro: 10, mesalado: 10, iuca: 10, espada: 10, cortina: 10,
  cadeira: 15, estantebaixa: 15, balanco: 20, poltrona: 20, mesaredonda: 20, escrivaninha: 20, computador: 25, poltronaclara: 25, sofalaranja: 30, areia: 30, lareira: 35, beliche: 40, escorregador: 40
};
const NOMES_MOVEL = {
  livros: 'Livros', almofada: 'Almofada', tapeteazul: 'Tapete azul', jiboia: 'Plantinha', pufe: 'Pufe', retrato: 'Quadrinho', chaleira: 'Chaleira', cacto: 'Cacto', toalhas: 'Toalhas', luz: 'Abajur laranja', despertador: 'Despertador', tapetelistrado: 'Tapete laranja', prateleira: 'Prateleira', quadro: 'Quadro', mesalado: 'Mesinha redonda', iuca: 'Palmeira', espada: 'Planta alta', cortina: 'Cortina',
  cadeira: 'Cadeira azul', estantebaixa: 'Estante baixa', balanco: 'Cadeira de balanço', poltrona: 'Poltrona azul', mesaredonda: 'Mesa xadrez', escrivaninha: 'Escrivaninha', computador: 'Computador', poltronaclara: 'Poltrona clara', sofalaranja: 'Sofá laranja', areia: 'Caixa de areia', lareira: 'Lareira', beliche: 'Beliche', escorregador: 'Escorregador',
  cama: 'Cama', criado: 'Criado-mudo', abajur: 'Abajur', comoda: 'Cômoda', espelho: 'Espelho', espelhopia: 'Espelho da pia', tapeteamarelo: 'Tapete amarelo', urso: 'Ursinho', caixa: 'Caixa de brinquedos', pia: 'Pia', vaso: 'Vaso', papel: 'Papel', banheira: 'Banheira', tapeterosa: 'Tapete rosa', pato: 'Patinho', lixeira: 'Lixeira', geladeira: 'Geladeira', balcao: 'Balcão', armario: 'Armário', torradeira: 'Torradeira', piacozinha: 'Pia da cozinha', fogao: 'Fogão', coifa: 'Coifa', panela: 'Panela', mesa: 'Mesa', cadeiracozinha: 'Cadeira', luminaria: 'Luminária', sofa: 'Sofá', relogio: 'Relógio', estante: 'Estante', tapetexadrez: 'Tapete xadrez', mesinha: 'Mesinha', flores: 'Flores', monstera: 'Planta grande', radio: 'Rádio'
};
const medida = m => MEDIDAS[m === 'espelhopia' ? 'espelho' : m];
const PAREDES = [['#ffd9e4', 'bolinhas'], ['#d9e2ff', 'liso'], ['#fff0c4', 'listras'], ['#cdeef2', 'liso'], ['#d8f0dd', 'listras'], ['#e8dcfa', 'estrelas'], ['#ffdccf', 'liso'], ['#b9d8f5', 'nuvens']];
const PISOS = [['#e3b98a', 'tabua'], ['#cf9a6a', 'tabua'], ['#f0d9b8', 'tabua'], ['#f3ead9', 'azulejo'], ['#d5e6ee', 'azulejo'], ['#f6cfdc', 'liso'], ['#bfe3c4', 'liso'], ['#cfc4ec', 'liso']];

// Tarefas de verdade, em passos curtos. `movel` é onde a tarefa acontece; `rotina`, os passos da Rotina que combinam com ela.
const ATIVIDADES = {
  dentes: { nome: 'Escovar os dentes', movel: 'pia', fig: 'escova', rotina: ['dentes'], monta: j => fazDentes(j) },
  lanche: { nome: 'Fazer um lanche', movel: 'balcao', fig: 'sanduiche', rotina: ['lanche', 'cafe'], monta: j => fazLanche(j) },
  mesa: { nome: 'Arrumar a mesa', movel: 'mesa', fig: 'talher', rotina: ['almoco', 'jantar', 'comer'], monta: j => fazMesa(j) },
  vestir: { nome: 'Trocar de roupa', movel: 'comoda', fig: 'camiseta', rotina: ['vestir', 'pijama'], monta: j => fazVestir(j) },
  guardar: { nome: 'Guardar os brinquedos', movel: 'caixa', fig: 'bola', rotina: ['arrumar'], monta: j => fazGuardar(j) }
};
// passos da Rotina que só chamam a atenção para um móvel, na hora deles
const LEMBRETES = { banho: ['banheira', 'banho'], dormir: ['cama', 'sono'] };

// ---------- o que ela criou ----------
const casa = () => {
  const c = Vila.e.casa;
  if (!c.gente.length) c.gente.push({ ...EU_NOVO, c: 'quarto', x: 205, y: 330 });
  return c;
};
const euDaCasa = () => casa().gente[0];
const ondeFica = m => casa().moveis[m] !== undefined ? casa().moveis[m] : BASE[m] || 0; // 0: guardado
const temMovel = m => m in BASE || LOJA[m] === 0 || !!casa().tem[m];
// a hora de agora na Rotina, só para ler; quem marca passo é a própria Rotina
const passoDaRotina = () => { const { agora } = diaDaRotina(); return agora && !agora.livre ? agora : null; };

function svgComodo(c) {
  const [ip, ic] = casa().cor[c.id] || c.cor, [parede, papel] = PAREDES[ip] || PAREDES[0], [piso, tipo] = PISOS[ic] || PISOS[0], l = c.l, h = new Date().getHours();
  const PAPEIS = {
    liso: '', bolinhas: '<circle cx="12" cy="12" r="4" fill="#fff" opacity=".6"/><circle cx="36" cy="36" r="4" fill="#fff" opacity=".6"/>', listras: '<path d="M12 0v48M36 0v48" stroke="#fff" stroke-width="11" opacity=".45"/>',
    estrelas: '<path d="m14 6 2.500 5 5.500.8-4 3.900 1 5.500-5-2.600-5 2.600 1-5.500-4-3.900 5.500-.8Zm24 24 2 4 4.500.6-3.300 3.200.8 4.500-4-2.100-4 2.100.8-4.500-3.300-3.200 4.500-.6Z" fill="#fff" opacity=".75"/>', nuvens: '<path d="M8 26a6 6 0 0 1 6-8 8 8 0 0 1 15 0 6 6 0 0 1 5 8Z" fill="#fff" opacity=".7"/>'
  };
  const CHAOS = {
    liso: '', tabua: `<g stroke="${escuro(piso)}" stroke-width="2" opacity=".55"><path d="M0 1H120M0 31H120M30 0V31M90 31V60"/></g>`, azulejo: '<path d="M0 0H60V30H0ZM60 30H120V60H60Z" fill="#fff" opacity=".5"/>'
  };
  const ceu = h < 5 || h >= 19 ? ['#27316f', '<circle cx="62" cy="22" r="11" fill="#ffe08a"/><g fill="#fff"><circle cx="18" cy="16" r="1.800"/><circle cx="36" cy="34" r="1.800"/><circle cx="24" cy="54" r="1.800"/></g>'] : h < 17 ? ['#8fcbe6', '<circle cx="64" cy="20" r="11" fill="#ffd34d"/><path d="M12 34a7 7 0 0 1 13-4 6 6 0 0 1 11 4Z" fill="#fff"/>'] : ['#f0a792', '<circle cx="44" cy="54" r="13" fill="#ffd34d"/>'];
  const [jx, jy] = c.janela;
  return `<svg viewBox="0 0 ${l} ${FUNDO}"><defs><pattern id="p" width="48" height="48" patternUnits="userSpaceOnUse">${PAPEIS[papel]}</pattern><pattern id="c" width="120" height="60" patternUnits="userSpaceOnUse" y="${CHAO}">${CHAOS[tipo]}</pattern><clipPath id="j"><rect width="84" height="72" rx="6"/></clipPath></defs>
    <rect width="${l}" height="${CHAO}" fill="${parede}"/><rect width="${l}" height="${CHAO}" fill="url(#p)"/><rect y="${CHAO}" width="${l}" height="${FUNDO - CHAO}" fill="${piso}"/><rect y="${CHAO}" width="${l}" height="${FUNDO - CHAO}" fill="url(#c)"/>
    <rect y="${CHAO}" width="${l}" height="12" fill="#000" opacity=".07"/><rect y="${CHAO - 11}" width="${l}" height="12" fill="#fff"/>
    <g transform="translate(${jx - 42} ${jy})"><rect x="-6" y="-6" width="96" height="84" rx="10" fill="#fff"/><g clip-path="url(#j)"><rect width="84" height="72" fill="${ceu[0]}"/>${ceu[1]}<path d="M0 60q24-14 46-4t38-4v24H0Z" fill="#7cc79a"/></g><path d="M42 0v72M0 36h84" stroke="#fff" stroke-width="5"/><rect x="-11" y="76" width="106" height="8" rx="4" fill="#fff"/><path d="M-9 84h102" stroke="#000" stroke-width="3" opacity=".08"/></g>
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
  if (t.exists('moveis')) return;
  const i = new Image(); i.src = 'casa/moveis.webp?v=' + Vila.VERSAO;
  await new Promise((ok, erro) => { i.onload = ok; i.onerror = () => erro(new Error('móveis não abriram')); });
  if (t.exists('moveis')) return;
  const f = t.addImage('moveis', i);
  for (const [m, [, , , , , , x, y, l, a]] of Object.entries(MEDIDAS)) f.add(m, 0, x, y, l, a);
}
const poeMovel = (j, m, x = 0, y = 0, e = 1) => { const [, , ox, oy] = medida(m); return j.cena.add.image(x, y, 'moveis', m === 'espelhopia' ? 'espelho' : m).setOrigin(ox, Math.min(oy, 1)).setScale(e / 2); };
