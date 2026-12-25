// Frios (GDD 6.2): o carro vai e vem com o dedo, a fatia nasce no disco, cai no papel e empurra o ponteiro até a marca vermelha.
/** @import {Kit} from './kit.js' */
/** @import {Barramento, Gente, Frios} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { limita, paraTres, persegue, suave } from '../comum/mat.js';
import { sorteioDeEnfeite } from '../comum/util.js';
import { puxa } from '../camera/molas.js';
import { LETRA, arco, criaPoeira, criaTela, estoura, poeNoMonte } from './kit.js';

/** Na planta: [x, z, altura do tampo]. */
const MAQUINA = [7.93, 14.62, 1], BALANCA = [8.49, 14.68, 1];
/** No espaço da máquina e da balança, a câmera está do lado do z negativo. Eixo da peça e do disco acima do tampo; meia corrida do carro. */
const PECA_Y = .322, DISCO_Y = .19, CORRIDA = .15, PECA_Z = -.012;
const PECA_CHEIA = 800, MAX_FATIAS = 34, PRATO = .124;
/** Mostrador: o ponteiro varre este arco de 0 a CHEIO vezes o pedido; a marca vermelha fica sempre no mesmo lugar. */
const VARRE = 4.4, CHEIO = 1.35, ZERO = -VARRE / 2;

/** Corte da mortadela: rosa com cubinhos de gordura e pimenta, casca fina na beira. */
function pintaCorte(c, l) {
  const r = sorteioDeEnfeite(5), m = l / 2; c.fillStyle = '#b3243a'; c.fillRect(0, 0, l, l);
  const g = c.createRadialGradient(m * .9, m * .85, 4, m, m, m); g.addColorStop(0, '#ffb9b4'); g.addColorStop(1, '#ef8f92'); c.fillStyle = g; c.beginPath(); c.arc(m, m, m * .955, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(m, m, m * .93, 0, 7); c.clip();
  for (let i = 0; i < 420; i++) { c.fillStyle = r() < .5 ? 'rgb(255 214 208/.35)' : 'rgb(205 92 104/.22)'; c.beginPath(); c.ellipse(r() * l, r() * l, 2 + r() * 7, 1 + r() * 3, r() * 3, 0, 7); c.fill(); }
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = m * .9 * Math.sqrt((i + .5) / 26), t = l * (.022 + r() * .02); c.save(); c.translate(m + Math.cos(a) * q, m + Math.sin(a) * q); c.rotate(r() * 3); c.fillStyle = '#fff1e6'; c.beginPath(); c.roundRect(-t, -t * .8, t * 2, t * 1.6, t * .6); c.fill(); c.restore(); }
  for (let i = 0; i < 30; i++) { c.fillStyle = '#5a2a22'; c.beginPath(); c.arc(r() * l, r() * l, 1.5 + r() * 2, 0, 7); c.fill(); }
  c.restore();
}

