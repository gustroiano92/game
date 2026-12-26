// Novidades do dia do celular (vila/js/hoje.js). Uma vez por dia, de madrugada, o Claude escreve um pacote,
// outro modelo revisa, o Azure grava as falas e tudo fica guardado no KV. O celular só lê o que está pronto:
// nenhum pedido dele chama o Claude ou o Azure. Do Claude vêm só dados, conferidos aqui; nunca código ou HTML.
import instrucoes from "./novidades.txt";
import revisao from "./novidades-revisao.txt";

const VOZ = "pt-BR-LeticiaNeural";
const GUARDA = 45 * 24 * 3600;  // segundos que pacotes e falas ficam no KV
const LEMBRA = 60;              // desenhos que não podem se repetir
const RESERVA = 0.6;            // dólares que precisam sobrar no teto para começar um pacote
// dólares por milhão de tokens: entrada, saída, leitura do cache, escrita no cache
const PRECOS = { "claude-opus-5-6": [4, 20, 0.2, 5], "claude-sonnet-5-6": [2, 10, 0.1, 2.5], "claude-haiku-5-5": [0.1, 0.5, 0.01, 0.125] };
const PRECO_ALTO = [5, 25, 0.5, 6.25]; // modelo fora da lista: conta por cima

const ASSUNTOS = ["bicho da fazenda", "comidinha", "bicho do mar", "coisa que anda ou voa e leva gente", "bicho da floresta", "robô, máquina ou invenção divertida",
  "inseto ou bichinho do jardim", "brinquedo", "coisa do céu ou do espaço", "bicho de estimação", "instrumento de música", "fruta, planta ou flor", "bicho de lugar frio ou quente", "casa, castelo ou lugar gostoso", "roupa ou coisa de usar"];
const AMIGOS = ["cao", "coelho", "borboleta", "gato", "urso", "peixe"];
const COISAS = ["bolinho", "flor", "estrela", "bola", "pizza", "laco", "morango", "foguete", "pao", "sorvete", "maca"];
const QUANTOS = [8, 12, 6, 15, 10, 18, 7, 13, 9, 20, 11, 16, 14, 17, 19];
// em dias alternados, a pergunta da letra vira "onde está escrito"; a lista tem tamanho ímpar para todas saírem
const PALAVRAS = ["bola", "gato", "flor", "pizza", "lua", "urso", "pao", "coelho", "maca", "peixe", "laco"];
export const CORES = ["vermelho", "laranja", "amarelo", "verde", "azul", "roxo", "rosa", "marrom"];
export const FUNDOS = ["campo", "praia", "mar", "ceu", "noite", "quarto", "cozinha", "rua"];
// figuras que o celular já sabe desenhar, com o nome falado
export const FIGURAS = { gato: "gato", cao: "cachorro", coelho: "coelho", peixe: "peixe", urso: "urso", borboleta: "borboleta", flor: "flor", maca: "maçã", pao: "pão",
  pizza: "pizza", sorvete: "sorvete", morango: "morango", bolinho: "bolinho", bola: "bola", estrela: "estrela", lua: "lua", foguete: "foguete", coracao: "coração", laco: "laço" };
const IDS = Object.keys(FIGURAS);

const texto = { type: "string" };
const objeto = (properties) => ({ type: "object", additionalProperties: false, required: Object.keys(properties), properties });
const lista = (items) => ({ type: "array", items });
const um = (valores) => ({ type: "string", enum: valores });
const ESQUEMA = objeto({
  desenho: objeto({ nome: texto, partes: lista(objeto({ nome: texto, cor: um(CORES), formas: lista(texto) })), traco: lista(texto) }),
  historia: objeto({ titulo: texto, cenas: lista(objeto({ fundo: um(FUNDOS), figuras: lista(um(["dia", ...IDS])), fala: texto })) }),
  contar: objeto({ figura: um(IDS), quantos: { type: "integer", enum: Array.from({ length: 20 }, (_, i) => i + 1) } }),
  pergunta: objeto({ fala: texto, certa: um(["dia", ...IDS]), errada: um(IDS) }),
  missao: objeto({ fala: texto, figura: um(["dia", ...IDS]) }),
});

