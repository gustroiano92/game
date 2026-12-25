// Replay do poste (GDD 9.6): 8 s a 10 Hz de todo mundo; cada ESCONDE guarda os 6 s que o mostram.
/** @import {Mundo, Pessoa} from '../contratos/tipos.js' */
import { interpola, interpolaRumo, limita } from '../comum/mat.js';

const CADA = .1, ANEL = 80, QUADROS = 61, MAXIMO = 4;
export const criaReplay = () => ({ anel: /** @type {any[][]} */ ([]), guardados: /** @type {({quem:string, t:number, quadros:any[][]}|null)[]} */ ([]) });

/** @param {any} p visível */
const foto = p => ({ ...p, corpo: { ...p.corpo }, cesta: p.cesta.slice(), presos: p.presos.map(o => ({ ...o })), fila: p.fila && { ...p.fila }, pedido: p.pedido && { ...p.pedido } });
/** @param {any} m */
export function grava(m) { const a = m.replay.anel; a.push(m.e.pessoas.map(foto)); if (a.length > ANEL) a.shift(); }
/** Fecha a janela de 6 s que termina agora. O índice não muda mais; o mais antigo sem consequência dá lugar. @param {any} m @param {string} id @returns {number} */
export function guarda(m, id) {
  const g = m.replay.guardados, vivos = g.filter(Boolean).length;
  if (vivos >= MAXIMO) { const usados = m.r && m.r.furto ? m.r.furto.replays : [], i = g.findIndex((x, k) => x && !usados.includes(k)); if (i >= 0) g[i] = null; }
  g.push({ quem: id, t: m.t, quadros: m.replay.anel.slice(-QUADROS) });
  return g.length - 1;
}
/** @param {any} m @param {number} i @param {number} t 0 a 6 s @returns {{pessoas:Pessoa[], quem:string}} no formato de Estado.pessoas, já interpolado.
 * corpo.desde vem no relógio da simulação parada: (estado.t - desde) é o tempo da ação naquele instante do replay. */
export function mostra(m, i, t) {
  const g = m.replay.guardados[i];
  if (!g || !g.quadros.length) return { pessoas: [], quem: '' };
  const n = g.quadros.length - 1, falta = QUADROS - 1 - n, f = limita(t / CADA - falta, 0, n), k = Math.min(n, Math.floor(f)), a = g.quadros[k], b = g.quadros[Math.min(n, k + 1)], s = f - k;
  const agora = g.t - (n - f) * CADA, desloca = m.t - agora;
  const pessoas = a.map(p => {
    const q = b.find(x => x.id === p.id) || p, o = foto(p);
    o.x = o.xa = interpola(p.x, q.x, s); o.z = o.za = interpola(p.z, q.z, s); o.rumo = o.rumoa = interpolaRumo(p.rumo, q.rumo, s);
    o.andou = interpola(p.andou, q.andou, s); o.vel = interpola(p.vel, q.vel, s); o.corpo.desde += desloca;
    o.presos.forEach((r, j) => { const v = q.presos[j]; if (v) r.sobe = interpola(r.sobe, v.sobe, s); });
    return o;
  });
  return { pessoas, quem: g.quem };
}
