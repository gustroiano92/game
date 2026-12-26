// O cinema: a criança escolhe um canal no controle remoto, escolhe um filme e assiste. Só existe o que um adulto liberou.
// Quem mostra o vídeo é o player oficial do YouTube (IFrame API). Os termos dele valem aqui:
//   - nada pode ficar por cima do player nem esconder anúncio, nome ou link;
//   - assistir nunca rende moedas, estrela ou prêmio: não chame Vila.concluiu;
//   - o vídeo não toca com a tela escondida, e um filme não puxa o outro.
// Uso: abreCinema(ctx), com o mesmo ctx de toda atividade. Para sair ele chama fechaPalco(), nunca ctx.fim(), que dá moedas.
const Cinema = (() => {
  const POR_VEZ = 4, CURTO = 180, GUARDA = 'cinema.listas', UM_DIA = 864e5;
  const ajuste = () => Vila.e.cinema;
  // filmes de hoje: { id: segundo em que parou, ou -1 se viu até o fim }
  const vistos = () => { const h = Vila.hoje(); return h.cine || (h.cine = {}); };
  const resta = () => Math.max(0, ajuste().porDia + (Vila.hoje().cineMais || 0) - Object.keys(vistos()).length);

  // listas que vieram do servidor: { canal: { quando, videos } }. É cópia, então não vai para a nuvem.
  let listas = {};
  try { listas = JSON.parse(localStorage.getItem(GUARDA)) || {}; } catch (_) { /* começa vazio */ }
  const idade = c => listas[c] ? Date.now() - listas[c].quando : Infinity;
  const videosDe = c => idade(c) < 30 * UM_DIA ? listas[c].videos : (CINEMA_COMECO[c] || { videos: [] }).videos;
  async function atualiza() {
    for (const { id } of ajuste().canais) {
      if (idade(id) < UM_DIA) continue;
      try {
        const r = await fetch('/cinema/canal/' + encodeURIComponent(id)); if (!r.ok) return;
        const d = await r.json(); if (!Array.isArray(d.videos) || !d.videos.length) continue;
        listas[id] = { quando: Date.now(), videos: d.videos };
      } catch (_) { return; } // sem internet ou sem servidor: vale a lista que já existe
    }
    for (const id of Object.keys(listas)) if (!ajuste().canais.some(c => c.id === id)) delete listas[id];
    try { localStorage.setItem(GUARDA, JSON.stringify(listas)); } catch (_) {}
  }
  // o que ela pode ver de um canal: sem Shorts (até 3 minutos), sem os longos demais e sem os que o adulto tirou
  const permitidos = c => videosDe(c).filter(([id, s]) => s > CURTO && s <= ajuste().maximo * 60 && !ajuste().fora[id]);
  const canais = () => ajuste().canais.filter(c => permitidos(c.id).length);
  // quatro por dia em cada canal; amanhã são os quatro seguintes. O filme começado hoje vem primeiro.
  function deHoje(c) {
    const l = permitidos(c), v = vistos(), d = new Date(), dia = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / UM_DIA);
    const volta = l.map((_, i) => l[(dia * POR_VEZ + i) % l.length]);
    return [...volta.filter(([id]) => v[id] >= 0), ...volta.filter(([id]) => !(id in v))].slice(0, POR_VEZ);
  }
  const podeVer = id => vistos()[id] >= 0 || (!(id in vistos()) && resta() > 0);
  const comecado = () => canais().some(c => deHoje(c.id).some(([id]) => vistos()[id] >= 0));
  return { vistos, resta, videosDe, atualiza, canais, deHoje, podeVer, comecado, CURTO, pronto: () => ajuste().porDia > 0 && canais().length > 0 };
})();

// o player oficial, carregado só quando o cinema abre
let playerYT = null;
const trazPlayer = () => playerYT || (playerYT = new Promise((ok, erro) => {
  const s = document.createElement('script'), t = setTimeout(() => erro(new Error('demorou')), 15000);
  window.onYouTubeIframeAPIReady = () => { clearTimeout(t); ok(window.YT); };
  s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { clearTimeout(t); erro(new Error('sem internet')); };
  document.head.append(s);
}).catch(e => { playerYT = null; throw e; }));

