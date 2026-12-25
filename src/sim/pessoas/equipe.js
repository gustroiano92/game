// A equipe entre um serviço e outro (GDD 10): cada uma do seu jeito, com causa. Quem manda no trabalho são as regras, por m.ordens.
/** @import {Posto} from '../../contratos/tipos.js' */
import { POSTOS_PLANTA, PONTOS } from '../../contratos/planta.js';
import { ELENCO } from '../../contratos/nomes.js';
import { dist } from '../../comum/mat.js';
import { registraEstado, vaiPara, gesto, faz, fala } from './estados.js';
import { novaPessoa } from './cliente.js';
import { G } from './numeros.js';

/** @typedef {any} M */
/** @typedef {any} P */

/** A funcionária está no lugar dela? @param {M} m @param {Posto} posto */
export function noPosto(m, posto) {
  const q = POSTOS_PLANTA[posto], p = m.pessoa(q.quem);
  return !!p && p.parado && dist(p.x - q.lugar[0], p.z - q.lugar[1]) < .2;
}
/** @param {M} m */
export function montaEquipe(m) {
  for (const id of ['rachel', 'tatiane', 'vitoria', 'kethelyn', 'gustavo']) {
    const E = ELENCO[id], L = E.posto ? POSTOS_PLANTA[E.posto] : { lugar: PONTOS.forno, rumo: Math.PI };
    novaPessoa(m, {
      id, tipo: 'equipe', posto: E.posto, x: L.lugar[0], z: L.lugar[1], rumo: L.rumo, altura: E.altura, expressao: E.expressao, prioridade: 7, passo: 1.4,
      classe: id === 'kethelyn' ? 'magra' : 'equipe', raio: id === 'kethelyn' ? .2 : .28, estado: id === 'gustavo' ? 'DENTRO' : id === 'kethelyn' ? 'KETHELYN' : 'TRABALHA', gestoEm: 1.5, bips: 0,
    });
  }
}
/** O que se lê como estado de quem atende. @param {M} m @param {P} p */
const comoTrabalha = (m, p) => { const o = m.ordens[p.id]; if (o && o.estado) return o.estado; const f = p.posto && m.e.postos[p.posto].fase; return f === 'AUTO' || f === 'NA_MAO' ? f : 'LIVRE'; };

/** Um produto passou na esteira: a mão acompanha. @param {M} m @param {P} p @param {string} acao */
function acompanhaBip(m, p, acao) {
  const o = m.e.postos[p.posto].obra; let n = 0; for (const i of o.esteira) if (i.passou) n++;
  if (n > p.bips) gesto(m, p, acao, 0, { trava: false, alvo: 'leitor' });
  p.bips = n;
}
/** Alguém entrou agora? Cada uma percebe uma vez. @param {M} m @param {P} p */
function entrouAlguem(m, p) { if (!m.entrou || p.viuEntrar === m.entrou) return false; const primeira = !p.viuEntrar; p.viuEntrar = m.entrou; return primeira ? 'primeira' : 'outra'; }

/** Gestos de quem está livre, com intervalo de gente de verdade. @type {Record<string, (m:M, p:P)=>void>} */
const LIVRE = {
  rachel(m, p) {
    const quem = entrouAlguem(m, p), g = m.rng.decisao;
    if (quem && (quem === 'primeira' || g.chance(.5))) { gesto(m, p, 'acena', 0, { trava: false }); fala(m, p, 'rachel.bomDia'); p.gestoEm = m.t + 3; return; }
    if (m.t < p.gestoEm) return;
    faz(m, p, 'arrumaPao', g.entre(6, 9)); p.gestoEm = m.t + p.fazendo.dur + g.entre(3, 6);
  },
  tatiane(m, p) {
    if (m.t < p.gestoEm) return;
    const g = m.rng.decisao, acao = g.chance(.4) ? 'batom' : 'alinha';
    gesto(m, p, acao, 0, { trava: false }); p.gestoEm = m.t + g.entre(8, 14);
  },
};
/** O humor da Vitoria no corpo: sempre por causa. @param {M} m @param {P} p */
function vitoria(m, p) {
  const h = m.regras.caixa.humorVitoria(m), e = m.e.postos.caixa1, g = m.rng.decisao;
  p.expressao = h; p.postura = h === 'irritada' ? 'irritado' : h === 'impaciente' ? 'inquieto' : 'neutro';
  const livre = e.fase === 'LIVRE' && !e.cliente, acao = h === 'entediada' && livre ? 'lixaUnha' : h === 'impaciente' && !p.gesto ? 'bateUnha' : null;
  p.cabecaBaixa = acao === 'lixaUnha';
  if ((p.fazendo && p.fazendo.acao) !== acao) faz(m, p, acao);
  if (p.gesto || m.ordens.vitoria) return;
  if (entrouAlguem(m, p) === 'primeira') { gesto(m, p, 'reviraOlhos', 0, { trava: false }); return; }
  if (acao || m.t < p.gestoEm) return;
  p.gestoEm = m.t + g.entre(14, 24);
  if (livre) { gesto(m, p, 'reviraOlhos', 0, { trava: false }); if (g.chance(.3)) fala(m, p, 'vitoria.mereco'); }
}
/** A Rachel vai ao carrinho e volta com a assadeira, no tempo que a regra deu. @param {M} m @param {P} p @param {any} ordem */
function busca(m, p, ordem) {
  const [x, z] = PONTOS.carrinhoRachel, casa = POSTOS_PLANTA.padaria, vel = 2 * dist(x - casa.lugar[0], z - casa.lugar[1]) / Math.max(1.5, ordem.dur - 1.1);
  p.buscando = true; p.segueOrdem = false; p.fazendo = null; p.gesto = null;
  const volta = () => vaiPara(m, p, { x: casa.lugar[0], z: casa.lugar[1] }, { vel, rumo: casa.rumo, aoChegar: () => { p.maoR = null; p.buscando = false; p.segueOrdem = true; } });
  vaiPara(m, p, { x, z }, { vel, rumo: -2.3, aoChegar: () => gesto(m, p, 'buscaAssadeira', .8, { contato: () => { p.maoR = 'assadeira'; }, fim: volta }) });
}
registraEstado('TRABALHA', {
  visivelComo: comoTrabalha,
  passo(m, p) {
    const ordem = m.ordens[p.id];
    if (p.buscando) return;
    if (ordem && ordem.estado === 'BUSCA_ASSADEIRA') { busca(m, p, ordem); return; }
    p.rumoAlvo = POSTOS_PLANTA[p.posto].rumo;
    if (p.id === 'vitoria') { acompanhaBip(m, p, m.e.postos.caixa1.nivel > 2 ? 'passaSemOlhar' : 'passaItem'); vitoria(m, p); return; }
    const e = m.e.postos[p.posto], livre = e.fase === 'LIVRE' && !e.cliente && !e.fila.length;
    if (!livre) { if (p.fazendo) p.fazendo = null; p.gestoEm = Math.max(p.gestoEm, m.t + 1.5); return; }
    if (!ordem && !p.gesto) LIVRE[p.id](m, p);
  },
});

