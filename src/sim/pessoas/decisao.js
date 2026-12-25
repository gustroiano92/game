// O que a pessoa quer agora (GDD 8.4): próximo desejo, qual caixa, com quem para para conversar.
/** @import {Mundo, PessoaInterna, Posto} from '../../contratos/tipos.js' */
import { VAGAS } from '../../contratos/planta.js';
import { PRODUTOS } from '../../contratos/produtos.js';
import { FREGUESES } from '../../contratos/fregueses.js';
import { LUGARES } from '../nav/filas.js';
import { livre, muda } from './estados.js';

const DE_POSTO = { pao: 'padaria', frios: 'frios' };
/** @param {string} item @returns {Posto|null} */
export const postoDe = item => DE_POSTO[item] || null;

/** Quem está indo para a fila, ainda fora dela. @param {Mundo} m @param {Posto} posto @param {PessoaInterna} [menos] */
export function aCaminho(m, posto, menos) { let n = 0; for (const p of m.gente) if (p !== menos && p.estado === 'FILA' && p.filaAlvo === posto && !p.fila) n++; return n; }

/** Nota de um desejo; 0 = agora não dá. @param {Mundo} m @param {PessoaInterna} p @param {any} i */
export function nota(m, p, i) {
  const posto = postoDe(i.item);
  let onde, gente = 0, vontade = i.costume ? 1.5 : 1;
  if (posto) {
    const l = m.nav.filas.ids(posto), n = l.length + aCaminho(m, posto, p);
    if (n >= LUGARES || !m.e.postos[posto].liberado) return 0;
    if (p.lembra.filaDesistida.includes(posto)) { if (n > 2) return 0; p.lembra.filaDesistida.splice(p.lembra.filaDesistida.indexOf(posto), 1); }
    if (i.item === 'pao' && m.e.cheiro) vontade = m.P.cheiro ? m.P.cheiro.peso : 1.6;
    onde = m.nav.filas.ponto(posto, n); gente = n;
  } else {
    onde = VAGAS[i.item];
    if (!livre(m, i.item, p)) return 0;
    if (p.menorFila) vontade *= .9;
  }
  return vontade / (1 + .12 * /** @type {any} */ (m.nav).distancia(p, onde) + .25 * gente);
}

/** Sorteia o próximo desejo pela nota ao quadrado. null = nenhum livre agora. @param {Mundo} m @param {PessoaInterna} p @returns {any|null} */
export function proximoDesejo(m, p) {
  const faltam = p.lista.filter(i => !i.feito);
  if (!faltam.length) return null;
  const vai = faltam.find(i => i.primeiro && nota(m, p, i) > 0);
  if (vai) return vai;
  let soma = 0; const notas = faltam.map(i => { const v = nota(m, p, i); soma += v; return v * v; });
  if (!soma) return null;
  return m.rng.decisao.peso(faltam, i => notas[faltam.indexOf(i)]);
}

/** A fila de caixa com menor espera estimada. @param {any} m @param {PessoaInterna} [p] @returns {Posto|null} null = as duas cheias */
export function melhorCaixa(m, p) {
  const C = m.regras.caixa, g = /** @type {Posto[]} */ (['caixa1', 'caixa2']); let melhor = null, menor = Infinity;
  for (const q of g) {
    if (q === 'caixa2' && !(C.aberto ? C.aberto(m, q) : m.e.postos.caixa2.fase !== 'FECHADO')) continue;
    const n = m.nav.filas.ids(q).length + aCaminho(m, q, p); if (n >= LUGARES) continue;
    const s = (C.espera ? C.espera(m, q) : n * 8) + aCaminho(m, q, p) * 8 + (p ? m.nav.distancia(p, m.nav.filas.ponto(q, n)) * .3 : 0);
    if (s < menor) { menor = s; melhor = q; }
  }
  return melhor;
}

const PODE_CONVERSAR = ['ANDA', 'EXAMINA'];
const CORREDOR = ['C1', 'C2', 'C3', 'C4'];
/** Dois que se cruzam a menos de 1,2 m, um deles passeador: 35% (conhecidos, 80%), uma conversa por corredor. @param {any} m @param {PessoaInterna} p @returns {boolean} */
export function talvezConverse(m, p) {
  if (!PODE_CONVERSAR.includes(p.estado) || p.humor < 45 || p.gesto || p.escondeu || p.abrigo || p.pedidao || p.recuo || m.ultimaChamada) return false;
  for (const q of m.gente) {
    if (q === p || q.tipo !== 'cliente' || !PODE_CONVERSAR.includes(q.estado) || q.humor < 45 || q.gesto || q.escondeu || q.recuo || q.pedidao) continue;
    const dx = q.x - p.x, dz = q.z - p.z; if (dx * dx + dz * dz > 1.44) continue;
    const conhecidos = !!(p.fregues && q.fregues && FREGUESES[p.fregues].conversa.includes(q.fregues));
    if (!conhecidos && p.jeito !== 'passeador' && q.jeito !== 'passeador' || p.jeito === 'direto' && !conhecidos || q.jeito === 'direto' && !conhecidos) continue;
    const par = p.id < q.id ? p.id + q.id : q.id + p.id; if (m.jaConversou[par]) continue;
    if (!CORREDOR.includes(p.zona) || p.zona !== q.zona || !m.nav.ve(p, q) || m.gente.some(o => o.estado === 'CONVERSA' && o.zona === p.zona)) continue;
    m.jaConversou[par] = true;
    if (!m.rng.decisao.chance(conhecidos ? m.P.conversaConhecidos : m.P.conversa)) continue;
    const dur = m.rng.decisao.entre(5, 9);
    muda(m, p, 'CONVERSA', { com: q.id, dur }); muda(m, q, 'CONVERSA', { com: p.id, dur });
    m.emite('pessoa.conversa', { a: p.id, b: q.id, liga: true, x: p.x, z: p.z });
    return true;
  }
  return false;
}
/** Quanto a pessoa ainda espera pôr na cestinha. @param {PessoaInterna} p */
export const quantosLeva = p => p.lista.filter(i => !i.feito).length;
/** @param {string} item */
export const baixo = item => ['garrafa', 'arroz', 'congelado', 'ovos', 'leite'].includes(item);
export const daRoupa = item => !!PRODUTOS[item] && PRODUTOS[item].roupa;
