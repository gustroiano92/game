// Ganchos de teste: window.__jogo (ARQUITETURA 23). Sempre {versao, erros, faltando}; o resto só com ?qa=1.
/** @import {Evento, Robo, Sim, Destino} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { criaRobo, perfilDe } from './registro.js';
import { erroDoEvento, EVENTOS, EVENTOS_APP } from '../contratos/eventos.js';
import { erroDoComando } from '../contratos/comandos.js';
import { OBSTACULOS, VAGAS, POSTOS_PLANTA, SAIDAS, ENTRADA } from '../contratos/planta.js';
import { paraTres } from '../comum/mat.js';

const TODOS = { ...EVENTOS, ...EVENTOS_APP };

/** @param {string|null} versao */
export function base(versao) {
  const jogo = window.__jogo = /** @type {any} */ ({ versao, erros: [], faltando: [] });
  addEventListener('error', e => jogo.erros.push(String(e.error && e.error.stack || e.message)));
  addEventListener('unhandledrejection', e => jogo.erros.push('promessa: ' + String(e.reason && e.reason.stack || e.reason)));

  const avisos = [], guardados = /** @type {Evento[]} */ ([]);
  const avisa = m => { if (m && avisos.length < 200 && !avisos.includes(m)) avisos.push(m); };
  return {
    jogo, avisos, guardados,
    /** @type {Robo|null} */ robo: null,
    /** @param {Evento} e */
    vigia(e) { avisa(erroDoEvento(e, TODOS)); if (guardados.length > 30000) guardados.splice(0, 10000); guardados.push({ ...e }); },
    confere(c) { avisa(erroDoComando(c)); },
    /** O robô, depois de cada passo. @param {Sim} sim @param {Evento[]} eventos */
    joga(sim, eventos) { if (this.robo) for (const c of this.robo.passo(sim.estado, eventos, sim.qa)) { avisa(erroDoComando(c)); sim.comando(c); } },
  };
}

/** @param {ReturnType<typeof base>} qa @param {any} o tudo o que entrada.js criou */
export function ligaQa(qa, { laco, fluxo, camera, alvos, render, qualidade, salvar, parametros, pronto, tamanho }) {
  const J = qa.jogo, copia = x => JSON.parse(JSON.stringify(x));
  const v3 = new THREE.Vector3(), tela = { x: 0, y: 0, atras: false };
  const sim = () => /** @type {Sim} */ (laco.sim);
  let linhas = null;

  function naTela(alvo) {
    alvo.ponto(v3);
    const d = v3.distanceTo(camera.tres.position), a = tamanho().a;
    camera.paraTela(v3, tela);
    return { x: tela.x, y: tela.y, raio: alvo.raio * a / 2 / (Math.tan(camera.tres.fov * Math.PI / 360) * d) };
  }

  Object.assign(J, {
    avisos: qa.avisos,                          // evento ou comando fora do contrato
    app: () => fluxo.app.estado,
    tela: () => fluxo.tela,                     // última tela que o app pediu à ui: capa, pausa, cupom, null...
    capa() { fluxo.capa(true); laco.desenhaUm(); },
    segue() { fluxo.app.segue(); },             // o toque que adianta a rua, o cupom e o replay
    pausa(liga) { fluxo.app.pausa(liga); },
    estado: () => copia(sim().estado),
    segredos: () => copia(sim().qa.quem()),
    async comeca({ dia = 1, semente = 1, modo = 'normal', perfil } = /** @type {any} */ ({})) {
      if (fluxo.app.estado !== 'CAPA') fluxo.capa(true);
      qa.guardados.length = 0;
      fluxo.app.comeca({ modo, dia, semente, perfil: { ...perfilDe(salvar.le()), ...perfil } });
      laco.desenhaUm();                         // as peças veem o dia novo antes do primeiro passo
      laco.manda({ c: 'porta', abre: 1 });
      if (fluxo.app.estado === 'ABRIR') laco.avanca(20, () => fluxo.app.estado !== 'ABRIR');
      if (modo !== 'livia') camera.vai({ modo: 'GERAL' }, { corta: true });
      laco.avanca(1 / 30);
    },
    avanca(seg) { const n = qa.guardados.length; laco.avanca(seg); if (linhas) linhas(); return copia(qa.guardados.slice(n)); },
    ate(o, maxSeg = 300) {
      const deu = laco.avanca(maxSeg, typeof o === 'function' ? () => !!o(sim().estado) : ev => ev.some(e => e.nome === o));
      if (linhas) linhas();
      return deu;
    },
    congela(liga) { laco.congelado = !!liga; },
    comando(c) { qa.confere(c); laco.manda(c); },
    eventos: (desde = 0) => copia(qa.guardados.filter(e => e.t >= desde)),
    fita: () => copia(sim().qa.fita()),
    toca(fita) { sim().qa.toca(fita); },
    camera: () => ({ modo: camera.modo, posto: camera.posto, pessoa: camera.pessoa, viajando: camera.viajando }),
    vai(/** @type {Destino} */ d) { camera.vai(d, { corta: true }); laco.desenhaUm(); },
    alvo(id) {
      const a = alvos.pega(id);
      if (!a) return null;
      alvos.usa(camera, laco.q.estado);
      return { ...naTela(a), visivel: alvos.lista().includes(a) };
    },
    alvos() { alvos.usa(camera, laco.q.estado); return alvos.lista().map(a => { const p = naTela(a); return { id: a.id, tipo: a.tipo, x: p.x, y: p.y }; }); },
    robo(nome) { qa.robo = nome ? criaRobo(nome, 1) : null; },
    provoca: nome => sim().qa.provoca(nome),
    hora(x) { sim().qa.hora(x); }, ar(nome) { sim().qa.ar(nome); },
    qualidade(nivel) { qualidade.trava(nivel); },
    medidas() {
      const m = laco.medidas, n = Math.min(m.n, 120), l = Array.from(m.intervalos.slice(0, n)).sort((a, b) => a - b);
      return {
        qps: n ? Math.round(1000 / l[n >> 1]) : 0, p80: n ? l[n * .8 | 0] : 0, chamadas: render.info.render.calls, triangulos: render.info.render.triangles,
        programas: render.info.programs.length, texturas: render.info.memory.textures, passoMs: m.passoMs, genteMs: m.genteMs, nivel: qualidade.nivel,
      };
    },
    linhas(liga) { if (liga && !linhas) linhas = criaLinhas({ laco, camera, alvos, tamanho }); else if (!liga && linhas) { linhas.apaga(); linhas = null; } },
  });

  if (parametros.get('calma') === '1') camera.calma(true);
  if (parametros.get('vel')) fluxo.velocidade(Number(parametros.get('vel')) || 1);
  if (parametros.get('robo')) J.robo(parametros.get('robo'));
  if (parametros.get('linhas') === '1') pronto.then(() => J.linhas(true));
  if (parametros.get('pula') === '1') J.pronto = pronto.then(() => J.comeca({ dia: Number(parametros.get('dia')) || 1, semente: Number(parametros.get('semente')) || 1, modo: parametros.get('modo') || 'normal' }));
}

