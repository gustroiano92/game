// node --test cinema-servidor/servidor.test.mjs  (Node 22 ou mais novo)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import servidor, { leLink } from "./servidor.js";

const UC = "UC" + "a".repeat(22);
function ambiente() {
  const db = new DatabaseSync(":memory:"); db.exec(readFileSync(new URL("./esquema.sql", import.meta.url), "utf8"));
  const prepare = (sql) => { let v = []; const eu = { bind: (...x) => (v = x, eu), first: async () => db.prepare(sql).get(...v) ?? null, roda: () => db.prepare(sql).run(...v) }; return eu; };
  const env = { YOUTUBE_KEY: "teste", BANCO: { prepare, batch: async (l) => l.map((x) => x.roda()) } };
  const pede = async (c) => { const r = await servidor.fetch(new Request("https://x/cinema/" + c), env); return { status: r.status, ...(await r.json()) }; };
  return { db, env, pede };
}
const video = (id, duration, mais = {}) => ({ id, snippet: { title: "V " + id, liveBroadcastContent: "none" }, contentDetails: { duration }, status: { embeddable: true, privacyStatus: "public", madeForKids: true, ...mais } });
let chamadas = 0, quebrado = false;
globalThis.fetch = async (url) => {
  chamadas++; if (quebrado) return new Response("{}", { status: 500 });
  const u = new URL(url), rota = u.pathname.split("/").pop();
  const items = { channels: [{ id: UC, snippet: { title: "Canal" }, contentDetails: { relatedPlaylists: { uploads: "UU1" } } }],
    playlistItems: ["a", "b", "c", "d", "e"].map((videoId) => ({ contentDetails: { videoId } })),
    videos: [video("a", "PT10M5S"), video("b", "PT2M59S"), video("c", "PT1H2M"), video("d", "PT9M", { embeddable: false }), video("e", "PT5M", { madeForKids: false })] }[rota];
  return new Response(JSON.stringify({ items }));
};

test("tira Shorts e o que não abre fora do YouTube, e guarda a lista", async () => {
  const { pede } = ambiente(); chamadas = 0;
  const r = await pede("canal/" + UC);
  assert.deepEqual(r.videos.map((v) => v.slice(0, 2)), [["a", 605], ["c", 3720], ["e", 300]]);
  assert.equal(r.infantis, 2);
  const antes = chamadas; await pede("canal/" + UC); assert.equal(chamadas, antes);
});
test("com o YouTube fora do ar, vale a lista guardada", async () => {
  const { pede, db } = ambiente(); await pede("canal/" + UC);
  db.exec("UPDATE listas SET quando = quando - 90000000"); quebrado = true;
  assert.equal((await pede("canal/" + UC)).videos.length, 3); quebrado = false;
});
test("lê os links de canal, lista e vídeo, e recusa o resto", async () => {
  assert.deepEqual(leLink("https://www.youtube.com/@canal/videos"), { arroba: "@canal" });
  assert.deepEqual(leLink("@canal"), { arroba: "@canal" });
  assert.deepEqual(leLink("https://youtu.be/abcdefghijk?si=1"), { video: "abcdefghijk" });
  assert.deepEqual(leLink("youtube.com/playlist?list=PLabcdefghijkl"), { lista: "PLabcdefghijkl" });
  for (const l of ["https://exemplo.com/@canal", "youtube.com/results?search_query=x", "oi", ""]) assert.equal(leLink(l), null);
  const { pede } = ambiente(); const r = await pede("busca?link=" + encodeURIComponent("youtube.com/@canal"));
  assert.equal(r.id, UC); assert.equal(r.filmes, 3);
});
test("para no limite do dia e avisa quando falta a chave", async () => {
  const { pede, db, env } = ambiente(); db.prepare("INSERT INTO uso VALUES (?, 300)").run(new Date().toISOString().slice(0, 10));
  assert.equal((await pede("canal/" + UC)).status, 429);
  env.YOUTUBE_KEY = ""; assert.equal((await pede("canal/" + UC)).erro, "chave");
});
