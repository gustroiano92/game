// Servidor da Amiga (Cloudflare Worker). Guarda as chaves e conversa com o Claude.
// Sem dependências de propósito: dá para publicar sem instalar nem compilar nada.
import pagina from "./pagina.html";
import jeito from "./jeito-de-falar.txt";

const LIMITE_FALA = 600;      // letras por fala
const LIMITE_TURNOS = 80;     // falas guardadas no histórico
const FOLGA_FIM = 2 * 60;     // segundos extras para a despedida
const CONTINGENCIA = "Hum, eu me atrapalhei. Vamos falar de outra coisa?";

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

// Lê os eventos do Claude e repassa só o texto que será falado.
function soTexto(corpo) {
  const leitor = corpo.pipeThrough(new TextDecoderStream()).getReader();
  const saida = new TextEncoder();
  return new ReadableStream({
    async start(controle) {
      let resto = "", falou = false, motivo = null;
      try {
        for (;;) {
          const { done, value } = await leitor.read();
          if (done) break;
          resto += value;
          const linhas = resto.split("\n");
          resto = linhas.pop();
          for (const linha of linhas) {
            if (!linha.startsWith("data:")) continue;
            const ev = JSON.parse(linha.slice(5));
            if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") {
              falou = true;
              controle.enqueue(saida.encode(ev.delta.text));
            } else if (ev.type === "message_delta") motivo = ev.delta.stop_reason ?? motivo;
            else if (ev.type === "error") throw new Error(ev.error?.type || "stream");
          }
        }
      } catch (e) {
        console.error("claude", e.message);
      }
      if (!falou || motivo === "refusal") controle.enqueue(saida.encode((falou ? " " : "") + CONTINGENCIA));
      controle.close();
    },
    cancel: () => leitor.cancel(),
  });
}

async function conversar(env, corpo) {
  const passou = await lerPasse(env, corpo.passe);
  if (passou === null) return json({ erro: "passe" }, 401);
  const falas = validar(corpo.falas);
  if (!falas) return json({ erro: "falas" }, 400);

  const fim = passou >= duracao(env);
  const messages = [{ role: "user", content: "[INÍCIO]" }, ...falas];
  if (fim) messages.push({ role: "system", content: "[FIM]" });

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": env.ANTHROPIC_API_KEY,
      "anthropic-version": "2026-10-21",
      "anthropic-beta": "server-side-fallback-2026-07-01",
    },
    body: JSON.stringify({
      model: env.MODELO || "claude-opus-5-6",
      max_tokens: 2000,
      stream: true,
      fallbacks: "default",
      output_config: { effort: "low" },
      system: [{ type: "text", text: jeito, cache_control: { type: "ephemeral" } }],
      messages,
    }),
  });
  if (!r.ok) {
    console.error("claude", r.status, (await r.text()).slice(0, 300));
    return json({ erro: "claude" }, 502);
  }
  return new Response(soTexto(r.body), {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-fim": fim ? "1" : "0" },
  });
}

export default {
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
