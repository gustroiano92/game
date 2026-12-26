// Guarda o progresso do celular, para continuar em qualquer aparelho (Cloudflare Worker com D1 e KV).
// Só o Worker `celular` chama este, em /guarda/*. O código da família é conferido pelo Worker da Liz.
// Nada do que é guardado aparece em log.
const DIA = 864e5, HORA = 36e5;
const ERROS_POR_HORA = 10;           // códigos errados, somando todos os lugares
const MAX_CORPO = 1_800_000;         // o D1 aceita até 2 MB por linha
const MAX_ARQUIVO = 4_000_000, MAX_TOTAL = 900_000_000; // o KV gratuito tem 1 GB
const ARQUIVOS_POR_DIA = 400;        // o KV gratuito aceita 1.000 gravações por dia, e a Liz também usa
const COPIA_DIARIA = 7 * DIA, COPIA_TROCA = 30 * DIA;

const json = (dados, status = 200) => new Response(JSON.stringify(dados), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
});
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const resumir = async (t) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
const aleatorio = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));

async function entrar(env, pedido) {
  const codigo = String((await pedido.json()).codigo || "").slice(0, 200), agora = Date.now();
  if (!codigo) return json({ erro: "codigo" }, 401);
  // a tentativa conta antes de conferir; assim, muitas ao mesmo tempo não passam da trava
  const { meta } = await env.BANCO.prepare("INSERT INTO tentativas (quando) VALUES (?)").bind(agora).run();
  const { n } = await env.BANCO.prepare("SELECT COUNT(*) n FROM tentativas WHERE quando > ?").bind(agora - HORA).first();
  if (n > ERROS_POR_HORA) return json({ erro: "calma" }, 429);
  const r = await env.LIZ.fetch("https://liz/codigo", {
    method: "POST", body: JSON.stringify({ codigo }),
    headers: { "content-type": "application/json", "cf-connecting-ip": pedido.headers.get("cf-connecting-ip") || "guarda" },
  });
  if (r.status !== 200) return json({ erro: r.status === 401 ? "codigo" : r.status === 429 ? "calma" : "servidor" }, [401, 429].includes(r.status) ? r.status : 502);
  const passe = aleatorio(32);
  await env.BANCO.batch([
    env.BANCO.prepare("DELETE FROM tentativas WHERE id = ? OR quando < ?").bind(meta.last_row_id, agora - DIA),
    env.BANCO.prepare("INSERT INTO aparelhos (passe, quando) VALUES (?, ?)").bind(await resumir(passe), agora),
  ]);
  return json({ passe, atual: await env.BANCO.prepare("SELECT serie, versao, resumo, quando FROM atual").first() });
}

const valido = (c) => typeof c.corpo === "string" && c.corpo && typeof c.resumo === "string" && c.resumo.length < 1000
  && Array.isArray(c.arquivos) && c.arquivos.length < 20000 && c.arquivos.every((h) => /^[0-9a-f]{64}$/.test(h));

// o que ninguém usa mais fica 30 dias, que é o tempo das cópias, e depois é apagado
const marcaSoltos = (env, arquivos) => {
  const usados = JSON.stringify(arquivos);
  return [
    env.BANCO.prepare("UPDATE arquivos SET solto = NULL WHERE solto IS NOT NULL AND hash IN (SELECT value FROM json_each(?))").bind(usados),
    env.BANCO.prepare("UPDATE arquivos SET solto = ? WHERE solto IS NULL AND quando < ? AND hash NOT IN (SELECT value FROM json_each(?))").bind(Date.now(), Date.now() - HORA, usados),
  ];
};

async function limpa(env) {
  const agora = Date.now();
  await env.BANCO.prepare("DELETE FROM copias WHERE (motivo = 'dia' AND quando < ?) OR quando < ?").bind(agora - COPIA_DIARIA, agora - COPIA_TROCA).run();
  const { results } = await env.BANCO.prepare("SELECT hash FROM arquivos WHERE solto < ? LIMIT 20").bind(agora - COPIA_TROCA).all();
  for (const { hash } of results) {
    await env.ARQUIVOS.delete(hash);
    await env.BANCO.prepare("DELETE FROM arquivos WHERE hash = ?").bind(hash).run();
  }
}

