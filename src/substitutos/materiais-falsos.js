/** @import {FabricaMaterial} from '../contratos/tipos.js' */
import * as THREE from 'three';

const guarda = new Map();
/** Lambert chapado com meia luz própria; o material de verdade é do A3. opcoes: cor, mapa, porVertice.
 * @type {FabricaMaterial} */
export function material(familia, opcoes = {}) {
  const chave = familia + JSON.stringify({ ...opcoes, mapa: opcoes.mapa ? opcoes.mapa.uuid : 0 });
  let m = guarda.get(chave);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color: opcoes.cor ?? '#ffffff', map: opcoes.mapa || null, vertexColors: !!opcoes.porVertice });
    if (familia === 'aceso') { m.emissive.set(opcoes.cor ?? '#ffffff'); m.emissiveIntensity = .8; }
    if (familia === 'vidro') { m.transparent = true; m.opacity = .25; }
    guarda.set(chave, m);
  }
  return m;
}
