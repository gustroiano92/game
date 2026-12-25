// Interface crua: botões simples, HUD de texto e as sete telas (ARQUITETURA 25). O estilo vem de css/novo.css.
/** @import {Ui, CfgUi, Estado} from '../contratos/tipos.js' */
import { reais } from '../comum/util.js';
import { FREGUESES } from '../contratos/fregueses.js';
import { POSTOS_PLANTA } from '../contratos/planta.js';
import * as THREE from 'three';

const NOME = { caixa2: 'Caixa 2', caixa1: 'Caixa 1', padaria: 'Padaria', frios: 'Frios' };
const AJUSTES = { som: 'Som', musica: 'Música', vibra: 'Vibração', calma: 'Câmera calma', tocar: 'Tocar em vez de segurar', tempo: 'Mais tempo', canhoto: 'Canhoto', contraste: 'Alto contraste' };

/** @param {CfgUi} cfg @returns {Ui} */
export function criaUi({ raiz, barramento, camera, gente, salvar, app }) {
  const el = (marca, classe, texto = '') => { const n = document.createElement(marca); n.className = classe; n.textContent = texto; return n; };
  const botao = (texto, fn, classe = '') => { const b = /** @type {HTMLButtonElement} */ (el('button', 'fx-botao ' + classe, texto)); b.type = 'button'; b.onclick = fn; return b; };
  raiz.textContent = '';
  const hud = el('div', 'fx-hud'), hora = el('div', 'fx-hora'), postos = el('nav', 'fx-postos'), fala = el('div', 'fx-fala'), tela = el('section', 'fx-tela');
  hud.append(hora, botao('Pausa', () => app.pausa(true)));
  const doPosto = Object.keys(POSTOS_PLANTA).map(p => { const b = botao(NOME[p], () => camera.vai({ modo: 'POSTO', posto: /** @type {any} */ (p) })); postos.append(b); return { p, b }; });
  const volta = botao('Loja toda', () => camera.vai({ modo: 'GERAL' })); postos.append(volta);
  const baloes = doPosto.map(() => { const b = el('div', 'fx-balao'); raiz.append(b); return b; });
  raiz.append(hud, postos, fala, tela);
  tela.hidden = hud.hidden = postos.hidden = fala.hidden = true;

  let mostra = false, falou = -9, ultimo = '';
  const v = new THREE.Vector3(), t = { x: 0, y: 0, atras: false };
  barramento.ouve('app.estado', e => { mostra = ['ABRIR', 'LOJA', 'ULTIMOS', 'FECHAR'].includes(e.para); hud.hidden = postos.hidden = !mostra; if (!mostra) { fala.hidden = true; for (const b of baloes) b.hidden = true; } });
  barramento.ouve('fala', e => { fala.textContent = e.texto; falou = e.t; });

  function bilhete(titulo, ...linhas) { const c = el('div', 'fx-papel'); c.append(el('h1', '', titulo), ...linhas.map(l => typeof l === 'string' ? el('p', '', l) : l)); tela.replaceChildren(c); }
  /** @type {Record<string, (d:any)=>void>} */
  const TELAS = {
    carregando: d => bilhete('Mix da Vila', `Carregando ${Math.round((d.p || 0) * 100)}%`),
    capa(d) {
      // embaixo e baixinho: a alça da porta, que é o jeito de começar, fica livre
      const menu = el('div', 'fx-menu'), livia = salvar.le().livia;
      menu.append(botao('Abrir', () => app.comeca(), 'fx-forte'), botao('Caderneta', () => ui.tela('caderneta')), botao('Ajustes', () => ui.tela('ajustes')),
        botao('Um dia qualquer', () => app.comeca({ modo: 'qualquer' })), botao(livia ? 'Sair do modo da Lívia' : 'Modo da Lívia', () => app.ajuste('livia', !livia)));
      tela.replaceChildren(el('h1', 'fx-titulo', 'Mix da Vila'), el('p', 'fx-dia', 'Dia ' + d.dia), menu);
    },
    pausa: d => bilhete('Pausa', 'Dia ' + d.dia, botao('Continuar', () => app.pausa(false), 'fx-forte'), botao('Sair do dia', () => app.saiDoDia())),
    caderneta() { const s = salvar.le(); bilhete('Caderneta', ...Object.values(FREGUESES).map(f => `${f.nome}: vínculo ${s.fregueses[f.n] ? s.fregueses[f.n].v : 0}`), botao('Voltar', () => ui.tela('capa', { dia: s.dia }))); },
    ajustes() { const s = salvar.le(); bilhete('Ajustes', ...Object.keys(AJUSTES).map(k => botao(`${AJUSTES[k]}: ${s.ajustes[k] ? 'sim' : 'não'}`, () => { app.ajuste(k, !s.ajustes[k]); ui.tela('ajustes'); })), botao('Voltar', () => ui.tela('capa', { dia: s.dia }))); },
    cupom(d) {
      if (d.livia) return bilhete('Que loja linda!', botao('De novo', () => app.comeca({ modo: 'livia' }), 'fx-forte'), botao('Voltar', () => app.segue()));
      const r = d.resultado, s = r.saidas;
      bilhete('Dia ' + d.dia, 'Venda ' + reais(r.venda), `Encantados ${s.encantado}, contentes ${s.contente}, chateados ${s.chateado}`, ['Fechou cedo', 'Dia corrido', 'Dia bom', 'Dia redondo'][r.carimbo], 'Cofrinho ' + reais(d.depois.cofrinho), botao('Seguir', () => app.segue(), 'fx-forte'));
    },
    semWebgl: () => bilhete('Mix da Vila', 'Este navegador não consegue mostrar a loja em 3D. Tente atualizar o navegador ou abrir em outro aparelho.'),
  };

  /** @type {Ui} */
  const ui = {
    tela(nome, dados = {}) {
      tela.hidden = !nome; tela.dataset.nome = nome || '';
      if (nome) TELAS[nome](dados);
    },
    quadro(q) {
      if (!mostra) return;
      const e = q.estado, h = Math.floor(e.hora), linha = `Dia ${e.dia}  ${String(h).padStart(2, '0')}:${String((e.hora - h) * 6 | 0)}0  ${reais(e.caixa.venda)}`;
      if (linha !== ultimo) hora.textContent = ultimo = linha;
      fala.hidden = q.t - falou > 2.5;
      for (const { p, b } of doPosto) { b.dataset.nivel = String(e.postos[p].nivel); b.classList.toggle('fx-aqui', camera.posto === p); }
      volta.hidden = camera.modo === 'GERAL';
      doPosto.forEach(({ p }, i) => {
        const x = e.postos[p], dono = x.cliente && e.pessoas.find(a => a.id === x.cliente), b = baloes[i], texto = dono && dono.pedido ? dono.pedido.n ? `${dono.pedido.n} pães` : dono.pedido.g ? `${dono.pedido.g} g` : '' : '';
        b.hidden = !texto; if (!texto) return;
        gente.ponto(dono.id, 'balao', v); camera.paraTela(v, t);
        b.hidden = t.atras; if (b.textContent !== texto) b.textContent = texto;
        b.style.transform = `translate(${t.x | 0}px, ${t.y | 0}px) translate(-50%, -100%)`;
      });
    },
  };
  return ui;
}
