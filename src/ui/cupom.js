// Cupom do dia: sai da maquininha linha por linha, leva o carimbo e as notas entram no cofrinho. Um toque adianta.
import { reais } from '../comum/util.js';
import { el, desenho, botao } from './dom.js';
import { icone, carimbo, mercadoria } from './icones.js';
import { menina } from './retrato.js';
import { T, CARIMBOS, MOTIVOS, FESTA, VOZ } from './textos.js';

const LINHA_MS = 150;
const linha = (a, b, classe = '') => el('p', 'cl ' + classe, el('span', '', a), b != null && el('span', '', b));

/** @param {any} ctx @param {any} d */
export function fazCupom(ctx, d) {
  if (d.livia) return fimDaLivia(ctx);
  const { app, som } = ctx, r = d.resultado, s = r.saidas, antes = d.antes || { cofrinho: 0, recorde: 0 }, depois = d.depois || antes, qualquer = r.modo === 'qualquer';
  const bem = s.encantado + s.contente, todos = bem + s.chateado + s.semPagar, recorde = !qualquer && r.completo && antes.recorde > 0 && r.venda > antes.recorde;
  const selo = desenho(carimbo(r.carimbo, CARIMBOS[r.carimbo]), 'selo'); selo.setAttribute('aria-hidden', 'false'); selo.setAttribute('role', 'img'); selo.setAttribute('aria-label', CARIMBOS[r.carimbo]);

  const data = String(r.semente), linhas = [
    el('h1', 'cl nome', T.loja), linha(qualquer ? T.qualquer : T.dia(d.dia), qualquer ? `${data.slice(6, 8)}/${data.slice(4, 6)}` : '07h às 19h'), el('hr', 'cl'),
    linha('Vendido', reais(r.venda), 'grande'), recorde ? linha('Maior venda até hoje!', '', 'novo') : antes.recorde > 0 && !qualquer ? linha('Recorde', reais(Math.max(antes.recorde, r.venda))) : null,
    r.perdido > 0 ? linha('Perdido', '- ' + reais(r.perdido)) : null, el('hr', 'cl'),
    linha('Saíram bem', `${bem} de ${todos}`), s.semPagar ? linha('Sem pagar', String(s.semPagar)) : null, r.cantou ? linha('A loja cantou', r.cantou + (r.cantou === 1 ? ' vez' : ' vezes')) : null,
    r.motivo && MOTIVOS[r.motivo] ? el('p', 'cl motivo', desenho(icone(MOTIVOS[r.motivo][0])), el('span', '', MOTIVOS[r.motivo][1])) : null,
  ].filter(Boolean);
  const papel = el('div', 'cupom', ...linhas, el('div', 'cl lugar-selo', selo));

  // cofrinho: de quanto estava a quanto ficou, até a próxima surpresa da rua
  const meta = FESTA.find(f => f.v > antes.cofrinho) || FESTA[FESTA.length - 1], base = FESTA.filter(f => f.v <= antes.cofrinho).pop(), de = base && base !== meta ? base.v : 0, parte = v => Math.max(0, Math.min(1, (v - de) / (meta.v - de)));
  const enche = el('i'), quanto = el('b', '', reais(antes.cofrinho)), ganhou = depois.cofrinho >= meta.v && antes.cofrinho < meta.v, nota = el('small', '', FESTA.some(f => f.v > antes.cofrinho) ? `${meta.nome}: ${reais(meta.v)}` : 'A festa está completa');
  const cofre = qualquer ? null : el('div', 'cofre', desenho(mercadoria('porquinho')), el('div', 'cofre-lado', quanto, el('div', 'trilho', enche), nota));
  enche.style.transform = `scaleX(${parte(antes.cofrinho)})`;

  const segue = botao({ classe: 'forte', texto: r.completo && r.replays && r.replays.length ? T.verDeNovo : qualquer ? T.seguir : r.completo ? T.proximoDia : T.tentarDia, icone: r.completo && r.replays && r.replays.length ? 'replay' : undefined, ao: ev => { ev.stopPropagation(); app.segue(); } });
  const no = el('div', 'centro mesa-cupom', el('div', 'fenda', papel), el('div', 'ao-lado', cofre, segue));
  const passos = [...linhas]; let i = 0, relogio = 0, acabou = false;
  papel.classList.add('saindo'); no.classList.add('espera');

  function bate(rapido) {
    papel.classList.remove('saindo'); for (const l of passos) l.classList.add('saiu');
    selo.classList.add('bateu'); som.toca('carimbo', { vol: .9 });
    relogio = window.setTimeout(conta, rapido ? 180 : 520);
  }
  function conta() {
    acabou = true; no.classList.remove('espera');
    if (!cofre) return;
    if (depois.cofrinho > antes.cofrinho) som.toca('cofre', { vol: .6 });
    enche.style.transform = `scaleX(${parte(depois.cofrinho)})`;
    quanto.textContent = reais(depois.cofrinho);
    if (ganhou) { cofre.classList.add('ganhou'); nota.textContent = 'A rua ganhou: ' + meta.nome + '!'; for (const [k, n] of [79, 83, 86, 91].entries()) som.toca('caixinha:' + n, { vol: .4, quando: .1 + k * .1 }); }
  }
  function imprime() {
    if (i >= passos.length) { relogio = window.setTimeout(() => bate(false), 260); return; }
    passos[i++].classList.add('saiu'); som.toca('impressora:' + i % 3, { vol: .5 });
    relogio = window.setTimeout(imprime, LINHA_MS);
  }
  if (ctx.calmo()) relogio = window.setTimeout(() => bate(true), 60); else relogio = window.setTimeout(imprime, 220);
  no.addEventListener('click', () => { if (acabou || selo.classList.contains('bateu')) return; clearTimeout(relogio); bate(true); });
  return { no, foco: segue, nome: 'Cupom do dia', larga: () => clearTimeout(relogio) };
}

/** Fim do modo da Lívia: sem conta nenhuma. Um botão enorme para brincar de novo e uma casinha para sair. */
function fimDaLivia(ctx) {
  const { app, fala, som } = ctx;
  const denovo = botao({ classe: 'enorme', rotulo: T.deNovo, ao: () => { fala.cala(); app.comeca({ modo: 'livia' }); } });
  denovo.append(desenho(menina('livia'), 'm1'), desenho(menina('cecilia'), 'm2'), desenho('<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#FFC21A" stroke="#2A1C16" stroke-width="4"/><path d="M45 25a15 15 0 1 0 2 11M46 14v12H34" fill="none" stroke="#2A1C16" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>', 'gira'));
  const casa = botao({ classe: 'redondo casinha', icone: 'casa', rotulo: T.capa, ao: () => { fala.cala(); app.segue(); } });
  const festa = el('div', 'papelpicado', ...Array.from({ length: ctx.calmo() ? 0 : 36 }, (_, i) => { const n = el('i'); n.style.cssText = `left:${(i * 37) % 100}%;background:${['#D8182B', '#FFC21A', '#0E7A5F', '#FF82BD', '#1FA6D9', '#FFF8EC'][i % 6]};animation-delay:${(i * 97) % 1400}ms;animation-duration:${2300 + (i * 53) % 1300}ms;--g:${i % 2 ? 1 : -1}`; return n; }));
  som.toca('fogos', { vol: .5 }); fala.diz(VOZ.fim);
  return { no: el('div', 'centro fim-livia', festa, denovo, casa), foco: denovo, nome: T.deNovo };
}