/** @param {{kit:Kit, grupo:THREE.Group, barramento:Barramento, gente:Gente, aVista:()=>boolean, alvoDaMortadela:(s:THREE.Vector3)=>boolean}} cfg */
export function criaFrios({ kit, grupo, barramento, gente, aVista, alvoDaMortadela }) {
  const poeira = criaPoeira(kit, grupo), v = new THREE.Vector3(), w = new THREE.Vector3();
  const corte = criaTela(256, 256, pintaCorte); corte.mostra(1);
  const trocas = { corte: kit.material('produto', { mapa: corte.mapa, rug: .42, dupla: true }) };
  const maquina = kit.peca('maquina', null, grupo); paraTres(MAQUINA[0], MAQUINA[1], MAQUINA[2], maquina.position);
  const lamina = kit.peca('lamina', null, maquina); lamina.position.set(0, DISCO_Y, -.002);
  const carro = kit.peca('carro', null, maquina), peca = kit.peca('mortadela', trocas, maquina), nova = kit.peca('mortadela', trocas, grupo); nova.visible = false;
  const nasce = kit.peca('fatia', trocas, maquina), monte = kit.monte('fatia', MAX_FATIAS, grupo, trocas);
  const balanca = kit.peca('balanca', null, grupo); paraTres(BALANCA[0], BALANCA[1], BALANCA[2], balanca.position);
  const folhas = kit.peca('papel', null, grupo), ponteiro = kit.peca('ponteiro', null, balanca); ponteiro.position.set(0, .325, .049);
  const tela = criaTela(384, 384, (c, l, a, d) => {
    const m = l / 2, ang = f => ZERO + VARRE * f / CHEIO - Math.PI / 2;
    c.fillStyle = '#fff8ec'; c.fillRect(0, 0, l, a);
    c.lineCap = 'butt';
    // faixa do Cravou em verde, em volta da marca
    const folga = 8 / Math.max(50, d.pedido);
    if (d.pedido) { c.lineWidth = 30; c.strokeStyle = '#8fd6a8'; c.beginPath(); c.arc(m, m, m * .80, ang(1 - folga), ang(1 + folga)); c.stroke(); c.strokeStyle = '#ffd9a0'; c.beginPath(); c.arc(m, m, m * .80, ang(1 + folga), ang(1 + 30 / d.pedido)); c.stroke(); }
    c.strokeStyle = '#2a1c16';
    const passo = d.pedido > 200 ? 50 : 25, max = d.pedido ? d.pedido * CHEIO : 400;
    for (let g = 0; g <= max; g += passo / 5) { const q = ang(g / (max / CHEIO)), grande = Math.abs(g / passo - Math.round(g / passo)) < .01; c.lineWidth = grande ? 6 : 2.5; c.beginPath(); c.moveTo(m + Math.cos(q) * m * .92, m + Math.sin(q) * m * .92); c.lineTo(m + Math.cos(q) * m * (grande ? .74 : .83), m + Math.sin(q) * m * (grande ? .74 : .83)); c.stroke(); }
    if (d.pedido) {
      const q = ang(1); c.fillStyle = '#d8182b'; c.beginPath(); c.moveTo(m + Math.cos(q) * m * .62, m + Math.sin(q) * m * .62); c.lineTo(m + Math.cos(q - .13) * m * .97, m + Math.sin(q - .13) * m * .97); c.lineTo(m + Math.cos(q + .13) * m * .97, m + Math.sin(q + .13) * m * .97); c.fill();
      c.fillStyle = '#d8182b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = LETRA(74); c.fillText(String(d.pedido), m, m * 1.52); c.font = LETRA(34, 700); c.fillText('gramas', m, m * 1.79);
    }
  });
  kit.peca('mostrador', { mostrador: kit.material('solido', { mapa: tela.mapa, rug: .5 }) }, balanca).position.set(0, .325, .053);

  const acaso = sorteioDeEnfeite(9), jeito = Array.from({ length: MAX_FATIAS }, () => ({ x: (acaso() - .5) * .02, z: (acaso() - .5) * .02, g: acaso() * 6.28, i: (acaso() - .5) * .1 }));
  /** @type {{x:number,z:number,y:number,tam:number,g:number}[]} */ const pilha = [];
  const voando = Array.from({ length: 6 }, () => ({ t: 9, de: new THREE.Vector3(), tam: 1, i: 0 })); let vez = 0;
  const treme = kit.mola(), agulha = kit.mola(), prato = kit.mola(), cx = kit.mola(); let dedo = 0, curso = 0, lado = 1, gira = 0, veloz = 0, noDedo = false, troca = 9, puxada = 0, auto = 0, cantando = 0;
  /** @type {{t:number, quem:string|null}|null} */ let fecho = null; let dono = null, nasceu = 1;
  const pontoPuxada = new THREE.Vector3();

  barramento.ouve('gesto', e => {
    if (e.gesto === 'vaivem') { noDedo = e.fase === 'comeca' || e.fase === 'move'; dedo = noDedo ? limita(e.v, -1, 1) : 0; curso = noDedo ? e.p || 0 : 0; lado = e.lado || lado; }
    if (e.gesto === 'mortadela') { puxada = e.fase === 'comeca' || e.fase === 'move' ? Math.max(.001, e.v) : 0; if (e.fase === 'comeca') alvoDaMortadela(pontoPuxada); }
  });
  barramento.ouve('frios.fatia', e => {
    if (!aVista()) return;
    const q = voando[vez++ % voando.length]; nasce.updateMatrixWorld(true); q.de.setFromMatrixPosition(nasce.matrixWorld);
    if (!noDedo) { auto = 1; maquina.localToWorld(q.de.set(0, .10, -.05)); }
    q.t = 0; q.tam = .5 + .5 * limita(e.tam); q.i = pilha.length + voando.filter(x => x.t < .26 && x !== q).length;
    treme.v += .35; curso = 0;
  });
  barramento.ouve('frios.engasgou', () => { if (!aVista()) return; treme.v += 3.4; maquina.localToWorld(v.set(.05, DISCO_Y + .1, -.03)); poeira.sopra(v, { n: 14, forca: .9, sobe: 1.1, r: .006, dura: .4, cai: 5, cresce: false, cores: [0xffd36b, 0xff8a2a, 0xfff3c0] }); });
  barramento.ouve('frios.peca', () => { troca = 0; });
  barramento.ouve('frios.canta', e => { cantando = e.liga ? 1 : 0; });
  barramento.ouve('frios.fechou', () => { if (aVista()) fecho = { t: 0, quem: dono }; });

  return {
    pega(nome, s) {
      if (nome === 'maquina') { maquina.updateMatrixWorld(true); s.set(.18, .035, .08).applyMatrix4(carro.matrixWorld); return true; }
      if (nome === 'papel') { s.copy(folhas.position); return true; }
      return false;
    },
    /** @param {Frios} o @param {{cliente:string|null}} p */
    quadro(o, p, dt, chegando) {
      dono = p.cliente || dono;
      // ───── carro: gruda no dedo; sozinho, a Tatiane empurra ─────
      auto = persegue(auto, 0, .5, dt);
      const quer = noDedo ? -dedo : auto > .1 ? Math.sin(gira * .5) * .8 : 0;
      cx.x = noDedo ? persegue(cx.x, quer, .008, dt) : puxa(cx, quer, 2.4, .8, dt); if (noDedo) cx.v = 0;
      puxa(treme, 0, 13, .22, dt);
      const x = cx.x * CORRIDA, inteira = limita(o.peca / PECA_CHEIA), comprimento = .045 + .25 * inteira;
      if (troca < 1) troca += dt;
      const chega = estoura(limita((troca - .1) / .35));
      paraTres(MAQUINA[0], MAQUINA[1], MAQUINA[2], maquina.position); maquina.position.x += treme.x * .10; maquina.rotation.z = treme.x * .10;
      carro.position.set(x, PECA_Y, 0); peca.position.set(x, PECA_Y + (1 - chega) * .22, -PECA_Z); peca.scale.set(1, 1, comprimento * Math.max(.05, chega)); peca.rotation.z = x * 3;
      // ───── disco ─────
      const travou = o.trava > 0; veloz = persegue(veloz, travou ? 0 : noDedo || auto > .1 ? 34 : 7, travou ? .02 : .1, dt); gira += veloz * dt; lamina.rotation.z = gira;
      // ───── a fatia nasce na boca do disco e escorrega conforme a passada ─────
      const c = noDedo && !travou && o.pedido > 0 && p.cliente ? curso : 0; nasce.visible = c > .06;
      if (nasce.visible) { const e = .35 + .65 * c; nasce.position.set(x * .35, .30 - .19 * c, -.024 - .02 * c); nasce.rotation.set(Math.PI / 2 + .35 * c, 0, 0); nasce.scale.set(e, 1, .4 + .6 * c); }
      // ───── monte de fatias no papel ─────
      if (!fecho && !o.pedido && pilha.length) pilha.length = 0;
      if (chegando) { pilha.length = 0; const n = Math.min(MAX_FATIAS, o.fatias); for (let i = 0; i < n; i++) assenta(i, .8); }
      puxa(prato, 0, 4.2, .28, dt);
      let n = 0, sobe = 0, fw = 1, kv = 0;
      paraTres(BALANCA[0], BALANCA[1] + .02, BALANCA[2] + PRATO, folhas.position); folhas.position.y += prato.x; folhas.scale.setScalar(1); folhas.rotation.y = 0;
      let dobra = 0;
      if (fecho) {
        fecho.t += dt; const t = fecho.t; dobra = suave(t / .24); sobe = Math.sin(Math.PI * limita(t / .3)) * .05; kv = limita((t - .3) / .36);
        if (t - dt < .2 && t >= .2) { v.copy(folhas.position); v.y += .05; poeira.sopra(v, { n: 5, forca: .4, sobe: .25 }); }
        fw = 1 - .3 * kv; folhas.rotation.y = suave(t / .5) * 1.2;
        if (kv > 0) { w.copy(folhas.position); if (fecho.quem) gente.ponto(fecho.quem, 'maoR', w); if (w.distanceTo(folhas.position) > 3) w.copy(folhas.position).setZ(w.z + .8); v.copy(folhas.position); arco(folhas.position, v, w, kv * kv * (3 - 2 * kv), .28); }
        folhas.position.y += sobe; folhas.scale.setScalar(fw);
        if (t >= .68) { fecho = null; pilha.length = 0; nasceu = 0; }
      } else if (nasceu < 1) { nasceu = Math.min(1, nasceu + dt / .3); folhas.scale.setScalar(.4 + .6 * estoura(nasceu)); }
      kit.morfa(folhas, 'dobra', dobra);
      const y0 = folhas.position.y + .006;
      for (const f of pilha) { if (n >= MAX_FATIAS || kv > .02) break; const aperta = 1 - .32 * dobra; poeNoMonte(monte, n++, folhas.position.x + f.x * aperta, y0 + f.y, folhas.position.z + f.z * aperta, .05, f.g, .04, f.tam * aperta, 1, f.tam * aperta); }
      for (const q of voando) {
        if (q.t >= .26) continue;
        q.t += dt; const k = limita(q.t / .26), i = Math.min(MAX_FATIAS - 1, q.i), j = jeito[i];
        w.set(folhas.position.x + leque(i, 0) + j.x, y0 + alturaDa(i), folhas.position.z + leque(i, 1) + j.z); arco(v, q.de, w, k, .12);
        const deita = (1 - k) * 1.35; if (n < MAX_FATIAS) poeNoMonte(monte, n++, v.x, v.y, v.z, deita, j.g * k, Math.sin(k * 9) * .3 * (1 - k), q.tam, 1 + 4 * (1 - k), q.tam);
        if (k >= 1) { q.t = 9; assenta(i, q.tam); prato.v -= .28 * q.tam; }
      }
      monte.count = n; monte.instanceMatrix.needsUpdate = true;
      // ───── ponteiro com inércia: passa um fio e volta ─────
      const f = o.pedido ? limita(o.peso / o.pedido, 0, CHEIO + .05) : 0; puxa(agulha, fecho ? agulha.x : f, 2.6, .36, dt);
      ponteiro.rotation.z = ZERO + VARRE * limita(agulha.x, -.02, CHEIO + .06) / CHEIO;
      tela.mostra({ pedido: p.cliente || fecho ? o.pedido : 0 });
      balanca.position.y = BALANCA[2] + prato.x * .12;
      // ───── mortadela do varal, puxada para baixo ─────
      const voa = troca < .12; nova.visible = puxada > 0 || voa;
      if (nova.visible) {
        if (puxada > 0) { nova.position.copy(pontoPuxada); nova.position.y += .16 - .24 * limita(puxada); nova.rotation.set(Math.PI / 2, 0, Math.sin(gira) * .04 * puxada); } else { maquina.localToWorld(w.set(0, PECA_Y + .2, 0)); nova.position.lerp(w, limita(troca / .12)); nova.rotation.x = Math.PI / 2 * (1 - troca / .12); }
        nova.scale.set(1, 1, .3);
      }
      if (cantando && Math.random() < dt * 5) { maquina.localToWorld(v.set(0, .42, 0)); poeira.sopra(v, { n: 1, forca: .15, sobe: .5, r: .012, dura: .7, cores: [0xffc21a, 0xff4f9e] }); }
      poeira.quadro(dt);
    },
  };

  /** Leque: cada fatia um pouco ao lado da outra. */
  function leque(i, eixo) { const a = i * .62, r = .014 + .018 * Math.min(1, i / 10); return eixo ? Math.sin(a) * r : Math.cos(a) * r; }
  function alturaDa(i) { return .003 + i * .0034; }
  function assenta(i, tam) { const j = jeito[i % MAX_FATIAS]; pilha.push({ x: leque(i, 0) + j.x, z: leque(i, 1) + j.z, y: alturaDa(i), tam, g: j.g }); }
}
