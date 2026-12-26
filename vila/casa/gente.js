// Personagens que a criança cria: pessoas (rosto do Avataaars, corpo daqui) e bichinhos.
// Uma pessoa é só um conjunto de escolhas, guardado em Vila.e.casa.gente:
//   { id, nome, t: 'crianca', 'adulto' ou 'bicho', pele, cabelo, corC, boca, oculos, barba, roupa, corR, baixo, corB, corT, bicho, c, x, y }
// e, quando ela escolhe: idade (de IDADES), alt (de -2 a 2), corpo (de -1 a 2), preso (de PRESOS) e enfeite. Sem esses campos, o desenho é o de sempre.
const PELES = ['#ffdbb4', '#f3c9a0', '#edb98a', '#d08b5b', '#ae5d29', '#614335', '#ffe9da', '#c68642', '#8d5524', '#452c20'];
const CORES_CABELO = ['#2c1b18', '#4a312c', '#724133', '#a55728', '#d6b370', '#c93305', '#a8a5a0', '#f59797', '#7b6fd6', '#3f8fe0', '#0f0e12', '#8a4b2a', '#b5803f', '#f1dca2', '#77736e', '#f4f1ea', '#8e2445', '#4fae7a'];
// as cores na tela, em ordem: peles da mais clara para a mais escura; cabelos naturais, grisalhos e, por fim, coloridos
const PELES_EM_ORDEM = [6, 0, 1, 2, 7, 3, 4, 8, 5, 9].map(i => PELES[i]), CABELOS_EM_ORDEM = [10, 0, 1, 2, 11, 3, 5, 12, 4, 13, 14, 6, 15, 16, 7, 8, 9, 17].map(i => CORES_CABELO[i]);
const CORES_ROUPA = ['#ef5da0', '#e94b4b', '#ff9a3d', '#ffd34d', '#58b880', '#5db3e4', '#3f6fd0', '#8674cf', '#ffffff', '#4b4f63'];
const BOCAS = ['smile', 'twinkle', 'default', 'tongue'];
const OCULOS = ['', 'round', 'prescription02', 'kurt', 'sunglasses'];
const BARBAS = ['', 'beardLight', 'beardMedium', 'beardMajestic', 'moustacheFancy', 'moustacheMagnum'];
const BICHOS = { gato: 'Gato', cachorro: 'Cachorro', coelho: 'Coelho', tartaruga: 'Tartaruga', poodle: 'Poodle', pato: 'Pato', papagaio: 'Papagaio', ourico: 'Ouriço', cavalo: 'Cavalo', pinguim: 'Pinguim' };
// desenho em cima da camiseta, com o meio em 0,0
const ESTAMPAS = {
  lisa: '', listras: '<path d="M-50-16H50M-50 2H50M-50 20H50" stroke="#fff" stroke-width="7" opacity=".75"/>',
  coracao: '<path d="M0 14C-22-2-14-18-5-14-1-13 0-9 0-8c0-1 1-5 5-6 9-4 17 12-5 28Z" fill="#fff"/>',
  estrela: '<path d="m0-18 5 11 12 2-9 8 2 12L0 9l-10 6 2-12-9-8 12-2Z" fill="#fff"/>',
  flor: '<g fill="#fff"><circle cy="-10" r="7"/><circle cx="10" cy="-2" r="7"/><circle cx="6" cy="9" r="7"/><circle cx="-6" cy="9" r="7"/><circle cx="-10" cy="-2" r="7"/></g><circle r="5" fill="#ffc62e"/>',
  bolinhas: '<g fill="#fff" opacity=".85"><circle cx="-20" cy="-14" r="4"/><circle cy="-16" r="4"/><circle cx="20" cy="-14" r="4"/><circle cx="-11" cy="0" r="4"/><circle cx="11" cy="0" r="4"/><circle cx="-20" cy="14" r="4"/><circle cy="15" r="4"/><circle cx="20" cy="14" r="4"/></g>',
  lua: '<path d="M5-15A16 16 0 1 0 14 9 14 14 0 0 1 5-15Z" fill="#fff"/>'
};
const BAIXOS = { short: 'Short', calca: 'Calça', saia: 'Saia' };
// ---------- idades e tamanhos ----------
// `t` diz se é criança ou adulto para as regras do mundo (fogão, piscina, colete); a idade só muda o corpo
const IDADES = { bebe: ['crianca', 'Bebê'], pequena: ['crianca', 'Pequena'], crianca: ['crianca', 'Criança'], jovem: ['crianca', 'Jovem'], adulto: ['adulto', 'Adulto'], idoso: ['adulto', 'Avós'] };
const idadeDe = p => p.idade && (IDADES[p.idade] || [])[0] === p.t ? p.idade : p.t;
const ALTURAS = [-2, -1, 0, 1, 2], CORPOS = [-1, 0, 1, 2];
// cabelos em grupos, para ela escolher poucos de cada vez
const GRUPOS_CABELO = {
  Curto: ['', 'fiozinho', 'penugem', 'shortFlat', 'shortRound', 'shortWaved', 'shortCurly', 'theCaesar', 'theCaesarAndSidePart', 'sides', 'frizzle', 'shaggy', 'dreads01', 'dreads02', 'fro', 'froBand'],
  Comprido: ['bob', 'curly', 'curvy', 'bigHair', 'straight01', 'straight02', 'straightAndStrand', 'longButNotTooLong', 'miaWallace', 'shaggyMullet', 'dreads', 'shavedSides', 'bun', 'frida'],
  Chapéu: ['hat', 'winterHat1', 'winterHat02', 'winterHat03', 'winterHat04', 'hijab', 'turban']
};
const grupoDoCabelo = p => Object.keys(GRUPOS_CABELO).find(g => GRUPOS_CABELO[g].includes(p.cabelo)) || 'Curto';
// cabelos de bebê, que o Avataaars não tem
const CABELO_DE_BEBE = {
  fiozinho: '<path d="M130 40q-6-20 8-23 12-1 9 9-4 8-12 2" stroke="{cabelo}" stroke-width="6" stroke-linecap="round"/>',
  penugem: '<path d="M80 78Q90 30 132 30t52 48Q172 54 150 58q-10-9-19-1-10-8-20 1-20-2-31 20Z" fill="{cabelo}"/>'
};
// o que se soma a qualquer cabelo: desenhado atrás do rosto, na mesma cor
const espelha = d => d + `<g transform="translate(264 0) scale(-1 1)">${d}</g>`, elastico = (x, y) => `<circle cx="${x}" cy="${y}" r="8" fill="{chapeu}"/><circle cx="${x}" cy="${y}" r="8" fill="#000" opacity=".12"/>`;
const PRESOS = {
  '': '', rabo: `<path d="M170 46C212 20 254 52 250 108c-2 32-14 54-30 64 4-34-6-66-40-84Z" fill="{cabelo}"/><path d="M232 74q14 34-4 76" stroke="#000" stroke-width="4" opacity=".14" stroke-linecap="round"/>${elastico(194, 62)}`,
  marias: espelha(`<path d="M78 78C40 62 8 90 12 134c2 30 14 50 28 60 6-34 22-62 44-84Z" fill="{cabelo}"/><path d="M30 104q-8 32 8 62" stroke="#000" stroke-width="4" opacity=".14" stroke-linecap="round"/>${elastico(66, 90)}`),
  trancas: espelha(`<g fill="{cabelo}"><ellipse cx="62" cy="136" rx="17" ry="16"/><ellipse cx="55" cy="160" rx="16" ry="15"/><ellipse cx="51" cy="183" rx="15" ry="14"/><ellipse cx="49" cy="204" rx="13" ry="13"/><path d="M40 222h18l4 26q-13 10-26 0Z"/></g><path d="M48 148q8 6 20 2M42 172q8 6 22 1M39 194q8 6 20 1" stroke="#000" stroke-width="4" opacity=".16" stroke-linecap="round"/>${elastico(49, 219)}`),
  coques: espelha(`<circle cx="80" cy="38" r="26" fill="{cabelo}"/><path d="M66 32q10-12 24-6M68 46q12 6 24-2" stroke="#000" stroke-width="4" opacity=".14" stroke-linecap="round"/>`),
  longo: '<path d="M132 30C78 30 50 66 50 118v128q0 16 16 16h132q16 0 16-16V118c0-52-28-88-82-88Z" fill="{cabelo}"/><path d="M66 150v98M198 150v98" stroke="#000" stroke-width="4" opacity=".12" stroke-linecap="round"/>',
  cachos: espelha(`<g fill="{cabelo}"><circle cx="66" cy="76" r="26"/><circle cx="50" cy="108" r="27"/><circle cx="44" cy="144" r="27"/><circle cx="46" cy="180" r="27"/><circle cx="52" cy="216" r="26"/><circle cx="74" cy="238" r="22"/><path d="M60 80h72v150H60Z"/></g><g stroke="#000" stroke-width="4" opacity=".13" stroke-linecap="round"><path d="M32 112q10 12 24 4M26 148q10 12 24 4M28 186q10 12 24 4"/></g>`)
};
const ENFEITES_CABELO = {
  '': '', laco: '<g transform="translate(178 46) rotate(18)"><path d="M0 0-28-16q-6 16 0 32ZM0 0 28-16q6 16 0 32Z" fill="{chapeu}"/><path d="M0 0-28-16q-6 16 0 32ZM0 0 28-16q6 16 0 32Z" fill="#000" opacity=".1"/><circle r="8" fill="{chapeu}"/></g>',
  tiara: '<path d="M72 92Q78 28 132 28t60 64" stroke="{chapeu}" stroke-width="11" stroke-linecap="round"/>',
  florzinha: '<g transform="translate(182 56)"><g fill="#fff"><circle cy="-11" r="9"/><circle cx="11" cy="-3" r="9"/><circle cx="7" cy="9" r="9"/><circle cx="-7" cy="9" r="9"/><circle cx="-11" cy="-3" r="9"/></g><circle r="7" fill="#ffc62e"/></g>'
};
const PIJAMA = { roupa: 'lua', corR: '#8674cf', baixo: 'calca', corB: '#8674cf', corT: '#f7a8c8' };
const GENTE_MAX = 20;

