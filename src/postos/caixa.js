// Caixas (GDD 6.3): o produto vai com o dedo por cima do vidro, bipa, cai na sacola; a esteira traz o próximo; no dinheiro, a gaveta sobe com notas e moedas.
/** @import {Kit} from './kit.js' */
/** @import {Barramento, Gente, Alvos, Caixa, Posto} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { POSTOS_PLANTA } from '../contratos/planta.js';
import { MOEDAS } from '../contratos/comandos.js';
import { PRODUTOS } from '../contratos/produtos.js';
import { limita, paraTres, persegue, suave } from '../comum/mat.js';
import { reais, sorteioDeEnfeite } from '../comum/util.js';
import { puxa } from '../camera/molas.js';
import { LETRA, arco, criaPoeira, criaTela, estoura } from './kit.js';

/** Medidas no espaço do balcão: x do meio do balcão, y do tampo, z NEGATIVO para o fundo (Three). Z da planta = -z. */
const TAMPO = .88, MEIO = { caixa1: 3.27, caixa2: 1.27 };
const ESTEIRA_Z = 2.42, LEITOR_Z = 1.55, VEZ_Z = 1.83, VAGA = .30, SACOLA = [-.46, 1.2], VISOR = [0, .80, .93], GAVETA = [.0, 1.0, .055], POTE = [.2, 1.3], IMPRESSORA = [-.18, 1.28];
/** Quanto o produto anda para cada lado, e quanto cresce em relação ao tamanho de verdade. */
const VAI = .21, CRESCE = 1.45;
/** Atraso do que é pesado em relação ao dedo, meia-vida em s. */
const PESO = { pesado: .055, normal: .012, desliza: .004, escapa: .02, fragil: .016, leve: .008 };
/** Onde fica cada valor na gaveta: [x, z] a partir do meio dela. */
const CUBAS = { .5: [-.167, .103], 1: [0, .103], 2: [.167, .103], 5: [-.167, -.085], 10: [0, -.085], 20: [.167, -.085] };
const NOTA = { 2: ['#2f7fc4', '#dff0ff', 'peixe'], 5: ['#8a4fc0', '#f1e4ff', 'pao'], 10: ['#d2405a', '#ffe6ea', 'galo'], 20: ['#d9930a', '#fff2d0', 'cafe'] };
const MOEDA = { .5: ['#c77b3c', '#f0b27a', '#5a2f12'], 1: ['#c9ced0', '#f3f5f6', '#3c4246'] };

function pintaNota(c, l, a, valor) {
  const [cor, claro, desenho] = NOTA[valor]; c.fillStyle = claro; c.fillRect(0, 0, l, a); c.strokeStyle = cor; c.lineWidth = 10; c.strokeRect(12, 12, l - 24, a - 24);
  c.lineWidth = 2; c.globalAlpha = .5; for (let i = 0; i < 26; i++) { c.beginPath(); for (let x = 20; x <= l - 20; x += 8) c.lineTo(x, a / 2 + Math.sin(x * .03 + i * .24) * (a * .36) * Math.cos(i * .24)); c.stroke(); } c.globalAlpha = 1;
  c.fillStyle = cor; c.beginPath(); c.arc(l * .77, a / 2, a * .32, 0, 7); c.fill(); c.fillStyle = c.strokeStyle = claro; c.save(); c.translate(l * .77, a / 2); c.lineWidth = 6; c.lineCap = 'round'; c.beginPath();
  if (desenho === 'peixe') { c.ellipse(-6, 0, 34, 20, 0, 0, 7); c.moveTo(24, 0); c.lineTo(48, -18); c.lineTo(48, 18); c.fill(); } else if (desenho === 'pao') { c.ellipse(0, 0, 44, 22, -.3, 0, 7); c.fill(); c.strokeStyle = cor; c.beginPath(); c.moveTo(-22, 10); c.lineTo(22, -10); c.stroke(); } else if (desenho === 'galo') { c.arc(0, 6, 26, 0, 7); c.arc(18, -20, 14, 0, 7); c.fill(); c.beginPath(); c.moveTo(-24, 0); c.lineTo(-46, -26); c.lineTo(-30, 14); c.fill(); } else { c.roundRect(-26, -20, 44, 42, 10); c.fill(); c.beginPath(); c.arc(22, 0, 12, -1.4, 1.4); c.stroke(); }
  c.restore(); c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = LETRA(a * .80); c.fillText(String(valor), l * .31, a * .55);
}
function pintaMoeda(c, l, a, valor) {
  const [borda, meio, letra] = MOEDA[valor], m = l / 2; c.fillStyle = borda; c.fillRect(0, 0, l, a);
  c.strokeStyle = 'rgb(0 0 0/.18)'; c.lineWidth = 3; for (let i = 0; i < 60; i++) { const q = i / 60 * 6.283; c.beginPath(); c.moveTo(m + Math.cos(q) * m, m + Math.sin(q) * m); c.lineTo(m + Math.cos(q) * m * .9, m + Math.sin(q) * m * .9); c.stroke(); }
  c.fillStyle = meio; c.beginPath(); c.arc(m, m, m * .78, 0, 7); c.fill(); c.fillStyle = letra; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = LETRA(valor === .5 ? l * .40 : l * .58); c.fillText(valor === .5 ? '0,50' : '1', m, m * 1.08);
}

