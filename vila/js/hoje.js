// Hoje: a novidade do dia. Uma história curta, três perguntas, um desenho para pintar e uma missão fora da tela.
// O pacote chega pronto do servidor (amiga/novidades.js), uma vez por dia. Aqui ele só é lido: cada campo é
// conferido e os desenhos são montados a partir de números, nunca de HTML recebido. Sem internet ou sem pacote
// do dia, entra um da RESERVA. A ordem e o lugar das quatro partes não mudam; só o que há dentro delas.
const HOJE_URL = '/liz/novidades';
const SOM_HOJE = { contar: 4, letra: 5, pergunta: 6, missao: 7, pintar: 8, abre: 9, tente: 10, fim: 11 }; // 0 a 3 são as cenas
// palavras curtas para achar pela escrita; as três da tela começam com letras diferentes. A lista é a mesma de amiga/novidades.js
const PALAVRAS_HOJE = ['bola', 'gato', 'flor', 'pizza', 'lua', 'urso', 'pao', 'coelho', 'maca', 'peixe', 'laco'];
const FUNDO_PINTURA = ['fundo', '<rect x="4" y="4" width="292" height="292" rx="28"/>'];

// ---------- leitura do pacote ----------
const NUMERO = '-?\\d{1,3}(?:\\.\\d{1,2})?';
const FORMAS_HOJE = [
  [new RegExp(`^circulo (${NUMERO}) (${NUMERO}) (${NUMERO})$`), (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`],
  [new RegExp(`^elipse (${NUMERO}) (${NUMERO}) (${NUMERO}) (${NUMERO}) (${NUMERO})$`), (x, y, a, b, g) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" transform="rotate(${g} ${x} ${y})"/>`],
  [/^caminho (M[\d\s.,MLHVCQAZ-]{4,600})$/, d => `<path d="${d}"/>`]
];
function formaHoje(s) {
  for (const [r, faz] of FORMAS_HOJE) { const m = r.exec(s); if (m) return faz(...m.slice(1)); }
  throw new Error('forma');
}
const TRACO_HOJE = { cheio: `fill="${TRACO}" stroke="none"`, branco: 'fill="#fff" stroke="none"', linha: 'fill="none"' };
// devolve o pacote se tudo nele puder ser mostrado; senão, null
function leHoje(p) {
  try {
    const t = (s, max) => { if (typeof s !== 'string' || !s.trim() || s.length > max) throw new Error('texto'); return s; };
    const fig = f => { if (f !== 'dia' && !FIGURAS[f] && !ADESIVOS[f]) throw new Error('figura'); return f; };
    const { desenho: d, historia: h, contar: c, pergunta: q, missao: m } = p;
    if (!/^[\w-]{1,20}$/.test(p.dia) || !d.partes.length || h.cenas.length !== 4 || !(Number.isInteger(c.quantos) && c.quantos >= 1 && c.quantos <= 20)) return null;
    t(d.nome, 30); t(h.titulo, 60); t(q.fala, 120); t(m.fala, 160); fig(c.figura); fig(q.certa); fig(q.errada); fig(m.figura); if (p.palavra !== undefined && !PALAVRAS_HOJE.includes(p.palavra)) return null;
    for (const x of d.partes) { t(x.nome, 50); if (!TINTAS.some(([n]) => n === x.cor)) return null; x.formas.forEach(formaHoje); }
    for (const x of d.traco) { const [, tipo, f] = /^(\w+) (.+)$/.exec(x); if (!TRACO_HOJE[tipo]) return null; formaHoje(f); }
    for (const x of h.cenas) { t(x.fala, 160); if (!CENARIOS[x.fundo] || !x.figuras.length) return null; x.figuras.forEach(fig); }
    return p;
  } catch (_) { return null; }
}

// ---------- o desenho do dia: para pintar, nas cartas, na história e como adesivo ----------
const partesHoje = d => d.partes.map(p => [p.nome, p.formas.map(formaHoje).join('')]);
const tracoHoje = d => d.traco.map(x => { const i = x.indexOf(' '); return `<g ${TRACO_HOJE[x.slice(0, i)]}>${formaHoje(x.slice(i + 1))}</g>`; }).join('');
// em 80 x 80, como as outras figuras; `cores` são as que ela usou, na ordem das partes
const arteHoje = (d, cores) => `<g transform="scale(.26667)" stroke="${TRACO}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">${partesHoje(d).map(([, f], i) =>
  `<g fill="${(TINTAS[cores && cores[i]] || TINTAS.find(([n]) => n === d.partes[i].cor))[1]}">${f}</g>`).join('')}${tracoHoje(d)}</g>`;
const contornoHoje = d => `<g transform="scale(.26667)" stroke-width="46" fill="#fff">${partesHoje(d).map(([, f]) => f).join('')}</g>`;
const maiuscula = t => t[0].toUpperCase() + t.slice(1);

function registraDesenho(id, d) {
  DESENHOS[id] = { nome: maiuscula(texto(d.nome)), partes: [FUNDO_PINTURA, ...partesHoje(d).map(([n, f]) => [texto(n), f])], traço: tracoHoje(d) };
  const cores = Vila.e.novidade.adesivos[id];
  if (cores) ADESIVOS[id] = [MEUS, maiuscula(texto(d.nome)), 0, arteHoje(d, cores), contornoHoje(d)];
}
// guarda os 30 últimos; os que estão colados em uma tela não saem
function guardaDesenho(id, d) {
  const n = Vila.e.novidade, usados = new Set([...Vila.e.adesivos.inicio, ...Vila.e.adesivos.bloqueio].map(a => a.id));
  n.desenhos[id] = d;
  const sobra = Object.keys(n.desenhos).filter(k => k !== id && !usados.has(k));
  for (const k of sobra.slice(0, Math.max(0, Object.keys(n.desenhos).length - 30))) { delete n.desenhos[k]; delete n.adesivos[k]; delete Vila.e.pintura[k]; delete DESENHOS[k]; delete ADESIVOS[k]; }
  registraDesenho(id, d);
}
// terminou de pintar um desenho do dia: ele vira adesivo com as cores dela
function viraAdesivo(id) {
  const n = Vila.e.novidade, d = n.desenhos[id], p = Vila.e.pintura[id];
  if (!d) return;
  n.adesivos[id] = d.partes.map((_, i) => p[i + 1]);
  registraDesenho(id, d); Vila.salva(); figuraDoDia();
}
// seis lugares: os dois últimos desenhos do dia e os quatro de sempre
const desenhosParaPintar = () => [...Object.keys(Vila.e.novidade.desenhos).slice(-2).reverse(), ...Object.keys(DESENHOS).filter(id => !id.startsWith('d-'))];

// ---------- qual é o pacote de hoje ----------
const idDesenho = p => 'd-' + p.dia;
const reservaDeHoje = () => RESERVA[Math.floor(Date.parse(Vila.chaveDia()) / 864e5) % RESERVA.length];
function figuraDoDia() {
  const p = Vila.e.novidade.pacote;
  if (!p) return;
  FIGURAS.dia = arteHoje(p.desenho, Vila.e.novidade.adesivos[idDesenho(p)]); NOMES_FIGURA.dia = p.desenho.nome;
  ICONES.hoje = iconeHoje(`<svg x="17" y="24" width="46" height="46" viewBox="0 0 80 80">${FIGURAS.dia}</svg>`);
}
function usaPacote(p) {
  const n = Vila.e.novidade;
  n.dia = Vila.chaveDia(); n.pacote = p; n.feitos = {};
  guardaDesenho(idDesenho(p), p.desenho);
  Vila.salva(); figuraDoDia();
  if (!$('inicio').hidden) mostraInicio();
}
let buscando = null;
// procura o pacote do dia; o que já começou a ser usado hoje não é trocado
function buscaHoje() {
  const n = Vila.e.novidade, hoje = Vila.chaveDia();
  if (n.dia === hoje && (n.pacote.dia === hoje || n.recusado === hoje || Object.keys(n.feitos).length)) return Promise.resolve();
  return buscando ||= (async () => {
    try {
      const r = await fetch(HOJE_URL, { cache: 'no-cache' }), p = r.ok ? leHoje(await r.json()) : null;
      if (p && p.dia === hoje && n.recusado !== hoje && !($('area').className === 'a-hoje' && !$('palco').hidden && n.dia === hoje)) usaPacote(p);
    } catch (_) { /* sem internet: fica a reserva */ }
    buscando = null;
    if (n.dia !== hoje) usaPacote(reservaDeHoje());
  })();
}
const espera = ms => new Promise(ok => setTimeout(ok, ms));

// ---------- o app ----------
const PARTES_HOJE = [
  ['historia', 'História', '<path d="M8 18q18-8 32 4v44q-14-11-32-4Z" fill="#cfe0ff"/><path d="M72 18q-18-8-32 4v44q14-11 32-4Z" fill="#e9f0ff"/><path d="M15 30q9-3 17 2M15 42q9-3 17 2m33-14q-9-3-17 2m17 10q-9-3-17 2" stroke="#4b6fd6" stroke-width="5" stroke-linecap="round"/>'],
  ['perguntas', 'Perguntas', '<circle cx="40" cy="40" r="31" fill="#ffd34d"/><path d="M30 32a10 10 0 1 1 14 9q-4 2-4 8" stroke="#33251f" stroke-width="7" stroke-linecap="round"/><circle cx="40" cy="60" r="4.500" fill="#33251f"/>'],
  ['pintar', 'Pintar', '<path d="M10 42c0-18 15-30 33-30s28 11 28 23c0 11-9 11-15 11-7 0-8 6-4 11 5 7 0 13-11 13C24 70 10 60 10 42Z" fill="#fff1dc" stroke="#c98242" stroke-width="4"/><circle cx="26" cy="36" r="6" fill="#e94b4b"/><circle cx="42" cy="25" r="6" fill="#f0b400"/><circle cx="57" cy="33" r="6" fill="#4aa35a"/><circle cx="28" cy="52" r="6" fill="#3f8fe0"/>'],
  ['missao', 'Missão', '<path d="M22 10v62" stroke="#8a5a34" stroke-width="7" stroke-linecap="round"/><path d="M25 12h42L56 27l11 15H25Z" fill="#d2595c"/>']
];
const OUVIR = '<button type="button" class="ouvir" data-a="ouvir" aria-label="Ouvir de novo"><svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M6 15h7l9-8v26l-9-8H6Z" fill="currentColor"/><path d="M27 14q5 6 0 12m5-17q9 11 0 22" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg></button>';
const embaralhado = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };

