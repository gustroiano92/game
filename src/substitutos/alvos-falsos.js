/** @import {Alvos, Alvo, Camera, Estado} from '../contratos/tipos.js' */
import * as THREE from 'three';

/** Escolha por distância na tela, sem conferir se há móvel na frente. @returns {Alvos} */
export function criaAlvos() {
  /** @type {Map<string, Alvo>} */ const todos = new Map();
  const v = new THREE.Vector3(), s = { x: 0, y: 0, atras: false };
  /** @type {Camera} */ let camera = null; /** @type {Estado} */ let estado = null;
  function naTela(a) { a.ponto(v); camera.paraTela(v, s); return !s.atras && s.x >= 0 && s.y >= 0 && s.x <= innerWidth && s.y <= innerHeight; }
  const vale = a => a.vale({ modo: camera.modo, posto: camera.posto, estado });
  return {
    poe(a) { todos.set(a.id, a); },
    tira(id) { todos.delete(id); },
    pega: id => todos.get(id) || null,
    usa(c, e) { camera = c; estado = e; },
    lista: () => camera ? [...todos.values()].filter(a => vale(a) && naTela(a)) : [],
    em(x, y, raio = 44) {
      if (!camera) return null;
      let melhor = null, d0 = 0, a0 = 0;
      for (const a of todos.values()) {
        if (!vale(a) || !naTela(a)) continue;
        const d = Math.hypot(s.x - x, s.y - y), aperto = a.aperto ? a.aperto(estado) : 0;
        if (d > raio) continue;
        if (!melhor || (Math.abs(d - d0) < 8 ? aperto > a0 : d < d0)) { melhor = a; d0 = d; a0 = aperto; }
      }
      return melhor;
    },
  };
}