const FIG_CINE = {
  liga: '<path d="M27 25a22 22 0 1 0 26 0M40 14v25" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>',
  antes: '<path d="M52 16 26 40l26 24" stroke="currentColor" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>',
  depois: '<path d="m28 16 26 24-26 24" stroke="currentColor" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>',
  pausa: '<path d="M28 18v44M52 18v44" stroke="currentColor" stroke-width="12" stroke-linecap="round"/>',
  toca: '<path d="M26 16v48l40-24Z" fill="currentColor" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/>',
  ingresso: '<path d="M8 24h64v10a7 7 0 0 0 0 13v11H8V47a7 7 0 0 0 0-13Z" fill="#ffd34d" stroke="#c98a12" stroke-width="4" stroke-linejoin="round"/><path d="m40 29 4 8 8 1-6 6 2 8-8-4-8 4 2-8-6-6 8-1Z" fill="#c98a12"/>',
  milho: '<path d="M24 44a13 13 0 0 1 2-24 15 15 0 0 1 27-3 13 13 0 0 1 9 23 13 13 0 0 1-18 14 14 14 0 0 1-20-10Z" fill="#fff6d8" stroke="#e0b95a" stroke-width="4"/><path d="M34 36q6 6 13-1" stroke="#e0b95a" stroke-width="4" stroke-linecap="round"/>'
};
const figCine = f => `<svg viewBox="0 0 80 80" fill="none" aria-hidden="true">${FIG_CINE[f]}</svg>`;
// cor fixa para o botão de cada canal
const COR_CANAL = ['#ef5da0', '#3f8fe0', '#58a870', '#f08a4b', '#8674cf', '#3fa59a'];

