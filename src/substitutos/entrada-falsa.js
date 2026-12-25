// Toque, arrasto e teclado em versão simples: um dedo, alvo travado ao encostar, um gesto por contexto (GDD 3).
/** @import {Entrada, CfgEntrada, Posto, Estado} from '../contratos/tipos.js' */
import { POSTOS_PLANTA } from '../contratos/planta.js';
import { MOEDAS } from '../contratos/comandos.js';
import { limita } from '../comum/mat.js';

const TOQUE_MS = 220, TOQUE_PX = 12, INCLINA_PX = 90, LEITOR_PX = 120, PUXA_PX = 40, SEGURA = .33;

/** @param {CfgEntrada} cfg @returns {Entrada} */
export function criaEntrada({ elemento, alvos, camera, manda, barramento }) {
  /** @type {Estado} */ let e = null;
  let ligada = true, dedo = null, guardado = null;
  elemento.style.touchAction = 'none';

  const gesto = (nome, fase, v, alvo) => barramento.emite('gesto', { gesto: nome, fase, v, alvo });
  const ultimoItem = () => { const c = camera.posto && /** @type {any} */ (e.postos[camera.posto].obra); return c && c.atual; };
  function passaItem(ms) { const item = ultimoItem(); if (item) manda({ c: 'caixa.passa', item, ms }); }

  function toca(a, x, y) {
    if (!a) { barramento.emite('toque.vazio', { x, y }); return; }
    barramento.emite('toque', { alvo: a.id, tipo: a.tipo });
    if (camera.modo === 'LIVIA') return manda({ c: 'livia.toque', alvo: String(a.ref ?? a.id) });
    const equipe = Object.keys(POSTOS_PLANTA).find(p => POSTOS_PLANTA[p].quem === a.ref);
    switch (a.tipo) {
      case 'posto': camera.vai({ modo: 'POSTO', posto: a.ref }); break;
      case 'pessoa': {
        if (equipe) { camera.vai({ modo: 'POSTO', posto: /** @type {Posto} */ (equipe) }); break; }
        const p = e.pessoas.find(q => q.id === a.ref);
        if (camera.modo === 'PERTO' && camera.pessoa === a.ref) manda({ c: 'ajuda', pessoa: a.ref });
        else if (camera.modo === 'GERAL' && p && p.fila) camera.vai({ modo: 'POSTO', posto: p.fila.posto });
        else camera.vai({ modo: 'PERTO', pessoa: a.ref });
        break;
      }
      case 'livia': manda({ c: 'livia.abraca' }); break;
      case 'vao': manda({ c: 'gustavo', tipo: 'repor', ref: a.ref }); break;
      case 'chao': { const c = e.chao.find(o => o.id === a.ref); if (c) manda({ c: 'gustavo', tipo: c.tipo, ref: c.id }); break; }
      case 'geladeira': manda({ c: 'geladeira', porta: a.ref }); break;
      case 'forno': case 'corrente': case 'latinha': case 'quadro': manda({ c: a.tipo }); break;
      case 'mortadela': manda({ c: 'frios.peca' }); break;
    }
  }

  /** O arrasto que cabe onde o dedo encostou. */
  function qual(y, a) {
    if (a && a.tipo === 'porta') return 'alca';
    if (camera.modo === 'PERTO') return a && a.tipo === 'pessoa' ? 'puxa' : 'gira';
    if (camera.modo !== 'POSTO') return null;
    if (y < innerHeight * .4) return 'espia';
    return camera.posto === 'padaria' ? 'inclina' : camera.posto === 'frios' ? 'vaivem' : 'cruzaLeitor';
  }
  function comeca(ev) {
    if (!ligada || dedo || !e || ev.button > 0) return;
    const a = alvos.em(ev.clientX, ev.clientY);
    dedo = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, t0: ev.timeStamp, a, g: qual(ev.clientY, a), anda: false, virada: ev.clientX, tVirada: ev.timeStamp, lado: 0, feito: false, y: ev.clientY };
    try { elemento.setPointerCapture(ev.pointerId); } catch { /* ponteiro de teste */ }
    if (dedo.g) { gesto(dedo.g, 'comeca', 0, a && a.id); camera.ocupada = true; }
    if (dedo.g === 'inclina') { gesto('inclina', 'move', SEGURA); manda({ c: 'pao.inclina', v: SEGURA }); }
  }
  function move(ev) {
    if (!dedo || ev.pointerId !== dedo.id) return;
    const d = dedo, dx = ev.clientX - d.x0, dy = ev.clientY - d.y0;
    if (Math.hypot(dx, dy) > TOQUE_PX) d.anda = true;
    if (d.g === 'inclina') { const v = limita(SEGURA + dy / INCLINA_PX * (1 - SEGURA)); gesto('inclina', 'move', v); manda({ c: 'pao.inclina', v }); }
    else if (d.g === 'vaivem') {
      const lado = Math.sign(ev.clientX - d.x);
      if (lado && lado !== d.lado) { if (d.lado) passada(d, ev); d.lado = lado; d.virada = d.x; d.tVirada = ev.timeStamp; }
      gesto('vaivem', 'move', limita(dx / 90, -1, 1));
    } else if (d.g === 'cruzaLeitor') { gesto('cruzaLeitor', 'move', limita(dx / LEITOR_PX, -1, 1)); if (Math.abs(dx) >= LEITOR_PX && !d.feito) { d.feito = true; passaItem(ev.timeStamp - d.t0); } }
    else if (d.g === 'espia') { const v = /** @type {-1|0|1} */ (Math.abs(dx) > 24 ? Math.sign(dx) : 0); camera.espia(v); gesto('espia', 'move', v); }
    else if (d.g === 'gira') { camera.gira((ev.clientX - d.x) * .008); gesto('gira', 'move', dx * .008); }
    else if (d.g === 'puxa') { const v = Math.hypot(dx, dy) / PUXA_PX; gesto('puxa', 'move', v, d.a.id); if (v >= 1 && !d.feito) { d.feito = true; const p = e.pessoas.find(q => q.id === d.a.ref); if (p && p.presos.length) manda({ c: 'puxa', pessoa: p.id, preso: 0 }); } }
    else if (d.g === 'alca') { const v = limita(-dy / (innerHeight * .3)); gesto('alca', 'move', v, d.a.id); porta(v); }
    d.x = ev.clientX; d.y = ev.clientY;
  }
  function porta(v) {
    if (e.fase === 'ABRIR') manda({ c: 'porta', abre: v }); else if (e.porta.alca && v > .5) manda({ c: 'porta', palmos: 1 });
  }
  function passada(d, ev) { const tam = limita(Math.abs(d.x - d.virada) / 120); if (tam > .08) manda({ c: 'frios.passada', tam, dur: Math.max(.05, (ev.timeStamp - d.tVirada) / 1000) }); }
  function acaba(ev, cancela = false) {
    if (!dedo || (ev && ev.pointerId !== dedo.id)) return;
    const d = dedo; dedo = null; camera.ocupada = false;
    const curto = ev && !d.anda && ev.timeStamp - d.t0 < TOQUE_MS;
    if (d.g) gesto(d.g, cancela ? 'cancela' : 'fim', 0, d.a && d.a.id);
    if (d.g === 'inclina') manda({ c: 'pao.inclina', v: 0 });
    if (d.g === 'vaivem' && ev && d.anda) passada(d, ev);
    if (d.g === 'espia') camera.espia(0);
    if (camera.modo === 'POSTO' && d.g && d.g !== 'espia') manda({ c: 'posto.solta', posto: camera.posto });
    if (e.fase === 'FECHAR' && d.anda && ev && ev.clientY - d.y0 > 80) manda({ c: 'porta', fecha: 1 });
    if (curto && !cancela) { if (camera.viajando) guardado = [d.a, d.x0, d.y0]; else toca(d.a, d.x0, d.y0); }
  }
  elemento.addEventListener('pointerdown', comeca); elemento.addEventListener('pointermove', move);
  elemento.addEventListener('pointerup', ev => acaba(ev)); elemento.addEventListener('pointercancel', ev => acaba(ev, true));
  elemento.addEventListener('contextmenu', ev => { ev.preventDefault(); if (camera.modo !== 'CAPA') camera.vai({ modo: 'GERAL' }); });
  addEventListener('blur', () => acaba(null, true));
  addEventListener('keydown', ev => {
    if (!e || !ligada || ev.repeat || ev.target !== document.body) return;
    const emJogo = ['GERAL', 'POSTO', 'PERTO'].includes(camera.modo), n = Number(ev.key);
    if (emJogo && n >= 1 && n <= 4) camera.vai({ modo: 'POSTO', posto: /** @type {Posto} */ (Object.keys(POSTOS_PLANTA).find(p => POSTOS_PLANTA[p].tecla === n)) });
    else if (emJogo && ev.key === 'Escape') { if (camera.modo !== 'GERAL') camera.vai({ modo: 'GERAL' }); }
    else if (/^[5-90]$/.test(ev.key)) manda({ c: 'caixa.moeda', valor: MOEDAS[(n || 10) - 5] });
    else if (ev.key === ' ') { if (camera.posto === 'padaria') manda({ c: 'pao.inclina', v: SEGURA }); else if (camera.posto && camera.posto !== 'frios') passaItem(200); else if (camera.pessoa) manda({ c: 'ajuda', pessoa: camera.pessoa }); }
    else if (/^Arrow(Left|Right)$/.test(ev.key) && camera.posto === 'frios') manda({ c: 'frios.passada', tam: 1, dur: .4 });
    else if (ev.key === 'p' && camera.pessoa) manda({ c: 'puxa', pessoa: camera.pessoa, preso: 0 });
  });
  addEventListener('keyup', ev => { if (ev.key === ' ' && camera.posto === 'padaria') { manda({ c: 'pao.inclina', v: 0 }); manda({ c: 'posto.solta', posto: 'padaria' }); } });
  barramento.ouve('cam.chegou', () => { if (guardado) { const g = guardado; guardado = null; toca(g[0], g[1], g[2]); } });

  return {
    quadro(q) { e = q.estado; alvos.usa(camera, e); if (dedo && dedo.g === 'inclina' && camera.posto !== 'padaria') acaba(null, true); },
    liga(b) { ligada = b; if (!b) acaba(null, true); }, modo() {},
  };
}
