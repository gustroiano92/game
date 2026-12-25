// Nomes que vários módulos precisam escrever igual: ossos, morphs, ações, expressões, nós, alvos, gestos, elenco.

// ─────────────── Esqueleto (ARQUITETURA 11.1): 47 articulações, 40 deformam ───────────────
// Posição, direção e giro de repouso de cada osso: esqueleto.json, ao lado (Blender e confere-glb leem de lá).

/** osso -> pai, pai sempre antes do filho. @type {Record<string, string|null>} */
export const OSSOS = {
  raiz: null, quadril: 'raiz', coluna1: 'quadril', coluna2: 'coluna1', peito: 'coluna2',
  pescoco: 'peito', cabeca: 'pescoco', olho_L: 'cabeca', olho_R: 'cabeca', soq_cabeca: 'cabeca',
  cabelo1: 'cabeca', cabelo2: 'cabelo1', cabelo3: 'cabelo2',
  clavicula_L: 'peito', braco_L: 'clavicula_L', antebraco_L: 'braco_L', mao_L: 'antebraco_L',
  polegar1_L: 'mao_L', polegar2_L: 'polegar1_L', indicador1_L: 'mao_L', indicador2_L: 'indicador1_L', dedos1_L: 'mao_L', dedos2_L: 'dedos1_L', soq_mao_L: 'mao_L',
  clavicula_R: 'peito', braco_R: 'clavicula_R', antebraco_R: 'braco_R', mao_R: 'antebraco_R',
  polegar1_R: 'mao_R', polegar2_R: 'polegar1_R', indicador1_R: 'mao_R', indicador2_R: 'indicador1_R', dedos1_R: 'mao_R', dedos2_R: 'dedos1_R', soq_mao_R: 'mao_R',
  coxa_L: 'quadril', perna_L: 'coxa_L', pe_L: 'perna_L', ponta_L: 'pe_L',
  coxa_R: 'quadril', perna_R: 'coxa_R', pe_R: 'perna_R', ponta_R: 'pe_R',
  soq_cinturaF: 'quadril', soq_cinturaT: 'quadril', soq_bolso: 'quadril', soq_bolsa: 'quadril',
};
export const SOQUETES = Object.keys(OSSOS).filter(n => n.startsWith('soq_'));
export const DEFORMAM = Object.keys(OSSOS).filter(n => !n.startsWith('soq_'));
/** Lugar do corpo (contrato Preso) -> soquete. Eixos do soquete de cintura, bolso e bolsa: +Y para cima, +Z para fora do corpo.
 * Soquete da mão: +Y sai da palma, +Z para os dedos. */
export const SOQUETE_DE = { cinturaF: 'soq_cinturaF', cinturaT: 'soq_cinturaT', bolso: 'soq_bolso', bolsa: 'soq_bolsa', maoL: 'soq_mao_L', maoR: 'soq_mao_R', cabeca: 'soq_cabeca' };
/** Corpo de referência dos clipes (12.2). */
export const REFERENCIA = { altura: 1.7, quadril: .92, qps: 30, bracoGraus: 38 };

// ─────────────── Rosto (11.4, ARTE 5.3 e 5.4) ───────────────

export const MORPHS = ['pisca_L', 'pisca_R', 'sorri', 'abre', 'bico', 'brava', 'sob', 'arreg', 'triste', 'pal', 'palinf', 'torto'];
/** No LOD 1. `pisca` fecha os dois olhos. */
export const MORPHS_LOD1 = ['pisca', 'sorri', 'abre', 'brava', 'sob'];
/** De corpo e roupa; o montador aplica uma vez e descarta. */
export const MORPHS_FORMA = ['f_largo', 'f_magro', 'f_barriga', 'f_curvado'];

/** Pesos dos morphs. olhar: desvio dos olhos em fração do limite (lado: + = direita da pessoa; alto: + = cima); foge = não encara.
 * As com numeros:'arte' vêm da ARTE 5.4; as outras são ponto de partida, e o A4 pode pedir ajuste.
 * @type {Record<string, {m:Record<string,number>, olhar?:{lado?:number, alto?:number, foge?:boolean, parado?:boolean}, numeros?:'arte'}>} */
