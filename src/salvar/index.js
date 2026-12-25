// Salvamento no aparelho (GDD 19). Chave própria: o jogo antigo ('correria-no-mix') não é lido, mexido nem apagado.
// Leitura tolerante: o que falta ou veio torto recebe o padrão; o que não se conhece é guardado como está.
/** @import {Salvar, Salvo, FreguesSalvo, Ajustes} from '../contratos/tipos.js' */

export const CHAVE = 'mix-olho-do-dono';
/** Cópia do último salvamento bom: só é lida se o principal estiver corrompido. */
export const COPIA = CHAVE + '.copia';
const VERSAO = 1;

/** @returns {Ajustes} */
const ajustesPadrao = () => ({ som: true, musica: true, vibra: true, calma: null, tocar: false, tempo: false, canhoto: false, contraste: false });
/** @returns {Salvo} */
export const novo = () => ({
  v: VERSAO, dia: 1, partidas: 0, festa: false, fechouCedoSeguidos: 0, ultimasFaiscas: [], ar: 'comum', cofrinho: 0, recorde: 0,
  dias: {}, fregueses: {}, ensinado: {}, qualquer: null, ajustes: ajustesPadrao(), livia: false,
});

const copia = x => JSON.parse(JSON.stringify(x));
const objeto = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const inteiro = (x, min, max, padrao) => typeof x === 'number' && isFinite(x) ? Math.min(max, Math.max(min, Math.round(x))) : padrao;
/** Dinheiro: até o meio real. */
const dinheiro = x => typeof x === 'number' && isFinite(x) ? Math.min(1e9, Math.max(0, Math.round(x * 2) / 2)) : 0;
const sim = (x, padrao) => typeof x === 'boolean' ? x : padrao;
const textos = (x, max) => Array.isArray(x) ? x.filter(t => typeof t === 'string' && t.length < 40).slice(0, max) : [];

/** @param {any} bruto @returns {FreguesSalvo} */
function acertaFregues(bruto) {
  const f = objeto(bruto);
  return {
    ...f, v: inteiro(f.v, 0, 6, 0), visitas: inteiro(f.visitas, 0, 1e6, 0), seguidos: inteiro(f.seguidos, 0, 1e4, 0), volta: inteiro(f.volta, 0, 1e6, 0),
    lembra: Array.isArray(f.lembra) ? f.lembra.filter(l => Array.isArray(l) && typeof l[0] === 'string' && typeof l[1] === 'number').slice(-2) : [],
    sabe: textos(f.sabe, 12), presente: sim(f.presente, false),
  };
}

/** Qualquer coisa -> um Salvo inteiro e válido. @param {any} bruto @returns {Salvo} */
export function acerta(bruto) {
  const b = objeto(bruto), p = novo(), a = objeto(b.ajustes), s = { ...p, ...b };
  s.v = VERSAO;
  s.dia = inteiro(b.dia, 1, 9999, 1); s.partidas = inteiro(b.partidas, 0, 1e9, 0); s.fechouCedoSeguidos = inteiro(b.fechouCedoSeguidos, 0, 9999, 0);
  s.festa = sim(b.festa, false); s.livia = sim(b.livia, false);
  s.cofrinho = dinheiro(b.cofrinho); s.recorde = dinheiro(b.recorde);
  s.ultimasFaiscas = textos(b.ultimasFaiscas, 12); s.ar = ['comum', 'quente', 'chuva'].includes(b.ar) ? b.ar : 'comum';
  s.dias = {};
  for (const [d, x] of Object.entries(objeto(b.dias))) if (/^\d{1,4}$/.test(d) && x && typeof x === 'object') s.dias[d] = { ...x, carimbo: inteiro(x.carimbo, 0, 3, 1), venda: dinheiro(x.venda) };
  s.fregueses = {};
  for (const [n, f] of Object.entries(objeto(b.fregueses))) if (/^([1-9]|1[0-6])$/.test(n)) s.fregueses[n] = acertaFregues(f);
  s.ensinado = {};
  for (const [g, n] of Object.entries(objeto(b.ensinado))) if (typeof n === 'number' && isFinite(n)) s.ensinado[g] = inteiro(n, 0, 99, 0);
  const q = objeto(b.qualquer);
  s.qualquer = /^\d{8}$/.test(String(q.data)) ? { data: String(q.data), venda: dinheiro(q.venda), carimbo: inteiro(q.carimbo, 0, 3, 0) } : null;
  s.ajustes = p.ajustes;
  for (const k in s.ajustes) if (typeof a[k] === 'boolean') s.ajustes[k] = a[k];
  return s;
}

/** localStorage, ou null se o navegador não deixa (aba anônima antiga, cookies bloqueados). */
function gaveta() {
  try {
    if (new URLSearchParams(location.search).get('salvo') === 'memoria') return null;
    const g = globalThis.localStorage, teste = CHAVE + '.teste';
    g.setItem(teste, '1'); const ok = g.getItem(teste) === '1'; g.removeItem(teste);
    return ok ? g : null;
  } catch { return null; }
}

/** @returns {Salvar} */
export function criaSalvar() {
  const g = gaveta();
  /** Veio de um jogo mais novo que este: joga com o que dá para ler, mas nunca escreve por cima. */
  let doFuturo = false, falhou = false;
  /** @type {Salvo} */ let s = busca();

  function abre(chave) {
    try { const x = JSON.parse(g.getItem(chave)); return x && typeof x === 'object' && !Array.isArray(x) ? x : null; } catch { return null; }
  }
  function busca() {
    const x = g && (abre(CHAVE) || abre(COPIA));
    doFuturo = !!x && typeof x.v === 'number' && x.v > VERSAO;
    return acerta(x);
  }
  function escreve() {
    if (!g || doFuturo) return false;
    try {
      const antes = abre(CHAVE) && g.getItem(CHAVE), agora = JSON.stringify(s);
      if (antes && antes !== agora) g.setItem(COPIA, antes);
      g.setItem(CHAVE, agora);
      falhou = false;
      return true;
    } catch { falhou = true; return false; }   // sem espaço: segue na memória, e a capa avisa
  }

  // outra aba do mesmo jogo gravou: vale o que está no aparelho
  if (g && typeof addEventListener === 'function') addEventListener('storage', e => { if (e.key === CHAVE && e.newValue) s = busca(); });

  return {
    le: () => copia(s),
    grava(x) { s = acerta(copia(x)); return escreve(); },
    muda(fn) { fn(s); s = acerta(s); escreve(); },
    apaga() {
      s = novo();
      if (!g || doFuturo) return;
      try { g.removeItem(CHAVE); g.removeItem(COPIA); } catch { /* fica na memória */ }
    },
    get disponivel() { return !!g && !doFuturo && !falhou; },
  };
}
