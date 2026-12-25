// Teclado (GDD 3.3): os mesmos gestos do dedo, com o mesmo caminho até a simulação. Botões da interface são HTML e ficam com o navegador.
/** @import {Alvo, Alvos, Posto, Estado} from '../contratos/tipos.js' */
/** @import {CameraA6} from '../camera/index.js' */
import { POSTOS_PLANTA } from '../contratos/planta.js';
import { MOEDAS } from '../contratos/comandos.js';
import { limita } from '../comum/mat.js';
import { SEGURA } from './gestos.js';

const DA_TECLA = /** @type {Record<string, Posto>} */ (Object.fromEntries(Object.entries(POSTOS_PLANTA).map(([p, d]) => [String(d.tecla), p])));
const SETAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** Tempo do produto no leitor quando se passa pela tecla; o ovo vai mais devagar. */
const PASSA_MS = 170, OVO_MS = 230;
/** Segurar a seta por este tempo corta a passada inteira; menos que isso, sai lasca. */
const FATIA_S = .34;

/** @param {{camera:CameraA6, alvos:Alvos, manda:(c:any)=>void, gesto:(g:string,fase:string,v:number,mais?:object)=>void, toca:(a:Alvo)=>void, solta:()=>void, ligada:()=>boolean, estado:()=>Estado, livre:()=>boolean, puxaPorta:()=>void, noTeclado:()=>void}} cfg */
export function criaTeclado({ camera, alvos, manda, gesto, toca, solta, ligada, estado, livre, puxaPorta, noTeclado }) {
  const baixas = new Set(), pr = { x: 0, y: 0, atras: false };
  /** @type {string|null} */ let foco = null;
  let v = 0, inclinando = false, mandado = -1;
  let corte = null, tFim = 0, passa = null;   // seta do frios segura; produto a caminho do leitor

  const daVez = () => { const o = camera.posto && /** @type {any} */ (estado().postos[camera.posto].obra); return o && o.esteira ? o.esteira.find(i => i.id === o.atual && !i.passou) : null; };
  const noPosto = p => camera.modo === 'POSTO' && !camera.viajando && camera.posto === p;
  const noCaixa = () => camera.modo === 'POSTO' && !camera.viajando && !!camera.posto && camera.posto.startsWith('caixa');

  /** Alvo mais perto na direção da seta, preferindo quem está em linha. */
  function escolhe([dx, dy]) {
    const lista = alvos.lista(); if (!lista.length) return;
    const atual = foco && lista.find(a => a.id === foco), v3 = camera.tres.position.clone();
    const onde = a => { a.ponto(v3); camera.paraTela(v3, pr); return [pr.x, pr.y]; };
    const [x0, y0] = atual ? onde(atual) : [innerWidth / 2 - dx * innerWidth / 2, innerHeight / 2 - dy * innerHeight / 2];
    let melhor = null, nota = Infinity;
    for (const a of lista) {
      if (a === atual) continue;
      const [x, y] = onde(a), frente = (x - x0) * dx + (y - y0) * dy, lado = Math.abs((x - x0) * dy) + Math.abs((y - y0) * dx);
      if (frente < 4) continue;
      const n = frente + lado * 2.2; if (n < nota) { nota = n; melhor = a; }
    }
    if (!melhor) return;
    foco = melhor.id; noTeclado();
    melhor.ponto(v3); camera.traz(v3.x, -v3.z);
  }

  function desce(/** @type {KeyboardEvent} */ ev) {
    const e = estado(), t = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key, onde = /** @type {HTMLElement} */ (ev.target);
    if (!e || !ligada() || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const emBotao = onde.closest && onde.closest('button,a,input,select,textarea,[role=switch],[role=dialog]');
    if (emBotao && (onde.matches('input,select,textarea') || t === ' ' || t === 'Enter' || SETAS[t])) return;
    const emJogo = ['GERAL', 'POSTO', 'PERTO'].includes(camera.modo), serve = () => { ev.preventDefault(); ev.stopImmediatePropagation(); };
    if (ev.repeat) { if (t === ' ' || SETAS[t]) ev.preventDefault(); return; }
    baixas.add(t);

    if (emJogo && DA_TECLA[t]) { serve(); const p = DA_TECLA[t]; if (e.postos[p].liberado) { solta(); camera.vai({ modo: 'POSTO', posto: p }); } return; }
    if (t === 'Escape' && emJogo && camera.modo !== 'GERAL') { serve(); solta(); camera.vai({ modo: 'GERAL' }); return; }
    if (camera.modo === 'CAPA' || camera.modo === 'PORTA') { if (t === ' ' || t === 'Enter' || SETAS[t]) { serve(); puxaPorta(); } return; }
    if (camera.modo === 'LIVIA') {
      if (SETAS[t]) { serve(); escolhe(SETAS[t]); } else if (t === ' ' || t === 'Enter') { serve(); const a = (foco && alvos.lista().find(x => x.id === foco)) || alvos.lista().find(x => x.id.startsWith('livia:')); if (a) toca(a); }
      return;
    }
    if (!emJogo) return;
    if (/^[05-9]$/.test(t) && noCaixa()) { serve(); manda({ c: 'caixa.moeda', valor: MOEDAS[(Number(t) || 10) - 5] }); return; }
    if (t === 'b' && noCaixa()) { serve(); manda({ c: 'caixa.balas' }); return; }
    if (t === 'm' && noPosto('frios')) { serve(); manda({ c: 'frios.peca' }); return; }
    if (t === ' ') {
      serve();
      if (camera.modo === 'PERTO') manda({ c: 'ajuda', pessoa: camera.pessoa });
      else if (noCaixa()) { const i = daVez(); if (i && !passa && livre()) { passa = { item: i.id, ms: i.item === 'ovos' ? OVO_MS : PASSA_MS, t: 0, lado: passa ? -passa.lado : 1 }; camera.ocupada = true; gesto('cruzaLeitor', 'comeca', 0, { alvo: 'item:' + i.id }); } } else if (camera.modo === 'GERAL' && foco) { const a = alvos.pega(foco); if (a) toca(a); }
      return;
    }
    if (t === 'Enter') { const a = foco && alvos.lista().find(x => x.id === foco); if (a) { serve(); toca(a); foco = null; } return; }
    if (t === 'p' && camera.modo === 'PERTO') { serve(); const p = e.pessoas.find(x => x.id === camera.pessoa); if (p && p.presos.length) { gesto('puxa', 'comeca', 0, { alvo: `preso:${p.id}:0` }); gesto('puxa', 'move', 1, { alvo: `preso:${p.id}:0` }); manda({ c: 'puxa', pessoa: p.id, preso: 0 }); gesto('puxa', 'fim', 1, { alvo: `preso:${p.id}:0` }); } return; }
    if (SETAS[t]) {
      serve();
      if (camera.modo === 'GERAL') escolhe(SETAS[t]);
      else if (noPosto('frios') && SETAS[t][0] && livre()) { if (corte) fatia(); corte = { lado: SETAS[t][0], t: 0 }; if (!cortando) { cortando = true; gesto('vaivem', 'comeca', 0); camera.ocupada = true; } }
    }
  }
  let cortando = false, carro = 0, relogio = 0;

  function fatia() {
    const tam = limita(corte.t / FATIA_S, .1, 1); corte = null;
    manda({ c: 'frios.passada', tam, dur: Math.min(1.2, Math.max(.05, relogio - tFim)) }); tFim = relogio;
  }
  function sobe(/** @type {KeyboardEvent} */ ev) {
    const t = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key; baixas.delete(t);
    if (corte && SETAS[t] && SETAS[t][0] === corte.lado) fatia();
  }
  addEventListener('keydown', desce); addEventListener('keyup', sobe);

  return {
    /** Alvo escolhido com as setas, para o anel. */
    get foco() { return foco; }, set foco(x) { foco = x; },
    larga() { baixas.clear(); corte = null; passa = null; if (inclinando || cortando) { inclinando = cortando = false; v = 0; } },
    quadro(dt) {
      relogio += dt;
      // assadeira: espaço segura; seta para baixo inclina mais
      const quer = noPosto('padaria') && livre() ? baixas.has('ArrowDown') ? 1 : baixas.has(' ') ? SEGURA : 0 : 0;
      if (quer && !inclinando) { inclinando = true; v = SEGURA; mandado = -1; camera.ocupada = true; gesto('inclina', 'comeca', v); }
      if (inclinando) {
        if (!quer) { inclinando = false; camera.ocupada = false; gesto('inclina', 'fim', 0); manda({ c: 'pao.inclina', v: 0 }); manda({ c: 'posto.solta', posto: 'padaria' }); } else {
          v += limita(quer - v, -dt * 4, dt * 3.2);
          if (Math.abs(v - mandado) > .03) { mandado = v; manda({ c: 'pao.inclina', v }); }
          gesto('inclina', 'move', v);
        }
      }
      if (cortando) {
        if (corte) { corte.t += dt; carro = limita(carro + corte.lado * dt * 2 / FATIA_S, -1, 1); gesto('vaivem', 'move', carro, { p: limita(corte.t / FATIA_S), lado: corte.lado }); } else if (relogio - tFim > .25 || !noPosto('frios')) { cortando = false; carro = 0; camera.ocupada = false; gesto('vaivem', 'fim', 0); manda({ c: 'posto.solta', posto: 'frios' }); }
      }
      if (passa) {
        passa.t += dt * 1000; const k = Math.min(1, passa.t / passa.ms);
        gesto('cruzaLeitor', 'move', k * passa.lado, { alvo: 'item:' + passa.item });
        if (k >= 1) { manda({ c: 'caixa.passa', item: passa.item, ms: passa.ms }); gesto('cruzaLeitor', 'fim', passa.lado, { alvo: 'item:' + passa.item, passou: true }); camera.ocupada = false; if (camera.posto) manda({ c: 'posto.solta', posto: camera.posto }); passa = null; }
      }
      if (camera.modo === 'PERTO') { const g = (baixas.has('ArrowRight') ? 1 : 0) - (baixas.has('ArrowLeft') ? 1 : 0); if (g) camera.gira(g * dt * 2.4); }
    },
    descarta() { removeEventListener('keydown', desce); removeEventListener('keyup', sobe); },
  };
}
