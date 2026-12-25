// Câmera do poste no replay (GDD 4.1): fixa, com motor de câmera de segurança. Procura, acha, chega perto e acompanha com atraso.
/** @import {Quadro} from '../contratos/tipos.js' */
/** @import {Pose} from './enquadra.js' */
import { POSTE } from '../contratos/cameras.js';
import { limita, normaliza, suave } from '../comum/mat.js';
import { novaPose, olhaPara } from './enquadra.js';
import { mola, puxa } from './molas.js';

/** O motor não passa disto, em rad/s. */
const MOTOR = 1.5;

export function criaPoste() {
  const rumo = mola(), inclina = mola(), campo = mola(58), mira = novaPose();
  let comecou = false;

  return {
    zera() { comecou = false; },
    /** @param {Quadro} q @param {number} proporcao @param {Pose} s @returns {boolean} true = acabou */
    pose(q, proporcao, s) {
      const r = q.replay;
      [s.x, s.y, s.z] = POSTE.p; s.rola = 0;
      let p = null;
      if (r) for (let i = 0; i < r.pessoas.length; i++) if (r.pessoas[i].id === r.quem) { p = r.pessoas[i]; break; }
      copia(mira, s);
      if (p) olhaPara(mira, p.x, .98 * p.altura / 1.65, p.z); else olhaPara(mira, 5, 1, 9);
      const t = r ? r.t : 0, longe = p ? Math.max(1.2, Math.hypot(p.x - s.x, p.z - s.z)) : 7;
      // começa olhando torto, como quem estava vigiando outra coisa
      if (!comecou) { comecou = true; rumo.x = mira.rumo + (mira.rumo > 0 ? -.5 : .5); inclina.x = mira.inclina - .06; campo.x = 60; rumo.v = inclina.v = campo.v = 0; }
      if (t > .35) {
        puxa(rumo, rumo.x + normaliza(mira.rumo - rumo.x), .9, .8, q.dt);
        puxa(inclina, mira.inclina, .9, .85, q.dt);
        rumo.v = limita(rumo.v, -MOTOR, MOTOR);
      }
      // corpo inteiro primeiro; depois as mãos
      const cabe = proporcao < 1 ? 1.15 : 1.45, perto = Math.atan(cabe * (1.05 - .45 * suave((t - 2) / 1.2)) / longe) * 360 / Math.PI;
      puxa(campo, t < .9 ? 58 : limita(perto, 13, 58), 1.1, .72, q.dt);
      s.rumo = rumo.x; s.inclina = inclina.x; s.campo = limita(campo.x, 11, 62);
      return !!r && r.t >= POSTE.dur;
    },
  };
}
function copia(d, o) { d.x = o.x; d.y = o.y; d.z = o.z; }
