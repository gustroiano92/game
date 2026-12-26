// O parque aquático: outro lugar do mundo (veja dados.js). Antes da água vêm o protetor, o colete e a água de beber; na água,
// sempre com um adulto junto; no toboágua, contar os degraus e esperar o sinal verde; na areia, um castelo que fica guardado.
const COMODOS_PARQUE = [
  { id: 'entrada', nome: 'Entrada', fig: 'protetor', l: 440, fundo: c => svgParque(c), teto: () => ceuDeAgora()[0] },
  { id: 'piscina', nome: 'Piscina', fig: 'boia', l: 640, fundo: c => svgParque(c), teto: () => ceuDeAgora()[0] },
  { id: 'escorrega', nome: 'Toboágua', fig: 'parquinho', l: 460, fundo: c => svgParque(c), teto: () => ceuDeAgora()[0] },
  { id: 'praia', nome: 'Areia', fig: 'castelo', l: 600, fundo: c => svgParque(c), teto: () => ceuDeAgora()[0] }
];
const BASE_PARQUE = {
  arbusto: ['entrada', 42, 0], cabine: ['entrada', 154, 214], ducha: ['entrada', 290, 214], palmeira: ['entrada', 396, 226], piquenique: ['entrada', 170, 380], protetor: ['entrada', 170, 330], toalhas: ['entrada', 60, 440], lixeira: ['entrada', 330, 470],
  poste: ['piscina', 34, 0], espreguicadeira: ['piscina', 150, 250], guardasol: ['piscina', 220, 236], espreguicadeira2: ['piscina', 292, 250], cadeirasalva: ['piscina', 420, 262], palmeira2: ['piscina', 590, 236], piscina: ['piscina', 290, 442], balde: ['piscina', 540, 400],
  toboagua: ['escorrega', 220, 456], vasinho: ['escorrega', 426, 0], arbusto2: ['escorrega', 40, 0],
  quiosque: ['praia', 120, 262], palmeira3: ['praia', 236, 230], guardasol2: ['praia', 470, 300], espreguicadeira3: ['praia', 540, 330], castelo: ['praia', 310, 410], bola: ['praia', 170, 440], concha: ['praia', 440, 470], caranguejo: ['praia', 520, 440]
};
const ATIVIDADES_PARQUE = {
  preparar: { nome: 'Se preparar', movel: 'protetor', fig: 'protetor', rotina: [], monta: j => fazPreparar(j) },
  patinhos: { nome: 'Patinhos', movel: 'balde', fig: 'pato', rotina: [], monta: j => fazPatinhos(j) },
  toboagua: { nome: 'Toboágua', movel: 'toboagua', fig: 'parquinho', rotina: [], monta: j => fazToboagua(j) },
  castelo: { nome: 'Castelo de areia', movel: 'castelo', fig: 'castelo', rotina: [], monta: j => fazCastelo(j) }
};
// o protetor vale para o dia todo
const prontaParaAgua = () => casa().protetor === Vila.chaveDia();

// ---------- desenhos ----------
function svgParque(c) {
  const l = c.l, [ceu, astros] = ceuDeAgora(), noite = ceu === '#27316f', areia = c.id === 'praia', moita = noite ? '#3f8359' : '#58b16f', chao = areia ? '#f6dfa6' : '#f4ead6', agua = noite ? '#3a8fc0' : '#6fd0ec';
  return `<svg viewBox="0 0 ${l} ${FUNDO}"><defs><pattern id="d" width="64" height="40" patternUnits="userSpaceOnUse" y="${CHAO}"><path d="M0 1h64M0 21h64M20 0v20M52 20v20" stroke="#e2d3b4" stroke-width="2.500"/></pattern></defs>
    <rect width="${l}" height="${CHAO + 10}" fill="${ceu}"/>${c.id === 'entrada' || c.id === 'escorrega' ? `<g transform="translate(${c.id === 'entrada' ? 210 : 350} 8) scale(1.250)">${astros}</g>` : ''}${noite ? '' : `<g fill="#fff" opacity=".85"><path d="M${l * .62} 56a15 15 0 0 1 28-9 13 13 0 0 1 24 9Z"/><path d="M${l * .14} 38a13 13 0 0 1 25-8 12 12 0 0 1 22 8Z"/></g>`}
    ${areia ? `<path d="M0 132h${l}v60H0Z" fill="${agua}"/><path d="M0 132h${l}v10H0Z" fill="#4db4d8" opacity=".6"/><g stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".75">${Array.from({ length: Math.ceil(l / 90) }, (_, i) => `<path d="M${i * 90 + 14} ${156 + i % 2 * 14}q11-9 22 0t22 0"/>`).join('')}</g>`
    : `<path d="M0 146Q${l * .25} 104 ${l * .5} 142T${l} 146V${CHAO + 6}H0Z" fill="${moita}" opacity=".55"/><g fill="${moita}">${Array.from({ length: Math.ceil(l / 46) }, (_, i) => `<circle cx="${i * 46 + 18}" cy="170" r="27"/>`).join('')}<path d="M0 170h${l}v28H0Z"/></g>`}
    <rect y="${CHAO}" width="${l}" height="${FUNDO - CHAO}" fill="${chao}"/>${areia ? `<path d="M0 ${CHAO}${Array.from({ length: Math.ceil(l / 60) }, () => 'q15 12 30 0t30 0').join('')}V${CHAO - 8}H0Z" fill="#fff"/><g fill="#e4c67e">${Array.from({ length: 34 }, (_, i) => `<circle cx="${i * 97 % l}" cy="${CHAO + 24 + i * 53 % 280}" r="2.500"/>`).join('')}</g>` : `<rect y="${CHAO}" width="${l}" height="${FUNDO - CHAO}" fill="url(#d)"/><path d="M0 ${CHAO}h${l}v8H0Z" fill="#000" opacity=".07"/>`}</svg>`;
}
const BOIA_FRENTE = '<svg viewBox="0 0 100 44"><path d="M9 12a41 21 0 0 0 82 0" stroke="#fff" stroke-width="17" stroke-linecap="round"/><path d="M9 12a41 21 0 0 0 82 0" stroke="#ef5da0" stroke-width="17" stroke-dasharray="19 19" stroke-dashoffset="8"/><path d="M12 9a39 18 0 0 0 76 0" stroke="#fff" stroke-width="3" opacity=".5"/></svg>';
const ESPUMA_FRENTE = '<svg viewBox="0 0 100 44"><path d="M4 12h92q-4 28-46 30T4 12Z" fill="#6fd0ec"/><path d="M6 13a44 18 0 0 0 88 0" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/></svg>';
const AZULEJOS = (l, a) => `<svg viewBox="0 0 ${l} ${a}"><defs><clipPath id="p"><rect x="13" y="11" width="${l - 26}" height="${a - 26}" rx="${a * .36}"/></clipPath></defs><rect y="6" width="${l}" height="${a - 6}" rx="${a * .44}" fill="#d5c39d"/><rect width="${l}" height="${a - 6}" rx="${a * .44}" fill="#fffaf0"/>
    <g clip-path="url(#p)"><rect width="${l}" height="${a}" fill="#6fd0ec"/><path d="M0 0h${l}v26H0Z" fill="#3fa9d0"/><g stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".7">${Array.from({ length: 11 }, (_, i) => `<path d="M${22 + i * 97 % (l - 60)} ${44 + i * 37 % (a - 66)}q8-7 16 0t16 0"/>`).join('')}</g></g><path d="M${l - 74} 30V4q0-8 8-8M${l - 44} 30V4q0-8 8-8M${l - 74} 14h30" stroke="#8fa0b8" stroke-width="6" stroke-linecap="round" fill="none"/></svg>`;