export const EXPRESSOES = {
  neutro:      { m: { sorri: .12 } },
  feliz:       { m: { sorri: .75, abre: .12, sob: .12, palinf: .15 } },
  radiante:    { m: { sorri: 1, abre: .42, sob: .25 }, numeros: 'arte' },
  orgulho:     { m: { sorri: .55, pal: .12 }, numeros: 'arte' },
  triste:      { m: { sorri: -.5, triste: .85, pal: .2 }, olhar: { alto: -.4 } },
  brava:       { m: { sorri: -.45, brava: .9, pal: .15 } },
  emburrada:   { m: { pal: .48, sorri: -.45, brava: .42, torto: .35 }, numeros: 'arte' },
  entediada:   { m: { pal: .72, sorri: -.12, torto: .2 }, olhar: { lado: .5, alto: -.6 }, numeros: 'arte' },
  impaciente:  { m: { pal: .3, sorri: -.3, brava: .55, torto: .7 }, olhar: { lado: .7 }, numeros: 'arte' },
  irritada:    { m: { pal: .35, palinf: .6, sorri: -.8, brava: 1 }, numeros: 'arte' },
  cansada:     { m: { pal: .62, palinf: .3, sorri: -.35, triste: .9, abre: .06 }, numeros: 'arte' },
  esbaforido:  { m: { sorri: .55, abre: .25, triste: .22, sob: .2 }, numeros: 'arte' },
  procura:     { m: { sob: .7, bico: .3, torto: .2 }, numeros: 'arte' },
  surpresa:    { m: { sob: .9, arreg: .85, abre: .35, bico: .2 } },
  vergonha:    { m: { sorri: .4, abre: .15, sob: .8, triste: .6 }, olhar: { foge: true }, numeros: 'arte' },
  esforco:     { m: { brava: .35, palinf: .55, bico: .25, pal: .15 } },
  sono:        { m: { pal: .75, abre: .12, triste: .25 }, olhar: { alto: -.5 } },
  caraDeNada:  { m: { pal: .18, sorri: 0, sob: 0 }, olhar: { parado: true }, numeros: 'arte' },
  /** o tremor da Vitoria em dia redondo: emburrada com o canto da boca subindo por 0,5 s */
  quase:       { m: { pal: .48, sorri: .1, brava: .42, torto: -.75 }, numeros: 'arte' },
};
/** A Vitoria nunca fica feliz: estas são ignoradas nela, e `sorri` nunca passa de VITORIA_SORRI. */
export const VITORIA_NAO = ['feliz', 'radiante', 'orgulho'];
export const VITORIA_SORRI = .1;

// ─────────────── Ações (12.3) ───────────────

/** @typedef {{dur:number, contato:number|null, camada:'corpo'|'tronco'|'braco_R', laco:boolean, etapa:1|2, grupo:string, reserva:string|null}} Acao
 *  dur: duração do clipe em s. laco: contínua; em corpo.dur vai 0 e o clipe repete a cada `dur`.
 *  Sem laço, corpo.dur é a duração real (a simulação pode mudar) e o clipe se estica. contato: fração em que a mão toca.
 *  etapa: 1 = clipes/base.glb (dia 1, capa e modo da Lívia), 2 = clipes/mais.glb. camada: o que o clipe comanda por cima da locomoção. */
/** @returns {Acao} @param {string} grupo @param {1|2} etapa @param {number} dur @param {Acao['camada']} [camada] @param {number|null} [contato] @param {string|null} [reserva] */
const UMA = (grupo, etapa, dur, camada = 'corpo', contato = null, reserva = null) => ({ dur, contato, camada, laco: false, etapa, grupo, reserva });
/** @returns {Acao} @param {string} grupo @param {1|2} etapa @param {number} dur @param {Acao['camada']} [camada] @param {string|null} [reserva] */
const SEMPRE = (grupo, etapa, dur, camada = 'corpo', reserva = null) => ({ dur, contato: null, camada, laco: true, etapa, grupo, reserva });