function abreHoje({ area, passos, volta }) {
  let vivo = true, tela = 0, numero = 0, p = null, fecha = null;
  const n = Vila.e.novidade;
  // a fala chega pela internet; se ela já saiu da tela, não toca
  async function diz(qual) {
    calaVoz();
    if (!Vila.e.voz || !p.sons) return;
    const i = SOM_HOJE[qual] ?? qual, minha = tela, id = typeof p.sons === 'string' ? `${p.sons}-${i}` : `${HOJE_URL}/${p.dia}-${i}.mp3`;
    if (await Voz.traz(id) && vivo && minha === tela) Voz.toca(id);
  }
  // ao contar, fala cada número com as falas do app Contas
  async function dizNumero(k) {
    calaVoz();
    if (!Vila.e.voz) return;
    const minha = tela, id = `contas/n${k}`, meu = ++numero;
    if (await Voz.traz(id) && vivo && minha === tela && meu === numero) Voz.toca(id);
  }
  function nova(html, toque) {
    tela++; if (fecha) fecha(); fecha = null;
    area.className = 'a-hoje'; area.innerHTML = html;
    area.onclick = ev => { const b = ev.target.closest('button'); if (b && !b.disabled) toque(b); };
  }
  const feito = parte => { n.feitos[parte] = true; Vila.salva(); SOM.pronto(); menu(); };

  function menu(abriu) {
    passos(0, 0);
    const falta = PARTES_HOJE.filter(([id]) => !n.feitos[id]).length;
    nova(`<div class="hoje"><div class="cartaz">${figura('dia')}<p>${falta ? `Hoje tem <b>${texto(p.desenho.nome)}</b>` : 'Por hoje é só!<br>Amanhã tem mais.'}</p></div>
      <div class="partes">${PARTES_HOJE.map(([id, nome, des]) => `<button type="button" data-parte="${id}" aria-label="${nome}${n.feitos[id] ? ', já fez' : ''}"><svg viewBox="0 0 80 80" fill="none" aria-hidden="true">${des}</svg><b>${nome}</b>${n.feitos[id] ? '<i class="ok">✓</i>' : ''}</button>`).join('')}</div></div>`,
      b => { SOM.toca(); ({ historia, perguntas, pintar, missao })[b.dataset.parte](); });
    if (!falta) diz('fim'); else if (abriu) diz('abre'); else calaVoz();
  }
  function historia(i = 0) {
    const c = p.historia.cenas[i], ultima = i === 3;
    passos(i + 1, 4);
    nova(`<div class="historia">${i ? '' : `<h2>${texto(p.historia.titulo)}</h2>`}${cenaHoje(c)}<p>${texto(c.fala)}</p>
      <div class="linhaHoje">${OUVIR}<button type="button" class="botao" data-a="segue">${ultima ? 'Fim' : 'Continuar'}</button></div></div>`,
      b => { if (b.dataset.a === 'ouvir') return diz(i); if (ultima) feito('historia'); else { SOM.toca(); historia(i + 1); } });
    diz(i);
  }
  function perguntas(i = 0) {
    passos(i, 3);
    const nome = p.desenho.nome, semAcento = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(), letra = semAcento(nome)[0];
    // até 5, as outras respostas são vizinhas; depois, ficam a 2 de distância, para um tropeço na conta não confundir
    const { figura: f, quantos } = p.contar, salto = quantos > 5 ? 2 : 1, perto = quantos - salto < 1 ? [2, 3] : quantos + salto > 20 ? [quantos - salto, quantos - 2 * salto] : [quantos - salto, quantos + salto];
    const escrita = k => texto(nomeFigura(k).toUpperCase()), alvo = p.palavra;
    const outras = alvo && embaralhado(PALAVRAS_HOJE.filter(k => k[0] !== alvo[0])).filter((k, j, l) => l.findIndex(x => x[0] === k[0]) === j).slice(0, 2);
    const [som, frase, meio, opcoes, certa] = [
      ['contar', 'Quantas figuras tem aqui?', `<div class="conta${quantos > 6 ? ' muitas' : ''}">${Array.from({ length: quantos }, () => `<button type="button" data-conta aria-label="${nomeFigura(f)}">${figura(f)}</button>`).join('')}</div>`, [quantos, ...perto].sort((a, b) => a - b).map(x => [x, x]), quantos],
      alvo ? ['letra', 'Onde está escrito?', `<div class="palavra">${figura(alvo)}</div>`, embaralhado([alvo, ...outras]).map(x => [x, `<b class="escrita">${escrita(x)}</b>`]), alvo]
        : ['letra', 'Com que letra começa?', `<div class="palavra">${figura('dia')}<b><u>_</u>${texto(nome.slice(1).toUpperCase())}</b></div>`, embaralhado([letra, ...embaralhado([...'ABCEFLMOPSTV'].filter(x => x !== letra)).slice(0, 2)]).map(x => [x, x]), letra],
      ['pergunta', texto(p.pergunta.fala), '', embaralhado([p.pergunta.certa, p.pergunta.errada]).map(x => [x, figura(x)]), p.pergunta.certa]
    ][i];
    let contados = 0, relogio = 0;
    nova(`<div class="pergunta"><div class="linhaHoje">${OUVIR}<h2>${frase}</h2></div>${meio}<div class="opcoes o${opcoes.length}">${opcoes.map(([v, m]) => `<button type="button" data-v="${v}"${typeof v === 'string' && v.length > 1 ? ` aria-label="${nomeFigura(v)}"` : ''}>${m}</button>`).join('')}</div></div>`, b => {
      if (b.dataset.a === 'ouvir') return diz(som);
      // tocar em cada figura ajuda a contar
      if ('conta' in b.dataset) { if (!b.dataset.conta) { b.dataset.conta = ++contados; SOM.toca(); dizNumero(contados); } return; }
      if (b.dataset.v !== String(certa)) { b.disabled = true; SOM.toca(); diz('tente'); return; }
      b.classList.add('certa'); area.querySelectorAll('.opcoes button').forEach(x => { x.disabled = true; });
      const u = area.querySelector('u'); if (u) u.textContent = nome[0].toUpperCase();
      calaVoz(); SOM.pronto(); passos(i + 1, 3);
      relogio = setTimeout(() => (i === 2 ? feito('perguntas') : perguntas(i + 1)), 1300);
    });
    fecha = () => clearTimeout(relogio);
    diz(som);
  }
  function pintar() {
    tela++; if (fecha) fecha();
    area.className = 'a-pintar';
    fecha = abrePintar({ area, passos, fim: () => feito('pintar') }, idDesenho(p));
    diz('pintar');
  }
  function missao() {
    passos(0, 0);
    nova(`<div class="missao">${figura(p.missao.figura)}<p>${texto(p.missao.fala)}</p><div class="linhaHoje">${OUVIR}<button type="button" class="botao" data-a="fiz">Fiz!</button></div></div>`,
      b => (b.dataset.a === 'ouvir' ? diz('missao') : feito('missao')));
    diz('missao');
  }

  let noMenu = () => !!area.querySelector('.hoje');
  volta(() => { if (!p || noMenu()) return false; SOM.toca(); menu(); return true; });
  area.innerHTML = '<p class="vazio">Só um pouquinho...</p>';
  Promise.race([buscaHoje(), espera(3000)]).then(() => {
    if (!vivo) return;
    if (n.dia !== Vila.chaveDia()) usaPacote(reservaDeHoje());
    p = n.pacote; menu(true);
  });
  return () => { vivo = false; if (fecha) fecha(); };
}

