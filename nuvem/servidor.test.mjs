// node --test nuvem/servidor.test.mjs  (Node 22 ou mais novo; o banco de teste é o SQLite do próprio Node)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import vm from "node:vm";
import servidor from "./servidor.js";

const ler = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
function ambiente() {
  const db = new DatabaseSync(":memory:"); db.exec(ler("./esquema.sql"));
  const kv = new Map();
  const prepare = (sql) => {
    let v = [];
    const roda = () => { const r = db.prepare(sql).run(...v); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; };
    const eu = { bind: (...x) => (v = x, eu), run: async () => roda(), roda, first: async () => db.prepare(sql).get(...v) ?? null, all: async () => ({ results: db.prepare(sql).all(...v) }) };
    return eu;
  };
  const env = {
    BANCO: { prepare, batch: async (l) => l.map((x) => x.roda()) },
    ARQUIVOS: { get: async (k) => kv.get(k) ?? null, put: async (k, d) => void kv.set(k, d), delete: async (k) => void kv.delete(k) },
    LIZ: { fetch: async (_, o) => new Response("{}", { status: JSON.parse(o.body).codigo === "certo-123" ? 200 : 401 }) },
  };
  const pede = async (rota, corpo, passe, metodo = "POST") => {
    const r = await servidor.fetch(new Request("https://x/guarda/" + rota, { method: metodo, headers: { authorization: `Bearer ${passe}` }, body: metodo === "GET" ? undefined : corpo instanceof Uint8Array ? corpo : JSON.stringify({ formato: 2, ...corpo }) }), env, { waitUntil: (p) => p });
    return { status: r.status, ...(metodo === "GET" ? { bytes: r.ok && new Uint8Array(await r.arrayBuffer()) } : await r.json()) };
  };
  return { db, kv, pede };
}
const dados = (corpo, arquivos = []) => ({ corpo, resumo: "{}", arquivos });

test("sem passe nada abre, e o banco não guarda o passe", async () => {
  const { pede, db } = ambiente();
  for (const rota of ["ler", "gravar", "criar", "copiar", "apagar", "constructor"]) assert.equal((await pede(rota, {}, "")).status, 401);
  const { passe } = await pede("entrar", { codigo: "certo-123" });
  assert.equal(passe.length, 64);
  assert.notEqual(db.prepare("SELECT passe FROM aparelhos").get().passe, passe);
  assert.equal((await pede("ler", {}, passe)).vazio, true);
  await pede("sair", {}, passe);
  assert.equal((await pede("ler", {}, passe)).status, 401);
});

test("depois de dez erros a entrada trava, e quem já entrou continua", async () => {
  const { pede } = ambiente();
  const { passe } = await pede("entrar", { codigo: "certo-123" });
  for (let i = 0; i < 10; i++) assert.equal((await pede("entrar", { codigo: "x" + i })).status, 401);
  assert.equal((await pede("entrar", { codigo: "certo-123" })).status, 429);
  assert.equal((await pede("ler", {}, passe)).status, 200);
});

test("não grava por cima do que não viu, há um começo só e uma cópia por dia", async () => {
  const { pede, db } = ambiente();
  const { passe: a } = await pede("entrar", { codigo: "certo-123" });
  const { serie } = await pede("criar", dados("um"), a);
  assert.equal((await pede("criar", dados("outro começo"), a)).status, 409);
  assert.equal((await pede("gravar", { serie, versao: 1, ...dados("dois") }, a)).versao, 2);
  assert.equal((await pede("gravar", { serie, versao: 1, ...dados("atrasado") }, a)).status, 409);
  assert.equal((await pede("ler", {}, a)).corpo, "dois");
  assert.equal((await pede("ler", { serie, versao: 2 }, a)).igual, true);
  await pede("gravar", { serie, versao: 2, ...dados("três") }, a);
  assert.deepEqual(db.prepare("SELECT corpo FROM copias").all().map((c) => c.corpo), ["um"]);
});

test("celular de versão antiga espera a atualização, sem perder o passe", async () => {
  const { pede } = ambiente();
  const { passe } = await pede("entrar", { codigo: "certo-123" });
  for (const rota of ["ler", "gravar", "criar"]) assert.equal((await pede(rota, { formato: undefined }, passe)).status, 426);
  assert.equal((await pede("ler", {}, passe)).status, 200);
});

