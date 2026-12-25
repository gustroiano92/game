// Papel e tesoura: fazer elemento, botão, chave e "segure para confirmar".
import { icone } from './icones.js';

/** @param {string} marca @param {string} [classe] @param {...(Node|string|null|false)} filhos @returns {HTMLElement} */
export function el(marca, classe = '', ...filhos) {
  const n = document.createElement(marca);
  if (classe) n.className = classe;
  for (const f of filhos) if (f) n.append(f);
  return n;
}
const molde = document.createElement('template');
/** Desenho em SVG a partir do texto. @param {string} texto @param {string} [classe] @returns {SVGSVGElement} */
export function desenho(texto, classe = '') {
  molde.innerHTML = texto;
  const s = /** @type {SVGSVGElement} */ (/** @type {any} */ (molde.content.firstElementChild));
  if (classe) s.setAttribute('class', classe);
  s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
  return s;
}
/** @param {{texto?:string, icone?:string, classe?:string, rotulo?:string, ao:(ev:MouseEvent)=>void}} o @returns {HTMLButtonElement} */
export function botao({ texto = '', icone: qual, classe = '', rotulo, ao }) {
  const b = /** @type {HTMLButtonElement} */ (el('button', 'bt ' + classe, qual && desenho(icone(qual)), texto && el('span', '', texto)));
  b.type = 'button'; if (rotulo) b.setAttribute('aria-label', rotulo);
  b.addEventListener('click', ao);
  return b;
}
/** Interruptor. @param {{texto:string, nota?:string, icone?:string, liga:boolean, ao:(v:boolean)=>void}} o */
export function chave({ texto, nota, icone: qual, liga, ao }) {
  const b = /** @type {HTMLButtonElement} */ (el('button', 'chave', qual && desenho(icone(qual)), el('span', 'chave-texto', el('b', '', texto), nota && el('small', '', nota)), el('span', 'chave-pino', el('i'))));
  b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(liga));
  b.addEventListener('click', () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); ao(v); });
  return b;
}
/** Botão que só vale segurado: mostra o quanto falta. Serve para dedo, mouse e teclado. @param {HTMLElement} b @param {number} ms @param {()=>void} ao */
export function segura(b, ms, ao) {
  let relogio = 0;
  b.style.setProperty('--segura', ms + 'ms');
  const comeca = () => { if (relogio) return; b.classList.add('segurando'); relogio = window.setTimeout(() => { larga(); ao(); }, ms); };
  const larga = () => { clearTimeout(relogio); relogio = 0; b.classList.remove('segurando'); };
  b.addEventListener('pointerdown', ev => { try { b.setPointerCapture(ev.pointerId); } catch { /* ponteiro já foi */ } comeca(); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(n, larga);
  b.addEventListener('keydown', ev => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); if (!ev.repeat) comeca(); } });
  b.addEventListener('keyup', larga);
  b.addEventListener('contextmenu', ev => ev.preventDefault());
}
