// Ajustes: o app de configurações da criança. Tudo muda na hora, aparece na miniatura
// e pode voltar como era. O que é de adulto continua atrás do cadeado.
const CORES = { vermelho: ['Vermelho', '#c9484c', '#9c3236'], laranja: ['Laranja', '#b85a1c', '#8c4313'], verde: ['Verde', '#2f7d50', '#215a39'], azul: ['Azul', '#3a6fc4', '#2a5296'], roxo: ['Roxo', '#7a5cc0', '#5a4193'], rosa: ['Rosa', '#c2437f', '#93305f'] };
const FORMAS = { quadrado: ['Quadrado', '26%'], redondo: ['Redondo', '50%'], folha: ['Folha', '50% 14%'] };
const TAMANHOS = { pequeno: ['Pequeno', .78], medio: ['Médio', 1], grande: ['Grande', 1.14] };
const TOQUES = { gota: ['Gota', () => nota(520, 0, .08)], sino: ['Sino', () => nota(1050, 0, .35, 'sine', .14)], madeira: ['Madeira', () => nota(240, 0, .07, 'triangle', .3)] };
const RELOGIOS = { numeros: ['Números'], ponteiros: ['Ponteiros'] };
const BRILHOS = { baixo: ['Baixo', .45], medio: ['Médio', .22], alto: ['Alto', 0] };
const VOLUMES = { 0: ['Mudo'], 1: ['Baixo'], 2: ['Médio'], 3: ['Alto'] };
// o que aparece depois de atualizar; só a versão atual precisa estar aqui
const NOVIDADES = [['calculadora', 'Contas com figuras para contar'], ['vila', 'Os jogos da vila ganharam vida'], ['hoje', 'Todo dia tem coisa nova'], ['rotina', 'Veja o seu dia inteiro'], ['rotina', 'Conte o que você comeu']];

// se uma opção sair do código um dia, vale a do começo
const opcao = (lista, k) => lista[Vila.e.gosto[k]] || lista[Vila.GOSTO[k]];
function aplicaGosto() {
  const s = document.body.style, cor = opcao(CORES, 'cor');
  s.setProperty('--acao', cor[1]); s.setProperty('--acao2', cor[2]);
  s.setProperty('--forma', opcao(FORMAS, 'forma')[1]);
  s.setProperty('--tam', opcao(TAMANHOS, 'tamanho')[1]);
  $('brilho').style.opacity = opcao(BRILHOS, 'brilho')[1];
  volume = .5 * Vila.volume();
  SOM.toca = opcao(TOQUES, 'toque')[1];
}
// os quatro últimos lugares são a barra de baixo; app novo entra logo antes dela, sem mexer na ordem que a criança escolheu
function appsEmOrdem() {
  const l = [...new Set(Vila.e.gosto.ordem)].map(id => APPS.find(a => a.id === id)).filter(Boolean);
  if (l.length < NA_BARRA) return APPS;
  l.splice(-NA_BARRA, 0, ...APPS.filter(a => !l.includes(a)));
  return l;
}
const NA_BARRA = 4;
const abreAjustesEm = (pagina, atualizou) => abreNoPalco({ ...APPS.find(a => a.id === 'ajustes'), abre: c => abreAjustes(c, pagina, atualizou) }, 'inicio');
const relogioPonteiros = d => {
  const p = (g, t) => `M50 50L${50 + Math.sin(g * Math.PI / 180) * t} ${50 - Math.cos(g * Math.PI / 180) * t}`;
  return `<svg viewBox="0 0 100 100" fill="none" stroke-linecap="round" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="#fff" stroke="#55619f" stroke-width="8"/>${[0, 90, 180, 270].map(g => `<path d="M50 13v5" transform="rotate(${g} 50 50)" stroke="#33251f" stroke-width="4"/>`).join('')}<path d="${p(d.getHours() % 12 * 30 + d.getMinutes() / 2, 20)}" stroke="#d2595c" stroke-width="7"/><path d="${p(d.getMinutes() * 6, 30)}" stroke="#4b6fd6" stroke-width="5"/></svg>`;
};
const desenhoHora = d => opcao(RELOGIOS, 'relogio') === RELOGIOS.ponteiros ? relogioPonteiros(d) : hora(d);

