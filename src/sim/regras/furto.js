// Furto (GDD 9): nasce da ocasião, lê-se nas mãos, resolve-se com gentileza ou no puxão.
/** @import {M} from './ponte.js' */
/** @import {PessoaInterna, Preso} from '../../contratos/tipos.js' */
import { PRODUTOS, PERTENCES, LUGARES } from '../../contratos/produtos.js';
import { POSTOS_PLANTA, VAGAS, CALCADA, zonaDe } from '../../contratos/planta.js';
import { dist } from '../../comum/mat.js';
import { registraEstado, muda, vaiPara, para, presenca, humor, fala, acode, olhaPara, guarda } from './ponte.js';
import { cabe, temFurto, usaMais } from './diretor.js';
import { estoque } from './estoque.js';
import { barulho, suja } from './correntes.js';
import { ordena, recusa, janela } from './postos.js';
import { perde } from './economia.js';
import { gentil } from './freguesia.js';

const ACAO = { cinturaF: 'CinturaF', cinturaT: 'CinturaT', bolso: 'Bolso', bolsa: 'Bolsa' };
const CONTA = ['EXAMINA', 'PEGA', 'RONDA'], FURTIVOS = ['ESCONDE', 'DISFARCA', 'FOGE', 'PEGO'];
/** Onde esta pessoa pode guardar algo; vale igual para produto e pertence. @param {M} m @param {PessoaInterna} p @returns {Preso['lugar']} */
export function lugarDe(m, p) {
  const lista = LUGARES.filter(l => l !== 'bolsa' || p.aparencia && p.aparencia.acessorios.includes(2));
  return /** @type {any} */ (lista[m.rng.furto.inteiro(lista.length)]);
}
/** @param {M} m @param {PessoaInterna} p @param {string} item @param {Preso['lugar']} lugar */
function prende(m, p, item, lugar) { p.presos.push({ item, lugar, fora: m.P.furto.pista(m.e.dia), sobe: 0, etiqueta: false }); p.fasePreso = 0; }
/** Pode começar um furto agora? (12.3) @param {M} m */
const podeEsconder = m => m.e.modo !== 'livia' && !temFurto(m) && cabe(m, m.P.carga.escondido, true);
/** @param {M} m @param {string} nome @param {any} dados */
const segredo = (m, nome, dados) => m.emite('segredo.' + nome, dados);

/** Tira o produto da roupa. @param {PessoaInterna} p @param {string} item */
function solta(p, item) { const i = p.presos.findIndex(o => o.item === item); if (i >= 0) p.presos.splice(i, 1); p.escondeu = null; }
/** Vai embora andando, pela frente. @param {M} m @param {PessoaInterna} p @param {number} vel */
function vaiEmbora(m, p, vel) { p.saindo = vel; muda(m, p, 'DISFARCA', { so: 'sair' }); }
/** O resto da lista deixa de interessar. @param {PessoaInterna} p */
function largaLista(p) { for (const i of p.lista) i.feito = true; }

