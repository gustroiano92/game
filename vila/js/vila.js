// O app Vila com a lojinha, o palco onde tudo abre e a área dos adultos.
const $ = id => document.getElementById(id);
const texto = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const moedas = n => n === 1 ? '1 moeda' : n + ' moedas';
const MOEDA = '<svg class="moeda" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="14" fill="#e09b00"/><circle cx="15" cy="14" r="12.500" fill="#ffd34d"/><path d="m15 6 2.500 5.200 5.700.8-4.100 4 1 5.700-5.100-2.700-5.100 2.700 1-5.700-4.100-4 5.700-.8Z" fill="#e09b00"/></svg>';
const figuraPronta = f => `<svg viewBox="0 0 32 32" aria-hidden="true">${FIGURAS_PRONTAS[f][1]}</svg>`;
const estrela = cheia => `<svg viewBox="0 0 80 80" aria-hidden="true" class="${cheia ? 'cheia' : 'vazia'}"><path d="m40 8 10 21 23 3-17 16 5 23-21-11-21 11 5-23L7 32l23-3Z"/></svg>`;

const fala = id => { if (Vila.e.voz) Voz.toca(id); };
const calaVoz = () => Voz.cala();

// ---------- a vila ----------
const dormindo = () => Vila.resta() <= 0;
function recado() {
  const nome = Vila.e.nome, n = Vila.estrelas(), resta = Vila.resta();
  if (dormindo()) return 'A vila foi dormir. Até amanhã!';
  if (resta <= 300) return 'A vila já vai dormir. Dá tempo de mais uma!';
  if (n === 0) return `Oi${nome ? ', ' + nome : ''}! Aonde vamos?`;
  if (n < Vila.ESTRELAS) return n === Vila.ESTRELAS - 1 ? 'Falta 1 estrela para o presente!' : `Faltam ${Vila.ESTRELAS - n} estrelas para o presente!`;
  return 'Você ganhou todas as estrelas de hoje!';
}
function mostraVila() {
  const e = Vila.e, feitos = Vila.hoje().feitos, n = Vila.estrelas(), noite = dormindo();
  comSom = e.som;
  document.body.dataset.ceu = noite ? 'noite' : e.ceu;
  document.body.classList.toggle('dormindo', noite);
  $('estrelas').innerHTML = Array.from({ length: Vila.ESTRELAS }, (_, i) => estrela(i < n)).join('');
  $('estrelas').setAttribute('aria-label', `${n} de ${Vila.ESTRELAS} estrelas hoje`);
  $('moedas').innerHTML = `${MOEDA}<b>${e.moedas}</b>`;
  $('moedas').setAttribute('aria-label', moedas(e.moedas));
  $('cena').innerHTML = cenario();
  const abertos = LUGARES.filter(l => !e.escondidos[l.id]), fim = abertos.length - 1;
  const arvores = lado => `<div class="arvores ${lado}" aria-hidden="true">${figuraPronta('deciduous-tree').repeat(2)}</div>`;
  Rua.mostra(abertos.map((l, i) => ({ id: l.id, html: `<div class="trecho">${i ? '' : arvores('comeco')}
    <button type="button" class="lugar" data-id="${l.id}" aria-label="${l.nome}"${noite ? ' disabled' : ''}><svg viewBox="-104 -164 208 196" fill="none" aria-hidden="true"><ellipse rx="86" ry="9" fill="#0002"/>${CASAS[l.id]}
      <rect class="placa" x="-66" y="-8" width="132" height="38" rx="12"/><text y="19" text-anchor="middle">${l.nome}</text>
      ${feitos[l.id] ? `<svg x="58" y="-160" width="42" height="42" viewBox="0 0 80 80">${FIGURAS.estrela}</svg>` : ''}</svg></button>
    ${i === fim ? arvores('fim') : ENFEITES.filter(x => x.rua && e.itens[x.id] && Math.min(x.rua, Math.max(1, fim)) === i + 1).map(x => `<svg class="enfeite e-${x.id}" viewBox="${x.caixa}" fill="none" aria-hidden="true">${x.cena}</svg>`).join('')}</div>` })), vaiPara);
  $('recado').textContent = recado();
}
function vaiPara(id) {
  const l = LUGARES.find(l => l.id === id);
  if (!l || dormindo() || Vila.e.escondidos[id]) return;
  acordaSom(); SOM.toca();
  if (l.url) { calaVoz(); location.href = l.url; } else abreLugar(l);
}

