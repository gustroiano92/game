// Cada posto por fita de comandos (GDD 6 e 21): exato é Cravou, um a mais é Bom, muito é Passou; largar volta ao automático.
import assert from 'node:assert/strict';
import { banca, FIM } from './banca.mjs';
import { pecasDoTroco } from '../../src/sim/regras/caixa.js';
import { MOEDAS } from '../../src/contratos/comandos.js';

/** Despeja até `alvo` pães e solta. */
function despeja(b, alvo, v = .6) {
  const o = b.e.postos.padaria.obra;
  b.manda({ c: 'pao.inclina', v }); assert.ok(b.ate(() => o.saco + o.noAr >= alvo || b.e.postos.padaria.fase === 'FECHO', 30)); b.manda({ c: 'pao.inclina', v: 0 });
  assert.ok(b.ate(l => l.some(x => x.nome === 'posto.ponto'), 6), 'o saquinho não fechou');
  return b.ultimo('posto.ponto');
}
// ── padaria ──
for (const [mais, quer, embalo] of [[0, 'cravou', 16], [1, 'bom', 9], [3, 'passou', 0]]) {
  const b = banca(1, 3 + mais); b.abre(); assert.ok(b.cliente('padaria'));
  const n = b.e.postos.padaria.obra.pedido, id = b.e.postos.padaria.cliente, p = despeja(b, n + mais);
  assert.equal(p.posto, 'padaria'); assert.equal(p.id, id); assert.equal(p.resultado, quer); assert.equal(p.valor, n, 'cobra o que pediu'); assert.ok(Math.abs(b.e.postos.padaria.embalo - embalo) < .1);
  assert.equal(b.conta('pao.excesso'), mais > 1 ? 1 : 0); assert.equal(b.ultimo('pao.fechou').pedido, n);
}
{ // soltar no meio e olhar para outro lado: a Rachel termina, sem ponto
  const b = banca(1, 9); b.abre(); assert.ok(b.cliente('padaria'));
  b.manda({ c: 'pao.inclina', v: .4 }); b.ate(() => b.e.postos.padaria.obra.saco >= 1, 5); b.manda({ c: 'pao.inclina', v: 0 }); b.olha('GERAL');
  assert.ok(b.ate(l => l.some(x => x.nome === 'pao.fechou'), 25)); assert.equal(b.conta('posto.ponto'), 0); assert.equal(b.ultimo('pao.fechou').n, b.ultimo('pao.fechou').pedido); assert.equal(b.e.postos.padaria.embalo, 0);
}
{ // saquinho avulso, com número certo, entrega num toque
  const b = banca(1, 4); b.abre(); assert.ok(b.cliente('padaria')); const n = b.e.postos.padaria.obra.pedido; despeja(b, n); b.ate(() => !b.e.postos.padaria.cliente, 5);
  if (!b.e.postos.padaria.cliente) {
    const o = b.e.postos.padaria.obra; b.manda({ c: 'pao.inclina', v: .5 }); b.ate(() => o.saco + o.noAr >= 4, 10); b.manda({ c: 'pao.inclina', v: 0 }); b.ate(() => o.prontos.length > 0 || b.e.postos.padaria.cliente, 4);
    assert.ok(o.prontos.length === 1 || b.e.postos.padaria.cliente); assert.equal(b.conta('pao.avulso'), o.prontos.length);
  }
}
// ── frios ──
/** Corta até a balança passar de `alvo`. */
function fatia(b, falta) {
  const o = b.e.postos.frios.obra;
  for (let k = 0; k < 90; k++) {
    const f = o.pedido + falta - o.peso; if (f <= 0) break;
    b.manda({ c: 'frios.passada', tam: f >= 32 ? 1 : f > 24 ? Math.max(0, (f - 16) / 16) : Math.max(0, (f - 8) / 16), dur: .4 }); b.espera(.4);
  }
  assert.ok(b.ate(l => l.some(x => x.nome === 'posto.ponto'), 6)); return b.ultimo('posto.ponto');
}
for (const [mais, quer] of [[0, 'cravou'], [18, 'bom'], [60, 'passou']]) {
  const b = banca(8, 21 + mais); b.abre(); b.sim.qa.ar('comum'); assert.ok(b.cliente('frios'), 'ninguém nos frios');
  const p = fatia(b, mais); assert.equal(p.resultado, quer, `${b.ultimo('frios.fechou').peso} g de ${b.ultimo('frios.fechou').pedido}`);
}
{ // passada curta engasga; sem mão, a Tatiane acaba certo
  const b = banca(8, 5); b.abre(); assert.ok(b.cliente('frios')); b.manda({ c: 'frios.passada', tam: 1, dur: .1 }); b.espera(.1); assert.equal(b.conta('frios.engasgou'), 1); assert.ok(b.e.postos.frios.obra.trava > .9);
  b.olha('GERAL'); assert.ok(b.ate(l => l.some(x => x.nome === 'frios.fechou'), 60)); assert.equal(b.ultimo('frios.fechou').peso, b.ultimo('frios.fechou').pedido);
}
// ── caixa ──
/** Passa a esteira inteira e dá o troco. `erra`: quantas passadas rápidas demais. */
function registra(b, posto, erra = 0, intervalo = .4) {
  const o = b.e.postos[posto].obra;
  for (let k = 0; k < 60 && !b.todos.some(x => x.nome === 'posto.ponto' && x.posto === posto); k++) {
    if (o.pagamento && o.pagamento.falta) b.manda({ c: 'caixa.moeda', valor: MOEDAS.slice().reverse().find(v => v <= o.pagamento.falta) });
    else if (!o.pagamento && o.atual) { b.manda({ c: 'caixa.passa', item: o.atual, ms: erra ? 20 : 200 }); if (erra) erra--; }
    b.espera(intervalo);
  }
  return b.ultimo('posto.ponto');
}
for (const [erra, intervalo, quer] of [[0, .45, 'cravou'], [1, .5, 'bom'], [3, .5, 'passou']]) {
  const b = banca(4, 11); b.abre(); assert.ok(b.cliente('caixa1')); const total = b.e.postos.caixa1.obra.esteira.reduce((n, i) => n + i.preco, 0), venda = b.e.caixa.venda;
  const p = registra(b, 'caixa1', erra, intervalo); assert.equal(p.resultado, quer); assert.equal(b.e.caixa.venda - venda, total); assert.equal(b.ultimo('caixa.fechou').total, total); assert.equal(b.conta('caixa.falha'), erra);
}
{ // troco: sempre fecha com até 3 peças; moeda grande demais volta
  const pecas = MOEDAS.slice().reverse(); let trocos = 0;
  const b = banca(14, 2); b.abre(); b.olha('POSTO', 'caixa1');
  b.ate(l => { for (const x of l) if (x.nome === 'caixa.pagamento' && x.tipo === 'dinheiro') { trocos++; assert.ok(pecasDoTroco(x.falta, pecas) <= 3, 'troco ' + x.falta); } return trocos > 3; }, 250);
  assert.ok(trocos, 'ninguém pagou em dinheiro');
}
{ // caixa 2 abre a corrente com 3 na fila e fecha quando sobra
  let abriu = 0, fechou = 0;
  for (let s = 1; s <= 4; s++) { const b = banca(9, 30 + s); b.abre(); b.ate(() => FIM.includes(b.e.fase), 420); const l = b.todos.filter(x => x.nome === 'caixa2.fase'); abriu += l.filter(x => x.para === 'LIVRE').length; fechou += l.filter(x => x.para === 'FECHADO').length; assert.equal(l[0] ? l[0].para : 'ABRINDO', 'ABRINDO'); }
  assert.ok(abriu > 1, 'a corrente nunca abriu'); console.log(`corrente: abriu ${abriu}, fechou ${fechou}`);
}
// ── forno ──
{
  const b = banca(1, 6); b.abre(); b.ate(l => l.some(x => x.nome === 'forno.fase' && x.para === 'DOURADO'), 200); assert.equal(b.e.postos.padaria.obra.forno, 'DOURADO'); b.espera(.5); b.olha('GERAL'); b.manda({ c: 'forno' });
  assert.ok(b.ate(l => l.some(x => x.nome === 'forno.fase' && x.para === 'ENTREGA' && x.dourada), 2)); assert.equal(b.conta('cheiro'), 1);
}
// ── embalo: sobe com a mão, segura enquanto se olha, cai quando se sai ──
{
  const b = banca(1, 3), P = b.e.postos.padaria; b.abre(); b.cliente('padaria'); despeja(b, P.obra.pedido); const cheio = P.embalo; assert.equal(P.nivel, 2);
  b.espera(3); assert.equal(P.embalo, cheio, 'olhando, não cai'); b.olha('GERAL'); b.espera(5); assert.ok(Math.abs(cheio - 5 - P.embalo) < .15); assert.equal(P.nivel, 1); b.espera(12); assert.equal(P.nivel, 0); assert.equal(b.conta('posto.quaseAcaba'), 1);
}
