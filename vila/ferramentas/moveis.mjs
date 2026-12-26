// Transforma os modelos 3D em figuras prontas para o Phaser: uma imagem e um arquivo de medidas para cada lugar do mundo.
// O aparelho mais antigo não aguenta 3D ao vivo, então a foto de cada móvel é tirada aqui, uma vez.
//
// Para usar, em uma pasta fora do repositório:
//   npm i three sharp free-tex-packer-core playwright @nice2dev/assets-3d
//   node <repositório>/vila/ferramentas/moveis.mjs <essa pasta> <casa, aberto, escola, mercado, parque, padaria ou shopping>
// Para acrescentar um móvel, ponha uma linha no lugar dele: nome: [modelo, giro em graus, escala].
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const pasta = path.resolve(process.argv[2] || '.'), saida = path.resolve(import.meta.dirname, '../casa');
const pede = createRequire(path.join(pasta, 'x.js'));
const { chromium } = pede('playwright'), sharp = pede('sharp'), { packAsync } = pede('free-tex-packer-core');
const T = 'tiny-treats/', K = 'kaykit-furniture/', R = 'kaykit-restaurant/', Y = 'kenney-furniture/';
const METRO = 96, NITIDEZ = 2, ALTURA = 28; // pixels por metro, telas de alta densidade e graus acima do chão

