// Relógio com ponteiros e um tempo de espera que se vê diminuir.
const hora = d => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const parteDoDia = h => h < 5 ? 'Madrugada' : h < 12 ? 'Manhã' : h < 18 ? 'Tarde' : 'Noite';
const Espera = {
  fim: 0, total: 0,
  comeca(min) { this.total = min * 60000; this.fim = Date.now() + this.total; },
  resta() { return Math.max(0, this.fim - Date.now()); }
};
// toca mesmo que a criança já esteja em outro app
setInterval(() => { if (Espera.fim && !Espera.resta()) { Espera.fim = 0; SOM.fim(); } }, 500);

function abreRelogio({ area }) {
  function desenha() {
    const d = new Date(), h = d.getHours(), m = d.getMinutes(), r = Espera.resta(), f = r / (Espera.total || 1);
    const ponta = (g, t) => `${100 + Math.sin(g * Math.PI / 180) * t} ${100 - Math.cos(g * Math.PI / 180) * t}`;
    const mostrador = r
      ? `<circle cx="100" cy="100" r="86" fill="#fff"/>${f > .999 ? '<circle cx="100" cy="100" r="78" fill="#d2595c"/>' : `<path d="M100 100V22A78 78 0 ${f > .5 ? 1 : 0} 1 ${ponta(f * 360, 78)}Z" fill="#d2595c"/>`}`
      : `<circle cx="100" cy="100" r="86" fill="#fff"/>${Array.from({ length: 12 }, (_, i) => { const g = (i + 1) * Math.PI / 6; return `<text x="${100 + Math.sin(g) * 68}" y="${107 - Math.cos(g) * 68}" text-anchor="middle">${i + 1}</text>`; }).join('')}
        <path d="M100 100L${ponta(h % 12 * 30 + m / 2, 38)}" stroke="#d2595c" stroke-width="9"/><path d="M100 100L${ponta(m * 6, 56)}" stroke="#55619f" stroke-width="6"/><circle cx="100" cy="100" r="6" fill="#33251f"/>`;
    area.querySelector('.mostrador').innerHTML = `<svg viewBox="0 0 200 200" fill="none" stroke-linecap="round" aria-hidden="true"><circle cx="100" cy="100" r="97" fill="#55619f"/>${mostrador}</svg>`;
    area.querySelector('.digital').textContent = !r ? hora(d) : r > 60000 ? `Faltam ${Math.ceil(r / 60000)} minutos` : 'Falta 1 minuto';
    area.querySelector('.parte').textContent = r ? 'Quando o vermelho acabar, a espera acabou.' : parteDoDia(h);
    area.querySelector('.cancela').hidden = !r; area.querySelector('.espera').hidden = !!r;
  }
  area.innerHTML = `<div class="mostrador"></div><p class="digital"></p><p class="parte"></p>
    <div class="espera"><b>Esperar</b><div>${[1, 3, 5, 10].map(m => `<button type="button" data-m="${m}">${m} min</button>`).join('')}</div></div>
    <button type="button" class="botao claro cancela" hidden>Parar a espera</button>`;
  area.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    SOM.toca();
    if (b.dataset.m) Espera.comeca(+b.dataset.m); else Espera.fim = 0;
    desenha();
  };
  desenha();
  const t = setInterval(desenha, 1000);
  return () => clearInterval(t);
}
