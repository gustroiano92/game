// Lívia e Cecilia (GDD 10.6): alegria e risco no mesmo pacote. Não recebem ordens; seguem vontades, pela mesma malha de todo mundo.
/** @import {PessoaInterna} from '../../contratos/tipos.js' */
import { VAGAS, CALCADA } from '../../contratos/planta.js';
import { ELENCO } from '../../contratos/nomes.js';
import { dist, rumoDe } from '../../comum/mat.js';
import { registraEstado, muda, vaiPara, para, faz, gesto, humor, fala, reserva, livre, solta } from './estados.js';
import { novaPessoa, some } from './cliente.js';
import { olhaPara } from './olhar.js';
import { G } from './numeros.js';

/** @typedef {any} M */
/** @typedef {any} P */
const Q = G.meninas;
/** Até onde se corre: as pontas dos corredores e o miolo. */
const VOLTAS = [[1.35, 5.2], [3.7, 12.2], [5.9, 5.2], [7.9, 12.3], [3.68, 8.4], [5.88, 8.3], [7.92, 5], [1.35, 12.4], [7, 4.1]].map(([x, z]) => ({ x, z }));
/** @param {M} m @param {P} p @param {string} fez @param {string} [alvo] */
const conta = (m, p, fez, alvo) => m.emite('meninas', alvo ? { quem: p.id, fez, alvo, x: p.x, z: p.z } : { quem: p.id, fez, x: p.x, z: p.z });