// ---------- conferência: o que não passa aqui não chega ao celular ----------
const FRASE = /^[\p{L}\p{N} ,.!?:;-]+$/u;
const PROIBIDO = /\b(mat(ar|ou)|morr\w*|mort[eo]s?|sangue|arma|faca|tiro|fogo|rem[ée]dio|segredo|senha|endere[çc]o|telefone|dinheiro|compr(ar|e|ou)|cerveja|vinho|cigarro|droga|beij\w* na boca|namorad\w*|deus|jesus|diabo|inferno|burr[oa]|idiota|fei[oa]|gord[oa]|youtube|tiktok|instagram|http\w*|www)\b/iu;
const falha = (oque) => { throw new Error("conferência: " + oque); };
function frase(t, minimo, maximo, onde) {
  const s = String(t ?? "").trim().replace(/\s+/g, " ");
  if (s.length < minimo || s.length > maximo) falha(`tamanho de ${onde} (${s.length})`);
  if (!FRASE.test(s)) falha(`letra estranha em ${onde}`);
  if (PROIBIDO.test(s)) falha(`palavra em ${onde}`);
  return s;
}
const quantas = (l, a, b, onde) => { if (!Array.isArray(l) || l.length < a || l.length > b) falha(`quantidade em ${onde}`); return l; };
const NUM = "-?\\d{1,3}(?:\\.\\d{1,2})?";
const CIRCULO = new RegExp(`^circulo( ${NUM}){3}$`), ELIPSE = new RegExp(`^elipse( ${NUM}){5}$`);
const CAMINHO = /^caminho M[\d\s.,MLHVCQAZ-]{4,600}$/;
function forma(f, onde) {
  const s = String(f ?? "").trim().replace(/\s+/g, " ");
  if (!CIRCULO.test(s) && !ELIPSE.test(s) && !CAMINHO.test(s)) falha(`forma em ${onde}`);
  if ((s.match(/-?\d+(\.\d+)?/g) || []).some((n) => Math.abs(n) > 360)) falha(`medida em ${onde}`);
  return s;
}
export function conferir(p) {
  const partes = quantas(p?.desenho?.partes, 4, 9, "partes").map((x) => ({
    nome: frase(x.nome, 2, 40, "parte"), cor: CORES.includes(x.cor) ? x.cor : falha("cor"),
    formas: quantas(x.formas, 1, 6, "formas").map((f) => { const s = forma(f, "parte"); return s.startsWith("caminho") && !s.endsWith("Z") ? s + " Z" : s; }),
  }));
  if (new Set(partes.map((x) => x.cor)).size < 2) falha("cores iguais");
  const traco = quantas(p.desenho.traco, 0, 14, "traço").map((t) => {
    const [, tipo, f] = /^(cheio|branco|linha) (.+)$/.exec(String(t).trim()) || falha("tipo do traço");
    return tipo + " " + forma(f, "traço");
  });
  const cenas = quantas(p.historia?.cenas, 4, 4, "cenas").map((c) => ({
    fundo: FUNDOS.includes(c.fundo) ? c.fundo : falha("fundo"),
    figuras: [...new Set(quantas(c.figuras, 1, 4, "figuras"))].filter((f) => (f === "dia" || IDS.includes(f)) && !(f === "lua" && c.fundo === "noite")).slice(0, 3),
    fala: frase(c.fala, 10, 120, "cena"),
  }));
  if (cenas.some((c) => !c.figuras.length) || !cenas.some((c) => c.figuras.includes("dia"))) falha("figuras da história");
  const { certa, errada } = p.pergunta || {}, naHistoria = new Set(cenas.flatMap((c) => c.figuras));
  if (!naHistoria.has(certa) || naHistoria.has(errada) || !IDS.includes(errada)) falha("resposta da pergunta");
  if (!IDS.includes(p.contar?.figura) || !Number.isInteger(p.contar.quantos) || p.contar.quantos < 1 || p.contar.quantos > 20) falha("contagem");
  if (p.missao?.figura !== "dia" && !IDS.includes(p.missao?.figura)) falha("figura da missão");
  return {
    desenho: { nome: frase(p.desenho.nome, 2, 22, "nome do desenho").toLowerCase(), partes, traco },
    historia: { titulo: frase(p.historia.titulo, 3, 45, "título"), cenas },
    contar: { figura: p.contar.figura, quantos: p.contar.quantos },
    pergunta: { fala: frase(p.pergunta.fala, 8, 90, "pergunta"), certa, errada },
    missao: { fala: frase(p.missao.fala, 10, 120, "missão"), figura: p.missao.figura },
  };
}

