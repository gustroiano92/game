// Fiscal da simulação: acompanha um dia passo a passo e anota toda quebra das leis de coerência (GDD 21, itens 1 a 5).
import { criaSim, PASSO } from '../../src/sim/index.js';
import { criaRng } from '../../src/sim/rng.js';
import { folga } from '../../src/sim/nav/malha.js';
import { erroDoEvento } from '../../src/contratos/eventos.js';
import { ACOES, EXPRESSOES, NADA } from '../../src/contratos/nomes.js';
import { VAOS } from '../../src/contratos/produtos.js';

export const perfil = mais => ({ fregueses: {}, partidas: 0, ar: 'comum', ultimasFaiscas: [], fechouCedoSeguidos: 0, ensinado: {}, presentes: [], ...mais });
const SEGREDOS = ['ESCONDE', 'DISFARCA', 'GUARDA', 'DEVOLVE_ESCONDIDO', 'RONDA', 'ROTEIRO', 'NASCE', 'KETHELYN', 'TRABALHA', 'MENINA'];
/** Quem pode ficar parado bastante tempo, e por quê: a fila, o serviço, a conversa, estar perdido, a ronda, esperar a loja abrir ou ter lugar. */
const PODE_PARAR = ['FILA', 'ATENDIDO', 'CONVERSA', 'PROCURA', 'RONDA', 'CHEGA', 'ROTEIRO', 'ESPERA', 'MENINA', 'PEGO', 'DISFARCA'];
const naLoja = p => p.tipo !== 'equipe';

