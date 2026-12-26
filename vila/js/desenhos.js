// Desenhos da vila. Cada construção tem o meio da base em 0,0 e cabe em 150 x 145.
const TRACO = '#33251f';

const FIGURAS = {
  pao: '<path d="M10 48C6 34 18 22 40 22s34 12 30 26c-2 8-12 12-30 12S12 56 10 48Z" fill="#e2a04a"/><path d="M13 51c5 6 14 9 27 9s22-3 27-9c2 8-6 13-27 13s-29-5-27-13Z" fill="#b8742c"/><path d="m26 29 6 13m6-14 6 14m7-12 5 11" stroke="#fff0cf" stroke-width="5" stroke-linecap="round"/>',
  gato: '<path d="M16 14l14 10h20l14-10v32c0 14-10 22-24 22S16 60 16 46Z" fill="#f08a3c"/><path d="M40 24v12M31 25v8m18-8v8" stroke="#b85a18" stroke-width="4" stroke-linecap="round"/><circle cx="30" cy="42" r="4" fill="#33251f"/><circle cx="50" cy="42" r="4" fill="#33251f"/><path d="M36 50h8l-4 5Z" fill="#33251f"/><path d="M40 55c-2 5-8 5-9 1m9-1c2 5 8 5 9 1" stroke="#33251f" stroke-width="2.500" fill="none" stroke-linecap="round"/>',
  flor: '<path d="M40 46v26" stroke="#2f8a4e" stroke-width="6" stroke-linecap="round"/><path d="M40 66c4-10 14-12 20-10-2 8-10 13-20 10Z" fill="#46a866"/><g fill="#ef5da0"><circle cx="40" cy="18" r="11"/><circle cx="55" cy="28" r="11"/><circle cx="50" cy="45" r="11"/><circle cx="30" cy="45" r="11"/><circle cx="25" cy="28" r="11"/></g><circle cx="40" cy="33" r="10" fill="#ffd34d"/>',
  peixe: '<path d="M56 40 74 24v32Z" fill="#1c7fb8"/><path d="M8 40c8-16 22-20 32-20 12 0 20 10 24 20-4 10-12 20-24 20-10 0-24-4-32-20Z" fill="#2fa4dc"/><path d="M36 21c8 10 8 28 0 38" stroke="#bfe9ff" stroke-width="5" fill="none"/><circle cx="22" cy="36" r="4.500" fill="#33251f"/>',
  estrela: '<path d="m40 8 10 21 23 3-17 16 5 23-21-11-21 11 5-23L7 32l23-3Z" fill="#ffc62e" stroke="#e09b00" stroke-width="4" stroke-linejoin="round"/>',
  bola: '<circle cx="40" cy="40" r="29" fill="#e94b4b"/><path d="M40 11c-14 16-14 42 0 58 14-16 14-42 0-58Z" fill="#fff"/><path d="M40 11c-5 16-5 42 0 58 5-16 5-42 0-58Z" fill="#3f7fe0"/>',
  maca: '<path d="M40 24c-10-8-28-3-28 16 0 17 13 31 20 31 4 0 5-2 8-2s4 2 8 2c7 0 20-14 20-31 0-19-18-24-28-16Z" fill="#d93a3a"/><path d="M40 25c0-8 3-13 7-16" stroke="#6b3f22" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M47 16c5-8 13-8 17-6-2 7-10 10-17 6Z" fill="#4aa35a"/>',
  lua: '<path d="M52 66A30 30 0 1 1 46 11a25 25 0 0 0 6 55Z" fill="#7b6fd6"/><path d="m60 22 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#ffc62e"/>'
};
const NOMES_FIGURA = { pao: 'pão', gato: 'gato', flor: 'flor', peixe: 'peixe', estrela: 'estrela', bola: 'bola', maca: 'maçã', lua: 'lua' };
const nomeFigura = k => NOMES_FIGURA[k] || ADESIVOS[k][1].toLowerCase();
const figura = (k, extra = '') => `<svg viewBox="0 0 80 80" fill="none" aria-hidden="true" ${extra}>${FIGURAS[k] || ADESIVOS[k][3]}</svg>`;

