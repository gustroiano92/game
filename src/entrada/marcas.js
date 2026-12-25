// Marcas do toque por cima da cena: onda onde o dedo pegou alguma coisa, anel do alvo escolhido no teclado e contorno do ajuste "Contraste".
/** @import {Alvo, Alvos, Camera} from '../contratos/tipos.js' */
import * as THREE from 'three';

const ESTILO = `
.toq{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.toq i{position:absolute;left:0;top:0;border-radius:50%;box-sizing:border-box;will-change:transform,opacity}
.toq .onda{width:56px;height:56px;margin:-28px;border:4px solid #fff8ec;box-shadow:0 0 0 2px rgb(42 28 22/.35);opacity:0}
.toq .onda.vai{animation:toqOnda .34s cubic-bezier(.15,.8,.3,1)}
.toq .foco{border:5px solid #1f7bff;box-shadow:0 0 0 3px #fff;transition:opacity .12s}
.toq .borda{border:3px solid #17171d;box-shadow:0 0 0 3px #fff}
.toq p{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%)}
@keyframes toqOnda{0%{opacity:.95;scale:.35}100%{opacity:0;scale:1.15}}
@media (prefers-reduced-motion:reduce){.toq .onda.vai{animation-duration:.2s}}`;

/** @param {{elemento:HTMLElement, alvos:Alvos, camera:Camera}} cfg */
export function criaMarcas({ elemento, alvos, camera }) {
  const raiz = document.createElement('div'), estilo = document.createElement('style'), v = new THREE.Vector3(), s = { x: 0, y: 0, atras: false };
  raiz.className = 'toq'; estilo.textContent = ESTILO;
  const faz = classe => { const e = document.createElement('i'); e.className = classe; raiz.append(e); return e; };
  const ondas = [faz('onda'), faz('onda')], foco = faz('foco'), voz = document.createElement('p');
  voz.setAttribute('aria-live', 'polite'); raiz.append(voz, estilo); foco.hidden = true;
  (elemento.parentElement || document.body).append(raiz);
  /** @type {HTMLElement[]} */ const bordas = [];
  let vez = 0, contraste = false;

  const poe = (e, a, tamanho) => {
    a.ponto(v); camera.paraTela(v, s);
    const longe = Math.max(.2, v.distanceTo(camera.tres.position)), r = Math.min(74, Math.max(24, a.raio * innerHeight / 2 / (Math.tan(camera.tres.fov * Math.PI / 360) * longe))) * tamanho;
    e.style.width = e.style.height = r * 2 + 'px'; e.style.transform = `translate(${s.x - r}px,${s.y - r}px)`; e.hidden = s.atras;
  };

  return {
    onda(x, y) { const o = ondas[vez++ % 2]; o.classList.remove('vai'); void o.offsetWidth; o.style.transform = `translate(${x}px,${y}px)`; o.classList.add('vai'); },
    /** @param {Alvo|null} a */
    diz(a) { voz.textContent = a ? a.rotulo : ''; },
    contraste(liga) { contraste = liga; if (!liga) for (const b of bordas) b.hidden = true; },
    /** @param {Alvo|null} escolhido */
    quadro(escolhido) {
      if (escolhido) poe(foco, escolhido, 1.15); else if (!foco.hidden) foco.hidden = true;
      if (!contraste) return;
      const l = camera.viajando ? [] : alvos.lista();
      for (let i = 0; i < Math.max(l.length, bordas.length); i++) { if (!bordas[i]) bordas[i] = faz('borda'); if (l[i]) poe(bordas[i], l[i], 1); else bordas[i].hidden = true; }
    },
    descarta() { raiz.remove(); },
  };
}
