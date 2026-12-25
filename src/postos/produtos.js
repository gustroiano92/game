// Produtos na mão do jogador: os da loja quando já chegaram; antes disso, embalagens simples nas cores de cada marca.
/** @import {Kit} from './kit.js' */
/** @import {Recursos} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PRODUTOS } from '../contratos/produtos.js';
import { LETRA, criaTela } from './kit.js';

/** [fundo, letra, nome curto, faixa] */
const MARCA = {
  lata: ['#C9152B', '#fff6d8', 'Bolhinha', '#8f0d1e'], garrafa: ['#0D8A4C', '#ffffff', 'Bolhinha', '#07552f'], suco: ['#F58A1F', '#ffffff', 'Pomar', '#c9620a'], arroz: ['#F7F2E4', '#D8232A', 'Panela', '#e7d9a8'], leite: ['#F4F8FB', '#1A6FC4', 'Bezerro', '#9fd3f5'],
  biscoito: ['#FFB400', '#ffffff', 'Nhac', '#ff8a00'], salgadinho: ['#6A2FC9', '#D8FF3E', 'Crocodito', '#4b1c9a'], chocolate: ['#4A1F12', '#FFCF6B', 'Lelé', '#33140b'], cafe: ['#7A1220', '#FFD98A', 'Zé', '#4e0912'], sabao: ['#1FA6D9', '#ffffff', 'Espuma', '#157fa8'],
  xampu: ['#B24BC9', '#ffffff', 'Cacho', '#8a33a0'], congelado: ['#0B4F8A', '#ffffff', 'Gelou!', '#3f8fcb'], ovos: ['#B9A58C', '#7a1220', 'Cocó', '#a08b70'], picole: ['#FF8FB8', '#ffffff', 'Picolé', '#ff5f98'],
};
const ROLICO = { lata: 1, garrafa: 1, suco: 0, xampu: 0 };

/** @param {{kit:Kit, recursos:Recursos}} cfg */
export function criaProdutos({ kit, recursos }) {
  /** @type {Map<string, THREE.Object3D>} */ const moldes = new Map();
  /** @type {THREE.Object3D|null} */ let daLoja = null;
  if (recursos.tem('cena/produtos.glb')) recursos.pega('cena/produtos.glb').then(g => { daLoja = g.scene; moldes.clear(); }, () => {});

  function molde(item) {
    let m = moldes.get(item); if (m) return m;
    m = new THREE.Group();
    const [l, a, p] = PRODUTOS[item] ? PRODUTOS[item].tamanho : [.1, .1, .1];
    if (item === 'pao') { m.add(kit.peca('saco_pronto')); m.children[0].scale.setScalar(.85); } else if (item === 'frios') { const f = kit.peca('papel'); kit.morfa(f, 'dobra', 1); f.scale.setScalar(1.05); m.add(f); } else {
      const M = MARCA[item] || ['#cccccc', '#ffffff', '', '#999999'];
      const t = criaTela(256, 256, (c, L, A) => {
        c.fillStyle = M[0]; c.fillRect(0, 0, L, A); c.fillStyle = M[3]; c.beginPath(); c.moveTo(0, A * .68); c.quadraticCurveTo(L * .3, A * .56, L * .55, A * .68); c.quadraticCurveTo(L * .8, A * .8, L, A * .66); c.lineTo(L, A); c.lineTo(0, A); c.fill();
        c.textAlign = 'center'; c.textBaseline = 'middle'; let px = 96; c.font = LETRA(px); while (c.measureText(M[2]).width > L * .86) c.font = LETRA(px -= 4);
        c.translate(L / 2, A * .42); c.rotate(-.08); c.lineWidth = px * .14; c.lineJoin = 'round'; c.strokeStyle = M[3]; c.strokeText(M[2], 0, 0); c.fillStyle = M[1]; c.fillText(M[2], 0, 0);
      });
      t.mapa.flipY = true; t.mostra(item);
      const g = ROLICO[item] ? new THREE.CylinderGeometry(l / 2, l / 2, a, 28, 1).rotateY(Math.PI) : new RoundedBoxGeometry(l, a, p, 3, Math.min(l, a, p) * .22);
      m.add(new THREE.Mesh(g.translate(0, a / 2, 0), kit.material('produto', { mapa: t.mapa, rug: .38 })));
    }
    moldes.set(item, m); return m;
  }
  return {
    /** Objeto novo, em pé na origem. @param {string} item */
    faz(item) {
      const no = daLoja && daLoja.getObjectByName('pr_' + item);
      if (!no) return molde(item).clone();
      const g = new THREE.Group(), c = no.clone(); c.position.set(0, 0, 0); g.add(c); return g;
    },
    get chegou() { return !!daLoja; },
  };
}
