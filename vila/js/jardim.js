// Jardim: respirar junto com a flor. Ela abre quando o ar entra e fecha quando o ar sai.
const RESPIRO = { vezes: 5, entra: 4000, sai: 5000 };

function abreJardim({ area, passos, fim }) {
  let relogio = 0, feitas = 0;
  area.innerHTML = `<div class="respira"><div class="flor"><svg viewBox="-150 -150 300 300" aria-hidden="true">
    <g class="petalas">${Array.from({ length: 8 }, (_, i) => `<ellipse cy="-82" rx="38" ry="56" fill="${i % 2 ? '#f27db4' : '#f9a3cb'}" transform="rotate(${i * 45})"/>`).join('')}</g>
    <circle r="46" fill="#ffd34d"/><g fill="none" stroke="${TRACO}" stroke-width="5" stroke-linecap="round"><path d="M-20-4q6-8 12 0m16 0q6-8 12 0M-12 12q12 12 24 0"/></g></svg></div>
    <p class="ordem" aria-live="polite">Fique pertinho da flor</p></div>`;
  const flor = area.querySelector('.flor'), ordem = area.querySelector('.ordem');
  const diz = (t, id) => { ordem.textContent = t; fala(id); };
  passos(0, RESPIRO.vezes);
  function entra() {
    flor.style.transitionDuration = RESPIRO.entra + 'ms'; flor.classList.add('cheia');
    diz('Puxe o ar', 'puxe'); relogio = setTimeout(sai, RESPIRO.entra + 400);
  }
  function sai() {
    flor.style.transitionDuration = RESPIRO.sai + 'ms'; flor.classList.remove('cheia');
    diz('Solte o ar', 'solte'); relogio = setTimeout(() => {
      passos(++feitas, RESPIRO.vezes);
      feitas === RESPIRO.vezes ? fim() : entra();
    }, RESPIRO.sai + 400);
  }
  relogio = setTimeout(entra, 3000);
  return () => clearTimeout(relogio);
}
