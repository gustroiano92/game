// Mesa de trabalho dos testes das regras: cria a simulação, anda, olha um posto e guarda os eventos. Tudo por comando, como a tela faz.
import assert from 'node:assert/strict';
import { criaSim } from '../../src/sim/index.js';
import { erroDoEvento } from '../../src/contratos/eventos.js';
import { erroDoComando } from '../../src/contratos/comandos.js';

export const PERFIL = { fregueses: {}, partidas: 0, ar: 'comum', ultimasFaiscas: [], fechouCedoSeguidos: 0, ensinado: {}, presentes: [] };
export const FIM = ['FIM', 'FECHOU_CEDO'];

/** @param {number} dia @param {number} semente @param {any} [o] modo, perfil, opcoes */
export function banca(dia, semente, o = {}) {
  const sim = criaSim({ dia, semente, modo: o.modo || 'normal', perfil: { ...PERFIL, ...o.perfil }, opcoes: o.opcoes || {} }), e = sim.estado, todos = [];
  const b = {
    sim, e, todos,
    manda(c) { assert.equal(erroDoComando(c), null); sim.comando(c); },
    /** Um passo. Devolve os eventos. */
    passo() { const saida = sim.passo().map(x => ({ ...x })); for (const x of saida) { assert.equal(erroDoEvento(x), null); assert.ok(!x.nome.startsWith('segredo'), x.nome); todos.push(x); } return saida; },
    /** Anda até `ate` valer (ou `teto` segundos) e devolve se valeu. */
    ate(vale, teto = 60) { for (let i = 0; i < teto * 30; i++) { if (vale(b.passo())) return true; if (FIM.includes(e.fase)) return false; } return false; },
    espera(s) { b.ate(() => false, s); },
    abre() { b.manda({ c: 'porta', abre: 1 }); assert.ok(b.ate(() => e.fase === 'LOJA', 9)); },
    olha(modo, onde = null) { b.manda({ c: 'camera', modo, posto: modo === 'POSTO' ? onde : null, pessoa: modo === 'PERTO' ? onde : null, espia: 0, viagem: false }); },
    /** Olha o posto e espera cliente pronto para a mão. */
    cliente(posto, teto = 200) { b.olha('POSTO', posto); return b.ate(() => e.postos[posto].cliente && e.postos[posto].fase === 'AUTO', teto); },
    ultimo: nome => todos.findLast(x => x.nome === nome),
    conta: nome => todos.filter(x => x.nome === nome).length,
  };
  return b;
}
