// Tradutores de arrasto em número (GDD 3 e 6). Só este arquivo conhece pixels de gesto. Cada um recebe amostras do dedo (px, ms) e devolve medidas.
import { limita } from '../comum/mat.js';

export const TOQUE_MS = 220, TOQUE_PX = 12;
/** Ímã do objeto no corpo, e quanto se puxa até ele sair. */
export const PRESO_PX = 28, PUXA_PX = 40;
/** Erguer 1 palmo e arrancar uma mortadela do varal. */
export const PALMO_PX = 48, MORTADELA_PX = 46;
const INCLINA_PX = 90, FOLGA_PX = 5;
/** Só segurar já inclina isto. */
export const SEGURA = .33;

/** Assadeira: segurar inclina, puxar inclina mais. A âncora anda com o dedo nas duas pontas: aliviar responde na hora, sem curso morto. */
export const inclina = {
  /** @param {any} d dedo */ comeca(d) { d.ancora = d.y; d.v = SEGURA; },
  move(d) {
    if (d.y < d.ancora) d.ancora = d.y;
    if (d.y > d.ancora + FOLGA_PX + INCLINA_PX) d.ancora = d.y - FOLGA_PX - INCLINA_PX;
    d.v = SEGURA + (1 - SEGURA) * limita((d.y - d.ancora - FOLGA_PX) / INCLINA_PX);
  },
};

/** Passada inteira do fatiador, em px. */
export const passadaInteira = largura => Math.max(140, largura * .45);
const VOLTA_PX = 9, MENOR_PX = 14;

/** Fatiador: cada inversão do dedo fecha uma passada. Em `corte` avisa {tam, dur}. */
export const vaivem = {
  comeca(d, largura) { d.inteira = passadaInteira(largura); d.centro = d.x; d.virada = d.ponta = d.x; d.tVirada = d.tPonta = d.t; d.lado = 0; d.v = 0; d.p = 0; },
  /** @param {(tam:number, dur:number)=>void} corte */
  move(d, corte) {
    if (!d.lado) {
      if (Math.abs(d.x - d.virada) > FOLGA_PX) { d.lado = d.x > d.virada ? 1 : -1; d.ponta = d.x; d.tPonta = d.t; }
    } else if ((d.x - d.ponta) * d.lado >= 0) { d.ponta = d.x; d.tPonta = d.t; } else if (Math.abs(d.x - d.ponta) > VOLTA_PX) {
      vaivem.fecha(d, corte);
      d.virada = d.ponta; d.tVirada = d.tPonta; d.lado = -d.lado; d.ponta = d.x; d.tPonta = d.t;
    }
    // o carro para no fim do trilho, mas o dedo não perde curso
    if (d.x > d.centro + d.inteira) d.centro = d.x - d.inteira; else if (d.x < d.centro - d.inteira) d.centro = d.x + d.inteira;
    d.v = (d.x - d.centro) / d.inteira;
    d.p = limita(Math.abs(d.x - d.virada) / d.inteira);
  },
  fecha(d, corte) { const px = Math.abs(d.ponta - d.virada); if (d.lado && px >= MENOR_PX) corte(limita(px / d.inteira), Math.max(.01, (d.tPonta - d.tVirada) / 1000)); },
  fim(d, corte) { vaivem.fecha(d, corte); d.lado = 0; },
};

/** O vidro do leitor começa um pouco depois de o produto sair do lugar. */
const ANTES_PX = 16, VIDRO_PX = 120, REPETE_PX = 10;
export const CRUZA_PX = ANTES_PX + VIDRO_PX;

/** Leitor: mede o tempo dos 120 px em que o produto está sobre o vidro. Voltar o dedo já pega o próximo: não precisa levantar. */
export const cruza = {
  comeca(d) { d.ancora = d.ponta = d.x; d.xa = d.x; d.ta = d.t; d.tEntrou = 0; d.passou = false; d.v = 0; },
  /** @param {(ms:number)=>void} leu */
  move(d, leu) {
    const x0 = d.xa, t0 = d.ta; d.xa = d.x; d.ta = d.t;
    if (d.passou) {
      if ((d.x - d.ponta) * d.lado > 0) d.ponta = d.x; else if (Math.abs(d.x - d.ponta) > REPETE_PX) { d.ancora = d.ponta; d.passou = false; d.tEntrou = 0; } else { d.v = limita((d.x - d.ancora) / CRUZA_PX, -1.4, 1.4); return; }
    }
    const a = Math.abs(d.x - d.ancora), antes = Math.abs(x0 - d.ancora), quando = px => a === antes ? d.t : t0 + (d.t - t0) * limita((px - antes) / (a - antes));
    if (a < ANTES_PX) d.tEntrou = 0; else if (!d.tEntrou || antes < ANTES_PX) d.tEntrou = quando(ANTES_PX);
    if (a >= CRUZA_PX) { d.lado = d.x > d.ancora ? 1 : -1; d.passou = true; d.ponta = d.x; leu(Math.max(1, quando(CRUZA_PX) - d.tEntrou)); }
    d.v = limita((d.x - d.ancora) / CRUZA_PX, -1.4, 1.4);
  },
};

/** Velocidade do dedo em px/s, dos últimos ~70 ms. */
export function velocidade(d) {
  const dt = d.t - d.tv;
  if (dt > 0) { const k = Math.min(1, dt / 45); d.vx += ((d.x - d.xv) / dt * 1000 - d.vx) * k; d.vy += ((d.y - d.yv) / dt * 1000 - d.vy) * k; d.tv = d.t; d.xv = d.x; d.yv = d.y; }
}
