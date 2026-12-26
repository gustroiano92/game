// Câmera e Fotos. As fotos ficam neste aparelho e, com a nuvem ligada em Adultos, nos outros da família (nuvem.js); não vão para o app Fotos do iPhone.
const LADO_FOTO = 1280, LADO_MINI = 240;
async function emJpeg(fonte, l, a, lado, espelha) {
  const e = Math.min(1, lado / Math.max(l, a)), c = document.createElement('canvas');
  c.width = Math.round(l * e); c.height = Math.round(a * e);
  const x = c.getContext('2d');
  if (espelha) { x.translate(c.width, 0); x.scale(-1, 1); }
  x.drawImage(fonte, 0, 0, c.width, c.height);
  const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85));
  c.width = c.height = 0; // devolve a memória já; o Safari demora a soltar
  if (!b) throw new Error('foto');
  return b.arrayBuffer();
}
const comoFoto = dados => new Blob([dados], { type: 'image/jpeg' });
// a galeria mostra a miniatura: abrir todas as fotos inteiras esgota a memória de um iPhone antigo
async function guardaFoto(fonte, l, a, espelha) {
  const id = Date.now(), mini = await emJpeg(fonte, l, a, LADO_MINI, espelha);
  await Banco.poe('fotos', id, await emJpeg(fonte, l, a, LADO_FOTO, espelha));
  await Banco.poe('minis', id, mini);
  return comoFoto(mini);
}
async function miniatura(id) {
  let m = await Banco.le('minis', id);
  if (!m) { // foto de antes das miniaturas
    const u = URL.createObjectURL(comoFoto(await Banco.le('fotos', id))), i = new Image(); i.src = u;
    try { await i.decode(); m = await emJpeg(i, i.naturalWidth, i.naturalHeight, LADO_MINI); await Banco.poe('minis', id, m); } finally { URL.revokeObjectURL(u); }
  }
  return comoFoto(m);
}

function abreCamera({ area }) {
  let fluxo = null, frente = false, vivo = true, mini = '';
  area.innerHTML = `<div class="visorCamera"><video playsinline muted autoplay></video><p class="vazio" hidden></p></div>
    <div class="botoesCamera"><button type="button" data-a="fotos" aria-label="Ver as fotos">${figura('estrela')}</button><button type="button" data-a="tira" aria-label="Tirar foto" disabled></button>
    <button type="button" data-a="vira" aria-label="Virar a câmera"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 18a13 13 0 0 1 23-5m1 9a13 13 0 0 1-23 5M32 6v8h-8M8 34v-8h8"/></svg></button></div>
    <label class="botao claro doIphone" hidden>Usar a câmera do iPhone<input type="file" accept="image/*" capture="environment"></label>`;
  const q = s => area.querySelector(s), video = q('video'), aviso = q('.vazio'), tira = q('[data-a=tira]');
  q('[data-a=fotos]').innerHTML = `<svg viewBox="0 0 80 80" fill="none" aria-hidden="true">${ICONES.fotos}</svg>`;
  const para = () => { if (fluxo) fluxo.getTracks().forEach(t => t.stop()); fluxo = null; };
  const diz = t => { aviso.textContent = t; aviso.hidden = !t; };
  async function liga() {
    para(); tira.disabled = true;
    try {
      const f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: frente ? 'user' : 'environment', width: { ideal: 1280 } } });
      if (!vivo) return f.getTracks().forEach(t => t.stop());
      fluxo = f; video.srcObject = f; video.classList.toggle('espelho', frente);
      await video.play(); tira.disabled = false; diz('');
    } catch (_) {
      if (!vivo) return;
      diz('A câmera não abriu aqui.'); q('.doIphone').hidden = false;
    }
  }
  async function guarda(...f) {
    try {
      const b = await guardaFoto(...f);
      SOM.pronto(); if (!vivo) return;
      if (mini) URL.revokeObjectURL(mini);
      mini = URL.createObjectURL(b); q('[data-a=fotos]').innerHTML = `<img src="${mini}" alt="">`;
    } catch (_) { if (vivo) diz('Não deu para guardar a foto.'); }
  }
  area.onclick = async ev => {
    const a = ev.target.closest('button')?.dataset.a;
    if (a === 'vira') { SOM.toca(); frente = !frente; liga(); }
    else if (a === 'fotos') abreApp('fotos');
    else if (a === 'tira' && video.videoWidth) { tira.disabled = true; await guarda(video, video.videoWidth, video.videoHeight, frente); if (fluxo) tira.disabled = false; }
  };
  q('input').onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return;
    const u = URL.createObjectURL(f), i = new Image(); i.src = u;
    try { await i.decode(); await guarda(i, i.naturalWidth, i.naturalHeight); } catch (_) { diz('Não deu para abrir a foto.'); }
    URL.revokeObjectURL(u); ev.target.value = '';
  };
  // o iPhone desliga a câmera quando o app sai da frente
  const volta = () => { if (document.hidden) para(); else if (vivo) liga(); };
  document.addEventListener('visibilitychange', volta);
  liga();
  return () => { vivo = false; para(); document.removeEventListener('visibilitychange', volta); if (mini) URL.revokeObjectURL(mini); };
}