// ─────────────── o A1 pergunta ───────────────
/** Vai ficar pegando e largando neste vão? Inocentes também fazem isso. @param {M} m @param {PessoaInterna} p @param {string} vao */
export function ronda(m, p, vao) {
  if (p.rondou || !PRODUTOS[vao] || !m.e.vaos[vao] || m.e.vaos[vao].n < 1) return false;
  if (p.motivo && p.motivo !== 'distraido') { if (!PRODUTOS[vao].roupa || p.escondeu || p.largou) return false; p.rondou = true; return true; }
  if (p.jeito !== 'pesquisador' && p.jeito !== 'passeador' || p.motivo) return false;
  if (!m.rng.decisao.chance(m.P.furto.ronda)) return false;
  p.rondou = true; return true;
}
/** Com o produto na mão. @param {M} m @param {PessoaInterna} p @param {string} vao @returns {'segue'|'esconde'} */
export function aoPegar(m, p, vao) {
  if (p.pertences && p.pertences.length && !p.presos.length && !p.guardou) p.vaiGuardar = m.t + .1;
  if (!p.motivo || p.escondeu || p.largou || !PRODUTOS[vao] || !PRODUTOS[vao].roupa) return 'segue';
  if (p.motivo === 'distraido') return (p.forcado || m.rng.furto.chance(m.P.furto.distraido)) && podeEsconder(m) ? 'esconde' : 'segue';
  return p.tentacao >= p.limite && ocasiao(m, p) && podeEsconder(m) ? 'esconde' : 'segue';
}
/** No dia 2, só quando o jogador está olhando aquele corredor. @param {M} m @param {PessoaInterna} p */
function ocasiao(m, p) {
  if (!p.encenado || m.t > p.encenado + 40) return true;
  return m.olho.modo === 'POSTO' && !!m.olho.posto && !m.olho.emViagem && POSTOS_PLANTA[m.olho.posto].corredor === zonaDe(p.x, p.z);
}
/** Um barulho perto anima quem está na dúvida. @param {M} m @param {number} x @param {number} z */
export function ouviu(m, x, z) {
  const P = m.P.furto;
  for (const p of m.gente) if (p.motivo && p.motivo !== 'distraido' && !p.escondeu && CONTA.includes(p.estado) && dist(p.x - x, p.z - z) <= P.barulhoRaio) p.tentacao += P.barulho * (m.e.luz.apagao ? m.P.luz.tentacao : 1);
}
/** "Posso ajudar?" em quem começou ou já escondeu. null = caso comum. @param {M} m @param {PessoaInterna} p @returns {'devolveu'|'pagar'|'nega'|'aperta'|null} */
export function ajuda(m, p) {
  if (p.estado === 'ESCONDE') { devolveJa(m, p); return 'devolveu'; }
  if (!p.escondeu || p.estado === 'PEGO' || p.estado === 'FOGE') return null;
  if (p.motivo === 'distraido') {
    fala(m, p, 'cliente.semVer'); const item = p.escondeu; solta(p, item);
    p.cesta.push(item); p.carinhos++; muda(m, p, 'DECIDE'); m.r.conta.resolvidos++;
    return 'pagar';
  }
  if (p.motivo === 'hesitante' && p.humor >= m.P.encantado) { p.expressaoAte = m.t + 3; muda(m, p, 'DEVOLVE_ESCONDIDO'); gentil(m, p); m.r.conta.resolvidos++; return 'devolveu'; }
  if (p.motivo === 'hesitante') { fala(m, p, 'cliente.naoNada'); return 'nega'; }
  fala(m, p, 'cliente.soOlhando');
  if (!p.apertou) { p.apertou = true; if (p.saindo) { p.saindo *= m.P.furto.aperta; if (p.estado === 'DISFARCA' && p.indo) vaiEmbora(m, p, p.saindo); } }
  return 'aperta';
}
/** Pego no começo do gesto: põe de volta. @param {M} m @param {PessoaInterna} p */
function devolveJa(m, p) {
  const item = p.escondendo; p.escondendo = null;
  estoque.devolve(m, item); m.emite('pessoa.devolveu', { id: p.id, item, vao: item });
  p.largou = true; m.r.conta.resolvidos++;
  for (const i of p.lista) if (i.item === item) i.feito = true;
  segue(m, p);
}
/** Depois de largar o que escondia: paga o que tem ou vai embora. @param {M} m @param {PessoaInterna} p */
function segue(m, p) {
  if (p.cesta.length || p.lista.some(i => !i.feito)) muda(m, p, 'DECIDE'); else vaiEmbora(m, p, 1.2);
}
/** O Gustavo chegou perto de quem foi pego. @param {M} m @param {PessoaInterna} p */
export function gustavoChegou(m, p) { if (p.estado === 'PEGO') muda(m, p, 'PAGA_PEGO'); }
/** Cruzou a soleira com o produto. @param {M} m @param {PessoaInterna} p */
export function escapou(m, p) {
  const item = p.escondeu;
  perde(m, PRODUTOS[item].preco); m.r.conta.escapou++;
  if (p.cena !== undefined && p.cena !== null) m.r.furto.replays.push(p.cena);
  segredo(m, 'escapou', { id: p.id, item });
}

