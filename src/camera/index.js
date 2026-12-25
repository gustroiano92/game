// Câmera (GDD 4, ARQUITETURA 13): voos com curva e peso, respiro, enquadre pela tela, visão geral que arrasta, de perto e replay.
/** @import {Camera, CfgCamera, Destino, ModoCamera, Posto, Quadro, Estado, Pessoa} from '../contratos/tipos.js' */
/** @import {Pose} from './enquadra.js' */
import * as THREE from 'three';
import { CAMERAS, GERAL, PERTO, POSTE, VIAGEM, nomeDaCamera } from '../contratos/cameras.js';
import { POSTOS_PLANTA, LOJA } from '../contratos/planta.js';
import { paraTres, interpola, interpolaRumo, limita, normaliza, persegue, suave } from '../comum/mat.js';
import { novaPose, copiaPose, poseFixa, encaixeGeral, poseGeral, posePerto, posePorta, posePasseio, debrucaNaGaveta } from './enquadra.js';
import { mola, puxa } from './molas.js';
import { criaPoste } from './replay.js';

/** O que a entrada e os postos usam além do contrato.
 * @typedef {Camera & {
 *   espiaLivre:(v:number)=>void, solta:(vx:number)=>void, arrasta:(dx:number,dy:number)=>void, largaArrasto:(vx:number,vy:number)=>void,
 *   traz:(x:number,z:number)=>void, coice:(o:{baixo?:number,campo?:number,inclina?:number})=>void, passeando:boolean, veu:number }} CameraA6
 *   espiaLivre: -1..1 junto com o dedo. solta: rad/s que sobraram do giro. arrasta e largaArrasto: px e px/s, só na visão geral.
 *   traz: arrasta a visão geral até mostrar o ponto. veu: 0..1 do esmaecer da câmera calma. */

const COMANDA = ['GERAL', 'POSTO', 'PERTO', 'PORTA', 'RUA'], POSTOS = /** @type {Posto[]} */ (Object.keys(POSTOS_PLANTA));
const ESPIA = VIAGEM.espia * Math.PI / 180;
/** Distância do ponto em volta do qual a grua gira, e altura que passa por cima do varal de mortadelas e das gôndolas. */
const PIVO = 3.2, VARAL = 3.3;
/** Meia-vida do acompanhar de perto: mola crítica de 0,25 s. */
const SEGUE_HZ = 1.15;

/** Sai na hora, pousa macio: a resposta ao toque aparece no primeiro quadro. */
const curva = k => 1 - Math.pow(1 - k, 2.7) * (1 + 1.75 * k);
const bezier = (a, b, c, d, k) => { const j = 1 - k; return j * j * j * a + 3 * j * j * k * b + 3 * j * k * k * c + k * k * k * d; };