/** @param {any} sim */
export function criaFiscal(sim) {
  const m = sim.qa.mundo, falhas = new Map(), perto = new Map(), parado = new Map(), antes = new Map(), entraram = new Set(), sairam = new Set();
  const r = { falhas, menor: 9, menorPar: '', tempo40: 0, tempo42: 0, pares: 0, maiorPerto: 0, menorFolga: 9, maiorPasso: 0, preso: 0, espera: 0, maxGente: 0, soma: 0 };
  let fora = 0, total = null, repos = false;
  const anota = (qual, texto) => { const f = falhas.get(qual) || { n: 0, ex: [] }; f.n++; if (f.ex.length < 3) f.ex.push(`t=${m.t.toFixed(2)} ${texto}`); falhas.set(qual, f); };
  const deVao = l => { let n = 0; for (const i of l) if (VAOS.includes(i)) n++; return n; };
  const comA = p => deVao(p.cesta) + deVao(p.sacola || []) + deVao([p.maoL, p.maoR, p.escondeu, p.escondendo, p.devolvendo].filter(Boolean));
  const conta = () => { let n = fora + m.r.estoque.quebrados; for (const v of VAOS) n += m.e.vaos[v].n; for (const p of m.gente) if (p.tipo === 'cliente') n += comA(p); for (const c of m.e.chao) n += deVao(c.itens || []); return n; };
  return {
    r, anota, entraram, sairam,
    /** @param {any[]} eventos */
    ve(eventos) {
      for (const ev of eventos) {
        const erro = erroDoEvento(ev); if (erro) anota('evento', erro);
        if (ev.nome.startsWith('segredo')) anota('segredo', ev.nome);
        if (ev.nome === 'estoque' && ['engradados', 'caixasGondola', 'pilha'].includes(ev.qual)) repos = true;
        if (ev.nome === 'pessoa.entrou') entraram.add(ev.id);
        if (ev.nome === 'pessoa.saiu') { if (sairam.has(ev.id)) anota('saiuDuasVezes', ev.id); sairam.add(ev.id); if (m.pessoa(ev.id).x < 0 || m.pessoa(ev.id).x > 9) anota('saiuPelaParede', ev.id); }
        if (ev.nome === 'pessoa.surgiu') { const p = m.pessoa(ev.id); if (p && p.z > 0 && m.tick > 1) anota('surgiuDentro', ev.id); if (p && m.tick > 1 && p.visivel > .15 && !p.visita) anota('surgiuAVista', ev.id + ' ' + p.x); }
        if (ev.nome === 'pessoa.sumiu') { const a = antes.get(ev.id); if (a) { fora += a.leva; if (a.z > 0) anota('sumiuDentro', ev.id); if (a.visivel > .4) anota('sumiuAVista', `${ev.id} x=${a.x.toFixed(2)} v=${a.visivel.toFixed(2)}`); if (entraram.has(ev.id) && !sairam.has(ev.id) && !a.visita) anota('sumiuSemSair', ev.id); antes.delete(ev.id); } }
      }
      const g = m.gente; r.maxGente = Math.max(r.maxGente, g.length); r.soma += g.length;
      for (let i = 0; i < g.length; i++) {
        const p = g[i], v = m.e.pessoas[i], a = antes.get(p.id);
        if (a) { const d = Math.hypot(p.x - a.x, p.z - a.z); if (d > r.maiorPasso) r.maiorPasso = d; if (d > 4.6 * PASSO + .02) anota('salto', `${p.id} ${p.estado} ${d.toFixed(3)}`); }
        const f = folga(p.x, p.z, p.classe === 'cliente'); if (f < r.menorFolga) r.menorFolga = f;
        if (f < (p.raio < .25 ? .17 : .24)) anota('dentroDeMovel', `${p.id} ${p.estado} (${p.x.toFixed(2)}, ${p.z.toFixed(2)}) folga ${f.toFixed(3)}`);
        if (p.z < -.02 && (p.temCesta || p.maoL === 'cestinha' || p.maoR === 'cestinha')) anota('cestinhaNaRua', p.id + ' ' + p.estado);
        if (v.id !== p.id) anota('espelho', p.id);
        if (v.corpo.acao !== NADA && !ACOES[v.corpo.acao]) anota('acao', v.corpo.acao);
        if (!EXPRESSOES[v.corpo.expressao]) anota('expressao', String(v.corpo.expressao));
        if (SEGREDOS.includes(v.estado)) anota('estadoSecreto', `${p.id} ${v.estado}`);
        for (const k of ['motivo', 'tentacao', 'limite', 'escondeu', 'humor']) if (k in v) anota('campoSecreto', k);
        for (const o of p.presos) if (o.etiqueta && !VAOS.includes(o.item)) anota('etiquetaEmPertence', o.item);
        if (naLoja(p)) {
          // parado sem motivo: mais de 8 s no mesmo palmo
          const andando = !!p.destino && !p.fixo, s = parado.get(p.id) || { x: p.x, z: p.z, t: m.t, estado: p.estado, andando };
          if (Math.hypot(p.x - s.x, p.z - s.z) > .15 || s.andando !== andando || !andando && s.estado !== p.estado) { s.x = p.x; s.z = p.z; s.t = m.t; s.estado = p.estado; s.andando = andando; }
          const ha = m.t - s.t; parado.set(p.id, s);
          const livre = andando ? 0 : PODE_PARAR.includes(p.estado) ? 90 : 0;
          if (andando && ha > r.preso) r.preso = ha;
          if (ha > 8 + livre && !s.contou) { s.contou = true; anota('travado', `${p.id} ${p.estado} (${p.x.toFixed(2)}, ${p.z.toFixed(2)}) -> ${p.destino ? p.destino.x.toFixed(2) + ',' + p.destino.z.toFixed(2) : '-'} ${ha.toFixed(1)} s`); }
          if (ha < .1) s.contou = false;
        }
        antes.set(p.id, { x: p.x, z: p.z, leva: p.tipo === 'cliente' ? comA(p) : 0, visivel: p.visivel, visita: p.visita });
        for (let j = i + 1; j < g.length; j++) {
          const q = g[j], dx = p.x - q.x, dz = p.z - q.z; if (dx > .5 || dx < -.5 || dz > .5 || dz < -.5) continue;
          const d = Math.sqrt(dx * dx + dz * dz), k = p.id + '+' + q.id; if (p.par === q.id && q.par === p.id) { perto.delete(k); continue; }
          r.pares++; if (d < r.menor) { r.menor = d; r.menorPar = `${k} ${p.estado}/${q.estado} t=${m.t.toFixed(1)}`; }
          if (d < .4185) r.tempo42 += PASSO;
          if (d < .4) { r.tempo40 += PASSO; const n = (perto.get(k) || 0) + PASSO; perto.set(k, n); if (n > r.maiorPerto) r.maiorPerto = n; if (n > .3 && n - PASSO <= .3) anota('sobreposicao', `${k} ${d.toFixed(3)} m ${p.estado}/${q.estado} (${p.x.toFixed(2)}, ${p.z.toFixed(2)})`); } else perto.delete(k);
        }
      }
      const n = conta(); if (total !== null && n !== total && !(repos && n > total)) anota('produtos', `${total} -> ${n}`); total = n; repos = false;
    },
  };
}

