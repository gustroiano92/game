// Pares: achar as figuras iguais. Não tem tempo nem erro; começa com 2 pares e cresce aos poucos.
const TAMANHOS_PARES = [2, 2, 3, 3, 4, 4, 6];

function abrePares({ area, passos, fim }) {
  const nivel = Vila.e.niveis.pares || 0;
  const n = TAMANHOS_PARES[Math.min(nivel, TAMANHOS_PARES.length - 1)];
  const embaralha = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
  // o desenho do dia sempre aparece; corações parecidos entre si ficam de fora
  const todas = [...new Set([...Object.keys(FIGURAS), ...Object.keys(ADESIVOS)])].filter(k => !['dia', 'rosa', 'feliz'].includes(k) && !k.startsWith('d-'));
  const tipos = embaralha(todas).slice(0, n);
  if (FIGURAS.dia) tipos[0] = 'dia';
  const cartas = embaralha([...tipos, ...tipos]);
  let abertas = [], achados = 0, vivo = true;

  area.innerHTML = `<div class="cartas n${n}">${cartas.map((k, i) =>
    `<button type="button" class="carta" data-i="${i}" aria-label="Carta ${i + 1}, fechada"><span class="verso">${figura('estrela')}</span><span class="frente">${figura(k)}</span></button>`).join('')}</div>`;
  passos(0, n);

  const fecha = l => l.forEach(b => { b.classList.remove('aberta'); b.setAttribute('aria-label', `Carta ${+b.dataset.i + 1}, fechada`); });
  let volta = 0;
  area.querySelector('.cartas').addEventListener('click', ev => {
    const b = ev.target.closest('.carta');
    if (!b || b.classList.contains('aberta')) return;
    if (abertas.length === 2) { clearTimeout(volta); fecha(abertas); abertas = []; }
    const k = cartas[b.dataset.i];
    b.classList.add('aberta');
    b.setAttribute('aria-label', nomeFigura(k));
    abertas.push(b);
    SOM.toca();
    if (abertas.length < 2) return;
    if (cartas[abertas[0].dataset.i] === k) {
      abertas.forEach(c => c.classList.add('par'));
      abertas = [];
      passos(++achados, n);
      SOM.pronto();
      if (achados === n) {
        Vila.e.niveis.pares = nivel + 1;
        setTimeout(() => vivo && fim(), 1100);
      }
    } else volta = setTimeout(() => { fecha(abertas); abertas = []; }, 1600);
  });
  return () => { vivo = false; clearTimeout(volta); };
}
