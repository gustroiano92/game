// Retorno tátil onde o aparelho oferece (o iPhone não oferece a sites): curto no trabalho, com jeito no Cravou, longo na porta.
/** @import {Barramento, Camera} from '../contratos/tipos.js' */

/** @param {{barramento:Barramento, camera:Camera}} cfg */
export function criaVibra({ barramento, camera }) {
  const pode = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  let liga = true;
  /** @param {number|number[]} p */
  const treme = p => { if (pode && liga) try { navigator.vibrate(p); } catch { /* sem toque na página ainda */ } };
  const aqui = e => camera.modo === 'LIVIA' || (camera.modo === 'POSTO' && (!e.posto || camera.posto === e.posto));
  const ouve = (nome, p, se = _ => true) => barramento.ouve(nome, e => { if (se(e)) treme(typeof p === 'function' ? p(e) : p); });

  barramento.ouve('ajuste', e => { if (e.ajuste === 'vibra') { liga = !!e.valor; if (!liga && pode) navigator.vibrate(0); else treme(20); } });
  ouve('pao.caiu', e => e.n === e.pedido ? 22 : 9, () => camera.posto === 'padaria');
  ouve('frios.fatia', e => 6 + Math.round(10 * e.tam), () => camera.posto === 'frios');
  ouve('frios.engasgou', [30, 25, 30, 25, 50], () => camera.posto === 'frios');
  ouve('frios.peca', [12, 60, 30], () => camera.posto === 'frios');
  ouve('caixa.bip', 12, aqui);
  ouve('caixa.falha', e => e.porque === 'ovo' ? [40, 30, 70] : [25, 40, 25], aqui);
  ouve('caixa.moeda', e => e.voltou ? [20, 40, 20] : 10, aqui);
  ouve('posto.ponto', e => e.resultado === 'cravou' ? [14, 45, 28] : e.resultado === 'bom' ? 16 : 34, aqui);
  ouve('porta.desceu', 180);
  ouve('porta.subiu', [20, 30, 45]);
  ouve('puxao', e => e.deu === 'certo' ? [15, 30, 60] : [60, 40, 20]);
  ouve('livia.toque', 14);
  return { treme };
}