const JA_VEM = { bebe: { cabelo: 'fiozinho', baixo: 'short' }, pequena: { cabelo: 'shortCurly', baixo: 'short' }, jovem: { cabelo: 'shaggy', corR: '#3f6fd0', corB: '#4b4f63' }, idoso: { cabelo: 'shortWaved', corC: '#a8a5a0', oculos: 'round', corR: '#8674cf' } };
const pessoaNova = (t = 'crianca') => JA_VEM[t] ? { ...pessoaNova(IDADES[t][0]), idade: t, ...JA_VEM[t] } : t === 'bicho' ? { id: 'g' + Date.now().toString(36), nome: '', t, bicho: 'gato' }
  : { id: 'g' + Date.now().toString(36), nome: '', t, pele: PELES[1], cabelo: t === 'adulto' ? 'shortFlat' : 'bob', corC: CORES_CABELO[1], boca: 'smile', oculos: '', barba: '', roupa: 'lisa', corR: '#58b880', baixo: 'calca', corB: '#3f6fd0', corT: '#e94b4b' };
// com quem a casa começa; a criança muda tudo
const EU_NOVO = { id: 'eu', nome: '', t: 'crianca', pele: '#ffdbb4', cabelo: 'curly', corC: '#724133', boca: 'smile', oculos: '', barba: '', roupa: 'coracao', corR: '#58b880', baixo: 'short', corB: '#3f6fd0', corT: '#ef5da0' };

