// Gerado por tools/blender/clipes/faz.py: não edite. Metros andados por ciclo (dois passos) na perna de referência, medidos no clipe, e a velocidade natural dele.
/** @type {Record<string, {passada:number, vel:number}>} */
export const PASSADAS = {
  andar: { passada: 1.3345, vel: 1.335 },
  andarLeve: { passada: 1.5600, vel: 1.733 },
  andarPesado: { passada: 1.1477, vel: 1.043 },
  andarIdoso: { passada: 0.8367, vel: 0.644 },
  correr: { passada: 2.4453, vel: 3.493 },
  correM: { passada: 2.2273, vel: 4.050 },
  passaDeLado: { passada: 0.5000, vel: 0.500 },
};
/** Segunda dobra dos dedos a partir da primeira: eixo no corpo em repouso, e graus = a + b * graus da primeira. */
export const DOBRA = {
  dedos_L: { eixo: [0.0, -0.0, -1.0], a: 0.4865, b: 1.1892 },
  dedos_R: { eixo: [0.0, 0.0, 1.0], a: 0.4865, b: 1.1892 },
  indicador_L: { eixo: [0.0, -0.0, -1.0], a: 0.4865, b: 1.1892 },
  indicador_R: { eixo: [0.0, 0.0, 1.0], a: 0.4865, b: 1.1892 },
  polegar_L: { eixo: [0.65323, -0.356, -0.66824], a: 1.4783, b: 1.1304 },
  polegar_R: { eixo: [0.65323, 0.356, 0.66824], a: 1.4783, b: 1.1304 },
};