// ─────────────── estados ───────────────
const disfarcado = () => 'EXAMINA', andando = () => 'ANDA';
/** Quanto falta para poder cruzar a porta (regra dos 7 s). @param {M} m @param {PessoaInterna} p */
const falta = (m, p) => p.fimGesto ? p.fimGesto + m.P.furto.justica + .3 - m.t : 0;

function registra() {
  registraEstado('ESCONDE', {
    visivelComo: disfarcado,
    /** @param {M} m @param {PessoaInterna} p @param {any} dados */
    entra(m, p, dados = {}) {
      const P = m.P.furto, vao = dados.vao;
      para(m, p);
      if (dados.tira && !estoque.tira(m, vao)) { muda(m, p, 'DECIDE'); return; }
      if (dados.tira) m.emite('pessoa.pegou', { id: p.id, item: vao, vao });
      if (p.maoR === vao) p.maoR = null; else { const k = p.cesta.indexOf(vao); if (k >= 0 && !dados.tira) p.cesta.splice(k, 1); }
      p.escondendo = vao; p.escondeLugar = lugarDe(m, p);
      p.escondeAte = m.t + P.gesto(m.e.dia); p.escondeDe = m.t;
      const olhaAntes = p.motivo !== 'distraido';
      ordena(m, p.id, 'esconde' + ACAO[p.escondeLugar], P.gesto(m.e.dia), 'ESCONDE', vao);
      if (olhaAntes) olhaPara(m, p, { tipo: 'ponto', x: p.x, y: 1.4, z: p.z < 8.5 ? 0 : 16 }, P.gesto(m.e.dia) * P.olhaAntes, 'furto');
      m.r.conta.furtos++; m.r.furto.houve = true;
    },
    /** @param {M} m @param {PessoaInterna} p */
    passo(m, p) {
      const P = m.P.furto, dur = p.escondeAte - p.escondeDe;
      if (!p.viram && m.t > p.escondeDe + dur * P.flagra) {
        p.viram = true;
        if (m.olho.modo === 'PERTO' && m.olho.pessoa === p.id && !m.olho.emViagem) { devolveJa(m, p); return; }
        notam(m, p);
      }
      if (m.t < p.escondeAte) return;
      const item = p.escondendo; p.escondendo = null; p.escondeu = item; p.fimGesto = m.t;
      for (const i of p.lista) if (i.item === item && !i.feito) { i.feito = true; break; }
      prende(m, p, item, p.escondeLugar); p.cena = guarda(m, p.id);
      segredo(m, 'escondeu', { id: p.id, item, lugar: p.escondeLugar });
      if (p.motivo === 'distraido') { if (p.lista.some(i => !i.feito) || p.cesta.length) muda(m, p, 'DECIDE'); else vaiEmbora(m, p, 0); return; }
      largaLista(p);
      p.saindo = P.passo(m.e.dia) * (p.apertou ? P.aperta : 1);
      if (p.cesta.length && m.rng.furto.chance(P.pagaResto)) muda(m, p, 'DECIDE'); else muda(m, p, 'DISFARCA');
    },
    /** @param {M} m @param {PessoaInterna} p */
    sai(m, p) { ordena(m, p.id, null); if (p.escondendo) { estoque.devolve(m, p.escondendo); p.escondendo = null; } },
  });
  /** Disfarça e vai para a porta; `so: 'sair'` pula o disfarce, se os 7 s deixarem. */
  registraEstado('DISFARCA', {
    visivelComo: (m, p) => p.indo ? 'ANDA' : 'EXAMINA',
    /** @param {M} m @param {PessoaInterna} p @param {any} dados */
    entra(m, p, dados = {}) {
      const P = m.P.furto, g = m.rng.furto, X = p.motivo === 'esperto' ? P.espertoX : P.outrosX;
      p.indo = false; p.porX = p.porX || g.entre(X[0], X[1]);
      const vel = p.saindo || p.passo || 1.2, alvo = { x: p.porX, z: CALCADA.meio };
      const rota = m.nav.rota({ x: p.x, z: p.z }, alvo), caminho = rota ? rota.comprimento : dist(p.x - alvo.x, p.z - alvo.z);
      p.disfarcaAte = m.t + Math.max(dados.so === 'sair' ? 0 : 1.2, falta(m, p) - caminho / vel);
      para(m, p);
      if (dados.so !== 'sair') { p.rumoAlvo = p.rumo + (p.rumo > 0 ? -1.2 : 1.2); }
    },
    /** @param {M} m @param {PessoaInterna} p */
    passo(m, p) {
      if (!p.indo) {
        if (m.t < p.disfarcaAte) return;
        p.indo = true;
        if (p.temCesta && !p.pagou) { suja(m, 'cestinha', p.x, p.z, p.cesta.splice(0)); p.temCesta = false; if (p.maoL === 'cestinha') p.maoL = null; if (p.maoR === 'cestinha') p.maoR = null; }
        parte(m, p, p.saindo || p.passo || 1.2);
      } else if (p.z < 1 && falta(m, p) > .2 && !p.segura) { p.segura = true; para(m, p); }          // cedo demais: olha a rua um instante
      else if (p.segura && falta(m, p) <= 0) { p.segura = false; parte(m, p, p.saindo || p.passo || 1.2); }
    },
  });
  registraEstado('FOGE', {
    visivelComo: andando,
    /** @param {M} m @param {PessoaInterna} p */
    entra(m, p) { p.indo = true; p.saindo = m.P.furto.foge; p.porX = p.porX || m.rng.furto.entre(m.P.furto.espertoX[0], m.P.furto.espertoX[1]); parte(m, p, m.P.furto.foge); },
    /** @param {M} m @param {PessoaInterna} p */
    passo(m, p) { if (p.z < 1 && falta(m, p) > .2 && !p.segura) { p.segura = true; para(m, p); } else if (p.segura && falta(m, p) <= 0) { p.segura = false; parte(m, p, m.P.furto.foge); } },
  });
  registraEstado('PEGO', {
    /** @param {M} m @param {PessoaInterna} p */
    entra(m, p) { para(m, p); p.pegoAte = m.t + m.P.furto.pego; ordena(m, p.id, 'pego', m.P.furto.pego, 'PEGO'); acode(m, p); },
    /** @param {M} m @param {PessoaInterna} p */
    passo(m, p) {
      if (m.t < p.pegoAte) return;
      const item = p.devolvendo; p.devolvendo = null; p.largou = true;             // ninguém chegou: larga ali e vai
      suja(m, 'cestinha', p.x, p.z, [...p.cesta.splice(0), item], !p.temCesta); p.temCesta = false;
      if (p.maoL === 'cestinha') p.maoL = null;
      largaLista(p); vaiEmbora(m, p, 1.3);
    },
    /** @param {M} m @param {PessoaInterna} p */
    sai(m, p) { ordena(m, p.id, null); },
  });
  registraEstado('PAGA_PEGO', {
    /** "Lembra" que esqueceu: o produto vai para a compra e a pessoa, para o caixa. @param {M} m @param {PessoaInterna} p */
    entra(m, p) {
      if (p.devolvendo) { p.cesta.push(p.devolvendo); p.devolvendo = null; }
      p.pego = true; p.humor = m.P.humor.preso; p.humorPreso = true; largaLista(p);
      ordena(m, p.id, 'vergonha', 1.2, 'PAGA_PEGO'); p.vergonhaAte = m.t + 1.2;
    },
    /** @param {M} m @param {PessoaInterna} p */
    passo(m, p) { if (m.t >= p.vergonhaAte) muda(m, p, 'DECIDE'); },
  });
  registraEstado('OFENDIDO', {
    /** @param {M} m @param {PessoaInterna} p */
    entra(m, p) {
      para(m, p); p.ofendeAte = m.t + m.P.furto.ofendido; p.desistiu = 'acusado';
      ordena(m, p.id, 'ofendida', m.P.furto.ofendido, 'OFENDIDO');
      const itens = p.cesta.splice(0);
      for (const mao of /** @type {const} */ (['maoR', 'maoL'])) if (p[mao] && PRODUTOS[p[mao]] && m.e.vaos[p[mao]]) { itens.push(p[mao]); p[mao] = null; } else if (p[mao] === 'cestinha') p[mao] = null;
      if (itens.length || p.temCesta) suja(m, 'cestinha', p.x + .3, p.z, itens.filter(i => m.e.vaos[i]), !p.temCesta);
      p.temCesta = false;
    },
    /** @param {M} m @param {PessoaInterna} p */
    passo(m, p) { if (m.t >= p.ofendeAte && !p.indo) { p.indo = true; p.porX = 6.9; parte(m, p, 1.6); } },
  });
  /** Inocente guarda ou ajeita um pertence, com os mesmos gestos e lugares. */
  registraEstado('GUARDA', {
    visivelComo: disfarcado,
    /** @param {M} m @param {PessoaInterna} p */
    entra(m, p) {
      para(m, p); p.escondeLugar = lugarDe(m, p); p.guardaAte = m.t + m.P.furto.gesto(m.e.dia);
      ordena(m, p.id, 'guarda' + ACAO[p.escondeLugar], m.P.furto.gesto(m.e.dia), 'EXAMINA');
    },
    /** @param {M} m @param {PessoaInterna} p */
    passo(m, p) { if (m.t >= p.guardaAte) { p.guardou = true; prende(m, p, p.pertences[0], p.escondeLugar); muda(m, p, 'DECIDE'); } },
    /** @param {M} m @param {PessoaInterna} p */
    sai(m, p) { ordena(m, p.id, null); },
  });
  registraEstado('DEVOLVE_ESCONDIDO', {
    visivelComo: (m, p) => p.devolveAte ? 'DEVOLVE' : 'ANDA',
    /** @param {M} m @param {PessoaInterna} p */
    entra(m, p) {
      p.devolveAte = 0; ordena(m, p.id, 'vergonha', 1.2, 'ANDA');
      vaiPara(m, p, VAGAS[p.escondeu], { vel: p.passo || 1.2, aoChegar: (mm, q) => { q.devolveAte = mm.t + 1.4; q.rumoAlvo = VAGAS[q.escondeu].rumo; ordena(/** @type {M} */ (mm), q.id, 'devolveContrariado', 1.4, 'DEVOLVE', q.escondeu); } });
    },
    /** @param {M} m @param {PessoaInterna} p */
    passo(m, p) {
      if (!p.devolveAte || m.t < p.devolveAte) return;
      const item = p.escondeu; solta(p, item); p.largou = true;
      estoque.devolve(m, item); m.emite('pessoa.devolveu', { id: p.id, item, vao: item });
      segue(m, p);
    },
  });
}
registra();

