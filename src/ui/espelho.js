// Espelho de mercadinho (GDD 4.3): a planta curvada num disco e gente na cor da roupa. Botão de voltar e resumo do resto da loja.
// Desenhado em 2D, 8 vezes por segundo; o fundo é assado uma vez.
/** @import {Quadro, Pessoa} from '../contratos/tipos.js' */
import { MOVEIS, LOJA } from '../contratos/planta.js';
import { CORES_CIMA, CORES_CABELO } from '../contratos/fregueses.js';
import { ELENCO } from '../contratos/nomes.js';
import { el, desenho } from './dom.js';
import { T } from './textos.js';

const N = 192, R = N / 2, HZ = 8, ZR = -1.4, BRILHO_MS = 600;
const COR = { geladeiras: '#C9DCE4', gondolaA: '#C9764A', gondolaB: '#5F9A6E', gondolaC: '#6A7FB5', paredeDir: '#C98FB0', vitrine: '#E2B36A', frios: '#D98A84', ilha: '#BFDCEB', mesa: '#B98A55', caixa1: '#8E8A86', caixa2: '#8E8A86', freezer: '#EAF3F6', pilha: '#B98A55', cestinhas: '#D8182B' };

/** Planta -> disco: a rua embaixo, o fundo em cima, e o meio estufado como em todo espelho convexo. @param {number[]} s saída */
function curva(x, z, s) {
  const u = x / LOJA.largura * 2 - 1, v = 1 - (z - ZR) / (LOJA.fundo - ZR) * 2;   // v: +1 embaixo
  let a = u * Math.sqrt(1 - v * v / 2) * .97, b = v * Math.sqrt(1 - u * u / 2) * .97;
  const d = Math.hypot(a, b), k = d > 1e-4 ? Math.sin(Math.min(1, d) * 1.18) / Math.sin(1.18) / d : 1.18 / Math.sin(1.18);
  s[0] = R + a * k * R; s[1] = R + b * k * R; s[2] = 1.2 - .5 * d;   // e quanto mede ali
  return s;
}

