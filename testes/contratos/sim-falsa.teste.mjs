// O substituto da simulação cumpre o contrato: todo evento sai (e na forma certa), toda ação aparece, repete com a mesma semente, a fita refaz o dia.
import assert from 'node:assert/strict';
import { criaSim } from '../../src/substitutos/sim-falsa.js';
import { criaRobo } from '../../src/substitutos/robos-falsos.js';
import { ACOES, EXPRESSOES, ELENCO } from '../../src/contratos/nomes.js';
import { EVENTOS, erroDoEvento } from '../../src/contratos/eventos.js';
import { erroDoComando } from '../../src/contratos/comandos.js';
import { ZONAS } from '../../src/contratos/planta.js';

const perfil = { fregueses: {}, partidas: 0, ar: 'comum', ultimasFaiscas: [], fechouCedoSeguidos: 0, ensinado: {}, presentes: [] };
const eventos = new Set(), acoes = new Set();

function roda(modo, dia, semente, { robo = null, fita = null, provoca = [] } = {}) {
  const s = criaSim({ dia, semente, modo, perfil, opcoes: {} }), r = robo && criaRobo(robo, 1), e = s.estado, resumos = [];
  if (fita) s.qa.toca(fita);
  let passos = 0;
  for (; !['FIM', 'FECHOU_CEDO'].includes(e.fase) && passos < 30 * 700; passos++) {
    const saida = s.passo();
    for (const ev of saida) { assert.equal(erroDoEvento(ev), null); assert.ok(!ev.nome.startsWith('segredo')); eventos.add(ev.nome); }
    for (const p of e.pessoas) {
      if (p.corpo.acao !== 'nada') { assert.ok(ACOES[p.corpo.acao], 'ação ' + p.corpo.acao); acoes.add(p.corpo.acao); }
      assert.ok(EXPRESSOES[p.corpo.expressao], p.corpo.expressao); assert.ok(ZONAS.includes(p.zona)); assert.ok(Number.isFinite(p.x + p.z + p.rumo + p.andou));
      assert.ok(p.tipo === 'cliente' ? p.aparencia : ELENCO[p.id], p.id);
    }
    if (r) for (const c of r.passo(e, saida, s.qa)) { assert.equal(erroDoComando(c), null); s.comando(c); }
    if (provoca.length && passos % 600 === 599) s.qa.provoca(provoca.shift());
    if (passos % 900 === 0) resumos.push(s.resumo());
  }
  assert.ok(passos < 30 * 700, 'o dia não acabou');
  return { s, resumos };
}

const a = roda('normal', 10, 5, { robo: 'bom' });
const cedo = roda('normal', 10, 5, { provoca: ['porta0'] });
assert.equal(cedo.s.estado.fase, 'FECHOU_CEDO'); assert.equal(cedo.s.resultado().completo, false);
assert.deepEqual(roda('normal', 10, 5, { fita: a.s.qa.fita().slice() }).resumos, a.resumos, 'a fita refaz o mesmo dia');
assert.equal(JSON.stringify(a.s.estado).includes('escondeu'), false, 'segredo no estado');
const quadro = a.s.replay(0, 3); assert.ok(quadro.pessoas.some(p => p.id === quadro.quem));
roda('livia', 1, 1);
assert.deepEqual(Object.keys(EVENTOS).filter(n => !eventos.has(n)), [], 'eventos que nunca saíram');
assert.deepEqual(Object.keys(ACOES).filter(n => !acoes.has(n)), [], 'ações que nunca apareceram');
console.log(`${eventos.size} eventos, ${acoes.size} ações`);