// lugar: [nome dos arquivos, nome das medidas no código, móveis]
const LUGARES = {
  casa: ['moveis', 'MEDIDAS', {
    cama: [T + 'bed'], beliche: [Y + 'bunk-bed'], criado: [T + 'nightstand'], comoda: [T + 'chest-of-drawers'], espelho: [T + 'bathroom-mirror'], caixa: [R + 'crate', 0, .8],
    abajur: [T + 'bedside-lamp', 0, 1.2], luminaria: [T + 'floor-lamp'], luz: [T + 'table-lamp', 0, 1.2], urso: [T + 'teddy-bear', 0, 1.2], livros: [T + 'book-stack', 0, 1.2], almofada: [T + 'cushion'], pufe: [T + 'pouf', 0, 1.1],
    tapeteamarelo: [T + 'bedroom-rug'], tapeteazul: [T + 'rug-small', 0, 1.3], tapeterosa: [T + 'bath-mat'], tapetexadrez: [T + 'rug-large', 0, .75], tapetelistrado: [K + 'rug-oval-a', 0, .8],
    escrivaninha: [T + 'desk'], cadeira: [T + 'desk-chair'], computador: [T + 'computer'], despertador: [T + 'alarm-clock', 0, 1.2], quadro: [K + 'picture-large-a'], retrato: [K + 'picture-medium'], cortina: [T + 'curtain'],
    banheira: [T + 'bathtub'], pia: [T + 'vanity-unit'], vaso: [T + 'toilet'], papel: [T + 'toilet-roll-holder'], toalhas: [T + 'towel-stack'], prateleira: [T + 'bathroom-shelf'], pato: [T + 'rubber-duck', 0, 1.6], lixeira: [T + 'bathroom-bin'],
    geladeira: [T + 'fridge'], fogao: [T + 'stove'], coifa: [T + 'extractor-hood'], balcao: [T + 'kitchen-drawers'], piacozinha: [T + 'kitchen-sink'], armario: [T + 'wall-cabinet'], panela: [T + 'cooking-pot'], torradeira: [T + 'toaster'], chaleira: [T + 'kettle'],
    mesa: [T + 'kitchen-table', 0, 1.1], cadeiracozinha: [T + 'kitchen-chair'], mesaredonda: [R + 'round-table-cloth-red', 0, .75],
    sofa: [T + 'sofa'], sofalaranja: [T + 'sofa-large', 0, .85], poltrona: [T + 'club-chair'], poltronaclara: [T + 'armchair'], balanco: [T + 'rocking-chair'], mesinha: [T + 'coffee-table', 0, .85], estante: [T + 'bookcase'], estantebaixa: [T + 'low-shelf'], relogio: [T + 'standing-clock', 0, .78], lareira: [T + 'fireplace'], radio: [Y + 'radio', 0, 1.3], mesalado: [T + 'side-table'],
    monstera: [T + 'monstera'], espada: [T + 'snake-plant'], cacto: [T + 'cactus-pot'], iuca: [T + 'yucca'], flores: [T + 'flower-vase', 0, 1.2], jiboia: [T + 'pothos'],
    escorregador: [T + 'slide', 0, .6], areia: [T + 'sandbox', 0, .6],
    prato: [R + 'plate', 0, 1.6], tabua: [R + 'cutting-board', 0, 1.6]
  }],
  // os mesmos móveis, abertos: o quarto valor gira cada porta do modelo, em graus
  aberto: ['aberto', 'MEDIDAS_ABERTO', {
    geladeira: [T + 'fridge', 0, 1, { fridge_door_bottom: [0, 105, 0], fridge_door_top: [0, 105, 0] }], fogao: [T + 'stove', 0, 1, { stove_door: [80, 0, 0] }]
  }],
  escola: ['escola', 'MEDIDAS_ESCOLA', {
    porta: [R + 'door-a', 0, .8], cabide: [Y + 'coat-rack', 0, 1.6], armario: [K + 'cabinet-medium', 0, .9], banco: [T + 'garden-bench', 0, .8], capacho: [T + 'doormat', 0, 1.2], monstera: [T + 'monstera'],
    carteira: [K + 'table', 0, .55], cadeira: [K + 'chair-a', 0, .8], mesaprof: [K + 'desk-large', 0, .7], cadeiraprof: [K + 'desk-chair-a', 0, .8], estante: [T + 'bookcase'], estantebaixa: [T + 'low-shelf'], livros: [K + 'book-set', 0, 1.1], lapis: [K + 'pencil-cup', 0, .8], tapete: [T + 'rug-large', 0, .75],
    escorregador: [T + 'slide', 0, .65], balanco: [T + 'swing', 0, .75], areia: [T + 'sandbox', 0, .7], arvore: [T + 'tree', 0, .95], arvorona: [T + 'tree-large', 0, .95], arbusto: [T + 'bush', 0, 1.2], cerca: [T + 'hedge', 0, .7], piquenique: [T + 'picnic-table', 0, .8], lixeira: [T + 'outdoor-bin', 0, .8]
  }],
  mercado: ['mercado', 'MEDIDAS_MERCADO', {
    porta: [R + 'door-b', 0, .8], capacho: [T + 'doormat', 0, 1.2], monstera: [T + 'monstera'], lixeira: [T + 'outdoor-bin', 0, .8], banco: [T + 'garden-bench', 0, .8],
    caixote: [R + 'crate', 0, .75], gondola: [T + 'bookcase', 0, 1.15], refrigerador: [R + 'fridge-b', 0, .9], bancada: [R + 'prep-table-b-large', 0, .7], esteira: [R + 'prep-table-a-large', 0, .8],
    padaria: [T + 'kitchen-drawers-wide', 0, 1]
  }],
  parque: ['parque', 'MEDIDAS_PARQUE', {
    banco: [T + 'garden-bench', 0, .8], poste: [T + 'lamp-post', 0, .8], arbusto: [T + 'bush', 0, 1.2], cerca: [T + 'hedge', 0, .7], piquenique: [T + 'picnic-table', 0, .8], lixeira: [T + 'outdoor-bin', 0, .8],
    pato: [T + 'rubber-duck', 0, 2.6], toalhas: [T + 'towel-stack', 0, 1.2], vasinho: [T + 'yucca']
  }],
  padaria: ['padaria', 'MEDIDAS_PADARIA', {
    porta: [R + 'door-b', 0, .8], capacho: [T + 'doormat', 0, 1.2], monstera: [T + 'monstera'], lixeira: [T + 'outdoor-bin', 0, .8], gondola: [T + 'bookcase', 0, 1.15], cardapio: [R + 'menu-board', 0, 2.3],
    forno: [R + 'pizza-oven', 0, .75], bancada: [R + 'prep-table-b-large', 0, .8], rolo: [R + 'rolling-pin', 0, .55], piacozinha: [T + 'kitchen-sink'], balcao: [T + 'kitchen-drawers'],
    mesa: [R + 'round-table-cloth-green', 0, .85], flores: [T + 'flower-vase', 0, 1.2], radio: [Y + 'radio', 0, 1.3], mesalado: [T + 'side-table']
  }],
  shopping: ['shopping', 'MEDIDAS_SHOPPING', {
    porta: [R + 'door-a', 0, .8], capacho: [T + 'doormat', 0, 1.2], monstera: [T + 'monstera'], vasinho: [T + 'yucca'], lixeira: [T + 'outdoor-bin', 0, .8], banco: [T + 'garden-bench', 0, .8], gondola: [T + 'bookcase', 0, 1.15],
    caixinha: [T + 'kitchen-drawers'], ursao: [T + 'teddy-bear', 0, 2.6], tapetexadrez: [T + 'rug-large', 0, .75], tapete: [K + 'rug-oval-b', 0, .8], espelho: [T + 'bathroom-mirror', 0, 1.1], pufe: [T + 'pouf', 0, 1.1], poltrona: [T + 'club-chair'],
    mesa: [R + 'round-table-cloth-red', 0, .85]
  }]
};
const [ARQUIVO, NOME, MOVEIS] = LUGARES[process.argv[3] || 'casa'];