/** @type {Record<string, Acao>} */
export const ACOES = {
  parado: SEMPRE('base', 1, 4), parado2: SEMPRE('base', 2, 5, 'corpo', 'parado'), parado3: SEMPRE('base', 2, 6, 'corpo', 'parado'),
  andar: SEMPRE('base', 1, 1), andarLeve: SEMPRE('base', 2, .9, 'corpo', 'andar'), andarPesado: SEMPRE('base', 2, 1.1, 'corpo', 'andar'), andarIdoso: SEMPRE('base', 2, 1.3, 'corpo', 'andar'),
  correr: SEMPRE('base', 1, .7), passaDeLado: SEMPRE('base', 1, 1),

  pegaAlto: UMA('maos', 1, 1.1, 'tronco', .45), pegaBaixo: UMA('maos', 1, 1.1, 'corpo', .45), poeCesta: UMA('maos', 1, .6, 'tronco', .6),
  compara: UMA('maos', 2, 1.6, 'tronco'), devolve: UMA('maos', 2, .9, 'tronco', .55), seguraItem: SEMPRE('maos', 1, 2, 'braco_R'),

  escondeCinturaF: UMA('esconder', 2, 2.5, 'tronco', .55), escondeCinturaT: UMA('esconder', 2, 2.5, 'tronco', .55),
  escondeBolso: UMA('esconder', 2, 2.5, 'tronco', .55), escondeBolsa: UMA('esconder', 2, 2.5, 'tronco', .55),
  guardaCinturaF: UMA('guardar', 2, 2.5, 'tronco', .55, 'escondeCinturaF'), guardaCinturaT: UMA('guardar', 2, 2.5, 'tronco', .55, 'escondeCinturaT'),
  guardaBolso: UMA('guardar', 2, 2.5, 'tronco', .55, 'escondeBolso'), guardaBolsa: UMA('guardar', 2, 2.5, 'tronco', .55, 'escondeBolsa'),
  mexeCelular: SEMPRE('guardar', 2, 4, 'tronco'), bebeGarrafinha: UMA('guardar', 2, 2.5, 'tronco', .4),

  trocaPe: UMA('espera', 1, 1.6), relogio: UMA('espera', 1, 1.8, 'tronco'), cruzaBraco: SEMPRE('espera', 2, 4, 'tronco'), bufa: UMA('espera', 1, 1.4, 'tronco'),
  viraPorta: UMA('espera', 2, 1.6), procura: SEMPRE('espera', 1, 3), examina: SEMPRE('espera', 1, 3, 'tronco'),

  conversa1: SEMPRE('social', 1, 4, 'tronco'), conversa2: SEMPRE('social', 2, 4.5, 'tronco', 'conversa1'), acena: UMA('social', 1, 1.5, 'tronco'),
  mostraDedos: UMA('social', 1, 1.6, 'tronco'), pedeCom: UMA('social', 2, 1.4, 'tronco'), fala1: UMA('social', 2, 1.5, 'tronco', null, 'conversa1'),
  ri: UMA('social', 1, 1.6, 'tronco'), abraca: UMA('social', 1, 2, 'corpo', .3), recebeAbraco: UMA('social', 1, 2, 'corpo', .3), entregaPresente: UMA('social', 2, 2, 'corpo', .5),

  escorrega: UMA('percalco', 2, 1.6), abaixaPorta: UMA('percalco', 2, 1.4), largaCesta: UMA('percalco', 1, 1.2, 'corpo', .5), ofendida: UMA('percalco', 2, 1.5),
  pego: UMA('percalco', 2, 5), vergonha: UMA('percalco', 2, 2, 'tronco'), desiste: UMA('percalco', 1, 1.6), devolveContrariado: UMA('percalco', 2, 1.4, 'tronco', .55),

  pagaCelular: UMA('pagar', 1, .8, 'tronco', .5), daDinheiro: UMA('pagar', 2, 1.2, 'tronco', .5), recebeTroco: UMA('pagar', 2, 1.1, 'tronco', .5),
  pegaSacola: UMA('pagar', 1, 1, 'tronco', .45), danca1: SEMPRE('pagar', 1, 60 / 104 * 4), danca2: SEMPRE('pagar', 2, 60 / 104 * 4, 'corpo', 'danca1'),

  despeja: SEMPRE('rachel', 1, 1.2, 'tronco'), giraSaquinho: UMA('rachel', 1, .6, 'tronco', .7), giraCostas: UMA('rachel', 2, .9, 'tronco', .75),
  escreve: UMA('rachel', 2, 1.2, 'tronco', .3), contaDedos: UMA('rachel', 1, 1.6, 'tronco'), abreBracos: UMA('rachel', 1, 1.5, 'tronco'),
  trocaAssadeira: UMA('rachel', 1, .7, 'tronco', .5), riSentada: SEMPRE('rachel', 2, 2.4), arrumaPao: SEMPRE('rachel', 2, 3, 'tronco', 'examina'), buscaAssadeira: UMA('rachel', 1, 1.2, 'corpo', .5),

  corta: SEMPRE('tatiane', 2, .8, 'tronco'), dobraPapel: UMA('tatiane', 2, .7, 'tronco', .4), leque: UMA('tatiane', 2, .9, 'tronco', .5),
  trocaPeca: UMA('tatiane', 2, .8, 'corpo', .5), batom: UMA('tatiane', 2, 3, 'tronco', .2, 'examina'), alinha: UMA('tatiane', 2, 2.4, 'tronco', .4, 'examina'),

  passaItem: UMA('vitoria', 1, .7, 'tronco', .4), passaSemOlhar: UMA('vitoria', 2, .6, 'tronco', .4), reviraOlhos: UMA('vitoria', 1, 1.4, 'tronco'),
  lixaUnha: SEMPRE('vitoria', 2, 2.4, 'tronco'), encara: UMA('vitoria', 2, 2, 'tronco'), bebeLata: UMA('vitoria', 2, 1.5, 'tronco', .4),
  bateUnha: SEMPRE('vitoria', 2, 1.2, 'tronco', 'examina'), anuncia: UMA('vitoria', 2, 1.3, 'tronco', null, 'acena'), quaseSorri: UMA('vitoria', 2, .5, 'tronco'),

  passaDancando: UMA('kethelyn', 2, .7, 'corpo', .4), celular: SEMPRE('kethelyn', 1, 4, 'tronco'), espana: SEMPRE('kethelyn', 2, 2),
  dancaK1: SEMPRE('kethelyn', 1, 60 / 104 * 4), dancaK2: SEMPRE('kethelyn', 2, 60 / 104 * 4, 'corpo', 'dancaK1'), soltaCorrente: UMA('kethelyn', 2, 2, 'corpo', .6),
  iluminaCelular: SEMPRE('kethelyn', 2, 3, 'tronco'), neutra: SEMPRE('kethelyn', 1, 5),

  ofega: SEMPRE('gustavo', 1, 1.6), carregaCaixa: SEMPRE('gustavo', 2, 1, 'tronco'), repoe: UMA('gustavo', 2, 5, 'corpo', .3), rodo: SEMPRE('gustavo', 2, 1.6),
  levantaCaixas: UMA('gustavo', 2, 4, 'corpo', .3), quadroLuz: UMA('gustavo', 2, 3, 'tronco', .7), joinha: UMA('gustavo', 1, 1.2, 'braco_R'), negaCabeca: UMA('gustavo', 2, 1.2, 'tronco'),
  puxaPorta: UMA('gustavo', 1, 2, 'corpo', .25), tiraFornada: UMA('gustavo', 1, 3, 'corpo', .4),

  correM: SEMPRE('meninas', 1, .55), pula: UMA('meninas', 1, .8), sobe: UMA('meninas', 2, 1.6, 'corpo', .4), aponta: UMA('meninas', 1, 1.5, 'tronco'),
  comePicole: SEMPRE('meninas', 2, 2.4, 'tronco'), esconde: SEMPRE('meninas', 1, 3), espia: SEMPRE('meninas', 1, 2.4), boceja: UMA('meninas', 1, 2, 'tronco'),

  sentaEngradado: UMA('fim', 1, 1.4), sentado: SEMPRE('fim', 1, 4), levanta: UMA('fim', 1, 1.2),
};
/** Valor de corpo.acao quando só há locomoção ou espera. */
export const NADA = 'nada';

