// Adesivos: colar, arrastar, girar e aumentar na tela de início, na de bloqueio e nas fotos.
// Nas telas eles ficam atrás dos botões e nunca recebem toque, então nenhum app fica tapado.
const coracao = (c, dentro = '') => `<path d="M40 70C14 52 8 38 8 27a16 16 0 0 1 32-6 16 16 0 0 1 32 6c0 11-6 25-32 43Z" fill="${c}"/>${dentro}`;
const olhos = (x1, x2, y) => `<circle cx="${x1}" cy="${y}" r="4" fill="#33251f"/><circle cx="${x2}" cy="${y}" r="4" fill="#33251f"/>`;
// [grupo, nome, preço, desenho, contorno]; preço 0 já vem livre; o contorno só é preciso quando não pode ser o próprio desenho
const MEUS = 'Meus desenhos'; // os desenhos do dia que ela pintou (hoje.js)
const ADESIVOS = {
  gato: ['Bichos', 'Gato', 0, FIGURAS.gato],
  cao: ['Bichos', 'Cachorro', 0, '<path d="M20 16h40a8 8 0 0 1 8 8v20a26 26 0 0 1-56 0V24a8 8 0 0 1 8-8Z" fill="#d9a066"/><path d="M20 14c-12 0-16 14-14 34 10 2 16-8 18-32Zm40 0c12 0 16 14 14 34-10 2-16-8-18-32Z" fill="#8a5a34"/>' + olhos(30, 50, 36) + '<ellipse cx="40" cy="49" rx="7" ry="5" fill="#33251f"/><path d="M40 54v4m0 0q-5 5-9 1m9-1q5 5 9 1" stroke="#33251f" stroke-width="3" stroke-linecap="round"/>'],
  coelho: ['Bichos', 'Coelho', 5, '<path d="M28 34C16 18 18 4 26 4s12 14 10 28Zm24 0C64 18 62 4 54 4S42 18 44 32Z" fill="#e9e4f2"/><path d="M27 26c-4-8-3-15 0-15s5 8 4 16Zm26 0c4-8 3-15 0-15s-5 8-4 16Z" fill="#f7a8c8"/><circle cx="40" cy="50" r="25" fill="#e9e4f2"/>' + olhos(31, 49, 47) + '<path d="M36 55h8l-4 4Z" fill="#ef5da0"/><path d="M40 59q-5 6-9 2m9-2q5 6 9 2" stroke="#33251f" stroke-width="2.500" stroke-linecap="round"/>'],
  peixe: ['Bichos', 'Peixe', 5, FIGURAS.peixe],
  urso: ['Bichos', 'Urso', 10, '<circle cx="18" cy="20" r="12" fill="#a8703f"/><circle cx="62" cy="20" r="12" fill="#a8703f"/><circle cx="18" cy="20" r="6" fill="#e6b98c"/><circle cx="62" cy="20" r="6" fill="#e6b98c"/><circle cx="40" cy="42" r="29" fill="#a8703f"/><ellipse cx="40" cy="53" rx="14" ry="11" fill="#e6b98c"/>' + olhos(29, 51, 37) + '<ellipse cx="40" cy="48" rx="5" ry="4" fill="#33251f"/><path d="M34 56q6 5 12 0" stroke="#33251f" stroke-width="3" stroke-linecap="round"/>'],
  borboleta: ['Bichos', 'Borboleta', 10, '<path d="M38 40C30 12 6 8 6 24s14 22 32 18Zm4 0C50 12 74 8 74 24S60 46 42 42Z" fill="#8674cf"/><path d="M38 42C18 40 10 52 16 64s20 4 22-20Zm4 0c20-2 28 10 22 22s-20 4-22-20Z" fill="#ef8fbd"/><circle cx="20" cy="26" r="6" fill="#ffd34d"/><circle cx="60" cy="26" r="6" fill="#ffd34d"/><rect x="36" y="24" width="8" height="42" rx="4" fill="#33251f"/>'],
  coracao: ['Corações e flores', 'Coração', 0, coracao('#e0454f', '<path d="M19 28q0-8 7-9" stroke="#fff" stroke-width="5" stroke-linecap="round"/>')],
  rosa: ['Corações e flores', 'Coração rosa', 0, coracao('#f27db4', '<g fill="#fff"><circle cx="24" cy="28" r="4"/><circle cx="54" cy="26" r="4"/><circle cx="40" cy="40" r="4"/><circle cx="29" cy="49" r="3"/><circle cx="52" cy="47" r="3"/></g>')],
  laco: ['Corações e flores', 'Laço', 5, '<path d="M40 40C26 20 8 16 8 26v30c0 10 18 4 32-16Zm0 0c14-20 32-24 32-14v30c0 10-18 4-32-16Z" fill="#ef5da0"/><rect x="31" y="30" width="18" height="21" rx="8" fill="#c93b7f"/>'],
  feliz: ['Corações e flores', 'Coração feliz', 10, coracao('#8674cf', '<circle cx="30" cy="34" r="4" fill="#fff"/><circle cx="50" cy="34" r="4" fill="#fff"/><path d="M31 44q9 9 18 0" stroke="#fff" stroke-width="4" stroke-linecap="round"/>')],
  estrela: ['Estrelas', 'Estrela', 0, FIGURAS.estrela],
  lua: ['Estrelas', 'Lua', 0, FIGURAS.lua],
  arco: ['Estrelas', 'Arco-íris', 10, '<path d="M4 60a36 36 0 0 1 72 0H62a22 22 0 0 0-44 0Z" fill="#e0555a"/><path d="M9 60a31 31 0 0 1 62 0h-9a22 22 0 0 0-44 0Z" fill="#ffc62e"/><path d="M14 60a26 26 0 0 1 52 0h-4a22 22 0 0 0-44 0Z" fill="#4b8fd6"/><g fill="#e9f3fb"><circle cx="8" cy="60" r="7"/><circle cx="17" cy="58" r="8"/><circle cx="72" cy="60" r="7"/><circle cx="63" cy="58" r="8"/></g>'],
  foguete: ['Estrelas', 'Foguete', 10, '<path d="M30 60h20l-10 18Z" fill="#ffb01f"/><path d="M24 40 12 58l14 2Zm32 0 12 18-14 2Z" fill="#d2595c"/><path d="M40 4c16 12 18 36 12 58H28C22 40 24 16 40 4Z" fill="#dfe6ff"/><path d="M40 4c7 5 11 12 13 19H27C29 16 33 9 40 4Z" fill="#d2595c"/><circle cx="40" cy="36" r="8" fill="#4b8fd6"/>'],
  flor: ['Corações e flores', 'Flor', 0, FIGURAS.flor],
  maca: ['Comidinhas', 'Maçã', 0, FIGURAS.maca],
  pao: ['Comidinhas', 'Pão', 0, FIGURAS.pao],
  pizza: ['Comidinhas', 'Pizza', 5, '<path d="M10 20 40 74 70 20Q40 6 10 20Z" fill="#ffd34d"/><path d="M8 24Q40 8 72 24l4-9Q40-3 4 15Z" fill="#c98242"/><circle cx="31" cy="30" r="6" fill="#d2453f"/><circle cx="50" cy="32" r="6" fill="#d2453f"/><circle cx="40" cy="50" r="6" fill="#d2453f"/>'],
  sorvete: ['Comidinhas', 'Sorvete', 5, '<path d="m24 42 16 34 16-34Z" fill="#dca257"/><circle cx="29" cy="34" r="14" fill="#f7a8c8"/><circle cx="51" cy="34" r="14" fill="#a5dcc0"/><circle cx="40" cy="22" r="14" fill="#fff1dc"/><circle cx="40" cy="7" r="5" fill="#d2453f"/>'],
  morango: ['Comidinhas', 'Morango', 10, '<path d="M14 30c0-14 52-14 52 0 0 18-14 44-26 44S14 48 14 30Z" fill="#e0454f"/><path d="M40 26 22 28l6-10-8-6 14 1 6-9 6 9 14-1-8 6 6 10Z" fill="#4aa35a"/><g fill="#ffe08a"><circle cx="28" cy="40" r="2.500"/><circle cx="40" cy="38" r="2.500"/><circle cx="52" cy="40" r="2.500"/><circle cx="34" cy="52" r="2.500"/><circle cx="46" cy="52" r="2.500"/><circle cx="40" cy="63" r="2.500"/></g>'],
  bolinho: ['Comidinhas', 'Bolinho', 10, '<path d="M16 44h48l-7 30H23Z" fill="#8f6bc2"/><path d="M28 46l3 26m9-26v26m12-26-3 26" stroke="#c8b2e6" stroke-width="4"/><path d="M10 46c-2-12 8-14 10-14 0-12 10-18 20-18s20 6 20 18c2 0 12 2 10 14Z" fill="#f7a8c8"/><circle cx="40" cy="11" r="7" fill="#d2453f"/><path d="m25 34 5-3m10 5 5 3m8-12 3 5" stroke="#fff" stroke-width="4" stroke-linecap="round"/>']
};
// contorno branco de adesivo: o mesmo desenho por baixo, com traço grosso
const adesivo = id => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -8 96 96" width="288" height="288" fill="none" aria-hidden="true"><g stroke="#fff" stroke-width="11" stroke-linejoin="round">${ADESIVOS[id][4] || ADESIVOS[id][3]}</g>${ADESIVOS[id][3]}</svg>`;
const temAdesivo = id => !ADESIVOS[id][2] || !!Vila.e.adesivos.tem[id];
const Colagem = { LADO: .24, MAXIMO: 12, MENOR: .5, MAIOR: 2.6 };