// ---------- palco: toda atividade e todo app têm o mesmo botão de voltar ----------
let limpa = null, origem = 'vila', voltaDentro = null, regresso = null; // regresso: reabre o lugar de onde o jogo saiu
function abreNoPalco(a, de) {
  if (limpa) limpa(); limpa = voltaDentro = regresso = null;
  origem = de;
  const area = $('area');
  area.innerHTML = ''; area.onclick = null; area.className = 'a-' + a.id;
  $('nomeLugar').textContent = a.nome;
  $('voltar').setAttribute('aria-label', de === 'vila' ? 'Voltar para a vila' : 'Voltar para o início');
  $('passos').innerHTML = '';
  mostra('palco');
  if (a.fala) fala(a.fala);
  limpa = a.abre({
    area,
    passos: (n, total) => {
      $('passos').innerHTML = Array.from({ length: total }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
      $('passos').setAttribute('aria-label', total ? `${n} de ${total}` : '');
    },
    fim: () => parabens(a),
    titulo: t => { $('nomeLugar').textContent = t; },
    // o app trata o botão de voltar enquanto a função devolver true
    volta: f => { voltaDentro = f; }
  }) || null;
}
const abreLugar = l => abreNoPalco(l, 'vila');
// um jogo aberto por um objeto da casa ou da escola: ao sair dele, ela volta para o mesmo lugar
function abreDoMundo(id, volta) {
  const a = doMundo(id); if (a.url) { calaVoz(); location.href = a.url; return; }
  abreNoPalco(a, 'vila'); regresso = volta; $('voltar').setAttribute('aria-label', volta.nome);
}
function parabens(l) {
  if (limpa) limpa(); limpa = null;
  const g = Vila.concluiu(l.id), noite = dormindo();
  $('passos').innerHTML = '';
  $('area').onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'denovo' && !dormindo()) { const r = regresso; abreLugar(l); regresso = r; } else fechaPalco();
  };
  $('area').className = 'a-fim';
  $('area').innerHTML = `<div class="fim"><h2>Muito bem!</h2><img src="menina.svg" alt="">
    <div class="ganhou">${Array.from({ length: Vila.ESTRELAS }, (_, i) => estrela(i < g.estrelas)).join('')}</div>
    <p class="mais">${MOEDA}<b>+${g.moedas}</b></p>${g.presente ? `<p class="presente">Presente do dia: ${MOEDA}<b>+${g.presente}</b></p>` : ''}
    <button type="button" class="botao" data-a="vila">${regresso ? regresso.nome : 'Voltar para a vila'}</button>${noite ? '' : '<button type="button" class="botao claro" data-a="denovo">De novo</button>'}</div>`;
  g.presente ? SOM.festa() : SOM.pronto();
  fala(g.presente ? 'presente' : 'muitobem');
  $('area').querySelector('.botao').focus({ preventScroll: true });
}
function fechaPalco() {
  if (limpa) limpa(); limpa = voltaDentro = null;
  $('area').onclick = null; $('area').innerHTML = '';
  calaVoz(); const r = regresso; regresso = null;
  if (r && !dormindo()) r.abre(); else mostra(origem);
}
// abrir o Phaser prende a tela por um instante: espera ela parar de mexer na vila
let esperaJogos = 0;
function preparaJogos() {
  clearTimeout(esperaJogos);
  esperaJogos = setTimeout(() => { if (!$('vila').hidden) Jogos.prepara().catch(() => {}); }, 1800);
}
for (const t of ['pointerdown', 'pointermove', 'pointerup', 'touchmove']) $('vila').addEventListener(t, preparaJogos, { passive: true });
const TELAS = ['bloqueio', 'inicio', 'vila', 'palco', 'loja', 'adultos'];
function mostra(tela) {
  for (const t of TELAS) $(t).hidden = t !== tela;
  $('papel').hidden = $('camada').hidden = tela !== 'bloqueio' && tela !== 'inicio';
  Vila.conta(tela === 'vila' || tela === 'loja' || (tela === 'palco' && origem === 'vila'));
  if (tela !== 'vila') document.body.classList.remove('dormindo');
  if (tela === 'vila') { mostraVila(); preparaJogos(); }
  if (tela === 'inicio' || tela === 'bloqueio') { mostraInicio(); mostraAdesivos(tela); }
}

