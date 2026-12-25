/** @import {Salvar, Salvo} from '../contratos/tipos.js' */

/** @returns {Salvo} */
export const novo = () => ({
  v: 1, dia: 1, partidas: 0, festa: false, fechouCedoSeguidos: 0, ultimasFaiscas: [], ar: 'comum', cofrinho: 0, recorde: 0, dias: {}, fregueses: {}, ensinado: {}, qualquer: null,
  ajustes: { som: true, musica: true, vibra: true, calma: null, tocar: false, tempo: false, canhoto: false, contraste: false }, livia: false,
});

/** Só na memória: fechou a página, começou de novo. @returns {Salvar} */
export function criaSalvar() {
  let s = novo();
  return { le: () => structuredClone(s), grava(x) { s = structuredClone(x); return true; }, muda(fn) { fn(s); }, apaga() { s = novo(); }, disponivel: false };
}