test("arquivo confere o hash, e apagar tudo não deixa nada", async () => {
  const { pede, db, kv } = ambiente();
  const { passe } = await pede("entrar", { codigo: "certo-123" });
  const foto = new Uint8Array([1, 2, 3]), h = Buffer.from(await crypto.subtle.digest("SHA-256", foto)).toString("hex");
  assert.equal((await pede("arquivo/" + "0".repeat(64), foto, passe, "PUT")).status, 400);
  assert.equal((await pede("arquivo/" + h, foto, passe, "PUT")).status, 200);
  assert.deepEqual((await pede("arquivo/" + h, null, passe, "GET")).bytes, foto);
  assert.equal((await pede("arquivo/" + h, null, "", "GET")).status, 401);
  await pede("criar", dados("um", [h]), passe);
  await pede("apagar", { certeza: "apagar tudo" }, passe);
  assert.equal(kv.size, 0);
  for (const t of ["atual", "copias", "arquivos", "aparelhos"]) assert.equal(db.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n, 0);
});

// ---------- juntar dois aparelhos ----------
function itens() {
  const c = vm.createContext({ console, URL, Date, crypto, TextEncoder, setInterval: () => 0, localStorage: { getItem: () => null, setItem() {} }, document: { currentScript: { src: "https://x/a.js?v=1" }, hidden: true } });
  for (const f of ["tinybase-10.1.0.min", "progresso"]) vm.runInContext(ler(`../vila/js/${f}.js`), c);
  vm.runInContext(ler("../vila/casa/gente.js").match(/const EU_NOVO = .*/)[0], c);
  vm.runInContext(ler("../vila/js/nuvem.js").split("// ---------- ligação com o servidor")[0] + "\nglobalThis.I = Itens; globalThis.V = Vila;", c);
  return c;
}
const aparelho = ({ I, V }, nome, corpo) => {
  const a = { e: V.novo(), s: corpo ? I.abre(corpo) : I.nova(), sombra: {} };
  a.mostra = () => { a.e = I.monta(I.le(a.s), a.e); a.sombra = I.desmonta(a.e); };
  a.junta = () => { const m = I.anota(a.s, I.desmonta(a.e), a.sombra, nome); a.sombra = I.desmonta(a.e); return m; };
  a.recebe = (b) => { a.junta(); b.junta(); a.s.merge(I.abre(I.fecha(b.s))); a.mostra(); };
  if (corpo) a.mostra();
  return a;
};
const igual = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));

test("ida e volta não perde nada, e o código da família não sai", () => {
  const c = itens(), a = aparelho(c, "a");
  Object.assign(a.e, { nome: "Teste", moedas: 42, rotinaCompleta: true, liz: { codigo: "segredo-1", acabou: "" }, contatos: [{ nome: "Tia", numero: "1", tipo: "tel", foto: "" }], comidas: [{ id: "c1", nome: "Pão", foto: "" }] });
  a.e.dias["2026-12-25"] = { seg: 60, extra: 0, feitos: { pares: 2 }, rot: { k1: { e: "feito" } }, comi: { almoco: ["ovo"] } };
  a.e.pintura.casa = { 1: 3 }; a.e.adesivos.inicio.push({ id: "gato", x: 1, y: 2, g: 0, t: 1 });
  a.junta();
  const corpo = c.I.fecha(a.s);
  assert.ok(!corpo.includes("segredo-1"));
  const b = aparelho(c, "b", corpo);
  igual({ ...b.e, liz: 0 }, { ...a.e, liz: 0 });
  assert.equal(b.junta(), false); // só receber não conta como mudança
});

test("moedas ganhas e gastas sem internet nos dois se somam", () => {
  const c = itens(), a = aparelho(c, "a"); a.e.moedas = 20; a.junta();
  const b = aparelho(c, "b", c.I.fecha(a.s));
  a.e.moedas += 5; b.e.moedas -= 12; a.e.dias.d = { seg: 10, extra: 0, feitos: { pares: 1 } }; b.e.dias.d = { seg: 5, extra: 0, feitos: { pares: 2 } };
  a.recebe(b); b.recebe(a); a.recebe(b);
  for (const x of [a, b]) { assert.equal(x.e.moedas, 13); assert.equal(x.e.dias.d.seg, 15); assert.equal(x.e.dias.d.feitos.pares, 3); }
});

test("em cada item vale o mais recente, e o que foi apagado não volta", async () => {
  const c = itens(), a = aparelho(c, "a"); a.e.itens = { arvore: true, banco: true }; a.junta();
  const b = aparelho(c, "b", c.I.fecha(a.s));
  a.e.gosto.cor = "azul"; a.junta(); await new Promise((ok) => setTimeout(ok, 5));
  b.e.gosto.cor = "verde"; b.e.gosto.volume = 1; delete b.e.itens.banco; b.junta();
  a.recebe(b); b.recebe(a);
  for (const x of [a, b]) { assert.equal(x.e.gosto.cor, "verde"); assert.equal(x.e.gosto.volume, 1); igual(x.e.itens, { arvore: true }); }
});