// ---------- lojinha de enfeites ----------
function mostraLoja() {
  const e = Vila.e;
  for (const s of document.querySelectorAll('.saldo')) s.innerHTML = `${MOEDA}<b>${e.moedas}</b>`;
  const etiqueta = (tem, usando, preco) => tem ? `<em class="${usando ? 'uso' : 'tem'}">${usando || 'Guardado'}</em>` : `<em class="${preco > e.moedas ? 'falta' : ''}">${MOEDA}${preco}</em>`;
  $('enfeites').innerHTML = ENFEITES.map(i =>
    `<button type="button" class="item" data-item="${i.id}"><svg viewBox="${i.caixa}" fill="none" aria-hidden="true">${i.cena}</svg><b>${i.nome}</b>${etiqueta(i.id in e.itens, e.itens[i.id] && 'Na vila', i.preco)}</button>`).join('');
  // o mesmo céu serve para a vila e para o papel de parede do celular
  for (const [onde, usa, nome] of [['ceus', 'ceu', 'Na vila'], ['listaPapeis', 'papel', 'Na tela']]) if ($(onde)) $(onde).innerHTML = CEUS.map(c =>
    `<button type="button" class="item ceu" data-ceu-id="${c.id}"><span style="background:linear-gradient(${c.cores[0]} 62%,${c.cores[1]} 62%)"></span><b>${c.nome}</b>${etiqueta(e.ceus[c.id], e[usa] === c.id && nome, c.preco)}</button>`).join('');
}
function compra(ev) {
  const b = ev.target.closest('.item'); if (!b) return;
  acordaSom();
  const e = Vila.e, lista = ev.currentTarget, usa = lista.id === 'listaPapeis' ? 'papel' : 'ceu';
  const i = ENFEITES.find(i => i.id === b.dataset.item), c = CEUS.find(c => c.id === b.dataset.ceuId), x = i || c;
  const tem = i ? i.id in e.itens : e.ceus[c.id];
  if (!tem) {
    if (x.preco > e.moedas) { SOM.toca(); fala('faltam'); return; }
    e.moedas -= x.preco;
    if (i) e.itens[i.id] = true; else { e.ceus[c.id] = true; e[usa] = c.id; }
    SOM.perfeito(); if (usa === 'ceu') fala('naVila');
  } else {
    if (i) e.itens[i.id] = !e.itens[i.id]; else e[usa] = c.id;
    SOM.toca();
  }
  Vila.salva();
  const id = i ? `[data-item="${i.id}"]` : `[data-ceu-id="${c.id}"]`;
  mostraLoja(); lista.querySelector(id).focus({ preventScroll: true });
}

