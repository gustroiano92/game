// Planta da loja em metros (GDD Anexo A, ARQUITETURA 7.1 e 26). X: 0 = parede das geladeiras, 9 = parede da direita.
// Z: 0 = porta da rua, 16 = parede do fundo. Rumo: 0 = olha para o fundo (+Z), PI/2 = olha para +X. Sem Three: a simulação usa este arquivo.
/** @import {Zona, Posto} from './tipos.js' */

export const LOJA = { largura: 9, fundo: 16, altura: 3.3 };

/** Obstáculos. `caixas` em [x0, x1, z0, z1]; `discos` em [x, z, raio]; `altura` do topo, para visada e retícula.
 * so: 'cliente' = só atrapalha clientes; 'presa' = só com a corrente presa. solto: sai da conta quando alguém leva embora.
 * @type {Record<string, {caixas?:number[][], discos?:number[][], altura:number, so?:'cliente'|'presa', solto?:boolean}>} */
export const MOVEIS = {
  geladeiras:     { caixas: [[0, .75, 5, 12.6]], altura: 2.15 },
  gondolaA:       { caixas: [[1.95, 3.05, 5.7, 11.6]], altura: 1.5 },
  gondolaB:       { caixas: [[4.3, 5.25, 5.7, 11.6]], altura: 1.5 },
  gondolaC:       { caixas: [[6.5, 7.3, 5.7, 11.6]], altura: 1.5 },
  paredeDir:      { caixas: [[8.55, 9, 5.7, 12.4]], altura: 1.34 },
  vitrine:        { caixas: [[3.3, 7.1, 14.2, 14.9]], altura: 1.22 },
  frios:          { caixas: [[7.15, 9, 14.2, 14.9]], altura: 1 },
  ilha:           { caixas: [[4.05, 6.4, 12.58, 13.35]], altura: .92 },
  mesa:           { caixas: [[3.18, 4.03, 12.76, 13.35]], altura: .8 },
  carrinho:       { caixas: [[2.35, 3.05, 14, 14.5]], altura: 1.9, solto: true },
  papelao:        { caixas: [[1.85, 2.25, 15.2, 15.6]], altura: .68 },
  engradados:     { caixas: [[.08, .42, 15.1, 15.6]], altura: .58 },
  caixa2:         { caixas: [[1, 1.55, .95, 3.15]], altura: .88 },
  caixa1:         { caixas: [[3, 3.55, .95, 3.15]], altura: .88 },
  bracos2:        { caixas: [[.45, 1.02, .95, 1.45], [.45, 1.02, 2.65, 3.15]], altura: .88 },
  bracos1:        { caixas: [[2.4, 3.02, .95, 1.45], [2.4, 3.02, 2.65, 3.15]], altura: .88 },
  banco:          { caixas: [[2.32, 2.72, 1.8, 2.25]], altura: 1.02, so: 'cliente' },
  freezer:        { caixas: [[4.75, 5.45, .95, 2.8]], altura: .95 },
  poste:          { caixas: [[5.04, 5.16, 2.94, 3.06]], altura: 3.25 },
  pilha:          { caixas: [[8.36, 8.9, 1.26, 3]], altura: .84 },
  postesCorrente: { discos: [[1, .35, .1], [2.5, .35, .1]], altura: .95 },
  corrente:       { caixas: [[1, 2.5, .3, .4]], altura: .92, so: 'presa' },
  cestinhas:      { caixas: [[6.15, 6.55, .95, 1.25]], altura: .8 },
};

/** Onde a pessoa fica para pegar cada produto (A.2). rumo: para onde ela olha. movel: onde o vão está.
 * @type {Record<string, {x:number, z:number, zona:Zona, rumo:number, movel:string}>} */
