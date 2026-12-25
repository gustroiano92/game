// Todos os números de equilíbrio (GDD 20 e tabelas das regras). `n` é o dia. Nenhum número de equilíbrio fora daqui.
// (cal) = mudou na calibração com os robôs; o valor do GDD fica ao lado.

const degrau = (n, tabela) => { let v = tabela[0][1]; for (const [de, x] of tabela) if (n >= de) v = x; return v; };
/** O 6º, 12º, 18º, 24º dia. @param {number} n */
export const sabado = n => n % 6 === 0;
/** Depois da festa valem as regras do dia 23, com sábado a cada 6. @param {number} n */
export const regrasDo = n => n <= 24 ? n : 23;

export const PARAMETROS = {
  // ─────────────── dia ───────────────
  clientes: n => Math.round(Math.min(46, 9 + 3 * regrasDo(n)) * (sabado(n) ? 1.15 : 1)),
  duracao: n => Math.min(270, 150 + 12 * (n - 1)),
  dentro: n => Math.min(12, Math.floor(4 + .8 * n)),
  fregueses: n => n === 1 ? 3 : Math.min(10, Math.floor(4 + .6 * n)),
  faiscas: n => n < 5 ? 0 : n < 7 ? 1 : n < 13 ? 2 : n === 24 ? 4 : 3,
  limiteCarga: n => Math.min(6, 2.5 + .2 * regrasDo(n)),
  dia: {
    abrirSozinha: 6, abrir: 8, ultimos: 40, fecharSozinha: 10, chegadasAte: .93,
    base: .45, mares: [[.2, .07, 1], [.5, .08, 1.25], [.8, .07, 1.4]], centroVaria: .05, forcaVaria: .2, torto: .25, tortoDesde: 7, fraca: .5, forte: 1.5,
    paoManha: .7, friosMeio: .4, diretoMeio: .4, horaInicio: 7, horaFim: 19,
    primeiroDia: [0, 20, 44, 46, 60, 76, 79, 83, 87, 106, 116, 124],          // segundos: GDD 16
  },
  faisca: {
    de: .1, ate: .85, espaco: 25, estreiaCarga: 1.5, ontem: .5, branco: .2, brancoDesde: 11, aviso: 4,
    desde: { pedidao: 5, meninas: 7, onibus: 10, entregador: 14 }, peso: { pedidao: 1, meninas: 1, onibus: 1.5, entregador: 1 },
    pedidaoPao: [20, 40], pedidaoFrios: 600, friosDesde: 9, friosParte: .25, pedidaoK: 1.5, pedidaoFila: 2, pedidaoPaes: 30,
    onibusGente: 5, onibusEm: 4, onibusDura: 20, onibusFila: 3, palmos: 3, entregadorDura: 12, entregadorCaixas: 4, entregadorPilha: 2,
  },
  carga: { fila: 1, humor: 35, escondido: 1.5, apagao: 2, piscando: 1, pedidao: 1, onibus: 1.5, miudo: .5, pesado: 1.5 },
  ar: { quente: { chance: .2, desde: 8 }, chuva: { chance: .2, desde: 15 }, calor: 12, calorToldo: 4, bebidas: 2, esquece: .35, chuvaDe: .3, chuvaAte: .7, pocaCada: 40, abrigo: .35, abrigoCompra: .3 },
  ajudaCalada: { apos: 2, espera: .9, janela: 1.15 },
  maisTempo: { espera: .75, janela: 1.5 },

  // ─────────────── humor ───────────────
  espera: n => Math.min(2.2, 1 + .12 * regrasDo(n)),
  // os mesmos números com os nomes que src/sim/pessoas lê
  humorInicial: 68, humorVaria: 7, humorPorNivel: 4, esperaNoPosto: .5, esperaAtendido: .3, desiste: 15, encantado: 50, contagio: .04, contagioRaio: 1.8,
  perdido: .12, perdidoPlacas: .05, conversa: .35, conversaConhecidos: .8, impulso: .15, trocaPlano: .5, gustavoVel: 4.5, gustavoTarefas: 2,
  humor: {
    contente: 60, picole: 15, cheiro: 8, escorrega: -8, faltou: -10, viuAcusar: -10, raioAcusar: 4, preso: 50,
    lembra: { encantou: 4, esperou: -5, chegou: 8, acusado: -20 },
  },
  lista: { pao: .55, frios: .3, costume: .7, friosDesde: 3, paoN: [[2, 4, .35], [5, 8, .45], [9, 12, .2]], friosG: [100, 150, 200, 250, 300] },

  // ─────────────── postos ───────────────
  posto: { chegou: .4, fecho: .35, larga: 1.5, meio: .5 },
  ponto: { cravou: { embalo: 16, humor: 12 }, bom: { embalo: 9, humor: 6 }, passou: { embalo: -6, humor: 0 } },
  embalo: { teto: 36, nivel: 12, vel: [1, 1.3, 1.6, 1.9], aviso: 3, caixinha: .8 },
  correria: { dispara: 2, dura: 8, espaco: 50, vel: 1.9, humor: 1.25, friosDesde: 3 },
  pao: {
    auto: 12, porPao: 1, conversaCada: 3, conversaDura: 3, conversaHumor: 60, conversa: 4, autoHumor: 4,
    devagar: 4, depressa: 12, segura: .33, queda: .22, fecho: .25, fresco: 1.25, frescoDura: 30, soquinho: 4,
    assadeira: 12, reserva: 2, carrinho: 60, troca: .7, busca: 4.5, buscaApos: 1.2, excesso: 1.5, brinde: 1,
    lugares: 3, lugaresApoio: 4, entregaPronto: .6, autoPronto: 2, escreve: 1.2, avulsoMax: 12, esperaForno: 12, abreBracos: 1.5, sempreMostra: 2.5,
  },
  forno: { carrega: 3, assa: 25, dourado: 6, douradoTimer: 9, moreno: 4, entrega: 4, assadeiras: 3, comeca: 30, toque: 48, primeiroDia: 84 },
  frios: {
    auto: 17, autoHumor: 4, min: 8, max: 24, engasga: .3, trava: 1.2, fecho: .7, cravou: 8, bom: 30, humorAceita: 45, tira: 1.5, tiraMuito: 2,
    fio: 4, ritmo: .2, fioHumor: 3, peca: 800, fimDaPeca: 48, penduradas: 6, troca: .8, trocaAuto: 3, por100: 6,
  },
  caixa: {
    auto: 6, porItem: 2, vitoria: .87, kethelyn: 1.1, vitoriaHumor: -3, vitoriaImpaciente: -5, kethelynHumor: 4,
    leMin: 60, leMax: 400, ovoMin: 140, volta: .4, frase: .8, ovoPerda: 12, ovoLimpa: 2,
    cartao: .8, dinheiro: .35, dinheiroDesde: 4, pix: .5, troca: .5, pecas: 3, balasDesde: 9, balasAte: 1, balasHumor: 60, balas: -3, centavosDesde: 13, centavos: .3,
    caixa2Desde: 5, abreFila: 3, abre: 2, fecha: 12, fechando: 1.5,
  },
  vitoria: {
    entediaApos: 15, entediada: 1.1, impacienteFila: 4, impaciente: 1 / 1.15, irritadaDura: 20, irritaFila: 3, cansaEm: .6, cansada: 1.15, cansaDesde: 8, bebe: 1.5,
  },

  // ─────────────── porta ───────────────
  porta: { palmos: 5, escancarada: 6, escancaraDesde: 8, seguidas: 5, corte: .12, escancaraMais: .15, soDepoisDo: 1, festa: 24 },
  carimbo: { bom: .85, redondo: .95 },

  // ─────────────── furto ───────────────
  furto: {
    maosLeves: n => n < 2 ? [0, 0] : n < 6 ? [1, 1] : n < 16 ? [1, 2] : [1, 3],
    partes: n => n < 16 ? { distraido: .5, hesitante: .5, esperto: 0 } : { distraido: .3, hesitante: .3, esperto: .4 },
    gesto: n => degrau(n, [[1, 2.5], [6, 2], [10, 1.7], [16, 1.4], [21, 1.2]]),
    pista: n => degrau(n, [[1, .9], [6, .75], [10, .6], [16, .5], [21, .4]]),
    janela: n => degrau(n, [[1, 9], [6, .45], [10, .4], [16, .35], [21, .3]]),
    passo: n => degrau(n, [[1, 1.3], [6, 1.5], [10, 1.8], [16, 2.1], [21, 2.3]]),
    semHoraAte: 5, limite: { hesitante: [8, 14], esperto: [5, 9] }, sobe: 1, desce: 2, barulho: 3, barulhoRaio: 8, espelhoC1: .6,
    distraido: .6, notam: n => n < 6 ? 1 : .6, notamRaio: 5, notamDura: 2, pagaResto: .6, justica: 7, olhaAntes: .25, flagra: .4,
    ronda: .25, rondaDura: 15, aperta: 1.2, periodo: 1.1, periodoParado: 2.2, pego: 5, foge: 3, ofendido: 1.5, vitoriaRaio: 2.5, encara: 2,
    garantiaDe: 2, garantiaAte: 6, garantiaEm: .6, espertoX: [6.2, 7.8], outrosX: [4.4, 7.6], gustavoPerto: 1.3, pertence: .35,
  },

  // ─────────────── estoque e correntes ───────────────
  estoque: { vao: 8, engradados: 10, caixasGondola: 6, pilha: 2, cestinhas: 36, picoles: 4, picoleCusto: 4, picoleDesde: 7, faltaDesde: 4, faltaVao: 'salgadinho', faltaN: 2 },
  cheiro: { dura: 25, raio: 6, chance: .4, paes: [4, 5, 6], pessoas: 4, adianta: 2, peso: 1.6 },
  barulho: { caixas: 6, puxao: 6, onibus: 5, escorregao: 4, gargalhada: 4, geladeira: 3, cestinha: 3, ovo: 3, dura: 2 },
  chao: { pocas: 3, raio: { poca: .32, caixas: .45, cestinha: .2 }, custo: 3, escorregaVel: 1.4, escorrega: .35, escorregaDura: 1.6, cai: 4, esbarra: .05, esbarraVel: 1.3 },
  luz: { desde: 8, base: 45, forno: 30, porta: 8, limite: 100, limiteNovo: 120, aguenta: 2, pisca: 8, sozinho: 6, aberta: .2, fecham: .3, embaca: 6, pinga: 15, tentacao: 2 },
  gustavo: { repor: 5, reporCarga: 3, poca: 4, caixas: 4, cestinha: 4, quadro: 3, sozinhoApos: 25 },

  // ─────────────── freguesia ───────────────
  freguesia: { teto: 6, niveis: [1, 3, 6], presenteEm: 3, pesoVinculo: .2, seguidos: 3, antenorAte: 5, sempreVisita: 3, sempre: .7, some: 2, lembrancas: 2, festa: 3 },
  festa: [2500, 6000, 11000, 17000],

  ensino: { olha: 4, convida: 8, mostra: 12, basta: 2 },
  livia: { rodadas: 8, balanca: 5, voz: 8, puxa: 10, junto: 16, segura: .6, viagem: 1.2, festeja: 2.2, gente: 4, chegaVel: 1.3 },
};

/** Vínculo 0..6 -> nível da janela 0..3 (GDD 14.1). @param {number} v */
export const nivelDoVinculo = v => v >= 6 ? 3 : v >= 3 ? 2 : v >= 1 ? 1 : 0;

/** O que estreia em cada dia (GDD 15), para 'dia.abriu'. @type {Record<number,string[]>} */
export const ESTREIAS = {
  1: ['padaria', 'caixa1', 'perdida', 'forno'], 2: ['furto', 'sempre'], 3: ['frios'], 4: ['troco', 'repor'], 5: ['caixa2', 'pedidao'], 6: ['celular', 'ovos'],
  7: ['meninas', 'picole'], 8: ['quente', 'luz', 'escancarada', 'latinha'], 9: ['carteira', 'balas', 'pedidaoFrios'], 10: ['onibus'], 13: ['centavos', 'garrafinha'],
  14: ['entregador'], 15: ['chuva'], 16: ['esperto'], 17: ['chaveiro', 'sacola'], 24: ['festa'],
};
