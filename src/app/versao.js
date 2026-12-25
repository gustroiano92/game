// Atualização automática (ARQUITETURA 22.3), com o comportamento do jogo atual: recarrega só na capa, uma vez por versão.

/** @param {{versao:string|null, naCapa:()=>boolean}} cfg versao = ?v= do próprio pacote */
export function criaVersao({ versao, naCapa }) {
  let nova = '', conferiu = -1e9;

  function atualiza() {
    if (!nova || nova === versao || !versao || !naCapa()) return;
    try { if (sessionStorage.getItem('foi') === nova) return; sessionStorage.setItem('foi', nova); } catch { return; }   // sem registro, recarregar viraria laço
    location.replace(location.pathname + '?n=' + nova);
  }
  async function confere() {
    if (!location.protocol.startsWith('http') || performance.now() - conferiu < 3e4) return atualiza();
    conferiu = performance.now();
    try {
      const r = await fetch('versao.txt?' + Date.now(), { cache: 'no-store' }), v = (await r.text()).trim();
      if (r.ok && /^\d+$/.test(v)) { nova = v; atualiza(); }
    } catch { /* sem rede: segue com a que tem */ }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) confere(); });
  return { confere };
}