const GUARDASOL = '<svg viewBox="0 0 130 160"><ellipse cx="65" cy="152" rx="22" ry="7" fill="#c9b78f"/><path d="M65 20v130" stroke="#b57a48" stroke-width="7" stroke-linecap="round"/><path d="M4 62Q10 6 65 6t61 56q-10-9-20.300 0-10-9-20.300 0-10-9-20.400 0-10-9-20.400 0-10-9-20.300 0-10-9-20.300 0Z" fill="#ef5da0"/><path d="M24.300 62Q32 14 65 6 48 30 44.600 62q-10-9-20.300 0ZM65 6q17 24 20.400 56-10-9-20.400 0ZM65 6q33 8 40.700 56-10-9-20.300 0" fill="#fff"/><path d="M65 6q17 24 20.400 56-10-9-20.400 0Z" fill="#ef5da0"/><path d="M65 62V6q-17 24-20.400 56 10-9 20.400 0Z" fill="#ffd34d"/><circle cx="65" cy="6" r="5" fill="#ffd34d"/></svg>';
const ESPREGUICADEIRA = '<svg viewBox="0 0 96 92"><path d="M16 88V60M80 88V60" stroke="#8a5a34" stroke-width="7" stroke-linecap="round"/><rect x="8" y="4" width="80" height="62" rx="12" fill="#c98d59"/><rect x="14" y="8" width="68" height="54" rx="9" fill="#5db3e4"/><path d="M26 8v54M48 8v54M70 8v54" stroke="#fff" stroke-width="9"/><rect x="4" y="54" width="88" height="22" rx="10" fill="#4a9fd4"/><path d="M22 54v22M48 54v22M74 54v22" stroke="#fff" stroke-width="9"/></svg>';
const CADEIRA_SALVA = `<svg viewBox="0 0 96 170"><path d="M20 166 30 62M76 166 66 62M24 138h48M27 108h42" stroke="#fffaf0" stroke-width="8" stroke-linecap="round"/><rect x="18" y="56" width="60" height="14" rx="5" fill="#c9484c"/><rect x="22" y="12" width="52" height="48" rx="9" fill="#e94b4b"/><svg x="30" y="16" width="36" height="36" viewBox="0 0 32 32">${FIG_CASA.boia}</svg></svg>`;
const CABINE = `<svg viewBox="0 0 170 176"><path d="M0 22 85 0l85 22v12H0Z" fill="#e94b4b"/><rect x="6" y="30" width="158" height="146" fill="#fffaf0"/>${[[14, '#5db3e4', 'maio'], [90, '#58b880', 'short']].map(([x, c, f]) => `<rect x="${x}" y="46" width="66" height="130" rx="6" fill="${c}"/><path d="M${x + 16.500} 46v130M${x + 33} 46v130M${x + 49.500} 46v130" stroke="#000" stroke-width="2" opacity=".12"/><circle cx="${x + 33}" cy="84" r="21" fill="#fff"/><svg x="${x + 19}" y="70" width="28" height="28" viewBox="0 0 32 32">${FIG_CASA[f]}</svg><circle cx="${x + 57}" cy="122" r="4.500" fill="#ffd34d"/>`).join('')}</svg>`;
const DUCHA = '<svg viewBox="0 0 92 176"><rect y="6" width="92" height="166" rx="10" fill="#b9e6ee"/><path d="M0 40h92M0 74h92M0 108h92M0 142h92M23 6v166M46 6v166M69 6v166" stroke="#fff" stroke-width="3"/><path d="M46 100V24q0-10 10-10h6" stroke="#8fa0b8" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M30 34q0-12 16-12t16 12Z" fill="#6b7690"/><circle cx="46" cy="106" r="10" fill="#c3cddd"/><path d="M38 106h16M46 98v16" stroke="#6b7690" stroke-width="4" stroke-linecap="round"/><rect x="6" y="164" width="80" height="12" rx="5" fill="#8fa0b8"/></svg>';
const QUIOSQUE = `<svg viewBox="0 0 184 196"><path d="M22 60v90M162 60v90" stroke="#b57a48" stroke-width="10"/><rect x="26" y="62" width="132" height="74" fill="#fff0c4"/><svg x="34" y="72" width="44" height="44" viewBox="0 0 32 32">${FIG_CASA.raspadinha}</svg><svg x="72" y="68" width="48" height="48" viewBox="0 0 32 32">${FIG_CASA.sorvete}</svg><svg x="112" y="74" width="40" height="40" viewBox="0 0 32 32">${FIG_CASA.cocoverde}</svg>
    <rect x="8" y="124" width="168" height="70" rx="8" fill="#c98d59"/><path d="M8 146h168M8 170h168" stroke="#a96d3c" stroke-width="4"/><rect y="116" width="184" height="16" rx="7" fill="#fffaf0"/><path d="M2 66 24 8h136l22 58Z" fill="#d9a54a"/><path d="M2 66q11 14 22.500 0 11 14 22.500 0 11 14 22.500 0 11 14 22.500 0 11 14 22.500 0 11 14 22.500 0 11 14 22.500 0 11 14 22.500 0L160 8H24Z" fill="#eec069"/><path d="m46 14-14 44M78 14l-6 44M108 14l6 44M138 14l14 44" stroke="#c98d32" stroke-width="4" stroke-linecap="round"/></svg>`;

