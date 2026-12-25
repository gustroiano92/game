// Rotina: segue o relógio de verdade. Cada passo tem começo e fim, e só o de agora pode ser marcado, um de cada vez.
const PRATO = '<circle cx="42" cy="42" r="25" fill="#fff" stroke="#c7b79c" stroke-width="4"/><path d="M28 42a14 14 0 0 1 28 0Z" fill="#e2a04a"/><path d="M28 45h28a14 14 0 0 1-28 0Z" fill="#58a870"/><path d="M8 16v14m0 0v34M4 16v10q0 5 4 5t4-5V16m62 48V16q-7 6-6 24h6" stroke="#6d5d4b" stroke-width="4" stroke-linecap="round"/>';
const CAMISA = c => `<path d="M28 12 8 24l8 16 8-4v34h32V36l8 4 8-16-20-12q-12 10-24 0Z" fill="${c}"/>`;
const PIPA = '<path d="M46 6 70 30 44 56 20 32Z" fill="#ffd34d"/><path d="M46 6 70 30H20Z" fill="#ef5da0"/><path d="M46 6 44 56M20 32l50-2" stroke="#fff" stroke-width="3"/><path d="M44 56q-14 2-12 10t-16 8" stroke="#55619f" stroke-width="4" stroke-linecap="round"/><path d="m30 60 8 8m0-8-8 8" stroke="#3f8fe0" stroke-width="5" stroke-linecap="round"/>';
const PASSOS_ROTINA = {
  acordar: ['Acordar', '<path d="M40 8v8M16 18l6 6m42-6-6 6M6 44h8m52 0h8" stroke="#ffb01f" stroke-width="6" stroke-linecap="round"/><path d="M20 54a20 20 0 0 1 40 0Z" fill="#ffc62e"/><path d="M8 58h64" stroke="#58a870" stroke-width="7" stroke-linecap="round"/>'],
  dentes: ['Escovar os dentes', '<path d="M46 42V26h24v16Z" fill="#fff" stroke="#8fa9c4" stroke-width="3"/><path d="M54 28v14m8-14v14" stroke="#8fa9c4" stroke-width="3"/><path d="M46 24q6-10 12-4t12-4v10H46Z" fill="#ef5da0"/><rect x="5" y="41" width="70" height="12" rx="6" fill="#3f8fe0"/>'],
  comer: ['Comer', PRATO],
  escola: ['Escola', '<path d="M30 18v-4a10 10 0 0 1 20 0v4" stroke="#8a3437" stroke-width="6"/><path d="M16 36a24 20 0 0 1 48 0v30a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6Z" fill="#d2595c"/><rect x="25" y="46" width="30" height="18" rx="5" fill="#f7d880"/><path d="M28 32h24" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'],
  licao: ['Lição', '<path d="M10 18q15-6 30 2 15-8 30-2v46q-15-6-30 2-15-8-30-2Z" fill="#fff" stroke="#55619f" stroke-width="5" stroke-linejoin="round"/><path d="M40 20v46M18 32h14M18 44h14" stroke="#55619f" stroke-width="4" stroke-linecap="round"/><path d="m52 52 16-28" stroke="#ffb01f" stroke-width="8" stroke-linecap="round"/>'],
  cafe: ['Café da manhã', '<path d="M14 30h44v18a18 18 0 0 1-18 18h-8a18 18 0 0 1-18-18Z" fill="#fff" stroke="#55619f" stroke-width="5" stroke-linejoin="round"/><path d="M58 36h6a8 8 0 0 1 0 16h-7" stroke="#55619f" stroke-width="5"/><path d="M27 22q-5-6 0-12m9 12q-5-6 0-12m9 12q-5-6 0-12" stroke="#c7a98a" stroke-width="4" stroke-linecap="round"/>'],
  almoco: ['Almoço', PRATO + '<circle cx="66" cy="13" r="10" fill="#ffc62e"/>'],
  lanche: ['Lanche', FIGURAS.maca],
  jantar: ['Jantar', PRATO + '<path d="M66 3a11 11 0 1 0 10 15A11 11 0 0 1 66 3Z" fill="#8674cf"/>'],
  vestir: ['Trocar de roupa', CAMISA('#58a870')],
  cabelo: ['Pentear o cabelo', '<rect x="8" y="22" width="64" height="17" rx="7" fill="#ef5da0"/><path d="M15 39v20m8-20v20m8-20v20m8-20v20m8-20v20m8-20v20m8-20v20" stroke="#ef5da0" stroke-width="4" stroke-linecap="round"/>'],
  banheiro: ['Ir ao banheiro', '<rect x="14" y="8" width="24" height="32" rx="6" fill="#fff" stroke="#8fa9c4" stroke-width="4"/><path d="M14 42h54q0 18-18 20v10H28V62q-14-4-14-20Z" fill="#fff" stroke="#8fa9c4" stroke-width="4" stroke-linejoin="round"/><path d="M12 42h58" stroke="#8fcbe6" stroke-width="7" stroke-linecap="round"/>'],
  maos: ['Lavar as mãos', '<path d="M22 72V46l-8-10a5 5 0 0 1 8-6l6 7V18a5 5 0 0 1 10 0v-4a5 5 0 0 1 10 0v6a5 5 0 0 1 10 0v30q0 12-8 22Z" fill="#e8b48c"/><g fill="#8fcbe6" stroke="#fff" stroke-width="2"><circle cx="62" cy="58" r="9"/><circle cx="50" cy="66" r="7"/><circle cx="66" cy="42" r="6"/></g>'],
  agua: ['Beber água', '<path d="M18 12h44l-6 58H24Z" fill="#fff" stroke="#8fa9c4" stroke-width="5" stroke-linejoin="round"/><path d="M22 32h36l-4 35H26Z" fill="#5db3e4"/>'],
  historia: ['Ouvir história', '<path d="M8 20q16-7 32 2 16-9 32-2v46q-16-7-32 2-16-9-32-2Z" fill="#fff" stroke="#8674cf" stroke-width="5" stroke-linejoin="round"/><path d="M40 22v46" stroke="#8674cf" stroke-width="4"/><path d="M24 50c-9-6-11-10-11-14a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 4-2 8-11 14Z" fill="#e0454f"/><path d="M48 34h16M48 44h16M48 54h10" stroke="#bba98f" stroke-width="4" stroke-linecap="round"/>'],
  pijama: ['Pôr o pijama', CAMISA('#8674cf') + '<path d="M38 32a11 11 0 1 0 11 15 11 11 0 0 1-11-15Z" fill="#ffd34d"/>'],
  brincar: ['Brincar', FIGURAS.bola],
  livre: ['Tempo livre', PIPA],
  banho: ['Banho', '<path d="M8 42h64v6a20 20 0 0 1-20 20H28A20 20 0 0 1 8 48Z" fill="#fff" stroke="#8fa9c4" stroke-width="4"/><path d="M18 42V18a8 8 0 0 1 16 0" stroke="#8fa9c4" stroke-width="5"/><g fill="#8fcbe6"><circle cx="34" cy="34" r="8"/><circle cx="48" cy="36" r="10"/><circle cx="60" cy="34" r="6"/></g>'],
  arrumar: ['Arrumar', '<path d="M10 36h60l-5 32H15Z" fill="#e2a04a"/><path d="M10 36h60v9H10Z" fill="#b8742c"/><circle cx="28" cy="26" r="11" fill="#e94b4b"/><path d="M42 14h18v22H42Z" fill="#3f8fe0"/>'],
  passear: ['Passear', '<path d="M8 66h64" stroke="#58a870" stroke-width="7" stroke-linecap="round"/><path d="M26 64V44" stroke="#8a5a34" stroke-width="7"/><circle cx="26" cy="30" r="18" fill="#58a870"/><path d="M50 64V46h16v18" stroke="#b57a48" stroke-width="6" stroke-linejoin="round"/>'],
  dormir: ['Dormir', FIGURAS.lua]
};
const pic = p => `<svg viewBox="0 0 80 80" fill="none" aria-hidden="true">${(PASSOS_ROTINA[p] || PASSOS_ROTINA.brincar)[1]}</svg>`;

