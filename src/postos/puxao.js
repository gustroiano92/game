// Puxão (GDD 9.8): em De perto, o que está preso ao corpo estica no dedo, salta com a etiqueta ou volta para o dono.
/** @import {Kit} from './kit.js' */
/** @import {Barramento, Gente, Alvos, Camera, Estado, Preso} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ETIQUETA, PERTENCES, PRODUTOS } from '../contratos/produtos.js';
import { limita } from '../comum/mat.js';
import { reais } from '../comum/util.js';
import { puxa } from '../camera/molas.js';
import { LETRA, criaPoeira, criaTela, estoura } from './kit.js';

const MAX = 4, SAI = .30;

/** @param {{kit:Kit, cena3:THREE.Object3D, barramento:Barramento, gente:Gente, alvos:Alvos, camera:Camera, produtos:ReturnType<import('./produtos.js').criaProdutos>}} cfg */
export function criaPuxao({ kit, cena3, barramento, gente, alvos, camera, produtos }) {
  const grupo = new THREE.Group(); cena3.add(grupo);
  const poeira = criaPoeira(kit, grupo, 32), v = new THREE.Vector3(), w = new THREE.Vector3(), base = new THREE.Vector3(), direita = new THREE.Vector3(), cima = new THREE.Vector3(), frente = new THREE.Vector3();
  /** @type {Estado} */ let estado = null;
  /** @type {{pessoa:string, n:number, item:string, o:THREE.Object3D}|null} */ let preso = null;
  /** @type {(()=>void)[]} */ const ronda = [];
  let segura = false, forca = 0, tx = 0, ty = 0, x0 = 0, y0 = 0, fim = '', t = 0, relogio = 0; const ex = kit.mola(), ey = kit.mola();
  const de = new THREE.Vector3();

  const pessoa = () => { if (!estado) return null; for (const p of estado.pessoas) if (p.id === camera.pessoa) return p; return null; };
  const preso_ = n => { const p = pessoa(); return p && p.presos[n] || null; };
  // o cinturão de alvos acompanha quem está de perto: PERTO tem uma pessoa só
  for (let n = 0; n < MAX; n++) {
    let id = '';
    const atualiza = () => {
      const p = pessoa(), novo = camera.modo === 'PERTO' && p && p.presos[n] ? `preso:${p.id}:${n}` : '';
      if (novo === id) return;
      if (id) alvos.tira(id); id = novo;
      if (id) alvos.poe({ id, tipo: 'preso', ref: n, raio: .07, rotulo: 'O que aparece na roupa', ponto: s => { const o = preso_(n); if (o && p) gente.ponto(p.id, o.lugar, s); }, aperto: () => 5, vale: c => c.modo === 'PERTO' && !!preso_(n) });
    };
    ronda.push(atualiza);
  }

  function pega(/** @type {Preso} */ o, id, n) {
    larga();
    const g = new THREE.Group();
    if (PERTENCES[o.item]) { const q = PERTENCES[o.item], [l, a, p] = q.tamanho; const m = new THREE.Mesh(new RoundedBoxGeometry(l, a, p, 3, Math.min(l, a, p) * .4), kit.material('produto', { cor: q.cores[0], rug: .5 })); m.position.y = a / 2; g.add(m); } else {
      g.add(produtos.faz(o.item));
      const [, a, p] = PRODUTOS[o.item] ? PRODUTOS[o.item].tamanho : [.1, .1, .05], tq = criaTela(140, 90, (c, l, h) => { c.fillStyle = ETIQUETA.cor; c.fillRect(0, 0, l, h); c.fillStyle = ETIQUETA.texto; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = LETRA(PRODUTOS[o.item].preco > 9 ? 44 : 52); c.fillText(reais(PRODUTOS[o.item].preco), l / 2, h * .54, l * .9); });
      tq.mapa.flipY = true; tq.mostra(1);
      const e = new THREE.Mesh(new THREE.PlaneGeometry(ETIQUETA.largura, ETIQUETA.altura), kit.material('solido', { mapa: tq.mapa, rug: .6, dupla: true })); e.position.set(0, a * .82, p / 2 + .006); e.rotation.z = -.08; g.add(e); g.userData.mapa = tq.mapa;
    }
    grupo.add(g); preso = { pessoa: id, n, item: o.item, o: g }; fim = ''; t = 0; ex.x = ey.x = ex.v = ey.v = 0;
  }
  function larga() { if (preso) { grupo.remove(preso.o); if (preso.o.userData.mapa) preso.o.userData.mapa.dispose(); preso = null; } }

  barramento.ouve('gesto', e => {
    if (e.gesto !== 'puxa') return;
    if (e.fase === 'comeca') { const n = Number(e.alvo.split(':')[2]), o = preso_(n); if (o && camera.pessoa) { pega(o, camera.pessoa, n); segura = true; forca = 0; tx = ty = NaN; } } else if (e.fase === 'move') { forca = e.v; if (e.x !== undefined) { if (tx !== tx) { x0 = e.x; y0 = e.y; } tx = e.x; ty = e.y; } } else { segura = false; if (!fim) { fim = 'volta'; t = 0; } }
  });
  barramento.ouve('puxao', e => {
    if (camera.modo !== 'PERTO' || camera.pessoa !== e.id) return;
    if (!preso) { const p = pessoa(), k = p ? p.presos.findIndex(q => q.item === e.item) : -1; if (k >= 0 && p) pega(p.presos[k], p.id, k); else return; }
    fim = e.deu; t = 0; de.copy(preso.o.position);
    if (e.deu === 'certo') poeira.sopra(de, { n: 14, forca: .8, sobe: .9, r: .012, dura: .6, cai: 2.5, cresce: false, cores: [0xffd257, 0xff3e93, 0xfff8ec] });
    else if (e.deu === 'escapou') poeira.sopra(de, { n: 6, forca: .5, sobe: .2, r: .018, dura: .4 });
  });

  return {
    /** A gente esconde o original enquanto este está na mão. */
    get naMao() { return preso; },
    /** @param {Estado} e */
    quadro(e, dt) {
      estado = e; for (const f of ronda) f();
      poeira.quadro(dt);
      if (!preso) return;
      const lugar = preso_(preso.n), m = camera.tres;
      if (camera.modo !== 'PERTO' || camera.pessoa !== preso.pessoa) { larga(); return; }
      if (lugar || !base.x) gente.ponto(preso.pessoa, lugar ? lugar.lugar : 'cinturaF', base);
      m.matrixWorld.extractBasis(direita, cima, frente);
      const longe = base.distanceTo(m.position), mPorPx = 2 * longe * Math.tan(m.fov * Math.PI / 360) / innerHeight;
      // elástico: no começo a roupa segura; perto dos 40 px, cede de uma vez
      const solta = limita(forca), k = fim ? 0 : .35 + .65 * solta * solta;
      const qx = segura && tx === tx ? (tx - x0) * mPorPx * k : 0, qy = segura && ty === ty ? -(ty - y0) * mPorPx * k : 0;
      puxa(ex, qx, segura ? 11 : 4.5, segura ? .7 : .28, dt); puxa(ey, qy, segura ? 11 : 4.5, segura ? .7 : .28, dt);
      v.copy(base).addScaledVector(direita, ex.x).addScaledVector(cima, ey.x).addScaledVector(frente, .05 + .10 * solta);
      const o = preso.o; o.quaternion.copy(m.quaternion); o.rotateZ(-ex.x * 1.6); let e_ = 1 + .18 * solta;
      t += dt;
      if (fim === 'certo') {
        // vem para a tela, dá uma volta e mostra a etiqueta
        w.copy(m.position).addScaledVector(frente, -1.05).addScaledVector(cima, .06); const q = limita(t / SAI); v.lerpVectors(de, w, 1 - Math.pow(1 - q, 3)); o.rotateY((1 - limita(t / .7)) * 7); e_ = .7 + .5 * estoura(q); if (t > 1.35) e_ *= Math.max(.01, 1 - (t - 1.35) / .2);
        if (t > 1.55) { larga(); return; }
      } else if (fim === 'inocente') { const q = limita(t / .5); v.lerpVectors(de, base, q * q * (3 - 2 * q)); if (q >= 1) { larga(); return; } } else if (fim && t > .45) { larga(); return; } else if (segura) o.rotateZ(Math.sin(relogio * 45) * .10 * solta * (forca < 1 ? 1 : 0));
      relogio += dt; o.position.copy(v); o.scale.setScalar(e_);
    },
    descarta() { cena3.remove(grupo); },
  };
}
