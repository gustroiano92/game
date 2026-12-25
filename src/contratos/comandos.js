// Comandos: única entrada da simulação (ARQUITETURA 8). Comando impossível é ignorado e devolve 'comando.recusado {c, porque}'.
/** @import {Posto} from './tipos.js' */

/** @typedef {{c:'camera', modo:'GERAL'|'POSTO'|'PERTO'|'PORTA'|'RUA', posto?:Posto|null, pessoa?:string|null, espia:-1|0|1, viagem:boolean}} CmdCamera  ao partir (viagem true) e ao chegar */
/** @typedef {{c:'pao.inclina', v:number}} CmdInclina   0 solta; 0,33 só segurar; 1 = 90 px. Mandar se mudou mais de 0,03, no máximo 1 por quadro */
/** @typedef {{c:'pao.pronto', lugar:number}} CmdPronto   saquinho do apoio, 0..3 */
/** @typedef {{c:'frios.passada', tam:number, dur:number}} CmdPassada   uma ao fim de cada passada: tam 0..1, dur em s */
/** @typedef {{c:'caixa.passa', item:number, ms:number}} CmdPassa   tempo que o dedo levou para cruzar os 120 px */
/** @typedef {{c:'caixa.moeda', valor:number}} CmdMoeda   um de MOEDAS */
/** @typedef {{c:'posto.solta', posto:Posto}} CmdSolta   dedo saiu; começa a contar 1,5 s */
/** @typedef {{c:'ajuda', pessoa:string}} CmdAjuda   "Posso ajudar?" */
/** @typedef {{c:'puxa', pessoa:string, preso:number}} CmdPuxa   índice em pessoa.presos; só depois dos 40 px */
/** @typedef {{c:'forno'|'corrente'|'latinha'|'quadro'|'frios.peca'|'caixa.balas'|'livia.abraca'}} CmdSimples */
/** @typedef {{c:'gustavo', tipo:'repor'|'poca'|'caixas'|'cestinha', ref:string|number}} CmdGustavo   ref: vão, ou id em estado.chao */
/** @typedef {{c:'geladeira', porta:number}} CmdGeladeira   0..7 */
/** @typedef {{c:'picole', pessoa:string}} CmdPicole */
/** @typedef {{c:'porta', palmos?:1, abre?:number, fecha?:number}} CmdPorta   um dos três: erguer 1 palmo; abrir 0..1 em ABRIR; puxar 0..1 em FECHAR */
/** @typedef {{c:'livia.toque', alvo:string}} CmdLiviaToque */
/** @typedef {{c:'livia.segura', alvo:string, liga:boolean}} CmdLiviaSegura */
/** @typedef {{c:'ensinou', gesto:string}} CmdEnsinou   a ajuda mostrou; conta em `ensinado` */
/** @typedef {CmdCamera|CmdInclina|CmdPronto|CmdPassada|CmdPassa|CmdMoeda|CmdSolta|CmdAjuda|CmdPuxa|CmdSimples|CmdGustavo|CmdGeladeira|CmdPicole|CmdPorta|CmdLiviaToque|CmdLiviaSegura|CmdEnsinou} Comando */

export const MOEDAS = [.5, 1, 2, 5, 10, 20];

const POSTOS = ['padaria', 'frios', 'caixa1', 'caixa2'];
const de = (...v) => x => v.includes(x), fracao = x => typeof x === 'number' && x >= 0 && x <= 1, num = x => typeof x === 'number' && x >= 0 && x < Infinity;
const texto = x => typeof x === 'string' && x !== '', inteiro = max => x => Number.isInteger(x) && x >= 0 && x <= max, sim = x => typeof x === 'boolean';
const talvez = f => { const g = x => x == null || f(x); g.talvez = true; return g; };

/** Campos de cada comando e como se confere cada um. @type {Record<string, Record<string, ((x:any)=>boolean)&{talvez?:boolean}>>} */
export const COMANDOS = {
  'camera':        { modo: de('GERAL', 'POSTO', 'PERTO', 'PORTA', 'RUA'), posto: talvez(de(...POSTOS)), pessoa: talvez(texto), espia: de(-1, 0, 1), viagem: sim },
  'pao.inclina':   { v: fracao },
  'pao.pronto':    { lugar: inteiro(3) },
  'frios.passada': { tam: fracao, dur: num },
  'frios.peca':    {},
  'caixa.passa':   { item: num, ms: num },
  'caixa.moeda':   { valor: de(...MOEDAS) },
  'caixa.balas':   {},
  'posto.solta':   { posto: de(...POSTOS) },
  'ajuda':         { pessoa: texto },
  'puxa':          { pessoa: texto, preso: inteiro(9) },
  'forno':         {},
  'corrente':      {},
  'latinha':       {},
  'quadro':        {},
  'gustavo':       { tipo: de('repor', 'poca', 'caixas', 'cestinha'), ref: x => texto(x) || num(x) },
  'geladeira':     { porta: inteiro(7) },
  'picole':        { pessoa: texto },
  'livia.abraca':  {},
  'porta':         { palmos: talvez(de(1)), abre: talvez(fracao), fecha: talvez(fracao) },
  'livia.toque':   { alvo: texto },
  'livia.segura':  { alvo: texto, liga: sim },
  'ensinou':       { gesto: texto },
};

/** Forma do comando, não se cabe agora. @param {any} c @returns {string|null} null = certo; senão, o que está errado */
export function erroDoComando(c) {
  const campos = c && COMANDOS[c.c];
  if (!campos) return 'comando desconhecido: ' + (c && c.c);
  for (const k in campos) if (!campos[k](c[k])) return `${c.c}: campo ${k} inválido (${c[k]})`;
  for (const k in c) if (k !== 'c' && !campos[k]) return `${c.c}: campo a mais ${k}`;
  if (c.c === 'porta' && [c.palmos, c.abre, c.fecha].filter(x => x != null).length !== 1) return 'porta: use um entre palmos, abre e fecha';
  return null;
}