/** Sai pela frente e segue na calçada. @param {M} m @param {PessoaInterna} p @param {number} vel */
function parte(m, p, vel) { vaiPara(m, p, { x: p.porX, z: CALCADA.meio }, { vel, aoChegar: (mm, q) => muda(mm, q, 'FORA') }); }

/** A equipe livre e os clientes perto veem o gesto: pista para o jogador, não alerta. @param {M} m @param {PessoaInterna} p */
function notam(m, p) {
  const P = m.P.furto, alvo = /** @type {const} */ ({ tipo: 'pessoa', id: p.id });
  if (m.rng.furto.chance(P.notam(m.e.dia))) {
    let perto = null, d0 = P.notamRaio;
    for (const q of m.gente) {
      if (q.tipo !== 'equipe') continue;
      const ocupada = Object.values(m.e.postos).some(x => POSTOS_PLANTA[x.posto].quem === q.id && x.cliente), d = dist(q.x - p.x, q.z - p.z);
      if (!ocupada && d < d0 && m.nav.ve(q, p)) { perto = q; d0 = d; }
    }
    if (perto) olhaPara(m, perto, alvo, P.notamDura, 'furto');
  }
  for (const q of m.gente) if ((q.tipo === 'cliente' || q.tipo === 'menina') && q !== p && dist(q.x - p.x, q.z - p.z) < P.notamRaio && m.nav.ve(q, p)) { olhaPara(m, q, alvo, P.notamDura, 'furto'); if (q.lembra) q.lembra.viuFurto = p.id; }
}

