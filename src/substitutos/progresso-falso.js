/** @import {Salvo, ResultadoDia, Perfil} from '../contratos/tipos.js' */

/** Soma o dia ao salvamento, sem as regras de vínculo e lembrança (A2). @param {Salvo} s @param {ResultadoDia} r @returns {Salvo} */
export function aplicaResultado(s, r) {
  const n = structuredClone(s);
  if (r.modo !== 'normal') return n;
  if (!r.completo) { n.fechouCedoSeguidos++; n.cofrinho += r.venda; return n; }
  n.dias[r.dia] = { carimbo: r.carimbo, venda: r.venda };
  n.recorde = Math.max(n.recorde, r.venda); n.cofrinho += r.venda; n.fechouCedoSeguidos = 0; n.ar = r.arAmanha; n.ultimasFaiscas = r.faiscas;
  for (const f of r.fregueses) {
    const x = n.fregueses[f.fregues] || (n.fregueses[f.fregues] = { v: 0, visitas: 0, seguidos: 0, volta: 0, lembra: [], sabe: [], presente: false });
    x.v = f.depois; x.visitas++; x.lembra = f.lembra;
  }
  n.dia = Math.max(n.dia, r.dia + 1);
  return n;
}
/** @param {Salvo} s @returns {Perfil} */
export const perfilDe = s => structuredClone({
  fregueses: s.fregueses, partidas: s.partidas, ar: s.ar, ultimasFaiscas: s.ultimasFaiscas, fechouCedoSeguidos: s.fechouCedoSeguidos, ensinado: s.ensinado,
  presentes: Object.keys(s.fregueses).map(Number).filter(n => n <= 8 && s.fregueses[n].presente),
});