// ---------- área dos adultos: segurar o botão e responder uma conta ----------
let conta = 0;
function pedeConta() {
  const a = 6 + Math.random() * 4 | 0, b = 6 + Math.random() * 4 | 0;
  conta = a * b;
  mostra('adultos');
  $('porta').hidden = false; $('painel').hidden = true;
  $('conta').textContent = `Quanto é ${a} × ${b}?`;
  $('resposta').value = ''; $('erro').textContent = '';
}
let gravando = '';
function mostraFrases(erro = '') {
  $('erroFala').textContent = erro;
  $('frases').innerHTML = FRASES.map(([id, t]) => `<li><span>${t}<small>${id}.mp3</small></span>${Voz.tem(id) && !gravando ? `<button type="button" data-ouve="${id}">Ouvir</button>` : ''}${Voz.daqui(id) && !gravando ? `<button type="button" data-tira="${id}">Apagar</button>` : ''}<button type="button" class="grava${gravando === id ? ' on' : ''}" data-grava="${id}" ${gravando && gravando !== id ? 'disabled' : ''}>${gravando === id ? 'Parar' : Voz.daqui(id) ? 'Regravar' : 'Gravar'}</button></li>`).join('');
}
async function mexeFrase(b) {
  acordaSom();
  const { grava, ouve, tira } = b.dataset;
  if (ouve) return Voz.toca(ouve);
  if (tira) { try { await Voz.apaga(tira); mostraFrases(); } catch (_) { mostraFrases('Não deu para apagar. Tente de novo.'); } return; }
  if (gravando) return Voz.para();
  gravando = grava; mostraFrases();
  let erro = '';
  try { await Voz.grava(grava); } catch (_) { erro = 'Não deu para gravar. Confira se o microfone está liberado para esta página.'; }
  gravando = ''; mostraFrases(erro);
}
function mostraContatos() {
  $('contatos').innerHTML = Vila.e.contatos.map((c, i) => `<li data-c="${i}"><label class="foto3" aria-label="Foto de ${texto(c.nome || 'contato')}">${rosto(c)}<input type="file" accept="image/*"></label>
    <div><input data-campo="nome" value="${texto(c.nome)}" placeholder="Nome" aria-label="Nome" maxlength="16"><input data-campo="numero" value="${texto(c.numero)}" placeholder="Telefone com DDD" aria-label="Telefone" autocomplete="off">
    <select data-campo="tipo" aria-label="Tipo de ligação"><option value="tel">Telefone</option><option value="facetime"${c.tipo === 'facetime' ? ' selected' : ''}>FaceTime</option></select></div><button type="button" data-tiracontato="${i}" aria-label="Remover">Remover</button></li>`).join('');
}
// contatos; devolve true quando o botão era de lá
function mexeListas(b) {
  const e = Vila.e, d = b.dataset;
  if (b.id === 'novoContato') e.contatos.push({ nome: '', numero: '', tipo: 'tel', foto: '' });
  else if (d.tiracontato) e.contatos.splice(+d.tiracontato, 1);
  else return false;
  Vila.salva();
  mostraContatos();
  return true;
}
async function atualizaVersao(b) {
  const diz = t => { $('versao').textContent = t; };
  b.disabled = true; diz('Procurando versão nova...');
  const r = await Versao.procura();
  if (r.tem === 'nova') return Versao.recarrega(r.nova);
  diz(r.tem === 'igual' ? `Você já tem a versão mais nova, a ${r.nova}.` : r.tem === 'chegando' ? `A versão ${r.nova} ainda está chegando. Tente de novo em alguns minutos.` : 'Não deu para procurar. Confira a internet e tente de novo.');
  b.disabled = false;
}
const chave = (id, nome, ligado) => `<button type="button" class="chave" role="switch" aria-checked="${!!ligado}" data-chave="${id}"><span>${nome}</span><i></i></button>`;
function mostraPainel() {
  const e = Vila.e, h = Vila.hoje();
  $('porta').hidden = true; $('painel').hidden = false;
  $('nome').value = e.nome;
  $('chaves').innerHTML = chave('som', 'Sons', e.som) + chave('voz', 'Falas', e.voz);
  $('abertos').innerHTML = LUGARES.map(l => chave('l-' + l.id, l.nome, !e.escondidos[l.id])).join('');
  $('limites').innerHTML = [0, 15, 30, 45, 60].map(m => `<button type="button" data-min="${m}" aria-pressed="${e.limite === m}">${m ? m + ' min' : 'Livre'}</button>`).join('');
  $('mais15').hidden = !e.limite;
  $('tempoHoje').textContent = e.limite ? `Hoje: ${Math.round(h.seg / 60)} de ${e.limite + h.extra} min.` : `Hoje: ${Math.round(h.seg / 60)} min.`;
  $('saldoAdulto').textContent = `Saldo: ${moedas(e.moedas)}.`;
  $('appsAbertos').innerHTML = APPS.filter(a => !a.fixo && (!a.pronta || a.pronta())).map(a => chave('l-' + a.id, a.nome, !e.escondidos[a.id])).join('');
  mostraNuvemAdultos(); mostraLizAdultos(); mostraHojeAdultos(); mostraCinemaAdultos(); mostraContatos(); mostraRotinaAdultos(); confereRelogio(); mostraFrases();
  $('semana').innerHTML = Object.keys(e.dias).sort().reverse().map(k => {
    const [a, m, d] = k.split('-'), dia = e.dias[k], n = Vila.totalDe(dia);
    const quais = LUGARES.filter(l => dia.feitos[l.id]).map(l => `${l.nome} ${dia.feitos[l.id]}×`).join(', ');
    return `<li><b>${k === Vila.chaveDia() ? 'Hoje' : new Date(a, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })}</b><span>${Math.round(dia.seg / 60)} min, ${n === 1 ? '1 atividade' : n + ' atividades'}${quais ? `<small>${quais}</small>` : ''}</span></li>`;
  }).join('');
  $('versao').textContent = `Versão ${Vila.VERSAO}. Atualizar não apaga nada do que está neste aparelho.`;
  $('apaga').textContent = `Apagar todo o progresso${Nuvem.ligada() ? ', em todos os aparelhos' : ''}`; delete $('apaga').dataset.certeza;
}