test("o valor de fábrica de um campo novo não passa por cima da escolha dela", () => {
  const c = itens(), a = aparelho(c, "a"); a.e.gosto.toque = "sino"; a.junta();
  const b = aparelho(c, "b", c.I.fecha(a.s)); delete b.sombra["gosto|toque"]; b.e.gosto.toque = "gota";
  assert.equal(b.junta(), false);
});

test("a marca do que foi apagado sobrevive a guardar e abrir; a de dias antigos some", () => {
  const c = itens(), a = aparelho(c, "a"); a.e.itens = { banco: true }; a.e.dias["2020-01-01"] = { seg: 5, extra: 0, feitos: {} }; a.junta();
  const velho = c.I.fecha(a.s);
  a.e.itens = {}; a.e.dias = {}; a.junta();
  const corpo = c.I.fecha(a.s), s = c.I.abre(corpo);
  assert.ok(!corpo.includes("2020-01-01"));
  s.merge(c.I.abre(velho));
  assert.ok(!("itens|banco" in c.I.le(s)));
});

const pessoa = (id, mais) => ({ id, nome: id, t: "crianca", c: "sala", x: 1, y: 2, ...mais });
const nomes = (x) => Array.from(x.e.casa.gente, (p) => p.nome).sort();

test("pessoas criadas, mudadas e apagadas em aparelhos diferentes convivem", async () => {
  const c = itens(), a = aparelho(c, "a"); a.e.casa.gente = [pessoa("eu"), pessoa("g1"), pessoa("g2")]; a.junta();
  const b = aparelho(c, "b", c.I.fecha(a.s));
  igual(b.e.casa.gente, a.e.casa.gente);
  a.e.casa.gente.push(pessoa("g3")); a.e.casa.gente[1].corR = "azul"; a.junta(); await new Promise((ok) => setTimeout(ok, 5));
  b.e.casa.gente.push(pessoa("g4")); b.e.casa.gente[1].x = 99; b.e.casa.gente.splice(2, 1); b.e.casa.moveis.cama = 0;
  a.recebe(b); b.recebe(a);
  for (const x of [a, b]) {
    assert.deepEqual(nomes(x), ["eu", "g1", "g3", "g4"]); assert.equal(x.e.casa.gente[0].id, "eu");
    const g1 = x.e.casa.gente.find((p) => p.id === "g1"); assert.equal(g1.corR, "azul"); assert.equal(g1.x, 99); assert.equal(x.e.casa.moveis.cama, 0);
  }
});

test("aparelho novo com dados se junta sem perguntar e sem perder nada", () => {
  const c = itens(), a = aparelho(c, "a");
  a.e.moedas = 50; a.e.gosto.cor = "azul"; a.e.casa.gente = [pessoa("eu"), pessoa("g1")]; a.e.contatos = [{ nome: "Tia", numero: "1" }]; a.e.pintura.peixe = { 0: 1 }; a.junta();
  const n = c.V.novo();
  n.moedas = 7; n.gosto.cor = "rosa"; n.casa.gente = [pessoa("eu", { nome: "outra" }), pessoa("g2")]; n.contatos = [{ nome: "Tia", numero: "1" }, { nome: "Tio", numero: "2" }]; n.pintura = { peixe: { 1: 2 }, sol: { 0: 3 } }; n.itens = { gato: true };
  igual(c.I.une(a.s, n, "n", true), [["gente-eu", "gente-eun"]]); a.mostra();
  assert.equal(a.e.moedas, 57); assert.equal(a.e.gosto.cor, "azul"); assert.deepEqual(nomes(a), ["eu", "g1", "g2", "outra"]);
  assert.equal(a.e.contatos.length, 2); igual(a.e.pintura, { peixe: { 0: 1 }, sol: { 0: 3 } }); igual(a.e.itens, { gato: true });
  igual(a.e.casa.gente.find((p) => p.nome === "outra").em, []);
  c.I.une(a.s, n, "n", false); a.mostra(); assert.equal(a.e.moedas, 57);
});

test("a casa que ia inteira se separa, e quem um aparelho já apagou não volta", () => {
  const c = itens(), casa = (...ids) => JSON.stringify({ ...c.V.novo().casa, gente: ids.map((i) => pessoa(i)), tem: { sofa: true } });
  const s = c.I.nova(); s.setValue("casa", casa("eu", "g1", "g2")); c.I.separaCasa(s, casa("eu", "g3"));
  const a = { e: c.V.novo(), s }; a.e = c.I.monta(c.I.le(s), a.e);
  assert.deepEqual(nomes(a), ["eu", "g1", "g2", "g3"]); igual(a.e.casa.tem, { sofa: true });
  s.delValue("casa|gente|g1"); c.I.separaCasa(s, casa("eu", "g1")); a.e = c.I.monta(c.I.le(s), a.e);
  assert.deepEqual(nomes(a), ["eu", "g2", "g3"]);
});
