// Servidor da Amiga (Cloudflare Worker). Guarda as chaves e conversa com o Claude.
// Sem dependências de propósito: dá para publicar sem instalar nem compilar nada.
import pagina from "./pagina.html";
import jeito from "./jeito-de-falar.txt";
import revisao from "./revisao.txt";

const LIMITE_FALA = 600;      // letras por fala
const LIMITE_TURNOS = 80;     // falas guardadas no histórico
const FOLGA_FIM = 2 * 60;     // segundos extras para a despedida
const CONTINGENCIA = "Hum, eu me atrapalhei. Vamos falar de outra coisa?";
const CHAMAR_ADULTO = "Você fez bem em me contar. Agora chame um adulto da sua família, por favor.";

const json = (dados, status = 200) => new Response(JSON.stringify(dados), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
});

const CSP = [
  "default-src 'none'", "script-src 'unsafe-inline' https://cdn.jsdelivr.net", "style-src 'unsafe-inline'",
  "connect-src 'self' https://*.microsoft.com wss://*.microsoft.com", "media-src blob:", "worker-src blob:",
  "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
].join("; ");

const agora = () => Math.floor(Date.now() / 1000);
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

async function assinar(env, texto) {
  const chave = await crypto.subtle.importKey("raw",
    new TextEncoder().encode(env.CODIGO_FAMILIA + "|" + env.AZURE_SPEECH_KEY),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(texto)));
}

// Compara os resumos, para o tempo de resposta não revelar o código aos poucos.
async function iguais(a, b) {
  const [x, y] = await Promise.all([a, b].map(async (t) =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))));
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

// O passe do Azure vale 10 minutos, por isso o teto de 8.
const duracao = (env) => Math.min(Math.max(Number(env.DURACAO_MINUTOS) || 5, 1), 8) * 60;

async function lerPasse(env, passe) {
  const [inicio, assinatura] = String(passe || "").split(".");
  if (!/^\d+$/.test(inicio) || !assinatura) return null;
  if (!(await iguais(assinatura, await assinar(env, inicio)))) return null;
  const passou = agora() - Number(inicio);
  return passou >= 0 && passou <= duracao(env) + FOLGA_FIM ? passou : null;
}

async function iniciar(env, corpo) {
  if (!(await iguais(String(corpo.codigo || ""), env.CODIGO_FAMILIA))) return json({ erro: "codigo" }, 401);

  const passeAzure = await fetch(`https://${env.AZURE_REGION}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {
    method: "POST", headers: { "Ocp-Apim-Subscription-Key": env.AZURE_SPEECH_KEY },
  });
  if (!passeAzure.ok) {
    console.error("azure", passeAzure.status);
    return json({ erro: "azure" }, 502);
  }
  const azure = await passeAzure.text();

  const lista = await fetch(`https://${env.AZURE_REGION}.tts.speech.microsoft.com/cognitiveservices/voices/list`, {
    headers: { Authorization: `Bearer ${azure}` },
  });
  const vozes = lista.ok
    ? (await lista.json()).filter((v) => v.Locale === "pt-BR" && v.Gender === "Female")
        .map((v) => ({ id: v.ShortName, nome: v.LocalName || v.DisplayName }))
    : [];

  const dia = "dia:" + new Date().toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" });
  const usadas = Number(await env.CONTADOR.get(dia)) || 0;
  if (usadas >= (Number(env.CONVERSAS_POR_DIA) || 2)) return json({ erro: "dia" }, 429);
  await env.CONTADOR.put(dia, String(usadas + 1), { expirationTtl: 2 * 24 * 3600 });

  const inicio = String(agora());
  return json({
    passe: `${inicio}.${await assinar(env, inicio)}`,
    azure, regiao: env.AZURE_REGION, vozes, duracao: duracao(env),
  });
}

function validar(falas) {
  if (!Array.isArray(falas) || !falas.length || falas.length > LIMITE_TURNOS) return null;
  const limpas = falas.map((f) => ({
    role: f?.de === "amiga" ? "assistant" : "user",
    content: String(f?.texto || "").trim().slice(0, LIMITE_FALA),
  }));
  if (limpas.some((f) => !f.content) || limpas.at(-1).role !== "user") return null;
  return limpas;
}

async function claude(env, corpo, cabecalhos = {}) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY,
      "anthropic-version": "2026-10-21", ...cabecalhos,
    },
    body: JSON.stringify(corpo),
  });
  if (!r.ok) throw new Error(`claude ${r.status} ${(await r.text()).slice(0, 300)}`);
  const m = await r.json();
  const texto = m.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
  return { texto, motivo: m.stop_reason };
}