export const VAGAS = {
  lata:       { x: 1.15, z: 6.4,  zona: 'C1', rumo: -Math.PI / 2, movel: 'geladeiras' },
  garrafa:    { x: 1.15, z: 8.3,  zona: 'C1', rumo: -Math.PI / 2, movel: 'geladeiras' },
  suco:       { x: 1.15, z: 10.2, zona: 'C1', rumo: -Math.PI / 2, movel: 'geladeiras' },
  arroz:      { x: 1.6,  z: 7.2,  zona: 'C1', rumo: Math.PI / 2,  movel: 'gondolaA' },
  leite:      { x: 3.4,  z: 7.2,  zona: 'C2', rumo: -Math.PI / 2, movel: 'gondolaA' },
  biscoito:   { x: 3.95, z: 9.4,  zona: 'C2', rumo: Math.PI / 2,  movel: 'gondolaB' },
  salgadinho: { x: 5.6,  z: 7.2,  zona: 'C3', rumo: -Math.PI / 2, movel: 'gondolaB' },
  chocolate:  { x: 6.15, z: 9.4,  zona: 'C3', rumo: Math.PI / 2,  movel: 'gondolaC' },
  cafe:       { x: 7.65, z: 10.9, zona: 'C4', rumo: -Math.PI / 2, movel: 'gondolaC' },
  sabao:      { x: 8.2,  z: 7,    zona: 'C4', rumo: Math.PI / 2,  movel: 'paredeDir' },
  xampu:      { x: 8.2,  z: 9,    zona: 'C4', rumo: Math.PI / 2,  movel: 'paredeDir' },
  congelado:  { x: 5.2,  z: 12.3, zona: 'T',  rumo: 0,            movel: 'ilha' },
  ovos:       { x: 3.6,  z: 12.4, zona: 'T',  rumo: 0,            movel: 'mesa' },
  picole:     { x: 5.75, z: 1.9,  zona: 'FD', rumo: -Math.PI / 2, movel: 'freezer' },
};

/** Postos (A.1), na ordem das teclas 1 a 4. rumo: da funcionária, virada para o trabalho; rumoCliente: de quem está no lugar 0.
 * fila: [x, z] do lugar 0 ao 5. objeto: pontos de trabalho em [x, z].
 * @type {Record<Posto, {tecla:number, quem:string, lugar:number[], rumo:number, rumoCliente:number, corredor:Zona, objeto:Record<string,number[]>, fila:number[][]}>} */
export const POSTOS_PLANTA = {
  caixa2: {
    tecla: 1, quem: 'kethelyn', lugar: [.72, 2], rumo: 1.748, rumoCliente: -Math.PI / 2, corredor: 'C1',
    objeto: { leitor: [1.28, 1.9], gaveta: [1.1, 1.2] },
    fila: [[1.95, 1.9], [1.95, 2.75], [1.95, 3.5], [1.95, 4.2], [1.95, 4.9], [2.6, 5]],
  },
  caixa1: {
    tecla: 2, quem: 'vitoria', lugar: [2.72, 2], rumo: 1.748, rumoCliente: -Math.PI / 2, corredor: 'C2',
    objeto: { leitor: [3.28, 1.9], gaveta: [3.1, 1.2] },
    fila: [[3.95, 1.9], [3.98, 2.75], [4, 3.5], [4, 4.2], [4.05, 4.9], [4.7, 5]],
  },
  padaria: {
    tecla: 3, quem: 'rachel', lugar: [6.05, 15.3], rumo: -2.486, rumoCliente: 0, corredor: 'C3',
    objeto: { assadeira: [5.55, 14.65], assadeiraDe: [5.45, 14.65], assadeiraAte: [5.65, 14.65] },
    fila: [[5.05, 13.8], [4.45, 13.8], [3.85, 13.8], [3.25, 13.75], [2.6, 13.55], [1.95, 13.4]],
  },
  frios: {
    tecla: 4, quem: 'tatiane', lugar: [7.5, 15.35], rumo: 2.509, rumoCliente: 0, corredor: 'C4',
    objeto: { maquina: [8.05, 14.6], balanca: [7.6, 14.6] },
    fila: [[8.55, 13.8], [8.55, 13.24], [8.5, 12.68], [8.15, 11.95], [7.95, 11.2], [7.92, 10.5]],
  },
};

/** Corredores: X do centro (GDD 1.5) e trecho em Z (GDD 4.4). */
export const CORREDORES = { C1: 1.35, C2: 3.68, C3: 5.88, C4: 7.92, z0: 5.4, z1: 11.9 };

export const ENTRADA = { x0: 5.8, x1: 8, z: 0 };
/** A do caixa 2 só existe com a corrente solta. */
export const SAIDAS = { caixa1: [4.3, 0], caixa2: [1.95, 0] };
/** Onde se anda do lado de fora; quem surge e some fica além de x0 e x1. */
export const CALCADA = { x0: -6, x1: 15, z0: -.9, z1: -.1, meio: -.5 };

