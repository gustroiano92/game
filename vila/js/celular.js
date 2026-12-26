// O celular: tela de bloqueio, tela de início, barra de baixo e abertura dos apps.

// mede as áreas que o CSS usa para calcular tamanhos (--l1 e --a1)
const mede = new ResizeObserver(l => { for (const { target, contentRect: r } of l) if (r.width) { target.style.setProperty('--l1', r.width / 100 + 'px'); target.style.setProperty('--a1', r.height / 100 + 'px'); } });
for (const id of ['area', 'apps', 'rua']) mede.observe($(id));
const papelDeParede = () => `<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMax slice" fill="none" aria-hidden="true"><g transform="translate(0 210)">${paisagem()}</g></svg>`;

function mostraRelogios() {
  const d = new Date(); preparaHora(d);
  const dia = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  for (const e of document.querySelectorAll('.hora')) e.innerHTML = desenhoHora(d);
  for (const e of document.querySelectorAll('.data')) e.textContent = dia[0].toUpperCase() + dia.slice(1);
}
function mostraAgoraNoInicio() {
  const agora = agoraRotina(), b = $('agora');
  b.hidden = !agora || !!Vila.e.escondidos.rotina;
  if (agora) b.innerHTML = `${pic(agora.p)}<span><small>${agora.quando}</small><b>${texto(agora.nome)}</b></span>`;
}
function mostraInicio() {
  const e = Vila.e;
  document.body.dataset.ceu = e.papel;
  comSom = e.som;
  aplicaGosto();
  mostraRelogios();
  $('papel').innerHTML = papelDeParede();
  $('oi').textContent = `Oi${e.nome ? ', ' + e.nome : ''}!`;
  mostraAgoraNoInicio();
  const botao = a => `<button type="button" class="app" data-app="${a.id}"${a.segura ? ' aria-label="Área dos adultos. Segure para abrir"' : ''}>${icone(a)}<b>${a.nome}</b></button>`;
  const todos = appsEmOrdem(), corte = todos.length - NA_BARRA;
  const cima = todos.slice(0, corte).filter(appAberto);
  $('apps').innerHTML = cima.map(botao).join(''); $('apps').style.setProperty('--fil', Math.max(2, Math.ceil(cima.length / 3)));
  $('dock').innerHTML = todos.slice(corte).filter(appAberto).map(botao).join('');
  $('dock').hidden = !todos.slice(corte).some(appAberto);
}
function abreApp(id) {
  const a = APPS.find(a => a.id === id);
  if (!a || a.segura || !appAberto(a)) return;
  acordaSom(); SOM.toca();
  if (a.vai) a.vai(); else abreNoPalco(a, 'inicio');
}
function bloqueia() { calaVoz(); mostra('bloqueio'); }

$('inicio').addEventListener('click', ev => {
  if (ev.target.closest('.hora')) return falaHora();
  const b = ev.target.closest('[data-app]');
  if (b) abreApp(b.dataset.app);
});
// a área dos adultos só abre segurando
let segura = 0;
const solta = () => { clearTimeout(segura); document.querySelector('.segurando')?.classList.remove('segurando'); };
$('inicio').addEventListener('pointerdown', ev => {
  const b = ev.target.closest('[data-app=adultos]'); if (!b) return;
  b.classList.add('segurando'); segura = setTimeout(() => { solta(); pedeConta(); }, 1500);
});
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('inicio').addEventListener(t, solta);
$('inicio').addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.dataset.app === 'adultos') pedeConta(); });
document.addEventListener('contextmenu', ev => { if (!ev.target.closest('#adultos')) ev.preventDefault(); });

$('falaHora').addEventListener('click', fechaHora);
$('bloqueio').addEventListener('click', ev => {
  if (ev.target.closest('.hora')) return falaHora();
  acordaSom(); SOM.pronto(); mostra('inicio'); });
$('bloqueia').addEventListener('click', bloqueia);
$('atualizaJa').firstChild.innerHTML = SETAS;
$('atualizaJa').addEventListener('click', () => { acordaSom(); SOM.toca(); Versao.atualiza(); });
$('novidades').querySelector('button').addEventListener('click', () => { acordaSom(); SOM.toca(); $('novidades').hidden = true; });

// depois de um tempo fora, o celular volta bloqueado; no meio de uma atividade, não
let saiu = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saiu = Date.now();
  else { mostraRelogios(); if (Date.now() - saiu > 60000 && !$('inicio').hidden && $('cola').hidden && !$('atualizaJa').disabled) bloqueia(); Versao.vigia(); }
});
setInterval(() => { mostraRelogios(); if (!$('inicio').hidden) mostraAgoraNoInicio(); Versao.vigia(); }, 5000);
// a volta do Mercado cai direto na vila
aplicaGosto();
if (Versao.acabouDeAtualizar()) { mostra('inicio'); Versao.mostraNovidades(); }
else mostra(new URLSearchParams(location.search).has('vila') ? 'vila' : 'bloqueio');
Versao.vigia();
