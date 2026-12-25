// aplicaResultado e perfilDe: puros, somam certo e aguentam salvamento estragado (GDD 13.4, 13.5, 14, 19).
import assert from 'node:assert/strict';
import { aplicaResultado, perfilDe } from '../../src/sim/regras/progresso.js';

const novo = () => ({ v: 1, dia: 1, partidas: 3, festa: false, fechouCedoSeguidos: 0, ultimasFaiscas: [], ar: 'comum', cofrinho: 0, recorde: 0, dias: {}, fregueses: {}, ensinado: {}, qualquer: null, ajustes: { som: true }, livia: false });
const dia = (o = {}) => ({ dia: 1, completo: true, venda: 100, perdido: 0, saidas: { encantado: 5, contente: 5, neutro: 0, chateado: 0, semPagar: 0 }, carimbo: 3, motivo: null, cantou: 1, fregueses: [], replays: [], modo: 'normal', semente: 1, arAmanha: 'comum', faiscas: [], ...o });
const f = (fregues, antes, depois, lembra = [], sabe = []) => ({ fregues, antes, depois, nivelAntes: 0, nivelDepois: 0, lembra, sabe });

let s = novo(); const copia = structuredClone(s);
let d = aplicaResultado(s, dia({ fregueses: [f(1, 0, 1, [['encantou', 1]], ['pao'])], arAmanha: 'quente', faiscas: ['pedidao'], ensinado: { segurar: 2 } }));
assert.deepEqual(s, copia, 'não mexe no que recebeu');
assert.equal(d.dia, 2); assert.equal(d.cofrinho, 100); assert.equal(d.recorde, 100); assert.deepEqual(d.dias[1], { carimbo: 3, venda: 100 }); assert.equal(d.ar, 'quente'); assert.deepEqual(d.ultimasFaiscas, ['pedidao']);
assert.deepEqual(d.fregueses[1], { v: 1, visitas: 1, seguidos: 1, volta: 0, lembra: [['encantou', 1]], sabe: ['pao'], presente: false }); assert.equal(d.ensinado.segurar, 2); assert.equal(d.partidas, 3); assert.deepEqual(d.ajustes, { som: true });

// fechou cedo: guarda venda e vínculo, não avança o dia
d = aplicaResultado({ ...d, dia: 6 }, dia({ dia: 6, completo: false, carimbo: 0, venda: 40, fregueses: [f(1, 1, 0, [['esperou', 6]])], arAmanha: 'comum' }));
assert.equal(d.dia, 6); assert.equal(d.cofrinho, 140); assert.equal(d.fechouCedoSeguidos, 1); assert.equal(d.dias[6], undefined); assert.equal(d.fregueses[1].v, 0); assert.equal(d.ar, 'quente');
assert.equal(aplicaResultado(d, dia({ dia: 6, completo: false })).fechouCedoSeguidos, 2); assert.equal(aplicaResultado(d, dia({ dia: 6 })).fechouCedoSeguidos, 0);

// acusado some por dois dias; repetir um dia guarda o melhor; a festa fica
d = aplicaResultado({ ...novo(), dia: 9 }, dia({ dia: 9, fregueses: [f(4, 2, 0, [['acusado', 9]])] })); assert.equal(d.fregueses[4].volta, 12);
d = aplicaResultado({ ...novo(), dia: 9, dias: { 5: { carimbo: 3, venda: 500 } } }, dia({ dia: 5, carimbo: 1, venda: 200 })); assert.deepEqual(d.dias[5], { carimbo: 3, venda: 500 }); assert.equal(d.dia, 9);
assert.equal(aplicaResultado({ ...novo(), dia: 24 }, dia({ dia: 24 })).festa, true);
// presente: quem já tinha 3 de manhã; quem fez 3 hoje, amanhã
d = aplicaResultado({ ...novo(), fregueses: { 2: { v: 3 }, 3: { v: 2 }, 12: { v: 6 } } }, dia({ fregueses: [f(3, 2, 3)] }));
assert.equal(d.fregueses[2].presente, true); assert.equal(d.fregueses[3].presente, false); assert.equal(d.fregueses[12].presente, false); assert.deepEqual(perfilDe(d).presentes, [2]);
// quem não veio perde a sequência
d = aplicaResultado({ ...novo(), fregueses: { 5: { v: 1, seguidos: 2 }, 6: { v: 1, seguidos: 2 } } }, dia({ fregueses: [f(5, 1, 1)] })); assert.equal(d.fregueses[5].seguidos, 3); assert.equal(d.fregueses[6].seguidos, 0);

// fora do modo normal nada soma; "um dia qualquer" só guarda o próprio recorde
const base = { ...novo(), cofrinho: 50, dia: 25 };
d = aplicaResultado(base, dia({ modo: 'qualquer', dia: 18, semente: 20261225, venda: 700, carimbo: 2 })); assert.equal(d.cofrinho, 50); assert.equal(d.dia, 25); assert.deepEqual(d.dias, {}); assert.deepEqual(d.qualquer, { data: '20261225', venda: 700, carimbo: 2 });
assert.equal(aplicaResultado(d, dia({ modo: 'qualquer', semente: 20261225, venda: 300, carimbo: 3 })).qualquer.venda, 700); assert.equal(aplicaResultado(d, dia({ modo: 'qualquer', semente: 20261226, venda: 300 })).qualquer.venda, 300);
d = aplicaResultado(base, dia({ modo: 'livia' })); assert.equal(d.cofrinho, 50); assert.equal(d.dia, 25);

// estragado: não lança, e o que sobra é usável
for (const x of [null, undefined, 7, 'x', [], {}, { dia: 'a', cofrinho: NaN, fregueses: { 1: null, 2: { v: 99, lembra: 'x', sabe: 3 }, 77: { v: 1 } }, dias: [], ultimasFaiscas: 'x', ensinado: null, ar: 4 }]) {
  const p = perfilDe(x), r = aplicaResultado(x, dia({ fregueses: [f(2, 0, 2)] }));
  assert.ok(Array.isArray(p.presentes) && Array.isArray(p.ultimasFaiscas) && p.ar && p.fregueses && p.ensinado); assert.equal(r.dia, 2); assert.equal(r.cofrinho, 100); assert.equal(r.fregueses[2].v, 2); assert.equal(r.fregueses[77], undefined);
}
assert.equal(perfilDe({ fregueses: { 2: { v: 99 } } }).fregueses[2].v, 6);
