/** @import {Robo, Estado} from '../contratos/tipos.js' */
/** @import {Comando} from '../contratos/comandos.js' */
import { POSTOS_PLANTA } from '../contratos/planta.js';

/** Vai ao posto com cliente e faz o serviço, sem erro. 'parado' não faz nada. @param {string} nome @param {number} semente @returns {Robo} */
export function criaRobo(nome, semente) {
  /** @type {Comando[]} */ const saida = [];
  let espera = semente % 5, onde = null;
  return {
    passo(e) {
      saida.length = 0;
      if (nome === 'parado') return saida;
      if (e.fase === 'FECHAR') { saida.push({ c: 'porta', fecha: 1 }); return saida; }
      if (e.fase !== 'LOJA' || e.modo === 'livia' || espera-- > 0) return saida;
      espera = 12;
      const posto = Object.keys(POSTOS_PLANTA).find(k => e.postos[k].cliente && ['AUTO', 'NA_MAO'].includes(e.postos[k].fase));
      if (!posto) return saida;
      if (posto !== onde) { onde = posto; saida.push({ c: 'camera', modo: 'POSTO', posto: /** @type {any} */ (posto), espia: 0, viagem: false }); return saida; }
      const o = /** @type {any} */ (e.postos[posto].obra);
      if (posto === 'padaria') { saida.push({ c: 'pao.inclina', v: o.saco + o.noAr < o.pedido ? .33 : 0 }); espera = 6; }
      else if (posto === 'frios') { if (o.peso < o.pedido - 8) saida.push({ c: 'frios.passada', tam: o.pedido - o.peso > 30 ? 1 : 0, dur: .4 }); }
      else if (o.pagamento && o.pagamento.falta) saida.push({ c: 'caixa.moeda', valor: o.pagamento.falta >= 2 ? 2 : 1 });
      else if (o.atual) saida.push({ c: 'caixa.passa', item: o.atual, ms: 200 });
      return saida;
    },
  };
}