// ---------- área dos adultos ----------
function mostraHojeAdultos(aviso = '') {
  const n = Vila.e.novidade, p = n.dia === Vila.chaveDia() && n.pacote;
  $('hojeTextos').innerHTML = p ? [['Desenho', p.desenho.nome], ['História', p.historia.titulo + '. ' + p.historia.cenas.map(c => c.fala).join(' ')], ['Pergunta', p.pergunta.fala], ['Missão', p.missao.fala]].map(([a, b]) => `<li><b>${a}</b> ${texto(b)}</li>`).join('') : '<li>Ainda não chegou.</li>';
  $('hojeEstado').textContent = aviso || (p && !/^\d/.test(p.dia) ? 'Esta veio do pacote guardado no aparelho.' : '');
  $('trocaHoje').hidden = !p || !/^\d/.test(p.dia);
}
// tira o pacote do servidor e põe um dos guardados; o desenho dele também sai
function trocaHoje() {
  const n = Vila.e.novidade, id = idDesenho(n.pacote);
  for (const o of [n.desenhos, n.adesivos, Vila.e.pintura, DESENHOS, ADESIVOS]) delete o[id];
  n.recusado = Vila.chaveDia(); usaPacote(reservaDeHoje()); mostraHojeAdultos('Trocada por uma do pacote guardado.');
}

