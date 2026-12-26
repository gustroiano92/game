// A tela da Casa e dos outros lugares do mundo: junta o mundo em Phaser (mundo.js), as atividades (atividades.js) e os menus em volta,
// que são HTML: a barra dos cômodos, a caixa de móveis e o criador de personagens.
const FIG_MENU = {
  pessoas: '<circle cx="22" cy="24" r="12" fill="#ffcf9e"/><path d="M10 22a12 12 0 0 1 24 0q-12-5-24 0Z" fill="#724133"/><path d="M4 62q0-22 18-22t18 22Z" fill="#ef5da0"/><circle cx="54" cy="20" r="13" fill="#d08b5b"/><path d="M41 18a13 13 0 0 1 26 0q-13-6-26 0Z" fill="#2c1b18"/><path d="M34 66q0-28 20-28t20 28Z" fill="#3f8fe0"/>',
  moveis: '<path d="M14 38V26a10 10 0 0 1 10-10h32a10 10 0 0 1 10 10v12Z" fill="#7cc3ea"/><path d="M6 40a8 8 0 0 1 16 0v8h36v-8a8 8 0 0 1 16 0v22H6Z" fill="#4a9fd4"/><path d="M14 62v7m52-7v7" stroke="#8a5a34" stroke-width="6" stroke-linecap="round"/>'
};
const svg80 = d => `<svg viewBox="0 0 80 80" fill="none" aria-hidden="true">${d}</svg>`;
// a figura do móvel é um recorte da imagem única
const fotoMovel = (m, cabe = 62) => { const [, , , , , , x, y, l, a] = medida(m), e = cabe / Math.max(l, a); return `<i class="cFoto" style="width:${l * e}px;height:${a * e}px;background-position:${-x * e}px ${-y * e}px;background-size:${2047 * e}px auto"></i>`; };