function abreCinema(ctx) {
  const { area } = ctx, MILHOS = 8;
  let ligada = false, canal = 0, filme = null, player = null, relogio = 0, vez = 0, pronta = false;
  let l = Cinema.canais();
  area.className = 'a-cinema'; ctx.passos(0, 0); if (ctx.titulo) ctx.titulo('Cinema');
  area.innerHTML = `<div class="telao"></div><div class="plateia"></div>
    <div class="controle"><div class="canais"></div><div class="teclasTv">
      <button type="button" data-c="liga" aria-label="Ligar ou desligar">${figCine('liga')}</button>
      <button type="button" data-c="antes" aria-label="Canal anterior">${figCine('antes')}</button>
      <button type="button" data-c="depois" aria-label="Próximo canal">${figCine('depois')}</button>
      <button type="button" data-c="pausa" aria-label="Pausar">${figCine('pausa')}</button></div></div>`;
  const telao = area.querySelector('.telao'), plateia = area.querySelector('.plateia');
  const diz = async id => { if (Vila.e.voz && await Voz.traz('cinema/' + id)) fala('cinema/' + id); };
  const tecla = c => area.querySelector(`[data-c=${c}]`);

  const ingressos = () => {
    const usados = Object.keys(Cinema.vistos()).length, n = usados + Cinema.resta();
    return `<div class="ingressos" role="img" aria-label="${Cinema.resta() === 1 ? 'Falta 1 filme' : `Faltam ${Cinema.resta()} filmes`} hoje">${Array.from({ length: n }, (_, i) => `<i class="${i < usados ? 'usado' : ''}">${figCine('ingresso')}</i>`).join('')}</div>`;
  };
  function controle() {
    area.classList.toggle('escuro', !!filme); area.classList.toggle('ligada', ligada);
    area.querySelector('.canais').innerHTML = l.length > 1 ? l.map((c, i) => `<button type="button" data-canal="${i}" aria-pressed="${ligada && i === canal}" style="--cor:${COR_CANAL[i % COR_CANAL.length]}">${texto(c.nome)}</button>`).join('') : '';
    const b = area.querySelector('.canais [aria-pressed=true]'); if (b && !filme) b.scrollIntoView({ block: 'nearest', inline: 'center' });
    for (const c of ['antes', 'depois']) tecla(c).disabled = !ligada || !!filme || l.length < 2;
    for (const b of area.querySelectorAll('.canais button')) b.disabled = !!filme;
    tecla('pausa').disabled = !filme || !pronta;
  }
  function mostraPausa(tocando) { const b = tecla('pausa'); b.innerHTML = figCine(tocando ? 'pausa' : 'toca'); b.setAttribute('aria-label', tocando ? 'Pausar' : 'Continuar'); }
  // some com o player, para nada do YouTube ficar aberto entre um filme e outro
  function tiraPlayer() {
    vez++; clearInterval(relogio); pronta = false;
    if (player) { try { player.destroy(); } catch (_) {} player = null; }
    filme = null; telao.innerHTML = ''; mostraPausa(true);
  }

  function desligada() {
    tiraPlayer(); ligada = false; controle();
    const fechado = !Cinema.resta() && !Cinema.comecado();
    telao.innerHTML = `<p class="aviso">${fechado ? 'O cinema abre amanhã!' : 'Ligue a tela no controle'}</p>`;
    plateia.innerHTML = fechado ? '<button type="button" class="botao" data-c="sai">Voltar</button>' : ingressos();
    tecla('liga').disabled = fechado; tecla('liga').classList.toggle('ligaJa', !fechado);
    diz(fechado ? 'amanha' : 'ligue');
  }
  function capas(falar) {
    tiraPlayer(); ligada = true; tecla('liga').classList.remove('ligaJa');
    const c = l[canal], cor = COR_CANAL[canal % COR_CANAL.length], f = Cinema.deHoje(c.id);
    telao.innerHTML = `<div class="vinheta" style="--cor:${cor}"><b>${texto(c.nome)}</b><span>${f.length ? 'Escolha um filme' : 'Amanhã tem mais'}</span>${ingressos()}</div>`;
    plateia.innerHTML = `<div class="capas">${f.map(([id, s, nome]) => `<button type="button" data-filme="${id}" ${Cinema.podeVer(id) ? '' : 'disabled'}><img src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt=""><b>${Cinema.vistos()[id] >= 0 ? 'Continuar' : texto(nome)}</b></button>`).join('')}</div>`;
    controle(); if (falar) diz('escolha');
  }
  function mudaCanal(n) { canal = (n + l.length) % l.length; capas(false); }

  async function abreFilme(id) {
    const f = Cinema.deHoje(l[canal].id).find(v => v[0] === id); if (!f || !Cinema.podeVer(id)) return;
    calaVoz(); tiraPlayer(); filme = id; const minha = vez, onde = Math.max(0, Cinema.vistos()[id] || 0);
    controle();
    telao.innerHTML = '<div id="filmeYT"><p class="aviso">Já vai começar</p></div>';
    plateia.innerHTML = `<p class="dica">Toque na tela para começar</p><div class="milhos">${Array(MILHOS).fill(`<i>${figCine('milho')}</i>`).join('')}</div>`;
    try {
      const YT = await trazPlayer(); if (minha !== vez) return;
      player = new YT.Player('filmeYT', {
        host: 'https://www.youtube-nocookie.com', videoId: id, width: '100%', height: '100%',
        // sem tela cheia, sem teclado e sem anotações; os relacionados, que não dá para desligar, só do mesmo canal
        playerVars: { playsinline: 1, controls: 0, rel: 0, fs: 0, disablekb: 1, iv_load_policy: 3, autoplay: 0, hl: 'pt', cc_load_policy: 0, start: Math.floor(onde), origin: location.origin },
        events: {
          onReady: () => { if (minha === vez) diz('toque'); },
          onStateChange: ev => { if (minha === vez) mudou(ev.data); },
          onError: () => { if (minha === vez) naoAbriu(); }
        }
      });
    } catch (_) { if (minha === vez) naoAbriu(); }
  }
  function naoAbriu() {
    const id = filme; tiraPlayer(); controle();
    // vídeo que não chegou a tocar não gasta o ingresso
    if (Cinema.vistos()[id] === 0) { delete Cinema.vistos()[id]; Vila.salva(); }
    telao.innerHTML = '<p class="aviso">Este filme não abriu</p>';
    plateia.innerHTML = '<button type="button" class="botao" data-c="capas">Escolher outro</button>';
  }
  function mudou(estado) {
    const { PLAYING, PAUSED, ENDED } = window.YT.PlayerState;
    if (estado === PLAYING) {
      calaVoz(); pronta = true; mostraPausa(true); controle(); plateia.querySelector('.dica').textContent = '';
      if (!(filme in Cinema.vistos())) { Cinema.vistos()[filme] = 0; Vila.salva(); }
      clearInterval(relogio); relogio = setInterval(anda, 1000);
    } else if (estado === PAUSED) { mostraPausa(false); marca(); } else if (estado === ENDED) acabou();
  }
  const agora = () => { try { return [player.getCurrentTime() || 0, player.getDuration() || 0]; } catch (_) { return [0, 0]; } };
  // no anúncio, getCurrentTime() conta o tempo do anúncio: por isso a posição nunca volta para trás
  function marca() { const t = Math.max(agora()[0], Cinema.vistos()[filme] || 0); if (t > 0 && filme in Cinema.vistos() && Cinema.vistos()[filme] >= 0) { Cinema.vistos()[filme] = Math.floor(t); Vila.salva(); } }
  let conta = 0;
  function anda() {
    // um toque nos relacionados troca o vídeo dentro do player: a sessão termina ali
    const url = player && player.getVideoUrl ? player.getVideoUrl() : '', outro = url.match(/[?&]v=([\w-]{11})/);
    if (outro && outro[1] !== filme) return capas(false);
    const [passou, total] = agora(), t = Math.max(passou, Cinema.vistos()[filme] || 0); if (!total) return;
    // a pipoca vai acabando junto com o filme, e é assim que ela vê o fim chegar
    const sobra = Math.ceil((1 - t / total) * MILHOS);
    plateia.querySelectorAll('.milhos i').forEach((m, i) => m.classList.toggle('comido', i >= sobra));
    plateia.querySelector('.dica').textContent = total - t < 60 ? 'Já está acabando' : '';
    if (++conta % 5 === 0) marca();
  }
  function acabou() {
    Cinema.vistos()[filme] = -1; Vila.salva(); tiraPlayer(); controle();
    telao.innerHTML = '<p class="aviso fimFilme">Fim</p>';
    plateia.innerHTML = ingressos() + `<button type="button" class="botao" data-c="sai">Voltar</button>${Cinema.resta() ? '<button type="button" class="botao claro" data-c="capas">Mais um filme</button>' : ''}`;
    diz('fim');
  }

  area.onclick = ev => {
    const b = ev.target.closest('button'); if (!b || b.disabled) return;
    acordaSom(); const d = b.dataset;
    if (d.c !== 'pausa') SOM.toca();
    if (d.c === 'liga') { if (ligada) { marcaSeToca(); desligada(); } else capas(true); }
    else if (d.c === 'antes') mudaCanal(canal - 1);
    else if (d.c === 'depois') mudaCanal(canal + 1);
    else if (d.canal) mudaCanal(+d.canal);
    else if (d.c === 'pausa') { if (player.getPlayerState() === window.YT.PlayerState.PLAYING) player.pauseVideo(); else player.playVideo(); }
    else if (d.c === 'capas') capas(false);
    else if (d.c === 'sai') fechaPalco();
    else if (d.filme) abreFilme(d.filme);
  };
  const marcaSeToca = () => { if (player && pronta) marca(); };
  const some = () => { if (document.hidden && player && pronta) { marca(); player.pauseVideo(); } };
  document.addEventListener('visibilitychange', some);
  // no meio do filme, voltar mostra as capas; dali, sai do cinema
  if (ctx.volta) ctx.volta(() => { if (!filme) return false; SOM.toca(); marcaSeToca(); capas(false); return true; });

  if (!Cinema.pronto()) { telao.innerHTML = '<p class="aviso">O cinema está fechado</p>'; controle(); tecla('liga').disabled = true; }
  else { desligada(); Cinema.atualiza().then(() => { if (!ligada) l = Cinema.canais(); }); trazPlayer().catch(() => {}); }
  return () => { marcaSeToca(); tiraPlayer(); calaVoz(); document.removeEventListener('visibilitychange', some); };
}
