/** @import {Som, Fala, CfgSom} from '../contratos/tipos.js' */

/** Som calado: com ?som=1 escreve no console o que tocaria. @param {CfgSom} cfg @returns {Som} */
export function criaSom({ barramento }) {
  if (new URLSearchParams(location.search).get('som') === '1') barramento.ouve('*', e => console.log('[som]', e.nome, JSON.stringify(e)));
  return { quadro() {}, async destrava() {}, toca() {}, musica() {}, volumes() {}, pausa() {}, usa() {} };
}
/** @returns {Fala} */
export const criaFala = () => ({ diz() {}, cala() {}, temVoz: () => false });