// ---------- passos e horários ----------
// Um passo: { k, p (desenho), nome, h e f ('HH:MM', começo e fim), dias (0 é domingo), min (minutos antes de
// poder marcar), conf (um adulto confirma), livre (só mostra o período, não se marca) e etapas (textos curtos) }. O fim menor que o começo vale até meia-noite.
const HORA_SUGERIDA = {
  acordar: ['07:00', 30], banheiro: ['07:30', 15], dentes: ['07:30', 30], vestir: ['08:00', 15], cabelo: ['08:15', 15], cafe: ['08:00', 30],
  agua: ['10:00', 30], maos: ['11:45', 15], comer: ['12:00', 60], almoco: ['12:00', 60], escola: ['13:00', 240], lanche: ['15:30', 30], brincar: ['16:00', 150], livre: ['13:00', 150],
  passear: ['16:30', 60], licao: ['17:30', 45], arrumar: ['18:00', 30], banho: ['18:30', 30], jantar: ['19:30', 60], pijama: ['20:30', 30], historia: ['20:45', 15], dormir: ['21:00', 180]
};
const ETAPAS_SUGERIDAS = {
  dentes: ['Molhar a escova', 'Pôr a pasta', 'Escovar tudo', 'Enxaguar'], banho: ['Tirar a roupa', 'Passar sabonete', 'Enxaguar', 'Secar o corpo'],
  maos: ['Molhar as mãos', 'Passar sabonete', 'Enxaguar', 'Secar'], vestir: ['Tirar a roupa', 'Pôr a roupa limpa', 'Calçar o sapato'], arrumar: ['Juntar os brinquedos', 'Guardar na caixa']
};
const MOEDA_ROTINA = 1, TODOS_OS_DIAS = [0, 1, 2, 3, 4, 5, 6];
const emMin = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
const emHora = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const fimDo = p => emMin(p.f) > emMin(p.h) ? emMin(p.f) : 1440;
const naData = m => { const d = new Date(); d.setHours(0, m, 0, 0); return d; };
const nomeDo = p => p.nome || (PASSOS_ROTINA[p.p] || PASSOS_ROTINA.brincar)[0];
let chaveNova = 0;
function novoPasso(p, inicio) {
  const [h, dura] = HORA_SUGERIDA[p] || ['16:00', 30], i = inicio === undefined ? emMin(h) : inicio;
  return { k: Date.now().toString(36) + (chaveNova++).toString(36), p, nome: (PASSOS_ROTINA[p] || PASSOS_ROTINA.brincar)[0], h: emHora(i), f: emHora(Math.min(1439, i + dura)), dias: [...TODOS_OS_DIAS], min: 2, conf: false, livre: LIVRES.includes(p), etapas: [] };
}
// o dia inteiro sugerido: [desenho, começo, fim]
const LIVRES = ['brincar', 'livre'];
const DIA_COMPLETO = [
  ['acordar', '07:00', '07:30'], ['dentes', '07:30', '08:00'], ['cafe', '08:00', '08:30'], ['brincar', '08:30', '12:00'],
  ['almoco', '12:00', '13:00'], ['livre', '13:00', '15:30'], ['lanche', '15:30', '16:00'], ['brincar', '16:00', '18:30'],
  ['banho', '18:30', '19:00'], ['jantar', '19:30', '20:30'], ['dentes', '20:30', '21:00'], ['dormir', '21:00', '23:59']
];
// a lista curta de antes, com os horários que ela sugeria
const DIA_CURTO = { acordar: '07:00', dentes: '07:30', comer: '12:00', brincar: '16:00', banho: '18:30', dormir: '20:30' };
// Passos do dia completo que ainda não estão na lista. Com dois iguais, cada um fica com o de horário mais perto.
function faltamNoDia() {
  const usados = new Set();
  return DIA_COMPLETO.filter(([p, h]) => {
    const igual = Vila.e.rotina.filter(x => !usados.has(x.k) && (x.p === p || refeicaoDo(x) === p) && (DIA_COMPLETO.filter(d => d[0] === p).length < 2 || Math.abs(emMin(x.h) - emMin(h)) <= 240))
      .sort((a, b) => Math.abs(emMin(a.h) - emMin(h)) - Math.abs(emMin(b.h) - emMin(h)))[0];
    if (igual) usados.add(igual.k);
    return !igual;
  });
}
function completaDia() {
  for (const [p, h, f] of faltamNoDia()) Vila.e.rotina.push({ ...novoPasso(p), h, f });
  Vila.e.rotinaConferir = true;
}
// quem ainda tem a lista curta recebe o dia completo, sem perder nome, fala, marcas de hoje ou horário já ajustado;
// uma lista que o adulto montou não muda sozinha: em Adultos há um botão para completar
function completaListaCurta() {
  const e = Vila.e, l = e.rotina; if (e.rotinaCompleta) return;
  e.rotinaCompleta = true;
  if (l.length === 6 && Object.keys(DIA_CURTO).every(p => l.some(x => x.p === p))) {
    for (const x of l) {
      const sugerido = x.h === DIA_CURTO[x.p];
      if (x.p === 'comer') { x.p = emMin(x.h) < 1020 ? 'almoco' : 'jantar'; if (x.nome === 'Comer') x.nome = PASSOS_ROTINA[x.p][0]; }
      if (x.p === 'brincar') x.livre = true;
      if (sugerido && x.p === 'brincar') x.f = '18:30';
      if (sugerido && x.p === 'dormir') x.h = '21:00';
    }
    completaDia();
  }
  Vila.salva();
}
// a lista de antes não tinha horário: ganha um sugerido, na mesma ordem e com os mesmos nomes, e o adulto é avisado
function arrumaRotina() {
  const l = Vila.e.rotina;
  if (l.every(p => p.k)) return completaListaCurta();
  let ultimo = 0;
  Vila.e.rotina = l.map(p => {
    if (p.k) return p;
    const n = novoPasso(p.p); let i = Math.max(emMin(n.h), ultimo);
    if (i > 1410) i = 1410;
    ultimo = i + 15;
    return { ...novoPasso(p.p, i), nome: p.nome };
  });
  Vila.e.rotinaConferir = true; Vila.salva(); completaListaCurta();
}
const porHora = l => [...l].sort((a, b) => emMin(a.h) - emMin(b.h) || fimDo(a) - fimDo(b));

