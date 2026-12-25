// "Posso ajudar?" (GDD 7): um toque só, e a resposta conta quem é a pessoa.
import { dist } from '../../comum/mat.js';
import { muda, humor, fala, gesto } from './estados.js';
import { olhaPara } from './olhar.js';
import { G } from './numeros.js';

/** Quem fala: a funcionária livre mais perto; se não há, a mais perto. @param {any} m @param {any} p */
function quemFala(m, p) {
  let melhor = null, d0 = Infinity;
  for (const q of m.gente) {
    if (q.tipo !== 'equipe' || q.id === 'gustavo') continue;
    const e = m.e.postos[q.posto], d = dist(q.x - p.x, q.z - p.z) + (e.cliente || m.ordens[q.id] ? 40 : 0); if (d < d0) { d0 = d; melhor = q; }
  }
  return melhor;
}
/** @param {any} m @param {any} c @returns {string|null} por que não deu */
export function ajuda(m, c) {
  const p = m.pessoa(c.pessoa);
  if (!p || p.tipo !== 'cliente' || p.visita || p.saiu || p.z < 0) return 'ninguém ali';
  if (m.t < p.ajudaEm) return 'já perguntou';
  p.ajudaEm = m.t + G.ajuda.cada;
  const q = quemFala(m, p), olho = (a, b) => olhaPara(m, a, { tipo: 'pessoa', id: b.id }, 1.8, 'fala');
  fala(m, q, 'equipe.ajuda'); olho(q, p); olho(p, q);
  let resposta = m.regras.furto.ajuda(m, p);
  if (!resposta) {
    if (p.magoa && m.regras.freguesia.repara(m, p)) { resposta = 'magoa'; p.lembra.ajudadoPor = q.id; m.emite('pessoa.sorriu', { id: p.id }); }
    else if (p.estado === 'PROCURA') {
      const i = p.alvo; resposta = 'perdida'; fala(m, p, 'cliente.outroCorredor'); humor(m, p, G.ajuda.perdida, 'ajudada'); p.carinhos++; p.lembra.ajudadoPor = q.id; p.sabe[i.item] = true; i.primeiro = true;
      muda(m, p, 'DECIDE'); m.emite('pessoa.sorriu', { id: p.id });
    } else if (p.estado === 'CONVERSA') {
      const o = m.pessoa(p.com); resposta = 'conversa'; humor(m, p, G.ajuda.conversa, 'conversa'); if (o) humor(m, o, G.ajuda.conversa, 'conversa'); muda(m, p, 'DECIDE'); if (o && o.estado === 'CONVERSA') muda(m, o, 'DECIDE');
    } else if (p.abrigo && p.compraSePerguntar && p.estado === 'SAI_NEUTRO') {      // veio da chuva; perguntaram, comprou
      p.compraSePerguntar = false; p.abrigo = false; p.lista.push({ item: 'cafe' }); resposta = 'tranquila'; fala(m, p, 'cliente.olhando'); muda(m, p, 'DECIDE');
    } else if (p.jeito === 'direto' && p.estado !== 'ATENDIDO') { resposta = 'pressa'; fala(m, p, 'cliente.naoPrecisa'); humor(m, p, G.ajuda.pressa, 'pressa'); }
    else { resposta = 'tranquila'; fala(m, p, 'cliente.olhando'); if (!p.gesto && p.estado !== 'ATENDIDO') gesto(m, p, 'fala1', 0, { trava: false }); }
  }
  m.emite('pessoa.ajudada', { id: p.id, por: q.id, resposta, x: p.x, z: p.z });
  return null;
}