const listras = (x0, y, n, l, a, b) => Array.from({ length: n }, (_, i) =>
  `<path d="M${x0 + i * l} ${y}h${l}v18a${l / 2} ${l / 2} 0 0 1-${l} 0Z" fill="${i % 2 ? b : a}"/>`).join('');

const CASAS = {
  casa: `<path d="M38-132h20v40H38Z" fill="#b0553f"/><path d="M-62-82H62V0H-62Z" fill="#fff1d0"/><path d="M36-82h26V0H36Z" fill="#f0dcae"/><path d="M-78-78 0-140 78-78Z" fill="#e8705a"/><path d="M0-140 78-78H46Z" fill="#cf5a47"/><circle cy="-98" r="12" fill="#a9def0" stroke="#fff" stroke-width="5"/>
    <path d="M-15 0v-44a15 15 0 0 1 30 0V0Z" fill="#3f8fe0"/><circle cx="8" cy="-22" r="3" fill="#ffd34d"/><g fill="#a9def0" stroke="#fff" stroke-width="5"><rect x="-51" y="-60" width="26" height="28" rx="4"/><rect x="25" y="-60" width="26" height="28" rx="4"/></g><g fill="#58b880"><circle cx="-46" cy="-6" r="10"/><circle cx="-32" cy="-5" r="8"/><circle cx="34" cy="-5" r="8"/><circle cx="48" cy="-6" r="10"/></g><g fill="#ef5da0"><circle cx="-46" cy="-9" r="3"/><circle cx="48" cy="-9" r="3"/></g>`,
  escola: `<path d="M-84-84H84V0H-84Z" fill="#ffd98a"/><path d="M60-84h24V0H60Z" fill="#eec069"/><path d="M-92-82h184l-12-20H-80Z" fill="#3f8fe0"/><path d="M-34-96H34V0h-68Z" fill="#fff1d0"/><path d="M-44-92 0-134 44-92Z" fill="#e8705a"/><path d="M0-160v28" stroke="#8a5a34" stroke-width="4"/><path d="M2-160h26l-7 8 7 8H2Z" fill="#58b880"/>
    <circle cy="-104" r="13" fill="#fff"/><path d="M0-112v8h6" stroke="#33251f" stroke-width="3.500" stroke-linecap="round" fill="none"/><path d="M-18 0v-46a18 18 0 0 1 36 0V0Z" fill="#c9484c"/><path d="M0 0v-64" stroke="#a5373b" stroke-width="3"/><g fill="#ffd34d"><circle cx="-5" cy="-24" r="2.500"/><circle cx="5" cy="-24" r="2.500"/></g>
    <g fill="#a9def0" stroke="#fff" stroke-width="4"><rect x="-74" y="-64" width="28" height="30" rx="4"/><rect x="46" y="-64" width="28" height="30" rx="4"/></g><g fill="#58b880"><circle cx="-70" cy="-6" r="10"/><circle cx="-54" cy="-5" r="8"/><circle cx="56" cy="-5" r="8"/><circle cx="72" cy="-6" r="10"/></g>`,
  mercado: `<path d="M-70-104h140V0H-70Z" fill="#f7d880"/><path d="M40-104h30V0H40Z" fill="#e6bf5c"/>
    <rect x="-58" y="-142" width="116" height="46" rx="12" fill="#d2595c"/><svg x="-24" y="-146" width="48" height="52" viewBox="0 0 80 80" fill="none">${FIGURAS.pao}</svg>
    <rect x="-60" y="-66" width="68" height="46" rx="5" fill="#a9def0"/><path d="M-60-34h68v9a5 5 0 0 1-5 5h-58a5 5 0 0 1-5-5Z" fill="#c98242"/><g fill="#e2a04a"><ellipse cx="-46" cy="-38" rx="11" ry="7"/><ellipse cx="-26" cy="-38" rx="11" ry="7"/><ellipse cx="-6" cy="-38" rx="11" ry="7"/></g>
    <path d="M20 0v-66h38V0Z" fill="#8f4a2a"/><path d="M26-60h26v32H26Z" fill="#a9def0"/><circle cx="50" cy="-20" r="3" fill="#f7d880"/>
    ${listras(-77, -98, 7, 22, '#fff', '#d2595c')}`,
  shopping: `<path d="M-88-112H88V0H-88Z" fill="#cfdcf2"/><path d="M58-112h30V0H58Z" fill="#b3c4e2"/><path d="M-92-122H92v16H-92Z" fill="#8674cf"/><path d="M-44-122a44 34 0 0 1 88 0Z" fill="#a9def0"/><path d="M-44-122a44 34 0 0 1 88 0M-22-151v29M0-156v34M22-151v29" stroke="#fff" stroke-width="4" fill="none"/>
    <rect x="-78" y="-96" width="46" height="36" rx="5" fill="#ffe3ee"/><path d="M-63-90l8 4 8-4 9 6-5 8-4-2v14h-16v-14l-4 2-5-8Z" fill="#ef5da0"/><rect x="32" y="-96" width="46" height="36" rx="5" fill="#fff0c4"/><circle cx="55" cy="-77" r="9" fill="#c98d59"/><circle cx="47" cy="-86" r="5" fill="#c98d59"/><circle cx="63" cy="-86" r="5" fill="#c98d59"/><circle cx="52" cy="-79" r="1.500" fill="#33251f"/><circle cx="58" cy="-79" r="1.500" fill="#33251f"/>
    <path d="M-28 0v-62a8 8 0 0 1 8-8h40a8 8 0 0 1 8 8V0Z" fill="#fff"/><path d="M-22 0v-64h20V0ZM2 0v-64h20V0Z" fill="#a9def0"/><path d="M-6-32v12M6-32v12" stroke="#6b7690" stroke-width="3" stroke-linecap="round"/><g fill="#a9def0" stroke="#fff" stroke-width="4"><rect x="-78" y="-48" width="42" height="34" rx="4"/><rect x="36" y="-48" width="42" height="34" rx="4"/></g><g fill="#58b880"><circle cx="-76" cy="-6" r="10"/><circle cx="-60" cy="-5" r="8"/><circle cx="60" cy="-5" r="8"/><circle cx="76" cy="-6" r="10"/></g>`,
  parque: `<path d="M-46 0v-104M-12 0v-104" stroke="#ff9a3d" stroke-width="8"/><path d="M-46-20h34M-46-40h34M-46-60h34M-46-80h34" stroke="#ffd9a8" stroke-width="6"/><path d="M-56-108H2" stroke="#e07d22" stroke-width="9" stroke-linecap="round"/><path d="M-29-112v-32" stroke="#8a5a34" stroke-width="5" stroke-linecap="round"/><path d="M-27-144 4-134l-31 11Z" fill="#ffd34d"/>
    <path d="M44-70V-10" stroke="#ffd34d" stroke-width="8"/><path d="M-2-102C50-104 70-84 46-64S0-46 20-22" stroke="#c43f80" stroke-width="28" stroke-linecap="round" fill="none"/><path d="M-2-102C50-104 70-84 46-64S0-46 20-22" stroke="#ef5da0" stroke-width="22" stroke-linecap="round" fill="none"/><path d="M-2-102C50-104 70-84 46-64S0-46 20-22" stroke="#a5e4f5" stroke-width="12" stroke-linecap="round" fill="none"/>
    <path d="M-74-26H76V0H-74Z" fill="#fffaf0"/><path d="M-66-20H68V0H-66Z" fill="#6fd0ec"/><path d="M-54-11q7-7 14 0t14 0m18 0q7-7 14 0t14 0" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/><svg x="42" y="-38" width="30" height="30" viewBox="0 0 32 32"><circle cx="16" cy="16" r="11" stroke="#fff" stroke-width="8"/><circle cx="16" cy="16" r="11" stroke="#e94b4b" stroke-width="8" stroke-dasharray="8.640"/></svg>`,
  padaria: `<path d="M-72-100H72V0H-72Z" fill="#ffe3c2"/><path d="M46-100h26V0H46Z" fill="#f0cda0"/><path d="M-80-98h160l-12-22H-68Z" fill="#8a5a34"/>
    <rect x="-62" y="-66" width="74" height="48" rx="6" fill="#a9def0"/><path d="M-62-34h74v10a6 6 0 0 1-6 6h-62a6 6 0 0 1-6-6Z" fill="#c98242"/><path d="M-50-34q0-16 13-16t13 16Z" fill="#ef5da0"/><circle cx="-37" cy="-52" r="4" fill="#e94b4b"/><g fill="#e2a04a"><ellipse cx="-12" cy="-38" rx="10" ry="6"/><ellipse cx="2" cy="-38" rx="8" ry="5"/></g><path d="M24 0v-64h36V0Z" fill="#8a5a34"/><path d="M30-58h24v30H30Z" fill="#a9def0"/><circle cx="53" cy="-18" r="3" fill="#ffd34d"/>
    ${listras(-77, -98, 7, 22, '#fff', '#e08a3c')}
    <g transform="translate(0 16) scale(.82)"><circle cy="-128" r="28" fill="#fffaf0"/><circle cy="-128" r="28" stroke="#c98d59" stroke-width="5" fill="none"/><path d="M-17-126q0-13 17-13t17 13q0 6-5 7v7h-24v-7q-5-1-5-7Z" fill="#e2a04a"/><path d="M-6-130v8M4-130v8" stroke="#b8742c" stroke-width="3" stroke-linecap="round"/></g>`,
  pares: `<path d="M-64-92H64V0H-64Z" fill="#93a2e6"/><path d="M38-92h26V0H38Z" fill="#7a8ad4"/>
    <path d="M-78-88 0-144 78-88Z" fill="#55619f"/><path d="M0-144 78-88H44Z" fill="#475289"/>
    <g transform="translate(-34 -52)"><rect x="-20" y="-28" width="40" height="52" rx="7" fill="#fff"/><svg x="-17" y="-20" width="34" height="34" viewBox="0 0 80 80" fill="none">${FIGURAS.estrela}</svg></g>
    <g transform="translate(34 -52)"><rect x="-20" y="-28" width="40" height="52" rx="7" fill="#fff"/><svg x="-17" y="-20" width="34" height="34" viewBox="0 0 80 80" fill="none">${FIGURAS.estrela}</svg></g>
    <path d="M-12 0v-26a12 12 0 0 1 24 0V0Z" fill="#f7d880"/>`,
  pintar: `<path d="M36-150 48-128V-60H24v-68Z" fill="#ffd34d"/><path d="m36-150 12 22H24Z" fill="#ffe9c7"/><path d="m36-150 5 9H31Z" fill="#e94b4b"/>
    <path d="M-64-88H64V0H-64Z" fill="#f3ab9b"/><path d="M38-88h26V0H38Z" fill="#e2917f"/>
    <path d="M-76-84c4-26 30-34 76-34s72 8 76 34Z" fill="#b9607a"/>
    <path d="M-54-40c0-20 18-32 38-32 18 0 28 10 28 20 0 9-8 9-13 9-6 0-7 6-3 10 5 6 0 15-13 15-20 0-37-6-37-22Z" fill="#fff1dc"/><circle cx="-38" cy="-46" r="6" fill="#e94b4b"/><circle cx="-24" cy="-60" r="6" fill="#ffc62e"/><circle cx="-6" cy="-60" r="6" fill="#4aa35a"/><circle cx="-34" cy="-30" r="6" fill="#3f8fe0"/>
    <path d="M24 0v-36a14 14 0 0 1 28 0V0Z" fill="#7a3350"/><circle cx="46" cy="-16" r="2.500" fill="#ffd34d"/>`,
  jardim: `<path d="M-72 0v-70a72 72 0 0 1 144 0V0h-16v-68a56 56 0 0 0-112 0V0Z" fill="#fff"/><path d="M-56 0v-68a56 56 0 0 1 112 0V0Z" fill="#bfeee0"/>
    <path d="M-56-24c20-16 40-8 56-2s36 6 56-4V0H-56Z" fill="#58b880"/>
    <path d="M0-4v-44" stroke="#2f8a4e" stroke-width="7" stroke-linecap="round"/><path d="M0-14c6-14 20-16 28-13-3 12-14 18-28 13Zm0-6c-6-12-18-14-26-11 3 11 13 16 26 11Z" fill="#2f8a4e"/>
    <g fill="#f27db4"><circle cy="-94" r="15"/><circle cx="19" cy="-80" r="15"/><circle cx="12" cy="-58" r="15"/><circle cx="-12" cy="-58" r="15"/><circle cx="-19" cy="-80" r="15"/></g><circle cy="-74" r="14" fill="#ffd34d"/>
    <g fill="#2f8a4e"><circle cx="-64" cy="-60" r="9"/><circle cx="-56" cy="-92" r="10"/><circle cx="-34" cy="-122" r="10"/><circle cx="34" cy="-122" r="10"/><circle cx="56" cy="-92" r="10"/><circle cx="64" cy="-60" r="9"/></g><g fill="#fff"><circle cx="-56" cy="-92" r="4"/><circle cx="34" cy="-122" r="4"/><circle cx="64" cy="-60" r="4"/></g>`
};