// ---------- desenho ----------
// Medidas do boneco: o rosto tem o meio em x = 132; `pe` é a altura do chão.
const CORPO = {
  bebe: { k: .36, ombro: 28, tronco: [172, 220], perna: [212, 244], braco: 32, pe: 250, blush: 1, dx: 12 },
  pequena: { k: .39, ombro: 30, tronco: [172, 229], perna: [221, 267], braco: 38, pe: 273, blush: 1, dx: 13.500 },
  crianca: { k: .42, ombro: 33, tronco: [172, 238], perna: [230, 290], braco: 44, pe: 296, blush: 1, dx: 15 },
  jovem: { k: .445, ombro: 36, tronco: [172, 251], perna: [242, 316], braco: 54, pe: 322, blush: 0, dx: 16 },
  adulto: { k: .47, ombro: 41, tronco: [172, 262], perna: [252, 338], braco: 62, pe: 344, blush: 0, dx: 17 },
  idoso: { k: .455, ombro: 39, tronco: [172, 260], perna: [250, 324], braco: 60, pe: 330, blush: 0, dx: 17 }
};
// o corpo de cada um: a idade dá a medida, a altura estica tronco, pernas e braços, e `gordo` engrossa
function corpoDe(p) {
  const b = CORPO[idadeDe(p)], a = p.alt || 0, g = p.corpo || 0, d = a * (b.pe - 172) * .05, [y1, y2] = b.tronco, [l1, l2] = b.perna;
  return { ...b, k: b.k * (1 + a * .02), ombro: b.ombro + g * 4, tronco: [y1, y2 + d], perna: [l1 + d, l2 + d * 2.200], braco: b.braco + d * .9, pe: b.pe + d * 2.200, dx: b.dx + g * 2, gordo: g, bojo: Math.max(0, g) * 9 };
}
const alturaDe = p => { const b = corpoDe(p); return (b.pe - 14) * b.k; };
const escuro = c => { const n = parseInt(c.slice(1), 16); return '#' + [16, 8, 0].map(b => Math.round((n >> b & 255) * .82).toString(16).padStart(2, '0')).join(''); };
const pinta = (s, p) => s.replaceAll('{pele}', p.pele).replaceAll('{cabelo}', p.corC).replaceAll('{barba}', p.corC).replaceAll('{chapeu}', p.corR).replaceAll('{oculos}', '#33251f');
const CABECA = 'M132 36a56 56 0 0 0-56 56v6.170A12 12 0 0 0 66 110v14a12 12 0 0 0 10.300 11.880 56 56 0 0 0 111.400 0A12 12 0 0 0 198 124v-14a12 12 0 0 0-10-11.830V92a56 56 0 0 0-56-56Z';
function svgCabeca(p, olhos = 'default') {
  const A = AVATAR;
  return pinta(`${PRESOS[p.preso] || ''}<path d="${CABECA}" fill="{pele}"/>${CORPO[idadeDe(p)].blush ? '<g fill="#ff6f7d" opacity=".35"><circle cx="96" cy="134" r="9"/><circle cx="168" cy="134" r="9"/></g>' : ''}${idadeDe(p) === 'idoso' ? '<path d="M88 106q-6 4-8 10M176 106q6 4 8 10M98 138q-5 8-1 17M166 138q5 8 1 17M114 64q18-5 36 0M118 75q14-4 28 0" stroke="#000" stroke-width="3" stroke-linecap="round" opacity=".17"/>' : ''}
    ${A.mouth[p.boca] || A.mouth.smile}${A.nose.default}${A.eyes[olhos]}${A.eyebrows.defaultNatural}${A.top[p.cabelo] || CABELO_DE_BEBE[p.cabelo] || ''}${ENFEITES_CABELO[p.enfeite] || ''}${A.facialHair[p.barba] || ''}${A.accessories[p.oculos] || ''}`, p);
}
const svgPerna = p => {
  const { perna: [y1, y2], gordo: g } = corpoDe(p), ate = p.baixo === 'calca' ? y2 - 8 : p.baixo === 'short' ? y1 + (y2 - y1) * .42 : 0;
  return `<path d="M0 ${y1}V${y2}" stroke="${p.pele}" stroke-width="${19 + g * 2}" stroke-linecap="round"/>${p.descalco ? '' : `<path d="M0 ${y2 - 12}V${y2}" stroke="#fff" stroke-width="${19 + g * 2}"/>`}${ate ? `<path d="M0 ${y1}V${ate}" stroke="${p.corB}" stroke-width="${25 + g * 3}"/><path d="M${-12.500 - g * 1.500} ${y1}V${ate}" stroke="${escuro(p.corB)}" stroke-width="2" opacity=".5"/>` : ''}
    <path d="M-13 ${y2 + 6}v-6q0-9 13-9t15 10v5Z" fill="${p.descalco ? p.pele : p.corT}"/>${p.descalco ? '' : `<path d="M-13 ${y2 + 5}h28" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`}`;
};
const svgBraco = p => { const { braco: b, gordo: g } = corpoDe(p); return `<path d="M0 0V${b}" stroke="${p.pele}" stroke-width="${15 + g * 1.500}" stroke-linecap="round"/><circle cy="${b + 2}" r="9" fill="${p.pele}"/><path d="M0 0V${b * .38}" stroke="${escuro(p.corR)}" stroke-width="${21 + g * 1.500}" stroke-linecap="round"/>`; };
const svgTronco = p => {
  const { ombro: o, tronco: [y1, y2], bojo } = corpoDe(p), id = ['c', o, y2, bojo].join('-').replaceAll('.', '_'), h = o + bojo, meio = (y1 + y2) / 2 + 8;
  const forma = bojo ? `M${132 - o + 12} ${y1}H${132 + o - 12}Q${132 + o + 2} ${y1} ${132 + o} ${y1 + 16}Q${132 + h + 5} ${meio} ${132 + h - 3} ${y2}H${132 - h + 3}Q${132 - h - 5} ${meio} ${132 - o} ${y1 + 16}Q${132 - o - 2} ${y1} ${132 - o + 12} ${y1}Z` : `M${132 - o + 12} ${y1}H${132 + o - 12}Q${132 + o + 2} ${y1} ${132 + o} ${y1 + 16}L${132 + o - 3} ${y2}H${132 - o + 3}L${132 - o} ${y1 + 16}Q${132 - o - 2} ${y1} ${132 - o + 12} ${y1}Z`;
  const saia = p.baixo === 'saia' ? `<path d="M${132 - h + 4} ${y2 - 10}H${132 + h - 4}L${132 + h + 12} ${y2 + 24}Q132 ${y2 + 34} ${132 - h - 12} ${y2 + 24}Z" fill="${p.corB}"/>` : `<path d="M${132 - h + 4} ${y2 - 8}H${132 + h - 4}V${y2 + 8}H${132 - h + 4}Z" fill="${p.corB}"/>`;
  return `<clipPath id="${id}"><path d="${forma}"/></clipPath>${saia}<path d="M122 150h20v26a10 9 0 0 1-20 0Z" fill="${p.pele}"/><path d="${forma}" fill="${p.corR}"/>
    <g clip-path="url(#${id})"><g transform="translate(132 ${(y1 + y2) / 2 + 5})">${(p.roupa === 'listras' || p.roupa === 'bolinhas' ? ESTAMPAS[p.roupa] : `<g transform="scale(.9)">${ESTAMPAS[p.roupa] || ''}</g>`)}</g></g>${p.colete ? `<svg x="${132 - h - 1}" y="${y1 - 1}" width="${h * 2 + 2}" height="${y2 - y1 + 6}" viewBox="3 1 26 30" preserveAspectRatio="none">${FIG_CASA.colete}</svg>` : ''}<path d="M118 ${y1}q14 18 28 0v-8h-28Z" fill="${p.pele}"/><path d="M122 164q10 8 20 0v5q-10 8-20 0Z" fill="#000" opacity=".1"/>`;
};
// a pessoa inteira, para os menus
function svgPessoa(p, extra = '') {
  if (p.t === 'bicho') return `<svg viewBox="-2 -2 36 36" aria-hidden="true" ${extra}>${FIG_CASA[p.bicho]}</svg>`;
  const b = corpoDe(p), { dx } = b;
  return `<svg viewBox="0 0 264 ${b.pe + 6}" fill="none" aria-hidden="true" ${extra}><g transform="translate(${132 - dx} 0)">${svgPerna(p)}</g><g transform="translate(${132 + dx} 0)">${svgPerna(p)}</g>
    <g transform="translate(${132 - b.ombro + 4} ${b.tronco[0] + 14}) rotate(14)">${svgBraco(p)}</g><g transform="translate(${132 + b.ombro - 4} ${b.tronco[0] + 14}) rotate(-14)">${svgBraco(p)}</g>${svgTronco(p)}${svgCabeca(p)}</svg>`;
}

