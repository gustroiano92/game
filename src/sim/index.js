// Entrada pública da simulação (ARQUITETURA 6.1). Sem Three, sem DOM, sem relógio: só passos de 1/30 s.
/** @import {CfgSim, Sim} from '../contratos/tipos.js' */
import * as regras from './regras/index.js';
import { montaSim } from './mundo.js';

export { PASSO } from './mundo.js';
/** @param {CfgSim} cfg @returns {Sim} */
export const criaSim = cfg => montaSim(cfg, regras);
