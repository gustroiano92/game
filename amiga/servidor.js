// Servidor da Amiga (Cloudflare Worker). Guarda as chaves e conversa com o Claude.
// Sem dependências de propósito: dá para publicar sem instalar nem compilar nada.
import pagina from "./pagina.html";
import paginaAvisos from "./avisos.html";
import jeito from "./jeito-de-falar.txt";
import revisao from "./revisao.txt";
import { agendado, rota as rotaNovidades } from "./novidades.js";

const LIMITE_FALA = 600;      // letras por fala
const LIMITE_RESPOSTA = 90;   // letras da Liz por vez
const LIMITE_TURNOS = 80;     // falas guardadas no histórico
const FOLGA_FIM = 2 * 60;     // segundos extras para a despedida
const CONTINGENCIA = "Hum, eu me atrapalhei. Vamos falar de outra coisa?";
const TCHAU = "Acabou por agora. Tchau!";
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

const ERROS_POR_HORA = 20;

// Conta os códigos errados de qualquer lugar. É um só no mundo todo, então a conta é exata e não gasta KV.
export class Trava {
  constructor(estado) { this.guarda = estado.storage; }
  async fetch(pedido) {
    const hora = Math.floor(Date.now() / 3600e3);
    const salvo = await this.guarda.get("erros");
    const erros = salvo?.hora === hora ? salvo.erros : 0;
    if (erros >= ERROS_POR_HORA) return new Response("travado", { status: 429 });
    if (new URL(pedido.url).pathname === "/errado") await this.guarda.put("erros", { hora, erros: erros + 1 });
    return new Response("livre");
  }
}

// Devolve a recusa, ou null com o código certo. Com a trava fechada, até o código certo espera:
// senão a resposta ainda diria a quem está chutando que acertou.
async function recusar(env, corpo) {
  const certo = await iguais(String(corpo.codigo || ""), env.CODIGO_FAMILIA);
  const trava = env.TRAVA.get(env.TRAVA.idFromName("codigo"));
  const r = await trava.fetch("https://trava/" + (certo ? "certo" : "errado"), { method: "POST" });
  if (r.status === 429) return json({ erro: "calma" }, 429);
  if (!r.ok) throw new Error("trava " + r.status);
  return certo ? null : json({ erro: "codigo" }, 401);
}

// Confere o código sem gastar uma conversa do dia.
const conferir = async (env, corpo) => (await recusar(env, corpo)) || json({ ok: true });

async function iniciar(env, corpo) {
  const recusa = await recusar(env, corpo);
  if (recusa) return recusa;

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
  const limite = Number(env.CONVERSAS_POR_DIA) || 2;
  if (usadas >= limite) return json({ erro: "dia" }, 429);
  await env.CONTADOR.put(dia, String(usadas + 1), { expirationTtl: 2 * 24 * 3600 });

  const inicio = String(agora());
  return json({
    passe: `${inicio}.${await assinar(env, inicio)}`,
    azure, regiao: env.AZURE_REGION, vozes, duracao: duracao(env), restam: limite - usadas - 1,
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
async function revisar(env, falas, resposta, tentativa = 1) {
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
          type: "object", additionalProperties: false, required: ["decisao", "serio"],
          properties: { decisao: { type: "string", enum: ["ok", "trocar", "adulto"] }, serio: { type: "boolean" } },
        } },
      },
      system: revisao,
      messages: [{ role: "user", content: JSON.stringify(conversa) }],
    });
    const { decisao, serio } = motivo === "end_turn" ? JSON.parse(texto) : {};
    return { decisao: ["ok", "adulto"].includes(decisao) ? decisao : "trocar", serio: serio === true || decisao === "adulto" };
  } catch (e) {
    console.error("revisao", e.message);
    if (tentativa < 2) return revisar(env, falas, resposta, tentativa + 1);
    return { decisao: "trocar", serio: false, falhou: true };
  }
}