// ─────────────── Nós dos .glb e da cena (21.3) ───────────────

/** es_ [+]: estrutura que não é móvel nem se mexe (es_piso, es_fundo, es_fachada, es_rua, es_predio, enfeite da festa). */
export const PREFIXOS = ['es_', 'mv_', 'pm_', 'pr_', 'pt_', 'jn_', 'm_', 'm1_', 'm2_', 'mat_'];
/** Peças móveis; o número é quantas existem (0 = uma só, sem número no nome). presente vai de 1 a 8; as outras começam em 0. */
export const PECAS_MOVEIS = {
  geladeira: 8, forno: 0, portaAco: 0, corrente: 0, quadro: 0, mortadela: 6, caixa: 6, engradado: 10, pilha: 6,
  latinha: 0, carrinho: 0, alca: 0, assadeira: 0, presente: 8, caderneta: 0, plaquinha: 0, calendario: 0,
};
/** Nome lógico -> nó, para cena.noDe e cena.pontoDe. 'N' vira o número. 'vao.cafe' é o centro do vão; 'vao.cafe.3', a unidade.
 * pontoDe também aceita qualquer nome de PONTOS e de MOVEIS (centro do tampo) da planta. */
export const NOS_DE = {
  'forno.porta': 'pm_forno', 'forno.vapor': 'pt_forno_vapor', 'porta': 'pm_portaAco', 'porta.alca': 'pm_alca', 'corrente': 'pm_corrente', 'quadro': 'pm_quadro', 'latinha': 'pm_latinha',
  'carrinho': 'pm_carrinho', 'assadeira': 'pm_assadeira', 'caderneta': 'pm_caderneta', 'plaquinha': 'pm_plaquinha', 'calendario': 'pm_calendario',
  'geladeira.N': 'pm_geladeira_N', 'mortadela.N': 'pm_mortadela_N', 'caixa.N': 'pm_caixa_N', 'engradado.N': 'pm_engradado_N', 'pilha.N': 'pm_pilha_N', 'presente.N': 'pm_presente_N',
  'monitor.N': 'pt_monitorN', 'janela.N': 'jn_N',
};
/** Peças de cliente em clientes.glb: prefixo e quantidade, começando em 0 (m_ass_ vai de 1 a 16). As mesmas existem em m1_ e m2_. */
export const PARTES_CLIENTE = { corpo: 6, rosto: 8, cabelo: 12, cima: 8, baixo: 5, sapato: 4 };
export const ACESSORIOS = ['oculos', 'bone', 'bolsa', 'brinco', 'bengala', 'lenco'];