const ROTAS = {
  async ler(env, c) {
    const a = await env.BANCO.prepare("SELECT serie, versao FROM atual").first();
    if (!a) return json({ vazio: true });
    if (a.serie === c.serie && a.versao === c.versao) return json({ igual: true });
    return json(await env.BANCO.prepare("SELECT serie, versao, corpo, resumo, quando FROM atual").first());
  },
  // só grava por cima da versão que o aparelho já juntou; senão ele lê, junta e tenta de novo
  async gravar(env, c, ctx) {
    if (!valido(c)) return json({ erro: "dados" }, 400);
    const agora = Date.now();
    const r = await env.BANCO.batch([
      env.BANCO.prepare(`INSERT INTO copias (motivo, corpo, resumo, quando) SELECT 'dia', corpo, resumo, ?1 FROM atual
        WHERE serie = ?2 AND versao = ?3 AND NOT EXISTS (SELECT 1 FROM copias WHERE motivo = 'dia' AND quando > ?1 - ${DIA})`).bind(agora, c.serie, c.versao),
      env.BANCO.prepare("UPDATE atual SET versao = versao + 1, corpo = ?, resumo = ?, quando = ? WHERE serie = ? AND versao = ?").bind(c.corpo, c.resumo, agora, c.serie, c.versao),
    ]);
    if (!r[1].meta.changes) return json({ erro: "mudou" }, 409);
    await env.BANCO.batch(marcaSoltos(env, c.arquivos));
    if (r[0].meta.changes) ctx.waitUntil(limpa(env).catch((e) => console.error("limpa", e.name)));
    return json({ versao: c.versao + 1 });
  },
  // começa uma série nova; a que estava aqui vira cópia. `serie` e `versao` são as que o adulto viu na tela
  async trocar(env, c) {
    if (!valido(c)) return json({ erro: "dados" }, 400);
    const agora = Date.now(), serie = aleatorio(8);
    const r = await env.BANCO.batch(c.serie ? [
      env.BANCO.prepare("INSERT INTO copias (motivo, corpo, resumo, quando) SELECT 'troca', corpo, resumo, ? FROM atual WHERE serie = ? AND versao = ?").bind(agora, c.serie, c.versao),
      env.BANCO.prepare("UPDATE atual SET serie = ?, versao = 1, corpo = ?, resumo = ?, quando = ? WHERE serie = ? AND versao = ?").bind(serie, c.corpo, c.resumo, agora, c.serie, c.versao),
    ] : [env.BANCO.prepare("INSERT OR IGNORE INTO atual (id, serie, versao, corpo, resumo, quando) VALUES (1, ?, 1, ?, ?, ?)").bind(serie, c.corpo, c.resumo, agora)]);
    if (!r.at(-1).meta.changes) return json({ erro: "mudou" }, 409);
    await env.BANCO.batch(marcaSoltos(env, c.arquivos));
    return json({ serie, versao: 1 });
  },
  // o que havia em um aparelho antes de ele passar a usar o da nuvem
  async copiar(env, c) {
    if (!valido(c)) return json({ erro: "dados" }, 400);
    await env.BANCO.prepare("INSERT INTO copias (motivo, corpo, resumo, quando) VALUES ('aparelho', ?, ?, ?)").bind(c.corpo, c.resumo, Date.now()).run();
    return json({ ok: true });
  },
  async copias(env) {
    return json({ copias: (await env.BANCO.prepare("SELECT id, motivo, resumo, quando FROM copias ORDER BY quando DESC LIMIT 40").all()).results });
  },
  async copia(env, c) {
    const r = await env.BANCO.prepare("SELECT corpo FROM copias WHERE id = ?").bind(Number(c.id) || 0).first();
    return r ? json(r) : json({ erro: "copia" }, 404);
  },
  async sair(env, c, ctx, passe) {
    await env.BANCO.prepare("DELETE FROM aparelhos WHERE passe = ?").bind(passe).run();
    return json({ ok: true });
  },
  // apaga tudo e desliga os outros aparelhos; o que está em cada um continua lá
  async apagar(env, c) {
    if (c.certeza !== "apagar tudo") return json({ erro: "dados" }, 400);
    await env.BANCO.batch(["atual", "copias"].map((t) => env.BANCO.prepare(`DELETE FROM ${t}`)));
    // em partes, pelo limite de chamadas por pedido do plano gratuito; o aparelho repete até acabar
    const { results } = await env.BANCO.prepare("SELECT hash FROM arquivos LIMIT 40").all();
    await Promise.all(results.map(({ hash }) => env.ARQUIVOS.delete(hash)));
    await env.BANCO.prepare("DELETE FROM arquivos WHERE hash IN (SELECT value FROM json_each(?))").bind(JSON.stringify(results.map((r) => r.hash))).run();
    if (results.length === 40) return json({ falta: true });
    await env.BANCO.prepare("DELETE FROM aparelhos").run();
    return json({ ok: true });
  },
};