/** Roupa que sobe a cada dois passos e mostra (ou não) a etiqueta. @param {M} m @param {PessoaInterna} p @param {number} dt */
function pista(m, p, dt) {
  const P = m.P.furto, dia = m.e.dia, anda = p.vel > .3, periodo = anda ? P.periodo : P.periodoParado;
  p.fasePreso = (p.fasePreso || 0) + dt / periodo; p.fasePreso -= Math.floor(p.fasePreso);
  const abre = Math.min(.9, P.janela(dia) * janela(m) / periodo), borda = .12, f = p.fasePreso;
  const sobe = f < borda ? f / borda : f < borda + abre ? 1 : f < 2 * borda + abre ? 1 - (f - borda - abre) / borda : 0;
  for (const o of p.presos) { o.sobe = sobe; o.etiqueta = !PERTENCES[o.item] && (dia <= P.semHoraAte || sobe >= .99); }
}
/** A Vitoria, sem cliente, encara quem passa com algo. @param {M} m @param {PessoaInterna} p */
function encara(m, p) {
  const P = m.P.furto, c = m.e.postos.caixa1, [x, z] = POSTOS_PLANTA.caixa1.objeto.leitor;
  if (p.encarada || p.fila || c.cliente && m.t >= m.r.caixa.irritadaAte || dist(p.x - x, p.z - z) > P.vitoriaRaio || falta(m, p) > 3) return;
  p.encarada = true;
  ordena(m, 'vitoria', 'encara', P.encara, 'ENCARA', p.id); m.emite('pessoa.encarada', { id: p.id });
  if (p.motivo === 'esperto' || p.pagou) return;
  const item = p.escondeu; solta(p, item); p.largou = true; estoque.devolve(m, item);
  m.r.conta.encarados++; vaiEmbora(m, p, 1.3);
}
/** Dias de aprender: se até 60% do dia não houve caso, alguém no corredor mais visto decide já. @param {M} m */
function garantia(m) {
  const P = m.P.furto, dia = m.e.dia;
  if (dia < P.garantiaDe || dia > P.garantiaAte || m.r.furto.houve || m.e.x < P.garantiaEm || m.e.modo !== 'normal') return;
  const corredor = POSTOS_PLANTA[usaMais(m)].corredor, dentro = m.gente.filter(p => p.motivo && !p.escondeu && !p.largou && !p.saiu && p.z > .5);
  const p = dentro.find(q => q.zona === corredor) || dentro[0];
  if (!p || p.forcado) return;
  p.forcado = true; p.limite = 0; p.encenado = 0;
}

