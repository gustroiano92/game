// Câmera que corta entre os destinos do Anexo B (ARQUITETURA 25). As teclas 1 a 4 e Esc chegam pela entrada.
/** @import {Camera, CfgCamera, Destino} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { GERAL, PERTO, PORTA_ATE_Z, POSTE, VIAGEM, CAMERAS, nomeDaCamera, cameraEm, luzDeGente, quantoDeitado } from '../contratos/cameras.js';
import { paraTres, interpola, limita } from '../comum/mat.js';

const COMANDA = ['GERAL', 'POSTO', 'PERTO', 'PORTA', 'RUA'];

/** Posição e mira que enquadram GERAL.encaixa na menor distância, com a margem de cada lado. */
function calculaGeral(proporcao) {
  const k = quantoDeitado(proporcao), giro = interpola(GERAL.emPe.giro, GERAL.deitado.giro, k), i = interpola(GERAL.emPe.inclinacao, GERAL.deitado.inclinacao, k), campo = GERAL.emPe.campo;
  const f = [-Math.sin(giro) * Math.cos(i), -Math.sin(i), Math.cos(giro) * Math.cos(i)], d = [Math.cos(giro), 0, Math.sin(giro)];
  const c = [f[1] * d[2] - f[2] * d[1], f[2] * d[0] - f[0] * d[2], f[0] * d[1] - f[1] * d[0]].map(v => -v);   // para cima
  const cabe = 1 - 2 * GERAL.margem, tv = Math.tan(campo * Math.PI / 360) * cabe, th = tv * proporcao;
  const em = (p, e) => p[0] * e[0] + p[1] * e[1] + p[2] * e[2];
  // no eixo u: |u - cu| <= (w - cw) * t para todo ponto. Cada par de limites dá o cw máximo e o centro
  const eixo = (e, t) => { let a = -Infinity, b = -Infinity; for (const p of GERAL.encaixa) { const u = em(p, e), w = em(p, f); a = Math.max(a, u - t * w); b = Math.max(b, -u - t * w); } return { fundo: -(a + b) / (2 * t), centro: (a - b) / 2 }; };
  const h = eixo(d, th), v = eixo(c, tv), w = Math.min(h.fundo, v.fundo);
  const p = [0, 1, 2].map(n => d[n] * h.centro + c[n] * v.centro + f[n] * w);
  return { p, m: p.map((x, n) => x + f[n] * 10), campo };
}

