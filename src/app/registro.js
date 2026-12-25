// Liga as peças. Importa sempre os caminhos definitivos; ?falso=cena,gente troca pelo substituto, para isolar defeito.
// Enquanto o dono não entrega, o próprio caminho definitivo reexporta o substituto.
import * as sim from '../sim/index.js';
import * as robos from '../sim/regras/robos.js';
import * as progresso from '../sim/regras/progresso.js';
import * as cena from '../cena/index.js';
import * as materiais from '../cena/materiais.js';
import * as montador from '../gente/corpos/montador.js';
import * as gente from '../gente/index.js';
import * as camera from '../camera/index.js';
import * as alvos from '../entrada/alvos.js';
import * as entrada from '../entrada/index.js';
import * as postos from '../postos/index.js';
import * as ui from '../ui/index.js';
import * as som from '../som/index.js';
import * as fala from '../som/fala.js';
import * as salvar from '../salvar/index.js';
import * as falsos from '../substitutos/index.js';

/** Nomes que valem em ?falso=. 'tudo' troca todos. */
const FALSOS = __FALSOS__ ? falsos : null;
const pedidos = FALSOS ? (new URLSearchParams(location.search).get('falso') || '').split(',') : [];
/** @template T @param {string} nome @param {T} definitivo @returns {T} */
const escolhe = (nome, definitivo) => FALSOS && (pedidos.includes(nome) || pedidos.includes('tudo')) ? FALSOS[nome] : definitivo;

export const PASSO = sim.PASSO;
export const { criaSim } = escolhe('sim', sim);
export const { criaRobo } = escolhe('robos', robos);
export const { aplicaResultado, perfilDe } = escolhe('progresso', progresso);
export const { criaCena } = escolhe('cena', cena);
export const { material } = escolhe('materiais', materiais);
export const { criaMontador } = escolhe('montador', montador);
export const { criaGente } = escolhe('gente', gente);
export const { criaCamera } = escolhe('camera', camera);
export const { criaAlvos } = escolhe('alvos', alvos);
export const { criaEntrada } = escolhe('entrada', entrada);
export const { criaPostos } = escolhe('postos', postos);
export const { criaUi } = escolhe('ui', ui);
export const { criaSom } = escolhe('som', som);
export const { criaFala } = escolhe('fala', fala);
export const { criaSalvar } = escolhe('salvar', salvar);
