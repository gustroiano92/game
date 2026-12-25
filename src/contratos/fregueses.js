// Os 16 fregueses (GDD 14.2 e A.4), os jeitos (GDD 8.2) e o guarda-roupa: o que cada índice de Aparencia quer dizer.
/** @import {Aparencia, Jeito} from './tipos.js' */

/** GDD 8.2. parte: fração dos de passagem; passo em m/s; itens de prateleira [mínimo, máximo]; k: impaciência.
 * @type {Record<Jeito, {parte:number, passo:number, itens:number[], k:number}>} */
export const JEITOS = {
  direto:      { parte: .28, passo: 1.6,  itens: [1, 2], k: 1.35 },
  comum:       { parte: .37, passo: 1.25, itens: [2, 3], k: 1 },
  pesquisador: { parte: .2,  passo: 1,    itens: [1, 3], k: .85 },
  passeador:   { parte: .15, passo: .9,   itens: [1, 3], k: .7 },
};

// ─────────────── Guarda-roupa: índice -> significado ───────────────

/** Três corpos em duas construções: 0 a 2 ombro largo, 3 a 5 quadril largo. */
export const CORPOS = ['fino', 'medio', 'cheio', 'fino', 'medio', 'cheio'];
export const IDADES = ['jovem', 'adulto', 'idoso'];
export const PELES = ['#F7CDB0', '#F0B792', '#DFA27A', '#C68A62', '#A9704B', '#8A5638', '#6B3F29', '#4B2C1E'];
export const CABELOS = ['careca', 'rente', 'curto repartido', 'calvo no alto', 'curto cheio', 'chanel', 'comprido liso', 'cachos no topo', 'crespo volumoso', 'coque', 'rabo baixo', 'trancas'];
export const CORES_CABELO = ['#150C09', '#2C170D', '#5A3A28', '#B9791F', '#7A2E1E', '#B5602C', '#8D8A86', '#C3CAD6'];
export const CIMAS = ['camiseta', 'camiseta larga', 'camisa social', 'camisa de manga dobrada', 'regata', 'vestido', 'cardiga', 'macacao'];
/** Sem amarelo: o tom da etiqueta é só da etiqueta, e nada entre a cintura e o bolso pode confundir (ARTE 2.4). */
export const CORES_CIMA = ['#F2EEE6', '#5B8FC7', '#2F5E8E', '#3F8F5A', '#9CCBB0', '#E27A3A', '#B5532E', '#C23B3B', '#7A2038', '#F07F6E', '#B79AD6', '#7A4FC0', '#F2A9BE', '#8A9097', '#3E434B', '#2BA6A0'];
export const BAIXOS = ['jeans', 'calca social', 'bermuda', 'saia', 'legging'];
export const CORES_BAIXO = ['#4A7099', '#2F4A6B', '#8FA9C2', '#2B2D33', '#5A5F68', '#8B7355', '#C9BBA2', '#5E6B4A', '#7A2038', '#E9E4DA'];
export const SAPATOS = ['tenis', 'sandalia', 'chinelo', 'sapato'];
export const CORES_SAPATO = ['#F3F1EC', '#1E1F25', '#6B4226', '#3B6EA8', '#C23B3B', '#8D8A86', '#F07F6E', '#2BA6A0'];
/** Altura em m: de 1,50 a 1,86. @param {Pick<Aparencia,'altura'>} a */
export const alturaDe = a => 1.68 + .18 * a.altura;

// ─────────────── Os 16 ───────────────

/** @returns {Aparencia} altura em m; largura -1..1; o resto, índices das listas acima (corpo 0..5) */
const ap = (assinatura, m, corpo, largura, rosto, idade, pele, cabelo, corCabelo, cima, corCima, baixo, corBaixo, sapato, corSapato, acessorios = []) =>
  ({ corpo, largura, altura: Math.round((m - 1.68) / .18 * 1000) / 1000, rosto, idade, pele, cabelo, corCabelo, cima, corCima, baixo, corBaixo, sapato, corSapato, acessorios, assinatura });