// ---------- gasto: soma no mês e para no teto ----------
const mesDe = (dia) => "nov:gasto:" + dia.slice(0, 7);
async function gastar(env, dia, modelo, uso = {}) {
  const [entra, sai, le, grava] = PRECOS[modelo] || PRECO_ALTO;
  const custo = ((uso.input_tokens || 0) * entra + (uso.output_tokens || 0) * sai + (uso.cache_read_input_tokens || 0) * le + (uso.cache_creation_input_tokens || 0) * grava) / 1e6;
  const total = (Number(await env.CONTADOR.get(mesDe(dia))) || 0) + custo;
  await env.CONTADOR.put(mesDe(dia), total.toFixed(5), { expirationTtl: 100 * 24 * 3600 });
  return custo;
}

async function claude(env, dia, corpo, beta) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2026-10-21", ...(beta ? { "anthropic-beta": beta } : {}) },
    body: JSON.stringify(corpo),
  });
  if (!r.ok) throw new Error(`claude ${r.status} ${(await r.text()).slice(0, 300)}`);
  const m = await r.json();
  const custo = await gastar(env, dia, m.model, m.usage);
  if (m.stop_reason !== "end_turn") throw new Error("claude parou: " + m.stop_reason);
  return { dados: JSON.parse(m.content.filter((b) => b.type === "text").map((b) => b.text).join("")), custo };
}

// o mesmo pacote com nomes no lugar dos códigos e sem as medidas do desenho
export function paraRevisao(p) {
  const nome = (f) => (f === "dia" ? p.desenho.nome : FIGURAS[f]);
  return {
    desenho: p.desenho.nome, partes_do_desenho: p.desenho.partes.map((x) => x.nome),
    historia: { titulo: p.historia.titulo, cenas: p.historia.cenas.map((c) => ({ lugar: c.fundo, aparecem: c.figuras.map(nome), fala: c.fala })) },
    pergunta: { fala: p.pergunta.fala, certa: nome(p.pergunta.certa), errada: nome(p.pergunta.errada) }, missao: p.missao.fala,
  };
}

const numeroDoDia = (dia) => Math.floor(Date.parse(dia) / 864e5);
const vez = (lista, dia) => lista[numeroDoDia(dia) % lista.length];
export const palavraDe = (dia) => (numeroDoDia(dia) % 2 ? { palavra: vez(PALAVRAS, dia) } : {});
// amigo, objeto e contagem giram por aqui: sozinho, o modelo repete quase sempre o coelho, a bola e o número quatro
export const pedido = (dia, assunto, repetidos) => `Assunto do dia: ${assunto}.
Amigo que aparece na história: ${vez(AMIGOS, dia)}. Os outros bichos da lista ficam para outro dia.
Objeto que pode aparecer: ${vez(COISAS, dia)}. Os outros objetos também ficam para outro dia.
Contagem de hoje: ${vez(QUANTOS, dia)}.
Desenhos que já saíram: ${repetidos.join(", ") || "nenhum"}.`;
async function escrever(env, dia, assunto, repetidos) {
  const { dados, custo } = await claude(env, dia, {
    model: env.MODELO || "claude-opus-5-6",
    max_tokens: 16000,
    fallbacks: "default",
    output_config: { effort: env.NOVIDADES_ESFORCO || "medium", format: { type: "json_schema", schema: ESQUEMA } },
    system: instrucoes + "\n\n## Figuras da lista\n" + IDS.map((i) => `${i}: ${FIGURAS[i]}`).join("\n"),
    messages: [{ role: "user", content: pedido(dia, assunto, repetidos) }],
  }, "server-side-fallback-2026-07-01");
  const pacote = { ...conferir(dados), ...palavraDe(dia) };
  if (repetidos.includes(pacote.desenho.nome)) falha("desenho repetido");

  const r = await claude(env, dia, {
    model: env.MODELO_REVISAO || "claude-haiku-5-5",
    max_tokens: 4000,
    output_config: { effort: "medium", format: { type: "json_schema", schema: objeto({ motivo: texto, aprovado: { type: "boolean" } }) } },
    system: revisao,
    messages: [{ role: "user", content: JSON.stringify(paraRevisao(pacote)) }],
  });
  if (r.dados.aprovado !== true) throw new Error("revisão: " + String(r.dados.motivo).slice(0, 200));
  return { pacote, custo: custo + r.custo };
}