// `volta`: o jogo de onde ela está voltando, quando saiu daqui por um objeto (veja JOGOS_DO_MUNDO)
function abreCasa(ctx, id = 'casa', volta = '') {
  entraEm(id);
  const { area } = ctx;
  let fecha = null, mundo = null, tela = '', vez = 0, painel = '', imagem = lugar.imagem, escolhido = '', editando = null, grupo = '', aba = 'rosto', gravando = false, game = null;
  casa(); if (lugar.chega) lugar.chega();
  const q = s => area.querySelector(s), falaPassos = falaJunto;
  // as falas daqui não estão em lista.json: chegam quando a casa abre
  for (const f of lugar.falas) Voz.traz(f);

  function troca(nova) {
    if (mundo) mundo.salvaLugares(); mundo = null;
    if (fecha) fecha(); fecha = null;
    if (gravando) Voz.para();
    vez++; tela = nova; area.onclick = null; area.innerHTML = ''; area.className = 'a-casa t-' + nova; ctx.passos(0, 0);
  }

  // ---------- o mundo ----------
  function abreMundo(primeira) {
    troca('mundo'); ctx.titulo(lugar.nome); painel = ''; const minha = vez;
    fecha = Jogos.abre(async j => {
      const m = await montaMundo(j, aoIr); if (!m || !j.vivo || minha !== vez) return;
      mundo = m; game = m.game; barra(); mostraQuem();
      if (volta) { m.voltou(volta); volta = ''; }
      // `proxima` do lugar: a tarefa que continua a que ela acabou de fazer
      const p = lugar.proxima && lugar.proxima(); if (p) { avisa(p[1]); if (primeira) falaPassos(lugar.id + '/oi', p[2]); else fala(p[2]); } else if (primeira) fala(lugar.id + '/oi');
    }, { area, passos: () => {}, fim: () => {} });
    area.onclick = toqueNaBarra;
  }
  // chamado pelo Phaser no meio de um quadro: a troca de tela espera ele acabar
  function aoIr(que, valor) {
    if (que === 'avisa') return avisa(valor);
    if (que === 'quem') return mostraQuem();
    if (que === 'escolheu') { if (valor !== escolhido) { escolhido = valor; barraMoveis(); } return; }
    const minha = vez; setTimeout(() => {
      if (minha !== vez) return;
      if (que === 'atividade') abreAtividade(valor);
      else if (que === 'jogo') { const l = LUGARES.find(l => l.id === lugar.id); abreDoMundo(valor, { nome: lugar.volta, abre: () => abreNoPalco({ ...l, abre: c => abreCasa(c, l.id, valor) }, 'vila') }); }
      else if (que === 'gente') abreGente();
      else if (que === 'rotina') abreRotinaDeVerdade();
    });
  }
  // recado curto em cima da cena
  function avisa(t) {
    let p = q('.avisoCasa'); if (p) p.remove(); p = document.createElement('p'); p.className = 'avisoCasa'; p.setAttribute('role', 'status'); p.textContent = t; area.append(p); setTimeout(() => p.remove(), 4500);
  }
  // quando ela é outra pessoa, um botão com o rosto dela traz ela de volta
  function mostraQuem() {
    let b = q('.voltaSerEu'); if (b) b.remove(); if (euDaCasa() === elaMesma()) return;
    b = document.createElement('button'); b.type = 'button'; b.className = 'voltaSerEu'; b.innerHTML = `<svg viewBox="36 10 192 192" fill="none" aria-hidden="true">${svgCabeca(elaMesma())}</svg><b>Ser eu</b>`; area.append(b);
  }
  const rotinaAberta = () => { const a = APPS.find(a => a.id === 'rotina'); return a && appAberto(a); };
  function abreRotinaDeVerdade() { if (rotinaAberta()) abreApp('rotina'); }
  function barra() {
    let b = q('.barraCasa'); if (!b) { b = document.createElement('div'); b.className = 'barraCasa'; area.append(b); }
    if (painel) { b.classList.add('alta'); return painelMoveis(b); }
    b.classList.remove('alta');
    const p = lugar.proxima && lugar.proxima(), chama = p && BASE[ATIVIDADES[p[0]].movel][0]; // o cômodo da próxima tarefa fica destacado
    b.innerHTML = COMODOS.map(c => `<button type="button" data-comodo="${c.id}"${c.id === chama ? ' class="chama"' : ''} aria-label="${c.nome}">${figCasa(c.fig)}</button>`).join('') +
      `<button type="button" class="outra" data-a="gente" aria-label="Personagens">${svg80(FIG_MENU.pessoas)}</button>${lugar.loja ? `<button type="button" class="outra" data-a="moveis" aria-label="Arrumar a casa">${svg80(FIG_MENU.moveis)}</button>` : ''}`;
  }
  const cor = (l, i) => { const c = comodo(mundo.ondeEstou()); return (casa().cor[c.id] || c.cor)[i]; };
  function painelMoveis(b) {
    const rolou = b.querySelector('.fita') ? b.querySelector('.fita').scrollLeft : 0;
    const abas = [['moveis', 'Móveis'], ['parede', 'Parede'], ['chao', 'Chão']].map(([k, t]) => `<button type="button" data-aba="${k}" aria-pressed="${painel === k}">${t}</button>`).join('');
    const todos = [...Object.keys(LOJA).filter(m => !ondeFica(m)), ...Object.keys(BASE).filter(m => !ondeFica(m))].sort((a, b) => temMovel(b) - temMovel(a) || (LOJA[a] || 0) - (LOJA[b] || 0));
    const fita = painel === 'moveis' ? todos.map(m => `<button type="button" data-movel="${m}" aria-label="${NOMES_MOVEL[m]}${temMovel(m) ? '' : ', ' + moedas(LOJA[m])}"><span>${fotoMovel(m)}</span>${temMovel(m) ? '' : `<em class="${LOJA[m] > Vila.e.moedas ? 'falta' : ''}">${MOEDA}${LOJA[m]}</em>`}</button>`).join('')
      : (painel === 'parede' ? PAREDES : PISOS).map(([c], i) => `<button type="button" data-cor="${i}" aria-label="Cor ${i + 1}" aria-pressed="${cor(0, painel === 'parede' ? 0 : 1) === i}"><span class="amostra" style="background:${c}"></span></button>`).join('');
    b.innerHTML = `<div class="cTopo"><div class="cAbas">${abas}</div><span class="saldo">${MOEDA}<b>${Vila.e.moedas}</b></span><button type="button" class="cPronto" data-a="pronto">Pronto</button></div><div class="fita">${fita}</div>
      <button type="button" class="cGuardar" data-a="guarda" hidden>Guardar na caixa</button>`;
    b.querySelector('.fita').scrollLeft = rolou; barraMoveis();
  }
  function barraMoveis() { const g = q('.cGuardar'); if (g) g.hidden = !escolhido || FIXOS.includes(escolhido); }
  function toqueNaBarra(ev) {
    const b = ev.target.closest('button'); if (!b || !mundo) return;
    if (b.className === 'voltaSerEu') { acordaSom(); return mundo.sejaElaMesma(); }
    if (!b.closest('.barraCasa')) return;
    acordaSom(); const d = b.dataset;
    if (d.comodo) return mundo.vaiPara(d.comodo);
    if (d.a === 'gente') { SOM.toca(); return abreGente(); }
    if (d.a === 'moveis') { SOM.toca(); painel = 'moveis'; mundo.arruma(true); barra(); area.classList.add('arrumando'); ctx.titulo('Arrumar'); return fala('casa/moveis'); }
    if (d.a === 'pronto') return fechaMoveis();
    if (d.a === 'guarda') { SOM.toca(); mundo.guarda(escolhido); return barra(); }
    if (d.aba) { SOM.toca(); painel = d.aba; return barra(); }
    if (d.cor) {
      const c = comodo(mundo.ondeEstou()), l = [...(casa().cor[c.id] || c.cor)]; l[painel === 'parede' ? 0 : 1] = +d.cor;
      casa().cor[c.id] = l; Vila.salva(); som.pula(); mundo.pinta(); return barra();
    }
    if (d.movel) {
      if (!temMovel(d.movel)) {
        if (LOJA[d.movel] > Vila.e.moedas) { SOM.toca(); return fala('faltam'); }
        Vila.e.moedas -= LOJA[d.movel]; casa().tem[d.movel] = true; SOM.perfeito();
      } else SOM.toca();
      mundo.traz(d.movel); barra();
    }
  }
  function fechaMoveis() { SOM.toca(); painel = ''; escolhido = ''; area.classList.remove('arrumando'); mundo.arruma(false); barra(); ctx.titulo(lugar.nome); }

  // ---------- atividades ----------
  function abreAtividade(id) {
    const a = ATIVIDADES[id]; troca('atividade'); area.classList.add('at-' + id); ctx.titulo(a.nome);
    const minha = vez; fecha = Jogos.abre(a.monta, { area, passos: ctx.passos, fim: () => { if (minha === vez) terminou(id); } });
  }
  function terminou(id) {
    const a = ATIVIDADES[id], passo = passoDaRotina(), deVerdade = !!passo && a.rotina.includes(passo.p) && rotinaAberta();
    troca('fim'); const g = Vila.concluiu(lugar.id), noite = Vila.resta() <= 0;
    area.innerHTML = `<div class="fim"><h2>Muito bem!</h2>${svgPessoa(euDaCasa(), 'class="heroi"')}<div class="ganhou">${Array.from({ length: Vila.ESTRELAS }, (_, i) => estrela(i < g.estrelas)).join('')}</div>
      <p class="mais">${MOEDA}<b>+${g.moedas}</b></p>${g.presente ? `<p class="presente">Presente do dia: ${MOEDA}<b>+${g.presente}</b></p>` : ''}
      ${deVerdade ? `<button type="button" class="botao" data-a="rotina">Agora de verdade!</button><button type="button" class="botao claro" data-a="casa">${lugar.volta}</button>` : `<button type="button" class="botao" data-a="casa">${lugar.volta}</button>`}</div>`;
    g.presente ? SOM.festa() : SOM.pronto(); falaPassos(g.presente ? 'presente' : 'muitobem', ...(deVerdade ? ['casa/verdade'] : []));
    area.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; SOM.toca(); calaVoz(); if (b.dataset.a === 'rotina') abreRotinaDeVerdade(); else if (noite) fechaPalco(); else abreMundo(); };
  }

  // ---------- personagens ----------
  // todos que ela criou, e quem está neste lugar. Criar alguém não põe ninguém aqui: ela chama e se despede quando quiser
  function abreGente(primeira = true) {
    const rolou = !primeira && q('.rola') ? q('.rola').scrollTop : 0; troca('gente'); ctx.titulo('Personagens');
    const l = casa().gente, nomeDela = p => texto(p.nome || (p === l[0] ? 'Eu' : p.papel || (p.t === 'bicho' ? BICHOS[p.bicho] : ''))), outros = l.slice(1).filter(p => vemAqui(p) && !p.papel);
    area.innerHTML = `<div class="rola"><div class="elenco">${l.map((p, i) => `<div class="pessoa${vemAqui(p) ? ' aqui' : ''}"><button type="button" class="quem" data-p="${p.id}" aria-label="Mudar ${nomeDela(p) || 'personagem'}">${svgPessoa(p)}<b>${nomeDela(p)}</b></button>${i ? `<button type="button" class="vem" data-vem="${p.id}" aria-pressed="${vemAqui(p)}">${vemAqui(p) ? lugar.aqui : 'Chamar'}</button>` : ''}</div>`).join('')}</div>
      ${outros.length > 1 ? '<button type="button" class="botao claro" data-so="1">Ficar só eu</button>' : ''}
      ${l.length < GENTE_MAX ? `<h2>Criar</h2><div class="criar">${[['bebe', 'Bebê'], ['crianca', 'Criança', { cabelo: 'curly' }], ['jovem', 'Jovem'], ['adulto', 'Adulto'], ['idoso', 'Avós'], ['bicho', 'Bichinho']].map(([t, n, o]) => [t, n, svgPessoa({ ...pessoaNova(t), ...o })]).map(([t, n, s]) => `<button type="button" data-cria="${t}">${s}<b>${n}</b></button>`).join('')}</div>` : ''}</div>`;
    q('.rola').scrollTop = rolou; if (primeira) fala(lugar.id + '/quem');
    area.onclick = ev => {
      const b = ev.target.closest('button'); if (!b) return; acordaSom(); SOM.toca(); const d = b.dataset;
      if (d.p) return abreEditor(l.find(p => p.id === d.p));
      if (d.so) { outros.forEach(tiraDaqui); Vila.salva(); return abreGente(false); }
      if (d.vem) {
        const p = l.find(p => p.id === d.vem);
        if (vemAqui(p)) tiraDaqui(p); else { p.em = [...(p.em || ['casa']), lugar.id]; const [c, x] = BASE.porta || [COMODOS[0].id, 160]; poeEm(p, [c, Math.max(40, x - 60 + l.indexOf(p) * 47 % 120), 300 + l.indexOf(p) % 3 * 40]); som.pula(); }
        Vila.salva(); return abreGente(false);
      }
      if (!d.cria) return; const p = { ...pessoaNova(d.cria), em: [] }; l.push(p); Vila.salva(); abreEditor(p);
    };
  }
  const ABAS = { corpo: 'Corpo', rosto: 'Rosto', cabelo: 'Cabelo', roupa: 'Roupa', nome: 'Nome' };
  function abreEditor(p) {
    troca('editor'); editando = p; aba = p.t === 'bicho' ? 'bicho' : 'corpo'; grupo = ''; ctx.titulo(p.nome || 'Criar');
    area.onclick = toqueNoEditor; area.innerHTML = '<div class="cModelo"></div><div class="cAbas"></div><div class="rola cOpcoes"></div>'; mostraEditor();
  }
  function mostraEditor() {
    const p = editando, abas = p.t === 'bicho' ? { bicho: 'Bichinho', nome: 'Nome' } : ABAS;
    q('.cModelo').innerHTML = `${aba === 'corpo' ? svgEmEscala(p) : svgPessoa(p)}<button type="button" class="botao" data-a="prontinho">Pronto</button>`;
    q('.cAbas').innerHTML = Object.entries(abas).map(([k, t]) => `<button type="button" data-aba="${k}" aria-pressed="${aba === k}">${t}</button>`).join('');
    const bolas = (campo, l) => `<div class="cBolas">${l.map(c => `<button type="button" data-campo="${campo}" data-v="${c}" aria-label="Cor" aria-pressed="${p[campo] === c}" style="background:${c}"></button>`).join('')}</div>`;
    const busto = (campo, l, zoom = '40 14 184 190') => `<div class="cGrade">${l.map(v => `<button type="button" data-campo="${campo}" data-v="${v}" aria-pressed="${(p[campo] || '') === v}" aria-label="${v || 'Sem'}"><svg viewBox="${zoom}" fill="none" aria-hidden="true">${svgCabeca({ ...p, [campo]: v })}</svg></button>`).join('')}</div>`;
    const corpo = (campo, l) => `<div class="cGrade">${l.map(v => `<button type="button" data-campo="${campo}" data-v="${v}" aria-pressed="${p[campo] === v}" aria-label="${v}"><svg viewBox="68 148 128 ${corpoDe(p).pe - 140}" fill="none" aria-hidden="true"><g transform="translate(117 0)">${svgPerna({ ...p, [campo]: v })}</g><g transform="translate(147 0)">${svgPerna({ ...p, [campo]: v })}</g>${svgTronco({ ...p, [campo]: v })}</svg></button>`).join('')}</div>`;
    const id = 'gente-' + p.id, telas = {
      bicho: () => `<div class="cGrade">${Object.entries(BICHOS).map(([k, n]) => `<button type="button" data-campo="bicho" data-v="${k}" aria-pressed="${p.bicho === k}" aria-label="${n}">${figCasa(k)}</button>`).join('')}</div>`,
      corpo: () => { const quem = (campo, l) => `<div class="cGrade cInteiros${campo === 'idade' ? ' cIdades' : ''}">${l.map(([v, nome, o]) => `<button type="button" data-campo="${campo}" data-v="${v}" aria-pressed="${(campo === 'idade' ? idadeDe(p) : p[campo] || 0) === v}" aria-label="${nome}">${svgEmEscala({ ...p, ...o })}${campo === 'idade' ? `<b>${nome}</b>` : ''}</button>`).join('')}</div>`;
        return `<h2>Idade</h2>${quem('idade', Object.entries(IDADES).map(([k, [t, nome]]) => [k, nome, { t, idade: k }]))}<h2>Altura</h2>${quem('alt', ALTURAS.map((v, i) => [v, `Altura ${i + 1}`, { alt: v }]))}<h2>Tamanho</h2>${quem('corpo', CORPOS.map((v, i) => [v, `Tamanho ${i + 1}`, { corpo: v }]))}`; },
      rosto: () => bolas('pele', PELES_EM_ORDEM) + busto('boca', BOCAS, '70 60 124 100') + busto('oculos', OCULOS, '56 60 152 100') + (p.t === 'adulto' ? busto('barba', BARBAS, '60 60 144 130') : ''),
      cabelo: () => { const g = grupo || grupoDoCabelo(p), l = ['Curto', 'Comprido', 'Penteado', 'Chapéu', 'Cor'];
        return `<div class="cGrupos">${l.map(n => `<button type="button" data-grupo="${n}" aria-pressed="${g === n}">${n}</button>`).join('')}</div>` + (g === 'Cor' ? bolas('corC', CABELOS_EM_ORDEM) : g === 'Penteado' ? busto('preso', Object.keys(PRESOS), '0 0 264 280') + busto('enfeite', Object.keys(ENFEITES_CABELO), '0 0 264 280') : busto('cabelo', GRUPOS_CABELO[g], '0 0 264 280')); },
      roupa: () => bolas('corR', CORES_ROUPA) + corpo('roupa', Object.keys(ESTAMPAS)) + bolas('corB', CORES_ROUPA) + corpo('baixo', Object.keys(BAIXOS)) + bolas('corT', CORES_ROUPA),
      nome: () => `<label for="nomeGente">Nome</label><input id="nomeGente" maxlength="16" autocomplete="off" autocapitalize="words" value="${texto(p.nome)}">
        <button type="button" class="botao${gravando ? '' : ' claro'}" data-a="grava">${gravando ? 'Parar' : Voz.tem(id) ? 'Gravar de novo' : 'Gravar o nome com a voz'}</button>
        ${Voz.tem(id) && !gravando ? '<button type="button" class="botao claro" data-a="ouve">Ouvir</button>' : ''}<p class="erroGrava" role="alert"></p>
        ${p === casa().gente[0] ? '' : `<button type="button" class="cTirar" data-a="tira">Apagar este personagem</button>`}`
    };
    const o = q('.cOpcoes'), rolou = o.dataset.aba === aba ? o.scrollTop : 0; o.innerHTML = telas[aba](); o.dataset.aba = aba; o.scrollTop = rolou;
    const n = q('#nomeGente'); if (n) n.oninput = () => { p.nome = n.value.trim().slice(0, 16); Vila.salva(); ctx.titulo(p.nome || 'Criar'); };
  }
  async function toqueNoEditor(ev) {
    const b = ev.target.closest('button'); if (!b) return; acordaSom();
    const p = editando, d = b.dataset, id = 'gente-' + p.id, minha = vez;
    if (gravando) { if (d.a === 'grava') Voz.para(); return; }
    if (d.aba) { SOM.toca(); aba = d.aba; mostraEditor(); if (aba === 'nome') fala('casa/nome'); return; }
    if (d.grupo) { SOM.toca(); grupo = d.grupo; return mostraEditor(); }
    if (d.campo === 'idade') { p.t = IDADES[d.v][0]; if (d.v === p.t) delete p.idade; else p.idade = d.v; if (p.t !== 'adulto') p.barba = ''; Vila.salva(); som.pula(); return mostraEditor(); }
    if (d.campo) { SOM.toca(); p[d.campo] = d.campo === 'alt' || d.campo === 'corpo' ? +d.v : d.v; Vila.salva(); return mostraEditor(); }
    if (d.a === 'prontinho') { SOM.pronto(); return vemAqui(p) ? abreMundo() : abreGente(); }
    if (d.a === 'ouve') return Voz.toca(id);
    if (d.a === 'grava') {
      gravando = true; mostraEditor(); let erro = '';
      try { await Voz.grava(id); } catch (_) { erro = 'Não deu para gravar. Peça ajuda a um adulto para liberar o microfone.'; }
      gravando = false; if (minha !== vez) return; mostraEditor(); q('.erroGrava').textContent = erro; if (!erro) Voz.toca(id); return;
    }
    if (d.a === 'tira') {
      if (!d.certeza) { d.certeza = 1; b.textContent = 'Apagar para sempre? Toque de novo'; return; }
      casa().gente = casa().gente.filter(x => x !== p); Voz.apaga(id).catch(() => {});
      Vila.salva(); SOM.toca(); abreGente();
    }
  }

  ctx.volta(() => {
    if (tela === 'mundo' && !painel) return false;
    SOM.toca(); calaVoz();
    if (tela === 'mundo') fechaMoveis(); else if (tela === 'editor') abreGente(); else abreMundo();
    return true;
  });
  // acabou o tempo de vila do dia: a atividade em andamento termina, e o passeio se despede
  const relogio = setInterval(() => { if (tela !== 'atividade' && tela !== 'fim' && !gravando && Vila.resta() <= 0) { fechaPalco(); fala('dormir'); } }, 3000);
  abreMundo(!volta);
  return () => {
    clearInterval(relogio); troca('');
    // a imagem dos móveis é grande: sai da memória quando ela deixa a casa
    if (game && game.textures.exists(imagem)) { game.textures.remove(imagem); if (game.textures.exists('aberto')) game.textures.remove('aberto'); }
  };
}
