// Som da loja (ARQUITETURA 17): ouve o barramento, escolhe a amostra, põe no lugar certo da sala e cuida da banda.
/** @import {Som, CfgSom, Camera, Estado, Pessoa, Evento, Quadro} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { POSTOS_PLANTA, PONTOS, PORTA } from '../contratos/planta.js';
import { FREGUESES } from '../contratos/fregueses.js';
import { paraTres, limita } from '../comum/mat.js';
import { numeroDe, sorteioDeEnfeite, anotaErro } from '../comum/util.js';
import { criaMesa } from './mesa.js';
import { criaMusica } from './musica.js';
import { criaCozinha, existe, escada } from './amostras.js';
import { fala as murmura, VOZES, vozDe } from './murmurio.js';
import { TEMA, CANTIGAS, CASA } from './partitura.js';
import { TAXA } from './sintese.js';
import { voz } from './fala.js';

const VOZES_JUNTAS = 24, NA_LOJA = ['ABRIR', 'LOJA', 'ULTIMOS', 'FECHAR', 'PAUSA'], PASSADA = .68;
const PRESENTES = { silencio: { niveis: { padaria: 0, frios: 0, caixa1: 0, caixa2: 0 }, correria: false, tensao: false } };

/** @param {CfgSom & {contexto?:BaseAudioContext}} cfg  contexto: só os testes passam (OfflineAudioContext) @returns {Som} */
export function criaSom({ barramento, camera = null, contexto }) {
  const cozinha = criaCozinha(), r = sorteioDeEnfeite(7);
  /** @type {ReturnType<typeof criaMesa>|null} */ let m = null;
  /** @type {ReturnType<typeof criaMusica>|null} */ let banda = null;
  /** @type {Estado|null} */ let estado = null;
  /** @type {Camera|null} */ let cam = camera;
  let volumes = { som: 1, musica: 1 }, app = 'CARREGANDO', pausado = false, curso = 0, passos = 0, cantiga = 0, musicaPedida = null;
  /** @type {{f:AudioBufferSourceNode, g:GainNode, fim:number, vol:number}[]} */ const tocando = [];
  /** @type {Record<string, {f:AudioBufferSourceNode, g:GainNode, vol:number}>} */ const lacos = {};
  /** @type {Map<string, number>} */ const ultima = new Map();
  /** @type {Map<string, AudioBuffer>} */ const falas = new Map();
  /** @type {Map<string, number>} */ const andado = new Map();
  const v = new THREE.Vector3(), lugar = { x: 0, z: 0 }, aqui = { pan: 0, vol: 1 };
  cozinha.comeca();

  // ───────── partida ─────────
  function nasce() {
    if (m) return;
    const C = contexto ? null : window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
    if (!contexto && !C) return;
    m = criaMesa(contexto || new C({ latencyHint: 'interactive' }), k => cozinha.pega(k));
    banda = criaMusica(m);
    aplicaVolumes(); musicaDoEstado();
    if (!contexto) document.addEventListener('visibilitychange', () => {
      const c = /** @type {AudioContext} */ (m.ctx);
      if (document.hidden) c.suspend().catch(() => {}); else if (c.state !== 'running') c.resume().catch(() => {});
    });
  }
  function aplicaVolumes() { if (!m) return; m.vai(m.efeitos.gain, volumes.som, .06); m.vai(m.tela.gain, volumes.som, .06); m.vai(m.musica.gain, volumes.musica * .92, .06); }
  const vivo = () => m && (contexto || m.ctx.state === 'running');

  // ───────── onde fica na sala ─────────
  /** Panorama e volume de um ponto da planta, vistos pela câmera. Da visão geral, a loja inteira é ouvida baixinho e larga. */
  function ouve(x, z, y = 1) {
    aqui.pan = 0; aqui.vol = 1;
    if (!cam || !cam.tres) return aqui;
    paraTres(x, z, y, v); v.applyMatrix4(cam.tres.matrixWorldInverse);
    const d = v.length(), longe = cam.modo === 'GERAL';
    aqui.pan = limita(v.x / Math.max(3, d * .62), -.85, .85);
    aqui.vol = longe ? .5 : Math.min(1, Math.pow(4.4 / Math.max(1, d), 1.15));
    return aqui;
  }
  /** Ponto na planta de quem ou do que o evento fala. */
  function onde(e) {
    if (e.x != null && e.z != null) { lugar.x = e.x; lugar.z = e.z; return lugar; }
    const id = e.id || e.quem || e.a, p = estado && id && pessoa(id);
    if (p) { lugar.x = p.x; lugar.z = p.z; return lugar; }
    const posto = e.posto && POSTOS_PLANTA[e.posto];
    if (posto) { lugar.x = posto.lugar[0]; lugar.z = posto.lugar[1]; return lugar; }
    return null;
  }
  const pessoa = id => { for (const p of estado.pessoas) if (p.id === id) return p; return null; };
  const ponto = (nome) => { const o = POSTOS_PLANTA[nome]; lugar.x = o.lugar[0]; lugar.z = o.lugar[1]; return lugar; };
  const em = (x, z) => { lugar.x = x; lugar.z = z; return lugar; };

  // ───────── tocar ─────────
  /** @param {string|AudioBuffer} som @param {{x:number,z:number}|null} [local] */
  function solta(som, local = null, vol = 1, tom = 0, quando = 0, destino = m && m.efeitos) {
    if (!vivo()) return null;
    const t = m.ctx.currentTime, chave = typeof som === 'string' ? som : '';
    if (chave && !quando) { if (t - (ultima.get(chave) ?? -1) < .025) return null; ultima.set(chave, t); }   // dois iguais no mesmo quadro só somam volume
    let pan = 0;
    if (local) { const o = ouve(local.x, local.z); pan = o.pan; vol *= o.vol; }
    if (vol < .012) return null;
    for (let i = tocando.length - 1; i >= 0; i--) if (tocando[i].fim < t) tocando.splice(i, 1);
    if (tocando.length >= VOZES_JUNTAS) {   // a mais baixa cede; no empate, a mais antiga
      let pior = 0; for (let i = 1; i < tocando.length; i++) if (tocando[i].vol < tocando[pior].vol) pior = i;
      const p = tocando.splice(pior, 1)[0]; p.g.gain.setTargetAtTime(0, t, .01); try { p.f.stop(t + .06); } catch { /* já parou */ }
    }
    const f = m.ctx.createBufferSource(), g = m.ctx.createGain();
    f.buffer = typeof som === 'string' ? m.amostra(som) : som;
    f.playbackRate.value = Math.pow(2, tom / 12); g.gain.value = vol;
    f.connect(g);
    if (pan && m.ctx.createStereoPanner) { const p = m.ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(destino); } else g.connect(destino);
    f.start(t + quando);
    const dono = { f, g, fim: t + quando + f.buffer.duration / f.playbackRate.value, vol };
    tocando.push(dono);
    return dono;
  }
  /** Um som contínuo que sobe e desce de volume; nasce no primeiro uso. */
  function laco(nome, vol, tempo = .3, taxa = 1) {
    let l = lacos[nome];
    if (!l) {
      if (vol <= 0 || !vivo()) return;
      const f = m.ctx.createBufferSource(), g = m.ctx.createGain();
      f.buffer = m.amostra(nome); f.loop = true; g.gain.value = 0; f.connect(g); g.connect(m.ambiente); f.start(m.ctx.currentTime, r() * f.buffer.duration * .9);
      l = lacos[nome] = { f, g, vol: 0 };
    }
    if (Math.abs(l.vol - vol) > .008 || (vol === 0 && l.vol !== 0)) { l.vol = vol; m.vai(l.g.gain, vol, tempo); }
    if (Math.abs(l.f.playbackRate.value - taxa) > .01) l.f.playbackRate.setTargetAtTime(taxa, m.ctx.currentTime, .08);
  }
  const muda = v3 => Math.floor(r() * v3);
  /** Notas em sequência na caixinha de música. */
  function sininhos(notas, passo = .085, vol = .4, local = null) { notas.forEach((n, i) => solta('caixinha:' + n, local, vol, 0, i * passo)); }

  /** Murmúrio com o desenho do texto. @param {string} quem @param {string} texto */
  function balbucia(quem, texto, vol = .55) {
    if (!vivo()) return;
    const p = estado && pessoa(quem), chave = quem + '|' + texto;
    let b = falas.get(chave);
    if (!b) {
      const x = murmura(texto, VOZES[quem] || vozDe(p || { id: quem, altura: 1.68 }, numeroDe(p && p.fregues ? 'f' + p.fregues : quem)), chave);
      b = m.ctx.createBuffer(1, x.length, TAXA); b.copyToChannel(/** @type {any} */ (x), 0);
      if (falas.size > 24) falas.delete(falas.keys().next().value);
      falas.set(chave, b);
    }
    solta(b, p ? em(p.x, p.z) : null, vol);
  }

  // ───────── o que cada acontecimento faz ─────────
  const OUVE = /** @type {Record<string, (e:Evento)=>void>} */ ({
    // padaria
    'pao.caiu'(e) {
      const p = ponto('padaria'), i = Math.max(0, e.n - 1);
      solta('miolo:' + muda(3), p, .7, (r() - .5) * 2); solta('marimba:' + escada(i), p, .62);
      if (e.n % 5 === 0) [0, 2, 3].forEach(k => solta('marimba:' + escada(i + 1 + k - (k ? 0 : 5)), p, .36, 0, .035 + k * .012));   // de cinco em cinco, um acorde: dá para contar de ouvido
    },
    'pao.fechou'(e) { const p = ponto('padaria'); solta('saco:' + muda(2), p, .75); if (e.n === e.pedido) solta('saco:0', p, .3, 5, .2); },
    'pao.excesso'() { solta('saco:1', ponto('padaria'), .6, -3); },
    'pao.avulso'() { solta('saco:0', ponto('padaria'), .5); solta('risco', ponto('padaria'), .6, 0, .3); },
    'pao.assadeira'() { solta('bandeja:0', ponto('padaria'), .5, (r() - .5) * 2); },
    'pao.faltou'() { solta('bandeja:0', ponto('padaria'), .35, -5); },
    'forno.fase'(e) {
      const f = em(PONTOS.fornoPorta[0], PONTOS.fornoPorta[1]);
      if (e.para === 'DOURADO') { solta('sino', null, .34); solta('vapor', f, .5, 0, .2); }   // a campainha chega em qualquer câmera
      else if (e.para === 'CARREGANDO') solta('fornoAbre', f, .7);
      else if (e.para === 'ENTREGA') { solta('fornoAbre', f, .9); solta('bandeja:0', f, .5, 0, .35); if (e.dourada) sininhos([79, 83, 86], .1, .22); }
      else if (e.para === 'MORENO') solta('vapor', f, .6);
    },
    'cheiro'(e) { if (e.liga) solta('vento:1', em(e.x, e.z), .4); },
    // frios
    'frios.fatia'(e) { solta('fatia:' + muda(3), ponto('frios'), .45 + e.tam * .4, (1 - e.tam) * 7 - 2 + (e.resta < 120 ? -4 : 0)); },
    'frios.engasgou'() { solta('engasga', ponto('frios'), .8); },
    'frios.peca'() { solta('peca', ponto('frios'), .8); },
    'frios.fechou'() { solta('dobra', ponto('frios'), .7); },
    // caixa: a compra canta o tema da loja
    'caixa.bip'(e) { solta('bipe:' + (TEMA[Math.max(0, (e.frase || e.nota || 1) - 1) % TEMA.length] + 12), onde(e), cam && cam.posto === e.posto ? .5 : .3); },
    'caixa.falha'(e) { if (e.porque === 'ovo') solta('ovo', onde(e), .9); else solta('falha', onde(e), .45); },
    'caixa.pagamento'(e) { if (e.tipo !== 'dinheiro') solta('plim', onde(e), .5, 0, .62); else solta('nota', onde(e), .6); },
    'caixa.moeda'(e) { if (e.voltou) { solta('falha', onde(e), .3); return; } if (e.valor >= 5) solta('nota', onde(e), .75); else solta('moeda:' + (e.valor <= 1 ? 1 : 2), onde(e), .6, e.valor === .5 ? 3 : 0); },
    'caixa.fechou'(e) { const o = onde(e); solta('gaveta', o, cam && cam.posto === e.posto ? .62 : .4); solta('rasga', o, .4, 0, .5); },
    'caixa2.fase'(e) { if (e.para === 'ABRINDO' || e.para === 'FECHANDO') solta('corrente', em(1.75, .35), .7, e.para === 'FECHANDO' ? -3 : 0); },
    // o ponto
    'posto.ponto'(e) {
      const o = cam && cam.posto === e.posto ? null : onde(e);
      if (o && e.resultado !== 'passou') return;   // o automático não comemora
      if (e.resultado === 'cravou') sininhos([79, 83, 86, 91], .062, .3); else if (e.resultado === 'bom') sininhos([86, 83], .09, .17); else solta('surdinho', o, .5);
    },
    'posto.quaseAcaba'(e) { if (banda) banda.falha(e.posto); },
    // gente
    'fala'(e) { balbucia(e.quem, e.texto); },
    'pessoa.bufou'(e) { solta('bufa', onde(e), .7, (numeroDe(e.id) % 5) - 2); },
    'pessoa.ofendida'(e) { balbucia(e.id, 'Hã!', .6); },
    'pessoa.escorregou'(e) { solta('escorrega', onde(e), .9); },
    'pessoa.devolveu'(e) { solta('caixa', onde(e), .22, 6); },
    'pessoa.conversa'(e) { if (e.liga) { balbucia(e.a, 'ma lena to? puxa vida.', .28); } },
    'pessoa.encarada'() { const p = ponto('caixa1'); solta('dedo:40', p, .8); solta('dedo:41', p, .6, 0, .14); },
    'pessoa.sorriu'(e) { const o = onde(e); solta('caixinha:86', o, .12); },
    'puxao'(e) {
      solta('vupt', null, .8);
      if (e.deu === 'certo') sininhos([74, 79, 83, 86, 91], .11, .3); else if (e.deu === 'escapou') solta('escorrega', null, .3, 5, .05); else { solta('dedo:51', null, .6, 0, .2); solta('dedo:50', null, .6, 0, .42); }
    },
    'meninas'(e) { const o = onde(e); if (e.fez === 'abraca') { balbucia(e.quem, 'Ai, que lindo!', .5); sininhos([83, 88], .1, .16, o); } else if (e.fez === 'sorvete') solta('picole', o, .7); else if (e.fez === 'pegaPao') solta('miolo:1', o, .6); else if (e.fez === 'sobe') solta('caixa', o, .4, 3); },
    'freguesia.presente'(e) { if (e.fase === 'deixa') { solta('caixa', null, .5); sininhos([79, 83, 86, 91, 95], .1, .32); } },
    // loja
    'barulho'(e) {
      const o = onde(e), SOM = { caixas: ['caixas', 1], onibus: ['onibus', .8], geladeira: ['geladeira', .8], cestinha: ['cestinha', .9] }[e.fonte];
      if (SOM) solta(SOM[0], o, Number(SOM[1])); else if (e.fonte === 'gargalhada') balbucia('livia', 'ha ha ha ha ha!', .75);
    },
    'geladeira'(e) { const o = em(.75, 5.48 + e.porta * .95); solta(e.aberta ? 'geladeiraAbre' : 'geladeira', o, e.aberta ? .5 : .75); },
    'gustavo'(e) {
      if (e.fase === 'cheio') solta('surdinho', null, .5); if (e.fase === 'aceita') solta('toque', null, .35, -3);
      if (e.fase === 'comeca' && e.tarefa === 'repor') solta('caixa', onde({ ...e, quem: 'gustavo' }), .7);
      if (e.fase === 'comeca' && e.tarefa === 'poca') { solta('rodo', onde({ ...e, quem: 'gustavo' }), .6); solta('rodo', onde({ ...e, quem: 'gustavo' }), .5, -2, 1.2); }
      if (e.fase === 'comeca' && e.tarefa === 'quadro') solta('quadro', onde({ ...e, quem: 'gustavo' }), .5);
    },
    'chao'(e) { if (e.liga && e.tipo === 'poca') solta('pinga', onde(e), .6); },
    'luz'(e) { if (e.estado === 'apagao') solta('apagao', null, .75); else if (e.estado === 'normal') solta('quadro', em(PONTOS.quadro[0], PONTOS.quadro[1]), .9); },
    'faisca'(e) { if (e.fase === 'aviso' && e.tipo === 'entregador') solta('buzina', em(7, -1.5), .5); if (e.fase === 'aviso' && e.tipo === 'pedidao') solta('sino', ponto('padaria'), .3, -5); if (e.fase === 'aviso' && e.tipo === 'meninas') balbucia('cecilia', 'ha ha ha!', .4); },
    // porta de aço
    'porta.desceu'(e) { const o = em((PORTA.x0 + PORTA.x1) / 2, PORTA.z); solta('estrondo', o, e.palmos === 0 ? 1.25 : 1, e.palmos === 0 ? -2 : 0); },
    'porta.subiu'() { for (let i = 0; i < 6; i++) solta('chapa:' + i % 3, null, .3, i * .7, i * .055); sininhos([86, 91], .1, .2); },
    'porta.alca'(e) { if (e.pronta) { solta('alca', em(4.5, 0), .8); sininhos([83, 86], .12, .16); } },
    // dia
    'dia.ultimos'() { sininhos([91, 86, 83], .2, .16); },
    'dia.fechar'() { solta('alca', null, .4); },
    'comando.recusado'() { solta('surdinho', null, .3); },
    // modo da Lívia
    'livia.rodada'() { if (estado && estado.livia && estado.livia.jogo === 'caixa') cantiga++; },
    'livia.conta'(e) { solta('miolo:' + muda(3), null, .7); solta('marimba:' + escada(Math.max(0, e.n - 1)), null, .7); },
    'livia.nota'(e) {
      const c = CANTIGAS[(cantiga + 1) % 2], n = c[e.i % c.length][0]; solta('caixinha:' + n, null, .6); solta('bipe:' + (n + 12 > 91 ? n : n + 12), null, .12);
      const l = estado && estado.livia; if (l && typeof l.pedido === 'number' && e.i === l.pedido - 1) { let t = .7; for (const [k, d] of c) { solta('caixinha:' + k, null, .42, 0, t); t += d * CASA * 1.05; } }
    },
    'livia.toque'(e) { if (e.certo) solta('caixinha:' + (83 + muda(2) * 3), null, .3); else { solta('marimba:62', null, .5); solta('marimba:62', null, .35, -2, .12); } },
    'livia.ajuda'() { sininhos([86, 86], .16, .14); },
    'livia.acabou'() { sininhos([79, 83, 86, 91, 95, 98], .12, .36); for (let i = 0; i < 4; i++) solta('fogos', null, .5, (i % 3) * 2, .5 + i * .42); },
    // apresentação
    'cam.partiu'(e) { if (e.de !== e.para && NA_LOJA.includes(app)) solta('vento:' + (e.para === 'GERAL' ? 0 : 1), null, .22); },
    'gesto'(e) { if (e.gesto === 'alca') { if (e.fase === 'comeca') solta('alca', null, .5); if (app === 'CAPA') chapas(e.v); } },
  });
  for (const nome in OUVE) barramento.ouve(nome, e => { if (vivo() && (!pausado || nome.startsWith('app.'))) OUVE[nome](e); });

  /** A porta corre: uma lâmina a cada pedaço de curso. */
  function chapas(novo) {
    const antes = Math.floor(curso * 16), depois = Math.floor(novo * 16);
    if (antes !== depois) solta('chapa:' + (depois % 3 + 3) % 3, null, .42, novo > curso ? novo * 5 : -2 + novo * 3);
    curso = novo;
  }

  barramento.ouve('app.estado', e => {
    app = e.para; ultima.clear();
    if (app === 'CAPA') { curso = 0; cantiga = 0; andado.clear(); }
    cozinha.folga(app === 'CARREGANDO' ? 14 : app === 'CAPA' ? 7 : 3);
    musicaDoEstado();
  });
  function musicaDoEstado() {
    if (!banda) return;
    if (app === 'PAUSA') return;
    const livia = estado && estado.modo === 'livia';
    banda.muda(app === 'CAPA' ? 'capa' : app === 'RUA' ? 'rua' : NA_LOJA.includes(app) ? livia ? 'livia' : 'loja' : 'calado');
    banda.liga(app !== 'CARREGANDO');
  }

  // ───────── a cada quadro: banda, contínuos e passos ─────────
  /** @param {Quadro} q */
  function quadro(q) {
    estado = q.estado; cam = q.camera || cam;
    if (!vivo()) return;
    const e = estado, naLoja = NA_LOJA.includes(app) && app !== 'PAUSA', livia = e.modo === 'livia';
    if (musicaPedida) banda.estado(musicaPedida);
    else if (naLoja) { NIVEIS.padaria = e.postos.padaria.nivel; NIVEIS.frios = e.postos.frios.nivel; NIVEIS.caixa1 = e.postos.caixa1.nivel; NIVEIS.caixa2 = e.postos.caixa2.nivel; AGORA.correria = e.correria.canta; AGORA.tensao = !livia && app !== 'ABRIR' && e.porta.palmos === 1; banda.estado(AGORA); } else banda.estado(PRESENTES.silencio);
    if (naLoja && (banda.jeito === 'livia') !== livia) musicaDoEstado();
    banda.baixinho(voz.falando ? .35 : livia && e.livia && e.livia.jogo === 'caixa' ? .22 : 1);   // a cantiga precisa do ar livre
    banda.quadro();

    if (naLoja && (app === 'ABRIR' || app === 'FECHAR')) chapas(e.porta.curso);
    const dentro = naLoja, geral = cam && cam.modo === 'GERAL', gente = dentro ? e.pessoas.length - 5 : 0;
    laco('zumbido', dentro && !e.luz.apagao ? geral ? .10 : .17 : 0, .5);
    laco('povo:poucos', dentro ? limita(gente / 5) * (geral ? .13 : .10) : 0, 1);
    laco('povo:muitos', dentro ? limita((gente - 4) / 8) * (geral ? .17 : .12) : 0, 1);
    laco('rua', app === 'CAPA' ? .5 : app === 'RUA' || app === 'FECHOU_CEDO' ? .3 : dentro ? .05 + .05 * limita(e.porta.palmos / 5) : 0, 1);
    laco('chuva', e.ar === 'chuva' && app !== 'CARREGANDO' ? dentro ? .16 : .4 : 0, 1);
    const F = e.postos.frios, noFrio = dentro && cam && cam.posto === 'frios' && F.fase === 'NA_MAO' && !e.luz.apagao, obra = /** @type {any} */ (F.obra);
    laco('motor', noFrio ? obra.trava > 0 ? .05 : .2 : 0, .12, obra.trava > 0 ? .6 : 1);
    laco('canta', noFrio && obra.canta ? .16 : 0, .18);
    if (dentro && e.luz.piscando && r() < q.dt * 2.2) solta('pisca', null, .3);

    // passos de quem está perto da lente
    passos = 0;
    if (dentro && !geral) for (const p of e.pessoas) {
      if (p.vel < .25) continue;
      const a = Math.floor(p.andou / (PASSADA * (p.altura / 1.7) * (p.vel > 2.4 ? 1.35 : 1))), antes = andado.get(p.id);
      if (antes === a) continue;
      andado.set(p.id, a);
      if (antes == null || passos > 3) continue;
      const s = p.aparencia ? p.aparencia.sapato : 0, tipo = s === 3 ? 2 : s === 1 || s === 2 ? 1 : 0;
      if (solta(`passo:${tipo}${a & 1}`, em(p.x, p.z), cam.modo === 'PERTO' && cam.pessoa === p.id ? .4 : .24, (numeroDe(p.id) % 5) - 2)) passos++;
    }
  }
  const NIVEIS = { padaria: 0, frios: 0, caixa1: 0, caixa2: 0 }, AGORA = { niveis: NIVEIS, correria: false, tensao: false };

  return {
    quadro,
    async destrava() {
      nasce();
      const c = /** @type {AudioContext} */ (m && m.ctx);
      if (!c || contexto || c.state === 'running') return;
      await c.resume();   // cobre 'suspended' e o 'interrupted' do iPhone depois de uma ligação
      musicaDoEstado();
    },
    toca(nome, { x, z, vol = 1, tom = 0, quando = 0 } = {}) {
      const base = nome.split(':')[0];
      if (!existe(base)) { anotaErro(new Error('som que não existe: ' + nome), 'som.toca'); return; }
      solta(nome, x != null && z != null ? em(x, z) : null, vol, tom, quando, pausado ? m && m.tela : undefined);
    },
    musica(o) { musicaPedida = o; },
    volumes(o) { volumes = { som: limita(o.som), musica: limita(o.musica) }; aplicaVolumes(); },
    pausa(liga) {
      pausado = liga;
      if (!m) return;
      banda.liga(!liga && app !== 'CARREGANDO'); m.vai(m.musica.gain, liga ? 0 : volumes.musica * .92, liga ? .1 : .3); m.vai(m.ambiente.gain, liga ? 0 : 1, liga ? .1 : .4);
      if (liga) for (const o of tocando) if (o.fim > m.ctx.currentTime + .1) o.g.gain.setTargetAtTime(0, m.ctx.currentTime, .05);
    },
    usa(c) { cam = c; },
    qualidade(p) { if (m) m.seco(p.nivel === 'B'); },
    descarta() { if (m && !contexto) /** @type {AudioContext} */ (m.ctx).close().catch(() => {}); },
  };
}