// O toboágua, em 350 x 430: a escada tem `n` degraus, e a descida é uma curva que as pessoas seguem.
const DESCIDA = [[[166, 112], [236, 112], [330, 122], [322, 178]], [[322, 178], [314, 232], [196, 218], [194, 274]], [[194, 274], [192, 322], [238, 344], [282, 380]]];
const naDescida = t => { const i = Math.min(2, t * 3 | 0), u = t * 3 - i, v = 1 - u, [a, b, c, d] = DESCIDA[i], q = n => v * v * v * a[n] + 3 * v * v * u * b[n] + 3 * v * u * u * c[n] + u * u * u * d[n]; return [q(0), q(1)]; };
const degrau = (i, n) => [18 + (i - .5) * 92 / n, 410 - i * 300 / n]; // onde se pisa: o meio do degrau
function svgToboagua(n = 8) {
  const curva = 'M150 112H166' + DESCIDA.map(([, b, c, d]) => `C${b} ${c} ${d}`).join(''), esc = Array.from({ length: n }, (_, i) => `V${degrau(i + 1, n)[1]}H${18 + (i + 1) * 92 / n}`).join('');
  return `<svg viewBox="0 0 350 430"><path d="M206 268V410M318 190V350M252 130V240" stroke="#ffd34d" stroke-width="11" stroke-linecap="round"/><ellipse cx="282" cy="396" rx="68" ry="31" fill="#d5c39d"/><ellipse cx="282" cy="392" rx="68" ry="31" fill="#fffaf0"/><ellipse cx="282" cy="393" rx="57" ry="23" fill="#6fd0ec"/>
    <path d="M112 112h56v302h-56Z" fill="#5db3e4"/><path d="M140 112v302" stroke="#4a9fd4" stroke-width="28"/><circle cx="140" cy="180" r="19" fill="#fff"/><svg x="126" y="166" width="28" height="28" viewBox="0 0 32 32">${FIG_CASA.onda}</svg>
    <path d="M18 414${esc}H114V414Z" fill="#ff9a3d"/>${Array.from({ length: n }, (_, i) => `<path d="M${18 + i * 92 / n} ${degrau(i + 1, n)[1] + 2}h${92 / n}" stroke="#ffd9a8" stroke-width="5"/>`).join('')}
    <rect x="104" y="106" width="70" height="12" rx="5" fill="#e07d22"/><path d="${curva}" stroke="#c43f80" stroke-width="46" fill="none" stroke-linejoin="round"/><path d="${curva}" stroke="#ef5da0" stroke-width="38" fill="none"/><path d="${curva}" stroke="#a5e4f5" stroke-width="22" fill="none"/><path d="${curva}" stroke="#fff" stroke-width="4" stroke-dasharray="26 34" stroke-linecap="round" fill="none" opacity=".9"/></svg>`;
}
const svgSinal = verde => `<svg viewBox="0 0 50 150"><path d="M25 84v62" stroke="#6b7690" stroke-width="8" stroke-linecap="round"/><rect width="50" height="88" rx="14" fill="#4b4f63"/><circle cx="25" cy="25" r="16" fill="${verde ? '#7c5058' : '#ff5a4d'}"/><circle cx="25" cy="63" r="16" fill="${verde ? '#5fe08a' : '#48705a'}"/>${verde ? '<path d="m17 63 6 7 11-14" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' : '<path d="M17 25h16" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'}</svg>`;

// peças do castelo: [largura, altura, desenho]; o apoio é o meio da borda de baixo
const GRAOS = (l, a) => `<g fill="#c99a4e" opacity=".55">${Array.from({ length: 7 }, (_, i) => `<circle cx="${8 + i * 23 % (l - 14)}" cy="${a * .4 + i * 17 % (a * .5)}" r="1.800"/>`).join('')}</g>`;
const PECAS_CASTELO = {
  torre: [66, 96, `<path d="M4 6h12v10h11V6h12v10h11V6h12v24H4Z" fill="#e9c377"/><path d="M8 28h50l4 68H4Z" fill="#dcb060"/><path d="M8 28h14l-3 68H4Z" fill="#efcf8c"/><path d="M27 62V52a6 6 0 0 1 12 0v10Z" fill="#8a5a34"/>${GRAOS(66, 96)}`],
  ponta: [66, 118, `<path d="M33 2 62 48H4Z" fill="#e9b45c"/><path d="M33 2 18 48H4Z" fill="#f3cd86"/><path d="M9 46h48l5 72H4Z" fill="#dcb060"/><path d="M9 46h14l-4 72H4Z" fill="#efcf8c"/><path d="M27 82V72a6 6 0 0 1 12 0v10Z" fill="#8a5a34"/>${GRAOS(66, 118)}`],
  muro: [96, 52, `<path d="M0 4h16v11h16V4h16v11h16V4h16v11h16v37H0Z" fill="#dcb060"/><path d="M0 30h96" stroke="#c99a4e" stroke-width="3"/><path d="M0 4h16v5H0ZM32 4h16v5H32ZM64 4h16v5H64Z" fill="#f3d595"/>${GRAOS(96, 52)}`],
  porta: [72, 74, `<path d="M0 74V34a36 32 0 0 1 72 0v40Z" fill="#dcb060"/><path d="M0 74V34a36 32 0 0 1 14-25v65Z" fill="#efcf8c"/><path d="M18 74V42a18 18 0 0 1 36 0v32Z" fill="#8a5a34"/><path d="M36 25v49" stroke="#6b3f22" stroke-width="3"/><circle cx="43" cy="54" r="3" fill="#ffd34d"/>`],
  bandeira: [50, 58, `<svg width="50" height="58" viewBox="4 2 25 29">${FIG_CASA.bandeira}</svg>`], concha: [38, 38, `<svg width="38" height="38" viewBox="0 0 32 32">${FIG_CASA.concha}</svg>`], estrela: [40, 40, `<svg width="40" height="40" viewBox="0 0 32 32">${FIG_CASA.estrela}</svg>`]
};
const svgPecaCastelo = p => { const [l, a, d] = PECAS_CASTELO[p]; return `<svg viewBox="0 0 ${l} ${a}">${d}</svg>`; };
const CASTELO_NOVO = [['torre', -48, 0], ['torre', 48, 0], ['porta', 0, 4]];
// o castelo dela, do jeito que ela montou, em até 170 x 140
function svgCastelo() {
  const l = (casa().castelo || CASTELO_NOVO).filter(([p]) => PECAS_CASTELO[p]), b = [1e9, 1e9, -1e9, -1e9]; if (!l.length) return svgCasteloDe(CASTELO_NOVO, [-90, -100, 90, 10]);
  for (const [p, x, y] of l) { const [w, a] = PECAS_CASTELO[p]; b[0] = Math.min(b[0], x - w / 2); b[1] = Math.min(b[1], y - a); b[2] = Math.max(b[2], x + w / 2); b[3] = Math.max(b[3], y); }
  return svgCasteloDe(l, b);
}
function svgCasteloDe(l, [x1, y1, x2, y2]) {
  const w = x2 - x1, a = y2 - y1, e = Math.min(1, 170 / w, 140 / a), L = Math.max(60, w * e) + 30, A = a * e + 12;
  return [`<svg viewBox="0 0 ${L} ${A}"><ellipse cx="${L / 2}" cy="${A - 9}" rx="${L / 2}" ry="9" fill="#e4c67e"/><g transform="translate(${L / 2} ${A - 8}) scale(${e}) translate(${-(x1 + x2) / 2} ${-y2})">${[...l].sort((a, b) => a[2] - b[2]).map(([p, x, y]) => { const [w, a, d] = PECAS_CASTELO[p]; return `<g transform="translate(${x - w / 2} ${y - a})">${d}</g>`; }).join('')}</g></svg>`, L, A, 30];
}

