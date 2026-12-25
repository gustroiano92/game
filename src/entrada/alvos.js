// O que dá para tocar (ARQUITETURA 14): escolha por distância na tela, com ímã; o que está atrás de móvel não vale.
/** @import {Alvos, Alvo, Camera, Estado} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { OBSTACULOS } from '../contratos/planta.js';

/** Ímã do dedo, alvo mínimo (metade de 48 px) e os do modo da Lívia (88 px). */
const IMA = 44, MINIMO = 24, IMA_LIVIA = 70, MINIMO_LIVIA = 44;
/** Só gente e coisa no chão se escondem atrás de móvel; o resto é o próprio móvel ou está em cima dele. */
const ESCONDE = { pessoa: 1, livia: 1, chao: 1 };
/** Diferença em px que ainda conta como empate: aí vence o mais apertado. */
const EMPATE = 8;

/** O segmento a-b (THREE) passa por dentro de algum móvel? b pode estar encostado nele. */
function tampado(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  for (let i = 0; i < OBSTACULOS.length; i++) {
    const o = OBSTACULOS[i];
    if (o.r || o.altura < .7) continue;
    let k0 = 0, k1 = .985;
    // eixos: x na planta = x; z na planta = -z
    if (Math.abs(dx) < 1e-6) { if (a.x < o.x0 || a.x > o.x1) continue; } else { const p = (o.x0 - a.x) / dx, q = (o.x1 - a.x) / dx; k0 = Math.max(k0, Math.min(p, q)); k1 = Math.min(k1, Math.max(p, q)); if (k0 > k1) continue; }
    if (Math.abs(dz) < 1e-6) { if (-a.z < o.z0 || -a.z > o.z1) continue; } else { const p = (-o.z0 - a.z) / dz, q = (-o.z1 - a.z) / dz; k0 = Math.max(k0, Math.min(p, q)); k1 = Math.min(k1, Math.max(p, q)); if (k0 > k1) continue; }
    // no trecho em cima do móvel, o ponto mais baixo do raio está abaixo do tampo?
    if (Math.min(a.y + dy * k0, a.y + dy * k1) < o.altura - .02) return true;
  }
  return false;
}

/** @returns {Alvos} */
export function criaAlvos() {
  /** @type {Map<string, Alvo>} */ const todos = new Map();
  const v = new THREE.Vector3(), s = { x: 0, y: 0, atras: false }, ctx = { modo: '', posto: null, estado: null }, lista = [];
  /** @type {Camera} */ let camera = null;
  /** @type {Estado} */ let estado = null;

  /** Projeta em `s` e devolve o raio em px, ou -1 se não dá para tocar agora. @param {Alvo} a */
  function mede(a) {
    if (!a.vale(ctx)) return -1;
    a.ponto(v); camera.paraTela(v, s);
    if (s.atras || s.x < -8 || s.y < -8 || s.x > innerWidth + 8 || s.y > innerHeight + 8) return -1;
    if (ESCONDE[a.tipo] && camera.modo !== 'CAPA') {
      const c = camera.tres.position;
      // quem está sendo acompanhado fica em retícula: vale sempre
      if (!(camera.modo === 'PERTO' && a.ref === camera.pessoa) && tampado(c, v)) { v.y += .38; if (tampado(c, v)) return -1; v.y -= .38; }
    }
    const longe = Math.max(.2, v.distanceTo(camera.tres.position)), px = a.raio * innerHeight / 2 / (Math.tan(camera.tres.fov * Math.PI / 360) * longe);
    return Math.max(estado.modo === 'livia' ? MINIMO_LIVIA : MINIMO, px);
  }

  return {
    poe(a) { todos.set(a.id, a); },
    tira(id) { todos.delete(id); },
    pega: id => todos.get(id) || null,
    usa(c, e) { camera = c; estado = e; ctx.modo = c.modo; ctx.posto = c.posto; ctx.estado = e; },
    lista() {
      lista.length = 0;
      if (camera && estado) for (const a of todos.values()) if (mede(a) > 0) lista.push(a);
      return lista.slice();
    },
    em(x, y, raioPx) {
      if (!camera || !estado) return null;
      const ima = raioPx ?? (estado.modo === 'livia' ? IMA_LIVIA : IMA);
      /** @type {Alvo|null} */ let melhor = null; let d0 = 0, a0 = 0;
      for (const a of todos.values()) {
        const r = mede(a); if (r < 0) continue;
        const d = Math.hypot(s.x - x, s.y - y);
        if (d > Math.max(ima, raioPx ? 0 : r)) continue;
        // corpo grande na tela não rouba o toque de coisa pequena ao lado: conta a distância até o miolo dele
        const nota = d * Math.min(1, ima / r), aperto = a.aperto ? a.aperto(estado) : 0;
        if (!melhor || (Math.abs(nota - d0) < EMPATE ? aperto > a0 || (aperto === a0 && nota < d0) : nota < d0)) { melhor = a; d0 = nota; a0 = aperto; }
      }
      return melhor;
    },
  };
}