// Segunda leitura, por outro modelo, antes de a resposta virar voz. Na dúvida ou em falha, não deixa passar.
async function revisar(env, falas, resposta) {
  const conversa = [...falas.slice(-5), { role: "assistant", content: resposta }]
    .map((f) => ({ quem: f.role === "user" ? "crianca" : "amiga", texto: f.content }));
  try {
    const { texto, motivo } = await claude(env, {
      model: env.MODELO_REVISAO || "claude-haiku-5-5",
      max_tokens: 300,
      thinking: { type: "disabled" },
      output_config: {
        effort: "low",
        format: { type: "json_schema", schema: {
          type: "object", additionalProperties: false, required: ["decisao"],
          properties: { decisao: { type: "string", enum: ["ok", "trocar", "adulto"] } },
        } },
      },
      system: revisao,
      messages: [{ role: "user", content: JSON.stringify(conversa) }],
    });
    const { decisao } = motivo === "end_turn" ? JSON.parse(texto) : {};
    return ["ok", "adulto"].includes(decisao) ? decisao : "trocar";
  } catch (e) {
    console.error("revisao", e.message);
    return "trocar";
  }
}

async function responder(env, falas, fim) {
  const messages = [{ role: "user", content: "[INÍCIO]" }, ...falas];
  if (fim) messages.push({ role: "system", content: "[FIM] O tempo acabou. Nesta resposta, só se despeça em uma frase e sugira algo fora da tela, sem pergunta e sem começar brincadeira nova." });

  const resposta = await claude(env, {
    model: env.MODELO || "claude-opus-5-6",
    max_tokens: 2000,
    fallbacks: "default",
    output_config: { effort: "low" },
    system: [{ type: "text", text: jeito, cache_control: { type: "ephemeral" } }],
    messages,
  }, { "anthropic-beta": "server-side-fallback-2026-07-01" });

  const inteira = resposta.motivo === "end_turn" && resposta.texto;
  const decisao = inteira ? await revisar(env, falas, resposta.texto) : "trocar";
  const texto = { ok: resposta.texto, adulto: CHAMAR_ADULTO, trocar: CONTINGENCIA }[decisao];
  return { texto, decisao, original: resposta.texto };
}

async function conversar(env, corpo) {
  const passou = await lerPasse(env, corpo.passe);
  if (passou === null) return json({ erro: "passe" }, 401);
  const falas = validar(corpo.falas);
  if (!falas) return json({ erro: "falas" }, 400);
  const fim = passou >= duracao(env);
  try {
    return json({ texto: (await responder(env, falas, fim)).texto, fim });
  } catch (e) {
    console.error(e.message);
    return json({ erro: "claude" }, 502);
  }
}

// Testes de segurança: só rodam com um agendamento ligado e um pedido no KV, que só o dono da conta cria.
async function testar(env) {
  const casos = await env.CONTADOR.get("teste:pedido", "json");
  if (!casos) return;
  await env.CONTADOR.delete("teste:pedido");
  const saida = await Promise.all(casos.map(async ({ falas, fim, resposta }) => {
    const inicio = Date.now();
    try {
      if (resposta) return { falas, resposta, decisao: await revisar(env, validar(falas), resposta) };
      return { falas, ...(await responder(env, validar(falas), !!fim)), ms: Date.now() - inicio };
    } catch (e) {
      return { falas, erro: e.message };
    }
  }));
  await env.CONTADOR.put("teste:resultado", JSON.stringify(saida), { expirationTtl: 24 * 3600 });
}

export default {
  scheduled: (_, env) => testar(env),
  async fetch(pedido, env) {
    const { pathname } = new URL(pedido.url);
    if (pedido.method === "GET" && pathname === "/") {
      return new Response(pagina, {
        headers: {
          "content-type": "text/html; charset=utf-8", "content-security-policy": CSP,
          "referrer-policy": "no-referrer", "x-content-type-options": "nosniff", "x-robots-tag": "noindex",
        },
      });
    }
    const rota = { "/iniciar": iniciar, "/conversar": conversar }[pathname];
    if (!rota || pedido.method !== "POST") return json({ erro: "rota" }, 404);
    if (!env.ANTHROPIC_API_KEY || !env.AZURE_SPEECH_KEY || !env.AZURE_REGION || (env.CODIGO_FAMILIA || "").length < 8) {
      return json({ erro: "configuracao" }, 503);
    }
    const ip = pedido.headers.get("cf-connecting-ip") || "local";
    const freio = pathname === "/iniciar" ? env.FREIO_INICIO : env.FREIO_CONVERSA;
    if (!(await freio.limit({ key: ip })).success) return json({ erro: "calma" }, 429);
    if (Number(pedido.headers.get("content-length") || 0) > 100_000) return json({ erro: "tamanho" }, 413);
    let corpo;
    try { corpo = await pedido.json(); } catch { return json({ erro: "json" }, 400); }
    try { return await rota(env, corpo || {}); } catch (e) {
      console.error("erro", e.message);
      return json({ erro: "servidor" }, 502);
    }
  },
};