function abreFotos({ area }) {
  let ids = [], vivo = true, fechaEditor = null; const urls = new Map();
  let aberta = ''; // só uma foto inteira por vez
  const url = async id => {
    if (!urls.has(id)) urls.set(id, URL.createObjectURL(await miniatura(id)));
    return urls.get(id);
  };
  const solta = () => { if (aberta) URL.revokeObjectURL(aberta); aberta = ''; };
  async function grade(abreNova) {
    try { ids = (await Banco.ids('fotos')).reverse(); } catch (_) { ids = []; }
    if (!vivo) return;
    if (abreNova && ids.length) return foto(0);
    area.innerHTML = ids.length ? `<div class="grade">${ids.map((id, i) => `<button type="button" data-i="${i}" aria-label="Foto ${i + 1}"></button>`).join('')}</div>`
      : '<p class="vazio">Ainda não tem fotos. Tire uma na Câmera!</p>';
    for (const b of area.querySelectorAll('[data-i]')) { let u; try { u = await url(ids[b.dataset.i]); } catch (_) { continue; } if (!vivo) return; if (!b.isConnected) return; b.innerHTML = `<img src="${u}" alt="">`; }
  }
  async function foto(i) {
    const dados = await Banco.le('fotos', ids[i]); if (!vivo) return;
    solta(); const u = aberta = URL.createObjectURL(comoFoto(dados));
    area.innerHTML = `<div class="foto"><img src="${u}" alt="Foto ${i + 1}"></div><div class="botoesFoto"><button type="button" class="botao claro" data-a="grade">Todas</button><button type="button" class="botao claro" data-a="enfeita">Adesivos</button><button type="button" class="botao" data-a="apaga" data-id="${i}">Apagar</button></div>`;
  }
  function enfeita() {
    const img = area.querySelector('.foto img'), lista = [], camada = document.createElement('div');
    camada.className = 'camada naFoto'; document.body.append(camada);
    const caixa = () => { const c = img.getBoundingClientRect(); camada.style.cssText = `left:${c.left}px;top:${c.top}px;width:${c.width}px;height:${c.height}px`; return c; };
    area.querySelector('.botoesFoto').style.visibility = 'hidden';
    const fecha = editaAdesivos({ lista, caixa, camada, pronto: async () => {
      fechaEditor = null; camada.remove();
      try { if (lista.length) await fotoComAdesivos(img, lista); } catch (_) { /* sem espaço: a foto original continua lá */ }
      if (vivo) lista.length ? await grade(true) : area.querySelector('.botoesFoto').style.visibility = '';
    } });
    fechaEditor = () => { fecha(); camada.remove(); };
  }
  area.onclick = async ev => {
    const b = ev.target.closest('button'); if (!b) return;
    SOM.toca();
    if (b.dataset.i) foto(+b.dataset.i);
    else if (b.dataset.a === 'grade') grade();
    else if (b.dataset.a === 'enfeita') enfeita();
    else if (b.dataset.certeza) {
      const id = ids[b.dataset.id];
      try { await Banco.tira('fotos', id); await Banco.tira('minis', id); if (urls.has(id)) URL.revokeObjectURL(urls.get(id)); urls.delete(id); } catch (_) {}
      if (vivo) grade();
    } else { b.dataset.certeza = 1; b.textContent = 'Apagar mesmo?'; }
  };
  grade();
  return () => { vivo = false; if (fechaEditor) fechaEditor(); solta(); urls.forEach(u => URL.revokeObjectURL(u)); };
}
