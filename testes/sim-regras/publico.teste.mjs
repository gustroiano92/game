// GDD 9.2, 12 e 21: quem furta é sorteado sem olhar para nada da pessoa; o público, as marés e as faíscas saem como o GDD manda.
import assert from 'node:assert/strict';
import { sorteiaPublico, arForcado } from '../../src/sim/regras/diretor.js';
import { PARAMETROS as P } from '../../src/sim/regras/parametros.js';
import { criaFluxos } from '../../src/sim/rng.js';
import { PRODUTOS, PERTENCES } from '../../src/contratos/produtos.js';

const perfil = { fregueses: {}, partidas: 0, ar: 'comum', ultimasFaiscas: [], fechouCedoSeguidos: 0, ensinado: {}, presentes: [] };
const DIAS = 10000, soma = {}, furta = { n: 0, s: 0 };
/** Cada traço vira 0 ou 1; correlação de Pearson com "tem motivo". */
const tracos = f => {
  const a = f.aparencia, t = { freguês: +!!f.fregues, direita: +(f.lado > 0), magro: +(a.largura < 0), alto: +(a.altura > 0) };
  for (const k of ['corpo', 'rosto', 'idade', 'pele', 'cabelo', 'corCabelo', 'cima', 'corCima', 'baixo', 'corBaixo', 'sapato', 'corSapato']) t[k + a[k]] = 1;
  for (const x of a.acessorios) t['acessorio' + x] = 1;
  t['jeito ' + f.jeito] = 1;
  return t;
};
let porDia = 0;
for (let s = 1; s <= DIAS; s++) {
  const dia = 2 + s % 23, { fichas, mares } = sorteiaPublico(criaFluxos(s), dia, P, perfil, 'comum');
  assert.equal(fichas.length, P.clientes(dia)); assert.equal(mares.length, 3);
  let maos = 0, antes = 0;
  for (const f of fichas) {
    assert.ok(f.h >= antes && f.h <= P.dia.chegadasAte + 1e-9, 'hora ' + f.h); antes = f.h;
    for (const i of f.lista) assert.ok(PRODUTOS[i.item].desde <= dia, `${i.item} no dia ${dia}`);
    const m = +!!f.motivo; maos += m; furta.n++; furta.s += m;
    if (m) { assert.ok(f.lista.some(i => PRODUTOS[i.item].roupa)); assert.equal(f.pertences.length, 0); if (dia < 16) assert.notEqual(f.motivo, 'esperto'); }
    for (const q of f.pertences) assert.ok(PERTENCES[q].desde <= dia);
    const t = tracos(f); for (const k in t) if (t[k]) { const x = soma[k] || (soma[k] = { n: 0, m: 0 }); x.n++; x.m += m; }
  }
  const [de, ate] = P.furto.maosLeves(dia); assert.ok(maos >= de && maos <= ate, `dia ${dia}: ${maos} mãos-leves`); porDia += maos;
}
const p = furta.s / furta.n; let pior = ['', 0];
for (const k in soma) {
  const q = soma[k].n / furta.n, r = (soma[k].m / furta.n - p * q) / Math.sqrt(p * (1 - p) * q * (1 - q));
  if (Math.abs(r) > Math.abs(pior[1])) pior = [k, r];
}
console.log(`${furta.n} pessoas em ${DIAS} dias, ${(porDia / DIAS).toFixed(2)} mãos-leves por dia; maior correlação: ${pior[0]} ${pior[1].toFixed(4)}`);
assert.ok(Math.abs(pior[1]) < .02, `aparência e furto: ${pior}`);
assert.ok(Object.keys(soma).length > 90);

// dia 1: ninguém furta, o Seu Antenor é o primeiro e uma pessoa entra perdida
for (let s = 1; s <= 50; s++) {
  const { fichas } = sorteiaPublico(criaFluxos(s), 1, P, perfil, 'comum');
  assert.equal(fichas.length, 12); assert.equal(fichas[0].fregues, 1); assert.deepEqual(fichas[0].lista.map(i => i.item), ['pao', 'cafe']);
  assert.ok(fichas.every(f => !f.motivo && !f.pertences.length)); assert.equal(fichas.filter(f => f.perdidaCerta).length, 1);
}
// a mesma semente dá o mesmo público
assert.deepEqual(sorteiaPublico(criaFluxos(7), 12, P, perfil, 'chuva'), sorteiaPublico(criaFluxos(7), 12, P, perfil, 'chuva'));
// ar: estreias no dia certo e nada antes
assert.equal(arForcado(8, 'comum', P), 'quente'); assert.equal(arForcado(15, 'comum', P), 'chuva'); assert.equal(arForcado(5, 'quente', P), 'comum'); assert.equal(arForcado(12, 'chuva', P), 'comum'); assert.equal(arForcado(24, 'chuva', P), 'comum');