// ---------- toques ----------
Rua.liga();
document.addEventListener('keydown', ev => {
  if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('g[role=button]')) {
    ev.preventDefault(); ev.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }
});
for (const id of ['menina', 'recado']) $(id).addEventListener('click', () => { if (Rua.arrastou()) return; acordaSom(); fala(dormindo() ? 'dormir' : Vila.resta() <= 300 ? 'quase' : 'oi'); });
$('voltar').addEventListener('click', () => { if (!voltaDentro || !voltaDentro()) fechaPalco(); });
$('abreLoja').addEventListener('click', () => { acordaSom(); SOM.toca(); mostra('loja'); mostraLoja(); fala('enfeite'); });
$('enfeites').addEventListener('click', compra);
$('ceus').addEventListener('click', compra);
for (const b of document.querySelectorAll('[data-vai]')) b.addEventListener('click', () => { Voz.para(); calaVoz(); mostra(b.dataset.vai); });

$('porta').addEventListener('submit', ev => {
  ev.preventDefault();
  if (+$('resposta').value === conta) { document.activeElement.blur(); mostraPainel(); }
  else { $('erro').textContent = 'Não é esse número. Tente de novo.'; $('resposta').value = ''; }
});
$('arquivos').addEventListener('change', async () => {
  acordaSom();
  const ruins = await Voz.importa([...$('arquivos').files]);
  $('arquivos').value = '';
  mostraFrases(ruins.length ? `Não deu para usar: ${ruins.join(', ')}. O arquivo precisa ser de áudio e ter o nome que aparece embaixo da frase.` : '');
});
$('nome').addEventListener('input', () => { Vila.e.nome = $('nome').value.trim().slice(0, 20); Vila.salva(); });
$('painel').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.closest('#frases')) return mexeFrase(b);
  if (mexeListas(b)) return;
  if (b.id === 'atualiza') return atualizaVersao(b);
  if (b.id === 'trocaHoje') return trocaHoje();
  const e = Vila.e, k = b.dataset.chave;
  if (k) {
    if (k.startsWith('l-')) { const id = k.slice(2); if (e.escondidos[id]) delete e.escondidos[id]; else e.escondidos[id] = true; }
    else e[k] = !e[k];
  } else if (b.dataset.min) e.limite = +b.dataset.min;
  else if (b.id === 'mais15') Vila.hoje().extra = Math.max(Vila.hoje().extra, Math.ceil(Vila.hoje().seg / 60) - e.limite) + 15;
  else if (b.id === 'premio') e.moedas += 10;
  else if (b.id === 'apaga') {
    if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = 'Toque de novo para apagar mesmo'; return; }
    Vila.apaga();
  } else return;
  Vila.salva();
  const foco = k ? `[data-chave="${k}"]` : b.dataset.min ? `[data-min="${b.dataset.min}"]` : '';
  mostraPainel(); if (foco) $('painel').querySelector(foco).focus({ preventScroll: true });
});

$('painel').addEventListener('input', ev => {
  const c = ev.target.closest('[data-c]'), campo = ev.target.dataset.campo;
  if (c && campo) Vila.e.contatos[c.dataset.c][campo] = ev.target.value.trim();
  else return;
  Vila.salva();
});
$('contatos').addEventListener('change', async ev => {
  const f = ev.target.type === 'file' && ev.target.files[0]; if (!f) return;
  const contato = Vila.e.contatos[ev.target.closest('[data-c]').dataset.c], u = URL.createObjectURL(f), i = new Image(); i.src = u;
  try {
    await i.decode();
    const l = Math.min(i.naturalWidth, i.naturalHeight), t = document.createElement('canvas'); t.width = t.height = 200;
    t.getContext('2d').drawImage(i, (i.naturalWidth - l) / 2, (i.naturalHeight - l) / 2, l, l, 0, 0, 200, 200);
    contato.foto = t.toDataURL('image/jpeg', .8); Vila.salva(); mostraContatos();
  } catch (_) { /* arquivo que não é imagem: fica a foto anterior */ }
  URL.revokeObjectURL(u);
});

// voltando de um jogo o Safari pode mostrar a página guardada: lê o progresso de novo
addEventListener('pageshow', ev => { if (ev.persisted) { Vila.carrega(); if (!$('vila').hidden) mostraVila(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { Voz.para(); calaVoz(); } else if (!$('vila').hidden) mostraVila(); });
setInterval(() => { if (!$('vila').hidden && !document.hidden && ($('recado').textContent !== recado() || dormindo() !== document.body.classList.contains('dormindo'))) mostraVila(); }, 5000);
document.addEventListener('gesturestart', ev => ev.preventDefault());
