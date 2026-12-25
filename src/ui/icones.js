// Desenhos da papelaria: ícones de 24, mercadorias de 48 e a mão da ajuda. Traço café de ponta redonda, uma cor chapada, sem degradê.
const C = '#2A1C16', OURO = '#FFC21A', VERM = '#D8182B', CREME = '#FFF8EC', VERDE = '#0E7A5F';
const p = (d, f = 'none', mais = '') => `<path d="${d}" fill="${f}" ${mais}/>`, c = (x, y, r, f = 'none', mais = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${mais}/>`, r = (x, y, l, a, rx, f = 'none', mais = '') => `<rect x="${x}" y="${y}" width="${l}" height="${a}" rx="${rx}" fill="${f}" ${mais}/>`;
const SEM = 'stroke="none"';

const ICONES = {
  pausa: `<g stroke="${VERM}" stroke-width="4.2">${p('M8.6 6.4v11.2M15.4 6.4v11.2')}</g>`,
  voltar: p('M10 5 3.6 11.2 10 17.4v-3.6c5.6-.3 8.3 1.4 10.2 4.6.4-6.4-3.6-10-10.2-10Z', OURO),
  engrenagem: p('M10.3 2.9h3.4l.5 2.5 1.9.8 2.1-1.4 2.4 2.4-1.4 2.1.8 1.9 2.5.5v3.4l-2.5.5-.8 1.9 1.4 2.1-2.4 2.4-2.1-1.4-1.9.8-.5 2.5h-3.4l-.5-2.5-1.9-.8-2.1 1.4-2.4-2.4 1.4-2.1-.8-1.9-2.5-.5v-3.4l2.5-.5.8-1.9-1.4-2.1 2.4-2.4 2.1 1.4 1.9-.8Z', '#C9BBA2', 'transform="translate(1.05 .55) scale(.912)"') + c(12, 12, 3.1, CREME),
  som: p('M3.4 9.2v5.6h3.4l5 4.2V5L6.8 9.2Z', OURO) + p('M15.4 9c1.5 1.8 1.5 4.2 0 6M18.2 6.4c3 3.2 3 8 0 11.2'),
  musica: p('M9 17.4V6l10-2v11.2') + c(6.7, 17.4, 2.5, VERM) + c(16.7, 15.3, 2.5, VERM),
  vibra: r(7.6, 3.4, 8.8, 17.2, 2.2, OURO) + p('M11 17.6h2M4.4 8.4 3 10l1.8 2L3 14l1.4 1.6M19.6 8.4 21 10l-1.8 2 1.8 2-1.4 1.6'),
  caderneta: r(5, 3, 14.6, 18, 2, VERM) + p('M9 3v18', 'none') + r(11.4, 6.6, 5.4, 3.6, .8, CREME) + p('M3.4 7h3M3.4 12h3M3.4 17h3'),
  relogio: c(12, 12.4, 8.6, CREME) + p('M12 7.4v5.2l3.4 2'),
  prateleira: p('M3.6 3.6v16.8M20.4 3.6v16.8M3.6 9.4h16.8M3.6 17.4h16.8') + p('M9 5.4v2M12 5.4v2M15 5.4v2M9 12.6v2M12 12.6v2M15 12.6v2', 'none', 'stroke-dasharray=".1 2.6" opacity=".55"'),
  palma: p('M7.6 12.4V6.2a1.35 1.35 0 0 1 2.7 0V4.4a1.35 1.35 0 0 1 2.7 0v1.2a1.35 1.35 0 0 1 2.7 0v2a1.3 1.3 0 0 1 2.6 0v6.6c0 4-2.4 6.6-6 6.6-3 0-4.6-1.4-5.8-3.8l-2.3-4.4c-.7-1.5 1.2-2.5 2.2-1.3Z', '#F0B792') + p('M10.3 6.2v5M13 5.6v5.5M15.7 7.6v4', 'none', 'stroke-width="1.5"'),
  coracao: p('M12 20C5.6 15.6 3.2 12.2 3.2 8.9 3.2 6.2 5.2 4.4 7.5 4.4c1.9 0 3.5 1 4.5 2.9 1-1.9 2.6-2.9 4.5-2.9 2.3 0 4.3 1.8 4.3 4.5 0 3.3-2.4 6.7-8.8 11.1Z', VERM),
  nuvem: p('M7 18.6a4.3 4.3 0 0 1-.4-8.6 5.8 5.8 0 0 1 11.2 1.3 3.7 3.7 0 0 1-.5 7.3Z', CREME) + `<path d="M4 4l16 17" fill="none" stroke="${VERM}"/>`,
  // os que os ajustes pedem a mais, no mesmo traço
  olho: p('M2.6 12C5 7.8 8.3 5.8 12 5.8s7 2 9.4 6.2c-2.4 4.2-5.7 6.2-9.4 6.2S5 16.2 2.6 12Z', CREME) + c(12, 12, 2.9, C),
  mao: p('M8.4 12.6V5a1.7 1.7 0 0 1 3.4 0v5.2l5.4 1.1c1.6.3 2.4 1.3 2.2 2.9l-.6 4c-.2 1.6-1.2 2.6-2.8 2.6h-3.2c-1.5 0-2.5-.5-3.4-1.7l-4.2-5.2c-.9-1.3.8-2.7 2-1.8Z', '#F0B792'),
  troca: p('M8 5 3.6 9 8 13M3.8 9H15M16 11l4.4 4L16 19M20.2 15H9', 'none'),
  contraste: c(12, 12, 8.6, CREME) + p('M12 3.4a8.6 8.6 0 0 1 0 17.2Z', C),
  casa: p('M3.4 11.4 12 4l8.6 7.4M5.8 10v10h12.4V10', OURO) + r(10, 13.6, 4, 6.4, .6, VERM),
  calendario: r(3.6, 5, 16.8, 15.4, 2, CREME) + p('M3.6 9.6h16.8', 'none') + p('M3.6 9.2V7a2 2 0 0 1 2-2h12.8a2 2 0 0 1 2 2v2.2Z', VERM) + p('M8 3v3.6M16 3v3.6M8 13.6h.1M12 13.6h.1M16 13.6h.1M8 17h.1M12 17h.1'),
  lixeira: p('M5.4 7.4h13.2l-1 12.8H6.4Z', '#C9BBA2') + p('M3.6 7.4h16.8M9 7.2V4h6v3.2M10 11v5.6M14 11v5.6'),
  replay: r(3, 6, 13.4, 12, 2, '#C9BBA2') + p('M16.4 10.6 21 7.6v8.8l-4.6-3Z', VERM) + c(7, 10, 1.1, VERM, SEM),
};
/** @param {string} nome */
export const icone = nome => `<svg viewBox="0 0 24 24" fill="none" stroke="${C}" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">${ICONES[nome]}</svg>`;

// ─────────────── Mercadorias, 48 x 48: as mesmas cores e desenhos das embalagens (ARTE 14) ───────────────
const letra = (t, x, y, tam, cor, giro = -5, mais = '') => `<text x="${x}" y="${y}" font-size="${tam}" text-anchor="middle" fill="${cor}" stroke="none" transform="rotate(${giro} ${x} ${y})" ${mais}>${t}</text>`;
const PRODUTO = {
  pao: p('M4 28.5C3.5 19 14 11.5 24.5 12 36 12.5 44.5 19.5 44 28c-.3 6-6 8.5-20 8.5S4.3 34.5 4 28.5Z', '#D98A34') + p('M9 24c5-6.5 20-9.5 30-4.5-6 .5-10 2-14 4.5S15 27 9 24Z', '#F3D59A', 'stroke-width="1.6"') + p('M9 31.5c8 2.5 22 2.5 29.5-.5', 'none', 'stroke="#9A4D14" stroke-width="2"'),
  frios: p('M6 30 26 10l17 11-19 19Z', CREME) + p('M12.5 29.5 27 15l10 6.5-14.5 13Z', '#F2A1A0', 'stroke-width="1.8"') + p('M16 30.5 29 18M20.5 33 33 21.5', 'none', 'stroke="#FBD9D3" stroke-width="2.4"') + c(22, 25, 1.3, CREME, SEM) + c(28, 24, 1.2, CREME, SEM),
  lata: r(14, 7, 20, 34, 5, '#C9152B') + p('M15 11h18M15 37h18', 'none', 'stroke="#E9E4DA" stroke-width="2.5"') + c(20, 30, 2.6, '#F2828C', SEM) + c(27, 32.5, 1.7, '#F2828C', SEM) + letra('Bolhinha', 24, 24, 7.2, CREME, -12, 'textLength="21"') + p('M21.5 7h5', 'none'),
  garrafa: p('M20.5 5h7v6c0 3 5.5 5 5.5 11v18a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3V22c0-6 5.5-8 5.5-11Z', '#0D8A4C') + r(20, 3.5, 8, 4.5, 1.5, VERM) + r(15, 23, 18, 11, 0, CREME, 'stroke-width="1.6"') + letra('Bolhona', 24, 31, 6, '#0D8A4C', -6, 'textLength="16"'),
  suco: p('M18 5h12v5l5 7v23a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3V17l5-7Z', '#F58A1F') + r(17, 3, 14, 5.5, 1.5, VERDE) + c(24, 28, 7, '#FFB04A') + p('M24 21c1-3 3.5-3.5 5-3.2-.4 2-2.2 3.6-5 3.2Z', '#3FA35A', 'stroke-width="1.5"') + c(21.8, 27.5, 1, C, SEM) + c(26.2, 27.5, 1, C, SEM) + p('M21.8 30.5c1.4 1.3 3 1.3 4.4 0', 'none', 'stroke-width="1.5"'),
  arroz: p('M11 8c4 2 22 2 26 0l1 32c-6 3-22 3-28 0Z', '#F7F2E4') + p('M10.3 31c7-4 10 3 14 1s8-4 13.4-1l.3 9c-6 3-22 3-28 0Z', '#DFCFA8', 'stroke-width="1.6"') + letra('Panela', 24, 20, 8, '#D8232A') + letra('Cheia', 24.5, 27.5, 8, '#D8232A'),
  leite: p('M14 17 19 7h15v0l0 34a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2Z', '#F4F8FB') + p('M14 17h15l5-10M29 17v26', 'none', 'stroke-width="1.7"') + p('M14 31c4-4 8 2 15-1v13H16a2 2 0 0 1-2-2Z', '#1A6FC4', 'stroke-width="1.7"') + letra('Leite', 21.5, 26, 5.4, '#1A6FC4', -4),
  biscoito: p('M4 15h33l3 4-3.5 3.5 4 3.5-3.5 7H4Z', '#FFB400') + c(20, 24, 6.5, '#C98540') + c(18, 22, 1, C, SEM) + c(22.5, 23, 1, C, SEM) + c(19.5, 26.5, 1, C, SEM) + letra('Nhac', 33, 21.5, 4.6, C, -8) + p('M4 18.5h3M4 29.5h3', 'none'),
  salgadinho: p('M12 5h24l-1.5 4c4 10 4 20 0 30l1.5 4H12l1.5-4c-4-10-4-20 0-30Z', '#6A2FC9') + p('M13 9h22M13 39h22', 'none', 'stroke-width="1.5"') + p('M15 29c4-6 9-7 18-6-1 5-4 7-8 7 3 1 1 4-3 4s-7-2-7-5Z', '#7FCB3F', 'stroke-width="1.7"') + c(23, 21.5, 2.4, CREME, 'stroke-width="1.5"') + c(28.5, 21.5, 2.4, CREME, 'stroke-width="1.5"') + letra('Crocô', 24, 17, 8, '#D8FF3E', -7),
  chocolate: r(4, 16, 40, 17, 2, '#4A1F12', 'transform="rotate(-8 24 24)"') + `<g transform="rotate(-8 24 24)">${p('M34 16h8a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-8l2-3-2-3 2-3-2-3 2-3Z', '#D9D5CF', 'stroke-width="1.7"')}</g>` + letra('Lelé', 19.5, 29, 11, '#FFCF6B', -8),
  cafe: p('M13 9h22v30a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3Z', '#7A1220') + p('M13 9l3-4h16l3 4Z', '#5C0C17') + p('M17 31a7 7 0 0 1 14 0Z', '#FFB400', 'stroke-width="1.6"') + p('M24 20.5v-1.8M17.5 23l-1-1.2M30.5 23l1-1.2', 'none', 'stroke="#FFD98A" stroke-width="1.8"') + p('M13 31h22', 'none', 'stroke-width="1.6"') + letra('Zé', 24, 18, 8, '#FFD98A', -6) + letra('café', 24, 38.5, 6.5, '#FFD98A', 0),
  sabao: p('M8 9h32v30a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2Z', '#1FA6D9') + p('M8 9l2-3h28l2 3', '#177FA8') + c(24, 27, 8.5, '#D8F3FC') + c(21, 26, 1.2, C, SEM) + c(27, 26, 1.2, C, SEM) + p('M20.5 29.5c2 2.3 5 2.3 7 0', 'none', 'stroke-width="1.7"') + c(35, 18, 2.5, '#D8F3FC', 'stroke-width="1.5"') + c(13, 35, 2, '#D8F3FC', 'stroke-width="1.5"') + letra('Sabão', 22, 17, 7.5, '#fff', -4),
  xampu: p('M15 17c0-3 3-4 5-4h8c2 0 5 1 5 4v23a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3Z', '#B24BC9') + r(20, 5, 8, 8, 1.5, CREME) + p('M20 22c5-3 9 0 7 4s-7 1-6 5 6 3 8 1', 'none', 'stroke="#fff" stroke-width="2.6"'),
  congelado: r(4, 12, 40, 25, 2, '#0B4F8A') + p('M11 32l3-8h20l3 8Z', '#E8742E', 'stroke-width="1.7"') + p('M12.5 28h23M14 24.2c4 2 6-1 10 .5s6 .5 9.5-.7', 'none', 'stroke="#FFD98A" stroke-width="2"') + letra('Gelou!', 24, 21, 9.5, '#fff', -3) + p('M8 15.5l2 2M10 15.5l-2 2M38.5 33l2 2M40.5 33l-2 2', 'none', 'stroke="#BFE4FA" stroke-width="1.5"'),
  ovos: p('M4 27h40l-3 13H7Z', '#B9A58C') + [10, 19.3, 28.6, 38].map((x, i) => `<ellipse cx="${x}" cy="24" rx="4.6" ry="6.5" fill="${i % 2 ? '#F6E3CF' : '#EBC9A6'}"/>`).join('') + p('M4 27h40l-1 4.5H5Z', '#CDBBA2') + p('M14.5 28v8M24 28v8M33.5 28v8', 'none', 'stroke-width="1.5" opacity=".5"'),
  picole: p('M13 34V16a11 11 0 0 1 22 0v18Z', '#FF6FA5') + p('M13 24h22v10H13Z', '#FFB400', 'stroke-width="1.7"') + r(21, 34, 6, 10, 2, '#E9C99A') + p('M19 15v7M24 13v7M29 15v7', 'none', 'stroke="#FFC4DA" stroke-width="2.4"'),
  nota: r(3, 13, 42, 22, 2, '#7FB98B') + c(24, 24, 6.5, '#CDE8D0'),
  laco: p('M24 24C17 13 6 13 6 21v6c0 8 11 8 18-3Zm0 0c7-11 18-11 18-3v6c0 8-11 8-18-3Z', '#FF4F9E') + p('M13 21c3 0 6 1 8 3M35 21c-3 0-6 1-8 3', 'none', 'stroke-width="1.7"') + r(20, 19, 8, 10, 3, '#FF82BD'),
  porquinho: p('M8 26c0-8 7-12 16-12 3 0 5 .5 7.5 1.5L37 12v6.5c2 1.8 3 3 3.6 5H44v8h-4c-1 2-2.5 3.5-4.5 4.5V41h-6v-3H20v3h-6v-5C10 34 8 30.5 8 26Z', '#FF9DB6') + c(34, 24, 1.5, C, SEM) + p('M20 18.5h7', 'none') + p('M8 25c-3 0-4-2-3-4', 'none'),
};
/** Desenho da mercadoria. @param {string} item @param {boolean} [vazio] só o contorno, para o lugar a preencher */
export function mercadoria(item, vazio = false) {
  if (vazio) return `<svg viewBox="0 0 48 48" fill="none" stroke="#6B5548" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="4.5 4.5"><path d="M4 28.5C3.5 19 14 11.5 24.5 12 36 12.5 44.5 19.5 44 28c-.3 6-6 8.5-20 8.5S4.3 34.5 4 28.5Z" fill="rgb(107 85 72/.1)"/></svg>`;
  return `<svg viewBox="0 0 48 48" fill="none" stroke="${C}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" font-family="'Baloo 2'" font-weight="800">${PRODUTO[item] || PRODUTO.lata}</svg>`;
}
/** Cédula inventada, com o valor bem grande. @param {number} v */
export const cedula = v => { const cor = { 2: ['#6E93C9', '#CFE0F5'], 5: ['#B08BC4', '#EADCF2'], 10: ['#D98383', '#F7DCDC'], 20: ['#E2A64F', '#FBE7C6'], 50: ['#C9A24F', '#F5E8C8'] }[v] || ['#7FB98B', '#CDE8D0']; return `<svg viewBox="0 0 96 52" fill="none" stroke="${C}" stroke-width="2.6" stroke-linejoin="round" font-family="'Baloo 2'" font-weight="800">${r(3, 4, 90, 44, 5, cor[0])}${r(10, 11, 76, 30, 3, cor[1], 'stroke-width="1.6"')}${letra(v, 48, 37, 30, C, 0)}</svg>`; };

/** A mão da ajuda: indicador estendido, ponta do dedo em (16, 5) de 64. */
export const MAO = `<svg viewBox="0 0 64 64" fill="none" stroke="${C}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 30V9a5 5 0 0 1 10 0v15l3-.4c2.6-.2 4.3 1 4.9 2.6 2.7-1.2 5.5-.2 6.5 2.3 3-.9 5.8.5 6.4 3.4l1.7 9.3c1.5 9-3.2 17.8-13.5 18.8-7.6.7-12.8-2-16.3-7.7L4.8 40.6c-3-4.9 3-8.9 6.6-4.9Z" fill="${CREME}"/><path d="M30 26.5l1.4 6.5M36.5 28.8l1.1 6" stroke-width="2.2"/></svg>`;
/** Carimbo do dia: 0 fechou cedo, 1 corrido, 2 bom, 3 redondo. */
export function carimbo(n, texto) {
  const cor = ['#6B5548', '#1F3FA8', VERDE, VERM][n], miolo = [
    `<path d="M34 42h32M34 50h32M34 58h32"/>`, `<path d="M31 56c5-13 11-13 15-4s9 7 12-1 7-9 12-6"/>`,
    `<path d="M34 51l11 11 22-26"/>`, `<path d="M50 30l5.6 12 13 1.5-9.6 9 2.6 13L50 59l-11.6 6.5 2.6-13-9.6-9 13-1.5Z" fill="${cor}"/>`][n];
  return `<svg viewBox="0 0 100 100" fill="none" stroke="${cor}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="40" stroke-width="1.5"/><g transform="translate(0 -5)">${miolo}</g>${texto ? `<text x="50" y="79" font-size="10.5" font-weight="800" text-anchor="middle" fill="${cor}" stroke="none" font-family="'Baloo 2'">${texto}</text>` : ''}</svg>`;
}