// a pessoa no tamanho dela, para comparar idades e alturas: todas no mesmo quadro, com os pés na mesma linha
function svgEmEscala(p) {
  const b = corpoDe(p), dentro = svgPessoa(p).replace(/^<svg[^>]*>|<\/svg>$/g, '');
  return `<svg viewBox="0 0 130 196" fill="none" aria-hidden="true"><g transform="translate(${65 - 132 * b.k} ${192 - b.pe * b.k}) scale(${b.k})">${dentro}</g></svg>`;
}

// ---------- no Phaser: cada parte é uma imagem, e o andar gira braços e pernas ----------
async function poePessoa(j, p, escala = 1) {
  const c = j.cena.add.container(0, 0), z = 1 / j.nitidez;
  const eu = { c, p, anda: false, vira: 1, fase: Math.random() * 9, pose: '', alegre: 0 };
  if (p.t === 'bicho') {
    const l = p.bicho === 'cavalo' ? 74 : 46;
    const t = await j.imagem(`<svg viewBox="0 0 32 32">${FIG_CASA[p.bicho]}</svg>`, l * escala);
    eu.i = j.poe(t).setOrigin(.5, .95); c.add(eu.i); eu.alto = l * escala; eu.largo = l * escala;
  } else {
    const b = corpoDe(p), k = b.k * escala, { dx } = b, meia = Math.max(60, b.ombro + b.bojo + 16);
    const parte = (svg, x, y, l, a) => j.imagem(`<svg viewBox="${x} ${y} ${l} ${a}">${svg}</svg>`, l * k, a * k);
    const [aberta, fechada, tronco, perna, braco] = await Promise.all([
      parte(svgCabeca(p), 0, 0, 264, 284), parte(svgCabeca(p, 'closed'), 0, 0, 264, 284), parte(svgTronco(p), 132 - meia, 144, meia * 2, b.tronco[1] - 144 + 36),
      parte(svgPerna(p), -20, b.perna[0] - 14, 40, b.pe - b.perna[0] + 16), parte(svgBraco(p), -14, -14, 28, b.braco + 28)]);
    const y = v => (v - b.pe) * k, ph = b.pe - b.perna[0] + 16;
    eu.pernas = [-dx, dx].map(d => j.poe(perna, d * k, y(b.perna[0] + 6)).setOrigin(.5, 20 / ph));
    eu.bracos = [-1, 1].map(s => j.poe(braco, s * (b.ombro - 4) * k, y(b.tronco[0] + 14)).setOrigin(.5, 14 / (b.braco + 28)));
    eu.tronco = j.poe(tronco, 0, y(b.tronco[1])).setOrigin(.5, (b.tronco[1] - 144) / (b.tronco[1] - 144 + 36));
    eu.cabeca = j.poe(aberta, 0, y(150)).setOrigin(.5, 150 / 284);
    eu.olhos = f => eu.cabeca.setTexture(eu.cara || (f ? fechada : aberta));
    c.add([...eu.pernas, ...eu.bracos, eu.tronco, eu.cabeca]);
    eu.alto = (b.pe - 14) * k; eu.largo = 120 * k * (b.ombro + b.bojo) / CORPO[idadeDe(p)].ombro; eu.yT = eu.tronco.y; eu.yC = eu.cabeca.y; eu.yB = eu.bracos[0].y; eu.k = k; eu.z = z;
  }
  return eu;
}
// chamado a cada quadro; t em segundos
function mexePessoa(eu, t, calmo) {
  const f = t + eu.fase;
  if (eu.i) {
    const s = eu.anda ? Math.abs(Math.sin(f * 9)) : 0;
    eu.i.y = -s * 5; eu.i.angle = eu.anda ? Math.sin(f * 9) * 5 : 0; eu.i.setFlipX(eu.vira > 0);
    return;
  }
  if (eu.pose === 'dorme') return;
  const passo = Math.sin(f * 9), a = eu.anda ? 24 : 0, pulo = eu.anda ? Math.abs(Math.cos(f * 9)) * 3 : calmo ? 0 : Math.sin(f * 2) * .8;
  if (eu.pose !== 'sentada') { eu.pernas[0].angle = passo * a; eu.pernas[1].angle = -passo * a; }
  const feliz = eu.alegre > t;
  eu.bracos[0].angle = feliz ? 150 + Math.sin(f * 12) * 14 : 13 - passo * a * .8;
  eu.bracos[1].angle = feliz ? -150 - Math.sin(f * 12) * 14 : -13 + passo * a * .8;
  if (eu.levaMao) eu.bracos[1].angle = -13 + 157 * eu.levaMao; // a mão vai à boca (mordida.js)
  eu.tronco.y = eu.yT - pulo; eu.cabeca.y = eu.yC - pulo * 1.25; eu.bracos[0].y = eu.bracos[1].y = eu.yB - pulo;
  eu.cabeca.angle = eu.anda ? passo * 2 : 0;
  if (eu.gesto) {
    const g = eu.gesto;
    if (g.t === 'danca') { const s = Math.sin(t * 7); eu.c.angle = s * 5; eu.bracos[0].angle = 95 + s * 45; eu.bracos[1].angle = -95 + s * 45; if (eu.pose !== 'sentada') { eu.pernas[0].angle = s * 14; eu.pernas[1].angle = s * 14; } }
    else { eu.bracos[0].angle = g.lado > 0 ? -62 : 78; eu.bracos[1].angle = g.lado > 0 ? -78 : 62; eu.cabeca.angle = g.lado * 6; }
  }
  const pisca = !!eu.cochila || f % 4.300 < .14; if (pisca !== eu.piscou) { eu.piscou = pisca; eu.olhos(pisca); }
}
