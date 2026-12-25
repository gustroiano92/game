// Jogadores de mentira para testar e calibrar (GDD 21). Só veem o que a tela mostra e só mandam comandos de gente.
/** @import {Robo, NomeRobo, Estado, Evento, Pessoa, Posto, Rng} from '../../contratos/tipos.js' */
/** @import {Comando} from '../../contratos/comandos.js' */
import { PRODUTOS, PERTENCES, VAOS } from '../../contratos/produtos.js';
import { MOEDAS } from '../../contratos/comandos.js';
import { criaRng } from '../rng.js';

const VIAGEM = .5, POSTOS = /** @type {Posto[]} */ (['padaria', 'frios', 'caixa1', 'caixa2']);
/** decide = segundos até escolher; ve = parte dos furtos que nota; nota = parte dos problemas que percebe na hora; gesto = s entre toques; inclina = força no pão. */
const TIPOS = {
  mediano: { cravou: .42, bom: .4, decide: 1.3, ve: .5, nota: .35, gesto: .55, inclina: .6 },
  bom: { cravou: .62, bom: .3, decide: .8, ve: .7, nota: .65, gesto: .42, inclina: .8 },
  otimo: { cravou: .82, bom: .16, decide: .45, ve: .88, nota: .9, gesto: .34, inclina: 1 },
};