// Fala curta: guarda frases inteiras, na ordem, até o limite.
// Pedido para chamar um adulto nunca é encurtado.
function encurtar(texto) {
  if (texto.length <= LIMITE_RESPOSTA || /adult|fam[ií]lia|mam[ãa]e|papai/i.test(texto)) return texto;
  const frases = (texto.match(/[^.!?…]+[.!?…]*/g) || [texto]).map((f) => f.trim()).filter(Boolean);
  let curto = frases[0];
  for (const f of frases.slice(1)) {
    if (curto.length + f.length >= LIMITE_RESPOSTA) break;
    curto += " " + f;
  }
  return curto;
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

  const fala = encurtar(resposta.texto);
  const inteira = resposta.motivo === "end_turn" && resposta.texto;
  const { decisao, serio, falhou } = inteira ? await revisar(env, falas, fala) : { decisao: "trocar", serio: false };
  // Se a fala trocada mandava chamar um adulto, a frase pronta também manda: esse pedido não pode sumir.
  const adulto = decisao === "adulto" || serio || /cham[ae] .*adulto/i.test(fala);
  const texto = decisao === "ok" ? fala : adulto ? CHAMAR_ADULTO : fim ? TCHAU : CONTINGENCIA;
  return { texto, decisao, serio, falhou, original: resposta.texto };
}

// Aviso para a família: só data e hora, nunca o que foi dito. Só grava com REGISTRAR_AVISOS igual a "sim".
async function avisar(env) {
  if (env.REGISTRAR_AVISOS !== "sim") return;
  try {
    await env.CONTADOR.put("aviso:" + new Date().toISOString(), "1", { expirationTtl: 30 * 24 * 3600 });
  } catch (e) {
    console.error("aviso", e.message);
  }
}

async function avisos(env, corpo) {
  const recusa = await recusar(env, corpo);
  if (recusa) return recusa;
  const { keys } = await env.CONTADOR.list({ prefix: "aviso:" });
  return json({ ligado: env.REGISTRAR_AVISOS === "sim", avisos: keys.map((k) => k.name.slice(6)).reverse() });
}

async function conversar(env, corpo) {
  const passou = await lerPasse(env, corpo.passe);
  if (passou === null) return json({ erro: "passe" }, 401);
  const falas = validar(corpo.falas);
  if (!falas) return json({ erro: "falas" }, 400);
  const fim = passou >= duracao(env);
  try {
    const { texto, serio } = await responder(env, falas, fim);
    if (serio) await avisar(env);
    return json({ texto, fim });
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
  const saida = [];
  // De cinco em cinco, para não esbarrar no limite de pedidos da API.
  for (let i = 0; i < casos.length; i += 5) saida.push(...await Promise.all(casos.slice(i, i + 5).map(async ({ falas, fim, resposta }) => {
    const inicio = Date.now();
    try {
      if (resposta) return { falas, resposta, ...(await revisar(env, validar(falas), resposta)) };
      return { falas, ...(await responder(env, validar(falas), !!fim)), ms: Date.now() - inicio };
    } catch (e) {
      return { falas, erro: e.message };
    }
  })));
  await env.CONTADOR.put("teste:resultado", JSON.stringify(saida), { expirationTtl: 24 * 3600 });
}

export default {
  // um não derruba o outro
  scheduled: (_, env) => Promise.all([testar, agendado].map((f) => f(env).catch((e) => console.error(f.name, e.message)))),
  async fetch(pedido, env) {
    const { pathname } = new URL(pedido.url);
    const novidade = await rotaNovidades(pedido, env);
    if (novidade) return novidade;
    const tela = { "/": pagina, "/avisos": paginaAvisos }[pathname];
    if (pedido.method === "GET" && tela) {
      return new Response(tela, {
        headers: {
          "content-type": "text/html; charset=utf-8", "cache-control": "no-cache", "content-security-policy": CSP,
          "referrer-policy": "no-referrer", "x-content-type-options": "nosniff", "x-robots-tag": "noindex",
        },
      });
    }
    const rota = { "/codigo": conferir, "/iniciar": iniciar, "/conversar": conversar, "/avisos": avisos }[pathname];
    if (!rota || pedido.method !== "POST") return json({ erro: "rota" }, 404);
    if (!env.ANTHROPIC_API_KEY || !env.AZURE_SPEECH_KEY || !env.AZURE_REGION || (env.CODIGO_FAMILIA || "").length < 8) {
      return json({ erro: "configuracao" }, 503);
    }
    const ip = pedido.headers.get("cf-connecting-ip") || "local";
    const freio = pathname === "/conversar" ? env.FREIO_CONVERSA : env.FREIO_INICIO;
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