export const furto = {
  nome: 'furto', ronda, aoPegar, ajuda, gustavoChegou,
  /** @param {M} m */
  inicia(m) { m.r.furto = { replays: [], houve: false, ultimo: {} }; },
  /** @param {M} m @param {number} dt */
  passo(m, dt) {
    if (m.e.modo === 'livia') return;
    const P = m.P.furto;
    if (m.tick % 30 === 0) garantia(m);
    for (const p of m.gente) {
      if (p.tipo !== 'cliente') continue;
      if (p.presos.length) pista(m, p, dt);
      if (p.vaiGuardar && m.t >= p.vaiGuardar && (p.estado === 'DECIDE' || p.estado === 'ANDA')) { p.vaiGuardar = 0; if (m.rng.furto.chance(.75)) muda(m, p, 'GUARDA'); continue; }
      if (p.escondeu) {
        if (p.estado === 'DISFARCA' || p.estado === 'SAI_BEM' || p.estado === 'FORA') encara(m, p);
        // sem nada para pagar: vai direto para a porta
        else if (p.estado === 'DECIDE' && !p.cesta.length && !p.lista.some(i => !i.feito)) vaiEmbora(m, p, p.saindo || 0);
        continue;
      }
      if (!p.motivo || p.motivo === 'distraido' || p.largou || !CONTA.includes(p.estado)) continue;
      const vao = p.vaga;
      if (!vao || !PRODUTOS[vao] || !PRODUTOS[vao].roupa) continue;
      if (presenca(m, p.x, p.z)) p.tentacao = Math.max(0, p.tentacao - P.desce * dt);
      else p.tentacao += P.sobe * dt * (m.e.luz.apagao ? m.P.luz.tentacao : 1) * (p.zona === 'C1' && m.e.presentes.includes(5) ? P.espelhoC1 : 1);
      if (p.estado === 'PEGA' || p.tentacao < p.limite || !ocasiao(m, p) || !podeEsconder(m)) continue;
      const naMao = p.maoR === vao || p.maoL === vao;
      if (!naMao && m.e.vaos[vao].n < 1) continue;
      if (p.maoL === vao) p.maoL = null;
      muda(m, p, 'ESCONDE', { vao, tira: !naMao });
    }
  },
  /** @param {M} m @param {any} c */
  comando(m, c) {
    if (c.c !== 'puxa') return false;
    const p = m.pessoa(c.pessoa), o = p && p.presos[c.preso], P = m.P.furto;
    if (!p || !o || p.saiu || FURTIVOS.includes(p.estado) && p.estado !== 'DISFARCA' && p.estado !== 'FOGE') return recusa(m, 'puxa', 'nada ali');
    if (m.olho.modo !== 'PERTO' || m.olho.pessoa !== p.id || m.olho.emViagem) return recusa(m, 'puxa', 'longe');
    if (PERTENCES[o.item]) {
      p.presos.splice(c.preso, 1); m.r.conta.inocentes++;
      m.emite('puxao', { id: p.id, item: o.item, deu: 'inocente', x: p.x, z: p.z }); m.emite('pessoa.ofendida', { id: p.id }); fala(m, p, 'cliente.meu');
      muda(m, p, 'OFENDIDO'); barulho(m, p.x, p.z, m.P.barulho.puxao, 'puxao');
      for (const q of m.gente) if (q.tipo === 'cliente' && q !== p && !q.saiu && dist(q.x - p.x, q.z - p.z) <= m.P.humor.raioAcusar) humor(m, q, m.P.humor.viuAcusar, 'viuAcusar');
      return true;
    }
    if (p.tentaram > 1) return recusa(m, 'puxa', 'escapou');
    p.tentaram = (p.tentaram || 0) + 1;
    if (o.etiqueta) {
      m.r.conta.puxoes++;
      m.emite('puxao', { id: p.id, item: o.item, deu: 'certo', x: p.x, z: p.z });
      p.devolvendo = o.item; solta(p, o.item); muda(m, p, 'PEGO');
    } else {
      m.emite('puxao', { id: p.id, item: o.item, deu: 'escapou', x: p.x, z: p.z });
      muda(m, p, 'FOGE');
    }
    barulho(m, p.x, p.z, m.P.barulho.puxao, 'puxao');
    return true;
  },
};
