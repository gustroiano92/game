// Falas (GDD Anexo D, 7, 9.4 e 17.3). A simulação manda {quem, chave, texto: FALAS[chave]}; ui/textos.js reexporta daqui.
// No máximo 6 palavras cada. Nas do modo da Lívia, quem diz é a voz (criaFala); podem ter duas frases curtas.

export const FALAS = {
  'rachel.bomDia': 'Bom dia!', 'rachel.quentinho': 'Quentinho, hein?', 'rachel.brinde': 'Leva um de brinde!',
  'rachel.acabou': 'Acabou... já sai mais!', 'rachel.amanha': 'Amanhã tem mais!',
  'tatiane.passou': 'Passou um pouquinho, pode ser?', 'tatiane.fininho': 'Fininho, do jeito certo.', 'tatiane.capricho': 'Um capricho.',
  'vitoria.proximo': 'Próximo...', 'vitoria.cpf': 'CPF na nota?', 'vitoria.hum': 'Hum.', 'vitoria.mereco': 'Eu mereço.', 'vitoria.jaVai': 'Já vai.',
  'kethelyn.livre': 'Aqui tá livre!', 'kethelyn.oi': 'Oi, oi!', 'kethelyn.musica': 'Adoro essa música.', 'kethelyn.luz': 'Luz do celular serve?',
  'gustavo.indo': 'Tô indo!', 'gustavo.cheguei': 'Cheguei!', 'gustavo.calma': 'Calma, gente...', 'gustavo.forno': 'Quem mexeu no forno?',
  'livia.guardou': 'Guardou uma coisa ali!', 'livia.sorvete': 'Quero sorvete!', 'livia.tio': 'Tio, corre!', 'cecilia.pao': 'Pão!',
  'cliente.sempre': 'O de sempre!', 'cliente.chegou': 'Chegou!', 'cliente.cheirinho': 'Que cheirinho bom...', 'cliente.desisto': 'Desisto.',
  'cliente.olhando': 'Só olhando, obrigada.', 'cliente.semVer': 'Ih, guardei sem ver!', 'cliente.meu': 'Isso é meu!', 'cliente.balinha': 'Balinha? Tá bom.',
  'cliente.outroCorredor': 'Ah, no outro corredor!', 'cliente.naoPrecisa': 'Não precisa.', 'cliente.naoNada': 'Não, nada.', 'cliente.soOlhando': 'Só olhando...',
  'equipe.ajuda': 'Posso ajudar?',
};

const EXTENSO = ['', 'Um', 'Dois', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove', 'Dez', 'Onze', 'Doze'];
/** "Seis pãezinhos." Chave 'cliente.pao'. @param {number} n */
export const falaPao = n => (EXTENSO[n] || n) + (n === 1 ? ' pãozinho.' : ' pãezinhos.');

/** Modo da Lívia. */
export const VOZ = {
  comeco: 'Vamos abrir a loja? Puxa a porta!', dinheiro: 'Acha o dinheiro igual.', caixa: 'Passa as compras!',
  cade: 'Cadê a Cecilia?', achou: 'Achou!', fim: 'Hora de descansar. Tchau, loja!',
  elogios: ['Muito bem!', 'Isso aí!', 'Que legal!', 'Você conseguiu!'],
};
/** @param {number} n 1..5 */
export const vozPao = n => n === 1 ? 'Um pão! Toca no pão.' : `${EXTENSO[n]} pães! Toca no pão.`;
/** @param {number} n @param {boolean} ultimo */
export const vozConta = (n, ultimo) => EXTENSO[n] + (ultimo ? '!' : '.');
const COM_ARTIGO = { lata: 'a latinha', garrafa: 'a garrafa', suco: 'o suco', arroz: 'o arroz', leite: 'o leite', biscoito: 'o biscoito', salgadinho: 'o salgadinho', chocolate: 'o chocolate', cafe: 'o café', sabao: 'o sabão', xampu: 'o xampu', congelado: 'a lasanha', ovos: 'os ovos', picole: 'o picolé' };
/** "Ela quer leite. Cadê o leite?" @param {string} item @param {boolean} [ele] */
export const vozLevar = (item, ele) => `${ele ? 'Ele' : 'Ela'} quer ${COM_ARTIGO[item].slice(COM_ARTIGO[item].indexOf(' ') + 1)}. Cadê ${COM_ARTIGO[item]}?`;
/** "Esse é o suco. Tenta outro!" @param {string} item */
export const vozOutro = item => { const a = COM_ARTIGO[item]; return (a.startsWith('os ') ? 'Esses são ' : a.startsWith('a ') ? 'Essa é ' : 'Esse é ') + a + '. Tenta outro!'; };