// ---------- o dia de hoje ----------
// hoje().rot guarda { [k]: { t, e: 'feito' ou 'espera' } }; a virada do dia começa um registro novo
const marcasDeHoje = () => { const d = Vila.hoje(); return d.rot || (d.rot = {}); };
const agoraEmMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
// cada passo de hoje com a situação: feito, espera (adulto confirma), passou, agora ou depois
function diaDaRotina() {
  arrumaRotina();
  const hoje = new Date().getDay(), m = agoraEmMin(), marcas = marcasDeHoje();
  const l = porHora(Vila.e.rotina.filter(p => p.dias.includes(hoje))).map(p => ({
    ...p, s: marcas[p.k] ? marcas[p.k].e : m >= fimDo(p) ? 'passou' : m >= emMin(p.h) ? 'agora' : 'depois'
  }));
  // um de cada vez: se dois horários se encontram, o segundo espera o primeiro, e o tempo livre dá a vez
  const agora = l.find(p => p.s === 'agora' && !p.livre) || l.find(p => p.s === 'agora');
  return { l, agora, depois: l.find(p => p !== agora && (p.s === 'depois' || (p.s === 'agora' && !p.livre))) };
}
// minutos que faltam para poder marcar: contam do começo do passo ou da última marcação, o que veio depois
function faltaParaMarcar(p) {
  const ult = Vila.hoje().rotUlt || 0, livre = Math.min(Math.max(emMin(p.h), ult) + (p.min || 0), fimDo(p) - 1);
  return Math.max(0, livre - agoraEmMin());
}
// só o passo de agora, na hora certa, e uma vez por dia; devolve true quando valeu
function marcaPasso(k) {
  const { agora } = diaDaRotina();
  if (!agora || agora.livre || agora.k !== k || faltaParaMarcar(agora) > 0) return false;
  marcasDeHoje()[k] = { t: Date.now(), e: agora.conf ? 'espera' : 'feito' };
  Vila.hoje().rotUlt = agoraEmMin();
  if (!agora.conf) Vila.e.moedas += MOEDA_ROTINA;
  Vila.salva();
  return true;
}
// o adulto confirma o que esperava por ele (vale a moeda), marca o que ficou para trás ou desmarca
function adultoMarca(k) {
  const m = marcasDeHoje(), tem = m[k];
  if (!tem) m[k] = { t: Date.now(), e: 'feito', adulto: true };
  else if (tem.e === 'espera') { tem.e = 'feito'; Vila.e.moedas += MOEDA_ROTINA; }
  else { if (!tem.adulto) Vila.e.moedas = Math.max(0, Vila.e.moedas - MOEDA_ROTINA); delete m[k]; }
  Vila.salva();
}
// para a tela de início
function agoraRotina() {
  const { agora, depois } = diaDaRotina(), p = agora || depois;
  return p && { p: p.p, nome: nomeDo(p), quando: agora ? 'Agora' : `Às ${hora(naData(emMin(p.h)))}` };
}

