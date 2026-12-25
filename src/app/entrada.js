// Ponto de partida do pacote: lê a versão, confere WebGL2, cria as peças, baixa a etapa 2 e abre a capa.
/** @import {Ui, Camera, Gente} from '../contratos/tipos.js' */
import * as THREE from 'three';
import * as R from './registro.js';
import { criaBarramento } from '../comum/barramento.js';
import { anotaErro, promessa } from '../comum/util.js';
import { criaQualidade } from '../qualidade/index.js';
import { criaRecursos } from './carga.js';
import { criaLaco } from './laco.js';
import { criaFluxo } from './estados.js';
import { criaVersao } from './versao.js';
import { ligaQa, base } from './qa.js';

// currentScript só existe enquanto o script clássico roda: tem de ser aqui, fora de função
const SCRIPT = /** @type {HTMLScriptElement|null} */ (document.currentScript);
const VERSAO = SCRIPT ? new URL(SCRIPT.src).searchParams.get('v') : null;
const qa = base(VERSAO), J = qa.jogo, parametros = new URLSearchParams(location.search), QA = parametros.get('qa') === '1';

function temWebgl2() {
  try {
    const c = document.createElement('canvas'), g = c.getContext('webgl2');
    if (!g) return false;
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch { return false; }
}

async function comeca() {
  const palco = document.getElementById('palco'), raiz = document.getElementById('ui');
  let laco = null, tempo = () => laco && laco.sim ? laco.q.t : 0;
  const pronto = promessa();
  if (QA) J.pronto = pronto.p;

  const barramento = criaBarramento({ agora: () => tempo(), erro: anotaErro, vigia: QA ? qa.vigia : undefined });
  const salvar = R.criaSalvar(), som = R.criaSom({ barramento, camera: null }), fala = R.criaFala();
  const manda = c => { if (QA) qa.confere(c); if (laco) laco.manda(c); };

  if (!temWebgl2()) {
    const app = /** @type {any} */ ({ estado: 'CARREGANDO', comeca() {}, pausa() {}, saiDoDia() {}, ajuste() {}, segue() {} });
    R.criaUi({ raiz, barramento, manda, camera: null, gente: null, salvar, som, fala, app }).tela('semWebgl');
    return;
  }

  const render = new THREE.WebGLRenderer({ antialias: true, alpha: false, stencil: false, powerPreference: 'high-performance' });
  render.toneMapping = THREE.NeutralToneMapping; render.toneMappingExposure = .72;
  render.shadowMap.type = THREE.PCFShadowMap;
  render.info.autoReset = false;
  palco.append(render.domElement);

  const cena3 = new THREE.Scene();
  const qualidade = criaQualidade({ render, barramento });
  if (QA && parametros.get('nivel')) qualidade.trava(/** @type {any} */ (parametros.get('nivel')));
  const recursos = criaRecursos(), alvos = R.criaAlvos();

  const cena = R.criaCena({ cena3, render, recursos, barramento, alvos, qualidade });
  const montador = R.criaMontador({ recursos, material: R.material, qualidade });
  const gente = R.criaGente({ cena3, recursos, montador, luzEm: cena.luzEm, barramento, alvos, qualidade });
  const camera = R.criaCamera({ gente, cena, barramento, manda });
  const postos = R.criaPostos({ cena3, recursos, camera, gente, barramento, alvos, material: R.material });
  const entrada = R.criaEntrada({ elemento: render.domElement, alvos, camera, manda, barramento });
  som.usa(camera);

  const fluxo = criaFluxo({ barramento, salvar, som, qualidade, robo: ev => qa.joga(laco.sim, ev) });
  const ui = R.criaUi({ raiz, barramento, manda, camera, gente, salvar, som, fala, app: fluxo.app });
  ui.tela('carregando', { p: 0 });

  const pecas = Object.entries({ entrada, camera, cena, gente, postos, ui, som }).map(([nome, peca]) => ({ nome, peca }));
  function desenha() { render.info.reset(); render.render(cena3, camera.tres); }
  laco = criaLaco({ barramento, camera, qualidade, desenha, antes: fluxo.antes, pecas, aposPasso: fluxo.aposPasso });
  fluxo.liga({ laco, camera, cena, gente, ui });

  // ───────── tamanho da tela ─────────
  let L = 0, A = 0;
  function encaixa() {
    const l = innerWidth, a = innerHeight;
    if (l < 40 || a < 40) { setTimeout(encaixa, 200); return; }   // iPhone às vezes informa 0 ao girar
    const virou = L > 0 && (a > l) !== (A > L);
    if (virou && camera.ocupada) fluxo.app.pausa(true);
    L = l; A = a;
    render.setPixelRatio(Math.min(devicePixelRatio || 1, qualidade.perfil.densidade));
    render.setSize(l, a);
    camera.tamanho(l, a);
    barramento.emite('app.tamanho', { l, a, emPe: a > l });
    laco.desenhaUm();
  }
  let espera = 0;
  addEventListener('resize', () => { clearTimeout(espera); espera = window.setTimeout(encaixa, 120); });
  barramento.ouve('app.qualidade', () => {
    for (const { peca } of pecas) if (peca.qualidade) peca.qualidade(qualidade.perfil);
    encaixa();
  });

  // ───────── contexto perdido (19.5) ─────────
  render.domElement.addEventListener('webglcontextlost', e => {
    e.preventDefault(); fluxo.app.pausa(true); laco.para();
    barramento.emite('app.contexto', { perdido: true });
    ui.tela('carregando', { p: 1 });
  });
  render.domElement.addEventListener('webglcontextrestored', () => {
    barramento.emite('app.contexto', { perdido: false });   // quem tem textura de dados marca needsUpdate aqui
    ui.tela(fluxo.app.estado === 'PAUSA' ? 'pausa' : fluxo.app.estado === 'CAPA' ? 'capa' : null, { dia: salvar.le().dia });
    laco.comeca();
  });

  // o navegador só solta o som dentro de um toque; repete até conseguir
  for (const n of ['pointerup', 'keydown']) addEventListener(n, () => { som.destrava().catch(() => {}); });

  encaixa();
  const versao = criaVersao({ versao: VERSAO, naCapa: () => fluxo.app.estado === 'CAPA' });
  barramento.ouve('app.estado', e => { if (e.para === 'CAPA') versao.confere(); });
  if (QA) ligaQa(qa, { laco, fluxo, camera, alvos, render, qualidade, salvar, parametros, pronto: pronto.p, tamanho: () => ({ l: L, a: A }) });

  // ───────── carga ─────────
  const avisa = (etapa, p) => { barramento.emite('app.carga', { etapa, p }); if (etapa === 2) ui.tela('carregando', { p }); };
  await recursos.etapa(2, p => avisa(2, p));
  await Promise.all([montador.pronto, ...pecas.map(({ peca }) => peca.pronto)]);
  fluxo.capa(true);
  laco.desenhaUm();
  await render.compileAsync(cena3, camera.tres);
  laco.comeca();
  pronto.cumpre();
  versao.confere();

  // etapa 3 durante a capa e o dia 1; se falhar, o jogo segue com o que tem e tenta de novo
  for (let i = 0; i < 5; i++) {
    try { await recursos.etapa(3, p => avisa(3, p)); break; } catch (e) { console.warn('etapa 3', e); await new Promise(r => setTimeout(r, 5000 * (i + 1))); }
  }
}

comeca().catch(e => { anotaErro(e, 'partida'); const r = document.getElementById('ui'); if (r) r.dataset.falhou = '1'; });