function abreAjustes({ area, titulo, volta }, pagina, atualizou) {
  const g = () => Vila.e.gosto;
  let pega = -1, ocupado = false;
  const DES = {
    papel: ICONES.papeis,
    adesivos: ICONES.adesivos,
    cores: '<path d="M40 10c18 0 31 12 31 27 0 11-9 14-17 14-7 0-9 5-6 10 3 6-1 10-8 10C22 71 9 58 9 40s13-30 31-30Z" fill="#fff1dc" stroke="#bba98f" stroke-width="3"/><circle cx="25" cy="34" r="6" fill="#e0555a"/><circle cx="38" cy="23" r="6" fill="#ffc62e"/><circle cx="54" cy="29" r="6" fill="#4aa35a"/><circle cx="23" cy="50" r="6" fill="#3f8fe0"/>',
    icones: '<rect x="10" y="10" width="27" height="27" rx="7" fill="#93a2e6"/><circle cx="57" cy="23" r="14" fill="#ef9148"/><path d="M10 57a14 14 0 0 1 14-14h13v13a14 14 0 0 1-14 14A13 13 0 0 1 10 57Z" fill="#6fb35e"/><rect x="43" y="43" width="27" height="27" rx="7" fill="#d2595c"/>',
    ordem: '<rect x="8" y="26" width="26" height="28" rx="7" fill="#ef9148"/><rect x="46" y="26" width="26" height="28" rx="7" fill="#4b8fd6"/><path d="M22 18q18-13 36 0m0 0-9 1m9-1-2-8M58 62q-18 13-36 0m0 0 9-1m-9 1 2 8" stroke="#33251f" stroke-width="4" stroke-linecap="round"/>',
    sons: '<path d="M10 31h14l18-15v48L24 49H10Z" fill="#7a5cc0"/><path d="M52 30q8 10 0 20m9-30q17 20 0 40" stroke="#7a5cc0" stroke-width="6" stroke-linecap="round"/>',
    relogio: ICONES.relogio,
    brilho: `<circle cx="40" cy="40" r="15" fill="#ffc62e"/>${Array.from({ length: 8 }, (_, i) => `<path d="M40 8v9" transform="rotate(${i * 45} 40 40)" stroke="#ffb01f" stroke-width="6" stroke-linecap="round"/>`).join('')}`,
    atualizar: '<path d="M14 44a27 27 0 0 0 49 10M66 36a27 27 0 0 0-49-10" stroke="#2f7d50" stroke-width="8" stroke-linecap="round"/><path d="M12 12l3 18 17-6ZM68 68l-3-18-17 6Z" fill="#2f7d50"/>',
    volta: '<path d="M22 28h26a17 17 0 0 1 0 34H26" stroke="#6d5d4b" stroke-width="8" stroke-linecap="round"/><path d="M30 12 12 28l18 16Z" fill="#6d5d4b"/>'
  };
  const PAGINAS = { papel: 'Papel de parede', adesivos: 'Adesivos', cores: 'Cores', icones: 'Ícones', ordem: 'Trocar de lugar', sons: 'Sons', relogio: 'Relógio', brilho: 'Brilho', atualizar: 'Atualizar', volta: 'Voltar como era' };
  const des = d => `<svg viewBox="0 0 80 80" fill="none" aria-hidden="true">${d}</svg>`;

  // miniatura do celular; em "Trocar de lugar" ela vira a própria tela de mexer
  function mini(mexe) {
    const l = appsEmOrdem(), corte = l.length - NA_BARRA, some = a => !appAberto(a);
    const um = (a, i) => mexe ? `<button type="button" data-troca="${i}" aria-label="${a.nome}" aria-pressed="${pega === i}"${some(a) ? ` class="some"${a.pronta ? ' hidden' : ''}` : ''}>${icone(a)}<b>${a.nome}</b></button>` : some(a) ? '' : `<span>${icone(a)}</span>`;
    return `<div class="mini${mexe ? ' mexe' : ''}"${mexe ? '' : ' aria-hidden="true"'}>${papelDeParede()}<div class="miniHora">${desenhoHora(new Date())}</div>
      <div class="miniApps">${l.slice(0, corte).map(um).join('')}</div><div class="miniBarra">${l.slice(corte).map((a, i) => um(a, i + corte)).join('')}</div></div>`;
  }
  const escolha = (k, lista, desenha) => `<div class="escolhas">${Object.keys(lista).map(v =>
    `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${String(g()[k]) === v}">${desenha(v, lista[v])}<b>${lista[v][0]}</b></button>`).join('')}</div>`;
  const barras = n => `<span class="barras">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
  const CORPO = {
    papel: () => `${mini()}<div class="saldo"></div><div id="listaPapeis" class="itens"></div>`,
    adesivos: () => `<p class="dica">Onde você quer colar?</p><div class="escolhas"><button type="button" data-cola="inicio">${des(ICONES.papeis)}<b>Tela de início</b></button><button type="button" data-cola="bloqueio">${des(ICONES.adultos)}<b>Tela de bloqueio</b></button></div><p class="dica">Nas suas fotos também dá! Abra uma em Fotos.</p>`,
    cores: () => `${mini()}<button type="button" class="botao" tabindex="-1">Botão</button>${escolha('cor', CORES, (v, c) => `<span class="bola" style="background:${c[1]}"></span>`)}`,
    icones: () => `${mini()}<h2>Forma</h2>${escolha('forma', FORMAS, (v, f) => `<span class="bola" style="border-radius:${f[1]}"></span>`)}<h2>Tamanho</h2>${escolha('tamanho', TAMANHOS, (v, t) => `<span class="bola" style="transform:scale(${t[1] * .85});border-radius:26%"></span>`)}`,
    ordem: () => `<p class="dica">${pega < 0 ? 'Toque em um app.' : 'Agora toque no outro.'}</p>${mini(true)}`,
    sons: () => `<h2>Volume</h2>${escolha('volume', VOLUMES, v => barras(+v))}<h2>Som do toque</h2>${escolha('toque', TOQUES, () => des(DES.sons))}${Vila.e.som ? '' : '<p class="dica">Um adulto desligou os sons.</p>'}`,
    relogio: () => `${mini()}${escolha('relogio', RELOGIOS, v => v === 'numeros' ? '<span class="doze">3:00</span>' : relogioPonteiros(new Date(2000, 0, 1, 3)))}`,
    brilho: () => `${mini()}${escolha('brilho', BRILHOS, v => barras(['baixo', 'medio', 'alto'].indexOf(v) + 1))}`,
    atualizar: () => `<div class="atualiza"><div class="anel">${des(DES.atualizar)}</div><p class="dica" role="status">Versão ${Vila.VERSAO}</p><ul></ul><button type="button" class="botao" data-a="procura">Atualizar</button></div>`,
    volta: () => `${mini()}<p class="dica">As cores, os ícones, os sons e o papel de parede voltam como eram no começo. Seus adesivos ficam.</p><button type="button" class="botao" data-a="zera">Voltar como era</button>`
  };
  function desenha() {
    const y = area.scrollTop;
    titulo(pagina ? PAGINAS[pagina] : 'Ajustes');
    area.innerHTML = pagina ? `<div class="pagina">${CORPO[pagina]()}</div>`
      : `<div class="menu">${Object.keys(PAGINAS).map(p => `<button type="button" data-p="${p}">${des(DES[p])}<b>${PAGINAS[p]}</b></button>`).join('')}</div>`;
    if (pagina === 'papel') { mostraLoja(); $('listaPapeis').onclick = ev => { compra(ev); area.querySelector('.mini').outerHTML = mini(); }; }
    document.body.dataset.ceu = Vila.e.papel;
    area.scrollTop = y;
  }
  function vai(p) { pagina = p; pega = -1; desenha(); area.scrollTop = 0; }
  volta(() => { if (!pagina || ocupado) return ocupado; vai(''); return true; });

  function novidades(frase) {
    const a = area.querySelector('.atualiza'); a.classList.add('pronto');
    a.querySelector('p').textContent = frase;
  }
  async function procura(b) {
    if (ocupado) return;
    ocupado = true; b.disabled = true;
    const a = area.querySelector('.atualiza'), p = a.querySelector('p');
    a.classList.remove('pronto'); a.classList.add('girando'); p.textContent = 'Procurando novidades...';
    // um tempinho para ela ver o anel dar a volta
    const [r] = await Promise.all([Versao.procura(), new Promise(ok => setTimeout(ok, 2200))]);
    ocupado = false;
    if (!a.isConnected) return;
    a.classList.remove('girando'); b.disabled = false;
    if (r.tem === 'nova') { p.textContent = 'Achei! Colocando no celular...'; Versao.recarrega(r.nova); }
    else if (r.tem === 'igual') { SOM.pronto(); novidades('Seu celular já está novinho!'); }
    else p.textContent = r.tem === 'chegando' ? 'Tem novidade chegando. Tente mais tarde!' : 'Sem internet agora. Tente mais tarde!';
  }
  area.onclick = ev => {
    const b = ev.target.closest('button'); if (!b || ocupado) return;
    const { p, k, v, a, troca, cola } = b.dataset;
    if (cola) { SOM.toca(); colaNaTela(cola); }
    else if (p) { SOM.toca(); vai(p); }
    else if (k) {
      g()[k] = k === 'volume' ? +v : v; Vila.salva(); aplicaGosto(); SOM.toca(); desenha();
      area.querySelector(`[data-k="${k}"][data-v="${v}"]`).focus({ preventScroll: true });
    } else if (troca) {
      const i = +troca;
      if (pega < 0) pega = i;
      else {
        const l = appsEmOrdem().map(x => x.id); [l[pega], l[i]] = [l[i], l[pega]];
        g().ordem = l; pega = -1; Vila.salva();
      }
      SOM.toca(); desenha();
    } else if (a === 'procura') { SOM.toca(); procura(b); }
    else if (a === 'zera') {
      if (!b.dataset.certeza) { SOM.toca(); b.dataset.certeza = 1; b.textContent = 'Sim, voltar!'; return; }
      Vila.e.gosto = { ...Vila.GOSTO, ordem: [] }; Vila.e.papel = 'dia'; Vila.salva(); aplicaGosto(); SOM.pronto(); vai('');
    }
  };
  desenha();
  // acabou de atualizar: mostra o que chegou
  if (atualizou) {
    novidades(`Atualizado! Versão ${Vila.VERSAO}`);
    area.querySelector('ul').innerHTML = NOVIDADES.filter(([i]) => { const a = APPS.find(a => a.id === i); return !a || appAberto(a); }).map(([i, t]) => `<li>${des(ICONES[i])}<b>${t}</b></li>`).join('');
    area.querySelector('[data-a=procura]').textContent = 'Procurar de novo';
  }
}

// ---------- versão nova; nada do que está guardado no aparelho é tocado ----------
const Versao = {
  async procura() {
    try {
      const r = await fetch('../versao.txt?' + Date.now(), { cache: 'no-store' }), nova = (await r.text()).trim();
      if (!r.ok || !/^\d+$/.test(nova)) throw new Error('versao');
      if (nova === Vila.VERSAO) return { tem: 'igual', nova };
      // troca as páginas guardadas pelo Safari; os outros arquivos mudam de endereço a cada versão
      const [pagina] = await Promise.all([location.pathname, '../', '../?vila'].map(u => fetch(u, { cache: 'reload' })));
      return { tem: pagina.ok && (await pagina.text()).includes(`?v=${nova}"`) ? 'nova' : 'chegando', nova };
    } catch (_) { return { tem: 'erro' }; }
  },
  recarrega(nova) {
    try { sessionStorage.setItem('atualizou', nova); } catch (_) {}
    location.replace(location.pathname);
  },
  // verdadeiro uma vez só, logo depois de atualizar
  acabouDeAtualizar() {
    try { const v = sessionStorage.getItem('atualizou'); sessionStorage.removeItem('atualizou'); return v === Vila.VERSAO; } catch (_) { return false; }
  }
};
