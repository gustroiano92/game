// A mão translúcida (GDD 16): aos 12 s de travado, faz o gesto uma vez sobre a coisa. Sem palavra nenhuma.
/** @import {Evento, Quadro} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { PONTOS, POSTOS_PLANTA, VAGAS, FACHADA } from '../contratos/planta.js';
import { paraTres } from '../comum/mat.js';
import { el, desenho } from './dom.js';
import { MAO } from './icones.js';

/** Caminho do dedo em px, a partir do alvo: [x, y, encosta]. O tempo é dividido por igual. @type {number[][]} */
const TOQUE = [[26, 34, 0], [0, 0, 0], [0, 0, 1], [0, 0, 0], [26, 34, 0]];
/** @type {Record<string, number[][]>} */
const GESTO = {
  abrir: [[0, 0, 0], [0, 0, 1], [0, -130, 1], [0, -130, 0]], fechar: [[0, 0, 0], [0, 0, 1], [0, 130, 1], [0, 130, 0]], alca: [[0, 0, 0], [0, 0, 1], [0, -90, 1], [0, -90, 0]],
  segurar: [[0, -10, 0], [0, 0, 1], [0, 40, 1], [0, 44, 1], [0, 44, 1], [0, 30, 0]], passar: [[-80, 0, 0], [-80, 0, 1], [80, 0, 1], [80, 0, 0]],
  vaivem: [[-60, 0, 0], [-60, 0, 1], [60, 0, 1], [-60, 0, 1], [60, 0, 1], [60, 0, 0]], puxar: [[0, 0, 0], [0, 0, 1], [54, 26, 1], [54, 26, 0]],
  mortadela: [[0, 0, 0], [0, 0, 1], [30, 90, 1], [30, 90, 0]], picole: [[0, 0, 0], [0, 0, 1], [-40, -120, 1], [-40, -120, 0]], espiar: [[50, 0, 0], [50, 0, 1], [-60, 0, 1], [-60, 0, 0]],
};
const DUR = 1900;

/** @param {any} ctx */
export function criaAjuda({ camera, gente, raiz, manda, alvos, calmo, segura }) {
  const mao = el('div', 'mao-ajuda', desenho(MAO), el('i')); mao.hidden = true; raiz.append(mao);
  const v = new THREE.Vector3(), s = { x: 0, y: 0, atras: false };
  /** @type {Animation|null} */ let anda = null;
  /** @type {Evento|null} */ let quer = null;
  let espera = 0;

  /** Ponto da coisa no mundo; quem desenha sabe melhor (alvos), a planta serve de reserva. */
  function acha(/** @type {any} */ alvo, gesto, estado) {
    const id = alvo == null ? '' : String(alvo), a = alvos && id && alvos.pega(id);
    if (a) { a.ponto(v); return true; }
    const [tipo, x] = id.split(':');
    v.set(0, -99, 0);
    if (tipo === 'pessoa' || tipo === 'preso') gente.ponto(x, 'peito', v); else if (estado && estado.pessoas.some(p => p.id === id)) gente.ponto(id, 'peito', v);
    if (v.y > -50) return true;
    const no = (p, y) => { paraTres(p[0], p[1], y, v); return true; };
    if (tipo === 'posto' && POSTOS_PLANTA[x]) return no(POSTOS_PLANTA[x].lugar, 1.3);
    if (tipo === 'vao' && VAGAS[x]) return no([VAGAS[x].x, VAGAS[x].z], 1);
    if (tipo === 'geladeira') return no([.75, 5.48 + Number(x) * .95], 1.2);
    if (tipo === 'porta.alca' || gesto === 'abrir' || gesto === 'fechar' || gesto === 'alca') return no([4.9, 0], estado && estado.porta && estado.fase === 'FECHAR' ? 2.2 : .3);
    if (tipo === 'forno') return no(PONTOS.fornoPorta, 1.2);
    if (tipo === 'corrente' || tipo === 'freezer' || tipo === 'quadro') return no(tipo === 'corrente' ? [1.75, .35] : tipo === 'freezer' ? PONTOS.freezer : PONTOS.quadro, tipo === 'quadro' ? 1.5 : .85);
    const o = camera.posto && POSTOS_PLANTA[camera.posto].objeto;
    if (o) return no(o.assadeira || o.maquina || o.leitor, 1.25);
    return tipo === 'livia' ? no(FACHADA.livia, .8) : false;
  }
  function mostra(/** @type {Evento} */ e, estado) {
    if (e.alvo === 'espelho' || e.gesto === 'espelho') { const r = document.querySelector('.espelho'), c = r && r.getBoundingClientRect(); if (!c || !c.width) return; s.x = c.left + c.width / 2; s.y = c.top + c.height / 2; } else {
      if (!acha(e.alvo, e.gesto, estado)) return;
      camera.paraTela(v, s); if (s.atras) return;
    }
    const x = Math.max(segura.e + 40, Math.min(innerWidth - segura.d - 60, s.x)), y = Math.max(segura.c + 40, Math.min(innerHeight - segura.b - 80, s.y)), passos = GESTO[e.gesto] || TOQUE;
    mao.style.left = x + 'px'; mao.style.top = y + 'px'; mao.hidden = false;
    if (anda) anda.cancel();
    const quadros = passos.map(([dx, dy, baixo], i) => ({ transform: `translate(${dx}px,${dy}px) scale(${baixo ? .9 : 1})`, opacity: i === 0 || i === passos.length - 1 ? 0 : .82 }));
    if (mao.animate) { anda = mao.animate(quadros, { duration: calmo() ? DUR * 1.5 : DUR, easing: 'ease-in-out' }); anda.onfinish = () => { mao.hidden = true; }; } else setTimeout(() => { mao.hidden = true; }, DUR);
    manda({ c: 'ensinou', gesto: e.gesto });
  }
  return {
    /** @param {Evento} e ensino {gesto, passo, alvo} */
    pede(e) { if (e.passo === 'mostra') { quer = e; espera = 1.5; } },
    /** @param {Quadro} q */
    quadro(q) { if (!quer) return; espera -= q.dt; if (!camera.viajando || espera < 0) { const e = quer; quer = null; mostra(e, q.estado); } },
    some() { quer = null; if (anda) anda.cancel(); mao.hidden = true; },
  };
}