/** Entram correndo da rua. @param {M} m */
export function chegam(m) {
  if (m.gente.some(p => p.tipo === 'menina')) return;
  const g = m.rng.eventos, lado = g.chance(.5) ? 1 : -1, fica = g.entre(Q.fica[0], Q.fica[1]);
  ['livia', 'cecilia'].forEach((id, i) => {
    const p = novaPessoa(m, { id, tipo: 'menina', altura: ELENCO[id].altura, x: lado < 0 ? CALCADA.x0 : CALCADA.x1, z: i ? -.35 : -.85, rumo: lado < 0 ? Math.PI / 2 : -Math.PI / 2,
      estado: 'MENINA', passo: Q.vel - .2 * i, prioridade: 2, vaoEmbora: m.t + 6 + fica, riEm: m.t + 5 + 6 * i, comoAparece: 'CORRE', vezEm: Infinity });
    vaiPara(m, p, { x: 6.4 + .9 * i, z: .9 }, { perto: .4, aoChegar: vontade });
  });
}
/** Escolhe o que fazer agora. @param {M} m @param {P} p */
function vontade(m, p) {
  solta(m, p); p.vezEm = m.t + 14; p.fazendo = p.maoR === 'picole' ? p.fazendo : null;
  if (m.t > p.vaoEmbora || m.ultimaChamada || m.e.fase !== 'LOJA' && m.e.fase !== 'ULTIMOS') { vaiEmbora(m, p); return; }
  const g = m.rng.eventos, dia = m.e.dia, livia = p.id === 'livia', sorvete = livia && !p.tomou && dia >= m.P.estoque.picoleDesde && livre(m, 'picole', p);
  const sobe = livia && !p.subiu && m.e.estoque.pilha >= m.P.chao.cai && !m.e.chao.some(c => c.tipo === 'caixas'), pao = !livia && !p.comeu && m.e.postos.padaria.obra.assadeira > 0;
  const quer = g.peso(['CORRE', 'SORVETE', 'SOBE', 'PEGA_PAO'], q => q === 'CORRE' ? 3 : q === 'SORVETE' ? sorvete ? 3 : 0 : q === 'SOBE' ? sobe ? 3 : 0 : pao ? 3 : 0);
  p.comoAparece = quer; VONTADES[quer](m, p);
}
/** @type {Record<string,(m:M,p:P)=>void>} */
const VONTADES = {
  CORRE(m, p) {
    const longe = VOLTAS.filter(v => dist(v.x - p.x, v.z - p.z) > 2.6);
    conta(m, p, 'corre');
    vaiPara(m, p, longe[m.rng.eventos.inteiro(longe.length)], { perto: .5, tolera: 1.5, aoChegar: () => gesto(m, p, 'pula', 0, { fim: vontade }) });
  },
  SORVETE(m, p) {
    reserva(m, 'picole', p); if (m.rng.eventos.chance(.6)) fala(m, p, 'livia.sorvete');
    vaiPara(m, p, 'picole', { aoChegar: () => gesto(m, p, 'pegaAlto', 1.1, { alvo: 'picole', contato: () => { p.maoR = 'picole'; p.tomou = true; conta(m, p, 'sorvete'); }, fim: () => {
      const g = m.rng.eventos;
      p.acabaEm = m.t + 12; p.pingaEm = g.chance(Q.pinga) ? m.t + g.entre(3, 8) : Infinity; faz(m, p, 'comePicole'); vontade(m, p);
    } }) });
  },
  SOBE(m, p) {
    vaiPara(m, p, { x: 8.03, z: 2.3 }, { rumo: Math.PI / 2, aoChegar: () => { p.subiu = true; conta(m, p, 'sobe'); gesto(m, p, 'sobe', 1.6, { fim: () => gesto(m, p, 'ri', Q.sobe - 1.6, { fim: () => { m.regras.correntes.derrubaPilha(m); vontade(m, p); } }) }); } });
  },
  PEGA_PAO(m, p) {
    vaiPara(m, p, { x: 6.35, z: 13.86 }, { rumo: 0, tolera: .9, aoChegar: () => { fala(m, p, 'cecilia.pao'); const r = m.pessoa('rachel'); gesto(m, p, 'pegaAlto', 1.1, { contato: () => { p.maoR = 'pao'; p.comeu = true; p.acabaEm = m.t + 12; conta(m, p, 'pegaPao'); }, fim: vontade }); if (r && !r.gesto) olhaPara(m, r, { tipo: 'pessoa', id: p.id }, 1.5, 'fala'); } });
  },
};
/** @param {M} m @param {P} p */
function vaiEmbora(m, p) {
  if (p.indo) return;
  p.indo = true; p.vezEm = Infinity; p.comoAparece = 'VAI_EMBORA'; conta(m, p, 'vaiEmbora');
  vaiPara(m, p, { x: p.id === 'livia' ? 6.6 : 7.3, z: CALCADA.meio }, { perto: .4, aoChegar: () => vaiPara(m, p, { x: CALCADA.x1 + .3, z: p.id === 'livia' ? -.35 : -.85 }, { perto: .3, tolera: .5, aoChegar: some }) });
}
registraEstado('MENINA', {
  visivelComo: (m, p) => p.comoAparece,
  passo(m, p) {
    if (p.maoR && m.t > (p.acabaEm || Infinity)) { p.maoR = null; p.fazendo = null; }
    if (m.t > (p.pingaEm || Infinity) && p.z > 1) { p.pingaEm = Infinity; m.regras.correntes.suja(m, 'poca', p.x, p.z); }
    if (p.vel > 1.4 && p.z > .5 && m.t > p.riEm && !p.gesto) { p.riEm = m.t + Q.cada + m.rng.eventos.entre(0, 5); gesto(m, p, 'ri', 0, { trava: false }); m.regras.correntes.barulho(m, p.x, p.z, m.P.barulho.gargalhada, 'gargalhada'); }
    if (p.abraca) { segueAbraco(m, p); return; }
    if ((m.tick + p.n) % 6) return;
    if (p.id === 'livia' && !p.apontou && !p.gesto) aponta(m, p);
    if (m.t > p.vezEm && !p.gesto) vontade(m, p);
  },
});
/** Fofoqueira, não radar: vale igual para o produto e para o celular. @param {M} m @param {P} p */
function aponta(m, p) {
  for (const q of m.gente) {
    if (q.estado !== 'ESCONDE' && q.estado !== 'GUARDA' || q.liviaViu || dist(q.x - p.x, q.z - p.z) > Q.raio || !m.nav.ve(p, q)) continue;
    q.liviaViu = true;
    if (!m.rng.eventos.chance(Q.aponta)) continue;
    p.apontou = true; p.rumoAlvo = rumoDe(p.x, p.z, q.x, q.z);
    gesto(m, p, 'aponta', Q.apontaDura, { alvo: q.id }); olhaPara(m, p, { tipo: 'pessoa', id: q.id }, 2, 'furto'); fala(m, p, 'livia.guardou'); conta(m, p, 'aponta', q.id);
    return;
  }
}
const ABRACAVEIS = ['FILA', 'ATENDIDO', 'ESPERA', 'PROCURA', 'EXAMINA', 'ANDA', 'DECIDE'];
/** Toque na Lívia: ela corre até quem está pior. @param {M} m @returns {string|null} por que não deu */
export function abraca(m) {
  const p = m.pessoa('livia');
  if (!p || p.estado !== 'MENINA' || p.indo || p.abraca || p.z < .3) return 'a Lívia não está';
  if (m.t < m.abracoEm) return 'agora não';
  let alvo = null;
  for (const q of m.gente) if (q.tipo === 'cliente' && !q.visita && !q.saiu && q.z > .5 && ABRACAVEIS.includes(q.estado) && !q.humorPreso && (!alvo || q.humor < alvo.humor)) alvo = q;
  if (!alvo) return 'ninguém';
  m.abracoEm = m.t + Q.abraco; solta(m, p); para(m, p); p.gesto = null; p.abraca = { id: alvo.id, ate: m.t + 9, em: 0, junto: false }; p.comoAparece = 'ABRACA';
  return null;
}
/** @param {M} m @param {P} p */
function segueAbraco(m, p) {
  const a = p.abraca, q = m.pessoa(a.id);
  if (a.junto) return;
  if (!q || !ABRACAVEIS.includes(q.estado) || m.t > a.ate) { desfaz(m, p, q); vontade(m, p); return; }
  const dx = p.x - q.x, dz = p.z - q.z, d = dist(dx, dz) || 1;
  if (d < .62) { p.par = q.id; q.par = p.id; }
  if (d < .47) {
    a.junto = true; para(m, p); p.rumoAlvo = rumoDe(p.x, p.z, q.x, q.z);
    gesto(m, q, 'recebeAbraco', Q.abracoDura, { alvo: p.id, expressao: 'feliz' });
    gesto(m, p, 'abraca', Q.abracoDura, { alvo: q.id, contato: () => { humor(m, q, Q.abracoHumor, 'abraco'); q.carinhos++; conta(m, p, 'abraca', q.id); m.emite('pessoa.sorriu', { id: q.id }); }, fim: () => { desfaz(m, p, q); vontade(m, p); } });
    return;
  }
  if (m.t < a.em) return;
  a.em = m.t + .35; vaiPara(m, p, { x: q.x + dx / d * .4, z: q.z + dz / d * .4 }, { tolera: 0 });
}
/** @param {M} m @param {P} p @param {P} q */
function desfaz(m, p, q) { p.abraca = null; p.par = null; if (q && q.par === p.id) q.par = null; }
