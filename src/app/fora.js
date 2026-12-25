// Quem está na calçada quando a simulação está parada: capa e fim do dia. Mesmo formato de Estado.pessoas.
/** @import {Pessoa} from '../contratos/tipos.js' */
import { ELENCO } from '../contratos/nomes.js';
import { FREGUESES } from '../contratos/fregueses.js';
import { FACHADA } from '../contratos/planta.js';

/** @param {string} id @param {number} x @param {number} z @param {string} acao @param {string} expressao @param {Partial<Pessoa>} [mais] @returns {Pessoa} */
function parada(id, x, z, acao, expressao, mais) {
  const e = ELENCO[id];
  return {
    id, tipo: e ? e.tipo : 'cliente', fregues: null, aparencia: null, x, z, rumo: Math.PI, xa: x, za: z, rumoa: Math.PI, vel: 0, andou: 0,
    altura: e ? e.altura : 1.68, estado: 'FORA', zona: 'RUA',
    corpo: { acao, desde: 0, dur: 0, alvo: null, postura: 'neutro', expressao, olhar: { tipo: 'camera' }, floreio: 0 },
    cesta: [], temCesta: false, maoL: null, maoR: null, presos: [], fila: null, pedido: null, perdida: false, visivel: 1, ...mais,
  };
}

/** Lívia no engradado; no dia 1, o Seu Antenor esperando abrir (GDD 16). @param {number} dia @param {boolean} modoLivia */
export function genteDaCapa(dia, modoLivia) {
  const l = [parada('livia', FACHADA.livia[0], FACHADA.livia[1], 'sentado', modoLivia ? 'radiante' : 'feliz')];
  if (dia === 1 && !modoLivia) {
    const f = FREGUESES[1];
    l.push(parada('c1', FACHADA.antenor[0], FACHADA.antenor[1], 'parado', 'neutro', { fregues: 1, aparencia: f.aparencia, altura: f.altura, rumo: .15, rumoa: .15 }));
  }
  return l;
}

/** A equipe nos engradados, em duas fileiras; quem está mais perto da rua senta na da frente.
 * @param {{carimbo:number, completo:boolean}} r */
export function genteDaRua(r) {
  const { x0, x1, z0, z1 } = FACHADA.equipe, passo = (x1 - x0) / 4, redondo = r.carimbo === 3;
  const lugar = [['kethelyn', 0, z1], ['tatiane', 1, z0], ['gustavo', 2, z1], ['rachel', 3, z0], ['vitoria', 4, z1]];
  return lugar.map(([id, i, z]) => parada(String(id), x0 + passo * Number(i), Number(z),
    id === 'rachel' && !r.completo ? 'riSentada' : 'sentado',
    id === 'vitoria' ? (redondo ? 'emburrada' : 'cansada') : id === 'kethelyn' ? 'caraDeNada' : id === 'gustavo' ? 'esbaforido' : r.completo ? 'feliz' : 'neutro'));
}
