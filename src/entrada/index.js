// Entrada (GDD 3, ARQUITETURA 14): um polegar, mouse ou teclado viram gesto na hora, comando para a simulação e destino para a câmera.
/** @import {Entrada, CfgEntrada, Alvo, Posto, Estado, Quadro} from '../contratos/tipos.js' */
/** @import {CameraA6} from '../camera/index.js' */
import { POSTOS_PLANTA } from '../contratos/planta.js';
import { limita } from '../comum/mat.js';
import * as G from './gestos.js';
import { criaVibra } from './vibra.js';
import { criaTeclado } from './teclado.js';
import { criaMarcas } from './marcas.js';

const DA_EQUIPE = /** @type {Record<string, Posto>} */ (Object.fromEntries(Object.entries(POSTOS_PLANTA).map(([p, d]) => [d.quem, p])));
/** Alvos que respondem já ao encostar: não há arrasto que comece neles. */
const NA_HORA = { moeda: 1, balas: 1 };
/** Faixa de cima do mergulho em que o arrasto espia. */
const TOPO = .4;
/** Curso da porta: fração da altura da tela que a abre inteira. */
const PORTA_TELA = .42;

/** @param {CfgEntrada} cfg @returns {Entrada} */
export function criaEntrada({ elemento, alvos, camera: camera_, manda, barramento }) {
  const camera = /** @type {CameraA6} */ (camera_);
  /** @type {Estado} */ let e = null;
  let ligada = true, livia = false, tocar = false;
  /** Um dedo só. @type {any} */ let dedo = null;
  /** @type {{a:Alvo|null, x:number, y:number}|null} */ let guardado = null;
  /** @type {any} */ let porta = null;            // porta andando sozinha depois que o dedo soltou
  let inclinaPresa = false, inclinaV = 0, inclinaMandada = -1, picoleNaMao = false, itemMandado = 0, tFalhou = -1, agora = 0;
  let mouseX = -1, mouseY = -1, cursor = '', veu = 0;

  const gesto = (nome, fase, v, mais) => barramento.emite('gesto', { gesto: nome, fase, v, ...mais });
  const { treme } = criaVibra({ barramento, camera });
  const marcas = criaMarcas({ elemento, alvos, camera });
  const obra = () => camera.posto ? /** @type {any} */ (e.postos[camera.posto].obra) : null;
  const noCaixa = () => !!camera.posto && camera.posto.startsWith('caixa');
  const temMola = a => a && a.tipo === 'porta';

  /** Brinquedo responde pelo nome dele; o resto da loja, pelo id inteiro. @param {Alvo} a */
  const daLivia = a => a.id.startsWith('livia:') ? String(a.ref) : a.id;

  // ───────── toque ─────────
  /** @param {Alvo|null} a @param {number} x @param {number} y */
  function toca(a, x = NaN, y = NaN) {
    if (!a) {
      picoleNaMao = false;
      if (camera.modo === 'PORTA' && camera.passeando) camera.vai({ modo: 'GERAL' });
      barramento.emite('toque.vazio', { x, y }); return;
    }
    barramento.emite('toque', { alvo: a.id, tipo: a.tipo });
    if (x === x) { marcas.onda(x, y); treme(7); }
    if (camera.modo === 'LIVIA') { manda({ c: 'livia.toque', alvo: daLivia(a) }); return; }
    switch (a.tipo) {
      case 'posto': camera.vai({ modo: 'POSTO', posto: a.ref }); break;
      case 'pessoa': {
        const p = e.pessoas.find(q => q.id === a.ref);
        if (picoleNaMao) { picoleNaMao = false; if (p && p.tipo === 'cliente') { manda({ c: 'picole', pessoa: p.id }); break; } }
        if (DA_EQUIPE[a.ref]) { if (e.postos[DA_EQUIPE[a.ref]].liberado) camera.vai({ modo: 'POSTO', posto: DA_EQUIPE[a.ref] }); break; }
        if (camera.modo === 'PERTO' && camera.pessoa === a.ref) manda({ c: 'ajuda', pessoa: a.ref });
        else if (camera.modo === 'GERAL' && p && p.fila) camera.vai({ modo: 'POSTO', posto: p.fila.posto });
        else if (p && (p.tipo === 'cliente' || p.tipo === 'entregador')) camera.vai({ modo: 'PERTO', pessoa: a.ref });
        break;
      }
      case 'livia': manda({ c: 'livia.abraca' }); break;
      case 'vao': manda({ c: 'gustavo', tipo: 'repor', ref: a.ref }); break;
      case 'chao': { const c = e.chao.find(o => o.id === a.ref); if (c) manda({ c: 'gustavo', tipo: c.tipo, ref: c.id }); break; }
      case 'geladeira': manda({ c: 'geladeira', porta: a.ref }); break;
      case 'forno': case 'corrente': case 'latinha': case 'quadro': manda({ c: a.tipo }); break;
      case 'saquinho': manda({ c: 'pao.pronto', lugar: a.ref }); break;
      case 'moeda': manda({ c: 'caixa.moeda', valor: a.ref }); break;
      case 'balas': manda({ c: 'caixa.balas' }); break;
      case 'mortadela': if (tocar) manda({ c: 'frios.peca' }); break;
      case 'porta': if (tocar || livia || camera.modo !== 'GERAL') puxaPorta(); break;
      case 'freezer': picoleNaMao = tocar; break;
      case 'preso': if (tocar) arranca(a); else if (camera.modo === 'PERTO') manda({ c: 'ajuda', pessoa: camera.pessoa }); break;
    }
  }
  /** @param {Alvo} a preso:ID:N */
  function arranca(a) { const [, pessoa, n] = a.id.split(':'); manda({ c: 'puxa', pessoa, preso: Number(n) }); }

  // ───────── porta de aço ─────────
  const curso = () => e.fase === 'FECHAR' ? 1 - e.porta.curso : e.porta.curso;
  function movePorta(v) { v = limita(v); if (e.fase === 'FECHAR') manda({ c: 'porta', fecha: v }); else manda({ c: 'porta', abre: v }); }
  /** A chapa tem peso: subindo, a mola leva; descendo, cai cada vez mais depressa. */
  function puxaPorta(v0 = 0) {
    if (camera.modo === 'CAPA') gesto('alca', 'comeca', 0, { alvo: 'porta.alca' });
    if (camera.modo === 'GERAL') { if (e.porta.alca) manda({ c: 'porta', palmos: 1 }); return; }
    if (porta) return;
    porta = { v: Math.max(v0, curso()), vel: .5, desce: e.fase === 'FECHAR' };
  }
  function andaPorta(dt) {
    if (!porta) return;
    if (camera.modo !== 'PORTA' || (e.fase !== 'ABRIR' && e.fase !== 'FECHAR')) { porta = null; return; }
    porta.vel += dt * (porta.desce ? 5.2 : 2.6); porta.v = Math.min(1, porta.v + porta.vel * dt);
    movePorta(porta.v); gesto('alca', 'move', porta.v, { alvo: 'porta.alca' });
    if (porta.v >= 1) { if (porta.desce) { camera.coice({ baixo: .7, inclina: .12 }); treme(160); } gesto('alca', 'fim', 1, { alvo: 'porta.alca' }); porta = null; }
  }

  // ───────── gestos ─────────
  /** O que o arrasto faria aqui. `ja` = começa ao encostar; senão espera o dedo andar. @returns {{g:string, ja:boolean}|null} */
  function qual(d) {
    const a = d.a, m = camera.modo;
    if (m === 'CAPA') return a && a.tipo === 'capa' ? null : { g: 'alca', ja: false };
    if (m === 'PORTA') return camera.passeando || porta || (e.fase !== 'ABRIR' && e.fase !== 'FECHAR') ? null : { g: 'alca', ja: true };
    if (m === 'GERAL') return a && a.tipo === 'freezer' ? { g: 'picole', ja: false } : temMola(a) ? { g: 'palmo', ja: true } : { g: 'arrasta', ja: false };
    if (m === 'PERTO') { const p = presoEm(d.x, d.y); if (p) { d.a = p; return { g: 'puxa', ja: true }; } return { g: 'gira', ja: false }; }
    if (m === 'LIVIA') return null;
    if (m !== 'POSTO') return null;
    if (a && a.tipo === 'mortadela') return { g: 'mortadela', ja: true };
    if (a && (a.tipo === 'saquinho' || NA_HORA[a.tipo])) return null;
    if (d.y0 < innerHeight * TOPO) return { g: 'espia', ja: false };
    const ja = !a || a.tipo === 'item';
    if (camera.posto === 'padaria') return { g: 'inclina', ja };
    if (camera.posto === 'frios') return { g: 'vaivem', ja };
    return obra().pagamento ? null : { g: 'cruzaLeitor', ja };
  }
  function presoEm(x, y) { const a = alvos.em(x, y, G.PRESO_PX); return a && a.tipo === 'preso' ? a : null; }

  const OCUPA = { inclina: 1, vaivem: 1, cruzaLeitor: 1, puxa: 1, picole: 1, mortadela: 1, alca: 1, palmo: 1, espia: 1 };
  /** Gestos que valem como trabalho no posto: ao soltar, a funcionária espera 1,5 s e retoma. */
  const TRABALHO = { inclina: 1, vaivem: 1, cruzaLeitor: 1 };

  const COMECA = {
    inclina(d) { if (inclinaPresa) { d.para = true; inclinaV = G.SEGURA; } G.inclina.comeca(d); inclinaV = d.v; inclinaPresa = false; mandaInclina(); gesto('inclina', 'comeca', d.v); },
    vaivem(d) { G.vaivem.comeca(d, innerWidth); gesto('vaivem', 'comeca', 0); },
    cruzaLeitor(d) { G.cruza.comeca(d); d.ladoAntes = 0; const o = obra(); gesto('cruzaLeitor', 'comeca', 0, { alvo: 'item:' + o.atual }); },
    puxa(d) { d.fora = false; gesto('puxa', 'comeca', 0, { alvo: d.a.id }); treme(6); },
    gira(d) { d.gx = d.x; d.soma = 0; gesto('gira', 'comeca', 0); },
    espia(d) { d.ev = 0; gesto('espia', 'comeca', 0); },
    alca(d) { d.v0 = camera.modo === 'CAPA' ? 0 : curso(); d.yPega = d.y; porta = null; gesto('alca', 'comeca', d.v0, { alvo: 'porta.alca' }); treme(12); },
    palmo(d) { d.fora = false; gesto('alca', 'comeca', 0, { alvo: 'porta.alca' }); },
    picole(d) { treme(8); gesto('picole', 'comeca', 0, { x: d.x, y: d.y, alvo: 'freezer' }); },
    mortadela(d) { d.fora = false; gesto('mortadela', 'comeca', 0, { alvo: 'mortadela' }); },
    arrasta(d) { d.gx = d.x; d.gy = d.y; },
  };
  const cortou = (tam, dur) => manda({ c: 'frios.passada', tam, dur });
  const MOVE = {
    inclina(d) { G.inclina.move(d); inclinaV = d.v; },
    vaivem(d) { G.vaivem.move(d, cortou); },
    cruzaLeitor(d) {
      G.cruza.move(d, ms => {
        const o = obra(), id = o.atual;
        // o mesmo produto não vai duas vezes antes de a simulação responder
        if (!id || id === itemMandado) return;
        itemMandado = id; manda({ c: 'caixa.passa', item: id, ms });
        gesto('cruzaLeitor', 'move', d.v, { alvo: 'item:' + id, passou: true });
      });
    },
    puxa(d) {
      const v = Math.hypot(d.x - d.x0, d.y - d.y0) / G.PUXA_PX;
      gesto('puxa', 'move', v, { alvo: d.a.id, x: d.x, y: d.y });
      if (v >= 1 && !d.fora) { d.fora = true; arranca(d.a); treme(20); }
    },
    gira(d) { const g = -(d.x - d.gx) / innerWidth * 2.9; d.gx = d.x; d.soma += g; camera.gira(g); gesto('gira', 'move', d.soma); },
    espia(d) {
      const v = limita(-(d.x - d.x0) / (Math.min(innerWidth, 520) * .3), -1, 1); camera.espiaLivre(v);
      const n = v > .5 ? 1 : v < -.5 ? -1 : 0; if (n !== d.ev) { d.ev = n; gesto('espia', 'move', n); treme(5); }
    },
    alca(d) { const v = limita(d.v0 + (e.fase === 'FECHAR' ? 1 : -1) * (d.y - d.yPega) / (innerHeight * PORTA_TELA)); d.v = v; if (camera.modo === 'PORTA') movePorta(v); gesto('alca', 'move', v, { alvo: 'porta.alca' }); },
    palmo(d) { const v = limita((d.y0 - d.y) / G.PALMO_PX); gesto('alca', 'move', v, { alvo: 'porta.alca' }); if (v >= 1 && !d.fora) { d.fora = true; manda({ c: 'porta', palmos: 1 }); } },
    picole(d) { const p = quemRecebe(d); gesto('picole', 'move', p ? 1 : .5, { x: d.x, y: d.y, alvo: p ? p.id : 'freezer' }); },
    mortadela(d) { const v = limita((d.y - d.y0) / G.MORTADELA_PX, -.3, 1); gesto('mortadela', 'move', v, { alvo: 'mortadela' }); if (v >= 1 && !d.fora) { d.fora = true; manda({ c: 'frios.peca' }); treme(24); } },
    arrasta(d) { camera.arrasta(d.x - d.gx, d.y - d.gy); d.gx = d.x; d.gy = d.y; },
  };
  const FIM = {
    inclina(d, cancela, curto) {
      // no ajuste "tocar em vez de segurar", o toque começa e o próximo para
      if (tocar && !cancela && !d.para && curto) { inclinaPresa = true; return; }
      soltaInclina(cancela);
    },
    vaivem(d, cancela) { if (!cancela) G.vaivem.fim(d, cortou); gesto('vaivem', cancela ? 'cancela' : 'fim', 0); },
    cruzaLeitor(d, cancela) { gesto('cruzaLeitor', cancela ? 'cancela' : 'fim', d.v, { alvo: 'item:' + obra().atual }); },
    puxa(d, cancela) { gesto('puxa', cancela ? 'cancela' : 'fim', d.fora ? 1 : 0, { alvo: d.a.id }); },
    gira(d) { camera.solta(-d.vx / innerWidth * 2.9); gesto('gira', 'fim', d.soma); },
    espia() { camera.espiaLivre(0); gesto('espia', 'fim', 0); },
    alca(d, cancela) {
      const desce = e.fase === 'FECHAR', embalo = desce ? d.vy : -d.vy;
      if (!cancela && (d.v > .3 || embalo > 420) && d.v < 1) { puxaPorta(d.v); return; }
      gesto('alca', cancela ? 'cancela' : 'fim', d.v || 0, { alvo: 'porta.alca' });
    },
    palmo(d, cancela) { gesto('alca', cancela ? 'cancela' : 'fim', d.fora ? 1 : 0, { alvo: 'porta.alca' }); },
    picole(d, cancela) { const p = cancela ? null : quemRecebe(d); gesto('picole', p ? 'fim' : 'cancela', p ? 1 : 0, { x: d.x, y: d.y, alvo: p ? p.id : 'freezer' }); if (p) { manda({ c: 'picole', pessoa: p.ref }); marcas.onda(d.x, d.y); } },
    mortadela(d, cancela) { gesto('mortadela', cancela ? 'cancela' : 'fim', d.fora ? 1 : 0, { alvo: 'mortadela' }); },
    arrasta(d) { camera.largaArrasto(d.vx, d.vy); },
  };
  function quemRecebe(d) { const a = alvos.em(d.x, d.y, 56); return a && a.tipo === 'pessoa' && !DA_EQUIPE[a.ref] && a.ref !== 'gustavo' ? a : null; }
  function mandaInclina() { if (inclinaV === inclinaMandada) return; if (inclinaMandada > 0 && Math.abs(inclinaV - inclinaMandada) <= .03 && inclinaV < 1) return; inclinaMandada = inclinaV; manda({ c: 'pao.inclina', v: inclinaV }); }
  function soltaInclina(cancela = false) { inclinaPresa = false; inclinaV = 0; inclinaMandada = 0; manda({ c: 'pao.inclina', v: 0 }); gesto('inclina', cancela ? 'cancela' : 'fim', 0); }

  function comecaGesto(d) {
    const g = d.quer.g; d.quer = null; d.g = g;
    if (OCUPA[g]) camera.ocupada = true;
    COMECA[g](d);
  }

  // ───────── ponteiro ─────────
  /** Decide o que o dedo quer aqui; ao fim de uma viagem, chama de novo com o dedo já na tela. */
  function pousa(d) {
    d.x0 = d.x; d.y0 = d.y; d.t0 = d.t; d.espera = false;
    d.quer = qual(d);
    if (d.a && NA_HORA[d.a.tipo] && camera.modo === 'POSTO') { toca(d.a, d.x, d.y); d.feito = true; return; }
    if (camera.modo === 'LIVIA') { d.feito = true; toca(d.a, d.x, d.y); if (d.a && d.a.id.startsWith('livia:')) { d.segurando = daLivia(d.a); d.segurou = false; } return; }
    if (d.quer && d.quer.ja) comecaGesto(d);
  }
  function encosta(/** @type {PointerEvent} */ ev) {
    if (!ligada || !e) return;
    if (ev.button === 2) { if (['POSTO', 'PERTO'].includes(camera.modo)) camera.vai({ modo: 'GERAL' }); return; }
    if (dedo || ev.button > 0) return;                       // o segundo dedo não existe
    if (document.activeElement && document.activeElement !== document.body) /** @type {HTMLElement} */ (document.activeElement).blur();
    teclas.foco = null;
    alvos.usa(camera, e);
    const x = ev.clientX, y = ev.clientY, t = ev.timeStamp;
    dedo = { id: ev.pointerId, x, y, t, x0: x, y0: y, t0: t, xv: x, yv: y, tv: t, vx: 0, vy: 0, a: vale(alvos.em(x, y)), g: null, quer: null, andou: false, feito: false, espera: false };
    try { elemento.setPointerCapture(ev.pointerId); } catch { /* ponteiro de teste */ }
    if (camera.viajando && camera.modo !== 'PORTA' && camera.modo !== 'CAPA') { dedo.espera = true; return; }
    guardado = null;
    pousa(dedo);
  }
  /** No próprio posto, a funcionária e quem está sendo atendido são cenário do gesto, não alvo. @param {Alvo|null} a */
  function vale(a) {
    if (!a || camera.modo !== 'POSTO' || a.tipo !== 'pessoa') return a;
    return DA_EQUIPE[a.ref] === camera.posto || e.postos[camera.posto].cliente === a.ref ? null : a;
  }
  function amostra(d, x, y, t) {
    d.x = x; d.y = y; d.t = t; G.velocidade(d);
    if (d.espera || d.feito) return;
    if (!d.andou && Math.hypot(x - d.x0, y - d.y0) > G.TOQUE_PX) d.andou = true;
    if (d.quer && d.andou && (d.quer.g !== 'alca' || d.y0 - d.y > G.TOQUE_PX)) comecaGesto(d);
    if (d.g) MOVE[d.g](d);
  }
  function anda(/** @type {PointerEvent} */ ev) {
    if (!dedo) { if (ev.pointerType === 'mouse') { mouseX = ev.clientX; mouseY = ev.clientY; } return; }
    if (ev.pointerId !== dedo.id || !e) return;
    const junto = ev.getCoalescedEvents ? ev.getCoalescedEvents() : null;
    if (junto && junto.length > 1) for (const c of junto) { if (dedo) amostra(dedo, c.clientX, c.clientY, c.timeStamp || ev.timeStamp); } else amostra(dedo, ev.clientX, ev.clientY, ev.timeStamp);
    if (dedo && dedo.g === 'inclina') avisaInclina();
    if (dedo && dedo.g === 'vaivem') gesto('vaivem', 'move', dedo.v, { p: dedo.p, lado: dedo.lado });
    if (dedo && dedo.g === 'cruzaLeitor') gesto('cruzaLeitor', 'move', dedo.v, { alvo: 'item:' + obra().atual });
  }
  function avisaInclina() { gesto('inclina', 'move', inclinaV); }
  /** @param {PointerEvent|null} ev @param {boolean} [cancela] */
  function larga(ev, cancela = false) {
    if (!dedo || (ev && ev.pointerId !== dedo.id)) return;
    const d = dedo;
    if (ev && !cancela && (ev.clientX !== d.x || ev.clientY !== d.y)) amostra(d, ev.clientX, ev.clientY, ev.timeStamp); else if (ev) d.t = ev.timeStamp;
    dedo = null;
    const parado = !d.andou, curto = parado && d.t - d.t0 < G.TOQUE_MS;
    if (d.segurou) manda({ c: 'livia.segura', alvo: d.segurando, liga: false });
    if (d.g) {
      if (d.t - d.tv > 90) d.vx = d.vy = 0;                    // parou antes de soltar: sem embalo
      FIM[d.g](d, cancela, curto);
      if (TRABALHO[d.g] && camera.posto && !inclinaPresa) manda({ c: 'posto.solta', posto: camera.posto });
    }
    camera.ocupada = inclinaPresa;
    if (cancela || d.feito) return;
    if (d.espera) { if (parado) guardado = { a: d.a, x: d.x0, y: d.y0 }; return; }
    // tocar numa coisa e demorar para soltar também é tocar
    if (parado && (!d.g || (curto && !TRABALHO[d.g] && d.g !== 'puxa'))) { if (d.g !== 'palmo' || tocar || livia) toca(d.a, d.x0, d.y0); } else if (d.g === 'puxa' && curto) toca(d.a, d.x0, d.y0);
    else if (d.a && d.a.tipo === 'saquinho') toca(d.a, d.x0, d.y0);
  }
  const some = () => { larga(null, true); if (inclinaPresa) { soltaInclina(true); camera.ocupada = false; } teclas.larga(); };

  const teclas = criaTeclado({
    camera, alvos, manda, gesto, toca: a => toca(a), solta: some, ligada: () => ligada, estado: () => e, livre: () => !dedo && !inclinaPresa, puxaPorta: () => { if (camera.modo === 'PORTA' && camera.passeando) camera.vai({ modo: 'GERAL' }); else puxaPorta(); },
    noTeclado: () => marcas.diz(alvos.pega(teclas.foco || '')),
  });

  // ───────── ligações ─────────
  const bloqueia = ev => { if (ev.cancelable) ev.preventDefault(); };
  /** @type {[EventTarget, string, (ev:any)=>void, any?][]} */
  const ouvidos = [
    [elemento, 'pointerdown', encosta], [elemento, 'pointermove', anda], [elemento, 'pointerup', ev => larga(ev)], [elemento, 'pointercancel', ev => larga(ev, true)], [elemento, 'lostpointercapture', ev => larga(ev, true)],
    [elemento, 'wheel', ev => { bloqueia(ev); if (ligada && e && !dedo && ev.deltaY > 8 && ['POSTO', 'PERTO'].includes(camera.modo) && !camera.viajando) camera.vai({ modo: 'GERAL' }); }, { passive: false }],
    [elemento, 'contextmenu', bloqueia], [elemento, 'selectstart', bloqueia], [elemento, 'dragstart', bloqueia],
    [window, 'blur', some], [document, 'visibilitychange', () => { if (document.hidden) some(); }],
    // a página nunca amplia: pinça, toque duplo e gesto do Safari
    [document, 'touchmove', ev => { if (ev.touches.length > 1) bloqueia(ev); }, { passive: false }],
    [document, 'gesturestart', bloqueia, { passive: false }], [document, 'gesturechange', bloqueia, { passive: false }], [document, 'dblclick', bloqueia, { passive: false }],
    [document, 'touchend', ev => { const t = ev.timeStamp, rapido = t - ultimoToque < 400; ultimoToque = t; if (rapido && !(ev.target instanceof Element && ev.target.closest('button,a,input,select,label,[role=switch]'))) bloqueia(ev); }, { passive: false }],
  ];
  let ultimoToque = -1e9;
  for (const [o, n, f, op] of ouvidos) o.addEventListener(n, f, op);
  elemento.style.touchAction = 'none'; elemento.style.userSelect = 'none'; elemento.style.setProperty('-webkit-user-select', 'none'); elemento.style.setProperty('-webkit-touch-callout', 'none');

  const fins = [
    barramento.ouve('cam.partiu', () => { if (dedo && dedo.g) { const g = dedo.g; if (g !== 'alca') { larga(null, true); } } picoleNaMao = false; if (inclinaPresa) { soltaInclina(true); camera.ocupada = false; } }),
    barramento.ouve('cam.chegou', () => {
      if (dedo && dedo.espera) { if (!dedo.andou) { alvos.usa(camera, e); if (!dedo.a) dedo.a = vale(alvos.em(dedo.x, dedo.y)); if (camera.modo === 'POSTO' && !(dedo.a && NA_HORA[dedo.a.tipo])) pousa(dedo); } return; }
      if (!guardado) return;
      const g = guardado; guardado = null; alvos.usa(camera, e);
      toca(g.a && alvos.lista().includes(g.a) ? g.a : vale(alvos.em(g.x, g.y)), g.x, g.y);
    }),
    barramento.ouve('app.tamanho', () => some()), barramento.ouve('app.pausa', x => { if (x.liga) some(); }), barramento.ouve('app.estado', x => { porta = null; guardado = null; itemMandado = 0; if (x.para === 'CAPA') some(); }),
    barramento.ouve('caixa.falha', () => { tFalhou = agora; }), barramento.ouve('caixa.bip', () => { itemMandado = 0; }),
    barramento.ouve('ajuste', x => { if (x.ajuste === 'tocar') { tocar = !!x.valor; if (inclinaPresa) soltaInclina(true); } if (x.ajuste === 'contraste') marcas.contraste(!!x.valor); if (x.ajuste === 'livia') livia = !!x.valor; }),
  ];

  return {
    /** @param {Quadro} q */
    quadro(q) {
      e = q.estado; livia = e.modo === 'livia'; agora += q.dt;
      alvos.usa(camera, e);
      const d = dedo;
      if (d && !d.espera && !d.feito) {
        // encostou em cima de uma pessoa ao fundo e segurou: era trabalho mesmo
        if (d.quer && !d.quer.ja && TRABALHO[d.quer.g] && performance.now() - d.t0 > G.TOQUE_MS) comecaGesto(d);
        if (d.g === 'inclina' || d.g === 'vaivem' || d.g === 'cruzaLeitor') { if (camera.modo !== 'POSTO') larga(null, true); }
      }
      if (d && d.segurando && !d.segurou && performance.now() - d.t0 > 350) { d.segurou = true; manda({ c: 'livia.segura', alvo: d.segurando, liga: true }); }
      if (inclinaPresa && (camera.modo !== 'POSTO' || camera.posto !== 'padaria')) { soltaInclina(true); camera.ocupada = false; }
      if ((dedo && dedo.g === 'inclina') || inclinaPresa) mandaInclina();
      // o produto que falhou volta em 0,4 s e pode passar de novo
      if (tFalhou >= 0 && agora - tFalhou > .3) { tFalhou = -1; itemMandado = 0; }
      if (noCaixa() && obra().atual !== itemMandado && tFalhou < 0) itemMandado = 0;
      andaPorta(q.dt);
      teclas.quadro(q.dt);
      marcas.quadro(teclas.foco && !camera.viajando ? alvos.pega(teclas.foco) : null);
      if (veu !== camera.veu) { veu = camera.veu; elemento.style.opacity = veu > 0 ? String(1 - veu) : ''; }
      if (mouseX >= 0 && !dedo) {
        const a = camera.viajando ? null : alvos.em(mouseX, mouseY, 30), c = a ? 'pointer' : camera.modo === 'GERAL' || camera.modo === 'PERTO' ? 'grab' : camera.modo === 'POSTO' && mouseY > innerHeight * TOPO ? 'grab' : '';
        if (c !== cursor) elemento.style.cursor = cursor = c;
      } else if (dedo && cursor === 'grab') elemento.style.cursor = cursor = 'grabbing';
    },
    liga(b) { ligada = b; if (!b) some(); },
    modo(nome) { livia = nome === 'livia'; },
    descarta() { for (const [o, n, f, op] of ouvidos) o.removeEventListener(n, f, op); for (const f of fins) f(); teclas.descarta(); marcas.descarta(); },
  };
}