/** @param {CfgCamera} cfg @returns {CameraA6} */
export function criaCamera({ gente, cena, barramento, manda }) {
  const tres = new THREE.PerspectiveCamera(46, 390 / 844, .1, 90), v = new THREE.Vector3(), olhar = new THREE.Vector3();
  const pose = novaPose(), alvo = novaPose(), de = novaPose(), vista = novaPose(), mira = novaPose(), veloz = { x: 0, y: 0, z: 0 }, vel0 = { x: 0, y: 0, z: 0 };
  const poste = criaPoste(), luzAlvo = new THREE.Vector3(0, .5, .8);
  /** @type {THREE.Vector3[]} */ const pontos = Array.from({ length: 6 }, () => new THREE.Vector3()), aVista = [];
  let largura = 390, alto = 844, geral = encaixeGeral(390 / 844, 844);
  /** @type {Estado} */ let estado = null;
  /** @type {Destino['quadro']} */ let quadroDe = null;
  let calma = false, relogio = 0;
  // viagem
  let k = 1, dur = 0, longe = 0, grua = false, escalaDe = 1, trocou = false;
  // de perto
  const px = mola(), pz = mola(); let giro = 0, giroAlvo = 0, giroVel = 0, altura = 1.65, encaixou = false;
  // visão geral
  let ax = 0, az = 0, avx = 0, avz = 0, segura = false, traX = NaN, traZ = NaN;
  // miudezas com peso
  const espiada = mola(), perto = mola(), gaveta = mola(), baixo = mola(), campoExtra = mola(), nodExtra = mola();
  let espiando = 0, espiaQuer = 0, pertoMao = 0, respiro = 0, parado = 0, passeio = -1, entrou = 0;
  /** @type {(()=>void)|null} */ let replayFeito = null;
  /** @type {string|null} */ let replayDe = null;

  /** @type {CameraA6} */
  const cam = {
    tres, modo: 'CAPA', posto: null, pessoa: null, viajando: false, chegaEm: 0, luzGente: new THREE.Vector3(0, .5, .8), ocupada: false, escalaFigura: 1, passeando: false, veu: 0,

    vai(d, o = {}) {
      const mesmo = d.modo === cam.modo && (d.posto || null) === cam.posto && (d.pessoa || null) === cam.pessoa && (d.quadro || null) === quadroDe;
      if (mesmo && !(o.corta && cam.viajando)) return;
      const antes = cam.modo, antesPosto = cam.posto;
      copiaPose(de, pose); escalaDe = cam.escalaFigura;
      vel0.x = limita(veloz.x, -30, 30); vel0.y = limita(veloz.y, -30, 30); vel0.z = limita(veloz.z, -30, 30);   // mudou de ideia no meio do voo: segue da curva em que estava
      if (d.modo === 'GERAL') centraGeral(antes, antesPosto);
      cam.modo = d.modo; cam.posto = d.posto || null; cam.pessoa = d.pessoa || null; quadroDe = d.quadro || null;
      giro = giroAlvo = giroVel = 0; encaixou = false; espiando = espiaQuer = 0; pertoMao = 0; parado = 0; passeio = -1; cam.passeando = false; segura = false; entrou = 0;
      if (d.modo === 'POSTE') poste.zera();
      barramento.emite('cam.partiu', { de: antes, para: d.modo, posto: cam.posto, pessoa: cam.pessoa });
      avisa(true);
      dur = o.dur ?? duracao(antes, d.modo);
      if (calma) dur = VIAGEM.calma;
      if (o.corta || dur <= 0) { k = 1; trocou = true; miraAlvo(0, 1); copiaPose(pose, alvo); veloz.x = veloz.y = veloz.z = 0; cam.escalaFigura = escalaDoModo(); chega(); aponta(); return; }
      k = 0; cam.viajando = true; cam.chegaEm = dur; trocou = false;
      miraAlvo(0, 1); prepara();
    },
    espia(x) { cam.espiaLivre(x); },
    espiaLivre(x) {
      if (cam.modo !== 'POSTO') return;
      espiaQuer = limita(x, -1, 1);
      const novo = /** @type {-1|0|1} */ (espiaQuer > .5 ? 1 : espiaQuer < -.5 ? -1 : Math.abs(espiaQuer) < .3 ? 0 : espiando);
      if (novo !== espiando) { espiando = novo; if (!cam.viajando) avisa(false); }
    },
    gira(dx) { giroAlvo += dx; giroVel = 0; },
    solta(vx) { giroVel = limita(vx, -7, 7); },
    aproxima(p) { pertoMao = limita(p); },
    arrasta(dx, dy) {
      if (cam.modo !== 'GERAL') return;
      segura = true; traX = traZ = NaN; avx = avz = 0;
      const c = Math.cos(geral.base.rumo), s = Math.sin(geral.base.rumo), lx = -dx * geral.mPorPx, lz = dy * geral.mPorPxZ;
      // passou da beirada: a loja vem cada vez mais pesada
      const x = lx * c + lz * s, z = -lx * s + lz * c;
      ax += x * borracha(ax, geral.meioX, x); az += z * borracha(az, geral.meioZ, z);
    },
    largaArrasto(vx, vy) {
      if (!segura) return;
      segura = false;
      const c = Math.cos(geral.base.rumo), s = Math.sin(geral.base.rumo), lx = -vx * geral.mPorPx, lz = vy * geral.mPorPxZ;
      avx = limita(lx * c + lz * s, -14, 14); avz = limita(-lx * s + lz * c, -14, 14);
    },
    traz(x, z) {
      const meia = geral.meioX;
      traX = limita((x - 4.5) * 1.1, -meia, meia); traZ = limita((z - 7.4) * .5, -geral.meioZ, geral.meioZ);
    },
    coice(o) { if (calma) return; if (o.baixo) baixo.v -= o.baixo; if (o.campo) campoExtra.v += o.campo; if (o.inclina) nodExtra.v += o.inclina; },
    mostraReplay() { cam.vai({ modo: 'POSTE' }, { corta: true }); return new Promise(r => { replayFeito = () => r(); }); },
    calma(liga) { calma = liga; },
    tamanho(l, a) { largura = l; alto = a; tres.aspect = l / a; geral = encaixeGeral(l / a, a); ax = limita(ax, -geral.meioX, geral.meioX); az = limita(az, -geral.meioZ, geral.meioZ); if (!cam.viajando) cam.escalaFigura = escalaDoModo(); },
    paraTela(p, s) {
      v.copy(p).applyMatrix4(tres.matrixWorldInverse); s.atras = v.z >= -tres.near;
      v.applyMatrix4(tres.projectionMatrix); s.x = (v.x + 1) / 2 * largura; s.y = (1 - v.y) / 2 * alto;
    },

    quadro(q) {
      estado = q.estado; replayDe = q.replay ? q.replay.quem : null;
      const dt = q.dt; relogio += dt; entrou += dt;
      if (cam.modo === 'PERTO') acompanha(q, dt);
      if (cam.modo === 'PORTA') conduz(dt);
      if (cam.modo === 'GERAL') desliza(dt);
      const acabou = miraAlvo(dt, q.alfa, q);
      const x = pose.x, y = pose.y, z = pose.z;
      if (cam.viajando) voa(dt); else copiaPose(pose, alvo);
      if (dt > 1e-4) { const f = 1 / dt; veloz.x = (pose.x - x) * f; veloz.y = (pose.y - y) * f; veloz.z = (pose.z - z) * f; }
      cam.veu = calma && cam.viajando ? 1 - Math.abs(2 * k - 1) : 0;
      volta(dt);
      peso(dt);
      aponta();
      ilumina(dt);
      descobre();
      if (acabou && replayFeito) { const f = replayFeito; replayFeito = null; f(); }
    },
  };

  const duracao = (/** @type {ModoCamera} */ a, /** @type {ModoCamera} */ b) =>
    a === 'POSTE' || b === 'POSTE' ? 0 : b === 'LIVIA' || a === 'LIVIA' ? VIAGEM.livia : b === 'RUA' ? (a === 'RUA' ? 1.6 : 1.1) : b === 'CAPA' ? 1 : b === 'PORTA' ? (a === 'CAPA' ? .5 : .9)
      : b === 'GERAL' ? (a === 'PORTA' ? 1.5 : VIAGEM.volta) : b === 'PERTO' ? VIAGEM.perto : a === 'GERAL' ? VIAGEM.mergulho : VIAGEM.salto;
  const escalaDoModo = () => cam.modo === 'GERAL' ? geral.escalaFigura : 1;
  const borracha = (onde, meia, passo) => { const alem = Math.abs(onde) - meia; return alem > 0 && onde * passo > 0 ? 1 / (1 + 3.2 * alem) * .6 : 1; };

  /** Sobe mostrando o pedaço da loja de onde se veio. @param {ModoCamera} modo @param {Posto|null} posto */
  function centraGeral(modo, posto) {
    traX = traZ = NaN; avx = avz = 0;
    if (modo === 'POSTO' && posto) { const [x, z] = POSTOS_PLANTA[posto].lugar; ax = (x - 4.5) * .8; az = (z - 7.4) * .3; } else if (modo === 'PERTO') { ax = (px.x - 4.5) * .8; az = (pz.x - 7.4) * .3; } else ax = az = 0;
    ax = limita(ax, -geral.meioX, geral.meioX); az = limita(az, -geral.meioZ, geral.meioZ);
  }

  function avisa(viagem) {
    if (COMANDA.includes(cam.modo)) manda({ c: 'camera', modo: /** @type {any} */ (cam.modo), posto: cam.posto, pessoa: cam.pessoa, espia: /** @type {any} */ (espiando), viagem });
  }
  function chega() {
    k = 1; cam.viajando = false; cam.chegaEm = 0; parado = 0; entrou = 0;
    avisa(false);
    barramento.emite('cam.chegou', { modo: cam.modo, posto: cam.posto, pessoa: cam.pessoa });
  }

  // ───────── viagem ─────────
  /** Escolhe por onde a câmera passa. De perto da loja para perto da loja, no mesmo sentido: um passo de lado. O resto é grua. */
  function prepara() {
    longe = Math.hypot(alvo.x - de.x, alvo.y - de.y, alvo.z - de.z);
    grua = longe > .5 && (de.y > 6 || alvo.y > 6 || Math.abs(normaliza(alvo.rumo - de.rumo)) > 1);
  }
  /** Grua: gira em volta do ponto a que se está indo (ou de que se está saindo), sem tirá-lo da tela, pelo lado da loja que tem mais chão. */
  function orbita(e) {
    const sobe = cam.modo === 'GERAL', b = sobe ? de : alvo, r = b.y > 6 ? 14 : PIVO, c = Math.cos(b.inclina);
    const px0 = b.x + Math.sin(b.rumo) * c * r, py0 = b.y - Math.sin(b.inclina) * r, pz0 = b.z + Math.cos(b.rumo) * c * r;
    const a0 = Math.atan2(de.x - px0, de.z - pz0), a1 = Math.atan2(alvo.x - px0, alvo.z - pz0), r0 = Math.hypot(de.x - px0, de.z - pz0), r1 = Math.hypot(alvo.x - px0, alvo.z - pz0);
    let volta = normaliza(a1 - a0);
    if (Math.abs(volta) > 1.4) {
      // meio do arco para o lado de dentro
      const dentro = px0 < LOJA.largura / 2 ? 1 : -1;
      if (Math.sin(a0 + volta / 2) * dentro < 0) volta -= Math.sign(volta) * Math.PI * 2;
    }
    // a volta acontece perto do ponto, onde há espaço entre as paredes
    const ea = Math.abs(volta) < 1 ? e : sobe ? suave(e / .62) : suave((e - .38) / .62), a = a0 + volta * ea, raio = Math.exp(interpola(Math.log(r0 + .4), Math.log(r1 + .4), e)) - .4;
    pose.x = px0 + Math.sin(a) * raio; pose.z = pz0 + Math.cos(a) * raio;
    const passa = de.y < 6 && alvo.y < 6 ? Math.max(0, VARAL - Math.max(de.y, alvo.y)) * Math.sin(Math.PI * Math.sqrt(e)) : 0;
    pose.y = Math.exp(interpola(Math.log(de.y), Math.log(alvo.y), e)) + passa;
    if (pose.y < 3.4 && de.z > 0 && pose.z > 0) pose.x = limita(pose.x, .45, LOJA.largura - .45);
    // vira para o ponto primeiro e só no fim assume o enquadre
    const olha = q => { const dx = px0 - q.x, dz = pz0 - q.z; mira.rumo = Math.atan2(dx, dz); mira.inclina = Math.atan2(q.y - py0, Math.hypot(dx, dz)); };
    olha(de); const dr0 = normaliza(de.rumo - mira.rumo), di0 = de.inclina - mira.inclina;
    olha(alvo); const dr1 = normaliza(alvo.rumo - mira.rumo), di1 = alvo.inclina - mira.inclina;
    olha(pose); const sai = 1 - suave(e / .8), entra = suave((e - .2) / .8);
    pose.rumo = mira.rumo + dr0 * sai + dr1 * entra; pose.inclina = mira.inclina + di0 * sai + di1 * entra;
    return volta;
  }
  function voa(dt) {
    k = dur > 0 ? Math.min(1, k + dt / dur) : 1; cam.chegaEm = (1 - k) * dur;
    if (calma) {
      // sem voo: esmaece, troca no escuro e volta
      if (k >= .5) trocou = true;
      copiaPose(pose, trocou ? alvo : de); cam.escalaFigura = trocou ? escalaDoModo() : escalaDe;
      if (k >= 1) chega();
      return;
    }
    const e = curva(k), meio = Math.sin(Math.PI * k), j = 1 - k, embalo = dur * k * j * j * j;
    let lado;
    if (grua) { lado = limita(orbita(e), -1, 1) * -3; } else {
      // passo de lado: recua um pouco, sobe um dedo e deita na curva, como quem vira a cabeça
      const rec = Math.min(.7, longe * .22), topo = Math.max(de.y, alvo.y) + Math.min(.4, longe * .12);
      pose.x = bezier(de.x, interpola(de.x, alvo.x, .22) - Math.sin(de.rumo) * rec, interpola(de.x, alvo.x, .78) - Math.sin(alvo.rumo) * rec, alvo.x, e);
      pose.z = bezier(de.z, interpola(de.z, alvo.z, .22) - Math.cos(de.rumo) * rec, interpola(de.z, alvo.z, .78) - Math.cos(alvo.rumo) * rec, alvo.z, e);
      pose.y = bezier(de.y, topo, topo, alvo.y, e);
      pose.rumo = de.rumo + normaliza(alvo.rumo - de.rumo) * e; pose.inclina = interpola(de.inclina, alvo.inclina, e);
      lado = Math.cos(pose.rumo) * (alvo.x - de.x) - Math.sin(pose.rumo) * (alvo.z - de.z);
    }
    pose.x += vel0.x * embalo; pose.y += vel0.y * embalo; pose.z += vel0.z * embalo;
    pose.campo = interpola(de.campo, alvo.campo, e) + 7 * Math.min(1, longe / 12) * meio;
    pose.rola = interpola(de.rola, 0, Math.min(1, k * 3)) - limita(lado * .02, -.045, .045) * meio;
    cam.escalaFigura = interpola(escalaDe, escalaDoModo(), suave(k));
    if (k >= 1) {
      copiaPose(pose, alvo); cam.escalaFigura = escalaDoModo();
      // o pouso tem peso: afunda um dedo e volta
      if (cam.modo === 'POSTO' || cam.modo === 'PERTO') cam.coice({ baixo: Math.min(.35, longe * .03), inclina: .06 });
      chega();
    }
  }

  // ───────── para onde se quer olhar agora ─────────
  /** Escreve `alvo`. Devolve true quando o replay acabou. @param {number} dt @param {number} alfa @param {Quadro} [q] */
  function miraAlvo(dt, alfa, q) {
    const pr = tres.aspect, nome = nomeDaCamera({ modo: cam.modo, posto: cam.posto, quadro: quadroDe });
    switch (cam.modo) {
      case 'GERAL': poseGeral(geral, ax, az, alvo); break;
      case 'PERTO': posePerto(px.x, pz.x, altura, giro, pr, alvo); break;
      case 'POSTE': return q ? poste.pose(q, pr, alvo) : (poseFixa('capa', pr, alvo), false);
      case 'PORTA':
        if (passeio >= 0) { posePasseio(passeio, pr, alvo); if (passeio < .8) mistura(alvo, posePorta(pr, 1, vista), 1 - suave(passeio / .8)); } else posePorta(pr, estado ? estado.porta.curso : 0, alvo);
        break;
      default: poseFixa(nome || 'capa', pr, alvo);
    }
    if (cam.modo === 'POSTO') {
      debrucaNaGaveta(cam.posto, gaveta.x, pr, alvo);
      // espiar é virar o pescoço: gira e o corpo vai um pouco junto
      if (espiada.x) { alvo.rumo += espiada.x * ESPIA; alvo.x += Math.cos(alvo.rumo) * espiada.x * .22; alvo.z -= Math.sin(alvo.rumo) * espiada.x * .22; }
    }
    if (cam.modo === 'RUA') { const d = suave(entrou / 9) * (quadroDe === 'equipe' ? .9 : .35); alvo.x += Math.sin(alvo.rumo) * d; alvo.z += Math.cos(alvo.rumo) * d; }
    return false;
  }
  function mistura(d, o, q) { d.x = interpola(d.x, o.x, q); d.y = interpola(d.y, o.y, q); d.z = interpola(d.z, o.z, q); d.rumo = interpolaRumo(d.rumo, o.rumo, q); d.inclina = interpola(d.inclina, o.inclina, q); d.campo = interpola(d.campo, o.campo, q); }

  function pessoa(/** @type {string|null} */ id) { const l = estado ? estado.pessoas : []; for (let i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }

  function acompanha(q, dt) {
    const p = pessoa(cam.pessoa);
    if (!p || p.z < -.1) { cam.vai({ modo: 'GERAL' }); return; }
    const x = interpola(p.xa, p.x, q.alfa), z = interpola(p.za, p.z, q.alfa);
    if (!encaixou) { encaixou = true; px.x = x; pz.x = z; px.v = pz.v = 0; altura = p.altura; if (cam.viajando) { posePerto(x, z, altura, giro, tres.aspect, alvo); prepara(); } }
    // mola crítica que mira um pouco à frente: não fica para trás de quem anda
    puxa(px, x + Math.sin(p.rumo) * p.vel * .27, SEGUE_HZ, 1, dt); puxa(pz, z + Math.cos(p.rumo) * p.vel * .27, SEGUE_HZ, 1, dt);
    if (giroVel) { giroAlvo += giroVel * dt; giroVel = persegue(giroVel, 0, .11, dt); if (Math.abs(giroVel) < .02) giroVel = 0; }
    giro = persegue(giro, giroAlvo, .022, dt);
  }

  /** Porta aberta na abertura do dia: a câmera entra sozinha e cumprimenta a equipe. */
  function conduz(dt) {
    if (!estado || estado.fase !== 'ABRIR' || cam.viajando || calma || estado.modo === 'livia') return;
    if (passeio < 0 && estado.porta.curso >= .995) { passeio = 0; cam.passeando = true; }
    if (passeio >= 0) passeio += dt;
  }

  /** Visão geral: embalo do dedo, beirada de borracha e ida até o alvo do teclado. */
  function desliza(dt) {
    if (segura) return;
    if (traX === traX) { ax = persegue(ax, traX, .07, dt); az = persegue(az, traZ, .07, dt); return; }
    if (avx || avz) { ax += avx * dt; az += avz * dt; avx = persegue(avx, 0, .12, dt); avz = persegue(avz, 0, .12, dt); if (Math.hypot(avx, avz) < .05) avx = avz = 0; }
    const lx = limita(ax, -geral.meioX, geral.meioX), lz = limita(az, -geral.meioZ, geral.meioZ);
    if (lx !== ax) { ax = persegue(ax, lx, .06, dt); avx = persegue(avx, 0, .03, dt); }
    if (lz !== az) { az = persegue(az, lz, .06, dt); avz = persegue(avz, 0, .03, dt); }
  }

  /** Nos dias 1 a 3 a câmera sobe sozinha de um posto sem freguês. */
  function volta(dt) {
    if (cam.modo !== 'POSTO' || cam.viajando || !estado || estado.dia > VIAGEM.voltaAteDia || estado.modo !== 'normal' || (estado.fase !== 'LOJA' && estado.fase !== 'ULTIMOS')) { parado = 0; return; }
    const p = estado.postos[cam.posto];
    if (cam.ocupada || espiaQuer || p.cliente || p.fila.length || p.fase === 'ABRINDO') { parado = 0; return; }
    parado += dt;
    if (parado >= VIAGEM.voltaSozinha) cam.vai({ modo: 'GERAL' });
  }

  /** O que tem inércia: espiada, chegar perto do ponto, gaveta, pancadas e respiro. */
  function peso(dt) {
    puxa(espiada, cam.modo === 'POSTO' ? espiaQuer : 0, 2.6, .85, dt); if (!espiaQuer && Math.abs(espiada.x) < 1e-4) espiada.x = 0;
    let quer = 0, troco = 0;
    if (cam.modo === 'POSTO' && estado && !cam.viajando) {
      const p = estado.postos[cam.posto], paga = /** @type {any} */ (p.obra).pagamento;
      if (p.fase === 'NA_MAO') quer = suave((p.progresso - .35) / .55);
      if (paga && paga.tipo === 'dinheiro' && paga.falta > 0) troco = 1;
    }
    puxa(perto, calma ? 0 : Math.max(quer, pertoMao), quer ? 1.1 : 2.2, .9, dt);
    puxa(gaveta, troco, 1.7, .86, dt); if (!troco && Math.abs(gaveta.x) < 1e-3) gaveta.x = 0;
    puxa(baixo, 0, 3.2, .42, dt); puxa(campoExtra, 0, 2.6, .5, dt); puxa(nodExtra, 0, 3.2, .45, dt);
    const solto = calma || cam.modo === 'POSTE' ? 0 : cam.ocupada ? 0 : cam.modo === 'CAPA' || cam.modo === 'RUA' ? 1 : cam.modo === 'GERAL' ? .5 : .4;
    respiro = persegue(respiro, solto, .35, dt);
  }

  function aponta() {
    copiaPose(vista, pose);
    const c = Math.cos(vista.inclina), dx = Math.sin(vista.rumo) * c, dy = -Math.sin(vista.inclina), dz = Math.cos(vista.rumo) * c;
    if (perto.x) { const d = perto.x * VIAGEM.aproxima * 4.3; vista.x += dx * d; vista.y += dy * d; vista.z += dz * d; }
    vista.y += baixo.x; vista.inclina += nodExtra.x; vista.campo += campoExtra.x;
    if (respiro > 1e-3) {
      const r = respiro, t = relogio;
      vista.x += Math.sin(t * .61) * .018 * r; vista.y += Math.sin(t * .93 + 1) * .013 * r;
      vista.rumo += Math.sin(t * .43 + 2) * .0032 * r; vista.inclina += Math.sin(t * .57) * .0024 * r;
    }
    paraTres(vista.x, vista.z, vista.y, tres.position);
    const ci = Math.cos(vista.inclina);
    olhar.set(tres.position.x + Math.sin(vista.rumo) * ci, tres.position.y - Math.sin(vista.inclina), tres.position.z - Math.cos(vista.rumo) * ci);
    tres.lookAt(olhar);
    if (vista.rola) tres.rotateZ(vista.rola);
    if (Math.abs(tres.fov - vista.campo) > 1e-4 || !encaixado) { encaixado = true; tres.fov = vista.campo; }
    tres.updateProjectionMatrix();
    tres.updateMatrixWorld();
  }
  let encaixado = false;

  /** Luz de gente por câmera (ARTE 16.2): 35° para o lado e 35° acima do eixo. */
  function ilumina(dt) {
    const nome = nomeDaCamera({ modo: cam.modo, posto: cam.posto, quadro: quadroDe });
    const lado = cam.modo === 'GERAL' ? GERAL.ladoLuz : cam.modo === 'PERTO' ? PERTO.ladoLuz : cam.modo === 'POSTE' ? POSTE.ladoLuz : CAMERAS[nome || 'capa'].ladoLuz;
    const volta = alvo.rumo + Math.PI, a = 35 * Math.PI / 180, r = Math.sin(volta + a) * lado > Math.sin(volta - a) * lado ? volta + a : volta - a, alto = Math.min(80 * Math.PI / 180, Math.max(0, alvo.inclina) + a), c = Math.cos(alto);
    luzAlvo.set(Math.sin(r) * c, Math.sin(alto), -Math.cos(r) * c);
    cam.luzGente.lerp(luzAlvo, dt > 0 ? 1 - Math.pow(.5, dt / .09) : 1).normalize();
  }

  /** Nada tampa o que importa (GDD 4.2): manda à cena os pontos que precisam aparecer. */
  function descobre() {
    let n = 0;
    const ponto = (id, onde) => { if (id && pessoa(id) && n < pontos.length) { gente.ponto(id, onde, pontos[n]); aVista[n] = pontos[n]; n++; } };
    if (cam.modo === 'PERTO') { ponto(cam.pessoa, 'cabeca'); ponto(cam.pessoa, 'peito'); ponto(cam.pessoa, 'cinturaF'); ponto(cam.pessoa, 'maoR'); } else if (cam.modo === 'POSTO' && estado) {
      const p = estado.postos[cam.posto];
      ponto(p.cliente, 'cabeca'); ponto(p.cliente, 'peito'); ponto(POSTOS_PLANTA[cam.posto].quem, 'cabeca'); ponto(POSTOS_PLANTA[cam.posto].quem, 'peito');
    } else if (cam.modo === 'GERAL' && estado) for (const p of POSTOS) ponto(POSTOS_PLANTA[p].quem, 'peito'); else if (cam.modo === 'POSTE' && replayDe) for (; n < 2; n++) aVista[n] = gente.ponto(replayDe, n ? 'cinturaF' : 'peito', pontos[n]);
    aVista.length = n;
    cena.reticula(aVista, tres);
  }

  // ───────── o que a loja faz com a câmera ─────────
  barramento.ouve('posto.ponto', e => {
    pertoMao = 0;
    if (cam.modo === 'POSTO' && cam.posto === e.posto && e.resultado === 'cravou') cam.coice({ campo: -26 });
  });
  barramento.ouve('porta.desceu', () => { if (cam.modo !== 'CAPA') cam.coice({ baixo: .55, inclina: .1 }); });
  barramento.ouve('puxao', e => {
    if (cam.modo !== 'PERTO' || cam.pessoa !== e.id) return;
    if (e.deu === 'certo') cam.coice({ campo: -70 }); else cam.coice({ baixo: .5, campo: e.deu === 'inocente' ? 40 : 0 });
  });
  for (const n of ['toque', 'toque.vazio', 'gesto']) barramento.ouve(n, () => { parado = 0; });
  barramento.ouve('livia.rodada', () => {
    const j = estado && estado.livia && estado.livia.jogo;
    if (j && j !== 'fim') cam.vai({ modo: 'LIVIA', posto: j === 'pao' ? 'padaria' : j === 'caixa' ? 'caixa2' : null, quadro: j === 'levar' || j === 'cecilia' ? j : null });
  });

  poseFixa('capa', tres.aspect, pose); aponta();
  return cam;
}