// ─────────────── Toque (14) ───────────────

/** Forma do id -> quem registra o alvo e o que o toque quer dizer. N = número; ID = id de pessoa. */
export const ALVOS = {
  'pessoa:ID': 'gente', 'preso:ID:N': 'postos', 'livia': 'gente',
  'posto:NOME': 'cena', 'vao:PRODUTO': 'cena', 'chao:N': 'cena', 'geladeira:N': 'cena', 'forno': 'cena', 'corrente': 'cena', 'latinha': 'cena', 'freezer': 'cena', 'quadro': 'cena', 'porta.alca': 'cena', 'mortadela': 'cena',
  'capa:caderneta': 'cena', 'capa:livia': 'cena', 'capa:calendario': 'cena',
  'saquinho:N': 'postos', 'item:N': 'postos', 'moeda:VALOR': 'postos', 'balas': 'postos',
  'livia:ALVO': 'postos', 'espelho': 'ui',
};

/** Evento 'gesto {gesto, fase, v, alvo?}'. fase: comeca | move | fim | cancela. O que é `v`: */
export const GESTOS = {
  inclina: '0..1, 1 = 90 px para baixo', vaivem: '-1..1, deslocamento desde o centro da passada; 1 = passada inteira', cruzaLeitor: '-1..1, percurso em 120 px, com sinal do lado',
  puxa: '0 em diante, 1 = 40 px', gira: 'rad desde o começo', espia: '-1 esquerda da tela, 0, 1 direita', alca: '0..1, curso da porta', picole: '0..1, vem com x e y em px',
};
/** Gestos que a ajuda ensina uma vez (evento 'ensino', chave de `ensinado` no salvamento). */
export const ENSINOS = ['abrir', 'tocarPosto', 'segurar', 'passar', 'tocarPessoa', 'ajudar', 'espelho', 'forno', 'fechar', 'puxar', 'vaivem', 'mortadela', 'troco', 'repor', 'corrente', 'saquinho', 'picole', 'geladeira', 'latinha', 'alca', 'quadro', 'espiar'];

