// Venda, perda e o resultado do dia (GDD 13.4 e 13.5).
/** @import {M} from './ponte.js' */
/** @import {ResultadoDia} from '../../contratos/tipos.js' */
import { balanco } from './freguesia.js';
import { arDeAmanha } from './diretor.js';

/** Pão de brinde, ovo quebrado, picolé dado, o que saiu sem pagar. @param {M} m @param {number} valor */
export function perde(m, valor) { m.e.caixa.perdido += valor; }
/** Passou no caixa. @param {M} m @param {number} valor */
export function vende(m, valor) { m.e.caixa.venda += valor; }

/** @param {M} m @returns {ResultadoDia} */
export function resultadoDia(m) {
  const { e, P, r } = m, s = r.porta.saidas, completo = e.fase !== 'FECHOU_CEDO';
  const bem = s.encantado + s.contente, todos = bem + s.chateado + s.semPagar, parte = todos ? bem / todos : 1;
  const motivos = /** @type {const} */ (['espera', 'faltou', 'acusado']);
  let motivo = null;
  for (const q of motivos) if (r.porta.motivos[q] > (motivo ? r.porta.motivos[motivo] : 0)) motivo = q;
  if (!r.arAmanha) r.arAmanha = arDeAmanha(m);
  return {
    dia: e.dia, completo, venda: e.caixa.venda, perdido: e.caixa.perdido, saidas: { ...s },
    carimbo: !completo ? 0 : parte >= P.carimbo.redondo && !s.semPagar && r.conta.cantou ? 3 : parte >= P.carimbo.bom ? 2 : 1,
    motivo, cantou: r.conta.cantou, fregueses: balanco(m), replays: r.furto.replays.slice(), modo: e.modo, semente: m.cfg.semente,
    arAmanha: r.arAmanha, faiscas: r.dia.baralho.map(c => c.tipo), ...{ ensinado: { ...r.ensino.vezes } },
  };
}
export const economia = {
  nome: 'economia',
  /** @param {M} m */
  inicia(m) { m.e.caixa = { venda: 0, perdido: 0 }; },
  passo() {},
};
