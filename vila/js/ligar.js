// Ligar: só para os contatos que o adulto cadastrou. Quem faz a ligação é o próprio iPhone.
const enderecoLigacao = c => (c.tipo === 'facetime' ? 'facetime:' : 'tel:') + encodeURIComponent(c.numero.replace(/[^\w+@.-]/g, '')).replace(/%2B/g, '+').replace(/%40/g, '@');
const rosto = c => /^data:image\//.test(c.foto || '') ? `<img src="${texto(c.foto)}" alt="">` : `<i>${texto((c.nome || '?')[0].toUpperCase())}</i>`;

function abreLigar({ area }) {
  const L = Vila.e.contatos.filter(c => c.nome && c.numero);
  function lista() {
    area.innerHTML = L.length ? `<div class="contatos">${L.map((c, i) => `<button type="button" data-i="${i}">${rosto(c)}<b>${texto(c.nome)}</b></button>`).join('')}</div>`
      : '<p class="vazio">Peça para um adulto colocar aqui as pessoas para quem você pode ligar.</p>';
  }
  area.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    SOM.toca();
    if (!b.dataset.i) return lista();
    const c = L[b.dataset.i];
    area.innerHTML = `<div class="chama">${rosto(c)}<b>${texto(c.nome)}</b><a class="botao verde" href="${texto(enderecoLigacao(c))}">Ligar</a><button type="button" class="botao claro">Não ligar</button></div>`;
  };
  lista();
}
