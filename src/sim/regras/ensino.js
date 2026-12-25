// Ajuda só para quem travou (GDD 16): 4 s olha, 8 s convida, 12 s a mão mostra. Gesto já feito 2 vezes não se ensina mais.
/** @import {M} from './ponte.js' */
import { VAOS } from '../../contratos/produtos.js';
import { POSTOS } from './embalo.js';
import { humorVitoria } from './caixa.js';

const DO_COMANDO = { 'pao.inclina': 'segurar', 'pao.pronto': 'saquinho', 'frios.passada': 'vaivem', 'frios.peca': 'mortadela', 'caixa.passa': 'passar', 'caixa.moeda': 'troco', ajuda: 'ajudar', puxa: 'puxar', forno: 'forno', corrente: 'corrente', latinha: 'latinha', quadro: 'quadro', gustavo: 'repor', geladeira: 'geladeira', picole: 'picole' };
const PASSOS = /** @type {const} */ (['olha', 'convida', 'mostra']);

/** O que ajudaria agora: [gesto, alvo]. Quem esconde algo nunca aparece aqui. @param {M} m @returns {[string,string]|null} */
function situacao(m) {
  const e = m.e, o = m.olho, sabe = g => (m.r.ensino.vezes[g] || 0) >= m.P.ensino.basta;
  /** @type {[string,string][]} */ const lista = [];
  if (e.fase === 'FECHAR') return ['fechar', 'porta.alca'];
  if (e.fase !== 'LOJA' && e.fase !== 'ULTIMOS') return null;
  const pao = /** @type {any} */ (e.postos.padaria.obra), frios = /** @type {any} */ (e.postos.frios.obra);
  const servindo = q => e.postos[q].cliente && (e.postos[q].fase === 'AUTO' || e.postos[q].fase === 'NA_MAO');
  if (o.modo === 'POSTO' && o.posto) {
    if (o.posto === 'padaria' && servindo('padaria')) { const i = pao.prontos.indexOf(pao.pedido); if (i >= 0) lista.push(['saquinho', 'saquinho:' + i]); lista.push(['segurar', 'posto:padaria']); }
    else if (o.posto === 'frios' && servindo('frios')) lista.push(frios.peca ? ['vaivem', 'posto:frios'] : ['mortadela', 'mortadela']);
    else if (servindo(o.posto)) { const c = /** @type {any} */ (e.postos[o.posto].obra); if (c.pagamento && c.pagamento.falta) lista.push(['troco', 'moeda:1']); else if (c.atual) lista.push(['passar', 'item:' + c.atual]); }
    else if (POSTOS.some(q => q !== o.posto && e.postos[q].cliente)) lista.push(['espelho', 'espelho']);
    if (o.posto === 'caixa1' && humorVitoria(m) === 'cansada') lista.push(['latinha', 'latinha']);
  } else if (o.modo === 'PERTO') { const p = o.pessoa && m.pessoa(o.pessoa); if (p && p.perdida) lista.push(['ajudar', 'pessoa:' + p.id]); }
  else if (o.modo === 'GERAL') {
    if (e.porta.alca) lista.push(['alca', 'porta.alca']);
    if (e.luz.apagao) lista.push(['quadro', 'quadro']);
    if (pao.forno === 'DOURADO') lista.push(['forno', 'forno']);
    const perdida = m.gente.find(p => p.perdida); if (perdida) lista.push(['tocarPessoa', 'pessoa:' + perdida.id]);
    const q = POSTOS.find(x => servindo(x)); if (q) lista.push(['tocarPosto', 'posto:' + q]);
    const vao = VAOS.find(v => e.vaos[v].n === 0); if (vao) lista.push(['repor', 'vao:' + vao]);
    const g = e.geladeiras.findIndex((aberta, i) => aberta && m.t - e.geladeirasDesde[i] > m.P.luz.embaca); if (g >= 0) lista.push(['geladeira', 'geladeira:' + g]);
    if (e.postos.caixa2.liberado && e.postos.caixa2.fase === 'FECHADO' && e.postos.caixa1.fila.length === 2) lista.push(['corrente', 'corrente']);
  }
  return lista.find(([g]) => !sabe(g)) || null;
}
/** Fez um gesto: conta e zera a espera. @param {M} m @param {string} gesto */
function fez(m, gesto) { const v = m.r.ensino.vezes; v[gesto] = Math.min(9, (v[gesto] || 0) + 1); m.r.ensino.parado = m.t; m.r.ensino.passo = 0; }

export const ensino = {
  nome: 'ensino',
  /** @param {M} m */
  inicia(m) { m.r.ensino = { vezes: { ...m.cfg.perfil.ensinado }, gesto: null, parado: 0, passo: 0, modo: 'GERAL', inclinou: false }; },
  /** @param {M} m */
  passo(m) {
    const r = m.r.ensino, P = m.P.ensino;
    if (m.e.modo === 'livia' || m.tick % 6) return;
    if (m.olho.modo !== r.modo) {
      if (!m.olho.emViagem) { const antes = r.modo; r.modo = m.olho.modo; fez(m, m.olho.modo === 'POSTO' ? 'tocarPosto' : m.olho.modo === 'PERTO' ? 'tocarPessoa' : antes === 'POSTO' && m.olho.modo === 'GERAL' ? 'espelho' : 'ver'); }
      return;
    }
    const s = situacao(m), g = s && s[0];
    if (g !== r.gesto) { r.gesto = g; r.parado = m.t; r.passo = 0; }
    if (!s || r.passo > 2 || m.t - r.parado < [P.olha, P.convida, P.mostra][r.passo]) return;
    m.emite('ensino', { gesto: s[0], passo: PASSOS[r.passo], alvo: s[1] }); r.passo++;
  },
  /** Só observa; quem trata é a regra certa. @param {M} m @param {any} c */
  comando(m, c) {
    if (c.c === 'ensinou') { fez(m, c.gesto); return true; }
    const r = m.r.ensino, g = c.c === 'porta' ? c.palmos ? 'alca' : null : DO_COMANDO[c.c];
    if (!g) return false;
    if (c.c === 'pao.inclina') { const antes = r.inclinou; r.inclinou = c.v > 0; if (antes || !r.inclinou) { r.parado = m.t; return false; } }
    fez(m, g);
    return false;
  },
};
