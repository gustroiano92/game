// Produtos (GDD A.2, medidas da ARTE 14) e pertences (A.3).

/** preco em R$; peso = peso na lista (0 = não entra por peso: ver `chance`); roupa = cabe na roupa;
 * tamanho = [largura, altura, profundidade] em m; repoe = de onde sai a reposição; desde = primeiro dia em que existe na lista;
 * gosto = 'bebida' pesa o dobro no dia quente.
 * @typedef {{id:string, nome:string, preco:number, vaga:string|null, peso:number, chance?:number, roupa:boolean,
 *   leitor:'desliza'|'pesado'|'normal'|'escapa'|'fragil'|'leve', tamanho:number[], repoe:'engradado'|'caixa'|null, desde:number, bebida:boolean}} Produto */

/** @type {Record<string, Produto>} */
export const PRODUTOS = {
  lata:       { id: 'lata',       nome: 'Lata de refrigerante', preco: 5,  vaga: 'lata',       peso: 1.4, roupa: true,  leitor: 'desliza', tamanho: [.066, .122, .066], repoe: 'engradado', desde: 1, bebida: true },
  garrafa:    { id: 'garrafa',    nome: 'Garrafa grande',       preco: 9,  vaga: 'garrafa',    peso: .8,  roupa: false, leitor: 'pesado',  tamanho: [.1, .33, .1],      repoe: 'engradado', desde: 1, bebida: true },
  suco:       { id: 'suco',       nome: 'Suco',                 preco: 6,  vaga: 'suco',       peso: 1,   roupa: false, leitor: 'desliza', tamanho: [.08, .24, .08],    repoe: 'engradado', desde: 1, bebida: true },
  arroz:      { id: 'arroz',      nome: 'Arroz',                preco: 24, vaga: 'arroz',      peso: .5,  roupa: false, leitor: 'pesado',  tamanho: [.2, .28, .1],      repoe: 'caixa', desde: 1, bebida: false },
  leite:      { id: 'leite',      nome: 'Leite',                preco: 5,  vaga: 'leite',      peso: 1.2, roupa: false, leitor: 'normal',  tamanho: [.074, .2, .07],    repoe: 'caixa', desde: 1, bebida: false },
  biscoito:   { id: 'biscoito',   nome: 'Biscoito',             preco: 4,  vaga: 'biscoito',   peso: 1.2, roupa: true,  leitor: 'normal',  tamanho: [.16, .07, .05],    repoe: 'caixa', desde: 1, bebida: false },
  salgadinho: { id: 'salgadinho', nome: 'Salgadinho',           preco: 7,  vaga: 'salgadinho', peso: 1.1, roupa: false, leitor: 'escapa',  tamanho: [.17, .23, .075],   repoe: 'caixa', desde: 1, bebida: false },
  chocolate:  { id: 'chocolate',  nome: 'Chocolate',            preco: 8,  vaga: 'chocolate',  peso: 1,   roupa: true,  leitor: 'normal',  tamanho: [.15, .055, .016],  repoe: 'caixa', desde: 1, bebida: false },
  cafe:       { id: 'cafe',       nome: 'Café',                 preco: 18, vaga: 'cafe',       peso: 1.3, roupa: true,  leitor: 'normal',  tamanho: [.078, .15, .055],  repoe: 'caixa', desde: 1, bebida: false },
  sabao:      { id: 'sabao',      nome: 'Sabão',                preco: 9,  vaga: 'sabao',      peso: .6,  roupa: false, leitor: 'normal',  tamanho: [.16, .21, .06],    repoe: 'caixa', desde: 1, bebida: false },
  xampu:      { id: 'xampu',      nome: 'Xampu',                preco: 14, vaga: 'xampu',      peso: .6,  roupa: true,  leitor: 'desliza', tamanho: [.06, .19, .04],    repoe: 'caixa', desde: 1, bebida: false },
  congelado:  { id: 'congelado',  nome: 'Congelado',            preco: 15, vaga: 'congelado',  peso: .6,  roupa: false, leitor: 'normal',  tamanho: [.21, .15, .04],    repoe: 'caixa', desde: 1, bebida: false },
  ovos:       { id: 'ovos',       nome: 'Ovos',                 preco: 12, vaga: 'ovos',       peso: .5,  roupa: false, leitor: 'fragil',  tamanho: [.25, .07, .2],     repoe: 'caixa', desde: 6, bebida: false },
  picole:     { id: 'picole',     nome: 'Picolé',               preco: 4,  vaga: 'picole',     peso: 0,   roupa: false, leitor: 'normal',  tamanho: [.06, .15, .02],    repoe: null, desde: 1, bebida: false },
  /** por unidade; tamanho de um pão */
  pao:        { id: 'pao',        nome: 'Pão',                  preco: 1,  vaga: null, peso: 0, chance: .55, roupa: false, leitor: 'leve',   tamanho: [.15, .046, .068],  repoe: null, desde: 1, bebida: false },
  /** por 100 g, arredondado para o real; tamanho do pacote dobrado */
  frios:      { id: 'frios',      nome: 'Frios',                preco: 6,  vaga: null, peso: 0, chance: .3,  roupa: false, leitor: 'normal', tamanho: [.16, .04, .12],    repoe: null, desde: 3, bebida: false },
};

/** Vãos de prateleira: os que o Gustavo repõe. 8 unidades cada. Picolé tem estoque próprio. */
export const VAOS = Object.keys(PRODUTOS).filter(id => PRODUTOS[id].repoe);

/** Pertences: nunca têm etiqueta amarela. desde = primeiro dia em que alguém guarda ou ajeita um (GDD 9.3).
 * @type {Record<string, {id:string, nome:string, desde:number, tamanho:number[], cores:string[]}>} */
export const PERTENCES = {
  celular:    { id: 'celular',    nome: 'Celular',       desde: 6,  tamanho: [.075, .155, .01], cores: ['#2F6FB8', '#4A4E57', '#E86A5A'] },
  carteira:   { id: 'carteira',   nome: 'Carteira',      desde: 9,  tamanho: [.11, .09, .025],  cores: ['#6B4226'] },
  garrafinha: { id: 'garrafinha', nome: 'Garrafinha',    desde: 13, tamanho: [.065, .21, .065], cores: ['#2E8B62'] },
  chaveiro:   { id: 'chaveiro',   nome: 'Chaveiro',      desde: 17, tamanho: [.05, .12, .015],  cores: ['#B9BEC4'] },
  sacola:     { id: 'sacola',     nome: 'Sacola de pano', desde: 17, tamanho: [.14, .16, .04],  cores: ['#E4D8BE'] },
};

/** Lugares do corpo onde produto e pertence ficam, com as mesmas chances para os dois. */
export const LUGARES = ['cinturaF', 'cinturaT', 'bolso', 'bolsa'];

/** Etiqueta amarela de preço: 70 x 45 mm, reservada a produto da loja (ARTE 2.4 e 3.4). */
export const ETIQUETA = { largura: .07, altura: .045, cor: '#FFD92E', texto: '#17171D' };