// ---------- cenários da história, 360 x 270 ----------
const nuvem = (x, y) => `<path d="M${x} ${y}a16 16 0 0 1 30-8 13 13 0 0 1 22 8Z" fill="#fff"/>`;
const CENARIOS = {
  campo: `<path d="M0 0h360v270H0Z" fill="#bfe5f5"/><circle cx="310" cy="46" r="24" fill="#ffd34d"/>${nuvem(50, 60)}${nuvem(190, 44)}<path d="M0 170q90-50 180-12t180-10v122H0Z" fill="#a3d0aa"/><path d="M0 206q180-34 360 0v64H0Z" fill="#7dbb85"/>`,
  praia: `<path d="M0 0h360v270H0Z" fill="#c8ebf7"/><circle cx="52" cy="48" r="26" fill="#ffd34d"/><path d="M0 124h360v90H0Z" fill="#6dbfe0"/><path d="M0 146q22-12 45 0t45 0 45 0 45 0 45 0 45 0 45 0 45 0" stroke="#fff" stroke-width="5" fill="none"/><path d="M0 190q180-34 360 0v80H0Z" fill="#f6dfa4"/>`,
  mar: '<path d="M0 0h360v270H0Z" fill="#7ccbe8"/><path d="M0 0h360v80H0Z" fill="#a5def2"/><path d="M0 228q180-26 360 0v42H0Z" fill="#f1dca0"/><path d="M28 240q-14-40 4-74 14 36 0 74m296 0q-16-34 2-88 16 50 2 88" fill="#3f9a6b"/><g fill="none" stroke="#fff" stroke-width="4"><circle cx="70" cy="60" r="9"/><circle cx="92" cy="34" r="6"/><circle cx="292" cy="76" r="8"/><circle cx="276" cy="46" r="5"/></g>',
  ceu: `<path d="M0 0h360v270H0Z" fill="#a9daf2"/><circle cx="306" cy="50" r="28" fill="#ffd34d"/>${nuvem(30, 70)}${nuvem(160, 48)}${nuvem(250, 150)}<path d="M0 270v-32a34 34 0 0 1 62-14 40 40 0 0 1 74-4 38 38 0 0 1 72 2 40 40 0 0 1 76 0 36 36 0 0 1 76 12v36Z" fill="#fff"/>`,
  noite: '<path d="M0 0h360v270H0Z" fill="#46559f"/><path d="M322 76A30 30 0 1 1 312 20a25 25 0 0 0 10 56Z" fill="#fff0b8"/><g fill="#fff"><circle cx="40" cy="40" r="3"/><circle cx="104" cy="70" r="3"/><circle cx="150" cy="26" r="3"/><circle cx="214" cy="58" r="3"/><circle cx="64" cy="104" r="3"/></g><path d="M0 196q180-40 360 0v74H0Z" fill="#5c8f8c"/>',
  quarto: '<path d="M0 0h360v270H0Z" fill="#f9e3c8"/><path d="M0 206h360v64H0Z" fill="#d9ab7c"/><rect x="34" y="30" width="86" height="84" rx="8" fill="#a9daf2" stroke="#fff" stroke-width="8"/><path d="M77 32v80M36 72h82" stroke="#fff" stroke-width="6"/><rect x="246" y="150" width="104" height="62" rx="10" fill="#8674cf"/><rect x="254" y="138" width="42" height="24" rx="10" fill="#fff"/><ellipse cx="170" cy="240" rx="120" ry="20" fill="#f2b8c6"/>',
  cozinha: '<path d="M0 0h360v270H0Z" fill="#fff0c9"/><path d="M0 212h360v58H0Z" fill="#cfa07a"/><rect x="20" y="24" width="124" height="54" rx="8" fill="#e2806a"/><path d="M82 26v50" stroke="#fff0c9" stroke-width="5"/><rect x="214" y="24" width="122" height="54" rx="8" fill="#e2806a"/><path d="M275 26v50" stroke="#fff0c9" stroke-width="5"/><path d="M0 146h360v14H0Z" fill="#b9774f"/><path d="M0 160h360v54H0Z" fill="#7db8a8"/>',
  rua: `<path d="M0 0h360v270H0Z" fill="#c8ebf7"/>${nuvem(150, 40)}<path d="M14 90h92v120H14Z" fill="#f3ab9b"/><path d="M4 94 60 46l56 48Z" fill="#b9607a"/><path d="M256 80h92v130h-92Z" fill="#93a2e6"/><path d="M246 84l56-48 56 48Z" fill="#55619f"/><g fill="#fff3cf"><rect x="34" y="112" width="24" height="26" rx="4"/><rect x="276" y="104" width="24" height="26" rx="4"/><rect x="310" y="104" width="24" height="26" rx="4"/></g><path d="M0 204h360v66H0Z" fill="#b9bdc9"/><path d="M20 240h50m40 0h50m40 0h50m40 0h50" stroke="#fff" stroke-width="7"/>`
};
// de uma a três figuras no chão; a do dia é maior
function cenaHoje({ fundo, figuras }) {
  const lugar = { 1: [[180, 170]], 2: [[108, 140], [256, 140]], 3: [[66, 112], [180, 112], [294, 112]] }[figuras.length];
  return `<svg class="cena" viewBox="0 0 360 270" fill="none" role="img" aria-label="${figuras.map(nomeFigura).map(texto).join(', ')}">${CENARIOS[fundo]}${figuras.map((f, i) => {
    const [x, t] = lugar[i], l = f === 'dia' ? t : t * .8;
    return `<ellipse cx="${x}" cy="248" rx="${l * .36}" ry="7" fill="#0002"/><svg x="${x - l / 2}" y="${254 - l}" width="${l}" height="${l}" viewBox="0 0 80 80">${FIGURAS[f] || ADESIVOS[f][3]}</svg>`;
  }).join('')}</svg>`;
}
const iconeHoje = dentro => `<rect x="10" y="12" width="60" height="60" rx="11" fill="#fff"/><path d="M10 26v-3a11 11 0 0 1 11-11h38a11 11 0 0 1 11 11v3Z" fill="#2f9c8a"/><path d="M27 7v10m26-10v10" stroke="#1f6e61" stroke-width="6" stroke-linecap="round"/>${dentro}`;

