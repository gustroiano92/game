// Loja de caixas coloridas, com os alvos nos lugares certos e luz constante (ARQUITETURA 25).
/** @import {Cena, CfgCena, Estado} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { material } from './materiais-falsos.js';
import { MOVEIS, VAGAS, POSTOS_PLANTA, PORTA, PORTA_ESTOQUE, LOJA, PONTOS, FACHADA, janelaDe } from '../contratos/planta.js';
import { PRODUTOS } from '../contratos/produtos.js';
import { paraTres, limita } from '../comum/mat.js';

const CORES = {
  geladeiras: '#2b2d33', gondolaA: '#34363d', gondolaB: '#34363d', gondolaC: '#34363d', paredeDir: '#34363d', vitrine: '#ffcc7a', frios: '#c9ced0', ilha: '#1b1c21', mesa: '#e4e8ea',
  carrinho: '#d9a35e', papelao: '#cf9152', engradados: '#d8182b', caixa1: '#c9ced0', caixa2: '#c9ced0', bracos1: '#c9ced0', bracos2: '#c9ced0', banco: '#26272d', freezer: '#1a74d6', poste: '#17171d',
  pilha: '#cf9152', postesCorrente: '#ffc21a', corrente: '#ffc21a', cestinhas: '#d8182b',
};
const CEU = { comum: '#bcdcf2', quente: '#ffd9ad', chuva: '#b8c4cc' };
const ACESO = ['#2a2f3a', '#8a7440', '#ffd27a', '#ffe9b0'];

/** @param {CfgCena} cfg @returns {Cena} */
export function criaCena({ cena3, alvos }) {
  const raiz = new THREE.Group(), caixa = new THREE.BoxGeometry(1, 1, 1), v = new THREE.Vector3();
  cena3.add(raiz);
  cena3.background = new THREE.Color(CEU.comum);
  const ceu = new THREE.HemisphereLight('#ffffff', '#b9b2a6', 2.6), sol = new THREE.DirectionalLight('#fff3dd', 2.2);
  paraTres(7, -4, 9, sol.position); paraTres(4.5, 8, 0, sol.target.position);
  cena3.add(ceu, sol, sol.target);
  /** @type {Record<string, THREE.Object3D>} */ const nos = {};

  /** Caixa entre x0..x1, z0..z1, y0..y1 da planta. @param {string} cor @param {string} [familia] */
  function bloco(x0, x1, z0, z1, y0, y1, cor, familia = 'solido', pai = raiz) {
    const m = new THREE.Mesh(caixa, material(/** @type {any} */ (familia), { cor }));
    m.scale.set(x1 - x0, y1 - y0, z1 - z0);
    paraTres((x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2, m.position);
    pai.add(m);
    return m;
  }
  /** Parede de face única, como manda o Anexo B: some para quem está atrás. */
  function parede(l, a, x, z, y, giro, cor, familia = 'solido') {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), material(/** @type {any} */ (familia), { cor }));
    paraTres(x, z, y, m.position); m.rotation.y = giro; raiz.add(m);
    return m;
  }

  bloco(-8, 17, -9, -.9, -.12, -.1, '#4d5056');
  bloco(-8, 17, -.9, 0, -.1, -.01, '#a3a39c');
  bloco(0, LOJA.largura, 0, LOJA.fundo, -.1, 0, '#b9bcbb');
  for (let z = 3.2; z < 16; z += 3.2) bloco(0, 9, z - .01, z + .01, 0, .003, '#98a0a2');
  for (const x of [3, 6]) bloco(x - .01, x + .01, 0, 16, 0, .003, '#98a0a2');
  parede(16, LOJA.altura, 0, 8, LOJA.altura / 2, Math.PI / 2, '#e9e6de');
  parede(9, 2.15, 4.5, 16, 1.075, 0, '#e3cfc2');
  parede(9, 1.15, 4.5, 16, 2.725, 0, '#70777b');
  parede(PORTA_ESTOQUE.x1 - PORTA_ESTOQUE.x0, PORTA_ESTOQUE.altura, 1.15, 15.99, PORTA_ESTOQUE.altura / 2, 0, '#f4f6f5');

  for (const nome in MOVEIS) {
    const m = MOVEIS[nome], g = new THREE.Group();
    g.name = 'mv_' + nome; raiz.add(g); nos[nome] = g;
    for (const [x0, x1, z0, z1] of m.caixas || []) bloco(x0, x1, z0, z1, nome === 'corrente' ? .55 : 0, m.altura, CORES[nome], nome === 'vitrine' ? 'aceso' : 'solido', g);
    for (const [x, z, r] of m.discos || []) bloco(x - r * .4, x + r * .4, z - r * .4, z + r * .4, 0, m.altura, CORES[nome], 'solido', g);
  }
  for (let i = 0; i < 10; i++) bloco(.12, .52, 5.3 + i * .72, 5.8 + i * .72, 2.15, 2.37, '#d8182b');
  for (let i = 0; i < 6; i++) bloco(2.12, 2.88, 6.2 + i * .9, 6.7 + i * .9, 1.5, 1.72, '#cf9152');
  for (let i = 0; i < 6; i++) nos['mortadela.' + i] = bloco(7.33 + i * .27, 7.49 + i * .27, 15.24, 15.38, 2.12, 2.5, '#b3243a');
  const portaForno = nos['forno.porta'] = bloco(.7, 1.6, 15.93, 15.97, .3, 1.8, '#c0c6c9');
  nos.quadro = bloco(0, .05, .74, 1.1, 1.25, 1.75, '#6d757a');
  nos.latinha = bloco(2.87, 2.95, 1.19, 1.27, .88, 1.05, '#17171d');
  nos.assadeira = bloco(5.35, 5.75, 14.45, 14.85, 1.22, 1.26, '#d7dcdf');
  bloco(7.85, 8.25, 14.4, 14.8, 1, 1.35, '#d8182b'); bloco(7.48, 7.72, 14.45, 14.75, 1, 1.3, '#f4efe0');
  nos.caderneta = bloco(FACHADA.caderneta[0] - .15, FACHADA.caderneta[0] + .15, FACHADA.caderneta[1] - .15, FACHADA.caderneta[1] + .15, 0, .5, '#a00f1f');
  bloco(FACHADA.livia[0] - .2, FACHADA.livia[0] + .2, FACHADA.livia[1] - .15, FACHADA.livia[1] + .2, 0, .3, '#d8182b');
  nos.letreiro = bloco(3, 6.8, -.05, -.01, 3.35, 3.95, '#d8182b', 'aceso');

  // vãos: 8 unidades de cada produto, na cara do móvel
  /** @type {Record<string, THREE.Mesh[]>} */ const unidades = {};
  const TINTA = { lata: '#c9152b', garrafa: '#0d8a4c', suco: '#f58a1f', arroz: '#f7f2e4', leite: '#1a6fc4', biscoito: '#ffb400', salgadinho: '#6a2fc9', chocolate: '#4a1f12', cafe: '#7a1220', sabao: '#1fa6d9', xampu: '#b24bc9', congelado: '#0b4f8a', ovos: '#b9a58c' };
  const centros = {};
  for (const id in TINTA) {
    const g = VAGAS[id], [l, a] = PRODUTOS[id].tamanho, m = MOVEIS[g.movel].caixas[0], plano = id === 'congelado' || id === 'ovos';
    const x = plano ? g.x : g.rumo < 0 ? m[1] + .02 : m[0] - .02, z = plano ? m[2] + .3 : g.z, y = plano ? MOVEIS[g.movel].altura + a / 2 : 1.02;
    centros[id] = [x, z, y];
    unidades[id] = Array.from({ length: 8 }, (_, i) => {
      const f = (i % 4 - 1.5) * Math.max(.13, l + .02), alto = i > 3 && !plano ? .36 : 0, fundo = i > 3 && plano ? .22 : 0;
      return plano ? bloco(x + f - l / 2, x + f + l / 2, z + fundo - .05, z + fundo + .05, y - a / 2, y + a / 2, TINTA[id], 'produto') : bloco(x - .05, x + .05, z + f - l / 2, z + f + l / 2, y + alto - a / 2, y + alto + a / 2, TINTA[id], 'produto');
    });
  }
  const portas = Array.from({ length: 8 }, (_, i) => {
    const g = new THREE.Group(); paraTres(.76, 5.05 + i * .94, 0, g.position); raiz.add(g);
    const m = new THREE.Mesh(caixa, material('vidro', { cor: '#ddf2ff' })); m.scale.set(.03, 1.75, .86); m.position.set(0, 1.05, -.45); g.add(m);
    nos['geladeira.' + i] = g; return g;
  });
  const chapa = bloco(PORTA.x0, PORTA.x1, -.04, 0, 0, 1, '#8d979c'); nos.porta = chapa;
  const alca = bloco(4.6, 5.2, -.1, -.04, 0, .06, '#ffc21a'); nos['porta.alca'] = alca;
  parede(6.4, 3.6, 4.5, -9.02, 1.8, Math.PI, '#c98f72');   // face única: a câmera da capa fica atrás dele
  const janelas = Array.from({ length: 16 }, (_, i) => { const j = janelaDe(i + 1); const m = parede(.4, .7, j.x, j.z, j.y, Math.PI, '#ffffff', 'aceso'); m.material = m.material.clone(); return m; });
  const presentes = Array.from({ length: 8 }, (_, i) => { const m = bloco(3.5 + i * .3, 3.7 + i * .3, 15.7, 15.9, 0, .25, '#ffc21a'); m.visible = false; return m; });
  const giz = new THREE.Group(); raiz.add(giz); giz.visible = false;
  for (let i = 0; i < 6; i++) bloco(3.4 + i * .5, 3.7 + i * .5, -.07, -.05, .5 + (i % 2) * .4, .8 + (i % 2) * .4, ['#ff82bd', '#a5e3a6', '#ffffff'][i % 3], 'aceso', giz);
  /** @type {Map<number, THREE.Mesh>} */ const chao = new Map();

  // ───────── alvos ─────────
  const poe = (id, tipo, ref, x, z, y, raio, rotulo, vale, aperto) => alvos.poe({ id, tipo, ref, raio, rotulo, vale, aperto, ponto: s => { paraTres(x, z, y, s); } });
  const geral = c => c.modo === 'GERAL', noPosto = p => c => c.modo === 'POSTO' && c.posto === p;
  for (const nome in POSTOS_PLANTA) { const p = POSTOS_PLANTA[nome]; poe('posto:' + nome, 'posto', nome, p.lugar[0], p.lugar[1], 1.1, .5, 'Posto ' + nome, c => geral(c) && c.estado.postos[nome].liberado); }
  for (const id in centros) poe('vao:' + id, 'vao', id, centros[id][0], centros[id][1], centros[id][2], .3, 'Vão vazio: ' + PRODUTOS[id].nome, c => geral(c) && !!c.estado.vaos[id] && c.estado.vaos[id].n === 0, () => 10);
  portas.forEach((_, i) => poe('geladeira:' + i, 'geladeira', i, .8, 5.5 + i * .94, 1, .4, 'Porta de geladeira aberta', c => c.estado.geladeiras[i] && (geral(c) || noPosto('caixa2')(c))));
  poe('forno', 'forno', null, 1.15, 15.95, 1, .5, 'Porta do forno', geral);
  poe('corrente', 'corrente', null, 1.75, .35, .7, .5, 'Corrente do caixa 2', c => geral(c) && c.estado.objetos.corrente === 'presa');
  poe('latinha', 'latinha', null, 2.91, 1.23, .97, .1, 'Latinha da Vitoria', c => noPosto('caixa1')(c) && c.estado.objetos.latinha);
  poe('freezer', 'freezer', null, PONTOS.freezer[0], PONTOS.freezer[1], .95, .5, 'Freezer de sorvetes', c => geral(c) && c.estado.estoque.picoles > 0);
  poe('quadro', 'quadro', null, .05, .92, 1.5, .3, 'Quadro de luz', c => geral(c) && !c.estado.objetos.quadro, () => 20);
  poe('mortadela', 'mortadela', null, 8, 15.3, 2.3, .4, 'Mortadelas penduradas', noPosto('frios'));
  alvos.poe({ id: 'porta.alca', tipo: 'porta', ref: null, raio: .5, rotulo: 'Alça da porta', ponto: s => { s.copy(alca.position); }, vale: c => c.modo === 'CAPA' || c.modo === 'PORTA' || (geral(c) && c.estado.porta.alca) });
  poe('capa:caderneta', 'capa', 'caderneta', FACHADA.caderneta[0], FACHADA.caderneta[1], .5, .25, 'Caderneta dos fregueses', c => c.modo === 'CAPA');
  poe('capa:livia', 'capa', 'livia', FACHADA.livia[0], FACHADA.livia[1], .8, .4, 'Modo da Lívia', c => c.modo === 'CAPA');

  let gesto = -1;
  function abertura(/** @type {Estado} */ e) {
    const topo = PORTA.borda[e.porta.palmos], c = gesto >= 0 && !e.porta.aberta && e.fase === 'ABRIR' ? Math.max(gesto, e.porta.curso) : e.porta.curso;
    return topo * c;
  }

  return {
    quadro(q) {
      const e = q.estado, y = abertura(e), alto = Math.max(.02, PORTA.borda[6] - y);
      chapa.scale.y = alto; chapa.position.y = y + alto / 2; alca.position.y = y + .12;
      for (let i = 0; i < 8; i++) { const alvo = e.geladeiras[i] ? 1.2 : 0; portas[i].rotation.y += (-alvo - portas[i].rotation.y) * limita(q.dt * 10); }
      for (const id in unidades) { const n = e.vaos[id] ? e.vaos[id].n : 8; for (let i = 0; i < 8; i++) unidades[id][i].visible = i < n; }
      nos.corrente.visible = e.objetos.corrente === 'presa'; nos.latinha.visible = e.objetos.latinha;
      const apagao = e.luz.apagao ? .12 : e.luz.piscando && Math.sin(q.t * 40) > 0 ? .4 : 1, noite = 1 - Math.abs(e.x - .5) * .5;
      ceu.intensity = 2.6 * apagao; sol.intensity = 2.2 * noite * (.4 + .6 * y / 2.75);
      sol.color.setRGB(1, .97 - .3 * Math.max(0, e.x - .5), .9 - .8 * Math.max(0, e.x - .5));
      portaForno.material = material(e.postos.padaria && /** @type {any} */ (e.postos.padaria.obra).forno === 'DOURADO' ? 'aceso' : 'solido', { cor: /** @type {any} */ (e.postos.padaria.obra).forno === 'DOURADO' ? '#ffb347' : '#c0c6c9' });
      for (const c of e.chao) if (!chao.has(c.id)) {
        chao.set(c.id, bloco(c.x - c.r, c.x + c.r, c.z - c.r, c.z + c.r, 0, c.tipo === 'poca' ? .01 : .3, c.tipo === 'poca' ? '#6fa8c9' : c.tipo === 'caixas' ? '#cf9152' : '#d8182b'));
        poe('chao:' + c.id, 'chao', c.id, c.x, c.z, .2, .4, c.tipo === 'poca' ? 'Poça' : 'Coisa caída no chão', geral, () => 5);
      }
      for (const [id, m] of chao) if (!e.chao.some(c => c.id === id)) { raiz.remove(m); chao.delete(id); alvos.tira('chao:' + id); }
      if (gesto >= 0 && e.porta.aberta) gesto = -1;
    },
    luzEm(x, z, saida) { saida.fill(.8); for (let i = 9; i < 12; i++) saida[i] = .4; for (let i = 6; i < 9; i++) saida[i] = 1; return saida; },
    noDe: nome => nos[nome] || null,
    pontoDe(nome, s) {
      const m = /^vao\.(\w+)/.exec(nome);
      if (m && centros[m[1]]) return paraTres(centros[m[1]][0], centros[m[1]][1], centros[m[1]][2], s);
      if (PONTOS[nome]) return paraTres(PONTOS[nome][0], PONTOS[nome][1], 0, s);
      if (MOVEIS[nome] && MOVEIS[nome].caixas) { const [a, b, c, d] = MOVEIS[nome].caixas[0]; return paraTres((a + b) / 2, (c + d) / 2, MOVEIS[nome].altura, s); }
      if (nos[nome]) return nos[nome].getWorldPosition(s);
      return s;
    },
    reticula(lista, camera) {
      // versão pobre: some com o móvel que está na linha entre a câmera e o alvo
      for (const nome in MOVEIS) {
        const m = MOVEIS[nome]; if (!m.caixas) continue;
        let tapa = false;
        for (const [x0, x1, z0, z1] of m.caixas) for (const a of lista) for (let k = .1; k < .95 && !tapa; k += .05) {
          v.lerpVectors(camera.position, a, k); tapa = v.x > x0 - .4 && v.x < x1 + .4 && -v.z > z0 && -v.z < z1 && v.y < m.altura;
        }
        nos[nome].visible = !tapa && (nome !== 'corrente' || nos[nome].visible);
      }
    },
    rua: {
      janela(n, nivel) { const m = /** @type {THREE.MeshLambertMaterial} */ (janelas[n - 1].material); m.color.set(ACESO[nivel]); m.emissive.set(ACESO[nivel]); },
      festa() {},
      ceu(ar) { cena3.background = new THREE.Color(CEU[ar] || CEU.comum); },
    },
    presentes(lista) { presentes.forEach((m, i) => { m.visible = lista.includes(i + 1); }); },
    giz(liga) { giz.visible = liga; },
    descarta() { cena3.remove(raiz); },
  };
}
