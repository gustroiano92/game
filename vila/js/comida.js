// O que eu comi: em cada refeição a criança escolhe pelas figuras, quantas quiser, e pode mudar depois.
// É um diário, não uma tarefa: sem certo ou errado, sem contagem e sem moedas. Fica só neste aparelho.
// Para uma comida nova, acrescente um item em COMIDAS e a fala em vila/falas/comida/<id>.mp3.
const copo = (cor, extra = '') => `<path d="M20 14h40l-5 56H25Z" fill="#fff" stroke="#8fa9c4" stroke-width="4" stroke-linejoin="round"/><path d="M24 30h32l-3.500 36h-25Z" fill="${cor}"/>${extra}`;
const tigela = (cheio, cor = '#5b8fd0') => `${cheio}<path d="M8 40h64q-2 28-32 28T8 40Z" fill="${cor}"/><path d="M8 40h64" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>`;
const BATATAS = '<path d="M24 36 20 12h8l2 24m2 0V8h8v28m2 0 2-26h8l-3 26m2 0 5-20 7 2-6 20" fill="#ffd34d" stroke="#d99b1c" stroke-width="2.500" stroke-linejoin="round"/>';
const HAMBURGUER = '<path d="M10 36q2-24 30-24t30 24Z" fill="#dc9340"/><path d="M28 22h1m11-3h1m9 5h1" stroke="#fff1cf" stroke-width="4" stroke-linecap="round"/><path d="M8 40q8 8 16 0t16 0 16 0 16 0" stroke="#58a870" stroke-width="7" stroke-linecap="round"/><rect x="10" y="46" width="60" height="10" rx="5" fill="#7a4526"/><path d="M10 59h60q0 12-10 12H20q-10 0-10-12Z" fill="#dc9340"/>';
const COMIDAS = {
  Comida: {
    arroz: ['Arroz', tigela('<path d="M12 40q4-22 28-22t28 22Z" fill="#fff" stroke="#d8d0c2" stroke-width="3"/><path d="M28 30h5m8-5h5m5 9h5m-22 1h5" stroke="#d8d0c2" stroke-width="4" stroke-linecap="round"/>')],
    feijao: ['Feijão', tigela('<path d="M12 40q4-16 28-16t28 16Z" fill="#7a4526"/><g fill="#a0633a"><ellipse cx="28" cy="34" rx="6" ry="4"/><ellipse cx="42" cy="30" rx="6" ry="4"/><ellipse cx="54" cy="36" rx="6" ry="4"/></g>', '#e2806a')],
    carne: ['Carne', '<path d="M14 26C24 8 62 10 68 32S52 70 34 66 4 44 14 26Z" fill="#b5524a"/><path d="M22 30c8-12 32-10 37 4S48 58 36 56 14 42 22 30Z" fill="#d97b6c"/><circle cx="34" cy="38" r="8" fill="#fff1dc"/>'],
    frango: ['Frango', '<path d="M48 48 64 64" stroke="#fff1dc" stroke-width="9" stroke-linecap="round"/><circle cx="68" cy="60" r="6" fill="#fff1dc"/><circle cx="61" cy="68" r="6" fill="#fff1dc"/><path d="M12 24C20 6 48 8 56 26s-2 30-16 30S4 42 12 24Z" fill="#d98b3f"/><path d="M22 24q8-8 18-4" stroke="#f2b877" stroke-width="5" stroke-linecap="round"/>'],
    peixe: ['Peixe', '<ellipse cx="40" cy="44" rx="35" ry="26" fill="#fff" stroke="#c7b79c" stroke-width="4"/><path d="M16 44q16-18 34 0l12-9v18l-12-9q-18 18-34 0Z" fill="#7fb4d6"/><circle cx="26" cy="42" r="2.500" fill="#33251f"/>'],
    ovo: ['Ovo', '<path d="M12 44c-6-16 10-20 20-28s26-2 30 12 12 18 4 30-20 4-30 8-20-8-24-22Z" fill="#fff" stroke="#d8d0c2" stroke-width="3"/><circle cx="41" cy="39" r="13" fill="#ffc62e"/>'],
    macarrao: ['Macarrão', tigela('<path d="M14 40q0-18 12-14 4-12 14-4 10-8 14 4 12-4 12 14" fill="#ffd98a" stroke="#dca257" stroke-width="4"/><circle cx="40" cy="24" r="8" fill="#d2453f"/>')],
    salada: ['Salada', tigela('<path d="M12 40c-4-16 12-22 18-14 2-14 20-14 22-2 12-4 20 6 16 16Z" fill="#58a870"/><circle cx="32" cy="34" r="6" fill="#e0454f"/><circle cx="52" cy="35" r="5" fill="#f08a3c"/>', '#fff3d6')],
    sopa: ['Sopa', tigela('<path d="M28 28q-6-8 0-16m12 16q-6-8 0-16m12 16q-6-8 0-16" stroke="#c7b79c" stroke-width="4" stroke-linecap="round"/><path d="M10 40q30-14 60 0Z" fill="#f08a3c"/>')]
  },
  Lanche: {
    pao: ['Pão', FIGURAS.pao],
    paodequeijo: ['Pão de queijo', '<circle cx="28" cy="48" r="20" fill="#f2c35e"/><circle cx="54" cy="44" r="18" fill="#e9b34a"/><circle cx="42" cy="28" r="16" fill="#f7d27c"/><path d="M36 22q6-5 11 0M20 42q5-6 11-3m18 0q5-5 10-1" stroke="#fff1cf" stroke-width="4" stroke-linecap="round"/>'],
    queijo: ['Queijo', '<path d="M8 40 56 14q16 6 16 26v24H8Z" fill="#ffc62e"/><path d="M8 40h64v24H8Z" fill="#ffd968"/><circle cx="26" cy="52" r="6" fill="#e0a51c"/><circle cx="50" cy="50" r="5" fill="#e0a51c"/>'],
    hamburguer: ['Hambúrguer', HAMBURGUER],
    batata: ['Batata frita', BATATAS + '<path d="M14 34h52l-7 38H21Z" fill="#d2595c"/>'],
    pizza: ['Pizza', '<path d="M10 20 40 74 70 20Q40 6 10 20Z" fill="#ffd34d"/><path d="M8 24Q40 8 72 24l4-9Q40-3 4 15Z" fill="#c98242"/><circle cx="31" cy="30" r="6" fill="#d2453f"/><circle cx="50" cy="32" r="6" fill="#d2453f"/><circle cx="40" cy="50" r="6" fill="#d2453f"/>'],
    cachorroquente: ['Cachorro-quente', '<g transform="rotate(-25 40 40)"><rect x="6" y="24" width="68" height="34" rx="17" fill="#dc9340"/><rect x="1" y="33" width="78" height="15" rx="7.500" fill="#c4483f"/><path d="M12 41q6-8 11 0t11 0 11 0 11 0 11 0" stroke="#ffd34d" stroke-width="4" stroke-linecap="round"/></g>'],
    biscoito: ['Biscoito', '<circle cx="40" cy="40" r="30" fill="#d9a15a"/><g fill="#6b3f22"><circle cx="30" cy="28" r="5"/><circle cx="50" cy="32" r="5"/><circle cx="28" cy="48" r="5"/><circle cx="46" cy="52" r="5"/></g>']
  },
  Fruta: {
    maca: ['Maçã', FIGURAS.maca],
    banana: ['Banana', '<path d="M18 10c-6 30 14 56 50 54 4-1 4-7 0-9C44 52 30 34 28 10Z" fill="#ffd34d" stroke="#d99b1c" stroke-width="3" stroke-linejoin="round"/><path d="M18 11h10" stroke="#7a5a1e" stroke-width="6" stroke-linecap="round"/>'],
    morango: ['Morango', '<path d="M14 30c0-14 52-14 52 0 0 18-14 44-26 44S14 48 14 30Z" fill="#e0454f"/><path d="M40 26 22 28l6-10-8-6 14 1 6-9 6 9 14-1-8 6 6 10Z" fill="#4aa35a"/><g fill="#ffe08a"><circle cx="28" cy="40" r="2.500"/><circle cx="40" cy="38" r="2.500"/><circle cx="52" cy="40" r="2.500"/><circle cx="34" cy="52" r="2.500"/><circle cx="46" cy="52" r="2.500"/></g>'],
    laranja: ['Laranja', '<circle cx="40" cy="44" r="28" fill="#f5923e"/><path d="M40 18q0-8 4-12" stroke="#6b3f22" stroke-width="5" stroke-linecap="round"/><path d="M42 16q14-10 22 0-12 8-22 0Z" fill="#4aa35a"/><path d="M22 40q3-10 12-13" stroke="#ffc48a" stroke-width="5" stroke-linecap="round"/>'],
    uva: ['Uva', '<path d="M40 16V6" stroke="#6b3f22" stroke-width="5" stroke-linecap="round"/><path d="M42 12q14-10 22 2-12 8-22-2Z" fill="#4aa35a"/><g fill="#8a5cc0"><circle cx="24" cy="26" r="10"/><circle cx="42" cy="26" r="10"/><circle cx="59" cy="28" r="9"/><circle cx="32" cy="42" r="10"/><circle cx="50" cy="43" r="10"/><circle cx="41" cy="59" r="10"/></g>']
  },
  Doce: {
    bolo: ['Bolo', '<path d="M10 38 58 18q12 6 12 20Z" fill="#f7a8c8"/><path d="M10 38h60v28H10Z" fill="#fff1dc"/><path d="M10 47h60v8H10Z" fill="#e0454f"/><circle cx="50" cy="15" r="7" fill="#d2453f"/>'],
    chocolate: ['Chocolate', '<rect x="16" y="8" width="48" height="64" rx="7" fill="#6b3f22"/><path d="M40 10v32M18 26h44" stroke="#8d5a37" stroke-width="4"/><path d="M12 42h56v24q0 8-8 8H20q-8 0-8-8Z" fill="#8674cf"/>'],
    sorvete: ['Sorvete', '<path d="m24 42 16 34 16-34Z" fill="#dca257"/><circle cx="29" cy="34" r="14" fill="#f7a8c8"/><circle cx="51" cy="34" r="14" fill="#a5dcc0"/><circle cx="40" cy="22" r="14" fill="#fff1dc"/><circle cx="40" cy="7" r="5" fill="#d2453f"/>'],
    iogurte: ['Iogurte', '<path d="M16 24h48l-6 46H22Z" fill="#fff" stroke="#8fa9c4" stroke-width="4" stroke-linejoin="round"/><path d="M12 22h56" stroke="#ef8fbd" stroke-width="9" stroke-linecap="round"/><path d="M40 60c-12-8-14-12-14-17a7 7 0 0 1 14-3 7 7 0 0 1 14 3c0 5-2 9-14 17Z" fill="#ef8fbd"/>']
  },
  Bebida: {
    agua: ['Água', copo('#5db3e4')],
    suco: ['Suco', copo('#f5923e', '<path d="M42 30 52 4h12" stroke="#d2595c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')],
    leite: ['Leite', copo('#f6f1e6')],
    refrigerante: ['Refrigerante', copo('#6b3f22', '<path d="M42 30 52 4h12" stroke="#e0454f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><g fill="#fff" opacity=".7"><circle cx="34" cy="42" r="3"/><circle cx="44" cy="52" r="3"/><circle cx="36" cy="58" r="2.500"/></g>')]
  },
  Lugar: {
    casa: ['Em casa', '<path d="M16 38h48v32H16Z" fill="#f7d880"/><path d="M6 42 40 10l34 32Z" fill="#d2595c"/><path d="M33 70V50h14v20" fill="#8a5a34"/>'],
    escola: ['Na escola', '<path d="M30 18v-4a10 10 0 0 1 20 0v4" stroke="#8a3437" stroke-width="6"/><path d="M16 36a24 20 0 0 1 48 0v30a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6Z" fill="#d2595c"/><rect x="25" y="46" width="30" height="18" rx="5" fill="#f7d880"/>'],
    mcdonalds: ['McDonald’s', `<svg x="0" y="16" width="50" height="50" viewBox="0 0 80 80" fill="none">${HAMBURGUER}</svg><svg x="38" y="22" width="42" height="42" viewBox="0 0 80 80" fill="none">${BATATAS}<path d="M14 34h52l-7 38H21Z" fill="#d2595c"/></svg>`],
    restaurante: ['Restaurante', '<circle cx="42" cy="42" r="25" fill="#fff" stroke="#c7b79c" stroke-width="4"/><circle cx="42" cy="42" r="14" stroke="#e4d8c2" stroke-width="3"/><path d="M8 16v14m0 0v34M4 16v10q0 5 4 5t4-5V16m62 48V16q-7 6-6 24h6" stroke="#6d5d4b" stroke-width="4" stroke-linecap="round"/>']
  }
};
const TODAS_COMIDAS = Object.assign({}, ...Object.values(COMIDAS));
// refeições do dia: [nome, minuto em que abre, desenho do passo da rotina]; sempre as quatro, mesmo fora da rotina
const REFEICOES = { cafe: ['Café da manhã', 300, 'cafe'], almoco: ['Almoço', 630, 'almoco'], lanche: ['Lanche', 840, 'lanche'], jantar: ['Jantar', 1050, 'jantar'] };
// o passo "Comer" vira a refeição do horário dele
function refeicaoDo(p) {
  if (REFEICOES[p.p]) return p.p;
  if (p.p !== 'comer') return '';
  const m = emMin(p.h);
  return m < 630 ? 'cafe' : m < 870 ? 'almoco' : m < 1050 ? 'lanche' : 'jantar';
}
// abre no começo do passo da rotina ou, sem passo, na hora de costume; depois disso fica aberta o dia todo
function abreEm(r) {
  const passo = diaDaRotina().l.find(p => refeicaoDo(p) === r);
  return passo ? Math.min(emMin(passo.h), REFEICOES[r][1]) : REFEICOES[r][1];
}
const comiHoje = r => { const d = Vila.hoje(), c = d.comi || (d.comi = {}); return c[r] || (c[r] = []); };
const comidaDela = id => Vila.e.comidas.find(c => c.id === id);
const nomeComida = id => TODAS_COMIDAS[id] ? TODAS_COMIDAS[id][0] : (comidaDela(id) || {}).nome || '';
function figuraComida(id) {
  if (TODAS_COMIDAS[id]) return `<svg viewBox="0 0 80 80" fill="none" aria-hidden="true">${TODAS_COMIDAS[id][1]}</svg>`;
  const c = comidaDela(id);
  return c && /^data:image\//.test(c.foto) ? `<img src="${texto(c.foto)}" alt="">` : `<svg viewBox="0 0 80 80" fill="none" aria-hidden="true">${PRATO}</svg>`;
}
const existeComida = id => !!TODAS_COMIDAS[id] || !!comidaDela(id);