// lado é o tamanho do adesivo de escala 1; posições são frações da tela ou da foto
const estiloAdesivo = (a, lado) => `left:${a.x * 100}%;top:${a.y * 100}%;width:${lado};height:${lado};transform:translate(-50%,-50%) rotate(${a.g}deg) scale(${a.t})`;
function desenhaAdesivos(el, lista, lado = '24vmin') {
  el.innerHTML = lista.map(a => `<div style="${estiloAdesivo(a, lado)}">${ADESIVOS[a.id] ? adesivo(a.id) : ''}</div>`).join('');
}
const mostraAdesivos = tela => desenhaAdesivos($('camada'), Vila.e.adesivos[tela]);

// ---------- editor, igual para as telas e para as fotos ----------
// lista é alterada no lugar; caixa() devolve o retângulo onde se cola; camada é onde se desenha
function editaAdesivos({ lista, caixa, camada, mudou = () => {}, pronto }) {
  const cola = $('cola'), dedos = new Map();
  let sel = -1, antes = null, folha = false, moveu = false, quadro = 0;
  cola.hidden = false;
  cola.innerHTML = '<div class="pega"></div><div class="moldura" hidden></div><div class="folhaAdesivos" hidden></div><div class="ferramentas"></div>';
  const q = s => cola.querySelector(s), pega = q('.pega'), moldura = q('.moldura');
  const lado = () => { const c = caixa(); return Colagem.LADO * Math.min(c.width, c.height); };
  const F = (a, nome, d) => `<button type="button" data-a="${a}" aria-label="${nome}"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg></button>`;
  function desenha(soMexeu) {
    const c = caixa(), a = lista[sel];
    if (soMexeu === true) camada.children[sel].style.cssText = estiloAdesivo(a, lado() + 'px'); // arrastando: não redesenha os outros
    else desenhaAdesivos(camada, lista, lado() + 'px');
    moldura.hidden = !a;
    camada.classList.toggle('naFrente', !!a); // o escolhido aparece inteiro; ao colar, vai para trás dos apps
    if (a) moldura.style.cssText = `left:${c.left + a.x * c.width}px;top:${c.top + a.y * c.height}px;width:${lado() * a.t}px;height:${lado() * a.t}px;transform:translate(-50%,-50%) rotate(${a.g}deg)`;
  }
  function barra() {
    q('.folhaAdesivos').hidden = !folha;
    q('.ferramentas').innerHTML = sel >= 0
      ? F('menor', 'Diminuir', '<path d="M9 20h22"/>') + F('maior', 'Aumentar', '<path d="M9 20h22M20 9v22"/>') + F('gira', 'Girar', '<path d="M31 14A13 13 0 1 0 33 23M32 5v10H22"/>') + F('tira', 'Tirar', '<path d="M8 11h24M16 11V6h8v5M11 11l2 23h14l2-23"/>') + '<button type="button" class="botao" data-a="solta">Colar</button>'
      : `<button type="button" class="botao claro" data-a="folha">${folha ? 'Fechar' : 'Mais adesivos'}</button><button type="button" class="botao" data-a="pronto">Pronto</button>`;
  }
  function mostraFolha() {
    const cheio = lista.length >= Colagem.MAXIMO, grupos = [...new Set(Object.values(ADESIVOS).map(a => a[0]))].sort((a, b) => (b === MEUS) - (a === MEUS));
    q('.folhaAdesivos').innerHTML = `<div class="saldo">${MOEDA}<b>${Vila.e.moedas}</b></div>${cheio ? '<p class="dica">Está cheio! Tire um adesivo antes.</p>' : ''}${grupos.map(g => `<h2>${g}</h2><div>${Object.keys(ADESIVOS).filter(id => ADESIVOS[id][0] === g).map(id =>
      `<button type="button" data-id="${id}" aria-label="${ADESIVOS[id][1]}"${cheio ? ' disabled' : ''}>${adesivo(id)}${temAdesivo(id) ? '' : `<em class="${ADESIVOS[id][2] > Vila.e.moedas ? 'falta' : ''}">${MOEDA}${ADESIVOS[id][2]}</em>`}</button>`).join('')}</div>`).join('')}`;
  }
  const limita = (v, a, b) => Math.max(a, Math.min(b, v));
  const guarda = () => { mudou(); desenha(); };
  function escolhe(i) { sel = i; folha = false; desenha(); barra(); }

  pega.onpointerdown = ev => {
    try { pega.setPointerCapture(ev.pointerId); } catch (_) {}
    dedos.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (dedos.size === 1) {
      const c = caixa(); let achou = -1;
      // o de cima primeiro; folga de 14 px para dedos pequenos
      for (let i = lista.length - 1; i >= 0 && achou < 0; i--) if (Math.hypot(c.left + lista[i].x * c.width - ev.clientX, c.top + lista[i].y * c.height - ev.clientY) < lado() * lista[i].t / 2 + 14) achou = i;
      moveu = false;
      if (achou >= 0 && achou !== sel) SOM.toca();
      escolhe(achou);
    }
    antes = null;
  };
  pega.onpointermove = ev => {
    if (!dedos.has(ev.pointerId)) return;
    const velho = dedos.get(ev.pointerId); dedos.set(ev.pointerId, [ev.clientX, ev.clientY]);
    const a = lista[sel]; if (!a) return;
    const c = caixa(), d = [...dedos.values()];
    if (d.length === 1) {
      a.x = limita(a.x + (ev.clientX - velho[0]) / c.width, 0, 1); a.y = limita(a.y + (ev.clientY - velho[1]) / c.height, 0, 1);
    } else {
      const [p, r] = d, dist = Math.hypot(p[0] - r[0], p[1] - r[1]), ang = Math.atan2(r[1] - p[1], r[0] - p[0]) * 180 / Math.PI;
      if (antes && antes[0]) { a.t = limita(a.t * dist / antes[0], Colagem.MENOR, Colagem.MAIOR); a.g = (a.g + ang - antes[1]) % 360; }
      antes = [dist, ang];
    }
    moveu = true; cola.classList.add('movendo');
    if (!quadro) quadro = requestAnimationFrame(() => { quadro = 0; if (lista[sel]) desenha(true); });
  };
  pega.onpointerup = pega.onpointercancel = ev => {
    dedos.delete(ev.pointerId); antes = null;
    if (!dedos.size) { cola.classList.remove('movendo'); if (moveu) guarda(); }
  };
  cola.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    const { a, id } = b.dataset, s = lista[sel];
    if (id) {
      if (lista.length >= Colagem.MAXIMO) return;
      if (!temAdesivo(id)) {
        if (ADESIVOS[id][2] > Vila.e.moedas) { SOM.toca(); fala('faltam'); return; }
        Vila.e.moedas -= ADESIVOS[id][2]; Vila.e.adesivos.tem[id] = true; Vila.salva(); SOM.perfeito();
      } else SOM.toca();
      lista.push({ id, x: .5, y: .42, g: 0, t: 1 }); mudou(); escolhe(lista.length - 1);
      return;
    }
    if (a === 'pronto') { fecha(); SOM.pronto(); pronto(); return; }
    SOM.toca();
    if (a === 'folha') { folha = !folha; if (folha) mostraFolha(); barra(); return; }
    if (a === 'solta') return escolhe(-1);
    if (!s) return;
    if (a === 'tira') { lista.splice(sel, 1); mudou(); return escolhe(-1); }
    if (a === 'gira') s.g = (s.g + 20) % 360;
    else s.t = limita(s.t * (a === 'maior' ? 1.2 : 1 / 1.2), Colagem.MENOR, Colagem.MAIOR);
    guarda();
  };
  const refaz = () => desenha();
  addEventListener('resize', refaz);
  function fecha() { cancelAnimationFrame(quadro); removeEventListener('resize', refaz); camada.classList.remove('naFrente'); cola.hidden = true; cola.innerHTML = ''; cola.onclick = null; }
  escolhe(-1);
  return fecha;
}

// cola direto na tela de verdade; no fim volta para os Ajustes
function colaNaTela(tela) {
  fechaPalco(); mostra(tela);
  editaAdesivos({
    lista: Vila.e.adesivos[tela], camada: $('camada'), mudou: Vila.salva,
    caixa: () => ({ left: 0, top: 0, width: innerWidth, height: innerHeight }),
    pronto: () => { mostraAdesivos(tela); abreAjustesEm('adesivos'); }
  });
}
// devolve uma foto nova com os adesivos; a original fica como estava
async function fotoComAdesivos(img, lista) {
  const c = document.createElement('canvas'), l = c.width = img.naturalWidth, h = c.height = img.naturalHeight, x = c.getContext('2d');
  x.drawImage(img, 0, 0, l, h);
  for (const a of lista) {
    const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(adesivo(a.id));
    await i.decode();
    const t = Colagem.LADO * Math.min(l, h) * a.t;
    x.save(); x.translate(a.x * l, a.y * h); x.rotate(a.g * Math.PI / 180); x.drawImage(i, -t / 2, -t / 2, t, t); x.restore();
  }
  const mini = await guardaFoto(c, l, h);
  c.width = c.height = 0;
  return mini;
}
