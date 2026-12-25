// Estados do jogo e o caminho de um dia ao outro (GDD 2, ARQUITETURA 16). Só este arquivo troca app.estado.
/** @import {App, EstadoApp, Barramento, Camera, Cena, Gente, Ui, Som, Salvar, Salvo, Sim, Qualidade, Perfil, ResultadoDia, Pessoa, Evento} from '../contratos/tipos.js' */
import { numeroDe, anotaErro } from '../comum/util.js';
import { LENTO, POSTE } from '../contratos/cameras.js';
import { genteDaCapa, genteDaRua } from './fora.js';
import { criaSim, perfilDe, aplicaResultado } from './registro.js';

const DA_FASE = { ABRIR: 'ABRIR', LOJA: 'LOJA', ULTIMOS: 'ULTIMOS', FECHAR: 'FECHAR' };
const PAUSAVEIS = ['ABRIR', 'LOJA', 'ULTIMOS', 'FECHAR'];
/** Cofrinho -> o que a rua já ganhou (GDD 13.5). */
const FESTA = [2500, 6000, 11000, 17000];
const JANELA_MS = 550, FECHOU_MS = 6000, EQUIPE_MS = 700;

export const nivelDaJanela = v => v >= 6 ? 3 : v >= 3 ? 2 : v >= 1 ? 1 : 0;
export const nivelDaFesta = cofrinho => FESTA.filter(v => cofrinho >= v).length;
const dataDeHoje = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