// ---------- falas ----------
const escapa = (t) => t.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
async function falar(env, frase) {
  for (let vez = 0; ; vez++) {
    const r = await fetch(`https://${env.AZURE_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: "POST",
      headers: { "Ocp-Apim-Subscription-Key": env.AZURE_SPEECH_KEY, "content-type": "application/ssml+xml", "x-microsoft-outputformat": "audio-24khz-48kbitrate-mono-mp3", "user-agent": "novidades" },
      body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="pt-BR"><voice name="${VOZ}"><prosody rate="-8%">${escapa(frase)}</prosody></voice></speak>`,
    });
    if (r.ok) return r.arrayBuffer();
    if (r.status !== 429 || vez >= 2) throw new Error("azure " + r.status);
    await new Promise((ok) => setTimeout(ok, 20000)); // o plano grátis aceita 20 pedidos por minuto
  }
}
const inicial = (nome) => nome[0].toUpperCase() + nome.slice(1);
// as frases do pacote, na ordem dos arquivos de som; vila/js/hoje.js usa os mesmos números
export const frases = (p) => [...p.historia.cenas.map((c, i) => (i ? "" : inicial(p.historia.titulo) + ". ") + c.fala),
  "Vamos contar? Quantas figuras tem aqui?", p.palavra ? `Onde está escrito ${FIGURAS[p.palavra]}?` : `${inicial(p.desenho.nome)}. Com que letra começa ${p.desenho.nome}?`, p.pergunta.fala, p.missao.fala, `Vamos pintar? O desenho de hoje é: ${p.desenho.nome}.`,
  `Oi! Hoje tem ${p.desenho.nome}.`, "Tente outra.", "Por hoje é só! Amanhã tem mais."];

// ---------- o trabalho do dia ----------
export const diaDe = (d = new Date()) => d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" });

export async function gerar(env, dia, { assunto = vez(ASSUNTOS, dia), vezes = 2 } = {}) {
  const teto = Number(env.NOVIDADES_TETO_USD) || 5;
  const repetidos = (await env.CONTADOR.get("nov:desenhos", "json")) || [];
  let erro;
  for (let i = 0; i < vezes; i++) {
    const gasto = Number(await env.CONTADOR.get(mesDe(dia))) || 0;
    if (gasto + RESERVA > teto) throw new Error(`teto do mês: ${gasto.toFixed(2)} de ${teto}`);
    try {
      const { pacote, custo } = await escrever(env, dia, assunto, repetidos);
      const sons = [];
      for (const f of frases(pacote)) sons.push(await falar(env, f));
      return { pacote: { dia, ...pacote, sons: sons.length }, sons, custo, repetidos };
    } catch (e) { erro = e; console.error("novidades", dia, e.message); }
  }
  throw erro;
}
async function guardar(env, { pacote, sons, repetidos }) {
  const { dia } = pacote;
  // as falas primeiro: o pacote só aparece quando está completo
  await Promise.all(sons.map((s, i) => env.CONTADOR.put(`nov:som:${dia}:${i}`, s, { expirationTtl: GUARDA })));
  await env.CONTADOR.put("nov:dia:" + dia, JSON.stringify(pacote), { expirationTtl: GUARDA });
  await env.CONTADOR.put("nov:atual", JSON.stringify(pacote));
  await env.CONTADOR.put("nov:desenhos", JSON.stringify([...repetidos, pacote.desenho.nome].slice(-LEMBRA)));
}
// Roda pelo agendamento, mais de uma vez por madrugada; se o dia já tem pacote, não faz nada.
export async function agendado(env) {
  const dia = diaDe();
  if (await env.CONTADOR.get("nov:dia:" + dia)) return;
  await guardar(env, await gerar(env, dia));
}

// ---------- rotas públicas: só leitura ----------
const responde = (corpo, tipo, cache, status = 200) => new Response(corpo, { status, headers: { "content-type": tipo, "cache-control": cache, "x-content-type-options": "nosniff", "x-robots-tag": "noindex" } });
export async function rota(pedido, env) {
  const { pathname } = new URL(pedido.url);
  if (pathname !== "/novidades" && !pathname.startsWith("/novidades/")) return null;
  const nao = (status) => responde("{}", "application/json", "no-store", status);
  if (pedido.method !== "GET") return nao(405);
  if (!(await env.FREIO_CONVERSA.limit({ key: "nov:" + (pedido.headers.get("cf-connecting-ip") || "local") })).success) return nao(429);
  if (pathname === "/novidades") {
    const p = await env.CONTADOR.get("nov:atual", { cacheTtl: 300 });
    return p ? responde(p, "application/json; charset=utf-8", "no-cache") : nao(404);
  }
  const [, dia, n] = /^\/novidades\/(\d{4}-\d\d-\d\d)-(\d{1,2})\.mp3$/.exec(pathname) || [];
  const som = dia && await env.CONTADOR.get(`nov:som:${dia}:${n}`, "arrayBuffer");
  return som ? responde(som, "audio/mpeg", "public, max-age=2592000, immutable") : nao(404);
}
