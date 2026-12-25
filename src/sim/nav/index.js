// Navegação da simulação: junta malha, rotas, desvio e filas, distribui 2 rotas por passo e avisa quem chegou.
/** @import {Mundo, Nav, Ponto, PessoaInterna} from '../../contratos/tipos.js' */
import { criaRotas } from './rota.js';
import { criaDesvio } from './desvio.js';
import { criaFilas } from './filas.js';
import { visada, folga, CLASSES } from './malha.js';

const POR_PASSO = 2;
/** O que cada coisa no chão custa à rota. Caixas e cestinha: quase sempre há volta; se não houver, passa-se por cima com cuidado. */
const CUSTO_CHAO = { poca: 3, caixas: 14, cestinha: 9 };
const FOLGA_CHAO = { poca: 0, caixas: .2, cestinha: .12 };

/** @returns {Nav & Record<string, any>} */
export function criaNav() {
  const rotas = criaRotas(), desvio = criaDesvio(rotas), filas = criaFilas();
  /** @type {any[]} */ const espera = [];
  const chaoVisto = new Set();
  let vazia = /** @type {any[]} */ ([]);

  const nav = {
    filas, medidas: desvio.medidas, distancia: rotas.distancia,
    /** @param {Ponto} de @param {Ponto} para @param {any} [o] */
    rota: (de, para, o = {}) => rotas.rota(de, para, { classe: o.raio && o.raio < .25 ? 'magra' : 'cliente', gente: vazia, ...o }),
    bloqueia: (id, forma, custo) => rotas.bloqueia(id, forma, custo),
    libera: id => rotas.libera(id),
    livre(x, z, raio) {
      if (folga(x, z, true) < raio) return false;
      for (const p of vazia) { const dx = p.x - x, dz = p.z - z, r = raio + .2; if (dx * dx + dz * dz < r * r) return false; }
      return true;
    },
    ve: visada,
    /** Só o desvio, para quem já tem rota. */
    move: (agentes, dt) => desvio.move(agentes, dt, 0, false),
    espremido: (todos, a) => desvio.espremido(todos, a),

    /** O chão do estado vira custo na malha. @param {Mundo} m */
    chao(m) {
      const l = m.e.chao || vazia;
      if (l.length === chaoVisto.size && l.every(c => chaoVisto.has(c.id))) return;
      for (const id of [...chaoVisto]) if (!l.some(c => c.id === id)) { rotas.libera('chao:' + id); chaoVisto.delete(id); }
      for (const c of l) if (!chaoVisto.has(c.id)) { chaoVisto.add(c.id); rotas.bloqueia('chao:' + c.id, { x: c.x, z: c.z, r: Math.max(.05, c.r - .265 + FOLGA_CHAO[c.tipo]) }, CUSTO_CHAO[c.tipo]); }
    },

    /** Passo 7: rotas pedidas, desvio e chegadas. @param {Mundo} m @param {number} dt */
    passo(m, dt) {
      const gente = /** @type {any[]} */ (m.gente), presa = !!m.e.objetos && m.e.objetos.corrente === 'presa';
      vazia = gente; nav.chao(m); rotas.corrente(presa);
      for (const p of gente) if (p.querRota && !p.naEspera) { p.naEspera = true; espera.push(p); }
      for (let n = 0; n < POR_PASSO && espera.length;) {
        const p = espera.shift(); p.naEspera = false;
        if (!p.destino || !p.querRota || p.sumiu) continue;
        if (m.t < p.rotaEm) { p.naEspera = true; espera.push(p); if (espera.every(q => m.t < q.rotaEm)) break; continue; }
        n++; p.querRota = false;
        const rota = rotas.rota(p, p.destino, { classe: p.classe, eu: p, gente });
        if (rota) { p.rota = rota; p.semRota = 0; } else { p.rota = null; p.semRota++; p.querRota = true; p.rotaEm = m.t + 1; }
        p.rotaEm = Math.max(p.rotaEm, m.t + .4);
      }
      desvio.move(gente, dt, m.t, presa);
      for (let k = 0; k < gente.length; k++) {
        const p = gente[k];
        if (!p.destino || p.recuo || !p.rota) continue;
        const dx = p.x - p.destino.x, dz = p.z - p.destino.z, d2 = dx * dx + dz * dz;
        // alguém ocupa o lugar exato: quem está a um palmo dele e não avança há 1,2 s já chegou
        if (p.rota.i >= p.rota.pontos.length || p.perto && d2 < p.perto * p.perto || d2 < p.tolera * p.tolera && m.t - p.refT > 1.2) {
          p.destino = null; p.rota = null; p.querRota = false; p.parado = true; p.paradoX = p.x; p.paradoZ = p.z;
          const f = p.aoChegar; p.aoChegar = null;
          if (f) f(m, p);
        }
      }
    },
    /** Folga até móvel e parede. */
    folga: (x, z, cliente = true) => folga(x, z, cliente), CLASSES,
  };
  return /** @type {any} */ (nav);
}