/** @param {CfgCamera} cfg @returns {Camera} */
export function criaCamera({ cena, barramento, manda }) {
  const tres = new THREE.PerspectiveCamera(46, 390 / 844, .1, 60), mira = new THREE.Vector3(), v = new THREE.Vector3(), alvos = [new THREE.Vector3()];
  let largura = 390, alto = 844, estado = null, quadro = /** @type {any} */ (null), chegando = false, giro = 0, perto = 0, espiando = 0, replayFeito = null;

  /** @type {Camera} */
  const cam = {
    tres, modo: 'CAPA', posto: null, pessoa: null, viajando: false, chegaEm: 0, luzGente: new THREE.Vector3(0, .5, .8), ocupada: false, escalaFigura: 1,
    vai(d, o = {}) {
      const de = cam.modo;
      cam.modo = d.modo; cam.posto = d.posto || null; cam.pessoa = d.pessoa || null; quadro = d.quadro || null; giro = 0; perto = 0; espiando = 0;
      barramento.emite('cam.partiu', { de, para: d.modo });
      avisa(true); cam.viajando = chegando = true;
      if (o.corta) chega();
    },
    espia(x) { if (cam.modo !== 'POSTO' || espiando === x) return; espiando = x; avisa(false); },
    gira(dx) { giro += dx; },
    aproxima(p) { perto = limita(p); },
    mostraReplay() { cam.vai({ modo: 'POSTE' }, { corta: true }); return new Promise(r => { replayFeito = r; }); },
    calma() {},
    tamanho(l, a) { largura = l; alto = a; tres.aspect = l / a; tres.updateProjectionMatrix(); },
    paraTela(p, s) {
      v.copy(p).applyMatrix4(tres.matrixWorldInverse); s.atras = v.z >= 0;
      v.applyMatrix4(tres.projectionMatrix); s.x = (v.x + 1) / 2 * largura; s.y = (1 - v.y) / 2 * alto;
    },
    quadro(q) {
      estado = q.estado;
      if (chegando) chega();
      aponta(q);
      if (q.replay && replayFeito && q.replay.t >= POSTE.dur) { const f = replayFeito; replayFeito = null; f(); }
    },
  };
  function avisa(viagem) {
    if (COMANDA.includes(cam.modo)) manda({ c: 'camera', modo: /** @type {any} */ (cam.modo), posto: cam.posto, pessoa: cam.pessoa, espia: /** @type {any} */ (espiando), viagem });
  }
  function chega() { chegando = false; cam.viajando = false; avisa(false); barramento.emite('cam.chegou', { modo: cam.modo, posto: cam.posto, pessoa: cam.pessoa }); }

  function aponta(q) {
    let c, lado = 1;
    if (cam.modo === 'GERAL') { c = calculaGeral(tres.aspect); lado = GERAL.ladoLuz; } else if (cam.modo === 'PERTO') {
      const p = estado && estado.pessoas.find(x => x.id === cam.pessoa);
      if (!p) { cam.vai({ modo: 'GERAL' }); return; }
      const x = interpola(p.xa, p.x, q.alfa), z = interpola(p.za, p.z, q.alfa);
      c = { p: [x + Math.sin(giro) * PERTO.dist, PERTO.altura, z - Math.cos(giro) * PERTO.dist], m: [x, PERTO.mira, z], campo: tres.aspect > 1 ? PERTO.campo.deitado : PERTO.campo.emPe };
    } else if (cam.modo === 'POSTE') {
      const p = q.replay && q.replay.pessoas.find(x => x.id === q.replay.quem);
      c = { p: POSTE.p, m: p ? [p.x, 1, p.z] : [5, 1, 9], campo: 46 };
    } else {
      const nome = nomeDaCamera({ modo: cam.modo, posto: cam.posto, quadro }) || 'capa';
      c = cameraEm(nome, tres.aspect); lado = CAMERAS[nome].ladoLuz;
      if (cam.modo === 'PORTA' && estado) c.p[2] = interpola(c.p[2], PORTA_ATE_Z, estado.porta.curso);
    }
    paraTres(c.p[0], c.p[2], c.p[1], tres.position); paraTres(c.m[0], c.m[2], c.m[1], mira);
    tres.lookAt(mira);
    if (espiando) tres.rotateOnWorldAxis(v.set(0, 1, 0), -espiando * VIAGEM.espia * Math.PI / 180);
    tres.fov = c.campo * (1 - perto * VIAGEM.aproxima); tres.updateProjectionMatrix(); tres.updateMatrixWorld();
    cam.escalaFigura = cam.modo === 'GERAL' ? interpola(GERAL.escalaFigura, 1, quantoDeitado(tres.aspect) * .5) : 1;
    const l = luzDeGente(c.p, c.m, lado); paraTres(l[0], l[2], l[1], cam.luzGente);
    if (cam.modo === 'PERTO') { alvos[0].copy(mira); cena.reticula(alvos, tres); } else cena.reticula([], tres);
  }

  // no modo da Lívia quem leva a criança de um jogo ao outro é a câmera
  barramento.ouve('livia.rodada', () => {
    const j = estado && estado.livia && estado.livia.jogo;
    if (j) cam.vai({ modo: 'LIVIA', posto: j === 'pao' ? 'padaria' : j === 'caixa' ? 'caixa1' : null, quadro: j === 'levar' || j === 'cecilia' ? j : null });
  });
  return cam;
}
