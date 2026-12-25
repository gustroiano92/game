// Objetos do primeiro plano em caixas: assadeira que inclina, saquinho que enche, fatias e esteira (ARQUITETURA 15).
/** @import {Postos, CfgPostos, Padaria, Frios, Caixa} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { material } from './materiais-falsos.js';
import { POSTOS_PLANTA } from '../contratos/planta.js';
import { PRODUTOS } from '../contratos/produtos.js';
import { paraTres, limita } from '../comum/mat.js';

/** @param {CfgPostos} cfg @returns {Postos} */
export function criaPostos({ cena3, camera, barramento, alvos }) {
  const cubo = new THREE.BoxGeometry(1, 1, 1), bola = new THREE.CapsuleGeometry(.5, .7, 3, 8).rotateZ(Math.PI / 2);
  const caixa = (g, cor, sx, sy, sz, geo = /** @type {THREE.BufferGeometry} */ (cubo)) => { const m = new THREE.Mesh(geo, material('solido', { cor })); m.scale.set(sx, sy, sz); g.add(m); return m; };
  const grupos = { padaria: new THREE.Group(), frios: new THREE.Group(), caixa: new THREE.Group() };
  for (const k in grupos) { grupos[k].visible = false; cena3.add(grupos[k]); }

  const [ax, az] = POSTOS_PLANTA.padaria.objeto.assadeira, bandeja = new THREE.Group(); grupos.padaria.add(bandeja); paraTres(ax, az, 1.32, bandeja.position);
  caixa(bandeja, '#d7dcdf', .5, .02, .34);
  const paes = Array.from({ length: 12 }, (_, i) => { const m = caixa(bandeja, '#d98f3d', .075, .06, .06, bola); m.position.set(-.18 + (i % 4) * .12, .04, -.1 + (i / 4 | 0) * .1); return m; });
  const saco = caixa(grupos.padaria, '#cda06a', .2, .28, .14); paraTres(ax - .42, az, 1.36, saco.position);
  const [mx, mz] = POSTOS_PLANTA.frios.objeto.maquina, monte = caixa(grupos.frios, '#f29aa0', .16, .01, .14), peca = caixa(grupos.frios, '#b3243a', .18, .18, .3);
  paraTres(mx - .35, mz, 1.03, monte.position); paraTres(mx, mz, 1.42, peca.position);
  const esteira = Array.from({ length: 6 }, () => caixa(grupos.caixa, '#ffffff', .1, .2, .1));

  let inclina = 0, vaivem = 0, arrasto = 0;
  barramento.ouve('gesto', e => { const v = e.fase === 'move' ? e.v : 0; if (e.gesto === 'inclina') inclina = v; else if (e.gesto === 'vaivem') vaivem = v; else if (e.gesto === 'cruzaLeitor') arrasto = v; });
  for (let i = 0; i < 4; i++) alvos.poe({
    id: 'saquinho:' + i, tipo: 'saquinho', ref: i, raio: .15, rotulo: 'Saquinho pronto', ponto: s => { paraTres(4.3 - i * .25, 14.5, 1.35, s); },
    vale: c => c.modo === 'POSTO' && c.posto === 'padaria' && i < /** @type {Padaria} */ (c.estado.postos.padaria.obra).prontos.length,
  });

  return {
    quadro(q) {
      const qual = camera.modo === 'POSTO' ? camera.posto : null, e = q.estado;
      grupos.padaria.visible = qual === 'padaria'; grupos.frios.visible = qual === 'frios'; grupos.caixa.visible = !!qual && qual.startsWith('caixa');
      if (qual === 'padaria') {
        const o = /** @type {Padaria} */ (e.postos.padaria.obra);
        bandeja.rotation.z = Math.max(inclina, o.inclina) * .6;
        paes.forEach((m, i) => { m.visible = i < o.assadeira; });
        saco.scale.x = .16 + .1 * limita(o.saco / 12); saco.visible = !!e.postos.padaria.cliente;
      } else if (qual === 'frios') {
        const o = /** @type {Frios} */ (e.postos.frios.obra);
        monte.scale.y = .005 + o.peso / 2500; monte.visible = o.peso > 0; peca.position.x = mx + vaivem * .15; peca.scale.z = .05 + .25 * o.peca / 800;
      } else if (qual) {
        const o = /** @type {Caixa} */ (e.postos[qual].obra), [x, z] = POSTOS_PLANTA[qual].objeto.leitor, falta = (o.esteira || []).filter(i => !i.passou);
        esteira.forEach((m, i) => {
          const it = falta[i]; m.visible = !!it; if (!it) return;
          const t = PRODUTOS[it.item].tamanho; m.scale.set(t[0], t[1], .1);
          paraTres(x - (i ? 0 : arrasto * .3), z + .25 + i * .2, .89 + t[1] / 2, m.position);
        });
      }
    },
    pega(nome, saida) {
      const o = { assadeira: () => paraTres(ax + .25, az, 1.32, saida), saquinho: () => saida.copy(saco.position), maquina: () => saida.copy(peca.position), item: () => saida.copy(esteira[0].position) }[nome];
      if (!o || !(nome === 'item' ? grupos.caixa : nome === 'maquina' ? grupos.frios : grupos.padaria).visible) return false;
      o(); return true;
    },
    descarta() { for (const k in grupos) cena3.remove(grupos[k]); },
  };
}
