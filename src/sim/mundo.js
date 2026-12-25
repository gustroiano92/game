// O mundo da simulação e o passo fixo de 1/30 s, na ordem da ARQUITETURA 6.2.
/** @import {CfgSim, Sim, Evento, Estado} from '../contratos/tipos.js' */
/** @import {Comando} from '../contratos/comandos.js' */
import { erroDoComando } from '../contratos/comandos.js';
import { criaFluxos, mistura } from './rng.js';
import { criaNav } from './nav/index.js';
import { estadoDe, passoGesto } from './pessoas/estados.js';
import { confere, acenaSePassa } from './pessoas/cliente.js';
import { montaEquipe } from './pessoas/equipe.js';
import { comandoGustavo } from './pessoas/gustavo.js';
import { abraca } from './pessoas/meninas.js';
import { ajuda } from './pessoas/ajuda.js';
import { passoHumor } from './pessoas/humor.js';
import { passoOlhar } from './pessoas/olhar.js';
import { veste } from './pessoas/corpo.js';
import { mostraGente } from './visivel.js';
import { criaReplay, grava, mostra } from './replay.js';

export const PASSO = 1 / 30;

/** `regras` é o módulo regras/index.js; os testes podem passar outro. @param {CfgSim} cfg @param {any} regras @returns {Sim} */
export function montaSim(cfg, regras) {
  /** @type {Evento[]} */ let sai = [], fora = [];
  /** @type {Evento[]} */ const segredos = [];
  /** @type {any[]} */ const agenda = [];
  /** @type {Comando[]} */ const caixa = [];
  /** @type {{tick:number, c:Comando}[]} */ const fita = [];
  /** @type {{tick:number, c:Comando}[]} */ let tocando = [];
  let bilhete = 0;
  /** @type {any} */
  const e = { tick: 0, t: 0, dia: cfg.dia, modo: cfg.modo || 'normal', fase: 'ABRIR', pessoas: [], gustavo: { tarefas: [] }, faisca: null };
  /** @type {any} */
  const m = {
    tick: 0, t: 0, e, gente: [], indice: new Map(), rng: criaFluxos(cfg.semente), nav: criaNav(), P: regras.PARAMETROS, cfg, regras,
    olho: { modo: 'GERAL', posto: null, pessoa: null, espia: 0, emViagem: false }, encara: { id: null, desde: 0 },
    ordens: {}, barulhos: [], reservas: {}, falas: [], jaConversou: {}, ultimaChamada: false, abracoEm: 0, entrou: null, contador: 0, clientes: 0, replay: criaReplay(),
    pessoa: id => m.indice.get(id),
    emite(nome, dados) { const ev = Object.assign({ nome, t: m.t }, dados); if (nome.startsWith('segredo.')) segredos.push(ev); else sai.push(ev); },
    depois(s, fn) { agenda.push({ em: m.t + s, n: ++bilhete, fn }); return bilhete; },
  };
  montaEquipe(m);
  regras.iniciaRegras(m);
  for (const q in e.postos) e.postos[q].fila = m.nav.filas.ids(q);
  for (const p of m.gente) veste(m, p);
  mostraGente(m);

  /** @param {any} c */
  function trata(c) {
    const erro = erroDoComando(c);
    if (erro) { m.emite('comando.recusado', { c: c && c.c || '', porque: erro }); return; }
    if (regras.comandoRegras(m, c)) return;
    let porque = null;
    switch (c.c) {
      case 'camera': m.olho = { modo: c.modo, posto: c.posto || null, pessoa: c.pessoa || null, espia: c.espia, emViagem: c.viagem }; break;
      case 'gustavo': porque = comandoGustavo(m, c); break;
      case 'livia.abraca': porque = abraca(m); break;
      case 'ajuda': porque = ajuda(m, c); break;
      default: porque = 'agora não';
    }
    if (porque) m.emite('comando.recusado', { c: c.c, porque });
  }
  /** Quem existe agora; a lista muda no meio, e quem sumiu não age mais. */
  const vez = [];
  function gente() {
    vez.length = 0; for (const p of m.gente) vez.push(p);
    for (const p of vez) {
      if (p.sumiu) continue;
      p.fixo = passoGesto(m, p);
      if (p.fixo) continue;
      const d = estadoDe(p.estado); if (d.passo) d.passo(m, p, PASSO);
      p.fixo = !!p.gesto && p.gesto.trava;
      if (p.tipo === 'cliente' && (m.tick + p.n) % 15 === 0 && !p.sumiu) acenaSePassa(m, p);
    }
  }
  function passo() {
    if (m.tick) { const lista = fora; fora = sai; sai = lista; sai.length = 0; }                            // o que nasceu com o dia sai no 1º passo
    m.tick++; m.t = m.tick * PASSO; e.tick = m.tick; e.t = m.t;
    for (const p of m.gente) { p.xa = p.x; p.za = p.z; p.rumoa = p.rumo; }                                    // 1
    while (tocando.length && tocando[0].tick < m.tick) trata(tocando.shift().c);                            // 2
    for (let k = 0; k < caixa.length; k++) trata(caixa[k]);
    caixa.length = 0;
    for (let k = 0; k < agenda.length;) if (agenda[k].em <= m.t + 1e-9) { const a = agenda.splice(k, 1)[0]; a.fn(m); k = 0; } else k++;
    regras.passoAntes(m, PASSO);                                                                             // 3 a 5
    gente();                                                                                                 // 6
    m.nav.passo(m, PASSO);                                                                                   // 7
    for (const p of m.gente) confere(m, p);
    passoHumor(m); passoOlhar(m, PASSO);                                                                     // 8
    regras.passoDepois(m, PASSO);                                                                            // 9 e 10
    for (const p of m.gente) veste(m, p);                                                                    // 11
    mostraGente(m);
    if (m.tick % 3 === 0) grava(m);                                                                          // 12
    return sai;
  }

  /** Tudo o que decide o futuro, em um número. */
  function resumo() {
    const dentro = m.gente.map(p => [p.id, p.x, p.z, p.rumo, p.vx, p.vz, p.humor, p.estado, p.lista, p.tentacao, p.limite, p.motivo, p.vaga, p.fila, p.cesta, p.maoL, p.maoR, p.destino, p.carinhos, p.escondeu]);
    const { pessoas, ...resto } = e;
    const sorte = Object.keys(m.rng).map(k => m.sorteios(k));
    return mistura(m.tick, JSON.stringify([resto, dentro, m.r, m.reservas, m.olho, sorte])).toString(16);
  }
  m.sorteios = k => m.rng[k].conta();

  return {
    estado: /** @type {Estado} */ (e),
    comando(c) { fita.push({ tick: m.tick, c }); caixa.push(c); },
    passo,
    resultado: () => regras.resultadoDia(m),
    replay: (i, t) => mostra(m, i, t),
    resumo,
    qa: {
      segredos,
      quem: () => m.gente.filter(p => p.tipo === 'cliente').map(p => ({ pessoa: p.id, motivo: p.motivo, tentacao: p.tentacao, escondeu: p.escondeu || null })),
      fita: () => fita,
      toca(f) { tocando = f.slice(); for (const x of f) fita.push(x); },
      provoca: nome => regras.provoca(m, nome),
      hora: x => regras.hora(m, x),
      ar: nome => regras.ar(m, nome),
      ...{ mundo: m },
    },
  };
}