/** A frente inteira é o vão da porta de aço. borda[palmos] = Y da chapa; 6 = escancarada (GDD 13.2). */
export const PORTA = { x0: 0, x1: 9, z: 0, borda: [0, 1.3, 1.65, 2, 2.35, 2.75, 3.3] };
/** Porta do estoque na parede do fundo; o Gustavo mora do outro lado. */
export const PORTA_ESTOQUE = { x0: .63, x1: 1.67, z: 16, altura: 2.03 };

/** Outros pontos do Anexo A.1, em [x, z]. */
export const PONTOS = {
  cestinhas: [6.35, 1.1], cestinhasPega: [6.75, 1.35],
  forno: [1.15, 16.6], fornoPorta: [1.15, 15.6],
  carrinho: [2.7, 14.25], carrinhoRachel: [3, 15],
  pilha: [8.6, 2.45], quadro: [0, .92], quadroPega: [.4, .6],
  freezer: [5.1, 1.9], freezerPega: [5.75, 1.9],
  poste: [5.1, 2.8],
};

/** Raios de corpo e distâncias entre centros, em m (GDD 8.7, ARQUITETURA 7.3 e 26). */
export const RAIOS = { pessoa: .28, espremido: .26, kethelyn: .2, conforto: .56, minimo: .42, par: .35 };

/** Prédio da frente (GDD 14.1): janela n = 1..8 na fileira de cima, 9..16 na de baixo, X crescente. */
export const PREDIO = { x0: 2, x1: 7, y0: .8, y1: 2.9, z: -9, colunas: 8, fileiras: 2 };
/** @param {number} n 1..16 @returns {{x:number, y:number, z:number, l:number, a:number}} centro e tamanho da célula */
export function janelaDe(n) {
  const l = (PREDIO.x1 - PREDIO.x0) / PREDIO.colunas, a = (PREDIO.y1 - PREDIO.y0) / PREDIO.fileiras, i = n - 1;
  return { x: PREDIO.x0 + (i % 8 + .5) * l, y: PREDIO.y1 - ((i / 8 | 0) + .5) * a, z: PREDIO.z, l, a };
}

/** Na calçada: capa, abertura e fim do dia (Anexo B). A equipe senta em duas fileiras. antenor: onde o Seu Antenor espera
 * a loja abrir no dia 1 (a simulação o faz começar aí). */
export const FACHADA = { caderneta: [3.4, -.5], livia: [6.3, -.5], antenor: [4.15, -.6], equipe: { x0: 3.1, x1: 5.3, z0: -.6, z1: -1.3 } };

/** Modo da Lívia (GDD 17.2). Esconderijos: móvel que tampa a Cecilia, sempre para a câmera liviaCecilia. */
export const LIVIA = { bandeja: 'gondolaB', esconderijos: ['freezer', 'pilha', 'gondolaB', 'gondolaC'] };

/** GDD 4.4. FE e FD se dividem em X = 4,6. */
export const ZONAS = ['C1', 'C2', 'C3', 'C4', 'FE', 'FD', 'T', 'RUA'];
/** @param {number} x @param {number} z @returns {Zona} */
export function zonaDe(x, z) {
  if (z < 0) return 'RUA';
  if (z < 5.4) return x < 4.6 ? 'FE' : 'FD';
  if (z > 11.9) return 'T';
  return x < 2.5 ? 'C1' : x < 4.775 ? 'C2' : x < 6.9 ? 'C3' : 'C4';   // meio de cada gôndola
}

/** MOVEIS em lista plana, na ordem da tabela.
 * @type {{movel:string, x0:number, x1:number, z0:number, z1:number, r:number, altura:number, so:string|null}[]}
 * r > 0 = disco de centro (x0, z0), com x0 = x1 e z0 = z1 */
export const OBSTACULOS = [];
for (const movel in MOVEIS) {
  const m = MOVEIS[movel], so = m.so || null, altura = m.altura;
  for (const [x0, x1, z0, z1] of m.caixas || []) OBSTACULOS.push({ movel, x0, x1, z0, z1, r: 0, altura, so });
  for (const [x, z, r] of m.discos || []) OBSTACULOS.push({ movel, x0: x, x1: x, z0: z, z1: z, r, altura, so });
}