/** costume: pao (unidades), frios (g) e itens de prateleira. O que não estreou vira pão.
 * assina: o que m_ass_<n> tem de mostrar (ARTE 10.2). presente: chega na manhã seguinte ao vínculo 3.
 * @type {Record<number, {n:number, nome:string, idade:number, jeito:Jeito, costume:{pao?:number, frios?:number, itens:string[]},
 *   presente:{id:string, nome:string}|null, altura:number, assina:string, conversa:number[], aparencia:Aparencia}>} */
export const FREGUESES = {
  1:  { n: 1,  nome: 'Seu Antenor',  idade: 72, jeito: 'passeador',   costume: { pao: 3, itens: ['cafe'] },            presente: { id: 'apoio', nome: 'Apoio de madeira' },        altura: 1.64, conversa: [12],
    assina: 'boina xadrez e bigode branco; anda curvado',            aparencia: ap(1, 1.64, 0, -.3, 0, 2, 1, 1, 7, 2, 1, 1, 5, 1, 2) },
  2:  { n: 2,  nome: 'Dona Cida',    idade: 58, jeito: 'pesquisador', costume: { frios: 200, itens: ['leite'] },       presente: { id: 'toldo', nome: 'Toldo' },                   altura: 1.57, conversa: [4],
    assina: 'óculos na corrente; estampa floral do vestido',         aparencia: ap(2, 1.57, 5, .3, 1, 1, 2, 4, 4, 5, 3, 3, 7, 1, 2) },
  3:  { n: 3,  nome: 'Beto',         idade: 34, jeito: 'direto',      costume: { pao: 4, itens: ['lata'] },            presente: { id: 'quadroNovo', nome: 'Quadro de luz novo' }, altura: 1.78, conversa: [13],
    assina: 'fita métrica e bolsos do macacão de eletricista',       aparencia: ap(3, 1.78, 1, .1, 2, 1, 6, 0, 0, 7, 13, 1, 4, 3, 2) },
  4:  { n: 4,  nome: 'Marlene',      idade: 49, jeito: 'passeador',   costume: { pao: 10, itens: ['ovos'] },           presente: { id: 'timer', nome: 'Timer de forno antigo' },   altura: 1.62, conversa: [2],
    assina: 'faixa vinho no cabelo e brincão',                       aparencia: ap(4, 1.62, 5, .4, 3, 1, 5, 8, 0, 0, 5, 0, 1, 1, 2, [3]) },
  5:  { n: 5,  nome: 'Jair',         idade: 41, jeito: 'comum',       costume: { pao: 2, itens: ['suco'] },            presente: { id: 'espelhoC1', nome: 'Espelho no corredor 1' }, altura: 1.72, conversa: [15],
    assina: 'listras verdes e brancas da camisa, sem escudo',        aparencia: ap(5, 1.72, 1, .1, 4, 1, 4, 1, 0, 0, 3, 2, 5, 2, 3) },
  6:  { n: 6,  nome: 'Neide',        idade: 63, jeito: 'passeador',   costume: { pao: 6, itens: ['biscoito'] },        presente: { id: 'caixinha', nome: 'Caixinha de som' },      altura: 1.55, conversa: [9],
    assina: 'sacola de crochê',                                      aparencia: ap(6, 1.55, 4, .1, 5, 2, 0, 9, 6, 6, 10, 3, 4, 3, 5) },
  7:  { n: 7,  nome: 'Tião',         idade: 55, jeito: 'comum',       costume: { pao: 12, itens: [] },                 presente: { id: 'carga', nome: 'Carrinho de carga' },       altura: 1.76, conversa: [13],
    assina: 'chapéu de palha e xadrez da camisa vermelha',           aparencia: ap(7, 1.76, 2, .6, 6, 1, 6, 1, 6, 3, 7, 0, 1, 3, 2) },
  8:  { n: 8,  nome: 'Priscila',     idade: 27, jeito: 'direto',      costume: { frios: 150, itens: ['chocolate'] },   presente: { id: 'placas', nome: 'Placas pintadas à mão' },  altura: 1.68, conversa: [14],
    assina: 'pontas turquesa das tranças e tinta na jardineira',     aparencia: ap(8, 1.68, 3, -.4, 7, 0, 5, 11, 0, 7, 2, 0, 1, 0, 0) },
  9:  { n: 9,  nome: 'Seu Osvaldo',  idade: 80, jeito: 'passeador',   costume: { pao: 5, itens: ['sabao'] },           presente: null,                                             altura: 1.6,  conversa: [6],
    assina: 'suspensório, calça alta e orelhas grandes',             aparencia: ap(9, 1.6, 0, -.5, 0, 2, 0, 3, 7, 2, 0, 1, 5, 3, 2, [4]) },
  10: { n: 10, nome: 'Juliana',      idade: 31, jeito: 'direto',      costume: { itens: ['cafe', 'leite'] },           presente: null,                                             altura: 1.66, conversa: [16],
    assina: 'crachá e gola do uniforme de enfermagem',               aparencia: ap(10, 1.66, 4, -.1, 1, 0, 3, 9, 1, 0, 4, 1, 9, 0, 0) },
  11: { n: 11, nome: 'Rafa',         idade: 19, jeito: 'pesquisador', costume: { pao: 2, itens: ['salgadinho'] },      presente: null,                                             altura: 1.8,  conversa: [14],
    assina: 'fone no pescoço',                                       aparencia: ap(11, 1.8, 0, -.6, 2, 0, 4, 7, 0, 1, 11, 2, 3, 0, 1) },
  12: { n: 12, nome: 'Dona Zuleica', idade: 70, jeito: 'passeador',   costume: { pao: 7, itens: ['arroz'] },           presente: null,                                             altura: 1.52, conversa: [1],
    assina: 'colar de contas e cabelo armado',                       aparencia: ap(12, 1.52, 5, .5, 3, 2, 1, 4, 7, 5, 8, 3, 8, 3, 1) },
  13: { n: 13, nome: 'Wellington',   idade: 38, jeito: 'comum',       costume: { pao: 8, itens: ['garrafa'] },         presente: null,                                             altura: 1.84, conversa: [3, 7],
    assina: 'barba curta, colete azul e boné virado para trás',      aparencia: ap(13, 1.84, 2, .3, 4, 1, 5, 1, 0, 0, 13, 0, 0, 0, 1) },
  14: { n: 14, nome: 'Bia',          idade: 22, jeito: 'pesquisador', costume: { itens: ['congelado', 'suco'] },       presente: null,                                             altura: 1.6,  conversa: [8, 11],
    assina: 'óculos quadrados e punhos do moletom telha sem capuz',  aparencia: ap(14, 1.6, 4, -.2, 5, 0, 0, 5, 5, 1, 6, 0, 2, 0, 0) },
  15: { n: 15, nome: 'Carlos',       idade: 45, jeito: 'comum',       costume: { frios: 100, itens: ['cafe'] },        presente: null,                                             altura: 1.74, conversa: [5],
    assina: 'gravata frouxa',                                        aparencia: ap(15, 1.74, 1, .2, 6, 1, 2, 3, 1, 3, 0, 1, 3, 3, 1) },
  16: { n: 16, nome: 'Ingrid',       idade: 36, jeito: 'direto',      costume: { itens: ['ovos', 'suco'] },            presente: null,                                             altura: 1.7,  conversa: [10],
    assina: 'viseira e relógio de corrida; sardas',                  aparencia: ap(16, 1.7, 3, -.4, 7, 1, 0, 10, 3, 4, 9, 4, 3, 0, 6) },
};