async function arquivo(env, pedido, hash) {
  if (pedido.method === "GET") {
    const corpo = await env.ARQUIVOS.get(hash, "stream");
    return corpo ? new Response(corpo, { headers: { "content-type": "application/octet-stream", "cache-control": "private, no-store", "x-content-type-options": "nosniff" } }) : json({ erro: "arquivo" }, 404);
  }
  if (pedido.method !== "PUT") return json({ erro: "rota" }, 404);
  if (Number(pedido.headers.get("content-length") || 0) > MAX_ARQUIVO) return json({ erro: "tamanho" }, 413);
  if (await env.BANCO.prepare("SELECT 1 FROM arquivos WHERE hash = ?").bind(hash).first()) return json({ ok: true });
  const { total, hoje } = await env.BANCO.prepare("SELECT COALESCE(SUM(bytes), 0) total, COALESCE(SUM(quando > ?), 0) hoje FROM arquivos").bind(Date.now() - DIA).first();
  const dados = await pedido.arrayBuffer();
  if (!dados.byteLength || dados.byteLength > MAX_ARQUIVO) return json({ erro: "tamanho" }, 413);
  if (total + dados.byteLength > MAX_TOTAL) return json({ erro: "cheio" }, 507);
  if (hoje >= ARQUIVOS_POR_DIA) return json({ erro: "amanha" }, 429);
  if (hex(await crypto.subtle.digest("SHA-256", dados)) !== hash) return json({ erro: "dados" }, 400);
  await env.ARQUIVOS.put(hash, dados);
  await env.BANCO.prepare("INSERT OR IGNORE INTO arquivos (hash, bytes, quando) VALUES (?, ?, ?)").bind(hash, dados.byteLength, Date.now()).run();
  return json({ ok: true });
}

export default {
  async fetch(pedido, env, ctx) {
    const [, , rota = "", hash = ""] = new URL(pedido.url).pathname.split("/"); // /guarda/<rota>/<hash>
    try {
      if (rota === "entrar" && pedido.method === "POST") return await entrar(env, pedido);
      const passe = await resumir((pedido.headers.get("authorization") || "").replace(/^Bearer /, ""));
      if (!(await env.BANCO.prepare("SELECT 1 FROM aparelhos WHERE passe = ?").bind(passe).first())) return json({ erro: "passe" }, 401);
      if (rota === "arquivo" && /^[0-9a-f]{64}$/.test(hash)) return await arquivo(env, pedido, hash);
      if (pedido.method !== "POST" || !Object.hasOwn(ROTAS, rota)) return json({ erro: "rota" }, 404);
      if (Number(pedido.headers.get("content-length") || 0) > MAX_CORPO) return json({ erro: "tamanho" }, 413);
      return await ROTAS[rota](env, (await pedido.json()) || {}, ctx, passe);
    } catch (e) {
      console.error("erro", rota.slice(0, 20), e.name);
      return json({ erro: "servidor" }, 502);
    }
  },
};
