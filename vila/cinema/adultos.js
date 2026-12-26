// O cinema na área dos adultos: canais liberados, filmes de cada um, quantos por dia e a duração máxima.
let cinemaBusca = null, cinemaDiz = '';
const minSeg = s => `${Math.round(s / 60)} min`;
function mostraCinemaAdultos() {
  const c = Vila.e.cinema, usados = Object.keys(Cinema.vistos()).length, aberto = (document.querySelector('#cinemaCanais details[open]') || { dataset: {} }).dataset.canal;
  const opcoes = (campo, l, nome) => `<div class="opcoesCine">${l.map(n => `<button type="button" data-cine="${campo}" data-v="${n}" aria-pressed="${c[campo] === n}">${nome(n)}</button>`).join('')}</div>`;
  $('cinemaPorDia').innerHTML = opcoes('porDia', [0, 1, 2, 3, 4], n => n || 'Fechado');
  $('cinemaMaximo').innerHTML = opcoes('maximo', [10, 15, 20, 25, 40], n => n + ' min');
  $('cinemaHoje').textContent = usados === 1 ? 'Hoje: 1 filme.' : `Hoje: ${usados} filmes.`;
  $('cinemaMais').hidden = !c.porDia;
  $('cinemaCanais').innerHTML = c.canais.map(k => {
    const l = Cinema.videosDe(k.id).filter(([, s]) => s > Cinema.CURTO), cabem = l.filter(([id, s]) => s <= c.maximo * 60 && !c.fora[id]).length;
    const link = k.id.startsWith('UC') ? 'channel/' + k.id : 'playlist?list=' + k.id;
    return `<li><details data-canal="${texto(k.id)}"${aberto === k.id ? ' open' : ''}><summary><b>${texto(k.nome)}</b><small>${cabem} de ${l.length} filmes liberados</small></summary>
      <a href="https://www.youtube.com/${texto(link)}" target="_blank" rel="noopener">Ver no YouTube</a>
      ${l.map(([id, s, nome]) => { const longo = s > c.maximo * 60; return `<button type="button" class="chave" role="switch" data-cine="filme" data-v="${texto(id)}" aria-checked="${!longo && !c.fora[id]}" ${longo ? 'disabled' : ''}><span>${texto(nome)}<small>${minSeg(s)}${longo ? ', passa da duração máxima' : ''}</small></span><i></i></button>`; }).join('')}
      <button type="button" class="botao claro" data-cine="tira" data-v="${texto(k.id)}">Tirar este canal</button></details></li>`;
  }).join('') || '<li>Nenhum canal liberado. O cinema fica fechado.</li>';
  $('cinemaAchado').innerHTML = cinemaBusca ? `<p><b>${texto(cinemaBusca.nome)}</b><br>${cinemaBusca.filmes} filmes com mais de 3 minutos.${cinemaBusca.infantis < cinemaBusca.filmes ? ' <strong>Atenção: nem todos os vídeos são marcados como infantis no YouTube.</strong>' : ''}</p><button type="button" class="botao" data-cine="libera">Liberar este canal</button>` : '';
  $('cinemaDiz').textContent = cinemaDiz;
}
async function procuraCanal(link) {
  cinemaBusca = null; cinemaDiz = 'Procurando...'; mostraCinemaAdultos();
  try {
    const r = await fetch('/cinema/busca?link=' + encodeURIComponent(link)), d = await r.json().catch(() => ({}));
    if (r.ok) { cinemaBusca = d; cinemaDiz = ''; }
    else cinemaDiz = { link: 'Não reconheci esse link. Copie o endereço do canal ou da lista no YouTube.', nada: 'Não achei esse canal.', limite: 'Muitas buscas hoje. Tente de novo amanhã.' }[d.erro] || 'A busca de canais ainda não está ligada no servidor.';
  } catch (_) { cinemaDiz = 'Não deu para procurar. Confira a internet.'; }
  mostraCinemaAdultos();
}
$('cinemaAdultos').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b || !b.dataset.cine && !['cinemaMais', 'cinemaTesta'].includes(b.id)) return;
  ev.stopPropagation(); // o painel redesenharia tudo
  if (b.id === 'cinemaTesta') { acordaSom(); return abreNoPalco({ id: 'cinema', nome: 'Cinema', abre: abreCinema }, 'adultos'); }
  const c = Vila.e.cinema, { cine, v } = b.dataset;
  if (b.id === 'cinemaMais') Vila.hoje().cineMais = (Vila.hoje().cineMais || 0) + 1;
  else if (cine === 'porDia' || cine === 'maximo') c[cine] = +v;
  else if (cine === 'filme') { if (c.fora[v]) delete c.fora[v]; else c.fora[v] = true; }
  else if (cine === 'tira') {
    if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = 'Toque de novo para tirar'; return; }
    c.canais = c.canais.filter(k => k.id !== v);
  } else if (cine === 'libera' && cinemaBusca) {
    if (!c.canais.some(k => k.id === cinemaBusca.id)) c.canais = [...c.canais, { id: cinemaBusca.id, nome: cinemaBusca.nome }];
    cinemaBusca = null; cinemaDiz = 'Canal liberado.'; $('cinemaLink').value = '';
    Cinema.atualiza().then(mostraCinemaAdultos);
  }
  Vila.salva(); mostraCinemaAdultos();
  const foco = cine && v && $('cinemaAdultos').querySelector(`[data-cine="${cine}"][data-v="${v}"]`); if (foco) foco.focus({ preventScroll: true });
});
$('formCinema').addEventListener('submit', ev => { ev.preventDefault(); ev.stopPropagation(); const l = $('cinemaLink').value.trim(); if (l) procuraCanal(l); });
