// Rotina em Adultos: o dia de hoje, para confirmar ou ajustar, e a lista de passos com horário e dias.
const LETRAS_DIAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'], NOMES_DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
let passoAberto = '', gravandoPasso = '';
function mostraRotinaAdultos(aviso = '') {
  const { l } = diaDaRotina(), e = Vila.e;
  const situacao = { feito: 'Feito', espera: 'Esperando você', passou: 'Passou da hora', agora: 'Agora', depois: 'Ainda vem' };
  $('rotinaHoje').innerHTML = l.length ? l.map(p => `<li>${pic(p.p)}<span><b>${texto(nomeDo(p))}</b><small>${p.h} a ${p.f}. ${p.livre && p.s === 'passou' ? 'Tempo livre' : situacao[p.s]}</small></span>
    ${p.s === 'depois' || p.livre ? '' : `<button type="button" data-marca="${p.k}">${p.s === 'feito' ? 'Desmarcar' : p.s === 'espera' ? 'Confirmar' : 'Marcar feito'}</button>`}</li>`).join('') : '<li>Nenhum passo para hoje.</li>';
  $('comidaHoje').innerHTML = Object.keys(REFEICOES).map(r => [REFEICOES[r][0], ((Vila.hoje().comi || {})[r] || []).filter(existeComida).map(id => texto(nomeComida(id) || 'foto'))]).filter(([, c]) => c.length).map(([n, c]) => `<li><span><b>${n}</b><small>${c.join(', ')}</small></span></li>`).join('') || '<li>Nada marcado hoje.</li>';
  $('comidasDela').innerHTML = e.comidas.map(c => `<li>${figuraComida(c.id)}<span><b>${texto(c.nome || 'Sem nome')}</b></span><button type="button" data-tiracomida="${c.id}">Remover</button></li>`).join('');
  $('completaDia').hidden = !faltamNoDia().length;
  $('rotinaConferir').hidden = !e.rotinaConferir;
  $('editorRotina').innerHTML = porHora(e.rotina).map(p => `<li data-r="${p.k}"><button type="button" class="linhaPasso" data-abre="${p.k}" aria-expanded="${passoAberto === p.k}">${pic(p.p)}<span><b>${texto(nomeDo(p))}</b><small>${p.h} a ${p.f}${p.dias.length === 7 ? '' : p.dias.length ? ', ' + TODOS_OS_DIAS.filter(d => p.dias.includes(d)).map(d => NOMES_DIAS[d].slice(0, 3).toLowerCase()).join(' ') : ', nenhum dia'}</small></span></button>
    ${passoAberto === p.k ? ficha(p) : ''}</li>`).join('');
  $('novosPassos').innerHTML = Object.keys(PASSOS_ROTINA).map(p => `<button type="button" data-poe="${p}">${pic(p)}<small>${PASSOS_ROTINA[p][0]}</small></button>`).join('');
  $('avisoRotina').textContent = aviso;
}
function ficha(p) {
  const gravada = Voz.daqui('passo-' + p.k), sugere = ETAPAS_SUGERIDAS[p.p];
  return `<div class="ficha"><label>Nome<input data-campo="nome" value="${texto(p.nome)}" maxlength="24" autocomplete="off"></label>
    <div class="horarios"><label>Começa<input type="time" data-campo="h" value="${p.h}" required></label><label>Termina<input type="time" data-campo="f" value="${p.f}" required></label></div>
    <div class="dias" role="group" aria-label="Dias da semana">${LETRAS_DIAS.map((t, d) => `<button type="button" data-dia="${d}" aria-label="${NOMES_DIAS[d]}" aria-pressed="${p.dias.includes(d)}">${t}</button>`).join('')}</div>
    ${chave('livre', 'Tempo livre, sem marcar feito', p.livre)}
    ${p.livre ? '' : `<label>Tempo antes de poder marcar<select data-campo="min">${[...new Set([0, 1, 2, 5, 10, 15, 30, p.min])].sort((a, b) => a - b).map(m => `<option value="${m}"${m === p.min ? ' selected' : ''}>${m ? m + ' min' : 'Nenhum'}</option>`).join('')}</select></label>
    ${chave('conf', 'Um adulto confirma', p.conf)}
    <label>Etapas, uma por linha<textarea data-campo="etapas" rows="4">${texto(p.etapas.join('\n'))}</textarea></label>`}
    ${sugere && !p.livre && !p.etapas.length ? '<button type="button" class="botao claro" data-sugere="1">Usar etapas sugeridas</button>' : ''}
    <div class="falaPasso"><button type="button" data-gravapasso="1">${gravandoPasso === p.k ? 'Parar' : gravada ? 'Gravar de novo' : 'Gravar a fala'}</button>${gravada ? '<button type="button" data-ouvepasso="1">Ouvir</button><button type="button" data-tirafala="1">Apagar fala</button>' : ''}<button type="button" class="tira" data-tirapasso="1">Remover passo</button></div></div>`;
}
const HORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/;
function mudaPasso(campo) {
  const li = campo.closest('[data-r]'), p = li && Vila.e.rotina.find(p => p.k === li.dataset.r), c = campo.dataset.campo; if (!p || !c) return;
  if (c === 'nome') p.nome = campo.value.trim();
  else if (c === 'min') p.min = +campo.value;
  else if (c === 'etapas') p.etapas = campo.value.split('\n').map(t => t.trim().slice(0, 30)).filter(Boolean).slice(0, 6);
  else if (HORA_VALIDA.test(campo.value)) p[c] = campo.value.slice(0, 5);
  Vila.e.rotinaConferir = false; Vila.salva();
}
for (const t of ['input', 'change']) document.getElementById('rotinaAdultos').addEventListener(t, ev => mudaPasso(ev.target));
document.getElementById('rotinaAdultos').addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b) return;
  ev.stopPropagation();
  const d = b.dataset, li = b.closest('[data-r]'), e = Vila.e, p = li && e.rotina.find(p => p.k === li.dataset.r);
  let foco = '';
  if (d.marca) adultoMarca(d.marca);
  else if (d.tiracomida) e.comidas = e.comidas.filter(c => c.id !== d.tiracomida);
  else if (d.poe) { const n = novoPasso(d.poe); e.rotina.push(n); passoAberto = n.k; foco = n.k; }
  else if (d.abre) { passoAberto = passoAberto === d.abre ? '' : d.abre; foco = d.abre; }
  else if (b.id === 'completaDia') completaDia();
  else if (b.id === 'horariosCertos') e.rotinaConferir = false;
  else if (!p) return;
  else if (d.dia) p.dias = p.dias.includes(+d.dia) ? p.dias.filter(x => x !== +d.dia) : [...p.dias, +d.dia];
  else if (d.chave) p[d.chave] = !p[d.chave];
  else if (d.sugere) p.etapas = [...ETAPAS_SUGERIDAS[p.p]];
  else if (d.ouvepasso) { acordaSom(); Voz.toca('passo-' + p.k); return; }
  else if (d.tirafala) { try { await Voz.apaga('passo-' + p.k); } catch (_) {} }
  else if (d.gravapasso) {
    if (gravandoPasso) return Voz.para();
    acordaSom(); gravandoPasso = p.k; mostraRotinaAdultos();
    let erro = '';
    try { await Voz.grava('passo-' + p.k); } catch (_) { erro = 'Não deu para gravar. Confira se o microfone está liberado para esta página.'; }
    gravandoPasso = ''; mostraRotinaAdultos(erro); return;
  } else if (d.tirapasso) {
    if (!d.certeza) { d.certeza = 1; b.textContent = 'Remover mesmo?'; return; }
    e.rotina = e.rotina.filter(x => x !== p); passoAberto = ''; Voz.apaga('passo-' + p.k).catch(() => {});
  } else return;
  Vila.salva(); mostraRotinaAdultos();
  if (foco) $('editorRotina').querySelector(`[data-r="${foco}"]`).scrollIntoView({ block: 'nearest' });
  $('saldoAdulto').textContent = `Saldo: ${moedas(e.moedas)}.`;
});

// o cronograma depende do relógio do aparelho: compara com o do servidor e avisa o adulto se estiver errado
async function confereRelogio() {
  const el = $('relogioErrado'); el.hidden = true;
  try {
    const antes = Date.now(), r = await fetch('../versao.txt?relogio=' + antes, { cache: 'no-store' }), certo = Date.parse(r.headers.get('date')), idade = +r.headers.get('age') || 0;
    const dif = Math.round((Date.now() - certo - idade * 1000) / 60000);
    if (Math.abs(dif) < 5) return;
    el.textContent = `O relógio deste iPhone está ${Math.abs(dif) < 120 ? `uns ${Math.abs(dif)} minutos ${dif > 0 ? 'adiantado' : 'atrasado'}` : 'com a hora ou o dia errado'}, e a rotina segue por ele. Em Ajustes do iPhone, Geral, Data e Hora, ligue Automaticamente.`; el.hidden = false;
  } catch (_) { /* sem internet não dá para comparar */ }
}