// ---------- na água ----------
// de boia, da cintura para cima; o adulto fica em pé na água. Devolve a função que desfaz
async function naAgua(j, g) {
  if (!g.pernas) return () => {};
  const b = CORPO[g.p.t], l = g.largo * (g.p.t === 'adulto' ? 1.200 : 1.550); g.pernas.forEach(p => p.setVisible(false)); g.cintura = (b.pe - b.tronco[1]) * g.k;
  const i = j.poe(await j.imagem(g.p.t === 'adulto' ? ESPUMA_FRENTE : BOIA_FRENTE, l, l * .44), 0, -g.cintura - 3).setOrigin(.5, .25);
  if (!j.vivo || !g.c.active) { i.destroy(); return () => {}; } g.c.add(i); return () => { i.destroy(); g.pernas.forEach(p => p.setVisible(true)); };
}
const noTobo = (o, x, y) => { const p = o.i.getTopLeft(), e = o.i.displayWidth / 350; return [p.x + x * e, p.y + y * e]; };

MUNDO.parque = {
  nome: 'Parque', imagem: 'parque', medidas: MEDIDAS_PARQUE, comodos: COMODOS_PARQUE, base: BASE_PARQUE, atividades: ATIVIDADES_PARQUE, lembretes: {},
  aqui: 'No parque', volta: 'Voltar para o parque',
  proxima: () => prontaParaAgua() ? null : ['preparar', 'Prepare-se para a piscina', 'parque/prepare'],
  falas: ['oi', 'prepare', 'protetor', 'espalhe', 'colete', 'agua', 'adulto', 'patinhos', 'degraus', 'sinal', 'pode', 'castelo', 'quem'].map(f => 'parque/' + f).concat('casa/nome', 'casa/sozinha'),
  // roupa de piscina: camiseta, bermuda e pé descalço; as crianças usam colete, e ela, depois de se preparar
  traje: p => p.t === 'bicho' ? p : { ...p, baixo: p.baixo === 'calca' ? 'short' : p.baixo, descalco: true, colete: p.t === 'crianca' && (p !== euDaCasa() || prontaParaAgua()) },
  naFrente: o => o.tipo === 'toboagua' ? { x: noTobo(o, 0, 0)[0] - 6, y: o.y + 6 } : o.tipo === 'ducha' ? { x: o.x, y: o.y + 6 } : null,
  vida: {
    sempre: ['nada:piscina', 'nada:piscina', 'desce:toboagua', 'desce:toboagua', 'perto:quiosque:sorvete', 'perto:quiosque:raspadinha', 'perto:castelo:balde', 'perto:castelo:concha', 'perto:ducha:gota', 'senta:espreguicadeira:suco', 'chao:bola:balde', 'visita', 'passeia'],
    adulto: ['nada:piscina', 'senta:espreguicadeira:livroazul', 'senta:espreguicadeira:suco', 'perto:quiosque:cocoverde', 'perto:castelo:coracao', 'perto:piscina:coracao', 'perto:ducha:gota', 'visita', 'visita'],
    salvavidas: ['perto:cadeirasalva:boia', 'perto:cadeirasalva:coracao', 'perto:piscina:boia', 'perto:balde:pato']
  },
  desenhos: () => ({
    cabine: [CABINE, 170, 176], ducha: [DUCHA, 92, 176], guardasol: [GUARDASOL, 130, 160], guardasol2: [GUARDASOL, 130, 160], cadeirasalva: [CADEIRA_SALVA, 96, 170, 24], quiosque: [QUIOSQUE, 184, 196, 34],
    ...Object.fromEntries(['espreguicadeira', 'espreguicadeira2', 'espreguicadeira3'].map(m => [m, [ESPREGUICADEIRA, 96, 92, 26]])), ...Object.fromEntries(['palmeira', 'palmeira2', 'palmeira3'].map(m => [m, [figCasa('palmeira'), 170, 170, 10]])),
    piscina: [AZULEJOS(410, 150), 410, 150, 144], toboagua: [svgToboagua(), 290, 356, 40], castelo: svgCastelo(), protetor: [figCasa('protetor'), 46, 46], balde: [figCasa('balde'), 62, 62], bola: [figCasa('bola'), 40, 40], concha: [figCasa('concha'), 32, 32], caranguejo: [figCasa('caranguejo'), 42, 42]
  }),
  // na primeira visita chegam o salva-vidas, que ela pode mudar, e até duas pessoas da casa; ela escolhe quem mais vem
  chega() {
    const c = casa(); if (c.parque) return;
    c.parque = true;
    for (const p of c.gente.filter(p => p.t !== 'bicho' && p !== c.gente[0] && (p.em || ['casa']).includes('casa')).slice(0, 2)) p.em = [...(p.em || ['casa']), 'parque'];
    if (c.gente.length < GENTE_MAX) c.gente.push({ ...pessoaNova('adulto'), id: 'salvavidas', papel: 'Salva-vidas', cabelo: 'bun', corC: '#4a312c', pele: PELES[4], roupa: 'coracao', corR: '#e94b4b', baixo: 'short', corB: '#ffd34d', corT: '#e94b4b', em: ['parque'], pos: { parque: ['piscina', 420, 285] } });
    Vila.salva();
  },
  reage(o, m) {
    const t = o.tipo, { eu, j } = m;
    if ((t === 'piscina' || t === 'toboagua') && !prontaParaAgua()) { m.avisa('Prepare-se para a piscina', 'parque/prepare'); j.espera(1900, () => { if (!eu.anda) m.aoIr('atividade', 'preparar'); }); return true; } // e, na volta, ela está de novo ali
    if (t === 'piscina') { m.comAdulto(o, () => { if (m.nada(o, eu)) { som.agua(); m.sobe('gota', eu.x, eu.y - 60, 4, 20); } }); return true; }
    if (t === 'toboagua') { m.comAdulto(o, () => m.desce(o, eu)); return true; }
    if (t === 'ducha') { m.aperta(o); [0, 500, 1000, 1500].forEach(ms => j.espera(ms, () => { som.agua(); m.sobe('gota', o.x, m.topo(o) + 60, 3, 18); })); j.espera(1900, () => { eu.alegre = m.agora() + 1.500; SOM.pronto(); }); return true; }
    if (t === 'cabine') { // a porta fecha: ninguém vê quem está lá dentro
      if (eu.pose) return true; nota(300, 0, .08, 'triangle', .08); eu.volta = { x: eu.x, y: eu.y }; eu.pose = 'cabine'; eu.c.list.forEach(i => i.setVisible(false)); m.sobe(eu.p.baixo === 'saia' ? 'maio' : 'short', o.x, m.topo(o) + 30, 2, 26);
      j.espera(1700, () => { if (eu.pose !== 'cabine') return; m.levanta(eu); eu.alegre = m.agora() + 1.800; SOM.pronto(); }); return true;
    }
    if (t === 'quiosque') { m.abreRoda(o.x, m.topo(o) + 20, [['sorvete', 'Sorvete'], ['raspadinha', 'Gelinho'], ['cocoverde', 'Coco']].map(([fig, nome]) => ({ fig, nome, faz: async () => { SOM.toca(); await m.naMao(eu, fig, 34); if (j.vivo) j.espera(700, () => { if (eu.mao === fig) m.come(eu); }); } }))); return true; }
    if (t === 'balde') { m.aperta(o); som.pato(); m.sobe('pato', o.x, m.topo(o), 2, 28); return true; }
    if (t === 'caranguejo') { som.pula(); j.move({ targets: o.i, x: o.x + 46, duration: 260, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' }); return true; }
    if (['castelo', 'concha', 'toalhas', 'protetor', 'guardasol', 'palmeira', 'vasinho', 'cadeirasalva'].includes(t)) { m.aperta(o); som.pula(); m.sobe({ concha: 'musica', castelo: 'estrela', protetor: 'sol', guardasol: 'sol', cadeirasalva: 'boia' }[t] || 'coracao', o.x, m.topo(o) + 6, 1, 28); return true; }
    return false;
  }
};

// ---------- protetor, colete e água ----------
async function fazPreparar(j) {
  const k = kit(j, 4), { cena } = j, E = 1.560, eu = { ...euDaCasa(), descalco: true, colete: false }, L = 220 * E, A = 262 * E, dorme = ms => new Promise(ok => j.espera(ms, ok));
  const busto = p => `<svg viewBox="22 0 220 262">${[[-1, 26], [1, -26]].map(([s, g]) => `<g transform="translate(${132 + s * (CORPO.crianca.ombro - 4)} ${CORPO.crianca.tronco[0] + 14}) rotate(${g})">${svgBraco(p)}</g>`).join('')}${svgTronco(p)}${svgCabeca(p)}</svg>`;
  const [semColete, comColete, tCreme] = await Promise.all([j.imagem(busto(eu), L, A), j.imagem(busto({ ...eu, colete: true }), L, A), j.imagem('<svg viewBox="0 0 50 40"><path d="M6 24Q0 8 16 10 24-2 34 8q16 0 12 16-2 14-18 12Q10 40 6 24Z" fill="#fff"/><path d="M14 18q8-7 14-2" stroke="#dfeaf3" stroke-width="4" stroke-linecap="round" fill="none"/></svg>', 46, 37)]); if (!j.vivo) return;
  // tudo em um conjunto só, com o meio do rosto e do corpo em pontos do desenho
  const corpo = cena.add.container(0, 0, [j.poe(semColete)]), ponto = (x, y) => [(x - 132) * E, (y - 131) * E]; k.lugar(corpo, .5, .46, 1, 1).setDepth(5);
  const alvoEm = (x, y, e) => { const [px, py] = ponto(x, y); return { x: [.5, px], y: .46 + py * k.u / j.a, e }; };
  const creme = [[100, 130], [164, 130], [132, 121], [91, 218], [173, 218]].map(([x, y]) => { const [px, py] = ponto(x, y), i = j.poe(tCreme, px, py).setVisible(false); corpo.add(i); return Object.assign(i, { falta: 1 }); });
  const pote = (await k.peca(figCasa('protetor'), 104, 104, .5, .9)).setDepth(20); if (!j.vivo) return;
  k.diz('Passe o protetor solar', 'protetor'); const noRosto = alvoEm(176, 100);
  k.solta(pote, noRosto, async () => {
    for (const [i, c] of creme.entries()) { const s = c.scale; c.setVisible(true).setScale(s * .2); j.move({ targets: c, scale: s, delay: i * 170, duration: 260, ease: 'Back.easeOut', onStart: () => som.pula() }); }
    await dorme(1200); if (!j.vivo) return; k.tira(pote); k.passo(1); espalha();
  }, 130); k.dica(pote, noRosto);
  // esfregar com o dedo faz o creme sumir na pele; tocar também vale
  function espalha() {
    k.diz('Espalhe bem', 'espalhe'); let de = null, falta = creme.length, ultimoSom = 0; const local = p => ({ x: (p.x / j.nitidez - corpo.x) / k.u, y: (p.y / j.nitidez - corpo.y) / k.u });
    const mostra = () => { const c = creme.find(c => c.falta > 0); if (c) k.dica(corpo, { x: [.5, c.x], y: .46 + c.y * k.u / j.a, toca: true }); };
    const passa = (q, quanto) => {
      for (const c of creme) if (c.falta > 0 && Math.hypot(c.x - q.x, c.y - q.y) < 44) {
        c.falta -= quanto; const f = Math.max(0, c.falta); c.setAlpha(.15 + f * .85).setScale((1.500 - f * .5) / j.nitidez); if (performance.now() - ultimoSom > 160) { ultimoSom = performance.now(); nota(420 + (1 - f) * 200, 0, .05, 'sine', .05); }
        if (c.falta > 0) return; j.move({ targets: c, alpha: 0, duration: 200 }); j.brilha(corpo.x + c.x * k.u, corpo.y + c.y * k.u, 30, 5); SOM.toca();
        if (--falta) mostra(); else { cena.input.off('pointerdown', baixo); cena.input.off('pointermove', move); k.semDica(); k.aprendeu(); k.passo(2); j.espera(700, veste); }
      }
    };
    const baixo = p => { acordaSom(); k.semDica(); de = local(p); passa(de, .34); if (falta) mostra(); }, move = p => { if (!p.isDown || !de) return; const q = local(p), d = Math.hypot(q.x - de.x, q.y - de.y); if (d < 5) return; de = q; passa(q, d / 170); };
    cena.input.on('pointerdown', baixo); cena.input.on('pointermove', move); mostra();
  }
  async function veste() {
    const colete = (await k.peca(figCasa('colete'), 118, 118, .5, .9)).setDepth(20); if (!j.vivo) return; k.diz('Agora, vista o colete', 'colete'); const noCorpo = alvoEm(132, 212, .9);
    k.solta(colete, noCorpo, async () => { corpo.list[0].setTexture(comColete); k.tira(colete); [0, 180, 360].forEach(ms => nota(700 + ms, ms / 1000, .05, 'square', .035)); const s = corpo.scale; j.move({ targets: corpo, scale: s * 1.050, duration: 160, yoyo: true }); k.passo(3); await dorme(900); if (j.vivo) bebe(); }, 130); k.dica(colete, noCorpo);
  }
  async function bebe() {
    const garrafa = (await k.peca(GARRAFA, 100, 100, .5, .9)).setDepth(20); if (!j.vivo) return; k.diz('Beba um pouco de água', 'agua'); const naBoca = alvoEm(148, 158, .8);
    k.solta(garrafa, naBoca, async () => {
      j.move({ targets: garrafa, angle: -38, duration: 260 }); for (let i = 0; i < 3; i++) { await dorme(380); if (!j.vivo) return; nota(300 + i * 40, 0, .09, 'sine', .09); }
      await dorme(300); if (!j.vivo) return; await k.leva(garrafa, .5, 1.200); if (!j.vivo) return; casa().protetor = Vila.chaveDia(); Vila.salva(); k.passo(4); k.termina(.5, .4);
    }, 130); k.dica(garrafa, naBoca);
  }
}

// quem vai junto na água: um adulto que ela criou ou o salva-vidas
const adultoDoParque = () => { const l = genteDaqui().filter(p => p.t === 'adulto'); return l.find(p => p.id !== 'salvavidas') || l[0] || casa().gente.find(p => p.id === 'salvavidas') || { ...pessoaNova('adulto'), corR: '#e94b4b' }; };
const trajeDe = p => ({ ...MUNDO.parque.traje(p), colete: p.t === 'crianca' });

// ---------- pescar os patinhos, na ordem ----------
async function fazPatinhos(j) {
  await carregaMoveis(j); if (!j.vivo) return;
  // com a prática vêm mais patinhos e números maiores, até 20
  const sabe = quantoSabe('parque/patinhos'), n = [5, 7, 10, 10, 10][sabe], comeco = sabe < 3 ? 1 : sabe < 4 ? 1 + (Math.random() * 6 | 0) : 11, k = kit(j, n), { cena } = j;
  (await k.peca(`<svg viewBox="0 0 420 70"><path d="M0 0h420v54H0Z" fill="#f4ead6"/><path d="M0 54h420v12H0Z" fill="#fffaf0"/></svg>`, 1400, 96, .5, .1)).setDepth(0); if (!j.vivo) return;
  const quem = [trajeDe(euDaCasa()), trajeDe(adultoDoParque())], g = []; for (const p of quem) { const q = await poePessoa(j, p, 1.050); if (!j.vivo) return; await naAgua(j, q); if (!j.vivo) return; g.push(q); }
  g.forEach((q, i) => { k.lugar(q.c, [.5, i ? 58 : -50], .385, 1, 1).setDepth(3); q.vira = i ? -1 : 1; });
  const tOnda = await j.imagem('<svg viewBox="0 0 60 14"><path d="M4 9q13-9 26 0t26 0" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/></svg>', 60, 14); if (!j.vivo) return; const ondas = [];
  for (let i = 0; i < 8; i++) ondas.push(k.lugar(j.poe(tOnda), (i * .29 + .06) % 1, .42 + i * .062).setDepth(1).setAlpha(.55));
  const balde = (await k.peca(figCasa('balde'), 112, 112, .5, .91)).setDepth(30); if (!j.vivo) return;
  const col = n > 7 ? 4 : 3, casas = embaralha(Array.from({ length: n }, (_, i) => i)), patos = [], linhas = Math.ceil(n / col); let foi = 0;
  const tDisco = await j.imagem('<svg viewBox="0 0 34 34"><circle cx="17" cy="17" r="16" fill="#fff"/><circle cx="17" cy="17" r="16" stroke="#e08a1c" stroke-width="2.500" fill="none"/></svg>', 34); if (!j.vivo) return;
  for (let i = 0; i < n; i++) {
    const p = casas[i], l = p / col | 0, nesta = Math.min(col, n - l * col), num = comeco + i, m = poeMovel(j, 'pato', 0, 26, 1.150);
    const o = cena.add.container(0, 0, [j.poe(tOnda, 0, 26).setAlpha(.8), m, j.poe(tDisco, 0, 14), j.escreve(String(num), 0, 14, num > 9 ? 19 : 22)]).setSize(78, 84).setInteractive();
    k.lugar(o, [.5, (p % col - (nesta - 1) / 2) * (col > 3 ? 88 : 112) + (l % 2 ? 10 : -10)], .49 + (l + .5) * .34 / linhas, 1, 1).setDepth(10 + l); patos.push(o); o.fase = i * 1.700;
    o.on('pointerup', () => {
      if (o.foi || foi >= n) return; acordaSom();
      if (num !== comeco + foi) { som.pato(); fala('contas/n' + num); j.move({ targets: o, angle: { from: -9, to: 9 }, duration: 110, yoyo: true, repeat: 2, onComplete: () => o.setAngle(0) }); return; }
      o.foi = true; k.semDica(); foi++; fala('contas/n' + num); nota(440 + foi * 30, 0, .1, 'sine', .08); o.setDepth(35);
      const q = k.posto(o); Object.assign(q, { x: .5, y: .86, e: .5 }); j.move({ targets: o, x: j.l / 2, duration: 520, ease: 'Sine.easeInOut' }); j.move({ targets: o, y: { from: o.y, to: j.a * .86 }, scale: .5 * k.u, duration: 520, ease: 'Back.easeIn', onComplete: () => { o.setVisible(false); som.pula(); const s = balde.scaleX; j.move({ targets: balde, scaleY: s * .92, duration: 110, yoyo: true }); } });
      k.passo(foi); g[0].alegre = cena.time.now / 1000 + .8; if (foi < n) return vez(); k.aprendeu(); g.forEach(q => { q.alegre = 1e9; }); j.espera(1300, () => k.termina(.5, .4));
    });
  }
  const vez = () => { const o = patos[foi], q = k.posto(o); k.dica(o, { x: q.x, y: q.y, toca: true }); };
  cena.events.on('update', t => { const s = t / 1000; g.forEach(q => { mexePessoa(q, s, j.calmo); if (!j.calmo) q.c.y = k.posto(q.c).y * j.a + Math.sin(s * 1.600 + q.fase) * 3; }); if (j.calmo) return; for (const o of patos) if (!o.foi) o.y = k.posto(o).y * j.a + Math.sin(s * 1.800 + o.fase) * 4; ondas.forEach((o, i) => { o.x = k.posto(o).x * j.l + Math.sin(s * .7 + i) * 9; }); });
  k.diz('Pegue os patinhos na ordem', 'patinhos'); vez();
}

// ---------- subir contando e descer no sinal verde ----------
async function fazToboagua(j) {
  const n = [5, 8, 10, 12, 15][quantoSabe('parque/degraus')], k = kit(j, 3), { cena } = j, dorme = ms => new Promise(ok => j.espera(ms, ok));
  const amiga = genteDaqui().find(p => p !== euDaCasa() && p.t === 'crianca') || { ...pessoaNova(), cabelo: 'shortCurly', corR: '#ffd34d', pele: PELES[3] };
  const [tTobo, tVermelho, tVerde] = await Promise.all([j.imagem(svgToboagua(n), 350, 430), j.imagem(svgSinal(false), 40, 120), j.imagem(svgSinal(true), 40, 120)]); if (!j.vivo) return;
  // tudo em um conjunto só: x e y são pontos do desenho de 350 x 430
  const cont = cena.add.container(0, 0, [j.poe(tTobo)]); k.lugar(cont, .5, .575, 1, 1).setDepth(2);
  const em = (o, x, y) => o.setPosition(x - 175, y - 215), sinal = em(j.poe(tVermelho), 208, 52); cont.add(sinal);
  const g = []; for (const p of [adultoDoParque(), amiga, euDaCasa()]) { const q = await poePessoa(j, trajeDe(p), .74); if (!j.vivo) return; cont.add(q.c); g.push(q); } const [adulto, amigo, eu] = g;
  await naAgua(j, adulto); if (!j.vivo) return; em(adulto.c, 322, 402 + adulto.cintura); em(amigo.c, 158, 108); em(eu.c, 20, 424); cont.bringToTop(eu.c);
  cena.events.on('update', t => g.forEach(q => mexePessoa(q, t / 1000, j.calmo)));
  const senta = q => { q.pose = 'sentada'; q.pernas.forEach(p => { p.setAngle(0); p.scaleY = .62 / j.nitidez; }); }, levanta = q => { q.pose = ''; q.pernas.forEach(p => p.setScale(1 / j.nitidez)); };
  const desce = q => new Promise(ok => { senta(q); q.alegre = 1e9; const v = { t: 0 }; som.pula(); j.move({ targets: v, t: 1, duration: 2300, ease: 'Sine.easeIn', onUpdate: () => { const [x, y] = naDescida(v.t); em(q.c, x, y + 12); }, onComplete: () => { som.agua(); k.bolhas(cont.x + 107 * k.u, cont.y + 165 * k.u, 7); ok(); } }); });
  const ondeFica = (x, y) => ({ x: [.5, x - 175], y: (cont.y + (y - 215) * k.u) / j.a, toca: true });
  let subiu = 0, fase = 'sobe', avisou = 0; const dica = () => { const [x, y] = degrau(Math.min(n, subiu + 1), n); k.dica(eu.c, ondeFica(x, y)); };
  k.diz('Suba contando os degraus', 'degraus'); dica();
  cena.input.on('pointerup', async () => {
    acordaSom();
    if (fase === 'sobe') {
      const [x, y] = degrau(++subiu, n), ultimo = subiu === n; k.semDica(); if (ultimo) fase = ''; j.move({ targets: eu.c, x: x - 175, duration: 230 }); j.move({ targets: eu.c, y: y - 215, duration: 230, ease: 'Back.easeOut' }); eu.fase += .4; nota(330 + subiu * 30, 0, .09, 'sine', .08); fala('contas/n' + subiu);
      const t = j.escreve(String(subiu), 0, 0, 40); t.setPosition(cont.x + (x - 175) * k.u, cont.y + (y - 215 - 118) * k.u).setDepth(50); j.move({ targets: t, alpha: { from: 1, to: 0 }, y: t.y - 30, delay: 500, duration: 700, onComplete: () => t.destroy() });
      if (!ultimo) return dica(); k.aprendeu(); k.passo(1); await dorme(1300); if (!j.vivo) return; espera(); return;
    }
    if (fase === 'espera') { if (performance.now() - avisou > 3500) { avisou = performance.now(); k.diz('Espere o sinal verde', 'sinal', false, true); const s = 1 / j.nitidez; j.move({ targets: sinal, scale: s * 1.150, duration: 160, yoyo: true, repeat: 1, onComplete: () => sinal.setScale(s) }); } return; }
    if (fase === 'pode') {
      fase = ''; k.semDica(); k.aprendeu(); k.diz(''); await new Promise(ok => j.move({ targets: eu.c, x: 160 - 175, duration: 260, onComplete: ok })); await desce(eu); if (!j.vivo) return; levanta(eu); await naAgua(j, eu); if (!j.vivo) return;
      cont.bringToTop(eu.c); em(eu.c, 268, 402 + eu.cintura); adulto.alegre = 1e9; k.passo(3); await dorme(500); if (j.vivo) k.termina(.7, .7);
    }
  });
  async function espera() {
    fase = 'espera'; avisou = performance.now(); k.diz('Espere o sinal verde', 'sinal'); await dorme(1500); if (!j.vivo) return; await desce(amigo); if (!j.vivo) return;
    levanta(amigo); await naAgua(j, amigo); if (!j.vivo) return; em(amigo.c, 262, 402 + amigo.cintura); amigo.alegre = cena.time.now / 1000 + 1; await dorme(900); if (!j.vivo) return;
    // só fica verde com a piscina livre
    await new Promise(ok => j.move({ targets: amigo.c, alpha: 0, x: '-=30', duration: 700, onComplete: ok })); if (!j.vivo) return; sinal.setTexture(tVerde); k.passo(2); SOM.pronto(); fase = 'pode'; k.diz('Sinal verde! Pode descer!', 'pode'); k.dica(eu.c, ondeFica(170, 108));
  }
}

// ---------- montar um castelo do jeito dela ----------
async function fazCastelo(j) {
  const k = kit(j, 1), { cena } = j, MEIO = .52, MAX = 18, nomes = Object.keys(PECAS_CASTELO), tex = {}, postas = []; for (const p of nomes) { const [l, a] = PECAS_CASTELO[p]; tex[p] = await j.imagem(svgPecaCastelo(p), l, a); } if (!j.vivo) return;
  (await k.peca('<svg viewBox="0 0 400 260"><ellipse cx="200" cy="130" rx="200" ry="130" fill="#eccf8f"/></svg>', 420, 210, .5, .6)).setDepth(0); const bandeja = await k.peca('<svg viewBox="0 0 366 92"><rect y="5" width="366" height="87" rx="20" fill="#d9c6a0"/><rect width="366" height="86" rx="20" fill="#fffaf0"/></svg>', 366, 92, .5, .8); if (!j.vivo) return; bandeja.setDepth(200);
  const guarda = () => { casa().castelo = postas.map(o => [o.p, Math.round((o.x - j.l / 2) / k.u), Math.round((o.y - j.a * MEIO) / k.u)]); Vila.salva(); };
  const limpaDica = () => { if (postas.length) k.semDica(); };
  function poe(p, x, y, som1 = true) { // x e y na tela
    const o = j.poe(tex[p]).setOrigin(.5, 1); o.p = p; postas.push(o); const [l, a] = PECAS_CASTELO[p];
    const arruma = () => { const xx = Math.max(l / 2 * k.u, Math.min(j.l - l / 2 * k.u, o.x)), yy = Math.max(j.a * .1 + a * k.u, Math.min(bandeja.y - 48 * k.u, o.y)); k.lugar(o, xx / j.l, yy / j.a); o.setDepth(10 + o.y / 10); };
    o.setPosition(x, y); arruma(); o.setInteractive({ draggable: true });
    o.on('dragstart', () => { acordaSom(); o.setDepth(300); }); o.on('drag', (_, x, y) => o.setPosition(x, y));
    o.on('dragend', () => { if (o.y > bandeja.y - 20 * k.u) { postas.splice(postas.indexOf(o), 1); k.tira(o); som.pula(); } else { arruma(); SOM.toca(); } guarda(); });
    if (som1) { som.pula(); const s = o.scaleX; j.move({ targets: o, scaleY: { from: s * .7, to: s }, duration: 220, ease: 'Back.easeOut' }); } return o;
  }
  for (const [p, x, y] of casa().castelo || []) if (PECAS_CASTELO[p]) poe(p, j.l / 2 + x * k.u, j.a * MEIO + y * k.u, false);
  // tocar na peça põe uma no meio, uma ao lado da outra; arrastar põe onde ela quiser
  const ONDE = [[-70, 60], [70, 60], [0, 64], [-120, 90], [120, 90], [-40, 110], [40, 110], [0, 20]]; let vez = 0, primeira = null;
  for (const [i, p] of nomes.entries()) {
    const [l, a] = PECAS_CASTELO[p], e = Math.min(44 / l, 62 / a, 1), o = j.poe(tex[p]), casa0 = [.5, (i - 3) * 50]; k.lugar(o, casa0, .795, e).setDepth(210); o.setInteractive({ draggable: true }); primeira ||= o; let longe = 0;
    o.on('dragstart', () => { acordaSom(); k.semDica(); longe = 0; o.setDepth(310).setScale(k.u / j.nitidez); });
    o.on('drag', (_, x, y) => { longe = Math.max(longe, Math.hypot(x - k.px(casa0), y - j.a * .795)); o.setPosition(x, y); });
    o.on('dragend', () => {
      const { x, y } = o, cheio = postas.length >= MAX; k.lugar(o, casa0, .795, e).setDepth(210); if (cheio) { SOM.toca(); return aperta(pronto); }
      if (longe < 12) { const [dx, dy] = ONDE[vez++ % ONDE.length]; poe(p, j.l / 2 + dx * k.u, j.a * MEIO + dy * k.u); } else if (y < bandeja.y - 40 * k.u) poe(p, x, y + a / 2 * k.u); else return; limpaDica(); guarda();
    });
  }
  const aperta = b => { const s = b.scale; j.move({ targets: b, scale: s * 1.100, duration: 140, yoyo: true, repeat: 1 }); };
  const botao = async (svg, l, x, faz) => { const b = (await k.peca(svg, l, 56, x, .935)).setDepth(220).setInteractive(); b.on('pointerup', () => { acordaSom(); faz(); }); return b; };
  const pronto = await botao('<svg viewBox="0 0 190 56"><rect width="190" height="56" rx="18" fill="#9c3236"/><rect width="190" height="50" rx="18" fill="#c9484c"/></svg>', 190, [.5, 52], () => {
    if (!postas.length) return k.dica(primeira, { x: .5, y: MEIO }); guarda(); pronto.disableInteractive(); k.aprendeu(); k.passo(1); j.brilha(j.l / 2, j.a * MEIO, 130, 12); k.termina(.5, MEIO);
  }); if (!j.vivo) return;
  k.lugar(j.escreve('Pronto', 0, 0, 24, '#fff'), [.5, 52], .93, 1, 1).setDepth(221);
  // a onda leva tudo, para começar outro
  const onda = await botao(`<svg viewBox="0 0 90 56"><rect width="90" height="56" rx="18" fill="#cdb98d"/><rect width="90" height="50" rx="18" fill="#fffaf0"/><svg x="25" y="5" width="40" height="40" viewBox="0 0 32 32">${FIG_CASA.onda}</svg></svg>`, 90, [.5, -102], async () => {
    if (!postas.length || onda.indo) return; onda.indo = true; som.agua(); const w = j.poe(await j.imagem(figCasa('onda'), 260)).setDepth(320).setPosition(-160 * k.u, j.a * .5).setScale(1.200 * k.u / j.nitidez); if (!j.vivo) return;
    j.move({ targets: w, x: j.l + 170 * k.u, duration: 1500, ease: 'Sine.easeInOut', onUpdate: () => { for (const o of [...postas]) if (o.x < w.x) { postas.splice(postas.indexOf(o), 1); k.tira(o); } }, onComplete: () => { w.destroy(); onda.indo = false; guarda(); } });
  }); if (!j.vivo) return;
  k.diz('Monte o seu castelo de areia', 'castelo'); if (!postas.length) k.dica(primeira, { x: .5, y: MEIO });
}
