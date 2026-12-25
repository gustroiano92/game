// Laço do jogo (ARQUITETURA 6.5): simulação em passos fixos de 1/30 s, imagem interpolada.
/** @import {Sim, Quadro, Peca, Barramento, Camera, Qualidade, Evento} from '../contratos/tipos.js' */
/** @import {Comando} from '../contratos/comandos.js' */
import { PASSO } from './registro.js';
import { anotaErro } from '../comum/util.js';

/** @param {{barramento:Barramento, camera:Camera, qualidade:Qualidade, desenha:()=>void, antes?:(q:Quadro)=>void,
 *   pecas:{nome:string, peca:Peca}[], aposPasso:(eventos:Evento[])=>void}} cfg  pecas já na ordem do quadro */
export function criaLaco({ barramento, camera, qualidade, desenha, antes, pecas, aposPasso }) {
  /** @type {Comando[]} */ const comandos = [];
  /** @type {Quadro} */ const q = { alfa: 0, dt: 0, t: 0, estado: null, camera, qualidade, replay: null };
  let ultimo = 0, acumulado = 0, fora = 0, pedido = 0, desenhado = 0;
  const falhas = new Map();

  const laco = {
    /** @type {Sim|null} */ sim: null,
    corre: false,          // a simulação anda? (falso na capa, na rua e no replay)
    escala: 1,             // só apresentação: 0 na pausa; 0,35 no puxão certo; mais em ?vel=
    congelado: false,      // QA: só avanca() mexe
    q, comeca, para, poe, manda, avanca, desenhaUm,
    medidas: { passoMs: 0, genteMs: 0, intervalos: new Float32Array(120), n: 0 },
  };

  /** Troca o dia. @param {Sim|null} sim */
  function poe(sim) { laco.sim = sim; q.estado = sim ? sim.estado : null; acumulado = 0; fora = 0; comandos.length = 0; }
  /** @param {Comando} c */
  function manda(c) { if (laco.sim && laco.corre) comandos.push(c); }

  function passo() {
    const t0 = performance.now(), eventos = laco.sim.passo();
    laco.medidas.passoMs += (performance.now() - t0 - laco.medidas.passoMs) * .05;
    barramento.entrega(eventos);
    aposPasso(eventos);
  }
  function entregaComandos() {
    for (let i = 0; i < comandos.length; i++) laco.sim.comando(comandos[i]);
    comandos.length = 0;
  }
  // uma peça com defeito não pode apagar a tela: anota uma vez e segue
  function chama(nome, peca) {
    try { peca.quadro(q); } catch (e) { if (!falhas.has(nome)) { falhas.set(nome, 1); anotaErro(e, nome + '.quadro'); } }
  }
  function apresenta(dt) {
    q.dt = dt;
    q.alfa = laco.corre ? acumulado / PASSO : 1;
    q.t = q.estado.t + (laco.corre ? acumulado : fora);
    if (antes) antes(q);
    for (let i = 0; i < pecas.length; i++) {
      if (pecas[i].nome === 'gente') {
        const t0 = performance.now(); chama('gente', pecas[i].peca);
        laco.medidas.genteMs += (performance.now() - t0 - laco.medidas.genteMs) * .05;
      } else chama(pecas[i].nome, pecas[i].peca);
    }
  }

  function quadro(agora) {
    pedido = requestAnimationFrame(quadro);
    if (laco.congelado || !laco.sim) { ultimo = agora; desenhado = agora; return; }
    // 30 qps num aparelho de 60 a 120 Hz, e no máximo 60 numa tela de 120
    if (agora - desenhado < (qualidade.perfil.alvo === 30 ? 27 : 9.5)) return;
    const intervalo = agora - desenhado; desenhado = agora;
    qualidade.mede(intervalo, !document.hidden && !camera.viajando);
    laco.medidas.intervalos[laco.medidas.n++ % 120] = intervalo;

    const dt = Math.min((agora - ultimo) / 1000, .1); ultimo = agora;
    if (laco.corre) {
      entregaComandos();
      const teto = 4 * Math.max(1, laco.escala);
      acumulado += dt * laco.escala;
      for (let n = 0; acumulado >= PASSO && n < teto && laco.corre; n++) { acumulado -= PASSO; passo(); }
      if (acumulado >= PASSO) acumulado = 0;      // engasgou: perde tempo, nunca acelera
    } else fora += dt * Math.min(1, laco.escala);
    apresenta(dt);
    desenha();
  }

  function comeca() { if (!pedido) { ultimo = desenhado = performance.now(); pedido = requestAnimationFrame(quadro); } }
  function para() { cancelAnimationFrame(pedido); pedido = 0; }

  /** Só QA: avança em passos sem desenhar; câmera e entrada andam junto, porque a chegada da câmera é comando.
   * No fim, assenta a apresentação e desenha um quadro. @param {number} seg @param {(e:Evento[])=>boolean} [para] */
  function avanca(seg, para) {
    const total = Math.round(seg / PASSO);
    let deu = false;
    for (let i = 0; i < total && !deu; i++) {
      if (laco.corre) { entregaComandos(); passoContado(); }
      else fora += PASSO;
      q.dt = PASSO; q.alfa = 1; q.t = q.estado.t + (laco.corre ? 0 : fora);
      if (antes) antes(q);
      for (const p of pecas) if (p.nome === 'camera' || p.nome === 'entrada') chama(p.nome, p.peca);
      if (para && para(ultimos)) deu = true;
    }
    acumulado = laco.corre ? PASSO * .9999 : 0;   // alfa 1: a imagem é a do último passo
    for (let i = Math.min(8, Math.ceil(seg * 10)); i > 0; i--) apresenta(.1);
    acumulado = 0;
    desenha();
    return deu;
  }
  /** @type {Evento[]} */ let ultimos = [];
  function passoContado() {
    const eventos = laco.sim.passo();
    ultimos = eventos.slice();
    barramento.entrega(ultimos); aposPasso(ultimos);
  }
  function desenhaUm() { if (q.estado) { apresenta(0); desenha(); } }

  return laco;
}
