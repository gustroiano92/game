// Porta de entrada das regras: tudo o que src/sim/ usa vem daqui (ver ponte.js).
/** @import {M} from './ponte.js' */
/** @import {NomeProvoca} from '../../contratos/tipos.js' */
import { PARAMETROS } from './parametros.js';
import { diretor, acende, fechaCedo } from './diretor.js';
import { freguesia } from './freguesia.js';
import { estoque } from './estoque.js';
import { correntes, suja, apaga } from './correntes.js';
import { forno } from './forno.js';
import { padaria } from './padaria.js';
import { frios } from './frios.js';
import { caixa } from './caixa.js';
import { embalo, canta, POSTOS } from './embalo.js';
import { furto, lugarDe } from './furto.js';
import { porta } from './porta.js';
import { economia, resultadoDia } from './economia.js';
import { ensino } from './ensino.js';
import { livia } from './livia.js';
import { esperaDoDia, venceOrdens, recusa } from './postos.js';
import { muda } from './ponte.js';

export { PARAMETROS, diretor, freguesia, estoque, correntes, forno, padaria, frios, caixa, embalo, furto, porta, economia, ensino, livia, resultadoDia };
export { hora, ar } from './diretor.js';

const ANTES = [diretor, freguesia, estoque, correntes, forno, padaria, frios, caixa, embalo, livia], DEPOIS = [furto, porta, economia, ensino];
/** Os postos nascem antes do diretor, que põe gente na rua. */
const NASCEM = [economia, porta, freguesia, estoque, correntes, forno, padaria, frios, caixa, embalo, furto, ensino, diretor, livia];
const COMANDOS = [ensino, padaria, frios, caixa, forno, correntes, estoque, furto, porta, livia];
/** Do A1: não recuso. */
const DELES = ['camera', 'gustavo', 'livia.abraca', 'ajuda'];

/** @param {M} m */
export function iniciaRegras(m) {
  const dia = m.e.dia;
  m.P = { ...PARAMETROS }; m.ordens = {}; m.barulhos = []; m.e.postos = /** @type {any} */ ({});
  m.r = {
    conta: { cravou: 0, bom: 0, passou: 0, auto: 0, cantou: 0, faltou: 0, douradas: 0, apagoes: 0, escorregoes: 0, furtos: 0, escapou: 0, puxoes: 0, inocentes: 0, resolvidos: 0, encarados: 0,
      chegaram: 0, entraram: 0, cargaVezes: 0, cargaAlta: 0, cargaSoma: 0, atendidos: { padaria: 0, frios: 0, caixa1: 0, caixa2: 0 } },
    trabalho: {}, arAmanha: null,
  };
  for (const q of POSTOS) m.r.trabalho[q] = { auto: 0, tocou: 0, solta: 0, fimEm: 0, serve: null, olhado: 0, livreDesde: 0, espera: null };
  for (const r of NASCEM) r.inicia(m);
  const doDia = esperaDoDia(m);
  m.P.espera = n => n === dia ? doDia : PARAMETROS.espera(n);
}
/** @param {M} m @param {number} dt */
export function passoAntes(m, dt) { for (const r of ANTES) r.passo(m, dt); }
/** @param {M} m @param {number} dt */
export function passoDepois(m, dt) { for (const r of DEPOIS) r.passo(m, dt); venceOrdens(m); }
/** Mandar todos os comandos por aqui: o ensino também observa os do A1. @param {M} m @param {any} c @returns {boolean} */
export function comandoRegras(m, c) {
  if (m.e.modo === 'livia' && !['porta', 'livia.toque', 'livia.segura', 'geladeira', 'camera'].includes(c.c)) return recusa(m, c.c, 'modo da Lívia');
  for (const r of COMANDOS) if (r.comando(m, c)) return true;
  if (DELES.includes(c.c)) return false;
  return recusa(m, c.c, 'agora não');
}

/** Para testes e capturas. false = não deu agora. @param {M} m @param {NomeProvoca} nome @returns {boolean} */
export function provoca(m, nome) {
  if (m.e.fase !== 'LOJA' && m.e.fase !== 'ULTIMOS') return false;
  const livre = m.gente.filter(p => p.tipo === 'cliente' && !p.visita && !p.saiu && !p.escondeu && !p.escondendo && p.z > 5.4 && p.z < 12.6 && ['ANDA', 'EXAMINA', 'DECIDE', 'RONDA'].includes(p.estado));
  switch (nome) {
    case 'furto': {
      const ROUPA = ['biscoito', 'chocolate', 'cafe', 'lata', 'xampu'], p = livre.find(q => ROUPA.includes(q.vaga || '')) || livre[0];
      if (!p) return false;
      const vao = p.vaga && ROUPA.includes(p.vaga) ? p.vaga : { C1: 'lata', C2: 'biscoito', C3: 'chocolate', C4: 'cafe' }[p.zona] || 'chocolate';
      p.motivo = p.motivo || 'hesitante'; muda(m, p, 'ESCONDE', { vao, tira: true });
      return true;
    }
    case 'inocente': { const p = livre.find(q => !q.presos.length); if (!p) return false; p.pertences = ['celular']; lugarDe(m, p); muda(m, p, 'GUARDA'); return true; }
    case 'apagao': apaga(m); return true;
    case 'poca': return suja(m, 'poca', 6.9, 3.4) !== null;
    case 'correria': if (m.e.correria.canta) return false; canta(m); return true;
    case 'porta0': fechaCedo(m); return true;
    default: return acende(m, nome);
  }
}
