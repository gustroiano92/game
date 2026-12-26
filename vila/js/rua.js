// A rua da vila: mais larga que a tela, com um lugar no meio e um pedaço dos vizinhos dos lados.
// A criança passeia arrastando a rua ou a própria menina. Quem cuida do arrastar é o Embla Carousel 8.6.0
// (licença MIT), que também segura o toque do fim de um arrasto, para nenhum lugar abrir sem querer.
// A rua tem começo e fim, com árvores nas pontas, e abre onde ela parou neste aparelho.
const Rua = (() => {
  const PARADA = 'vila.parada', ARRASTO = 12; // px que separam arrastar de tocar, como em casa/mundo.js
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let embla = null, montada = '', lugares = [], pega = null, entra = () => {}, pediu = false;
  const menina = () => $('menina');
  const guarda = id => { try { localStorage.setItem(PARADA, id); } catch (_) {} };
  function parada() {
    let id = ''; try { id = localStorage.getItem(PARADA); } catch (_) {}
    return Math.max(0, lugares.indexOf(id));
  }

  // `casas`: [{ id, html }]. Só refaz quando algo mudou, para não atrapalhar um arrasto
  function mostra(casas, aoEntrar) {
    entra = aoEntrar;
    const html = casas.map(c => c.html).join('');
    if (pega || (html === montada && embla)) return;
    montada = html; lugares = casas.map(c => c.id);
    $('casas').innerHTML = html;
    if (embla) return embla.reInit({ startIndex: parada() });
    embla = EmblaCarousel($('rua'), { container: $('casas'), align: 'center', containScroll: false, dragThreshold: ARRASTO, duration: calmo ? 15 : 32, startIndex: parada() });
    embla.on('select', () => { const id = lugares[embla.selectedScrollSnap()]; if (id) guarda(id); });
    let antes = 0;
    embla.on('scroll', () => {
      const agora = embla.scrollProgress();
      if (!pega && Math.abs(agora - antes) > .0005) anda(Math.sign(agora - antes));
      antes = agora;
    }).on('settle', para).on('reInit', () => { antes = embla.scrollProgress(); para(); });
  }
  // a menina caminha enquanto a rua passa, virada para onde vai
  function anda(lado) { const m = menina(); m.classList.add('anda'); if (lado) m.style.setProperty('--lado', lado); }
  function para() { if (!pega) menina().classList.remove('anda'); }
  function vai(i) { embla.scrollTo(i); }

  // ---------- arrastar a menina ----------
  // Pela rua, ela vai até o lugar mais perto de onde foi solta. Levada até a construção, que cresce para avisar, ela entra.
  const meio = r => r.left + r.width / 2;
  const casaDe = i => embla.slideNodes()[i].querySelector('.lugar');
  function ondeEsta() {
    const r = menina().getBoundingClientRect(), x = meio(r), y = r.top + r.height / 2;
    let perto = 0, menor = Infinity, sobre = -1;
    lugares.forEach((_, i) => {
      const c = casaDe(i).getBoundingClientRect(), d = Math.abs(meio(c) - x);
      if (d < menor) { menor = d; perto = i; }
      if (x > c.left && x < c.right && y > c.top && y < c.bottom - c.height * .16) sobre = i;
    });
    return { perto, sobre };
  }
  function marca(i) { lugares.forEach((_, k) => casaDe(k).classList.toggle('alvo', k === i)); }
  // roda a cada quadro, para a rua continuar andando com o dedo parado perto da borda
  function segue(t) {
    if (!pega) return;
    pega.quadro = requestAnimationFrame(segue);
    if (!pega.andou) return;
    const m = menina(), rua = $('rua').getBoundingClientRect(), l = rua.width, borda = Math.min(l * .2, 120);
    const x = Math.max(-l / 2 + 30, Math.min(l / 2 - 30, pega.x - pega.x0)), y = Math.max(-rua.height + m.offsetHeight, Math.min(0, pega.y - pega.y0));
    m.style.transform = `translate(${x}px,${y}px)`;
    if (Math.abs(pega.x - pega.xAntes) > 3) { m.style.setProperty('--lado', Math.sign(pega.x - pega.xAntes)); pega.xAntes = pega.x; }
    const lado = pega.x < rua.left + borda ? -1 : pega.x > rua.right - borda ? 1 : 0;
    if (lado !== pega.lado) { pega.lado = lado; pega.passo = t + 250; }
    if (lado && t > pega.passo) {
      m.style.setProperty('--lado', lado); pega.passo = t + 900;
      if (lado > 0) embla.scrollNext(); else embla.scrollPrev();
    }
    const { sobre } = ondeEsta(); if (sobre !== pega.sobre) marca(pega.sobre = dormindo() ? -1 : sobre);
  }
  function solta(ev) {
    if (!pega || ev.pointerId !== pega.id) return;
    const p = pega, onde = p.andou && embla && lugares.length ? ondeEsta() : null; pega = null;
    cancelAnimationFrame(p.quadro);
    const m = menina(); m.classList.remove('levada'); m.style.transform = '';
    if (!p.andou) return;
    pediu = true; setTimeout(() => { pediu = false; }, 60); // o clique do fim do arrasto não conta
    if (!onde) return para();
    marca(-1);
    if (ev.type === 'pointerup' && onde.sobre >= 0 && !dormindo()) { para(); embla.scrollTo(onde.sobre, true); return entra(lugares[onde.sobre]); }
    if (onde.perto === embla.selectedScrollSnap()) { anda(0); setTimeout(para, 400); }
    vai(onde.perto);
  }
  function liga() {
    const m = menina();
    // Com o aparelho ocupado, como logo que a vila abre, o navegador entrega o toque sem deixar cancelar a rolagem, e o
    // Embla então larga o gesto. Aqui o touch-action já impede a rolagem para os lados: o gesto dela sempre vale.
    $('rua').addEventListener('touchmove', ev => { if (!ev.cancelable) Object.defineProperty(ev, 'cancelable', { value: true }); }, { capture: true, passive: true });
    m.addEventListener('pointerdown', ev => {
      if (pega || (ev.pointerType === 'mouse' && ev.button)) return;
      try { m.setPointerCapture(ev.pointerId); } catch (_) {}
      pega = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, y: ev.clientY, xAntes: ev.clientX, andou: false, lado: 0, passo: 0, sobre: -1 };
      pega.quadro = requestAnimationFrame(segue);
    });
    m.addEventListener('pointermove', ev => {
      if (!pega || ev.pointerId !== pega.id) return;
      pega.x = ev.clientX; pega.y = ev.clientY;
      if (!pega.andou && Math.hypot(pega.x - pega.x0, pega.y - pega.y0) > ARRASTO) { pega.andou = true; m.classList.add('levada'); anda(0); }
    });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) m.addEventListener(t, solta);
    $('casas').addEventListener('click', ev => {
      const b = ev.target.closest('.lugar'); if (!b || pega || dormindo()) return;
      embla.scrollTo(lugares.indexOf(b.dataset.id), true); entra(b.dataset.id);
    });
  }
  return { mostra, liga, arrastou: () => pediu };
})();
