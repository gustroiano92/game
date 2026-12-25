// Gente de cápsula com nariz e cor por pessoa (ARQUITETURA 25). Mostra rumo, passo, ação, objeto na mão e coisa presa ao corpo.
/** @import {Gente, CfgGente, Montador, Pessoa, OndeNoCorpo} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { material } from './materiais-falsos.js';
import { ACOES, ELENCO } from '../contratos/nomes.js';
import { CORES_CIMA, CORES_BAIXO, PELES, CORES_CABELO } from '../contratos/fregueses.js';
import { FREGUESES } from '../contratos/fregueses.js';
import { PRODUTOS } from '../contratos/produtos.js';
import { interpola, interpolaRumo, rumoParaY, limita } from '../comum/mat.js';

/** Onde fica cada lugar do corpo, em fração da altura; x = esquerda da pessoa, z = frente. @type {Record<OndeNoCorpo, number[]>} */
const LUGAR = {
  cabeca: [0, .92, 0], peito: [0, .72, .1], maoL: [.17, .47, .08], maoR: [-.17, .47, .08], cinturaF: [.05, .56, .12], cinturaT: [0, .56, -.12],
  bolso: [-.13, .5, .02], bolsa: [.19, .5, .02], balao: [0, 1.14, 0],
};
const PRESOS = { cinturaF: 'cinturaF', cinturaT: 'cinturaT', bolso: 'bolso', bolsa: 'bolsa' };
const SENTADO = ['sentado', 'riSentada', 'sentaEngradado'], BRACOS = ['danca1', 'danca2', 'dancaK1', 'dancaK2', 'acena', 'abreBracos', 'anuncia', 'pegaAlto', 'pula'];

/** Sem corpo de verdade para montar: só cumpre o contrato. @type {(cfg:import('../contratos/tipos.js').CfgMontador)=>Montador} */
export const criaMontador = () => ({ monta: () => null, devolve() {}, aquece() {} });

