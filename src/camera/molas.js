// Molas da câmera e dos objetos do primeiro plano. Integração em fatias curtas: igual em 30, 60 ou 120 quadros.

/** @typedef {{x:number, v:number}} Mola */
/** @param {number} [x] @returns {Mola} */
export const mola = (x = 0) => ({ x, v: 0 });

const FATIA = 1 / 120;
/** @param {Mola} m @param {number} alvo @param {number} hz oscilações por segundo se não houvesse freio
 * @param {number} freio 1 = chega sem passar; abaixo disso, balança @param {number} dt */
export function puxa(m, alvo, hz, freio, dt) {
  const w = hz * 6.283185307, k = w * w, c = 2 * freio * w;
  for (let resta = Math.min(dt, .1); resta > 1e-6; resta -= FATIA) {
    const h = resta < FATIA ? resta : FATIA;
    m.v += (k * (alvo - m.x) - c * m.v) * h;
    m.x += m.v * h;
  }
  return m.x;
}
