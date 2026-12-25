// O que sai em estado.pessoas (lei 5): cópia limpa, com os estados secretos disfarçados. Motivo, tentação e limite nunca passam daqui.
/** @import {Pessoa} from '../contratos/tipos.js' */
import { estadoDe } from './pessoas/estados.js';

const NOMES = { DECIDE: 'DECIDE', KETHELYN: 'LIVRE', TRABALHA: 'LIVRE' };
/** @param {any} m @param {any} p */
function nomeDoEstado(m, p) {
  const v = estadoDe(p.estado).visivelComo, nome = typeof v === 'function' ? v(m, p) : v || p.estado;
  return NOMES[nome] || nome;
}
/** @param {any} m */
export function mostraGente(m) {
  const lista = m.e.pessoas, gente = m.gente;
  lista.length = gente.length;
  for (let i = 0; i < gente.length; i++) {
    const p = gente[i];
    /** @type {Pessoa} */
    const v = p.vista || (p.vista = { id: p.id, tipo: p.tipo, fregues: p.fregues, aparencia: p.aparencia, altura: p.altura, corpo: p.corpo, presos: p.presos });
    v.x = p.x; v.z = p.z; v.rumo = p.rumo; v.xa = p.xa; v.za = p.za; v.rumoa = p.rumoa; v.vel = p.vel; v.andou = p.andou;
    v.estado = nomeDoEstado(m, p); v.zona = p.zona; v.cesta = p.cesta; v.temCesta = p.temCesta; v.maoL = p.maoL; v.maoR = p.maoR;
    v.fila = p.fila; v.pedido = p.pedido; v.perdida = p.perdida; v.visivel = p.visivel; v.presos = p.presos;
    lista[i] = v;
  }
}