// Enfeites: `cena` já vem posicionado na vila; `caixa` é o recorte usado na lojinha e na rua; `rua` diz depois de qual lugar ele fica
const florzinha = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M0 0v-12" stroke="#2f8a4e" stroke-width="3" stroke-linecap="round"/><circle cx="-4" cy="-15" r="4.500" fill="${c}"/><circle cx="4" cy="-15" r="4.500" fill="${c}"/><circle cx="0" cy="-20" r="4.500" fill="${c}"/><circle cx="0" cy="-16" r="3" fill="#ffd34d"/></g>`;
const ENFEITES = [
  { id: 'flores', nome: 'Flores', preco: 5, rua: 1, caixa: '176 292 40 40', cena: [[186, 326, '#ef5da0'], [205, 330, '#fff'], [195, 316, '#ff8a4d'], [8, 318, '#fff'], [24, 326, '#ef5da0'], [370, 322, '#ff8a4d'], [386, 330, '#fff'], [14, 540, '#ff8a4d'], [374, 540, '#ef5da0']].map(f => florzinha(...f)).join('') },
  { id: 'gato', nome: 'Gato', preco: 10, rua: 2, caixa: '168 444 56 60', cena: '<ellipse cx="196" cy="500" rx="20" ry="4" fill="#0002"/><path d="M212 490c14 0 12-18 4-20" stroke="#f08a3c" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M182 500c-2-22 4-30 14-30s18 10 16 30Z" fill="#f08a3c"/><path d="M190 500c0-10 2-16 6-16s6 6 6 16Z" fill="#ffd9b0"/><svg x="174" y="444" width="42" height="42" viewBox="0 0 80 80" fill="none">' + FIGURAS.gato + '</svg>' },
  { id: 'bandeirinhas', nome: 'Bandeirinhas', preco: 15, caixa: '40 92 310 70', cena: '<path d="M-20 104Q90 150 195 112T410 104" stroke="#fff" stroke-width="3" fill="none"/>' + [[12, 116, '#e94b4b'], [50, 125, '#ffc62e'], [88, 129, '#3f8fe0'], [126, 127, '#ef5da0'], [164, 120, '#4aa35a'], [202, 110, '#ffc62e'], [240, 101, '#e94b4b'], [278, 97, '#3f8fe0'], [316, 96, '#ef5da0'], [354, 98, '#ffc62e']].map(([x, y, c]) => `<path d="M${x} ${y}h22v26l-11-8-11 8Z" fill="${c}"/>`).join('') },
  { id: 'pipa', nome: 'Pipa', preco: 15, caixa: '10 10 90 90', cena: '<path d="M52 80c-8 14 8 20 0 34s4 20-6 40" stroke="#fff" stroke-width="2.500" fill="none"/><path d="m54 18 26 28-28 36-24-32Z" fill="#ef5da0"/><path d="m54 18 26 28-52 4Z" fill="#ffc62e"/><path d="m46 94 8 5-8 5Zm16 0-8 5 8 5Z" fill="#3f8fe0"/>' },
  { id: 'cachorro', nome: 'Cachorro', preco: 20, rua: 3, caixa: '164 230 64 62', cena: '<ellipse cx="196" cy="286" rx="24" ry="4" fill="#0002"/><path d="M214 262c10-2 12-10 12-16" stroke="#8a5a34" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M180 256h34c6 0 6 8 6 12v18h-9v-12h-18v12h-9Z" fill="#b57a48"/><rect x="168" y="236" width="34" height="28" rx="13" fill="#c98d59"/><path d="M194 236c10-2 14 6 12 20-8 2-12-6-12-20Z" fill="#8a5a34"/><circle cx="182" cy="248" r="3" fill="#33251f"/><ellipse cx="169" cy="252" rx="5" ry="4" fill="#33251f"/><path d="M186 263h18v5h-18Z" fill="#e94b4b"/>' },
  { id: 'arco', nome: 'Arco-íris', preco: 25, caixa: '20 20 350 180', fundo: true, cena: ['#e94b4b', '#ff9a3d', '#ffd34d', '#58b880', '#3f8fe0', '#7b6fd6'].map((c, i) => `<circle cx="195" cy="205" r="${168 - i * 9}" stroke="${c}" stroke-width="9.500" fill="none"/>`).join('') },
  { id: 'balao', nome: 'Balão', preco: 30, caixa: '182 -12 76 112', cena: '<path d="m204 58 8 20m24-20-8 20" stroke="#8a5a34" stroke-width="2.500"/><path d="M220-8c22 0 34 16 34 32 0 18-18 28-24 40h-20c-6-12-24-22-24-40 0-16 12-32 34-32Z" fill="#e94b4b"/><path d="M220-8c10 0 16 16 16 32 0 18-8 28-10 40h-12c-2-12-10-22-10-40 0-16 6-32 16-32Z" fill="#ffd34d"/><rect x="209" y="78" width="22" height="16" rx="4" fill="#b57a48"/>' },
  { id: 'lago', nome: 'Laguinho', preco: 30, rua: 5, caixa: '150 510 200 62', cena: '<ellipse cx="250" cy="541" rx="92" ry="24" fill="#8ed6ee"/><ellipse cx="250" cy="538" rx="80" ry="18" fill="#b9e9f7"/><path d="M226 534c-2-8 4-12 9-10 4 2 4 6 3 8h20c0 10-6 14-16 14s-15-4-16-12Z" fill="#fff"/><path d="m226 528-8 3 8 2Z" fill="#ff9a3d"/><circle cx="231" cy="528" r="1.800" fill="#33251f"/>' }
];
const CEUS = [
  { id: 'dia', nome: 'Dia', preco: 0, cores: ['#8fcbe6', '#8fc597'] },
  { id: 'tarde', nome: 'Pôr do sol', preco: 20, cores: ['#f0a792', '#93b37a'] },
  { id: 'noite', nome: 'Noite', preco: 20, cores: ['#27316f', '#34705f'] },
  { id: 'inverno', nome: 'Neve', preco: 20, cores: ['#9cc9ea', '#eef6fb'] }
];