const PAGINA = `<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
<script type="module">
import * as T from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), leitor = new GLTFLoader(), e = ${ALTURA} * Math.PI / 180;
window.foto = async (arquivo, giro, escala, portas, ppm) => {
  const cena = new T.Scene(), o = (await leitor.loadAsync(arquivo)).scene; o.rotation.y = giro * Math.PI / 180; o.scale.setScalar(escala); cena.add(o);
  o.traverse(m => { const g = portas[m.name]; if (g) { m.rotation.x += g[0] * Math.PI / 180; m.rotation.y += g[1] * Math.PI / 180; m.rotation.z += g[2] * Math.PI / 180; } });
  cena.add(new T.HemisphereLight(0xffffff, 0xd8c8c0, 2.1)); const sol = new T.DirectionalLight(0xffffff, 1.7); sol.position.set(-2, 4, 3); cena.add(sol);
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, -50, 50); cam.position.set(0, Math.sin(e), Math.cos(e)); cam.lookAt(0, 0, 0);
  cena.updateMatrixWorld(true); cam.updateMatrixWorld(true);
  const real = new T.Box3(), v = new T.Vector3(), b = new T.Box3();
  o.traverse(m => { if (m.isMesh) for (let i = 0; i < m.geometry.attributes.position.count; i++) { v.fromBufferAttribute(m.geometry.attributes.position, i).applyMatrix4(m.matrixWorld); real.expandByPoint(v); b.expandByPoint(v.applyMatrix4(cam.matrixWorldInverse)); } });
  const folga = 2 / ppm; cam.left = b.min.x - folga; cam.right = b.max.x + folga; cam.top = b.max.y + folga; cam.bottom = b.min.y - folga; cam.updateProjectionMatrix();
  const l = Math.round((cam.right - cam.left) * ppm), a = Math.round((cam.top - cam.bottom) * ppm);
  r.setSize(l, a); r.setClearColor(0, 0); r.render(cena, cam);
  // o ponto de apoio é o meio da borda da frente, no chão
  const pe = new T.Vector3((real.min.x + real.max.x) / 2, real.min.y, real.max.z).applyMatrix4(cam.matrixWorldInverse);
  return { url: r.domElement.toDataURL('image/png'), l, a, ox: (pe.x - cam.left) / (cam.right - cam.left), oy: (cam.top - pe.y) / (cam.top - cam.bottom), w: real.max.x - real.min.x, d: (real.max.z - real.min.z) * Math.sin(e) };
};
window.pronta = true;</script>`;

const modelos = path.join(pasta, 'node_modules/@nice2dev/assets-3d/files');
const servidor = createServer((q, s) => {
  const u = decodeURI(q.url.split('?')[0]);
  if (u === '/') return s.writeHead(200, { 'content-type': 'text/html' }).end(PAGINA);
  const f = u.startsWith('/modelos/') ? path.join(modelos, u.slice(9)) : path.join(pasta, u);
  if (!fs.existsSync(f)) return s.writeHead(404).end();
  s.writeHead(200, { 'content-type': f.endsWith('js') ? 'text/javascript' : 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
}).listen(0);
const navegador = await chromium.launch(), p = await navegador.newPage();
await p.goto(`http://localhost:${servidor.address().port}/`); await p.waitForFunction('window.pronta');
const fotos = [], medidas = {};
for (const [nome, [modelo, giro = 0, escala = 1, portas = {}]] of Object.entries(MOVEIS)) {
  const f = await p.evaluate(a => foto(...a), [`/modelos/${modelo}.glb`, giro, escala, portas, METRO * NITIDEZ]);
  fotos.push({ path: nome + '.png', contents: Buffer.from(f.url.split(',')[1], 'base64') });
  medidas[nome] = [f.l / NITIDEZ, f.a / NITIDEZ, +f.ox.toFixed(3), +f.oy.toFixed(3), Math.round(f.w * METRO), Math.round(f.d * METRO)];
}
await navegador.close(); servidor.close();
const pacote = await packAsync(fotos, { textureName: ARQUIVO, width: 2048, height: 2048, fixedSize: false, padding: 2, allowRotation: false, allowTrim: false, removeFileExtension: true, prependFolderName: false, exporter: 'JsonHash' });
if (pacote.filter(f => f.name.endsWith('.png')).length > 1) throw new Error('Não coube em uma imagem só: tire um móvel ou diminua a escala.');
fs.mkdirSync(saida, { recursive: true });
for (const f of pacote) {
  if (f.name.endsWith('.png')) { const i = await sharp(f.buffer).webp({ quality: 86, alphaQuality: 90, effort: 6 }).toFile(path.join(saida, ARQUIVO + '.webp')); console.log(i.width, i.height, i.size); }
  else {
    const quadros = Object.fromEntries(Object.entries(JSON.parse(f.buffer).frames).map(([k, q]) => [k, q.frame]));
    fs.writeFileSync(path.join(saida, ARQUIVO === 'moveis' ? 'moveis.js' : ARQUIVO + '-moveis.js'), `// Feito por ferramentas/moveis.mjs: não edite à mão.\n// nome: [largura, altura, apoio x, apoio y (de 0 a 1), largura e fundo no chão, x, y, l, a na imagem]\nconst ${NOME} = {\n${Object.entries(medidas).map(([k, m]) => `  ${k}: ${JSON.stringify([...m, quadros[k].x, quadros[k].y, quadros[k].w, quadros[k].h])}`).join(',\n')}\n};\n`);
  }
}
