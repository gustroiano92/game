// Retrato 3x4 desenhado a partir da mesma aparência que veste a pessoa na loja: quem se vê ali é quem se vê aqui.
/** @import {Aparencia} from '../contratos/tipos.js' */
import { PELES, CORES_CABELO, CORES_CIMA } from '../contratos/fregueses.js';

const T = '#2A1C16';
/** Mistura com preto (k < 0) ou branco. @param {string} cor @param {number} k */
function tom(cor, k) {
  const n = parseInt(cor.slice(1), 16), alvo = k < 0 ? 0 : 255, q = Math.abs(k);
  return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (alvo - v) * q).toString(16).padStart(2, '0')).join('');
}
const p = (d, f = 'none', m = '') => `<path d="${d}" fill="${f}" ${m}/>`, c = (x, y, r, f, m = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${m}/>`;
const par = f => f(-1) + f(1), SEM = 'stroke="none"';

/** Cabelo em duas camadas, na ordem de CABELOS: [atrás da cabeça, por cima da testa]. @type {((h:string, l:string)=>[string, string])[]} */
const CABELO = [
  () => ['', p('M36 34c3-4 7-6 11-6.5', 'none', 'stroke="#fff" stroke-width="2.5" opacity=".5"')],
  h => ['', p('M25.5 45C24 27 33 21 45 21s21 6 19.5 24c-1.5-8-4-13-7-14.5-7 2-18 2-25 0-3 1.5-5.5 6.5-7 14.5Z', h)],
  (h, l) => ['', p('M25 46c-3-19 6-29 20-29 15 0 23 9 20 29-1-7-3-11-6-14-9 1-18-1-24-6-1 6-8 10-10 20Z', h) + p('M36 24c6 4 14 5 21 4', 'none', `stroke="${l}" stroke-width="1.8"`)],
  h => ['', par(s => p(`M${45 + s * 19} 52C${45 + s * 25} 44 ${45 + s * 23} 35 ${45 + s * 16} 32C${45 + s * 16} 38 ${45 + s * 18} 44 ${45 + s * 17.5} 50Z`, h)) + p('M39 26c3-1.5 8-1.5 12 0', 'none', `stroke="${h}" stroke-width="1.6"`)],
  (h, l) => [p('M22 52c-5-24 6-37 23-37s28 13 23 37c-1 5-5 7-7 6H29c-2 1-6-1-7-6Z', h), p('M26 45c0-9 5-14 12-17 7 4 17 4 22 2 3 3 4 8 4 14 4-16-3-25-19-25S22 29 26 45Z', h) + p('M31 26c4-4 9-6 14-6', 'none', `stroke="${l}" stroke-width="2"`)],
  (h, l) => [p('M22 66c-4-30 1-50 23-50s27 20 23 50c-4 2-9 1-11-1H33c-2 2-7 3-11 1Z', h), p('M26 46c0-6 1-11 3-14 10 3 24 3 32 0 2 3 3 8 3 14 4-18-4-27-19-27S22 28 26 46Z', h) + p('M33 24c4-2 9-3 14-2.5', 'none', `stroke="${l}" stroke-width="2"`)],
  (h, l) => [p('M20 92c2-20-4-76 25-76s23 56 25 76c-5 2-11 1-14-1H34c-3 2-9 3-14 1Z', h), p('M26 48c1-12 9-20 18-25 5 6 14 9 19 13 1 4 1 8 1 12 5-20-4-30-19-30S21 28 26 48Z', h) + p('M24 60c-1 8-1 16 0 24', 'none', `stroke="${l}" stroke-width="1.8"`)],
  (h, l) => ['', p('M25.5 46c-1-6-1-10 1-14 2 2 34 2 37 0 2 4 2 8 1 14 3-8 3-14 1-18Z', h) + [[30, 25, 7], [38, 19, 7.5], [47, 17, 8], [56, 20, 7.5], [61, 27, 6]].map(([x, y, r]) => c(x, y, r, h)).join('') + p('M35 18c2-2 5-2 6 0M45 14c2-2 5-1 6 1M54 19c2-1 4 0 5 2', 'none', `stroke="${l}" stroke-width="1.7"`)],
  (h, l) => [c(45, 36, 31, h) + p('M20 24c3-5 8-9 13-11M57 13c5 2 9 5 12 10', 'none', `stroke="${l}" stroke-width="2"`), p('M26 46c0-8 2-13 6-16 8 2 18 2 26 0 4 3 6 8 6 16 5-20-4-29-19-29S21 26 26 46Z', h)],
  (h, l) => [c(45, 12, 9.5, h) + p('M40 9c3-3 7-3 10 0', 'none', `stroke="${l}" stroke-width="1.7"`), p('M25.5 48c-3-19 5-30 19.5-30s22.5 11 19.5 30c-1-9-4-15-9-18-6-2-15-2-21 0-5 3-8 9-9 18Z', h) + p('M32 27c3-3 7-5 10-5M58 27c-2-2-5-4-8-5', 'none', `stroke="${l}" stroke-width="1.7"`)],
  (h, l) => [p('M62 40c9 6 11 22 6 40-5-1-8-4-9-9 3-12 2-22-2-29Z', h), p('M25.5 47c-3-19 5-30 19.5-30s22.5 11 19.5 30c-1-9-3-15-8-18-8 1-17 0-22-1-5 3-8 10-9 19Z', h) + p('M33 25c4-3 9-4 13-4', 'none', `stroke="${l}" stroke-width="1.7"`)],
  h => [par(s => { let d = ''; for (let k = 0; k < 7; k++) d += c(45 + s * (23 + k * .7), 44 + k * 8, 4.8, k > 4 ? '#2BA6A0' : h); return d; }) + p('M22 46c-4-21 6-31 23-31s27 10 23 31Z', h), p('M25.5 45c-1-9 2-14 6-17h27c4 3 7 8 6 17 5-19-4-28-19.5-28S20.5 26 25.5 45Z', h) + p('M45 17v11M35 19l-2 9M55 19l2 9', 'none', 'stroke-width="1.4" opacity=".6"')],
];
/** Gola e roupa, por CIMAS. */
function roupa(a, cor) {
  const e = tom(cor, -.28), base = p('M4 122c0-16 9-24 24-27 5 5 29 5 34 0 15 3 24 11 24 27Z', cor);
  switch (a.cima) {
    case 0: case 1: return base + p('M32 95c3 8 23 8 26 0', 'none', `stroke="${e}" stroke-width="3"`);
    case 2: case 3: return base + p('M31 93 45 104 36 111 26 96ZM59 93 45 104 54 111 64 96Z', tom(cor, .25)) + p('M45 104v18', 'none', `stroke="${e}" stroke-width="1.7"`) + c(45, 113, 1.3, e, SEM);
    case 4: return p('M14 122c1-14 8-22 17-27 4 12 24 12 28 0 9 5 16 13 17 27Z', cor);
    case 5: return p('M12 122c0-14 6-23 18-27 5 9 25 9 30 0 12 4 18 13 18 27Z', cor) + [[24, 108], [36, 114], [53, 113], [66, 107], [45, 119]].map(([x, y]) => c(x, y, 2.6, a.assinatura === 2 ? '#FFF8EC' : e, SEM)).join('');
    case 6: return base + p('M33 95 40 122h10l7-27c-6 6-18 6-24 0Z', '#F2EEE6') + p('M33 95 40 122M57 95l-7 27', 'none', `stroke="${e}" stroke-width="2"`);
    default: return p('M4 122c0-16 9-24 24-27 5 5 29 5 34 0 15 3 24 11 24 27Z', '#F2EEE6') + p('M27 98l7 24h22l7-24-6-2-5 14H38L33 96Z', cor);
  }
}
/** O que só esta pessoa tem (ARTE 10.2). atras e frente do rosto. @type {Record<number, (cabelo:string)=>{atras?:string, frente?:string, peito?:string}>} */
const ASSINA = {
  1: () => ({ frente: p('M22 33c0-13 10-20 24-20s23 8 23 17c-8 5-38 8-47 3Z', '#7A6A55') + p('M22 33c-4 1-6 4-5 6 12 3 24 1 33-4Z', '#5C4E3D') + p('M33 16l-3 18M44 13l-1 23M56 16l1 17M25 25c14-3 28-4 42-2', 'none', 'stroke="#C9BBA2" stroke-width="1.3"') + p('M45 67c-4-3-11-2-13 3 5 1 10 0 13-1 3 1 8 2 13 1-2-5-9-6-13-3Z', '#F4F1EA') }),
  2: () => ({ frente: oculos('#8A5638', false) + p('M27 53c-6 14-2 34 8 44M63 53c6 14 2 34-8 44', 'none', 'stroke="#C9953A" stroke-width="1.5" stroke-dasharray="1.5 2.5"') }),
  3: () => ({ peito: p('M28 96c2 10 1 18-2 26M62 96c-2 10-1 18 2 26', 'none', 'stroke="#F7F2E4" stroke-width="5"') + p('M28 98c1 9 0 16-2 24', 'none', 'stroke="#D8182B" stroke-width="1.3" stroke-dasharray="1.5 2.5"') }),
  4: () => ({ frente: p('M20 34c14-10 36-10 50 0l-1 8c-15-9-33-9-48 0Z', '#7A2038') + p('M66 32c5-6 11-6 11-1s-6 6-11 4Z', '#7A2038') + par(s => c(45 + s * 23, 64, 4, 'none', 'stroke="#C9953A" stroke-width="2.2"')) }),
  5: () => ({ peito: [12, 24, 36, 48, 60, 72].map(x => p(`M${x} ${x < 28 || x > 58 ? 103 : 106}h6v18h-6Z`, '#F2EEE6', SEM)).join('') }),
  6: () => ({ peito: p('M66 100c6 4 8 14 6 22', 'none', 'stroke="#E27A3A" stroke-width="4"') + p('M66 100c6 4 8 14 6 22', 'none', 'stroke="#FFF8EC" stroke-width="1.5" stroke-dasharray="1 3"') }),
  7: () => ({ frente: p('M8 34c10-6 64-6 74 0-8 8-66 8-74 0Z', '#E4C98A') + p('M26 31c0-14 6-19 19-19s19 5 19 19c-9 3-29 3-38 0Z', '#EBD49C') + p('M26 29c9 3 29 3 38 0v4c-9 3-29 3-38 0Z', '#7A2038', 'stroke-width="1.2"'), peito: p('M16 106h58M14 115h62M24 98v24M36 100v22M54 100v22M66 98v24', 'none', 'stroke="#7A2038" stroke-width="2.2" opacity=".55"') }),
  8: () => ({ peito: c(38, 114, 3, '#2BA6A0', SEM) + c(50, 117, 2.2, '#E27A3A', SEM) + c(57, 112, 1.8, '#F2A9BE', SEM) }),
  9: () => ({ atras: par(s => `<ellipse cx="${45 + s * 23}" cy="53" rx="7" ry="10" fill="#F0B792"/>`), peito: p('M28 97l3 26M62 97l-3 26', 'none', 'stroke="#6B4226" stroke-width="5"') }),
  10: () => ({ peito: p('M33 95 45 110 57 95', 'none', 'stroke="#FFF8EC" stroke-width="3.5"') + `<rect x="58" y="106" width="13" height="16" rx="1.5" fill="#FFF8EC"/>` + p('M61 111h7M61 115h5', 'none', 'stroke-width="1.3"') + c(64.5, 108.6, .6, T, SEM) }),
  11: () => ({ peito: p('M25 96c2 12 38 12 40 0', 'none', 'stroke="#1E1F25" stroke-width="4"') + par(s => `<rect x="${45 + s * 20 - 5}" y="88" width="10" height="13" rx="4" fill="#C23B3B"/>`) }),
  12: () => ({ peito: [[31, 97], [35, 102], [40, 105.5], [45, 107], [50, 105.5], [55, 102], [59, 97]].map(([x, y], i) => c(x, y, 3.4, ['#2BA6A0', '#E27A3A', '#FFF8EC'][i % 3])).join('') }),
  13: () => ({ frente: p('M24 36c-1-15 8-21 21-21s22 6 21 21c-11-6-31-6-42 0Z', '#2F5E8E') + p('M37 28c3-5 13-5 16 0Z', '#1E3E60') + p('M28 58c2 17 9 23 17 23s15-6 17-23c-3 6-7 8-10 8-4-3-10-3-14 0-3 0-7-2-10-8Z', '#2C170D', 'opacity=".86"'), peito: p('M6 122c1-14 8-21 21-25l9 25ZM84 122c-1-14-8-21-21-25l-9 25Z', '#2F6FB8') }),
  14: () => ({ frente: oculos('#17171D', true) }),
  15: () => ({ peito: p('M41 106h8l2 5-3 11h-6l-3-11Z', '#7A2038') + p('M41 106l4 4 4-4', 'none', 'stroke-width="1.3"') }),
  16: () => ({ frente: p('M24 36c1-9 9-14 21-14s20 5 21 14c-12-5-30-5-42 0Z', '#F07F6E') + p('M22 37c10-6 36-6 46 0 1 3-1 5-3 4-12-4-28-4-40 0-2 1-4-1-3-4Z', '#FFF8EC') + [[33, 59], [36, 61], [39, 59.5], [51, 59.5], [54, 61], [57, 59]].map(([x, y]) => c(x, y, .8, '#B5602C', SEM)).join('') }),
};
const oculos = (cor, quadrado) => par(s => quadrado ? `<rect x="${45 + s * 9.5 - 7.5}" y="47" width="15" height="12" rx="3" fill="rgb(255 255 255/.25)" stroke="${cor}" stroke-width="2.6"/>` : c(45 + s * 9.5, 53, 7.2, 'rgb(255 255 255/.25)', `stroke="${cor}" stroke-width="2.2"`)) + p('M42.5 52c1.5-1 3.5-1 5 0', 'none', `stroke="${cor}" stroke-width="2.2"`);

/** @param {Aparencia} a @param {{feliz?:number}} [o] feliz 0..1 */
export function retrato(a, { feliz = .5 } = {}) {
  const pele = PELES[a.pele], sombra = tom(pele, -.2), lab = tom(pele, -.36), h = CORES_CABELO[a.corCabelo], l = tom(h, .28);
  const largo = 19 + a.largura * 1.2 + [0, .8, -.6, 1.2, .4, -.4, 1, -.8][a.rosto], queixo = 79 + [0, 1.5, -1, 1, 2, 0, -1, .5][a.rosto], velho = a.idade === 2, calvo = a.cabelo === 3;
  const [tras, frente] = CABELO[a.cabelo](h, l), s = a.assinatura && ASSINA[a.assinatura] ? ASSINA[a.assinatura](h) : {};
  const olho = 53, boca = 69 + (velho ? .5 : 0), cima = 2.2 - feliz * 6.5;
  const mulher = a.corpo >= 3;
  return `<svg viewBox="0 0 90 120" fill="none" stroke="${T}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="90" height="120" fill="#CBDDE3" stroke="none"/><path d="M0 0h90v120H0Z" fill="#B9CFD8" stroke="none" clip-path="polygon(100% 0,100% 100%,30% 100%)"/>
${tras}${s.atras || ''}${p('M36 72h18v20c0 8-18 8-18 0Z', sombra)}${roupa(a, CORES_CIMA[a.corCima])}${s.peito || ''}${a.assinatura === 9 ? '' : par(k => `<ellipse cx="${45 + k * largo}" cy="54" rx="4.2" ry="6" fill="${pele}"/>`)}
${p(`M${45 - largo} 48C${45 - largo} 32 ${45 - largo * .6} 24 45 24S${45 + largo} 32 ${45 + largo} 48C${45 + largo} ${queixo - 13} ${45 + largo * .66} ${queixo} 45 ${queixo}S${45 - largo} ${queixo - 13} ${45 - largo} 48Z`, pele)}
${par(k => `<ellipse cx="${45 + k * 11.5}" cy="62" rx="4.5" ry="3" fill="#E2574C" opacity="${a.pele > 4 ? .16 : .26}" stroke="none"/>`)}${velho ? par(k => p(`M${45 + k * 5.5} 62c${k * 1.5} 2 ${k * 2.2} 4 ${k * 2} 6`, 'none', `stroke="${sombra}" stroke-width="1.6"`)) + p('M38 36c4-1 10-1 14 0M39 40c4-1 8-1 12 0', 'none', `stroke="${sombra}" stroke-width="1.4"`) : ''}
${par(k => c(45 + k * 9.5, olho, 3, T, SEM) + c(45 + k * 9.5 + 1, olho - 1.2, 1, '#fff', SEM) + (mulher ? p(`M${45 + k * 12} ${olho - 2.5}l${k * 2.5}-1.8`, 'none', 'stroke-width="1.5"') : '') + p(`M${45 + k * 5.5} ${olho - 8.2}c${k * 3}-2 ${k * 6}-1.7 ${k * 8.5} .3`, 'none', `stroke="${calvo || velho ? tom(h, -.15) : h}" stroke-width="${mulher ? 1.9 : 2.7}"`))}
${p(`M44.5 55c-1.5 3-2 5 .5 6`, 'none', `stroke="${tom(pele, -.32)}" stroke-width="1.9"`)}${feliz > .75 ? p(`M37.5 ${boca - 2}c3 7 12 7 15 0-4 1.2-11 1.2-15 0Z`, '#fff', `stroke="${lab}"`) : p(`M38 ${boca + cima * .3}c4 ${-cima * 1.1} 10 ${-cima * 1.1} 14 0`, 'none', `stroke="${lab}" stroke-width="2.4"`)}
${frente}${a.acessorios.includes(5) && a.assinatura !== 4 ? p('M24 36c10-8 32-8 42 0l-1 5c-12-6-28-6-40 0Z', '#C23B3B') : ''}${s.frente || ''}</svg>`;
}
/** Quem ainda não apareceu: só o recorte. */
export const recorte = () => `<svg viewBox="0 0 90 120"><rect width="90" height="120" fill="#EFE4D0"/><path d="M45 24c13 0 20 9 20 25 0 14-6 25-12 29v11c16 2 28 10 30 33H7c2-23 14-31 30-33V78c-6-4-12-15-12-29 0-16 7-25 20-25Z" fill="#D9C9AC"/></svg>`;
/** As meninas, para o modo da Lívia. @param {'livia'|'cecilia'} quem @param {boolean} [espia] só dos olhos para cima, com as mãos na borda */
export function menina(quem, espia = false) {
  const L = quem === 'livia', h = L ? '#3A1C0E' : '#6A3C1E', luz = L ? '#8A5230' : '#B07440', pele = L ? '#F3BD97' : '#F7C8A6', laco = (x, y, cor, r) => `<g transform="translate(${x} ${y}) rotate(${r})">${p('M0 0c-4-7-12-7-12-1s8 7 12 1Zm0 0c4-7 12-7 12-1s-8 7-12 1Z', cor)}${c(0, 0, 2.6, cor)}</g>`;
  const cachos = L ? [[16, 40, 13], [14, 58, 12], [24, 24, 13], [40, 15, 13], [57, 16, 13], [70, 27, 13], [76, 42, 13], [77, 59, 12], [20, 73, 10], [71, 73, 10]] : [[25, 26, 11], [38, 17, 12], [54, 17, 12], [66, 27, 11], [71, 42, 9], [20, 42, 9], [22, 56, 7], [69, 56, 7]];
  const cara = `<ellipse cx="45" cy="53" rx="23" ry="24" fill="${pele}"/>` + par(k => `<ellipse cx="${45 + k * 14}" cy="62" rx="5" ry="3.5" fill="#E2574C" opacity=".36" stroke="none"/>` + `<ellipse cx="${45 + k * 9}" cy="52" rx="3.6" ry="4.3" fill="${T}" stroke="none"/>` + c(45 + k * 9 + 1.3, 50.2, 1.4, '#fff', SEM) + p(`M${45 + k * 5.5} 43.5c${k * 2}-1.5 ${k * 5}-1.5 ${k * 7} 0`, 'none', `stroke="${h}"`)) + c(45, 58.5, 1.3, '#DD9A78', SEM) + p('M36 64c4 9 14 9 18 0-5 1.5-13 1.5-18 0Z', '#B2313F') + (L ? p('M38.5 65.2h13l-1.5 2.3h-10Z', '#fff', SEM) : `<rect x="43.3" y="69" width="3.4" height="3" rx="1" fill="#fff" stroke="none"/>`);
  const franja = [[29, 35, 8], [40, 31, 9], [52, 31, 9], [62, 36, 8]].map(([x, y, r]) => c(x, y, r, h, SEM)).join('') + p('M26 30c3-4 7-6 10-6M46 22c5-1 9 0 12 3M21 44c-1 4-1 7 0 10', 'none', `stroke="${luz}" stroke-width="2.2"`);
  const corpo = p('M18 122c0-20 10-30 27-30s27 10 27 30Z', L ? '#A5E3A6' : '#FF82BD') + p('M37 78h16v12c0 6-16 6-16 0Z', tom(pele, -.12));
  const cabeca = cachos.map(([x, y, r]) => c(x, y, r, h)).join('') + cachos.map(([x, y, r]) => c(x, y, r - 1.2, h, SEM)).join('') + (espia ? '' : corpo) + cara + franja + (L ? laco(17, 24, '#FFC21A', -24) + laco(73, 24, '#FFC21A', 24) : laco(60, 14, '#FF4F9E', 14));
  return `<svg viewBox="0 0 90 ${espia ? 72 : 120}" fill="none" stroke="${T}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${cabeca}${espia ? par(k => `<rect x="${45 + k * 30 - 7}" y="60" width="14" height="14" rx="6" fill="${pele}"/>`) : ''}</svg>`;
}
