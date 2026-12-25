// Rotas: A* na malha, com a distância exata até o destino como guia, puxão de corda no resultado e custo do que se mexe (gente parada,
// poça, caixas, corrente presa) por cima do fixo.
/** @import {Ponto, Rota, Agente} from '../../contratos/tipos.js' */
import { LADO, NX, N, celula, iDe, jDe, xDe, zDe, CUSTO, CLASSES, DUTO, MAO_UNICA, DA_CORRENTE } from './malha.js';
import { VAGAS, POSTOS_PLANTA, PONTOS, SAIDAS } from '../../contratos/planta.js';

const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1], PASSO8 = DX.map((x, k) => DZ[k] * NX + x), DIAG = Math.SQRT2;
export const PAREDE = 1e6;

// ───────── fila de prioridade em vetores ─────────
const MAX = N * 8, hk = new Float64Array(MAX), hc = new Int32Array(MAX); let hn = 0;
function poe(k, c) {
  let i = hn++;
  while (i > 0) { const p = i - 1 >> 1; if (hk[p] < k || hk[p] === k && hc[p] <= c) break; hk[i] = hk[p]; hc[i] = hc[p]; i = p; }
  hk[i] = k; hc[i] = c;
}
let topo = 0;
function tira() {
  topo = hk[0]; const c0 = hc[0]; hn--;
  if (hn > 0) {
    const k = hk[hn], c = hc[hn]; let i = 0;
    for (;;) {
      let f = 2 * i + 1; if (f >= hn) break;
      if (f + 1 < hn && (hk[f + 1] < hk[f] || hk[f + 1] === hk[f] && hc[f + 1] < hc[f])) f++;
      if (k < hk[f] || k === hk[f] && c <= hc[f]) break;
      hk[i] = hk[f]; hc[i] = hc[f]; i = f;
    }
    hk[i] = k; hc[i] = c;
  }
  return c0;
}

// ───────── distância até os destinos de sempre (vaga, fila, posto, saída), uma vez por página ─────────
const FIXOS = new Set();
for (const k in VAGAS) FIXOS.add(celula(VAGAS[k].x, VAGAS[k].z));
for (const k in POSTOS_PLANTA) { for (const [x, z] of POSTOS_PLANTA[k].fila) FIXOS.add(celula(x, z)); FIXOS.add(celula(POSTOS_PLANTA[k].lugar[0], POSTOS_PLANTA[k].lugar[1])); }
for (const l of [PONTOS.cestinhasPega, PONTOS.forno, PONTOS.fornoPorta, PONTOS.quadroPega, PONTOS.freezerPega, PONTOS.carrinhoRachel, ...Object.values(SAIDAS)]) FIXOS.add(celula(l[0], l[1]));
/** @type {Map<string, Float32Array>} */ const campos = new Map();
function campoAte(classe, alvo) {
  if (!FIXOS.has(alvo)) return null;
  const chave = classe + alvo; let d = campos.get(chave);
  if (d) return d;
  const c = CUSTO[classe]; d = new Float32Array(N).fill(Infinity); d[alvo] = 0; hn = 0; poe(0, alvo);
  while (hn) {
    const u = tira(); if (topo > d[u] + 1e-4) continue;
    for (let k = 0; k < 8; k++) {
      const v = u + PASSO8[k]; if (v < 0 || v >= N || !c[v]) continue;
      if (k > 3 && (!c[u + DX[k]] || !c[u + DZ[k] * NX])) continue;
      // anda-se de v para u: contra a mão se u está em X menor
      const q = d[u] + (k > 3 ? DIAG : 1) * LADO * ((c[u] || 1) + c[v]) / 2 + (DX[k] > 0 && DUTO[u] && DUTO[v] ? MAO_UNICA.custo * LADO : 0);
      if (q < d[v] - 1e-5) { d[v] = q; poe(q, v); }
    }
  }
  campos.set(chave, d);
  return d;
}

const g = new Float32Array(N), marca = new Uint32Array(N), feito = new Uint32Array(N), pai = new Int32Array(N); let vez = 0;