/** `fixo`: nunca sai deste posto (para medir quanto vale trocar). @param {NomeRobo} nome @param {number} semente @param {{fixo?:Posto}} [o] @returns {Robo} */
export function criaRobo(nome, semente, o = {}) {
  /** @type {Comando[]} */ const saida = [];
  const Q = TIPOS[nome], g = criaRng(semente, 'robo:' + nome);
  let modo = 'GERAL', /** @type {Posto|null} */ onde = null, /** @type {string|null} */ quem = null, chega = 0, vez = 0;
  /** @type {any} */ let faz = null;                                    // tarefa atual
  /** @type {Record<string,boolean>} */ const vistos = {};              // cada problema é notado uma vez, ou não
  const manda = (/** @type {any} */ c) => { saida.push(c); };
  /** @param {Estado} e @param {string} m @param {Posto|null} posto @param {string|null} pessoa */
  function vai(e, m, posto = null, pessoa = null) {
    if (modo === m && onde === posto && quem === pessoa) return true;
    modo = m; onde = posto; quem = pessoa; chega = e.t + VIAGEM;
    manda({ c: 'camera', modo: m, posto, pessoa, espia: 0, viagem: true });
    return false;
  }
  /** Notou? A mesma coisa volta a ter chance a cada `cada` segundos. */
  const nota = (e, chave, p, cada = 6) => { const k = chave + ':' + Math.floor(e.t / cada); return k in vistos ? vistos[k] : (vistos[k] = g.chance(p)); };

  /** Coisas da loja que pedem um toque fora dos postos. @param {Estado} e */
  function problema(e) {
    if (e.porta.alca && e.fase === 'LOJA' && nota(e, 'alca', .5 + Q.nota / 2, 4)) return { tipo: 'geral', c: { c: 'porta', palmos: 1 } };
    if (e.luz.apagao && nota(e, 'quadro', .5 + Q.nota / 2, 3)) return { tipo: 'geral', c: { c: 'quadro' } };
    for (const p of e.pessoas) {
      if (p.tipo !== 'cliente') continue;
      const k = p.presos.findIndex(x => PRODUTOS[x.item] && !PERTENCES[x.item]);
      if (k >= 0 && p.z > .2 && !vistos['pego:' + p.id]) { const c = 'furto:' + p.id; if (!(c in vistos)) vistos[c] = g.chance(Q.ve); if (vistos[c]) return { tipo: 'puxa', id: p.id, ate: e.t + 7 }; }
    }
    const padaria = /** @type {any} */ (e.postos.padaria.obra), cheias = POSTOS.reduce((n, q) => n + e.postos[q].fila.length, 0);
    if (padaria.forno === 'DOURADO' && nota(e, 'forno', Q.nota, 9)) return { tipo: 'geral', c: { c: 'forno' } };
    if (padaria.forno === 'VAZIO' && padaria.carrinho <= 36 && nome !== 'mediano' && nota(e, 'acende', Q.nota, 12)) return { tipo: 'geral', c: { c: 'forno' } };
    if (e.postos.caixa2.liberado && e.postos.caixa2.fase === 'FECHADO' && e.postos.caixa1.fila.length === 2 && nota(e, 'corrente', Q.nota, 5)) return { tipo: 'geral', c: { c: 'corrente' } };
    if (e.objetos.latinha && e.dia >= 8 && e.x > .6 && nota(e, 'latinha', Q.nota, 15)) return { tipo: 'geral', c: { c: 'latinha' } };
    if (cheias > 6) return null;                                       // no aperto, o resto espera
    const tarefa = (tipo, ref) => e.gustavo.tarefas.length < 2 && !e.gustavo.tarefas.some(t => t.tipo === tipo && t.ref === ref);
    const vao = VAOS.find(v => e.vaos[v].n === 0 && tarefa('repor', v) && (PRODUTOS[v].repoe === 'engradado' ? e.estoque.engradados : e.estoque.caixasGondola + e.estoque.pilha));
    if (vao && nota(e, vao, Q.nota, 8)) return { tipo: 'geral', c: { c: 'gustavo', tipo: 'repor', ref: vao } };
    for (const c of e.chao) if (tarefa(c.tipo, c.id) && nota(e, 'chao' + c.id, Q.nota, 8)) return { tipo: 'geral', c: { c: 'gustavo', tipo: c.tipo, ref: c.id } };
    const porta = e.geladeiras.findIndex((aberta, i) => aberta && e.t - e.geladeirasDesde[i] > 6);
    if (porta >= 0 && e.dia >= 8 && nota(e, 'g' + porta, Q.nota, 8)) return { tipo: 'geral', c: { c: 'geladeira', porta } };
    const perdida = e.pessoas.find(p => p.perdida);
    if (perdida && nota(e, 'perdida:' + perdida.id, Q.nota, 8)) return { tipo: 'ajuda', id: perdida.id };
    return null;
  }
  /** Quanto este posto pede a mão agora. @param {Estado} e @param {Posto} q */
  function pede(e, q) {
    const p = e.postos[q];
    if (!p.liberado || !p.cliente || p.fase === 'FECHO' || p.fase === 'CHEGOU' && q !== onde) return -1;
    let v = 1 + p.fila.length + (p.embalo < 4 ? 1.5 : p.embalo < 12 ? .7 : 0) - p.progresso * 2.5 + (q === onde ? .6 : 0);
    for (const id of p.fila) { const x = e.pessoas.find(y => y.id === id); if (x && x.corpo.postura === 'irritado') v += 1.2; else if (x && x.corpo.postura === 'inquieto') v += .4; }
    return v + g.r() * (nome === 'mediano' ? 2.5 : nome === 'bom' ? 1 : .4);
  }
  /** @param {Estado} e */
  function escolhe(e) {
    const p = o.fixo ? null : problema(e);
    if (p) { faz = p; return; }
    let melhor = null, maior = 0;
    for (const q of o.fixo ? [o.fixo] : POSTOS) { const v = pede(e, q); if (v > maior) { maior = v; melhor = q; } }
    if (!melhor) { faz = null; if (!o.fixo && modo === 'PERTO') vai(e, 'GERAL'); return; }
    const r = g.r(), alvo = r < Q.cravou ? 'cravou' : r < Q.cravou + Q.bom ? 'bom' : 'passou';
    faz = { tipo: 'posto', posto: melhor, alvo, id: e.postos[melhor].cliente, desde: e.t, passos: 0, soltou: false, erros: alvo === 'passou' ? 2 : alvo === 'bom' ? 1 : 0, parou: e.t };
  }
  /** Um cruzar de posto termina quando a pessoa muda. @param {Estado} e @returns {boolean} acabou */
  function trabalha(e) {
    const p = e.postos[faz.posto], obra = /** @type {any} */ (p.obra), q = faz.posto;
    if (p.cliente !== faz.id || p.fase === 'FECHO' || e.t - faz.desde > 30 && p.progresso < .5) { if (q === 'padaria') manda({ c: 'pao.inclina', v: 0 }); return true; }
    if (!vai(e, 'POSTO', q) || e.t < chega || p.fase === 'CHEGOU') return false;
    const pessoa = e.pessoas.find(x => x.id === faz.id), pedido = pessoa && pessoa.pedido, sabe = !pedido || pedido.tipo !== 'sempre' || e.t - chega > 2.6;
    if (q === 'padaria') {
      if (!sabe) return false;
      const alvo = obra.pedido + faz.erros, tem = obra.saco + obra.noAr, pronto = faz.passos ? -1 : obra.prontos.indexOf(obra.pedido);
      if (pronto >= 0) { faz.passos = 1; faz.soltou = true; manda({ c: 'pao.pronto', lugar: pronto }); return false; }
      if (faz.soltou) { if (tem < obra.pedido) faz.soltou = false; return false; }
      if (tem >= alvo) { faz.soltou = true; manda({ c: 'pao.inclina', v: 0 }); return false; }
      const v = alvo - tem <= 2 ? .4 : Q.inclina;
      if (Math.abs(obra.inclina - v) > .03) manda({ c: 'pao.inclina', v });
      return false;
    }
    if (e.t < vez) return false;
    vez = e.t + Q.gesto * g.entre(.85, 1.15);
    if (q === 'frios') {
      if (!sabe || obra.trava > 0) return false;
      if (obra.peca <= 48 && !faz.peca) { faz.peca = true; vez = e.t + 1; manda({ c: 'frios.peca' }); return false; }
      const falta = obra.pedido + [0, 17, 42][faz.erros] - obra.peso;
      if (falta <= 7) return false;
      vez = e.t + .42; manda({ c: 'frios.passada', tam: falta >= 32 ? 1 : falta > 24 ? Math.max(0, (falta - 8 - 8) / 16) : Math.max(0, (falta - 8) / 16), dur: .36 + g.r() * .03 });
      return false;
    }
    if (obra.pagamento) {
      const falta = obra.pagamento.falta;
      if (falta <= 0) return false;
      if (faz.erros > 1) { faz.erros--; const grande = MOEDAS.find(v => v > falta); if (grande) { manda({ c: 'caixa.moeda', valor: grande }); vez += .5; return false; } }
      const moeda = MOEDAS.slice().reverse().find(v => v <= falta); if (moeda) manda({ c: 'caixa.moeda', valor: moeda });
      return false;
    }
    if (!obra.atual) return false;
    if (faz.erros && faz.passos && obra.esteira.length > 1) { faz.erros--; vez += .55; if (faz.erros) { manda({ c: 'caixa.passa', item: obra.atual, ms: 30 }); return false; } if (!faz.demorou) { faz.demorou = true; vez = e.t + .7; return false; } }
    faz.passos++; manda({ c: 'caixa.passa', item: obra.atual, ms: g.entre(150, 280) });
    return false;
  }
  /** @param {Estado} e @returns {boolean} */
  function resolve(e) {
    if (faz.tipo === 'geral') { if (!vai(e, 'GERAL') || e.t < chega + Q.decide * .4) return false; manda(faz.c); return true; }
    const p = e.pessoas.find(x => x.id === faz.id);
    if (!p || p.z < -.5) return true;
    if (!vai(e, 'PERTO', null, faz.id) || e.t < chega + Q.decide * .5) return false;
    if (faz.tipo === 'ajuda') { manda({ c: 'ajuda', pessoa: p.id }); return true; }
    const k = p.presos.findIndex(x => PRODUTOS[x.item]);
    if (k < 0 || e.t > faz.ate) return true;
    if (!p.presos[k].etiqueta) return false;                             // espera a etiqueta aparecer; o reflexo vem a seguir
    if (!faz.viu) { faz.viu = e.t + Q.decide * .18; return false; }
    if (e.t < faz.viu) return false;
    vistos['pego:' + p.id] = true; manda({ c: 'puxa', pessoa: p.id, preso: k }); vez = e.t + 1;
    return true;
  }
  return {
    passo(e) {
      saida.length = 0;
      if (nome === 'parado' || !Q || e.modo === 'livia') return saida;
      if (chega && e.t >= chega && modo) { if (!vistos['chegou:' + chega]) { vistos['chegou:' + chega] = true; manda({ c: 'camera', modo, posto: onde, pessoa: quem, espia: 0, viagem: false }); } }
      if (e.fase === 'ABRIR') { if (e.porta.curso < 1 && e.t > 1) manda({ c: 'porta', abre: Math.min(1, e.t - 1) }); return saida; }
      if (e.fase === 'FECHAR') { if (e.t > vez) { vez = e.t + .1; manda({ c: 'porta', fecha: Math.min(1, 1 - e.porta.curso + .1) }); } return saida; }
      if (e.fase !== 'LOJA' && e.fase !== 'ULTIMOS') return saida;
      if (faz && faz.tipo !== 'espera') {
        // furto e porta caindo interrompem o que estiver na mão, se der para largar
        if (faz.tipo === 'posto' && !faz.passos && !o.fixo && (e.porta.alca || e.luz.apagao)) { const p = problema(e); if (p) faz = p; }
        if (!(faz.tipo === 'posto' ? trabalha(e) : resolve(e))) return saida;
        faz = { tipo: 'espera', ate: e.t + Q.decide * g.entre(.6, 1.2) };
        return saida;
      }
      if (faz && e.t < faz.ate) return saida;
      escolhe(e);
      if (!faz) faz = { tipo: 'espera', ate: e.t + .25 };
      return saida;
    },
  };
}
