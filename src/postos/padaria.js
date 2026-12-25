// Padaria (GDD 6.1): a assadeira inclina com o dedo, os pães rolam, caem com peso e enchem o saquinho, que gira, fecha e vai para a mão.
/** @import {Kit} from './kit.js' */
/** @import {Barramento, Gente, Padaria, Alvos} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { POSTOS_PLANTA } from '../contratos/planta.js';
import { interpola, limita, paraTres, persegue, suave } from '../comum/mat.js';
import { sorteioDeEnfeite } from '../comum/util.js';
import { puxa } from '../camera/molas.js';
import { LETRA, arco, criaPoeira, criaTela, estoura, poeNoMonte } from './kit.js';

const [AX] = POSTOS_PLANTA.padaria.objeto.assadeira;
/** Beiço da assadeira, tampo da tábua e fundo do saquinho, na planta: [x, z, altura]. */
const BEICO = [AX, 14.87, 1.262], TABUA = [5.3, 14.99, .84], SACO = [AX, 15.01, .846];
/** Fileiras de pão: passo entre eles, distância do primeiro ao beiço, colunas. */
const PASSO = .083, PRIMEIRO = .055, COLUNA = .205, CHEIA = 12;
const DEITADA = .07, TOMBA = .55, QUEDA = .22, TAMANHO = 1.06;
/** Apoio dos saquinhos prontos: X do primeiro e passo. */
const PRONTO = [5.2, .178];

