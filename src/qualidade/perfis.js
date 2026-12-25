// Níveis de qualidade (ARQUITETURA 19.1) e a escada de degraus do ajuste automático (19.3).
/** @import {PerfilQualidade, Nivel} from '../contratos/tipos.js' */

/** @type {Record<Nivel, PerfilQualidade>} */
export const PERFIS = {
  A: { nivel: 'A', alvo: 60, densidade: 2,   mapaSombra: true,  lodLonge: 1, maxLod0: 4, cadencia: { foco: 60, meio: 60, longe: 30 }, posesCompartilhadas: false, molas: 'sim',  textura: 2048, particulas: 300 },
  M: { nivel: 'M', alvo: 60, densidade: 1.5, mapaSombra: false, lodLonge: 2, maxLod0: 3, cadencia: { foco: 60, meio: 30, longe: 20 }, posesCompartilhadas: false, molas: 'foco', textura: 2048, particulas: 150 },
  B: { nivel: 'B', alvo: 30, densidade: 1.1, mapaSombra: false, lodLonge: 2, maxLod0: 2, cadencia: { foco: 30, meio: 15, longe: 10 }, posesCompartilhadas: true,  molas: 'nao',  textura: 1024, particulas: 60 },
};

/** De cima para baixo: densidade em passos de 0,25, depois o mapa de sombra, depois LOD e cadência, por fim 30 qps.
 * @type {PerfilQualidade[]} */
export const DEGRAUS = [
  PERFIS.A,
  { ...PERFIS.A, densidade: 1.75 },
  { ...PERFIS.A, densidade: 1.5 },
  { ...PERFIS.A, densidade: 1.5, mapaSombra: false },
  PERFIS.M,
  { ...PERFIS.M, densidade: 1.25 },
  { ...PERFIS.B, densidade: 1.1, alvo: 60 },
  PERFIS.B,
];
/** Degrau em que cada nível começa. @type {Record<Nivel, number>} */
export const COMECO = { A: 0, M: 4, B: 7 };
