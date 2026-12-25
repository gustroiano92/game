// Música: um xilofone. Livre, ou seguindo a barra que acende até o fim da canção.
const BARRAS = [['Dó', 262, '#e0555a'], ['Ré', 294, '#ef9148'], ['Mi', 330, '#f3c13d'], ['Fá', 349, '#6fb35e'], ['Sol', 392, '#3fa59a'], ['Lá', 440, '#4b8fd6'], ['Si', 494, '#8674cf'], ['Dó', 523, '#cf67a4']];
// melodias tradicionais, em domínio público
const CANCOES = [['Estrelinha', [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0]], ['Alegria', [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1]], ['Sininho', [0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4, 2, 3, 4]]];

function abreMusica({ area, passos }) {
  let cancao = -1, i = 0;
  area.innerHTML = `<div class="cancoes">${['Livre', ...CANCOES.map(c => c[0])].map((n, k) => `<button type="button" data-k="${k - 1}">${n}</button>`).join('')}</div>
    <div class="xilofone">${BARRAS.map(([n, , c], k) => `<button type="button" data-b="${k}" style="--c:${c};--l:${100 - k * 6}%">${n}</button>`).join('')}</div>`;
  function desenha() {
    const alvo = cancao < 0 ? -1 : CANCOES[cancao][1][i];
    area.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.k === cancao));
    area.querySelectorAll('[data-b]').forEach(b => { b.classList.toggle('alvo', +b.dataset.b === alvo); b.classList.toggle('quieta', alvo >= 0 && +b.dataset.b !== alvo); });
    passos(i, cancao < 0 ? 0 : CANCOES[cancao][1].length);
  }
  // pointerdown responde na hora; o clique sem ponteiro vem do teclado e do VoiceOver
  function bate(b) {
    acordaSom();
    const k = +b.dataset.b;
    nota(BARRAS[k][1], 0, .9, 'sine', .6); nota(BARRAS[k][1] * 4, 0, .15, 'sine', .08);
    if (cancao < 0 || k !== CANCOES[cancao][1][i]) return;
    if (++i === CANCOES[cancao][1].length) { cancao = -1; i = 0; setTimeout(() => fala('muitobem'), 900); }
    desenha();
  }
  area.onpointerdown = ev => { const b = ev.target.closest('[data-b]'); if (b) bate(b); };
  area.onclick = ev => {
    const c = ev.target.closest('[data-k]'), b = ev.target.closest('[data-b]');
    if (c) { cancao = +c.dataset.k; i = 0; desenha(); } else if (b && ev.detail === 0) bate(b);
  };
  desenha();
  return () => { area.onpointerdown = null; };
}
