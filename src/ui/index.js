// Interface (ARQUITETURA 16): papelaria de mercadinho por cima da cena. Em jogo só há pausa, espelho, balões e a mão da ajuda;
// o resto mora na loja. Só o app troca de estado; aqui se ouve e se pede.
/** @import {Ui, CfgUi, Quadro, Estado, NomeTela, DadosTela} from '../contratos/tipos.js' */
import { el, desenho, botao, segura as seguraBotao } from './dom.js';
import { T } from './textos.js';
import { criaCapa } from './capa.js';
import { fazPausa } from './pausa.js';
import { fazAjustes } from './ajustes.js';
import { fazCaderneta } from './caderneta.js';
import { fazCupom } from './cupom.js';
import { criaBaloes } from './baloes.js';
import { criaEspelho } from './espelho.js';
import { criaAjuda } from './ajuda.js';
import { criaLivia } from './livia.js';

const EM_JOGO = ['ABRIR', 'LOJA', 'ULTIMOS', 'FECHAR'], NA_RUA = ['RUA', 'REPLAY', 'FECHOU_CEDO'], SAI_MS = 130, SOBE_PORTA_MS = 520;

/** @param {CfgUi} cfg @returns {Ui} */
export function criaUi(cfg) {
  const { raiz, barramento, manda, camera, gente, salvar, som, fala, app } = cfg, corpo = document.body;
  const mundo = el('div', 'mundo'), camadaTela = el('div', 'camada');
  raiz.replaceChildren(mundo, camadaTela);

  /** Margens do aparelho (recorte da câmera, barra de gestos), lidas só quando a tela muda de tamanho. */
  const segura = { e: 0, d: 0, c: 0, b: 0, canhoto: false }, sonda = el('div', 'sonda'); raiz.append(sonda);
  const poucoMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  const calmo = () => salvar.le().ajustes.calma ?? poucoMovimento.matches;
  let calma = calmo();

  /** @type {NomeTela|null} */ let aberta = null;
  /** De onde a caderneta e os ajustes foram abertos. */ let origem = { nome: /** @type {NomeTela|null} */ (null), dados: /** @type {DadosTela} */ ({}) };
  /** @type {DadosTela} */ let dadosDaAberta = {};
  /** @type {{no:HTMLElement, foco?:HTMLElement, nome?:string, larga?:()=>void, tamanho?:()=>void, volta?:()=>boolean}|null} */ let folha = null;
  let emJogo = false, teclado = false, apagou = false, estadoApp = '';
  /** @type {Estado|null} */ let estado = null;

  const ctx = {
    app, salvar, som, fala, camera, gente, manda, barramento, raiz: mundo, segura, calmo: () => calma, alvos: /** @type {any} */ (cfg).alvos || null,
    abre(/** @type {NomeTela} */ nome) { if (aberta === nome) return; origem = { nome: aberta, dados: dadosDaAberta }; som.toca('papel:0', { vol: .7 }); ui.tela(nome); },
    volta() {
      som.toca('papel:1', { vol: .5 });
      if (apagou) { apagou = false; if (app.estado === 'CAPA') app.ajuste('livia', false); else app.saiDoDia(); return; }   // progresso novo: a capa nasce de novo, no dia 1
      ui.tela(origem.nome || (app.estado === 'PAUSA' ? 'pausa' : 'capa'), origem.nome ? origem.dados : { dia: salvar.le().dia });
    },
    apagou() { apagou = true; },
  };
  const cena = camera && gente, capa = criaCapa(ctx);
  const baloes = cena ? criaBaloes(ctx) : null, livia = cena ? criaLivia(ctx) : null, espelho = cena ? criaEspelho(ctx) : null, ajuda = cena ? criaAjuda(ctx) : null;

  // ───────── pausa: toque no dia a dia, segurar 2 s no modo da Lívia ─────────
  const pausa = botao({ classe: 'redondo pausa', icone: 'pausa', rotulo: T.pausa, ao: () => { if (!naLivia()) { som.toca('toque'); app.pausa(true); } } });
  pausa.append(desenho('<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21.5" pathLength="100"/></svg>', 'anel'));
  seguraBotao(pausa, 2000, () => { if (naLivia()) app.pausa(true); });
  pausa.hidden = true; mundo.append(pausa);
  const naLivia = () => !!estado && estado.modo === 'livia';

  // ───────── rua, replay e fechou cedo: a tela inteira segue ─────────
  const segue = /** @type {HTMLButtonElement} */ (el('button', 'segue')); segue.type = 'button'; segue.setAttribute('aria-label', T.toque); segue.hidden = true;
  segue.addEventListener('click', () => app.segue());
  const relogio = el('b'), camera1 = el('div', 'camera-um', el('span', '', el('i'), 'CAM 1'), relogio); camera1.hidden = true;
  mundo.append(camera1, segue);

  // ───────── carregando: a porta de aço sobe conforme a loja chega ─────────
  const porta = el('div', 'porta-aco', el('p', '', 'Mix', el('small', '', 'da Vila')), el('i', 'porta-alca')), entrada = el('div', 'entrada-loja', desenho('<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMax meet"><g fill="#2A1C16" opacity=".82"><path d="M70 0h26l-3 92 12 6c5 3 4 8-2 8H74ZM106 0h26l4 92 12 6c5 3 4 8-2 8h-31Z"/><path d="M262 0h20l-2 94 10 5c4 2 3 7-2 7h-24ZM292 0h20l3 94 10 5c4 2 3 7-2 7h-25Z"/></g></svg>', 'pes'));
  const carrega = el('div', 'carregando', entrada, porta); carrega.setAttribute('role', 'progressbar'); carrega.setAttribute('aria-label', T.carregando);
  function sobe(p) {
    if (!carrega.isConnected) raiz.append(carrega);
    carrega.classList.remove('abriu'); carrega.setAttribute('aria-valuenow', String(Math.round(p * 100))); porta.style.transform = `translateY(${-7 - 41 * p}%)`;
  }
  function abriu() { if (!carrega.isConnected || carrega.classList.contains('abriu')) return; carrega.classList.add('abriu'); setTimeout(() => { if (carrega.classList.contains('abriu')) carrega.remove(); }, calma ? 180 : SOBE_PORTA_MS); }
  new MutationObserver(() => {
    if (raiz.dataset.falhou) { carrega.remove(); mostra(aviso(T.falhou, botao({ classe: 'forte', texto: T.tentar, ao: () => location.reload() }))); }
  }).observe(raiz, { attributes: true, attributeFilter: ['data-falhou'] });
  const aviso = (texto, ...mais) => ({ no: el('div', 'centro', el('div', 'bloco recado', el('h1', '', T.loja), el('p', '', texto), ...mais)), nome: T.loja });

  // ───────── telas ─────────
  function mostra(nova) {
    if (folha) {
      if (folha.larga) folha.larga();
      const velha = folha.no.parentElement;
      if (velha) { velha.classList.add('saindo-tela'); velha.setAttribute('aria-hidden', 'true'); setTimeout(() => velha.remove(), nova && nova.capa ? 0 : SAI_MS); }
    }
    folha = nova;
    if (!nova) return;
    const s = el('section', 'tela' + (nova.capa ? ' tela-capa' : ''), nova.no);
    if (!nova.capa) { s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-label', nova.nome || ''); s.tabIndex = -1; }
    camadaTela.append(s);
    if (!nova.capa) (teclado && nova.foco || s).focus({ preventScroll: true });
  }
  /** @type {Record<NomeTela, (d:any)=>any>} */
  const TELAS = {
    carregando: () => null,
    capa: d => ({ no: capa.faz(d), capa: true }),
    pausa: d => fazPausa(ctx, d), caderneta: () => fazCaderneta(ctx), ajustes: () => fazAjustes(ctx), cupom: d => fazCupom(ctx, d),
    semWebgl: () => aviso(T.semWebgl),
  };

  function arruma() {
    emJogo = EM_JOGO.includes(estadoApp); const rua = NA_RUA.includes(estadoApp);
    corpo.dataset.app = estadoApp;
    pausa.hidden = !emJogo; segue.hidden = !(rua && !aberta); camera1.hidden = estadoApp !== 'REPLAY';
    if (emJogo) { const l = naLivia(); pausa.classList.toggle('de-segurar', l); pausa.setAttribute('aria-label', l ? T.segurePausa : T.pausa); } else { if (baloes) baloes.limpa(); if (ajuda) ajuda.some(); if (livia && estadoApp !== 'PAUSA') livia.some(); }
  }
  function ajeitaCorpo() {
    const a = salvar.le().ajustes; calma = calmo(); segura.canhoto = a.canhoto;
    corpo.classList.toggle('canhoto', a.canhoto); corpo.classList.toggle('contraste', a.contraste); corpo.classList.toggle('calmo', calma);
  }
  function mede() {
    const c = getComputedStyle(sonda); segura.c = parseFloat(c.paddingTop) || 0; segura.b = parseFloat(c.paddingBottom) || 0; segura.e = parseFloat(c.paddingLeft) || 0; segura.d = parseFloat(c.paddingRight) || 0;
    if (baloes) baloes.tamanho(); capa.tamanho(); if (folha && folha.tamanho) folha.tamanho();
  }

  // ───────── ouvidos ─────────
  barramento.ouve('app.estado', e => { estadoApp = e.para; arruma(); });
  barramento.ouve('ajuste', () => ajeitaCorpo());
  barramento.ouve('toque', e => { if (aberta === 'capa') capa.toque(e.alvo); });
  if (cena) {
    barramento.ouve('fala', e => { if (emJogo && !naLivia()) baloes.diz(e.quem, e.texto); });
    barramento.ouve('ensino', e => { if (emJogo && !naLivia()) ajuda.pede(e); });
    barramento.ouve('gesto', e => { if (e.fase === 'comeca') ajuda.some(); });
    barramento.ouve('livia.*', e => { if (emJogo) livia.evento(e, estado); });
    barramento.ouve('app.pausa', e => { if (e.liga) fala.cala(); });
  }
  poucoMovimento.addEventListener('change', ajeitaCorpo);
  addEventListener('resize', mede);
  addEventListener('pointerdown', ev => { teclado = false; if (aberta === 'capa') capa.olha(ev.clientX, ev.clientY); if (ajuda) ajuda.some(); }, { capture: true });
  addEventListener('pointermove', ev => { if (aberta === 'capa' && ev.pointerType === 'mouse') capa.olha(ev.clientX, ev.clientY); }, { passive: true });
  addEventListener('keydown', ev => {
    if (ev.key === 'Tab' || ev.key === 'Enter' || ev.key === ' ' || ev.key.startsWith('Arrow')) teclado = true;
    if (ev.key === 'Tab' && folha && aberta !== 'capa') { prendeFoco(ev); return; }
    if (ev.key !== 'Escape' || ev.repeat) return;
    if (aberta === 'caderneta' || aberta === 'ajustes') { ev.preventDefault(); ev.stopImmediatePropagation(); if (!(folha && folha.volta && folha.volta())) ctx.volta(); } else if (aberta === 'pausa') { ev.preventDefault(); ev.stopImmediatePropagation(); app.pausa(false); } else if (emJogo && camera && !['POSTO', 'PERTO'].includes(camera.modo)) { ev.preventDefault(); ev.stopImmediatePropagation(); app.pausa(true); } else if (estadoApp === 'REPLAY') app.segue();
  }, { capture: true });
  /** Com um papel aberto, o Tab dá a volta nele. */
  function prendeFoco(/** @type {KeyboardEvent} */ ev) {
    const l = /** @type {HTMLElement[]} */ ([...folha.no.querySelectorAll('button:not(:disabled)')]).filter(b => b.offsetParent), i = l.indexOf(/** @type {any} */ (document.activeElement));
    if (!l.length) return;
    if (ev.shiftKey ? i <= 0 : i === l.length - 1) { ev.preventDefault(); l[ev.shiftKey ? l.length - 1 : 0].focus(); }
  }

  let segundo = -1;
  /** @type {Ui} */
  const ui = {
    tela(nome, dados = {}) {
      if (nome === 'carregando') { sobe(dados.p || 0); return; }
      abriu();
      if (aberta === 'capa' && nome !== 'capa') capa.larga();
      aberta = nome; dadosDaAberta = dados;
      mostra(nome ? TELAS[nome](dados) : null);
      arruma();
    },
    /** @param {Quadro} q */
    quadro(q) {
      const virou = !estado || estado.modo !== q.estado.modo; estado = q.estado;
      if (virou && emJogo) arruma();
      capa.ergue(q.dt);
      if (aberta === 'capa') capa.quadro(q.dt);
      if (!cena) return;
      if (estadoApp === 'REPLAY' && q.replay) { const s = Math.floor(q.replay.t); if (s !== segundo) { segundo = s; const h = q.estado.hora; relogio.textContent = `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}:${String(s).padStart(2, '0')}`; } }
      const l = q.estado.modo === 'livia';
      espelho.quadro(q, emJogo && !l && (camera.modo === 'POSTO' || camera.modo === 'PERTO'));
      if (!emJogo) return;
      if (l) livia.quadro(q.estado, estadoApp === 'LOJA'); else baloes.quadro(q, estadoApp !== 'ABRIR');
      ajuda.quadro(q);
    },
  };
  ajeitaCorpo(); mede();
  return ui;
}