// telas da comida dentro da Rotina; `refaz` redesenha a tela atual e `sai` volta para a rotina
function telasDaComida({ area, titulo, refaz, sai }) {
  let onde = '', r = '', grupo = 'Comida', foto = '';
  const MAXIMO = 60;
  function refeicoes() {
    titulo('O que eu comi');
    const m = agoraEmMin();
    area.innerHTML = `<ul class="refeicoes">${Object.keys(REFEICOES).map(id => {
      const l = comiHoje(id).filter(existeComida), cedo = m < abreEm(id);
      return `<li><button type="button" data-refeicao="${id}"${cedo ? ' class="cedo"' : ''}>${pic(REFEICOES[id][2])}<b>${REFEICOES[id][0]}</b><span class="comidas">${l.slice(0, 4).map(figuraComida).join('')}${l.length > 4 ? `<i>+${l.length - 4}</i>` : ''}${!l.length && !cedo ? '<i>+</i>' : ''}</span></button></li>`;
    }).join('')}</ul><p class="recadoRotina" role="status"></p>`;
  }
  function escolher() {
    titulo(REFEICOES[r][0]);
    const l = comiHoje(r), dela = Vila.e.comidas.map(c => c.id), grupos = [...Object.keys(COMIDAS), 'Meus'];
    const itens = grupo === 'Meus' ? dela : Object.keys(COMIDAS[grupo]);
    const capa = g => g === 'Meus' ? '<svg viewBox="0 0 80 80" fill="none" aria-hidden="true"><path d="M40 16v48M16 40h48" stroke="#33251f" stroke-width="10" stroke-linecap="round"/></svg>' : figuraComida(Object.keys(COMIDAS[g])[0]);
    area.innerHTML = `<div class="grupos">${grupos.map(g => `<button type="button" data-grupo="${g}" aria-pressed="${g === grupo}">${capa(g)}<small>${g}</small></button>`).join('')}</div>
      <div class="pratos">${itens.map(id => `<button type="button" data-comida="${id}" aria-pressed="${l.includes(id)}">${figuraComida(id)}<b>${texto(nomeComida(id))}</b></button>`).join('')}${grupo === 'Meus' ? '<button type="button" data-a="nova" class="nova"><svg viewBox="0 0 80 80" fill="none" aria-hidden="true"><path d="M40 16v48M16 40h48" stroke="#33251f" stroke-width="9" stroke-linecap="round"/></svg><b>Outra coisa</b></button>' : ''}</div>
      <button type="button" class="botao" data-a="pronto">Pronto</button>`;
  }
  function nova() {
    titulo('Outra coisa');
    area.innerHTML = `<form class="novaComida"><label class="fotoComida" aria-label="Tirar uma foto">${foto ? `<img src="${foto}" alt="">` : `<svg viewBox="0 0 80 80" fill="none" aria-hidden="true">${ICONES.camera}</svg><b>Tirar foto</b>`}<input type="file" accept="image/*" capture="environment"></label>
      <label>Nome<input id="nomeComida" maxlength="20" autocomplete="off" enterkeyhint="done"></label><button class="botao">Guardar</button></form><p class="recadoRotina" role="status"></p>`;
    const campo = area.querySelector('#nomeComida'), form = area.querySelector('form');
    area.querySelector('[type=file]').onchange = async ev => {
      const f = ev.target.files[0]; if (!f) return;
      const u = URL.createObjectURL(f), i = new Image(), nome = campo.value; i.src = u;
      try {
        await i.decode();
        const l = Math.min(i.naturalWidth, i.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 160;
        c.getContext('2d').drawImage(i, (i.naturalWidth - l) / 2, (i.naturalHeight - l) / 2, l, l, 0, 0, 160, 160);
        foto = c.toDataURL('image/jpeg', .7);
      } catch (_) { /* não era imagem: fica sem foto */ }
      URL.revokeObjectURL(u);
      if (onde === 'nova' && form.isConnected) { nova(); area.querySelector('#nomeComida').value = nome; }
    };
    form.onsubmit = ev => {
      ev.preventDefault();
      const nome = campo.value.trim();
      if (!nome && !foto) { area.querySelector('.recadoRotina').textContent = 'Tire uma foto ou escreva o nome.'; return; }
      campo.blur();
      const id = 'c' + Date.now().toString(36);
      Vila.e.comidas.push({ id, nome, foto });
      // a mais antiga que ninguém usou nesta semana dá lugar à nova
      const usadas = new Set(Object.values(Vila.e.dias).flatMap(d => Object.values(d.comi || {}).flat()));
      while (Vila.e.comidas.length > MAXIMO) { const i = Vila.e.comidas.findIndex(c => c.id !== id && !usadas.has(c.id)); Vila.e.comidas.splice(Math.max(0, i), 1); }
      comiHoje(r).push(id); Vila.salva(); SOM.pronto();
      foto = ''; onde = 'escolher'; grupo = 'Meus'; refaz();
    };
  }
  function vai(o) { onde = o; refaz(); area.scrollTop = 0; }
  return {
    aberta: () => !!onde,
    abre(id) {
      if (id) { r = id; grupo = 'Comida'; vai('escolher'); falaRotina('comida/oque'); } else { vai('refeicoes'); falaRotina('comida/oque'); }
    },
    mostra() { if (onde === 'refeicoes') refeicoes(); else if (onde === 'escolher') escolher(); else nova(); },
    volta() {
      if (onde === 'nova') { foto = ''; vai('escolher'); }
      else if (onde === 'escolher') vai('refeicoes');
      else { onde = ''; sai(); }
    },
    toque(b, diz) {
      const { refeicao, grupo: g, comida, a } = b.dataset;
      if (refeicao) {
        SOM.toca();
        const m = abreEm(refeicao);
        if (agoraEmMin() < m) { diz(`Ainda não é hora. Vai ser às ${hora(naData(m))}.`); falaRotina('rotina/ainda', ...falaHoraDe(m)); } else this.abre(refeicao);
      } else if (g) { SOM.toca(); calaVoz(); grupo = g; refaz(); }
      else if (comida) {
        const l = comiHoje(r), i = l.indexOf(comida);
        if (i < 0) l.push(comida); else l.splice(i, 1);
        Vila.salva(); SOM.toca(); b.setAttribute('aria-pressed', i < 0);
        if (i < 0 && TODAS_COMIDAS[comida]) falaRotina('comida/' + comida); else falaRotina();
      } else if (a === 'nova') { SOM.toca(); calaVoz(); foto = ''; vai('nova'); }
      else if (a === 'pronto') { SOM.pronto(); calaVoz(); vai('refeicoes'); }
    }
  };
}
