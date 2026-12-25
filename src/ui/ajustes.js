// Ajustes: uma folha de bloquinho com oito interruptores de parede.
import { el, botao, chave, segura, desenho } from './dom.js';
import { icone } from './icones.js';
import { AJUSTES, T } from './textos.js';

/** @param {any} ctx */
export function fazAjustes(ctx) {
  const { app, salvar, som } = ctx, a = salvar.le().ajustes;
  const lista = el('div', 'interruptores', ...AJUSTES.filter(x => x.nome !== 'vibra' || typeof navigator.vibrate === 'function').map(x => chave({
    texto: x.texto, nota: x.nota, icone: x.icone, liga: x.nome === 'calma' ? ctx.calmo() : !!a[x.nome],
    ao(v) { app.ajuste(x.nome, v); som.toca('interruptor', { tom: v ? 2 : -2 }); },
  })));
  const apaga = /** @type {HTMLButtonElement} */ (el('button', 'bt fino apaga', desenho(icone('lixeira')), el('span', '', T.apagar), el('i', 'enche')));
  apaga.type = 'button'; apaga.setAttribute('aria-label', T.apagar + '. ' + T.segureApagar);
  const texto = /** @type {HTMLElement} */ (apaga.querySelector('span'));
  apaga.addEventListener('pointerdown', () => { texto.textContent = T.segureApagar; });
  segura(apaga, 2000, () => {
    const guarda = salvar.le().ajustes;
    salvar.apaga(); salvar.muda(s => { s.ajustes = guarda; });   // o progresso vai embora; o jeito de jogar fica
    som.toca('rasga'); apaga.disabled = true; texto.textContent = T.apagado; ctx.apagou();
  });
  const volta = botao({ classe: 'redondo volta', icone: 'voltar', rotulo: T.voltar, ao: () => ctx.volta() });
  return { no: el('div', 'centro', el('div', 'bloco', el('div', 'bloco-topo', volta, el('h1', '', T.ajustes)), lista, apaga)), foco: volta, nome: T.ajustes };
}