// ─────────────── Kethelyn ───────────────
/** @param {M} m @param {P} p @param {number} vel @param {()=>void} [aoChegar] */
function praCaixa(m, p, vel, aoChegar) { const L = POSTOS_PLANTA.caixa2; p.onde = 'posto'; vaiPara(m, p, { x: L.lugar[0], z: L.lugar[1] }, { vel, rumo: L.rumo, aoChegar }); }
const temMusica = m => m.e.correria.canta || ['padaria', 'frios', 'caixa1', 'caixa2'].some(q => m.e.postos[q].nivel > 0);
registraEstado('KETHELYN', {
  visivelComo: comoTrabalha,
  entra(m, p) { p.onde = 'posto'; },
  passo(m, p) {
    const e = m.e.postos.caixa2, ordem = m.ordens.kethelyn, K = G.kethelyn, g = m.rng.decisao;
    p.onde = p.onde || 'posto'; p.segueOrdem = p.parado;
    if (ordem && ordem.acao === 'soltaCorrente') {
      if (p.onde === 'corrente') return;
      larga(p); p.onde = 'corrente'; vaiPara(m, p, K.corrente, { vel: 2.6, rumo: K.corrente.rumo }); return;
    }
    acompanhaBip(m, p, 'passaDancando');
    const servico = e.fase !== 'FECHADO' && (e.fila.length > 0 || !!e.cliente);
    if (servico || p.onde === 'corrente') {
      larga(p);
      if (p.onde !== 'posto') praCaixa(m, p, servico ? 2.4 : 1.4);
      if (servico && p.gesto && p.gesto.acao === 'passaDancando' && e.fila.length >= 3 && m.t > (p.dancouEm || 0)) { p.dancouEm = m.t + 30; if (g.chance(.4)) m.regras.caixa.irrita(m); }
      p.gestoEm = m.t + 2; return;
    }
    if (!p.parado || m.t < p.gestoEm || ordem) return;
    larga(p);
    const primeira = entrouAlguem(m, p) === 'primeira', quer = primeira ? 'danca' : g.peso(['celular', 'neutra', 'danca', 'espana'], q => q === 'danca' ? temMusica(m) ? 3 : 0 : q === 'espana' ? e.fase === 'FECHADO' && p.onde === 'posto' ? 1.2 : 0 : q === 'celular' ? 2 : 1.5);
    if (quer === 'espana') {
      p.onde = 'espanador'; p.gestoEm = Infinity;
      vaiPara(m, p, K.espanador, { vel: 1.2, rumo: K.espanador.rumo, perto: .2, aoChegar: () => { faz(m, p, 'espana', K.espana); p.gestoEm = m.t + K.espana; } });
      return;
    }
    if (p.onde !== 'posto') { p.gestoEm = Infinity; praCaixa(m, p, 1.2, () => { p.gestoEm = m.t + .5; }); return; }
    const dur = quer === 'celular' ? g.entre(K.celular[0], K.celular[1]) : quer === 'danca' ? K.danca : g.entre(K.neutra[0], K.neutra[1]);
    if (quer === 'celular') { p.maoR = 'celular'; p.cabecaBaixa = true; }
    if (quer === 'danca') { p.expressao = 'feliz'; if (g.chance(.3)) fala(m, p, 'kethelyn.musica'); }
    faz(m, p, quer === 'celular' ? m.e.luz.apagao ? 'iluminaCelular' : 'celular' : quer === 'danca' ? g.chance(.5) ? 'dancaK1' : 'dancaK2' : 'neutra', dur); p.gestoEm = m.t + dur + g.entre(.5, 2);
  },
});
/** @param {P} p */
function larga(p) { p.fazendo = null; if (p.maoR === 'celular') p.maoR = null; p.cabecaBaixa = false; p.expressao = 'caraDeNada'; }