/** @param {{barramento:Barramento, salvar:Salvar, som:Som, qualidade:Qualidade, robo:(eventos:Evento[])=>void}} cfg */
export function criaFluxo({ barramento, salvar, som, qualidade, robo }) {
  /** @type {EstadoApp} */ let estado = 'CARREGANDO';
  /** @type {string|null} */ let tela = null;
  /** @type {EstadoApp} */ let antesDaPausa = 'LOJA';
  /** @type {{laco:any, camera:Camera, cena:Cena, gente:Gente, ui:Ui}} */ let p = null;
  /** @type {'normal'|'qualquer'|'livia'} */ let modo = 'normal';
  /** @type {ResultadoDia} */ let resultado = null;
  /** @type {Pessoa[]} */ let naAbertura = [];
  /** @type {Pessoa[]} */ const juntos = [];
  let vel = 1, turno = 0, replays = [], lento = 0, calma = false;
  /** @type {(()=>void)|null} */ let adianta = null;   // corta a espera atual da rua

  /** @param {import('../contratos/tipos.js').NomeTela|null} nome @param {import('../contratos/tipos.js').DadosTela} [dados] */
  function mostra(nome, dados) { tela = nome; p.ui.tela(nome, dados); }
  function troca(/** @type {EstadoApp} */ novo) {
    if (novo === estado) return;
    const de = estado; estado = novo;
    barramento.emite('app.estado', { de, para: novo });
  }
  /** Espera que um toque corta. Devolve false se o jogo já foi para outro lugar. */
  function pausaCurta(ms) {
    const meu = turno;
    return new Promise(r => { const fim = () => { clearTimeout(rel); adianta = null; r(meu === turno); }; const rel = setTimeout(fim, ms); adianta = fim; });
  }

  /** @param {number} dia @param {Salvo} s @param {number} [semente] @param {Perfil} [perfil] */
  function novoDia(dia, s, semente, perfil) {
    const d = modo === 'qualquer' ? 18 : modo === 'livia' ? 1 : dia;
    return criaSim({
      dia: d, modo, perfil: perfil || perfilDe(s), opcoes: { maisTempo: s.ajustes.tempo, tocar: s.ajustes.tocar },
      semente: semente ?? (modo === 'qualquer' ? dataDeHoje() : modo === 'normal' && dia === 1 ? 1 : numeroDe(modo + ':' + dia + ':' + s.partidas)),
    });
  }
  function vesteRua(s) {
    for (let n = 1; n <= 16; n++) p.cena.rua.janela(n, nivelDaJanela(s.fregueses[n] ? s.fregueses[n].v : 0), true);
    p.cena.rua.festa(nivelDaFesta(s.cofrinho));
    p.cena.rua.ceu(s.ar);
    const presentes = [];
    for (let n = 1; n <= 8; n++) if (s.fregueses[n] && s.fregueses[n].presente) presentes.push(n);
    p.cena.presentes(presentes);
  }

  function capa(corta = false) {
    turno++; adianta = null;
    const s = salvar.le();
    modo = s.livia ? 'livia' : 'normal';
    p.laco.corre = false; p.laco.escala = 1; p.laco.q.replay = null;
    p.laco.poe(novoDia(s.dia, s));                 // a loja da capa já é a do dia, parada no instante zero
    p.gente.pessoas(genteDaCapa(s.dia, s.livia));
    vesteRua(s); p.cena.giz(s.livia);
    p.camera.vai({ modo: 'CAPA' }, { corta });
    troca('CAPA');
    mostra('capa', { dia: s.dia });
    qualidade.folga();
  }

  /** @param {{modo?:'normal'|'qualquer'|'livia', dia?:number, semente?:number, perfil?:Perfil}} [o] */
  function comeca(o = {}) {
    if (estado !== 'CAPA' && !(estado === 'RUA' && modo === 'livia')) return;
    turno++; adianta = null;
    const s = salvar.le();
    modo = o.modo || (s.livia ? 'livia' : 'normal');
    if (modo === 'normal') salvar.muda(x => { x.partidas++; });
    naAbertura = modo === 'livia' ? [] : genteDaCapa(0, false);
    p.laco.poe(novoDia(o.dia || s.dia, salvar.le(), o.semente, o.perfil));
    p.laco.corre = true; p.laco.escala = vel;
    p.cena.giz(modo === 'livia');
    p.gente.pessoas(null);
    mostra(null);
    troca('ABRIR');
    p.camera.vai({ modo: 'PORTA' });
  }

  /** Depois de cada passo da simulação. */
  function aposPasso(eventos) {
    const sim = /** @type {Sim} */ (p.laco.sim), fase = sim.estado.fase;
    for (let i = 0; i < eventos.length; i++) {
      const e = eventos[i];
      if (e.nome === 'puxao' && e.deu === 'certo' && !calma) lento = LENTO.dur;
    }
    robo(eventos);
    if (DA_FASE[fase]) {
      const novo = DA_FASE[fase];
      if (novo !== estado && estado !== 'PAUSA') {
        const abria = estado === 'ABRIR';
        troca(novo);
        if (abria) { p.gente.pessoas(null); if (modo !== 'livia') p.camera.vai({ modo: 'GERAL' }); }
        if (novo === 'FECHAR') p.camera.vai({ modo: 'PORTA' });
      }
    } else fimDoDia().catch(e => anotaErro(e, 'fim do dia'));
  }

  async function fimDoDia() {
    turno++;
    p.laco.corre = false; p.laco.escala = 1;
    if (modo === 'livia') { p.camera.vai({ modo: 'RUA', quadro: 'equipe' }); p.gente.pessoas(null); troca('RUA'); mostra('cupom', { livia: true }); return; }

    resultado = p.laco.sim.resultado();
    const antes = salvar.le(), depois = aplicaResultado(antes, resultado);
    barramento.emite('salvou', { ok: salvar.grava(depois) });
    replays = resultado.replays.slice();

    p.gente.pessoas(genteDaRua(resultado));
    if (!resultado.completo) {
      p.camera.vai({ modo: 'RUA', quadro: 'equipe' });
      troca('FECHOU_CEDO');
      if (!await pausaCurta(FECHOU_MS)) return;
    }
    troca('RUA');
    p.camera.vai({ modo: 'RUA', quadro: 'janelas' });
    if (!await pausaCurta(EQUIPE_MS)) return;
    for (const f of resultado.fregueses) {
      p.cena.rua.janela(f.fregues, f.nivelDepois);
      if (!await pausaCurta(JANELA_MS)) return;
    }
    p.cena.rua.festa(nivelDaFesta(depois.cofrinho));
    p.camera.vai({ modo: 'RUA', quadro: 'equipe' });
    if (!await pausaCurta(EQUIPE_MS)) return;
    mostra('cupom', { dia: resultado.dia, resultado, antes, depois });
  }

  /** Toque para seguir na rua, no replay e no fechou cedo. */
  function segue() {
    if (adianta) return adianta();
    if (estado === 'RUA') { if (replays.length) mostraReplay(replays.shift()).catch(e => { anotaErro(e, 'replay'); capa(); }); else capa(); }
    else if (estado === 'REPLAY') fimDoReplay();
  }
  /** @type {(()=>void)|null} */ let encerraReplay = null;
  function fimDoReplay() { if (encerraReplay) encerraReplay(); }

  async function mostraReplay(i) {
    const meu = ++turno, sim = p.laco.sim, quadro = sim.replay(i, 0);
    mostra(null);
    p.laco.q.replay = { i, t: 0, quem: quadro.quem, pessoas: quadro.pessoas };
    p.gente.pessoas(quadro.pessoas);
    troca('REPLAY');
    // a câmera avisa o fim (6 s ou toque nela); segue() também encerra
    await Promise.race([p.camera.mostraReplay(i), new Promise(r => { encerraReplay = () => r(0); })]);
    encerraReplay = null;
    if (meu !== turno) return;
    p.laco.q.replay = null;
    if (replays.length) return mostraReplay(replays.shift());
    capa();
  }

  /** @param {boolean} liga */
  function pausa(liga) {
    if (liga) {
      if (!PAUSAVEIS.includes(estado)) return;
      antesDaPausa = estado;
      p.laco.escala = 0; som.pausa(true);
      troca('PAUSA');
      barramento.emite('app.pausa', { liga: true });
      mostra('pausa', { dia: p.laco.sim.estado.dia });
    } else if (estado === 'PAUSA') {
      p.laco.escala = vel; som.pausa(false);
      mostra(null);
      troca(antesDaPausa);
      barramento.emite('app.pausa', { liga: false });
    }
  }
  function saiDoDia() {
    if (estado === 'CAPA' || estado === 'CARREGANDO') return;
    if (estado === 'PAUSA') { som.pausa(false); barramento.emite('app.pausa', { liga: false }); }
    capa();
  }

  function aplicaAjustes() {
    const a = salvar.le().ajustes;
    som.volumes({ som: a.som ? 1 : 0, musica: a.musica ? 1 : 0 });
    calma = a.calma ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (p) p.camera.calma(calma);
  }
  /** nome: um de Ajustes, ou 'livia' (a chave do modo dela, na capa). */
  function ajuste(nome, valor) {
    salvar.muda(s => { if (nome === 'livia') s.livia = !!valor; else s.ajustes[nome] = valor; });
    aplicaAjustes();
    barramento.emite('ajuste', { ajuste: nome, valor });
    if (nome === 'livia' && estado === 'CAPA') capa(true);
  }

  /** No começo de cada quadro. @param {import('../contratos/tipos.js').Quadro} q */
  function antes(q) {
    if (estado === 'ABRIR' && naAbertura.length) {
      // a Lívia da capa segue no engradado até a câmera entrar: ninguém some à vista
      juntos.length = 0;
      for (const x of q.estado.pessoas) juntos.push(x);
      for (const x of naAbertura) juntos.push(x);
      p.gente.pessoas(juntos);
    }
    if (lento > 0 && estado !== 'PAUSA') { lento -= q.dt; p.laco.escala = lento > 0 ? LENTO.escala : vel; }
    if (q.replay) {
      const r = q.replay; r.t = Math.min(POSTE.dur, r.t + q.dt);
      const v = p.laco.sim.replay(r.i, r.t);
      r.pessoas = v.pessoas; r.quem = v.quem;
      p.gente.pessoas(v.pessoas);
    }
  }

  barramento.ouve('gesto', e => { if (estado === 'CAPA' && e.gesto === 'alca' && e.fase === 'comeca') comeca(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });

  /** @type {App} */
  const app = { get estado() { return estado; }, comeca, pausa, saiDoDia, ajuste, segue };
  return {
    app, capa, aposPasso, antes, aplicaAjustes,
    /** Entrega das peças, prontas depois da carga. */
    liga(pecas) { p = pecas; aplicaAjustes(); },
    /** QA: ?vel= */
    velocidade(v) { vel = v; if (p && p.laco.corre && estado !== 'PAUSA') p.laco.escala = v; },
    get tela() { return tela; },
  };
}