/** Obstáculos, vagas, filas, rumos e alvos desenhados por cima, em canvas 2D. */
function criaLinhas({ laco, camera, alvos, tamanho }) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), v = new THREE.Vector3(), t = { x: 0, y: 0, atras: false };
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99';
  document.body.append(c);
  let pedido = 0;

  function traco(pontos, cor, fecha = true) {
    g.strokeStyle = cor; g.beginPath();
    let caneta = false;
    const lista = fecha ? [...pontos, pontos[0]] : pontos;
    for (const [x, z, y = .02] of lista) {
      camera.paraTela(paraTres(x, z, y, v), t);
      if (t.atras) { caneta = false; continue; }
      if (caneta) g.lineTo(t.x, t.y); else g.moveTo(t.x, t.y);
      caneta = true;
    }
    g.stroke();
  }
  const roda = (x, z, r) => Array.from({ length: 14 }, (_, i) => [x + r * Math.cos(i * .4488), z + r * Math.sin(i * .4488)]);
  function letra(x, z, y, texto, cor) { camera.paraTela(paraTres(x, z, y, v), t); if (!t.atras) { g.fillStyle = cor; g.fillText(texto, t.x + 3, t.y); } }

  function desenha() {
    const { l, a } = tamanho();
    if (c.width !== l || c.height !== a) { c.width = l; c.height = a; }
    g.clearRect(0, 0, l, a); g.lineWidth = 1; g.font = '10px system-ui';
    for (const o of OBSTACULOS) traco(o.r ? roda(o.x0, o.z0, o.r) : [[o.x0, o.z0], [o.x1, o.z0], [o.x1, o.z1], [o.x0, o.z1]], '#ff3b3b');
    for (const k in VAGAS) { traco(roda(VAGAS[k].x, VAGAS[k].z, .14), '#19c37d'); letra(VAGAS[k].x, VAGAS[k].z, 0, k, '#0a7a4c'); }
    for (const k in POSTOS_PLANTA) { const p = POSTOS_PLANTA[k]; p.fila.forEach(([x, z]) => traco(roda(x, z, .2), '#2f7bff')); traco(p.fila, '#2f7bff', false); traco(roda(p.lugar[0], p.lugar[1], .28), '#c026d3'); }
    traco([[ENTRADA.x0, 0], [ENTRADA.x1, 0]], '#ff9f1a', false);
    for (const k in SAIDAS) traco(roda(SAIDAS[k][0], SAIDAS[k][1], .1), '#ff9f1a');
    const e = laco.q.estado;
    if (e) for (const p of e.pessoas) {
      traco(roda(p.x, p.z, .28), '#111'); traco([[p.x, p.z], [p.x + .5 * Math.sin(p.rumo), p.z + .5 * Math.cos(p.rumo)]], '#111', false);
      letra(p.x, p.z, p.altura + .1, `${p.id} ${p.estado} ${p.corpo.acao}`, '#111');
    }
    alvos.usa(camera, e);
    for (const al of alvos.lista()) { al.ponto(v); camera.paraTela(v, t); g.strokeStyle = '#ffb400'; g.beginPath(); g.arc(t.x, t.y, 6, 0, 7); g.stroke(); }
  }
  const laco2 = () => { desenha(); pedido = requestAnimationFrame(laco2); };
  laco2();
  return Object.assign(desenha, { apaga() { cancelAnimationFrame(pedido); c.remove(); } });
}