// ---------- pacotes guardados no aparelho, para os dias sem novidade do servidor ----------
const RESERVA = [
  { dia: 'r-tartaruga', sons: 'hoje/r-tartaruga', desenho: { nome: 'tartaruga', partes: [
    { nome: 'rabo', cor: 'verde', formas: ['caminho M 62 196 Q 30 196 22 214 Q 46 222 72 212 Z'] },
    { nome: 'patas', cor: 'verde', formas: ['elipse 96 226 24 28 0', 'elipse 188 226 24 28 0'] },
    { nome: 'cabeça', cor: 'verde', formas: ['circulo 236 138 42', 'caminho M 192 214 Q 206 176 206 156 L 252 172 Q 240 208 212 222 Z'] },
    { nome: 'casco', cor: 'laranja', formas: ['caminho M 46 210 Q 48 92 142 92 Q 232 92 234 210 Z'] },
    { nome: 'manchas do casco', cor: 'amarelo', formas: ['circulo 142 140 25', 'circulo 94 172 18', 'circulo 190 172 18'] },
    { nome: 'borda do casco', cor: 'marrom', formas: ['caminho M 50 198 L 230 198 Q 246 198 246 212 Q 246 226 230 226 L 50 226 Q 34 226 34 212 Q 34 198 50 198 Z'] }],
    traco: ['cheio circulo 246 130 8', 'branco circulo 249 127 3', 'linha caminho M 240 154 Q 254 164 266 152'] },
    historia: { titulo: 'A tartaruga e a flor', cenas: [
      { fundo: 'campo', figuras: ['dia'], fala: 'A tartaruga acordou com vontade de passear bem devagar.' },
      { fundo: 'campo', figuras: ['dia', 'flor'], fala: 'No caminho, ela encontrou uma flor com muita sede.' },
      { fundo: 'campo', figuras: ['dia', 'coelho', 'flor'], fala: 'O coelho ajudou, e os dois levaram água para a flor.' },
      { fundo: 'noite', figuras: ['dia', 'coelho'], fala: 'De noite, os amigos olharam a lua e dormiram contentes.' }] },
    contar: { figura: 'flor', quantos: 8 }, pergunta: { fala: 'Quem ajudou a tartaruga?', certa: 'coelho', errada: 'peixe' },
    missao: { fala: 'Ande bem devagar até a porta, como uma tartaruga.', figura: 'dia' } },
  { dia: 'r-robo', sons: 'hoje/r-robo', desenho: { nome: 'robô', partes: [
    { nome: 'antena', cor: 'vermelho', formas: ['caminho M 143 36 L 157 36 L 157 70 L 143 70 Z', 'circulo 150 32 17'] },
    { nome: 'braços', cor: 'laranja', formas: ['caminho M 84 178 L 54 178 Q 38 178 38 196 L 38 232 L 64 232 L 64 206 L 84 206 Z', 'caminho M 216 178 L 246 178 Q 262 178 262 196 L 262 232 L 236 232 L 236 206 L 216 206 Z'] },
    { nome: 'pernas', cor: 'laranja', formas: ['caminho M 102 236 L 138 236 L 138 278 L 94 278 L 94 266 Q 94 256 102 256 Z', 'caminho M 162 236 L 198 236 L 198 256 Q 206 256 206 266 L 206 278 L 162 278 Z'] },
    { nome: 'corpo', cor: 'azul', formas: ['caminho M 98 164 L 202 164 Q 220 164 220 182 L 220 226 Q 220 244 202 244 L 98 244 Q 80 244 80 226 L 80 182 Q 80 164 98 164 Z'] },
    { nome: 'cabeça', cor: 'verde', formas: ['caminho M 88 64 L 212 64 Q 236 64 236 88 L 236 144 Q 236 168 212 168 L 88 168 Q 64 168 64 144 L 64 88 Q 64 64 88 64 Z'] },
    { nome: 'botão da barriga', cor: 'amarelo', formas: ['circulo 150 206 21'] }],
    traco: ['branco circulo 116 108 19', 'branco circulo 184 108 19', 'cheio circulo 119 110 9', 'cheio circulo 181 110 9', 'linha caminho M 122 142 Q 150 162 178 142'] },
    historia: { titulo: 'O robô que fez bolinhos', cenas: [
      { fundo: 'cozinha', figuras: ['dia'], fala: 'O robô queria fazer uma surpresa bem gostosa.' },
      { fundo: 'cozinha', figuras: ['dia', 'morango'], fala: 'Ele pegou morangos e mexeu tudo com cuidado.' },
      { fundo: 'cozinha', figuras: ['dia', 'bolinho'], fala: 'Que cheiro bom! O bolinho ficou pronto e bem fofinho.' },
      { fundo: 'quarto', figuras: ['dia', 'gato', 'bolinho'], fala: 'O gato chegou, e os dois lancharam juntos.' }] },
    contar: { figura: 'bolinho', quantos: 12 }, pergunta: { fala: 'O que o robô fez na cozinha?', certa: 'bolinho', errada: 'pizza' },
    missao: { fala: 'Ande com os braços durinhos e faça som de robô.', figura: 'dia' } },
  { dia: 'r-baleia', sons: 'hoje/r-baleia', desenho: { nome: 'baleia', partes: [
    { nome: 'água do esguicho', cor: 'azul', formas: ['caminho M 122 92 Q 116 60 90 58 Q 72 58 72 74 Q 60 46 88 38 Q 116 32 128 56 Q 140 32 168 38 Q 196 46 184 74 Q 184 58 166 58 Q 140 60 136 92 Z'] },
    { nome: 'cauda', cor: 'roxo', formas: ['caminho M 218 186 Q 246 176 246 134 Q 216 124 212 92 Q 246 88 256 114 Q 266 88 290 96 Q 290 126 268 136 Q 272 210 222 232 Z'] },
    { nome: 'corpo', cor: 'roxo', formas: ['caminho M 26 172 Q 28 92 128 92 Q 206 92 238 178 Q 246 252 140 256 Q 26 254 26 172 Z'] },
    { nome: 'barriga', cor: 'rosa', formas: ['caminho M 28 190 Q 84 220 150 198 Q 186 214 192 244 Q 172 256 138 256 Q 38 254 28 190 Z'] },
    { nome: 'nadadeira', cor: 'laranja', formas: ['caminho M 138 194 Q 188 190 200 226 Q 164 240 138 194 Z'] }],
    traco: ['cheio circulo 76 156 9', 'branco circulo 79 153 3', 'linha caminho M 44 182 Q 62 198 84 186'] },
    historia: { titulo: 'A baleia que cantava', cenas: [
      { fundo: 'mar', figuras: ['dia'], fala: 'A baleia gostava de cantar baixinho no fundo do mar.' },
      { fundo: 'mar', figuras: ['dia', 'peixe'], fala: 'Um peixe ouviu e perguntou se podia cantar também.' },
      { fundo: 'mar', figuras: ['dia', 'peixe', 'estrela'], fala: 'A estrela chegou para dançar no meio da música.' },
      { fundo: 'mar', figuras: ['peixe', 'dia'], fala: 'No fim, os dois amigos foram descansar bem felizes.' }] },
    contar: { figura: 'peixe', quantos: 15 }, pergunta: { fala: 'Quem cantou junto com a baleia?', certa: 'peixe', errada: 'gato' },
    missao: { fala: 'Cante a sua música preferida para alguém da família.', figura: 'coracao' } }
];

ICONES.hoje = iconeHoje('<path d="m40 32 5 11 12 2-9 8 3 12-11-6-11 6 3-12-9-8 12-2Z" fill="#ffc62e"/>');
for (const [id, d] of Object.entries(Vila.e.novidade.desenhos)) {
  try { registraDesenho(id, d); } catch (_) { delete Vila.e.novidade.desenhos[id]; }
}
if (Vila.e.novidade.pacote && leHoje(Vila.e.novidade.pacote)) figuraDoDia(); else Object.assign(Vila.e.novidade, { dia: '', pacote: null });
addEventListener('load', buscaHoje);
document.addEventListener('visibilitychange', () => { if (!document.hidden && $('palco').hidden) buscaHoje(); });