// ─────────────── Elenco (ARTE 4 e 9) ───────────────

/** altura em m, sem o volume do cabelo. blusa: também a cor da silhueta no espelho.
 * @type {Record<string, {nome:string, tipo:'equipe'|'menina', altura:number, posto:string|null, arquivo:string, blusa:string, expressao:string,
 *   pele:string, labio:string, iris:string, cabelo:string[], calca:string, tenis:string}>} */
export const ELENCO = {
  gustavo:  { nome: 'Gustavo',  tipo: 'equipe', altura: 1.8,  posto: null,      arquivo: 'gente/gustavo.glb',  blusa: '#1B1C20', expressao: 'esbaforido', pele: '#DFA27A', labio: '#B4605A', iris: '#4A2C18', cabelo: ['#2C170D', '#8A5834'], calca: '#3F6187', tenis: '#F3F1EC' },
  rachel:   { nome: 'Rachel',   tipo: 'equipe', altura: 1.66, posto: 'padaria', arquivo: 'gente/rachel.glb',   blusa: '#F0509A', expressao: 'radiante',   pele: '#F4BD98', labio: '#C9455A', iris: '#5C4A2C', cabelo: ['#B9791F', '#FFDF86'], calca: '#4A7099', tenis: '#F3F1EC' },
  tatiane:  { nome: 'Tatiane',  tipo: 'equipe', altura: 1.64, posto: 'frios',   arquivo: 'gente/tatiane.glb',  blusa: '#202127', expressao: 'orgulho',    pele: '#F0B792', labio: '#C01230', iris: '#4A2716', cabelo: ['#1C0E0A', '#6B4030'], calca: '#4A7099', tenis: '#F7B90A' },
  vitoria:  { nome: 'Vitoria',  tipo: 'equipe', altura: 1.68, posto: 'caixa1',  arquivo: 'gente/vitoria.glb',  blusa: '#17B596', expressao: 'emburrada',  pele: '#9A6142', labio: '#8C3A35', iris: '#3A1D10', cabelo: ['#150C09', '#5A3A28'], calca: '#4A7099', tenis: '#F7B90A' },
  kethelyn: { nome: 'Kethelyn', tipo: 'equipe', altura: 1.67, posto: 'caixa2',  arquivo: 'gente/kethelyn.glb', blusa: '#8A4BE0', expressao: 'caraDeNada', pele: '#F2BD9A', labio: '#C4606A', iris: '#4A2C18', cabelo: ['#24140D', '#6B4630', '#B07C34', '#FFDC92'], calca: '#4A7099', tenis: '#FF3E93' },
  livia:    { nome: 'Lívia',    tipo: 'menina', altura: 1.04, posto: null,      arquivo: 'gente/livia.glb',    blusa: '#A5E3A6', expressao: 'feliz',      pele: '#F3BD97', labio: '#C9545C', iris: '#5A3116', cabelo: ['#3A1C0E', '#A8653A'], calca: '#1E1F25', tenis: '#FF3E93' },
  cecilia:  { nome: 'Cecilia',  tipo: 'menina', altura: .86,  posto: null,      arquivo: 'gente/cecilia.glb',  blusa: '#FF82BD', expressao: 'feliz',      pele: '#F7C8A6', labio: '#D0626A', iris: '#3A2010', cabelo: ['#4A2815', '#C08048'], calca: '#E0282E', tenis: '#FF3E93' },
};