// céu e morros: fundo da vila e papel de parede; `atras` entra entre o céu e os morros
const paisagem = (atras = '') => `<g class="astro"><circle class="sol" cx="338" cy="56" r="30"/><path class="lua" d="M348 84A30 30 0 1 1 342 28a25 25 0 0 0 6 56Z"/></g>
    <g class="pontos" fill="#fff">${[[30, 30], [92, 74], [150, 22], [252, 62], [290, 18], [376, 110], [18, 112]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.500"/>`).join('')}</g>
    <g class="nuvens"><path d="M92 62a16 16 0 0 1 30-8 13 13 0 0 1 22 8Z"/><path d="M262 98a12 12 0 0 1 22-6 10 10 0 0 1 18 6Z"/><path d="M-10 104a13 13 0 0 1 24-6 11 11 0 0 1 18 6Z"/></g>
    ${atras}
    <path class="morro3" d="M-900 190Q-300 60 40 165T420 130 1300 190V400H-900Z"/>
    <path class="morro2" d="M-900 230Q-200 130 110 205T500 180 1300 230V500H-900Z"/>
    <path class="chao" d="M-900 262Q100 196 400 226T1300 262V2400H-900Z"/>`;

// o que fica parado atrás da rua; os enfeites com `rua` ficam no chão, entre os lugares, e andam com ela
function cenario() {
  const na = Vila.e.itens;
  const enfeites = fundo => ENFEITES.filter(i => !i.rua && !!i.fundo === fundo && na[i.id]).map(i => i.cena).join('');
  return paisagem(enfeites(true)) + enfeites(false);
}