/** @param {any} ctx */
export function criaEspelho({ camera, raiz, barramento }) {
  const tela = /** @type {HTMLCanvasElement} */ (el('canvas')), brilho = el('i', 'espelho-brilho');
  tela.width = tela.height = N;
  const no = /** @type {HTMLButtonElement} */ (el('button', 'espelho', tela, brilho, desenho('<svg viewBox="0 0 88 88"><path d="M16 38C18 24 28 15 42 13c-9 5-17 13-20 26-1 4-6.5 3.5-6-1Z" fill="#fff" opacity=".62"/><circle cx="49" cy="14.5" r="2.3" fill="#fff" opacity=".62"/></svg>')));
  no.type = 'button'; no.hidden = true; no.setAttribute('aria-label', T.verLoja); raiz.append(no);
  const g = tela.getContext('2d'), a = [0, 0, 0], b = [0, 0, 0];
  no.addEventListener('click', () => { barramento.emite('toque', { alvo: 'espelho', tipo: 'espelho' }); camera.vai({ modo: 'GERAL' }); });

  const fundo = document.createElement('canvas'); fundo.width = fundo.height = N;
  (function assa() {
    const f = fundo.getContext('2d'), pinta = (x0, x1, z0, z1, cor, alto) => {
      f.beginPath();
      const ponto = (x, z, i) => { curva(x, z, a); const X = R + (a[0] - R) * alto, Y = R + (a[1] - R) * alto; if (i) f.lineTo(X, Y); else f.moveTo(X, Y); };
      for (let i = 0; i <= 8; i++) ponto(x0 + (x1 - x0) * i / 8, z0, i); for (let i = 1; i <= 10; i++) ponto(x1, z0 + (z1 - z0) * i / 10, 1);
      for (let i = 1; i <= 8; i++) ponto(x1 + (x0 - x1) * i / 8, z1, 1); for (let i = 1; i <= 10; i++) ponto(x0, z1 + (z0 - z1) * i / 10, 1);
      f.closePath(); f.fillStyle = cor; f.fill();
    };
    f.beginPath(); f.arc(R, R, R, 0, 7); f.clip();
    f.fillStyle = '#4B3A33'; f.fillRect(0, 0, N, N);
    pinta(0, 9, ZR, 0, '#8D8F96', 1); pinta(0, 9, 0, 16, '#EADCC4', 1);
    for (let x = 0; x < 9; x++) for (let z = 0; z < 16; z++) if ((x + z) & 1) pinta(x, x + 1, z, z + 1, '#DFCDB0', 1);
    pinta(5.8, 8, -.12, .12, '#D8182B', 1);
    for (const m in COR) for (const [x0, x1, z0, z1] of MOVEIS[m].caixas || []) pinta(x0, x1, z0, z1, 'rgb(42 28 22/.42)', 1);   // a base, em sombra
    for (const m in COR) for (const [x0, x1, z0, z1] of MOVEIS[m].caixas || []) pinta(x0, x1, z0, z1, COR[m], 1 + .075 * Math.min(1, MOVEIS[m].altura / 1.6));   // o topo, mais perto do vidro
    const l = f.createRadialGradient(R * .72, R * .6, R * .1, R, R, R); l.addColorStop(0, 'rgb(255 248 236/.34)'); l.addColorStop(.6, 'rgb(255 248 236/0)'); l.addColorStop(1, 'rgb(42 28 22/.5)');
    f.fillStyle = l; f.fillRect(0, 0, N, N);
  })();

  let relogio = 0, brilhaAte = 0, visto = false;
  const corDe = (/** @type {Pessoa} */ p) => p.aparencia ? CORES_CIMA[p.aparencia.corCima] : ELENCO[p.id] ? ELENCO[p.id].blusa : p.tipo === 'entregador' ? '#2F6FB8' : '#8A9097';
  const cabeloDe = (/** @type {Pessoa} */ p) => p.aparencia ? CORES_CABELO[p.aparencia.corCabelo] : ELENCO[p.id] ? ELENCO[p.id].cabelo[0] : '#2C170D';

  function pinta(/** @type {Pessoa[]} */ pessoas) {
    g.drawImage(fundo, 0, 0);
    g.lineWidth = 1.6; g.strokeStyle = '#2A1C16';
    for (const p of pessoas) {
      if (p.visivel < .4 || p.z < ZR || p.z > LOJA.fundo + .5) continue;
      curva(p.x, p.z, a); curva(p.x + Math.sin(p.rumo) * .3, p.z + Math.cos(p.rumo) * .3, b);
      const k = a[2] * (p.altura / 1.7), dx = (a[0] - R) * .07, dy = (a[1] - R) * .07;
      g.beginPath(); g.ellipse(a[0], a[1], 9 * k, 6.4 * k, Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, 0, 7); g.fillStyle = corDe(p); g.fill(); g.stroke();
      g.beginPath(); g.arc(a[0] + dx + (b[0] - a[0]) * .16, a[1] + dy + (b[1] - a[1]) * .16, 4.7 * k, 0, 7); g.fillStyle = cabeloDe(p); g.fill(); g.stroke();
    }
  }
  /** A borda acende do lado de onde veio o barulho. */
  function acende(x, z, forte = false) {
    if (!visto) return;
    curva(x, z, a);
    brilho.style.setProperty('--lado', Math.atan2(a[1] - R, a[0] - R) + 'rad');
    brilho.classList.remove('aceso'); void brilho.offsetWidth; brilho.classList.toggle('forte', forte); brilho.classList.add('aceso');
    brilhaAte = performance.now() + BRILHO_MS;
  }
  barramento.ouve('barulho', e => acende(e.x, e.z, true));
  barramento.ouve('forno.fase', e => { if (e.para === 'DOURADO') acende(1.15, 15.6); });
  barramento.ouve('pessoa.bufou', e => { if (e.x != null) acende(e.x, e.z); });

  return {
    no,
    /** @param {Quadro} q @param {boolean} mostra */
    quadro(q, mostra) {
      if (mostra !== visto) { visto = mostra; no.hidden = !mostra; relogio = 1; }
      if (!visto) return;
      if (brilhaAte && performance.now() > brilhaAte) { brilhaAte = 0; brilho.classList.remove('aceso'); }
      relogio += q.dt; if (relogio < 1 / HZ) return;
      relogio = 0; pinta(q.estado.pessoas);
    },
  };
}