/** Um jogador que mexe em tudo, sem capricho: toca, arrasta, chama, puxa. Serve para sacudir a loja. @param {number} semente @param {number} [ritmo] segundos entre toques */
export function criaMexilhao(semente, ritmo = 1.2) {
  const g = criaRng(semente, 'mexilhao'); let em = 3, voltaEm = Infinity;
  return (sim, manda) => {
    const e = sim.estado; if (e.t > voltaEm) { voltaEm = Infinity; manda({ c: 'camera', modo: 'GERAL', posto: null, pessoa: null, espia: 0, viagem: false }); }
    if (e.fase === 'ABRIR') { if (e.t > 1 && e.tick % 5 === 0) manda({ c: 'porta', abre: Math.min(1, (e.t - 1) / 1.5) }); return; }
    if (e.fase === 'FECHAR') { if (e.tick % 5 === 0) manda({ c: 'porta', fecha: 1 }); return; }
    if (e.t < em) return; em = e.t + ritmo * g.entre(.4, 1.6);
    const gente = e.pessoas.filter(p => p.tipo === 'cliente' && p.z > .5), alguem = gente.length ? gente[g.inteiro(gente.length)] : null;
    const preso = e.pessoas.find(p => p.presos.length);
    switch (g.inteiro(13)) {
      case 0: case 1: { const q = ['padaria', 'frios', 'caixa1', 'caixa2'][g.inteiro(4)]; manda({ c: 'camera', modo: 'POSTO', posto: q, pessoa: null, espia: 0, viagem: false }); voltaEm = e.t + g.entre(3, 9); break; }
      case 2: case 3: if (alguem) { manda({ c: 'camera', modo: 'PERTO', posto: null, pessoa: alguem.id, espia: 0, viagem: false }); manda({ c: 'ajuda', pessoa: alguem.id }); voltaEm = e.t + g.entre(1, 7); } break;
      case 4: { const v = Object.keys(e.vaos).sort((a, b) => e.vaos[a].n - e.vaos[b].n)[0]; if (e.vaos[v].n < 4) manda({ c: 'gustavo', tipo: 'repor', ref: v }); break; }
      case 5: for (const c of e.chao) manda({ c: 'gustavo', tipo: c.tipo, ref: c.id }); break;
      case 6: if (alguem) manda({ c: 'picole', pessoa: alguem.id }); break;
      case 7: manda({ c: 'livia.abraca' }); break;
      case 8: manda({ c: 'corrente' }); break;
      case 9: manda({ c: 'forno' }); manda({ c: 'quadro' }); break;
      case 10: if (preso) { manda({ c: 'camera', modo: 'PERTO', posto: null, pessoa: preso.id, espia: 0, viagem: false }); manda({ c: 'puxa', pessoa: preso.id, preso: 0 }); voltaEm = e.t + 3; } break;
      case 11: manda({ c: 'pao.inclina', v: g.r() < .5 ? .6 : 0 }); break;
      case 12: if (e.porta.alca) manda({ c: 'porta', palmos: 1 }); break;
    }
  };
}

/** Um dia inteiro sob fiscalização. @param {{dia:number, semente:number, modo?:any, perfil?:any, jogador?:any, provoca?:any, opcoes?:any, limite?:number}} o */
export function fiscaliza({ dia, semente, modo, perfil: p, jogador, provoca, opcoes, limite = 900 }) {
  const sim = criaSim({ dia, semente, modo, perfil: perfil(p), opcoes }), f = criaFiscal(sim);
  let n = 0;
  while (sim.estado.fase !== 'FIM' && sim.estado.fase !== 'FECHOU_CEDO' && n < limite * 30) {
    if (jogador) jogador(sim, c => sim.comando(c));
    if (provoca) provoca(sim);
    f.ve(sim.passo()); n++;
  }
  if (n >= limite * 30) f.anota('naoAcabou', `${sim.estado.fase} com ${sim.estado.pessoas.filter(q => q.tipo !== 'equipe').map(q => q.id + ':' + q.estado).join(' ')}`);
  if (sim.estado.fase === 'FIM') for (const id of f.entraram) if (!f.sairam.has(id)) f.anota('entrouENaoSaiu', id);
  return { sim, passos: n, ...f.r };
}
export const relata = r => [...r.falhas].map(([k, v]) => `${k} x${v.n}: ${v.ex.join(' | ')}`).join('\n');