/** @param {CfgGente} cfg @returns {Gente} */
export function criaGente({ cena3, alvos }) {
  const raiz = new THREE.Group(), feitos = new Map();
  cena3.add(raiz);
  const tronco = new THREE.CapsuleGeometry(.5, 1, 4, 12), bola = new THREE.SphereGeometry(.5, 16, 12), bico = new THREE.ConeGeometry(.5, 1, 8).rotateX(Math.PI / 2), cubo = new THREE.BoxGeometry(1, 1, 1);
  /** @type {Pessoa[]|null} */ let forcada = null;
  let volta = 0;

  function monta(/** @type {Pessoa} */ p) {
    const g = new THREE.Group(), a = p.aparencia, e = ELENCO[p.id];
    const cor = (lista, i, reserva) => { const v = lista && lista[i]; return typeof v === 'string' ? v : v && v.cor || reserva; };
    const blusa = e ? e.blusa : cor(CORES_CIMA, a && a.corCima, '#4A7A96'), pele = e ? e.pele : cor(PELES, a && a.pele, '#E8B08A'), cabelo = e ? e.cabelo[0] : cor(CORES_CABELO, a && a.corCabelo, '#2C170D'), calca = e ? e.calca : cor(CORES_BAIXO, a && a.corBaixo, '#4A7099');
    const peca = (geo, c, x, y, z, sx, sy, sz, familia = 'gente') => { const m = new THREE.Mesh(geo, material(/** @type {any} */ (familia), { cor: c })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; };
    // medidas em fração da altura: o grupo é escalado pela altura da pessoa
    const largo = 1 + (a ? a.largura * .15 : 0);
    peca(tronco, blusa, 0, .63, 0, .25 * largo, .15, .19 * largo);
    peca(bola, pele, 0, .895, 0, .165, .2, .175);
    peca(bola, cabelo, 0, .925, -.02, .185, .17, .175);
    peca(bico, pele, 0, .885, .1, .035, .035, .06);
    const pernas = [-1, 1].map(l => peca(tronco, calca, l * .055, .235, 0, .09, .21, .1));
    const bracos = [-1, 1].map(l => { const ombro = new THREE.Group(); ombro.position.set(l * .14, .76, 0); g.add(ombro); const m = new THREE.Mesh(tronco, material('gente', { cor: pele })); m.scale.set(.05, .13, .05); m.position.y = -.14; ombro.add(m); return ombro; });
    const naMao = [-1, 1].map(l => { const m = new THREE.Mesh(cubo, material('gente', { cor: '#d8182b' })); m.position.set(l * .17, .43, .08); m.visible = false; g.add(m); return m; });
    const presos = [0, 1].map(() => { const m = new THREE.Mesh(cubo, material('gente', { cor: '#7a1220' })), t = new THREE.Mesh(cubo, material('aceso', { cor: '#ffd400' })); t.scale.set(.5, .3, 1.15); t.position.y = .3; m.add(t); m.visible = false; g.add(m); return m; });
    const mancha = new THREE.Mesh(new THREE.CircleGeometry(.17, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .28, depthWrite: false }));
    mancha.position.y = .006; g.add(mancha);
    raiz.add(g);
    const b = { g, pernas, bracos, naMao, presos, p, vez: 0, altura: p.altura };
    const nome = e ? e.nome : p.fregues ? FREGUESES[p.fregues].nome : 'Cliente';
    alvos.poe({
      id: p.id === 'livia' ? 'livia' : 'pessoa:' + p.id, tipo: p.id === 'livia' ? 'livia' : 'pessoa', ref: p.id, raio: .45, rotulo: nome, ponto: s => { ponto(p.id, 'peito', s); },
      vale: c => c.modo === 'GERAL' || c.modo === 'POSTO' || c.modo === 'PERTO', aperto: () => b.p.corpo.postura === 'irritado' ? 4 : b.p.corpo.postura === 'inquieto' ? 2 : 1,
    });
    feitos.set(p.id, b);
    return b;
  }
  function desmonta(id) { const b = feitos.get(id); raiz.remove(b.g); feitos.delete(id); alvos.tira(id === 'livia' ? 'livia' : 'pessoa:' + id); }

  function ponto(id, onde, saida) {
    const b = feitos.get(id);
    if (!b) return saida;
    const l = LUGAR[onde];
    saida.set(l[0], l[1], l[2]);
    return b.g.localToWorld(saida);
  }

  return {
    quadro(q) {
      volta++;
      const lista = forcada || q.estado.pessoas, escala = q.camera.escalaFigura;
      for (const p of lista) {
        const b = feitos.get(p.id) || monta(p), k = q.alfa, a = p.corpo.acao, tt = q.t - p.corpo.desde;
        b.vez = volta; b.p = p;
        const senta = SENTADO.includes(a), abaixa = a === 'pegaBaixo' || a === 'escorrega' ? Math.sin(limita(tt / (p.corpo.dur || 1)) * Math.PI) * .35 : 0;
        b.g.position.set(interpola(p.xa, p.x, k), senta ? -.16 * p.altura : 0, -interpola(p.za, p.z, k));
        b.g.rotation.y = rumoParaY(interpolaRumo(p.rumoa, p.rumo, k)) + (a === 'danca1' || a === 'dancaK1' ? Math.sin(q.t * 6) * .4 : 0);
        b.g.rotation.x = abaixa;
        b.g.scale.setScalar(p.altura * escala);
        b.g.visible = p.visivel > .01;
        const passo = p.vel > .05 ? Math.sin(p.andou * 4.4) * .5 : 0;
        b.pernas[0].rotation.x = senta ? -1.4 : passo; b.pernas[1].rotation.x = senta ? -1.4 : -passo;
        const d = ACOES[a], alto = BRACOS.includes(a) ? -2.7 : d && d.camada !== 'corpo' && a !== 'parado' ? -1 + Math.sin(q.t * 5) * .15 : 0;
        b.bracos[0].rotation.x = alto || -passo; b.bracos[1].rotation.x = p.temCesta ? -.2 : alto * (d && d.camada === 'braco_R' ? 0 : 1) || passo;
        for (let i = 0; i < 2; i++) {
          const o = i ? p.maoL : p.maoR, m = b.naMao[i];
          m.visible = !!o;
          if (o) { const t = PRODUTOS[o] ? PRODUTOS[o].tamanho : o === 'cestinha' ? [.34, .2] : o === 'celular' ? [.07, .13] : [.2, .3]; m.scale.set(t[0] / p.altura, t[1] / p.altura, .1 / p.altura); }
          const s = p.presos[i], n = b.presos[i];
          n.visible = !!s;
          if (s) { const l = LUGAR[/** @type {OndeNoCorpo} */ (PRESOS[s.lugar])]; n.position.set(l[0], l[1] + .03, l[2]); n.scale.set(.07, .1 * s.fora, .035); n.children[0].visible = s.etiqueta; }
        }
      }
      for (const [id, b] of feitos) if (b.vez !== volta) desmonta(id);
    },
    boneco: () => null,
    ponto,
    pessoas(lista) { forcada = lista; },
    descarta() { for (const id of [...feitos.keys()]) desmonta(id); cena3.remove(raiz); },
  };
}