export function criaRotas() {
  /** custo somado por cima do fixo; PAREDE = não passa */
  const extra = new Float32Array(N), mexidas = new Int32Array(N); let nm = 0;
  /** @type {{id:string, x:number, z:number, r:number, custo:number}[]} */ const bloqueios = [];
  let correntePresa = false;

  function carimba(x, z, r, custo) {
    const i0 = Math.max(0, iDe(x - r)), i1 = Math.min(NX - 1, iDe(x + r)), j0 = Math.max(0, jDe(z - r)), j1 = Math.min(N / NX - 1, jDe(z + r)), r2 = r * r;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = xDe(i) - x, dz = zDe(j) - z; if (dx * dx + dz * dz >= r2) continue;
      const k = j * NX + i; if (!extra[k]) mexidas[nm++] = k; if (extra[k] < custo) extra[k] = custo;
    }
  }
  function limpa() { while (nm) extra[mexidas[--nm]] = 0; }

  /** Carimba o chão, a corrente e a gente parada. */
  function prepara(classe, eu, gente, duro) {
    limpa();
    for (const b of bloqueios) carimba(b.x, b.z, b.r + CLASSES[classe].raio, b.custo === Infinity ? PAREDE : b.custo);
    if (correntePresa) for (const k of DA_CORRENTE) { if (!extra[k]) mexidas[nm++] = k; extra[k] = PAREDE; }
    if (gente) for (const p of gente) {
      if (p === eu || !p.parado || eu && eu.par === p.id) continue;
      carimba(p.x, p.z, .62, 1.4);
      carimba(p.x, p.z, .45, duro ? PAREDE : 14);
    }
  }

  function acha(classe, de, para, comGente) {
    const c = CUSTO[classe], h = campoAte(classe, para), px = para % NX, pz = para / NX | 0;
    const guia = k => { if (h) return h[k]; const a = Math.abs(k % NX - px), b = Math.abs((k / NX | 0) - pz); return LADO * (a > b ? a + .41421 * b : b + .41421 * a); };
    vez++; hn = 0; g[de] = 0; marca[de] = vez; pai[de] = -1; poe(guia(de) * 1.03, de);
    let vistos = 0;
    while (hn) {
      const u = tira(); if (feito[u] === vez) continue; feito[u] = vez;
      if (u === para) return true;
      if (++vistos > 14000) return false;
      for (let k = 0; k < 8; k++) {
        const v = u + PASSO8[k]; if (v < 0 || v >= N || !c[v] || feito[v] === vez) continue;
        const e = extra[v]; if (e >= PAREDE && v !== para) { if (extra[u] < PAREDE) continue; }     // quem já está no aperto pode sair dele
        if (k > 3 && (!c[u + DX[k]] || !c[u + DZ[k] * NX])) continue;
        const q = g[u] + (k > 3 ? DIAG : 1) * LADO * (((c[u] || 1) + c[v]) / 2 + (e >= PAREDE ? 30 : e)) + (DX[k] < 0 && DUTO[u] && DUTO[v] ? MAO_UNICA.custo * LADO : 0);
        if (marca[v] !== vez || q < g[v] - 1e-5) { const f = q + guia(v) * 1.03; if (f === Infinity) continue; marca[v] = vez; g[v] = q; pai[v] = u; poe(f, v); }
      }
    }
    return false;
  }
  /** Custo da linha reta entre duas células; Infinity se bate. */
  function reta(classe, a, b) {
    const c = CUSTO[classe], ax = a % NX, az = a / NX | 0, bx = b % NX, bz = b / NX | 0, dx = bx - ax, dz = bz - az, n = Math.max(Math.abs(dx), Math.abs(dz)) * 2;
    if (!n) return 0;
    const passo = Math.sqrt(dx * dx + dz * dz) * LADO / n; let soma = 0, antes = a;
    for (let k = 1; k <= n; k++) {
      const u = Math.floor(az + dz * k / n + .5) * NX + Math.floor(ax + dx * k / n + .5);
      if (!c[u] || extra[u] >= PAREDE && u !== b) return Infinity;
      soma += passo * (c[u] + extra[u]) + (dx < 0 && DUTO[u] && DUTO[antes] ? MAO_UNICA.custo * passo : 0); antes = u;
    }
    return soma;
  }
  const trilha = new Int32Array(4000);
  function puxa(classe, para, x, z) {
    let n = 0; for (let k = para; k >= 0 && n < 4000; k = pai[k]) trilha[n++] = k;
    // trilha[n-1] é a partida
    const pontos = [], cabe = (i, t) => reta(classe, trilha[i], trilha[t]) <= (g[trilha[t]] - g[trilha[i]]) * 1.02 + .03;
    for (let i = n - 1; i > 0;) {
      let bom = i - 1, ruim = -1;
      for (let salto = 4; bom > 0; salto *= 2) { const t = Math.max(0, i - salto); if (cabe(i, t)) bom = t; else { ruim = t; break; } }
      while (bom - ruim > 1 && ruim >= 0) { const t = bom + ruim >> 1; if (cabe(i, t)) bom = t; else ruim = t; }
      i = bom;
      if (i > 0) pontos.push({ x: xDe(trilha[i] % NX), z: zDe(trilha[i] / NX | 0) });
    }
    pontos.push({ x, z });
    return pontos;
  }
  /** Célula andável mais perto, até 0,6 m. */
  function perto(classe, x, z) {
    const c = CUSTO[classe], k = celula(x, z); if (k < 0) return -1; if (c[k]) return k;
    let melhor = -1, md = 1e9; const i0 = k % NX, j0 = k / NX | 0;
    for (let j = Math.max(0, j0 - 6); j <= j0 + 6; j++) for (let i = Math.max(0, i0 - 6); i <= i0 + 6 && i < NX; i++) {
      const q = j * NX + i; if (q >= N || !c[q]) continue;
      const dx = xDe(i) - x, dz = zDe(j) - z, d = dx * dx + dz * dz; if (d < md) { md = d; melhor = q; }
    }
    return melhor;
  }

  return {
    extra, carimba, limpa, prepara, perto,
    get bloqueios() { return bloqueios; },
    corrente(presa) { correntePresa = presa; },
    bloqueia(id, forma, custo = Infinity) { this.libera(id); bloqueios.push({ id, x: forma.x, z: forma.z, r: forma.r, custo }); },
    libera(id) { const i = bloqueios.findIndex(b => b.id === id); if (i >= 0) bloqueios.splice(i, 1); },
    /** @param {Ponto} de @param {Ponto} para @param {{classe?:string, eu?:any, gente?:any[]}} [o] @returns {Rota|null}
     * `aperto` na rota: só deu para passar por cima de gente parada; quem anda espera. */
    rota(de, para, { classe = 'cliente', eu = null, gente = null } = {}) {
      const a = perto(classe, de.x, de.z), b = perto(classe, para.x, para.z);
      if (a < 0 || b < 0) return null;
      let aperto = false;
      prepara(classe, eu, gente, true);
      if (!acha(classe, a, b)) { aperto = true; prepara(classe, eu, gente, false); if (!acha(classe, a, b)) { limpa(); return null; } }
      const pontos = puxa(classe, b, para.x, para.z);
      limpa();
      let comprimento = 0, x = de.x, z = de.z;
      for (const p of pontos) { comprimento += Math.sqrt((p.x - x) * (p.x - x) + (p.z - z) * (p.z - z)); x = p.x; z = p.z; }
      return /** @type {any} */ ({ pontos, i: 0, comprimento, aperto });
    },
    /** Metros andando até um destino de sempre, sem contar gente. @returns {number} */
    distancia(de, para, classe = 'cliente') {
      const h = campoAte(classe, celula(para.x, para.z)), a = perto(classe, de.x, de.z);
      if (h && a >= 0 && h[a] < Infinity) return h[a];
      const dx = de.x - para.x, dz = de.z - para.z; return Math.sqrt(dx * dx + dz * dz) * 1.3;
    },
    /** Lugar mais perto de `eu` a 0,5 m ou mais do caminho dos outros. foge: segmentos [x0,z0,x1,z1][]. todos: gente que não se atravessa.
     * @returns {Ponto[]|null} pontos até lá */
    refugio(classe, eu, todos, foge, alcance = 3.6, sepCaminho = .5) {
      const c = CUSTO[classe]; limpa();
      for (const b of bloqueios) carimba(b.x, b.z, b.r + .2, 2);
      if (correntePresa) for (const k of DA_CORRENTE) { if (!extra[k]) mexidas[nm++] = k; extra[k] = PAREDE; }
      for (const p of todos) if (p !== eu) carimba(p.x, p.z, .45, PAREDE);
      const de = perto(classe, eu.x, eu.z); if (de < 0) { limpa(); return null; }
      const s2 = sepCaminho * sepCaminho; let achou = -1;
      vez++; hn = 0; g[de] = 0; marca[de] = vez; pai[de] = -1; poe(0, de);
      while (hn) {
        const u = tira(); if (feito[u] === vez) continue; feito[u] = vez;
        if (g[u] > alcance) break;
        const x = xDe(u % NX), z = zDe(u / NX | 0);
        let serve = extra[u] < 1;
        for (let k = 0; serve && k < foge.length; k++) {
          const [x0, z0, x1, z1] = foge[k], dx = x1 - x0, dz = z1 - z0, l = dx * dx + dz * dz; let t = l ? ((x - x0) * dx + (z - z0) * dz) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = x - x0 - t * dx, ez = z - z0 - t * dz; if (ex * ex + ez * ez < s2) serve = false;
        }
        if (serve) { achou = u; break; }
        for (let k = 0; k < 8; k++) {
          const v = u + PASSO8[k]; if (v < 0 || v >= N || !c[v] || feito[v] === vez) continue;
          if (extra[v] >= PAREDE && extra[u] < PAREDE) continue;
          if (k > 3 && (!c[u + DX[k]] || !c[u + DZ[k] * NX])) continue;
          const q = g[u] + (k > 3 ? DIAG : 1) * LADO * (extra[v] >= PAREDE ? 2 : 1);
          if (marca[v] !== vez || q < g[v] - 1e-5) { marca[v] = vez; g[v] = q; pai[v] = u; poe(q, v); }
        }
      }
      if (achou < 0) { limpa(); return null; }
      const pontos = puxa(classe, achou, xDe(achou % NX), zDe(achou / NX | 0));
      limpa();
      return pontos;
    },
  };
}