// ---------- falas ----------
const falaDoPasso = p => Voz.tem('passo-' + p.k) ? 'passo-' + p.k : p.nome === (PASSOS_ROTINA[p.p] || [])[0] ? 'rotina/' + p.p : '';
let vezRotina = 0;
async function falaRotina(...ids) {
  const minha = ++vezRotina; calaVoz();
  if (!Vila.e.voz) return;
  for (const id of ids) {
    if (!id) continue;
    if (!Voz.tem(id) && !await Voz.traz(id)) continue;
    if (minha !== vezRotina) return;
    if (!await Voz.toca(id)) return;
  }
}
const falaHoraDe = m => { const d = naData(m), l = partesDaFala(d); return l.map(p => 'horas/' + p.id); };

// ---------- o app ----------
function abreRotina({ area, passos, volta, titulo }) {
  const comida = telasDaComida({ area, titulo, refaz: () => mostra(), sai: () => mostra() });
  let lista = false, visto = '', etapa = 0, etapaDe = '', recado = 0;
  const quando = p => `${relogioPonteiros(naData(emMin(p.h)))}<span>${hora(naData(emMin(p.h)))}</span>`;
  const retrato = () => { const { l, agora } = diaDaRotina(); return JSON.stringify([Vila.chaveDia(), l.map(p => [p.k, p.s]), agora && faltaParaMarcar(agora) > 0]); };

  function mostraAgora() {
    const { l, agora, depois } = diaDaRotina();
    if (agora && etapaDe !== agora.k) { etapaDe = agora.k; etapa = 0; }
    const E = agora && !agora.livre ? agora.etapas : [], ultima = etapa >= E.length - 1, calma = agora && faltaParaMarcar(agora) > 0;
    const topo = !l.length ? '<p class="vazio">Hoje não tem rotina.</p>'
      : agora ? `<p class="quando">Agora</p><button type="button" class="agora" data-a="ouve">${pic(agora.p)}<b>${texto(nomeDo(agora))}</b>${E.length ? `<span class="etapa"><i>${etapa + 1}</i>${texto(E[etapa])}</span>` : ''}</button>
        ${agora.livre ? '' : E.length && !ultima ? '<button type="button" class="botao claro" data-a="etapa">Próximo</button>'
          : calma ? '<button type="button" class="botao espere" data-a="calma">Faça com calma</button>' : '<button type="button" class="botao" data-a="fiz">Já fiz!</button>'}`
      : depois ? `<p class="quando">Agora</p><button type="button" class="agora" data-a="livre">${pic('livre')}<b>Tempo livre</b></button>`
      : `<div class="agora">${figura('estrela')}<b>${l.every(p => p.s === 'feito' || p.livre) ? 'Tudo pronto por hoje!' : 'A rotina de hoje acabou.'}</b></div>`;
    area.innerHTML = `${topo}${depois ? `<button type="button" class="depois" data-k="${depois.k}"><em>Depois</em>${pic(depois.p)}<b>${texto(nomeDo(depois))}</b><span class="marca">${quando(depois)}</span></button>` : ''}
      <div class="atalhos">${l.length ? `<button type="button" data-a="dia">${pic('acordar')}<b>Ver o dia</b></button>` : ''}<button type="button" data-a="comi">${pic('comer')}<b>O que eu comi</b></button></div><p class="recadoRotina" role="status"></p>`;
  }
  function mostraDia() {
    const { l } = diaDaRotina();
    const marca = { feito: '<i class="ok">✓</i>', espera: '<i>?</i>', passou: '<small>Passou</small>', agora: '<small>Agora</small>' };
    area.innerHTML = `<ul class="dia">${l.map(p => `<li><button type="button" class="${p.s}" data-k="${p.k}">${pic(p.p)}<b>${texto(nomeDo(p))}</b><span class="marca">${marca[p.s] || quando(p)}</span></button></li>`).join('')}</ul><p class="recadoRotina" role="status"></p>`;
  }
  function mostra() {
    passos(0, 0); visto = retrato();
    if (comida.aberta()) return comida.mostra();
    titulo(lista ? 'Meu dia' : 'Rotina'); if (lista) mostraDia(); else mostraAgora();
  }
  function diz(t) { const r = area.querySelector('.recadoRotina'); r.textContent = t; clearTimeout(recado); recado = setTimeout(() => { r.textContent = ''; }, 5000); }
  const falaAgora = () => { const { agora, depois } = diaDaRotina(); falaRotina(agora ? falaDoPasso(agora) : depois ? 'rotina/livre' : ''); };

  function toque(k) {
    const p = diaDaRotina().l.find(p => p.k === k); if (!p) return;
    if (p.s !== 'depois' && refeicaoDo(p) && lista) { SOM.toca(); return comida.abre(refeicaoDo(p)); }
    SOM.toca();
    if (p.s === 'depois') { diz(`Ainda não é hora. Vai ser às ${hora(naData(emMin(p.h)))}.`); falaRotina(p.p === 'livre' ? '' : falaDoPasso(p), 'rotina/ainda', ...falaHoraDe(emMin(p.h))); }
    else if (p.s === 'passou') { diz('Esse já passou. Tudo bem!'); falaRotina('rotina/passou'); }
    else if (p.s === 'espera') { diz('Peça para um adulto confirmar.'); falaRotina('rotina/adulto'); }
    else falaRotina(falaDoPasso(p));
  }
  function fiz() {
    const { agora } = diaDaRotina();
    if (!agora || !marcaPasso(agora.k)) return mostra();
    SOM.pronto();
    // uma pausa para ela ver o que fez, e para outro toque não marcar o próximo
    area.innerHTML = `<div class="agora feito"><i class="ok">✓</i>${pic(agora.p)}<b>${agora.conf ? 'Peça para um adulto confirmar.' : 'Muito bem!'}</b>${agora.conf ? '' : `<span class="ganhou">${MOEDA}+${MOEDA_ROTINA}</span>`}</div>`;
    visto = ''; const minha = pausa = setTimeout(() => { pausa = 0; if (refeicaoDo(agora)) comida.abre(refeicaoDo(agora)); else mostra(); }, 3000);
    falaRotina(agora.conf ? 'rotina/adulto' : 'muitobem', !agora.conf && !diaDaRotina().agora && !diaDaRotina().depois ? 'rotina/pronto' : '');
    return minha;
  }
  let pausa = 0;
  area.onclick = ev => {
    const b = ev.target.closest('button'); if (!b || pausa) return;
    if (comida.aberta()) return comida.toque(b, diz);
    if (retrato() !== visto) { mostra(); return; } // a hora mudou enquanto a tela estava aberta
    const { a, k } = b.dataset;
    if (k) return toque(k);
    if (a === 'fiz') return void fiz();
    SOM.toca();
    if (a === 'calma') { diz('O botão já vem.'); falaRotina('rotina/calma'); }
    else if (a === 'etapa') { etapa++; mostra(); }
    else if (a === 'dia') { lista = true; mostra(); const l = area.querySelector('.dia .agora') || area.querySelector('.dia .depois'); if (l) l.scrollIntoView({ block: 'center' }); }
    else if (a === 'comi') comida.abre('');
    else falaAgora();
  };
  const sai = () => {
    if (comida.aberta()) { SOM.toca(); calaVoz(); comida.volta(); return true; }
    if (!lista) return false; lista = false; mostra(); return true;
  };
  volta(sai);
  const relogio = setInterval(() => { if (!pausa && !comida.aberta() && retrato() !== visto) mostra(); }, 2000);
  mostra(); falaAgora();
  return () => { clearInterval(relogio); clearTimeout(pausa); clearTimeout(recado); vezRotina++; };
}