/** @param {{kit:Kit, grupo:THREE.Group, barramento:Barramento, gente:Gente, alvos:Alvos, aVista:()=>boolean}} cfg */
export function criaPadaria({ kit, grupo, barramento, gente, alvos, aVista }) {
  const poeira = criaPoeira(kit, grupo), v = new THREE.Vector3(), w = new THREE.Vector3();
  paraTres(TABUA[0], TABUA[1], TABUA[2], kit.peca('tabua', null, grupo).position);
  const rolo = kit.peca('rolo', null, grupo); paraTres(4.98, 14.9, TABUA[2] + .028, rolo.position); rolo.rotation.y = .16;
  paraTres(BEICO[0], BEICO[1], 1.222, kit.peca('apoio', null, grupo).position);

  const bandeja = kit.peca('assadeira', null, grupo); paraTres(BEICO[0], BEICO[1], BEICO[2], bandeja.position); bandeja.rotation.order = 'YXZ';
  const reservas = [0, 1].map(i => { const r = kit.peca('assadeira', null, grupo); r.scale.set(.96, 1, .36); paraTres(5.28, 15.08, TABUA[2] - .345 - i * .24, r.position); return r; });
  const montes = [0, 1, 2].map(i => kit.monte('pao_' + i, 22, grupo)), longe = kit.monte('pao_longe', 24, grupo);
  const acaso = sorteioDeEnfeite(7), jeito = Array.from({ length: 64 }, () => ({ gira: (acaso() - .5) * .5, x: (acaso() - .5) * .016, rola: acaso() * .5 - .25, e: .95 + acaso() * .1 }));

  // o papel tem número à caneta e os pães que faltam, desenhados
  const tela = criaTela(1024, 384, (c, l, a, d) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, l, a);
    c.translate(l / 2, 0); c.scale(-1, 1);                    // quem olha está do lado de dentro do balcão
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const n = d.pedido || d.saco;
    if (n) { c.save(); c.translate(0, d.pedido ? 128 : 190); c.rotate(-.07); c.font = LETRA(d.pedido ? 190 : 230); c.fillStyle = '#1f3fa8'; c.fillText(String(n), 0, 8); c.restore(); }
    if (d.pedido) {
      const porFila = d.pedido > 6 ? Math.ceil(d.pedido / 2) : d.pedido, passo = Math.min(48, 270 / porFila);
      for (let i = 0; i < d.pedido; i++) {
        const x = ((i % porFila) - (Math.min(porFila, d.pedido - (i / porFila | 0) * porFila) - 1) / 2) * passo, y = (d.pedido > 6 ? 262 : 280) + (i / porFila | 0) * 46;
        c.beginPath(); c.ellipse(x, y, passo * .43, 15, -.35, 0, 7); c.lineWidth = 6; c.strokeStyle = '#7a4416'; if (i < d.saco) { c.fillStyle = '#e0913c'; c.fill(); } c.globalAlpha = i < d.saco ? 1 : .55; c.stroke(); c.globalAlpha = 1;
      }
    }
  });
  const papel = kit.material('solido', { porVertice: true, rug: .92, dupla: true, mapa: tela.mapa });
  const saco = kit.peca('saco', { papel }, grupo);
  // cada saquinho do apoio tem o seu número
  const lugares = [0, 1, 2, 3].map(i => {
    const t = criaTela(512, 384, (c, l, a, d) => { c.fillStyle = '#fff'; c.fillRect(0, 0, l, a); c.translate(l / 2, a * .66); c.scale(-1, 1); c.rotate(-.07); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = LETRA(170); c.fillStyle = '#1f3fa8'; c.fillText(String(d.n), 0, 0); });
    const o = kit.peca('saco_pronto', { papel: kit.material('solido', { porVertice: true, rug: .92, dupla: true, mapa: t.mapa }) }, grupo), x = PRONTO[0] - i * PRONTO[1];
    paraTres(x, 15.04, TABUA[2], o.position); o.rotation.y = (i - 1) * .12;
    alvos.poe({ id: 'saquinho:' + i, tipo: 'saquinho', ref: i, raio: .1, rotulo: 'Saquinho pronto', ponto: s => { paraTres(x, 15.04, TABUA[2] + .1, s); }, aperto: () => 4, vale: c => aVista() && c.modo === 'POSTO' && c.posto === 'padaria' && i < /** @type {Padaria} */ (c.estado.postos.padaria.obra).prontos.length });
    return { o, t, cresce: 0, n: 0 };
  });

  // ───── pães na assadeira: duas colunas; cada um sabe sua distância ao beiço ─────
  const paes = /** @type {{col:number, d:number, vel:number, rola:number, id:number}[]} */ ([]);
  const quedas = Array.from({ length: 16 }, () => ({ t: 9, id: 0, x: 0, de: new THREE.Vector3(), para: new THREE.Vector3(), gira: 0, rola: 0 }));
  const tomba = kit.mola(), barriga = kit.mola(), quica = kit.mola(); let vez = 0, proximo = 0, id = 0;
  let dedo = 0, sozinha = 0, desde = 9, cheio = 0, troca = 9;
  /** @type {{t:number, quem:string|null, voltas:number}|null} */ let fecho = null; let nasce = 1, cadencia = .25;

  function enche(n) { while (paes.length < n) { const col = paes.length % 2; paes.push({ col, d: PRIMEIRO + (paes.filter(p => p.col === col).length) * PASSO, vel: 0, rola: 0, id: id++ % 64 }); } paes.length = Math.max(0, n); }
  function solta() {
    let i = paes.findIndex(p => p.col === proximo); if (i < 0) i = 0;
    const q = quedas[vez++ % quedas.length], p = paes[i];
    q.t = 0; q.x = p ? (p.col - .5) * COLUNA : 0; q.id = p ? p.id : id++ % 64; q.rola = p ? p.rola : 0; q.gira = (Math.random() - .5) * 1.6;
    bandeja.updateMatrixWorld(true); q.de.set(q.x, .045, .01).applyMatrix4(bandeja.matrixWorld);
    paraTres(SACO[0] + q.x * .4, SACO[1], SACO[2] + .05 + .12 * limita(cheio / CHEIA), q.para);
    if (p) paes.splice(i, 1);
    proximo = 1 - proximo; cadencia = persegue(cadencia, limita(desde, .06, .4), .1, .1); desde = 0; sozinha = 1;
  }
  /** Caiu dentro: o papel cede e as migalhas pulam. */
  function bate(n) { barriga.v += 5.2; quica.v -= .55; cheio = n; paraTres(SACO[0], SACO[1], SACO[2] + .27, v); poeira.sopra(v, { n: 3, forca: .28, sobe: .5, r: .006, dura: .4, cai: 3, cresce: false, cores: [0xd98a34, 0xf3d59a, 0xb5651d] }); }

  barramento.ouve('gesto', e => { if (e.gesto === 'inclina') { dedo = e.fase === 'comeca' || e.fase === 'move' ? e.v : 0; } });
  barramento.ouve('pao.rolou', () => { if (aVista()) solta(); });
  barramento.ouve('pao.caiu', e => { if (aVista()) bate(e.n); });
  barramento.ouve('pao.assadeira', () => { troca = 0; });
  barramento.ouve('pao.fechou', () => { if (aVista()) fecho = { t: 0, quem: dono, voltas: 1 + Math.min(2, nivelAgora) }; });
  let dono = null, nivelAgora = 0;

  return {
    /** @param {THREE.Vector3} s */
    pega(nome, s) {
      if (nome === 'assadeira') { bandeja.updateMatrixWorld(true); s.set(.225, .02, .3).applyMatrix4(bandeja.matrixWorld); return true; }
      if (nome === 'saquinho') { s.copy(saco.position); s.y += .22; return true; }
      return false;
    },
    /** @param {{assadeira:number, embaixo:number, prontos:number[], pedido:number, saco:number, noAr:number, escrevendo:number|null}} o @param {{cliente:string|null, nivel:number}} p @param {boolean} chegando */
    quadro(o, p, dt, chegando) {
      desde += dt; dono = p.cliente || dono; nivelAgora = p.nivel;
      if (chegando || Math.abs(paes.length - o.assadeira) > 3) enche(o.assadeira);
      else if (paes.length < o.assadeira) enche(o.assadeira); else if (paes.length > o.assadeira + 1 || (paes.length > o.assadeira && desde > .5)) paes.length = o.assadeira;
      // ───── a chapa: o dedo manda direto; a mola só dá o balanço ─────
      sozinha = persegue(sozinha, 0, .3, dt);
      const quer = Math.max(dedo, sozinha > .25 ? .3 + .35 * sozinha : 0);
      puxa(tomba, quer, 6.5, quer ? .62 : .5, dt);
      const cru = Math.max(quer * .55 + tomba.x * .45, tomba.x), ang = DEITADA + TOMBA * Math.max(-.12, cru);
      if (troca < 2) troca += dt;
      // assadeira nova: a vazia desce, a cheia sobe e assenta
      const kt = limita(troca / .5), some = kt < 1 ? Math.abs(1 - 2 * kt) : 1;
      bandeja.rotation.x = -ang; bandeja.rotation.z = Math.sin(desde * 60) * .012 * Math.exp(-desde * 14);
      paraTres(BEICO[0], BEICO[1] + (1 - some) * .1, BEICO[2] - (1 - some) * .34, bandeja.position);
      // ───── pães na chapa ─────
      const forca = Math.max(0, Math.sin(ang) - .11) * 9.8, fila = [0, 0], conta = [0, 0, 0];
      bandeja.updateMatrixWorld(true);
      const rolando = quer > .05, adianta = rolando ? limita(desde / Math.max(.09, cadencia), 0, .95) : 0;
      for (let i = 0; i < paes.length; i++) {
        const b = paes[i], alvo = PRIMEIRO + fila[b.col]++ * PASSO - (rolando ? (b.col === proximo ? adianta : adianta * .5) * PASSO * .62 : 0), antes = b.d;
        if (b.d > alvo) { b.vel = Math.min(b.vel + (forca + .25) * dt, 1.1); b.d = Math.max(alvo, b.d - b.vel * dt - (b.d - alvo) * Math.min(1, dt * 7)); if (b.d === alvo) b.vel *= .2; } else { b.vel = 0; b.d = persegue(b.d, alvo, .04, dt); }
        b.rola += (antes - b.d) / .036;
        const j = jeito[b.id], tipo = b.id % 3;
        v.set((b.col - .5) * COLUNA + j.x, .036 + Math.abs(Math.sin(b.rola)) * .006, b.d).applyMatrix4(bandeja.matrixWorld);
        poeNoMonte(montes[tipo], conta[tipo]++, v.x, v.y, v.z, -ang + b.rola + j.rola, j.gira * .5, 0, TAMANHO * j.e);
      }
      // ───── queda: sai pelo beiço, gira e mergulha na boca do saquinho ─────
      for (const q of quedas) {
        if (q.t >= QUEDA) continue;
        q.t += dt; const k = limita(q.t / QUEDA), tipo = q.id % 3;
        v.lerpVectors(q.de, q.para, k); v.y = interpola(q.de.y, q.para.y, k * k) + .035 * Math.sin(Math.PI * k);
        poeNoMonte(montes[tipo], conta[tipo]++, v.x, v.y, v.z, q.rola + k * 4.4, q.gira * k, q.gira * k * .6, TAMANHO * (1 - .1 * k));
      }
      // ───── saquinho ─────
      const n = o.saco; if (!fecho) cheio = n;
      puxa(barriga, 0, 5, .3, dt); puxa(quica, 0, 5.5, .35, dt);
      let vira = 0, torce = 0, pulo = 0, escala = 1;
      paraTres(SACO[0], SACO[1], SACO[2], saco.position);
      if (fecho) {
        fecho.t += dt; const t = fecho.t, kf = suave(t / .16), kv = limita((t - .20) / .34);
        torce = kf; vira = (1 - Math.pow(1 - limita(t / .34), 3)) * Math.PI * 2 * fecho.voltas; pulo = Math.sin(Math.PI * limita(t / .26)) * .07;
        if (t - dt < .16 && t >= .16) { v.copy(saco.position); v.y += .24; poeira.sopra(v, { n: 6, forca: .45, sobe: .3 }); }
        if (kv > 0) { w.copy(saco.position); if (fecho.quem) gente.ponto(fecho.quem, 'maoR', w); if (w.distanceTo(saco.position) > 3) w.copy(saco.position).setZ(w.z + .8); v.copy(saco.position); w.y -= .2; arco(saco.position, v, w, kv * kv * (3 - 2 * kv), .24); escala = 1 - .3 * kv; }
        if (t >= .56) { fecho = null; nasce = 0; cheio = 0; }
      } else if (nasce < 1) { nasce = Math.min(1, nasce + dt / .3); escala = .3 + .7 * estoura(nasce); pulo = 0; }
      saco.position.y += pulo + quica.x * .4;
      saco.rotation.y = vira; const aperta = limita(barriga.x * .35, -.12, .16); saco.scale.set(escala * (1 + aperta), escala * (1 - aperta * .8), escala * (1 + aperta));
      kit.morfa(saco, 'cheio', limita(cheio / 10) * .95 + aperta); kit.morfa(saco, 'fecha', torce);
      tela.mostra({ pedido: fecho || !o.pedido || !p.cliente ? 0 : o.pedido, saco: cheio });
      // pães que aparecem pela boca do saquinho
      const vistos = fecho || nasce < 1 ? 0 : Math.min(3, cheio);
      for (let i = 0; i < vistos; i++) { const j = jeito[i + 40], tipo = i % 3, y = SACO[2] + .03 + .165 * limita(cheio / 9); paraTres(SACO[0] + (i - 1) * .055, SACO[1] + (i % 2 ? .02 : -.015), y + (i % 2) * .012 + quica.x * .3, v); poeNoMonte(montes[tipo], conta[tipo]++, v.x, v.y, v.z, .5 + j.rola, 1.1 + j.gira * 3, .25 * (i - 1), TAMANHO); }
      for (let i = 0; i < 3; i++) { montes[i].count = conta[i]; montes[i].instanceMatrix.needsUpdate = true; }
      // ───── reserva e apoio ─────
      let l = 0;
      for (let i = 0; i < 2; i++) { const tem = i < o.embaixo; reservas[i].visible = tem; if (tem) for (let b = 0; b < 8; b++) { const r = reservas[i].position; poeNoMonte(longe, l++, r.x + ((b % 4) - 1.5) * .105, r.y + .034, r.z + .05 + (b >> 2) * .085, 0, Math.PI / 2 + jeito[b].gira, 0, 1); } }
      longe.count = l; longe.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 4; i++) {
        const q = lugares[i], num = o.prontos[i] || 0; if (num && !q.n) q.cresce = 0; q.n = num; q.o.visible = num > 0; if (!num) continue;
        q.cresce = Math.min(1, q.cresce + dt / .35); q.t.mostra({ n: num }); q.o.scale.setScalar(.66 * estoura(q.cresce)); q.o.position.y = TABUA[2] + Math.sin(Math.PI * q.cresce) * .05;
      }
      poeira.quadro(dt);
    },
    poeira,
  };
}
