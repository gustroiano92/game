// Contas: calculadora de teclas grandes. Até 20, o número também aparece em bolinhas.
function abreCalculadora({ area }) {
  let visor = '0', antes = null, sinal = '', novo = true;
  const conta = (a, b, s) => s === '+' ? a + b : s === '−' ? a - b : s === '×' ? a * b : b ? a / b : NaN;
  const escreve = n => Number.isFinite(n) ? String(Math.round(n * 100) / 100) : 'Não dá';
  const TECLAS = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', 'C', '0', '=', '+'];
  area.innerHTML = `<div class="visor" aria-live="polite"><small></small><b></b><div class="bolinhas"></div></div><div class="teclas">${TECLAS.map(t =>
    `<button type="button" data-t="${t}" class="${/\d/.test(t) ? '' : t === '=' ? 'igual' : 'op'}"${t === 'C' ? ' aria-label="Limpar"' : ''}>${t}</button>`).join('')}</div>`;
  function desenha() {
    const n = Number(visor);
    area.querySelector('small').textContent = sinal ? `${escreve(antes).replace('.', ',')} ${sinal}` : '';
    area.querySelector('.visor b').textContent = visor.replace('.', ',');
    area.querySelector('.bolinhas').innerHTML = Number.isInteger(n) && n > 0 && n <= 20 ? '<i></i>'.repeat(n) : '';
  }
  area.onclick = ev => {
    const t = ev.target.closest('[data-t]')?.dataset.t; if (!t) return;
    SOM.toca();
    if (/\d/.test(t)) { visor = novo || visor === '0' ? t : visor.length < 5 ? visor + t : visor; novo = false; }
    else if (t === 'C' || visor === 'Não dá') { visor = '0'; antes = null; sinal = ''; novo = true; }
    else {
      if (sinal && !novo) visor = escreve(conta(antes, Number(visor), sinal));
      sinal = ''; novo = true;
      if (t !== '=' && visor !== 'Não dá') { antes = Number(visor); sinal = t; }
    }
    desenha();
  };
  desenha();
}
