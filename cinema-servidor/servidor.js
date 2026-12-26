// Lista dos vídeos dos canais do cinema (Cloudflare Worker com D1). Só o Worker `celular` chama este, em /cinema/*.
// A chave do YouTube fica no segredo YOUTUBE_KEY. Só lê dados públicos e não recebe nada sobre quem assiste.
const API = "https://www.googleapis.com/youtube/v3/";
const HORA = 36e5, NOVO = 20 * HORA, VELHO = 30 * 24 * HORA; // os termos pedem renovar ou apagar em até 30 dias
const BUSCAS_POR_DIA = 300; // cada uma gasta até 6 das 10.000 unidades diárias gratuitas
const CURTO = 180, PAGINAS = 2;

const json = (dados, status = 200) => new Response(JSON.stringify(dados), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
class Erro extends Error { constructor(erro, status) { super(erro); this.status = status; } }

async function youtube(env, rota, params) {
  const r = await fetch(`${API}${rota}?${new URLSearchParams(params)}`, { headers: { "x-goog-api-key": env.YOUTUBE_KEY } });
  if (r.status === 404) return { items: [] };
  if (!r.ok) throw new Erro("servidor", 502);
  return r.json();
}
const segundos = (d) => { const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(d || ""); return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : 0; };

// o que o adulto colou: canal, lista ou um vídeo (vale o canal dele)
export function leLink(link) {
  let u; try { u = new URL(/^https?:/i.test(link) ? link : "https://" + link.replace(/^@/, "youtube.com/@")); } catch { return null; }
  const casa = u.hostname.replace(/^(www|m)\./, ""), p = u.pathname.split("/").filter(Boolean);
  const video = (v) => (/^[\w-]{11}$/.test(v || "") ? { video: v } : null);
  if (casa === "youtu.be") return video(p[0]);
  if (casa !== "youtube.com") return null;
  const lista = u.searchParams.get("list");
  if (p[0] === "playlist") return /^PL[\w-]{10,60}$/.test(lista || "") ? { lista } : null;
  if (p[0] === "watch") return video(u.searchParams.get("v"));
  if (p[0] === "shorts") return video(p[1]);
  if (p[0] === "channel") return /^UC[\w-]{22}$/.test(p[1] || "") ? { canal: p[1] } : null;
  if (p[0]?.startsWith("@")) { const h = decodeURIComponent(p[0]); return h.length < 80 ? { arroba: h } : null; }
  return null;
}

async function traz(env, id) {
  const deCanal = id.startsWith("UC");
  const dono = (await youtube(env, deCanal ? "channels" : "playlists", { part: deCanal ? "snippet,contentDetails" : "snippet", id })).items?.[0];
  if (!dono) throw new Erro("nada", 404);
  const lista = deCanal ? dono.contentDetails.relatedPlaylists.uploads : id, videos = []; let pagina = "", infantis = 0;
  for (let i = 0; i < PAGINAS; i++) {
    const l = await youtube(env, "playlistItems", { part: "contentDetails", playlistId: lista, maxResults: 50, ...(pagina && { pageToken: pagina }) });
    const ids = (l.items || []).map((v) => v.contentDetails.videoId);
    if (ids.length) for (const v of (await youtube(env, "videos", { part: "snippet,contentDetails,status", id: ids.join(","), maxResults: 50 })).items || []) {
      const s = segundos(v.contentDetails.duration);
      // fora: Shorts (até 3 minutos), ao vivo, impróprio para menores e o que não abre fora do YouTube
      if (s <= CURTO || v.snippet.liveBroadcastContent !== "none" || !v.status.embeddable || v.status.privacyStatus !== "public" || v.contentDetails.contentRating?.ytRating) continue;
      videos.push([v.id, s, v.snippet.title.slice(0, 120)]); if (v.status.madeForKids) infantis++;
    }
    pagina = l.nextPageToken; if (!pagina) break;
  }
  return { id, nome: dono.snippet.title.slice(0, 40), videos, infantis };
}

async function gasta(env) {
  const dia = new Date().toISOString().slice(0, 10);
  const { n } = await env.BANCO.prepare("INSERT INTO uso (dia, n) VALUES (?, 1) ON CONFLICT(dia) DO UPDATE SET n = n + 1 RETURNING n").bind(dia).first();
  if (n > BUSCAS_POR_DIA) throw new Erro("limite", 429);
}
async function canal(env, id) {
  const agora = Date.now(), tem = await env.BANCO.prepare("SELECT quando, corpo FROM listas WHERE id = ?").bind(id).first();
  if (tem && agora - tem.quando < NOVO) return JSON.parse(tem.corpo);
  try {
    await gasta(env); const novo = await traz(env, id);
    await env.BANCO.batch([
      env.BANCO.prepare("INSERT OR REPLACE INTO listas (id, quando, corpo) VALUES (?, ?, ?)").bind(id, agora, JSON.stringify(novo)),
      env.BANCO.prepare("DELETE FROM listas WHERE quando < ?").bind(agora - VELHO),
      env.BANCO.prepare("DELETE FROM uso WHERE dia < ?").bind(new Date(agora - VELHO).toISOString().slice(0, 10)),
    ]);
    return novo;
  } catch (e) { if (tem && e.message !== "nada" && agora - tem.quando < VELHO) return JSON.parse(tem.corpo); throw e; }
}
async function busca(env, link) {
  const l = leLink(link.slice(0, 300)); if (!l) throw new Erro("link", 400);
  let id = l.canal || l.lista;
  if (!id) {
    await gasta(env);
    id = l.arroba ? (await youtube(env, "channels", { part: "id", forHandle: l.arroba })).items?.[0]?.id
      : (await youtube(env, "videos", { part: "snippet", id: l.video })).items?.[0]?.snippet.channelId;
  }
  if (!id) throw new Erro("nada", 404);
  const c = await canal(env, id);
  return { id: c.id, nome: c.nome, filmes: c.videos.length, infantis: c.infantis };
}

export default {
  async fetch(pedido, env) {
    const u = new URL(pedido.url), [, , rota, id = ""] = u.pathname.split("/"); // /cinema/<rota>/<id>
    try {
      if (pedido.method !== "GET") return json({ erro: "rota" }, 405);
      if (!env.YOUTUBE_KEY) return json({ erro: "chave" }, 503);
      if (rota === "busca") return json(await busca(env, u.searchParams.get("link") || ""));
      if (rota === "canal" && /^(UC[\w-]{22}|PL[\w-]{10,60})$/.test(id)) return json(await canal(env, id));
      return json({ erro: "rota" }, 404);
    } catch (e) {
      if (!(e instanceof Erro)) console.error("erro", e.name);
      return json({ erro: e instanceof Erro ? e.message : "servidor" }, e.status || 502);
    }
  },
};
