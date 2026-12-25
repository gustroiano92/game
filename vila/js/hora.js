// Hora falada: tocar em qualquer relógio diz a hora, e o desenho acompanha a fala
// (primeiro as horas, depois os minutos, por fim a parte do dia).
// Áudios em vila/falas/horas: h1 a h11, meiodia e meianoite para a hora exata; os mesmos com
// "c" na frente quando vêm os minutos (a voz não fecha a frase); m1 a m59; e a parte do dia.
// Mostrador, números e fala usam sempre 12 horas, para dizerem a mesma coisa.
const hora = d => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
const PARTES_DO_DIA = [['madrugada', 'madrugada', 5], ['manha', 'manhã', 12], ['tarde', 'tarde', 18], ['noite', 'noite', 24]];
const parteDoDia = h => PARTES_DO_DIA.find(p => h < p[2]);
const DESENHO_PARTE = {
  madrugada: FIGURAS.lua, noite: FIGURAS.lua,
  manha: '<path d="M40 8v8M16 18l6 6m42-6-6 6M6 44h8m52 0h8" stroke="#ffb01f" stroke-width="6" stroke-linecap="round"/><path d="M20 54a20 20 0 0 1 40 0Z" fill="#ffc62e"/><path d="M8 58h64" stroke="#58a870" stroke-width="7" stroke-linecap="round"/>',
  tarde: '<circle cx="40" cy="40" r="17" fill="#ffc62e"/><path d="M40 8v8m0 48v8M8 40h8m48 0h8M17 17l6 6m34 34 6 6m0-46-6 6M23 57l-6 6" stroke="#ffb01f" stroke-width="6" stroke-linecap="round"/>'
};

function partesDaFala(d) {
  const h = d.getHours(), m = d.getMinutes(), h12 = h % 12;
  const [idParte, parte] = parteDoDia(h);
  const cheia = h === 0 ? ['meianoite', 'É meia-noite'] : h === 12 ? ['meiodia', 'É meio-dia'] : ['h' + h12, h12 === 1 ? 'É 1 hora' : `São ${h12} horas`];
  const l = [{ fase: 'horas', id: (m ? 'c' : '') + cheia[0], texto: cheia[1] }];
  if (m) l.push({ fase: 'minutos', id: 'm' + m, texto: m === 1 ? 'e 1 minuto' : `e ${m} minutos` });
  // meio-dia e meia-noite já dizem a parte do dia
  if (h12) l.push({ fase: 'parte', id: idParte, texto: `É de ${parte}` });
  return l;
}
// deixa prontos os áudios da hora atual, para a fala sair logo no toque
const preparaHora = (d = new Date()) => { if (Vila.e.voz) for (const p of partesDaFala(d)) Voz.traz('horas/' + p.id); };

let vezHora = 0;
function fechaHora() { vezHora++; calaVoz(); $('falaHora').hidden = true; }
async function falaHora() {
  acordaSom(); calaVoz();
  const minha = ++vezHora, d = new Date(), h = d.getHours(), m = d.getMinutes(), n = h % 12 || 12, g = n * Math.PI / 6;
  const espera = ms => new Promise(ok => setTimeout(ok, ms)), tela = $('falaHora');
  tela.className = ''; tela.hidden = false;
  tela.innerHTML = `<svg viewBox="0 0 200 200" fill="none" stroke-linecap="round" aria-hidden="true"><circle cx="100" cy="100" r="97" fill="#55619f"/><circle cx="100" cy="100" r="86" fill="#fff"/>
      <circle class="volta60" cx="100" cy="100" r="91.500" pathLength="60" stroke-dasharray="0 60" transform="rotate(-90 100 100)"/>
      <circle class="alvoHora" cx="${100 + Math.sin(g) * 68}" cy="${100 - Math.cos(g) * 68}" r="15"/>
      ${Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * Math.PI / 6; return `<text x="${100 + Math.sin(a) * 68}" y="${107 - Math.cos(a) * 68}" text-anchor="middle">${i + 1}</text>`; }).join('')}
      <g class="pontHora"><path d="M100 100V62"/></g><g class="pontMin"><path d="M100 100V42"/></g><circle cx="100" cy="100" r="6" fill="#33251f"/></svg>
    <p class="numeros"><b class="nHoras">${n}</b>:<b class="nMin">${String(m).padStart(2, '0')}</b></p>
    <p class="frase" aria-live="polite"></p><svg class="imagemParte" viewBox="0 0 80 80" fill="none" aria-hidden="true">${DESENHO_PARTE[parteDoDia(h)[0]]}</svg>`;
  const q = s => tela.querySelector(s);
  await espera(60); // o desenho parado precisa aparecer antes de os ponteiros andarem
  for (const p of partesDaFala(d)) {
    if (minha !== vezHora) return;
    tela.className = p.fase;
    if (p.fase === 'horas') q('.pontHora').style.transform = `rotate(${n % 12 * 30 + m / 2}deg)`;
    if (p.fase === 'minutos') { q('.pontMin').style.transform = `rotate(${m * 6}deg)`; q('.volta60').setAttribute('stroke-dasharray', `${m} 60`); }
    q('.frase').textContent = p.texto;
    // a fala manda no tempo; sem áudio, dá tempo de olhar cada parte
    const falou = Vila.e.voz && await Voz.traz('horas/' + p.id) && minha === vezHora && await Voz.toca('horas/' + p.id);
    if (minha !== vezHora) return;
    await espera(!falou ? 1900 : p.fase === 'horas' && m ? 0 : 250); // horas e minutos são uma frase só
  }
  if (minha !== vezHora) return;
  tela.className = 'tudo';
  q('.frase').textContent = partesDaFala(d).filter(p => p.fase !== 'parte').map(p => p.texto).join(' ');
  await espera(4000);
  if (minha === vezHora) fechaHora();
}
