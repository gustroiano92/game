// Pausa: a placa "Volto já" que todo mercadinho pendura na porta.
import { el, desenho, botao } from './dom.js';
import { T } from './textos.js';
import { menina } from './retrato.js';

/** @param {any} ctx */
export function fazPausa(ctx, { dia }) {
  const { app, salvar, som } = ctx, livia = salvar.le().livia;
  let certeza = 0;
  const volta = botao({ classe: 'forte', icone: 'voltar', texto: T.voltar, ao: () => app.pausa(false) });
  const sair = botao({ classe: 'fino', texto: T.sairDoDia, ao() {
    if (livia || certeza) { app.saiDoDia(); return; }
    certeza = 1; sair.classList.add('certeza'); sair.textContent = T.sairMesmo; som.toca('surdinho');
    setTimeout(() => { if (sair.isConnected) { certeza = 0; sair.classList.remove('certeza'); sair.textContent = T.sairDoDia; } }, 4000);
  } });
  const placa = el('div', 'volto', desenho('<svg viewBox="0 0 200 70"><path d="M22 70 100 10 178 70" fill="none" stroke="#6B4226" stroke-width="4"/><circle cx="100" cy="10" r="6" fill="#8A8F96" stroke="#2A1C16" stroke-width="2.5"/></svg>', 'cordao'),
    el('div', 'volto-tabua', livia ? desenho(menina('livia', true), 'volto-menina') : null, el('h1', '', T.voltoJa), livia ? null : el('p', 'volto-dia', T.dia(dia)),
      el('div', 'pilha', volta, livia ? null : botao({ icone: 'caderneta', texto: T.caderneta, ao: () => ctx.abre('caderneta') }), botao({ icone: 'engrenagem', texto: T.ajustes, ao: () => ctx.abre('ajustes') }), sair)));
  return { no: el('div', 'centro', placa), foco: volta, nome: T.pausa };
}
