// O humor com o tempo (GDD 8.5): fila, perdido, contágio, Correria, e como a impaciência aparece no corpo. Um segundo por vez, em rodízio.
/** @import {Mundo, PessoaInterna} from '../../contratos/tipos.js' */
import { G } from './numeros.js';
import { humor, muda, gesto, faz, olhandoPosto } from './estados.js';

const PODE_DESISTIR = ['DECIDE', 'ESPERA', 'ANDA', 'EXAMINA', 'PROCURA', 'FILA', 'ATENDIDO', 'RONDA'];

/** @param {any} m @param {any} p */
function desgaste(m, p) {
  const P = m.P, porS = P.espera(m.e.dia) * p.k;
  switch (p.estado) {
    case 'FILA': return p.fila ? porS * (olhandoPosto(m, p.fila.posto) ? P.esperaNoPosto : 1) : 0;
    case 'ATENDIDO': return porS * P.esperaAtendido * (p.fila && olhandoPosto(m, p.fila.posto) ? P.esperaNoPosto : 1);
    case 'ESPERA': return porS * G.espera.custa;
    case 'PROCURA': return p.perdida ? G.procura.custa : 0;
  }
  return 0;
}
/** Impaciência no corpo: nunca há barra. @param {any} m @param {any} p */
function mostra(m, p) {
  if (!p.parado || p.gesto || m.ordens[p.id] || p.estado !== 'FILA' && p.estado !== 'ATENDIDO' && p.estado !== 'ESPERA') { if (p.humor >= 35 && p.fazendo && p.fazendo.acao === 'cruzaBraco') p.fazendo = null; return; }
  if (p.humor < 35) {
    if (!p.fazendo) faz(m, p, 'cruzaBraco');
    if (m.t < p.bufaEm) return;
    p.bufaEm = m.t + 4; p.bufou = (p.bufou || 0) + 1;
    gesto(m, p, p.bufou % 3 ? 'bufa' : 'viraPorta', 0, { trava: false }); m.emite('pessoa.bufou', { id: p.id, x: p.x, z: p.z });
  } else if (p.humor < 50) {
    if (p.fazendo && p.fazendo.acao === 'cruzaBraco') p.fazendo = null;
    if (m.t < p.bufaEm) return;
    p.bufaEm = m.t + m.rng.decisao.entre(5, 8); gesto(m, p, m.rng.decisao.chance(.5) ? 'trocaPe' : 'relogio', 0, { trava: false });
  } else if (p.fazendo && p.fazendo.acao === 'cruzaBraco') p.fazendo = null;
}
/** Os vizinhos sentem quem sai. @param {any} m @param {any} p @param {number} quanto @param {string} causa */
export function vizinhos(m, p, quanto, causa) {
  for (const q of m.gente) { if (q === p || q.tipo !== 'cliente' || q.visita || q.z < 0) continue; const dx = q.x - p.x, dz = q.z - p.z; if (dx * dx + dz * dz <= G.humor.perto * G.humor.perto) humor(m, q, quanto, causa); }
}
/** @param {any} m */
export function passoHumor(m) {
  if (m.e.modo === 'livia') return;
  const P = m.P, o = m.olho, alvo = o.modo === 'PERTO' && !o.emViagem ? o.pessoa : null;
  if (m.encara.id !== alvo) { m.encara.id = alvo; m.encara.desde = m.t; }
  const raio = P.contagioRaio * P.contagioRaio;
  for (const p of m.gente) {
    if ((m.tick + p.n) % 30 || p.tipo !== 'cliente' || p.visita || p.saiu || p.z < 0) continue;
    let d = -desgaste(m, p); if (d) p.causaHumor = p.estado === 'PROCURA' ? 'perdida' : 'espera';
    if (m.e.correria.canta) d += P.correria.humor;
    if (alvo === p.id && !p.escondeu && m.t - m.encara.desde > G.humor.encara && m.t > (p.ajudaEm || 0) - G.ajuda.cada + G.humor.encara) d -= G.humor.encaraCusta;
    if (!p.parado && !p.fixo && m.t - p.refT > G.humor.passagemEm && m.t > p.passagemEm && !p.fila) { p.passagemEm = m.t + G.humor.passagemCada; d += G.humor.passagem; }
    let soma = 0, n = 0;
    for (const q of m.gente) { if (q === p || q.tipo !== 'cliente' || q.visita || q.z < 0) continue; const dx = q.x - p.x, dz = q.z - p.z; if (dx * dx + dz * dz <= raio) { soma += q.humor; n++; } }
    if (n) d += (soma / n - p.humor) * P.contagio;
    humor(m, p, d);
    if (p.humor <= P.desiste && !p.humorPreso && !p.escondeu && !p.pagou && PODE_DESISTIR.includes(p.estado) && !(p.gesto && p.gesto.trava)
      && !(p.estado === 'ATENDIDO' && m.e.postos[p.fila.posto].fase === 'FECHO')) { muda(m, p, 'DESISTE', { motivo: 'espera' }); continue; }
    mostra(m, p);
  }
}
