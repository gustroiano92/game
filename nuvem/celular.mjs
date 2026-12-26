// Endereço curto do celular: entrega o que está publicado no GitHub Pages.
// Cada versão nova do site aparece aqui sozinha; não há cópia para atualizar.
const ORIGEM = 'https://gustroiano92.github.io', PASTA = '/game';

export default {
  async fetch(pedido, env) {
    // a Liz mora em outro Worker (amiga-teste), ligado a este pelo binding LIZ; assim ela abre dentro do celular
    const liz = new URL(pedido.url);
    if (liz.pathname === '/liz') return Response.redirect(liz.origin + '/liz/', 302);
    if (liz.pathname.startsWith('/liz/')) {
      liz.pathname = liz.pathname.slice(4);
      return env.LIZ.fetch(new Request(liz, pedido));
    }
    // o progresso guardado mora no Worker celular-guarda (nuvem/), ligado pelo binding GUARDA
    if (liz.pathname.startsWith('/guarda/')) return env.GUARDA.fetch(pedido);
    // a lista dos canais do cinema vem do Worker celular-cinema (cinema-servidor/), ligado pelo binding CINEMA
    if (liz.pathname.startsWith('/cinema/') && env.CINEMA) return env.CINEMA.fetch(pedido);
    if (pedido.method !== 'GET' && pedido.method !== 'HEAD') return new Response('Método não aceito', { status: 405 });
    const url = new URL(pedido.url);
    // a raiz abre o celular; com ?vila ela é o Correria no Mix, aberto pelo Mercado
    if (url.pathname === '/' && !url.searchParams.has('vila')) return Response.redirect(url.origin + '/vila/', 302);
    const r = await fetch(ORIGEM + PASTA + url.pathname + url.search, { method: pedido.method, redirect: 'manual' });
    const cabecalhos = new Headers(r.headers);
    const destino = cabecalhos.get('location');
    if (destino) {
      const d = new URL(destino, ORIGEM);
      if (d.host === new URL(ORIGEM).host && d.pathname.startsWith(PASTA + '/')) cabecalhos.set('location', d.pathname.slice(PASTA.length) + d.search);
    }
    return new Response(r.body, { status: r.status, headers: cabecalhos });
  }
};