/** @param {{kit:Kit, grupo:THREE.Group, barramento:Barramento, gente:Gente, alvos:Alvos, produtos:ReturnType<import('./produtos.js').criaProdutos>, aVista:()=>boolean, qual:()=>Posto|null}} cfg */
export function criaCaixa({ kit, grupo, barramento, gente, alvos, produtos, aVista, qual }) {
  const poeira = criaPoeira(kit, grupo), v = new THREE.Vector3(), w = new THREE.Vector3(), acaso = sorteioDeEnfeite(3);
  const em = (o, x, z, y = 0) => { o.position.set(x, TAMPO + y, -z); return o; };
  em(kit.peca('esteira', null, grupo), 0, ESTEIRA_Z);
  const tira = criaTela(64, 256, (c, l, a) => { c.fillStyle = '#26282e'; c.fillRect(0, 0, l, a); c.fillStyle = '#31343b'; for (let y = 0; y < a; y += 32) c.fillRect(0, y, l, 14); c.fillStyle = '#3d4149'; for (let y = 0; y < a; y += 32) c.fillRect(0, y, l, 2); }); tira.mostra(1);
  tira.mapa.wrapS = tira.mapa.wrapT = THREE.RepeatWrapping; tira.mapa.repeat.set(1, 3);
  em(kit.peca('borracha', { borracha: kit.material('solido', { mapa: tira.mapa, rug: .85 }) }, grupo), 0, ESTEIRA_Z);
  const leitor = em(kit.peca('leitor', null, grupo), 0, LEITOR_Z);
  // luz do leitor: cruz vermelha que passeia; verde no bip
  const luz = kit.material('efeito', { cor: '#ff2a3c', soma: true, opacidade: .95 }), riscos = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(i === 2 ? .19 : .006, i === 2 ? .006 : .17), luz); m.rotation.x = -Math.PI / 2; m.position.y = .0265; leitor.add(m); return m; });
  const brilho = new THREE.Mesh(new THREE.PlaneGeometry(.42, .34), kit.material('efeito', { cor: '#7dff9c', soma: true, opacidade: .5, mapa: halo() })); brilho.rotation.x = -Math.PI / 2; brilho.position.y = .034; leitor.add(brilho);
  const sacola = em(kit.peca('sacola', null, grupo), SACOLA[0], SACOLA[1]); sacola.rotation.y = .1;
  const visor = kit.peca('visor', null, grupo); visor.position.set(VISOR[0], VISOR[1], -VISOR[2]);
  const tela = criaTela(512, 168, (c, l, a, d) => {
    c.fillStyle = '#0d2a20'; c.fillRect(0, 0, l, a); c.textBaseline = 'middle'; c.fillStyle = d.troco ? '#ffd257' : '#8dffb0';
    c.textAlign = 'left'; c.font = LETRA(44, 700); c.fillText(d.nome, 24, 40); c.textAlign = 'right'; let px = 104; c.font = LETRA(px); while (c.measureText(d.valor).width > l - 60) c.font = LETRA(px -= 6); c.fillText(d.valor, l - 24, 112);
    c.fillStyle = 'rgb(0 0 0/.16)'; for (let y = 0; y < a; y += 6) c.fillRect(0, y, l, 2);
  });
  kit.peca('visor_tela', { tela: kit.material('aceso', { mapa: tela.mapa, brilho: 1.15 }) }, visor);
  em(kit.peca('impressora', null, grupo), IMPRESSORA[0], IMPRESSORA[1]).scale.setScalar(.8);
  const fita = new THREE.Mesh(new THREE.PlaneGeometry(.075, 1, 1, 10).translate(0, .5, 0), kit.material('solido', { cor: '#fffdf6', dupla: true, rug: .9 })); fita.position.set(IMPRESSORA[0], TAMPO + .09, -IMPRESSORA[1] + .016); grupo.add(fita);
  // ───── gaveta ─────
  const gaveta = kit.peca('gaveta', null, grupo), dinheiro = {}, mats = {};
  for (const val of MOEDAS) {
    const eNota = val >= 2, t = criaTela(eNota ? 384 : 192, eNota ? 177 : 192, (c, l, a) => eNota ? pintaNota(c, l, a, val) : pintaMoeda(c, l, a, val)); t.mostra(1);
    mats[val] = kit.material('solido', { mapa: t.mapa, rug: eNota ? .85 : .3, metal: eNota ? 0 : .55, dupla: eNota });
    const g = new THREE.Group(); gaveta.add(g); dinheiro[val] = { g, pulo: kit.mola(), some: 0 }; g.position.set(CUBAS[val][0], 0, CUBAS[val][1]);
    for (let i = 0; i < (eNota ? 3 : 5); i++) {
      const p = peca(val); g.add(p);
      if (eNota) { p.position.set((i - 1) * .004, .022 + i * .010, (1 - i) * .034 * (val === 2 ? .6 : 1)); p.rotation.set(.16, (i - 1) * .05, 0); } else { const a = i * 2.3; p.position.set(i < 4 ? Math.cos(a) * .034 : 0, .026 + (i >> 1) * .008, i < 4 ? Math.sin(a) * .028 : .004); p.rotation.set(.12 + acaso() * .3, 0, (acaso() - .5) * .4); }
    }
    alvos.poe({
      id: 'moeda:' + val, tipo: 'moeda', ref: val, raio: .075, rotulo: (val >= 2 ? 'Nota de ' : 'Moeda de ') + reais(val), ponto: s => { gaveta.updateMatrixWorld(true); s.set(CUBAS[val][0], .05, CUBAS[val][1]).applyMatrix4(gaveta.matrixWorld); }, aperto: () => 5,
      vale: c => aVista() && c.modo === 'POSTO' && devendo(c.estado) > 0 && abre.x > .55,
    });
  }
  function peca(val) { const m = kit.peca(val >= 2 ? 'nota' : 'moeda', val >= 2 ? { nota: mats[val] } : { moeda: mats[val] }); m.scale.setScalar(val >= 2 ? val === 2 ? .150 : .156 : val === 1 ? .042 : .036); return m; }
  // ───── pote de balas ─────
  const pote = em(new THREE.Group(), POTE[0], POTE[1]); grupo.add(pote); kit.peca('pote_vidro', null, pote); const tampa = kit.peca('pote_tampa', null, pote), balas = kit.monte('bala', 26, pote, { laca: kit.material('produto', { rug: .3 }) }), corB = new THREE.Color(), CORES_B = [0xff4f6d, 0xffc21a, 0x3fc27a, 0x3f8fe0, 0xff8a2a, 0xb24bc9];
  const m4 = new THREE.Matrix4(), e4 = new THREE.Euler(), q4 = new THREE.Quaternion();
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .042 * Math.sqrt(((i % 9) + .5) / 9); m4.compose(v.set(Math.cos(a) * r, .018 + (i / 9 | 0) * .026 + acaso() * .01, Math.sin(a) * r), q4.setFromEuler(e4.set(acaso() * 6, acaso() * 6, 0)), w.setScalar(1.25)); balas.setMatrixAt(i, m4); balas.setColorAt(i, corB.setHex(CORES_B[i % 6])); }
  balas.count = 26;
  alvos.poe({ id: 'balas', tipo: 'balas', raio: .1, rotulo: 'Balinha de troco', ponto: s => { pote.getWorldPosition(s); s.y += .08; }, aperto: () => 6, vale: c => { if (!aVista() || c.modo !== 'POSTO' || !c.posto) return false; const o = /** @type {Caixa} */ (c.estado.postos[c.posto].obra), f = devendo(c.estado); return !!o.balas && f > 0 && f <= 1; } });
  alvos.poe({ id: 'item:0', tipo: 'item', raio: .14, rotulo: 'Produto na esteira', ponto: s => { grupo.localToWorld(s.set(0, TAMPO + .12, -VEZ_Z)); }, vale: c => aVista() && c.modo === 'POSTO' && naEsteira.some(x => !x.passou) && !devendo(c.estado) });

  /** Quanto falta de troco agora. */
  function devendo(e) { const q = qual(); if (!q) return 0; const p = /** @type {Caixa} */ (e.postos[q].obra).pagamento; return p && p.tipo === 'dinheiro' ? p.falta : 0; }

  /** @type {{id:number, item:string, o:THREE.Object3D, z:number, passou:boolean, t:number, de:THREE.Vector3, x:number, alt:number, some:boolean}[]} */ let naEsteira = [];
  const abre = kit.mola(), saco = kit.mola(), tremeG = kit.mola(), chacoalha = kit.mola();
  let dedo = 0, segura = false, x = 0, anda = 0, verde = 0, vermelho = 0, fase = 0, papel = 0, papelQuer = 0, falha = 9, dono = null, erra = 0, compra = 0; /** @type {{t:number, quem:string|null}|null} */ let fecho = null; let nasce = 1;
  const voos = Array.from({ length: 5 }, () => ({ t: 9, o: /** @type {THREE.Object3D|null} */ (null), de: new THREE.Vector3(), volta: false }));
  let vv = 0, relogio = 0;

  barramento.ouve('gesto', e => { if (e.gesto === 'cruzaLeitor') { segura = e.fase === 'comeca' || e.fase === 'move'; if (segura) { dedo = e.v; if (e.fase === 'comeca') x = 0; } else if (!e.passou) dedo = 0; } });
  barramento.ouve('caixa.bip', e => { if (!aVista() || e.posto !== qual()) return; verde = 1; chacoalha.v += .6; papelQuer = Math.min(1, .16 + .11 * e.frase); });
  barramento.ouve('caixa.falha', e => {
    if (!aVista() || e.posto !== qual()) return; vermelho = 1; falha = 0;
    if (e.porque === 'ovo') { grupo.localToWorld(v.set(x, TAMPO + .08, -LEITOR_Z)); poeira.sopra(v, { n: 16, forca: .6, sobe: 1.1, r: .014, dura: .6, cai: 5, cresce: false, cores: [0xffc21a, 0xfff3dc, 0xffe08a] }); }
    if (e.porque === 'troco') erra = 1;
  });
  barramento.ouve('caixa.moeda', e => {
    if (!aVista() || e.posto !== qual()) return;
    const q = voos[vv++ % voos.length]; if (q.o) grupo.remove(q.o);
    if (!e.valor) { tampa.position.y = .001; q.o = kit.peca('bala', { laca: kit.material('produto', { cor: '#ff4f6d', rug: .3 }) }, grupo); q.o.scale.setScalar(1.8); q.de.copy(pote.position); q.de.y += .15; } else {
      q.o = peca(e.valor); grupo.add(q.o); gaveta.updateMatrixWorld(true); q.de.set(CUBAS[e.valor][0], .06, CUBAS[e.valor][1]).applyMatrix4(gaveta.matrixWorld); grupo.worldToLocal(q.de); dinheiro[e.valor].pulo.v += 1.1;
    }
    q.t = 0; q.volta = e.voltou;
  });
  barramento.ouve('caixa.fechou', e => { if (aVista() && e.posto === qual()) { fecho = { t: 0, quem: dono }; tremeG.v += 1.5; papelQuer = 1; } });

  function novo(i) { const o = produtos.faz(i.item); grupo.add(o); const t = PRODUTOS[i.item].tamanho; return { id: i.id, item: i.item, o, z: 3.6, passou: false, t: 0, de: new THREE.Vector3(), x: 0, alt: t[1], some: false }; }

  return {
    pega(nome, s) {
      const i = naEsteira.find(a => !a.passou);
      if (nome === 'item' && i) { i.o.getWorldPosition(s); s.y += i.alt * .6; return true; }
      if (nome === 'gaveta' && abre.x > .3) { gaveta.getWorldPosition(s); s.y += .08; return true; }
      return false;
    },
    /** Uma nota solta, para a brincadeira da Lívia. */ nota: peca,
    muda() { for (const i of naEsteira) grupo.remove(i.o); naEsteira = []; fecho = null; abre.x = 0; papel = papelQuer = 0; },
    /** @param {Caixa} o @param {{cliente:string|null, fase:string}} p @param {boolean} _ @param {Posto} posto @param {boolean} livia */
    quadro(o, p, dt, _, posto, livia) {
      grupo.position.x = MEIO[posto]; dono = p.cliente || dono;
      // ───── a compra ─────
      const lista = o.esteira;
      if (lista.length && lista[0].id !== compra) { for (const i of naEsteira) grupo.remove(i.o); naEsteira = lista.map(novo); compra = lista[0].id; let k = 0; for (const n of naEsteira) { n.passou = lista.find(a => a.id === n.id).passou; n.some = n.passou; n.o.visible = !n.passou; n.z = VEZ_Z + VAGA * k++ + 1; } papel = papelQuer = 0; }
      const troco = !livia && o.pagamento && o.pagamento.tipo === 'dinheiro' && o.pagamento.falta > 0 ? o.pagamento.falta : 0;
      // ───── o da vez vai com o dedo; pesado chega atrasado, salgadinho escorrega ─────
      falha += dt; let k = 0, puxou = 0;
      for (const n of naEsteira) {
        const s = lista.find(a => a.id === n.id); if (n.some) continue;
        if (s && s.passou && !n.passou) { n.passou = true; n.t = 0; n.de.copy(n.o.position); }
        if (n.passou) {
          // mergulha na sacola
          n.t += dt; const q = limita(n.t / .3); w.set(SACOLA[0] + (n.id % 3 - 1) * .05, TAMPO + .12, -SACOLA[1]); arco(n.o.position, n.de, w, q, .34); n.o.rotation.set(q * 1.2, q * 3, q * 1.7); n.o.scale.setScalar(CRESCE * (1 - .45 * q));
          if (q >= 1) { n.some = true; n.o.visible = false; saco.v += 3; grupo.localToWorld(v.copy(w)); }
          continue;
        }
        const alvoZ = VEZ_Z + VAGA * k, antes = n.z; n.z = persegue(n.z, alvoZ, .09, dt); puxou = Math.max(puxou, antes - n.z);
        if (k === 0) {
          const jeito = PRODUTOS[n.item].leitor, quer = segura && !o.pagamento && falha > .3 ? limita(dedo, -1.25, 1.25) : 0;
          x = persegue(x, quer, quer ? PESO[jeito] || .01 : .05, dt); n.x = x;
          const cima = Math.sin(Math.min(1, Math.abs(x)) * Math.PI), sobre = suave(Math.abs(x) * 2.2);
          n.o.position.set(x * VAI, TAMPO + .036 + (jeito === 'fragil' ? .02 : .045) * cima, -(n.z - (VEZ_Z - LEITOR_Z) * sobre));
          n.o.rotation.set(0, x * .5 + (jeito === 'escapa' ? Math.sin(relogio * 38) * .22 * cima : 0), -(quer - x) * 1.6 - x * .12);
          const pega = segura ? 1.06 : 1; n.o.scale.setScalar(persegue(n.o.scale.x || 1, CRESCE * pega, .03, dt));
        } else { n.o.position.set((n.id % 3 - 1) * .035, TAMPO + .036 + Math.abs(Math.sin(n.z * 26)) * .004, -n.z); n.o.rotation.set(0, (n.id * 1.7 % 1 - .5) * .7, 0); n.o.scale.setScalar(CRESCE); }
        n.o.visible = n.z < 3.12; k++;
      }
      anda += puxou; tira.mapa.offset.y = (anda / 1.3 * 3) % 1; relogio += dt;
      // ───── leitor ─────
      verde = persegue(verde, 0, .09, dt); vermelho = persegue(vermelho, 0, .12, dt); fase += dt * (k ? 5 : 1.2);
      riscos[0].position.x = Math.sin(fase) * .085; riscos[1].position.x = -Math.sin(fase * .8 + 1) * .085; riscos[2].position.z = Math.sin(fase * 1.1) * .07;
      for (const r of riscos) r.visible = !troco;
      /** @type {THREE.MeshBasicMaterial} */ (brilho.material).opacity = Math.max(verde, vermelho) * .95; /** @type {THREE.MeshBasicMaterial} */ (brilho.material).color.setHex(vermelho > verde ? 0xff5a4a : 0x7dff9c); brilho.visible = verde > .02 || vermelho > .02; brilho.scale.setScalar(1 + (1 - verde) * .5);
      puxa(chacoalha, 0, 7, .3, dt); leitor.position.y = TAMPO - Math.abs(chacoalha.x) * .03;
      // ───── visor e cupom ─────
      tela.mostra(troco ? { nome: 'TROCO', valor: reais(troco), troco: 1 } : { nome: o.pagamento || fecho ? 'OBRIGADO!' : 'TOTAL', valor: reais(o.total), troco: 0 });
      papel = persegue(papel, papelQuer, .08, dt); fita.visible = papel > .02; fita.scale.y = Math.max(.001, papel * .22); fita.rotation.x = -.25 + .5 * papel;
      if (!p.cliente && !fecho) papelQuer = 0;
      // ───── gaveta: salta, inclina para o dedo e bate ─────
      puxa(abre, troco || (fecho && fecho.t < .16) ? 1 : 0, 3.4, troco ? .5 : .95, dt); puxa(tremeG, 0, 9, .25, dt); erra = persegue(erra, 0, .1, dt);
      gaveta.visible = abre.x > .02; gaveta.position.set(GAVETA[0] + Math.sin(relogio * 60) * .012 * erra, TAMPO - .10 + (GAVETA[2] + .10) * abre.x, -GAVETA[1] + .07 * abre.x); gaveta.rotation.x = .32 * abre.x; gaveta.scale.setScalar(.9 + .1 * limita(abre.x));
      for (const val of MOEDAS) { const d = dinheiro[val]; puxa(d.pulo, 0, 6, .3, dt); d.g.position.y = Math.max(0, d.pulo.x) * .3; const cabe = troco && val <= troco; d.some = persegue(d.some, cabe ? 1 : 0, .08, dt); d.g.scale.setScalar(1 + .07 * d.some * (1 + .5 * Math.sin(relogio * 5 + val))); }
      pote.visible = o.balas; const oferta = troco > 0 && troco <= 1; tampa.position.y = persegue(tampa.position.y, oferta ? .05 + .012 * Math.sin(relogio * 6) : 0, .06, dt); tampa.rotation.z = tampa.position.y * 5; pote.rotation.z = oferta ? Math.sin(relogio * 7) * .05 : 0;
      // ───── moedas no ar ─────
      for (const q of voos) {
        if (!q.o) continue;
        q.t += dt; const dura = q.volta ? .5 : .34, a = limita(q.t / dura);
        if (dono) { w.set(0, 0, 0); gente.ponto(dono, 'maoR', w); grupo.worldToLocal(w); } if (!dono || w.distanceTo(q.de) > 3) w.set(.7, TAMPO + .25, -1.8);
        const e = q.volta ? Math.sin(Math.PI * a) * .55 : a * a * (3 - 2 * a); arco(q.o.position, q.de, w, e, q.volta ? .05 : .22); q.o.rotation.set(a * 9, a * 5, 0);
        if (a >= 1) { grupo.remove(q.o); q.o = null; }
      }
      // ───── sacola: engole, e no fim vai com o freguês ─────
      puxa(saco, 0, 4.6, .28, dt); const ap = limita(saco.x * .5, -.12, .12); let e = 1; em(sacola, SACOLA[0], SACOLA[1]); sacola.rotation.y = .1;
      if (fecho) {
        fecho.t += dt; const q = limita((fecho.t - .12) / .42); if (q > 0) { v.copy(sacola.position); w.copy(v).setX(v.x + 1); if (fecho.quem) { gente.ponto(fecho.quem, 'maoL', w); grupo.worldToLocal(w); } if (w.distanceTo(v) > 3) w.set(.75, TAMPO, -1.7); w.y -= .3; arco(sacola.position, v, w, q * q * (3 - 2 * q), .35); e = 1 - .25 * q; }
        if (fecho.t >= .56) { fecho = null; nasce = 0; }
      } else if (nasce < 1) { nasce = Math.min(1, nasce + dt / .35); e = .2 + .8 * estoura(nasce); }
      sacola.scale.set(e * (1 + ap), e * (1 - ap), e * (1 + ap));
      poeira.quadro(dt);
    },
  };
}
/** Mancha de luz redonda. */
function halo() { const t = criaTela(64, 64, (c, l) => { const g = c.createRadialGradient(l / 2, l / 2, 2, l / 2, l / 2, l / 2); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgb(255 255 255/0)'); c.fillStyle = g; c.fillRect(0, 0, l, l); }); t.mostra(1); return t.mapa; }
