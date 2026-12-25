// Filas dos postos: quem está em qual lugar. A lista de cada posto é sempre o mesmo vetor (estado.postos[x].fila aponta para ela).
/** @import {Posto, FilaVagas} from '../../contratos/tipos.js' */
import { POSTOS_PLANTA } from '../../contratos/planta.js';

export const LUGARES = 6;

/** @returns {FilaVagas & {posto:(id:string)=>Posto|null, troca:(posto:Posto,i:number)=>void}} */
export function criaFilas() {
  const listas = /** @type {Record<Posto,string[]>} */ ({ padaria: [], frios: [], caixa1: [], caixa2: [] });
  /** @type {Map<string,Posto>} */ const onde = new Map();
  const pontos = {};
  for (const k in POSTOS_PLANTA) pontos[k] = POSTOS_PLANTA[k].fila.map(([x, z]) => ({ x, z }));
  return {
    /** Toma o último lugar livre; -1 se a fila está cheia. */
    entra(posto, id) {
      const l = listas[posto]; if (onde.has(id)) this.sai(id);
      if (l.length >= LUGARES) return -1;
      l.push(id); onde.set(id, posto);
      return l.length - 1;
    },
    sai(id) { const p = onde.get(id); if (!p) return; onde.delete(id); const l = listas[p]; l.splice(l.indexOf(id), 1); },
    /** Quem ficou atrás de quem vinha depois troca de lugar com ele: ninguém passa por cima. */
    troca(posto, i) { const l = listas[posto], a = l[i]; l[i] = l[i + 1]; l[i + 1] = a; },
    ids: posto => listas[posto],
    ponto: (posto, lugar) => pontos[posto][Math.min(lugar, LUGARES - 1)],
    posto: id => onde.get(id) || null,
  };
}
