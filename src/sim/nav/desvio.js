// Desvio (ARQUITETURA 7.3): quem anda escolhe entre 9 rumos e 3 velocidades, passa pela direita, dá passagem e recua quando o corredor não
// comporta dois. Por cima de tudo, uma regra dura: ninguém dá um passo que o ponha a menos de 0,42 m de alguém. Assim ninguém atravessa ninguém.
/** @import {Agente, Ponto} from '../../contratos/tipos.js' */
import { CUSTO, CLASSES, celula, folga, tiraDaParede, barraCorrente } from './malha.js';
import { RAIOS } from '../../contratos/planta.js';
import { atan2, sen, cosseno, normaliza, dist } from '../../comum/mat.js';

const HORIZONTE = 1.2, FREIO = 4, GIRO = 7, GRAU = Math.PI / 180;
/** Desvios possíveis, do menor para o maior; o positivo é a direita de quem anda. */
const RUMOS = [0, 22, -22, 45, -45, 70, -70, 100, -100].map(a => ({ a: a * GRAU, s: sen(a * GRAU), c: cosseno(a * GRAU), lado: a < 0 ? .1 : 0 }));
const saida = { x: 0, z: 0 };

/** @typedef {Agente & {classe:string, recuo:any, heranca:number, herancaAte:number, querRota:boolean, rumoAlvo:number|null, vx:number, vz:number,
 *   paradoEm:number, refX:number, refZ:number, refT:number, encolheAte:number, encolhido:number, deLado:boolean, espreme:number, desvio:number, ordem:number}} Corpo */

/** Campos que o desvio guarda em cada um. @param {any} a @param {number} ordem número estável para desempate */
export function preparaCorpo(a, ordem) {
  Object.assign(a, { vx: 0, vz: 0, recuo: null, heranca: 0, herancaAte: 0, querRota: false, refX: a.x, refZ: a.z, refT: 0, encolheAte: 0, encolhido: 0, deLado: false, espreme: 0, desvio: 0, ordem, travou: 0, travaDesde: 0 });
  if (a.rumoAlvo === undefined) a.rumoAlvo = null;
  return a;
}

/** @param {ReturnType<import('./rota.js').criaRotas>} rotas */
export function criaDesvio(rotas) {
  let t = 0, correntePresa = false;
  const viz = /** @type {Corpo[]} */ ([]);
  const medidas = { recuos: 0, socorros: 0 };

  const importancia = a => Math.max(a.prioridade, t < a.herancaAte ? a.heranca : 0) * 1000 - a.ordem;
  const minimo = (a, b) => a.par === b.id && b.par === a.id ? RAIOS.par : RAIOS.minimo;
  const rotaDe = a => a.recuo ? a.recuo.rota : a.rota;

  /** Um candidato de velocidade (vx, vz): quanto custa em relação aos vizinhos. */
  function aperto(a, vx, vz) {
    let soma = 0;
    for (let k = 0; k < viz.length; k++) {
      const b = viz[k], rx = b.x - a.x, rz = b.z - a.z, wx = vx - b.vx, wz = vz - b.vz, m = minimo(a, b) + .02, w2 = wx * wx + wz * wz, rw = rx * wx + rz * wz, r2 = rx * rx + rz * rz;
      if (rw <= 0) continue;                                        // afastando
      let ta = w2 > 1e-6 ? rw / w2 : HORIZONTE; if (ta > HORIZONTE) ta = HORIZONTE;
      const ex = rx - wx * ta, ez = rz - wz * ta, d2 = ex * ex + ez * ez;
      if (d2 < m * m) {
        let tb = 0;
        if (r2 > m * m) { const disc = rw * rw - w2 * (r2 - m * m); tb = disc > 0 && w2 > 1e-6 ? (rw - Math.sqrt(disc)) / w2 : ta; }
        soma += 1 + 2.4 * (1 - Math.min(1, tb / HORIZONTE));
      } else if (d2 < RAIOS.conforto * RAIOS.conforto) soma += .7 * (RAIOS.conforto - Math.sqrt(d2)) / (RAIOS.conforto - m) * (1 - .6 * ta / HORIZONTE);
    }
    return soma;
  }
  function parede(custo, x, z, dx, dz) {
    const a = celula(x + dx * .16, z + dz * .16), b = celula(x + dx * .34, z + dz * .34);
    return (a < 0 || !custo[a] ? 1.6 : 0) + (b < 0 || !custo[b] ? .7 : 0);
  }

  /** @param {Corpo[]} todos @param {Corpo} a @param {number} dt */
  function anda(todos, a, dt) {
    const rota = rotaDe(a), x0 = a.x, z0 = a.z;
    let alvoX = 0, alvoZ = 0, dirX = 0, dirZ = 0, quer = 0;
    if (rota && rota.i < rota.pontos.length) {
      const P = rota.pontos;
      for (;;) {
        const w = P[rota.i], n = P[rota.i + 1]; if (!n) break;
        const dx = w.x - a.x, dz = w.z - a.z, d2 = dx * dx + dz * dz;
        if (d2 < .05 || d2 < .5 && dx * (n.x - w.x) + dz * (n.z - w.z) < 0) rota.i++; else break;
      }
      const w = P[rota.i]; alvoX = w.x - a.x; alvoZ = w.z - a.z;
      const d = Math.sqrt(alvoX * alvoX + alvoZ * alvoZ), fim = rota.i === P.length - 1;
      if (fim && d < .025) {
        // o último centímetro: encosta no lugar exato, se ninguém está perto demais
        rota.i = P.length; quer = 0;
      } else {
        dirX = alvoX / d; dirZ = alvoZ / d;
        quer = a.recuo ? Math.min(a.velMax, 1.3) : a.velMax;
        if (fim) quer = Math.min(quer, Math.sqrt(2 * FREIO * d) * .8, d / dt);
      }
    }
    let vx = 0, vz = 0;
    if (quer > 0) {
      const maxViz = .9 + quer * HORIZONTE; viz.length = 0;
      for (let k = 0; k < todos.length; k++) {
        const b = todos[k]; if (b === a) continue;
        const dx = b.x - x0, dz = b.z - z0, d2 = dx * dx + dz * dz, al = maxViz + b.vel; if (d2 > al * al) continue;
        viz.push(b);
      }
      const custo = CUSTO[a.classe];
      vx = dirX * quer; vz = dirZ * quer;
      const direto = aperto(a, vx, vz);
      if (direto > 0 || a.desvio) {
        let melhor = Infinity, escolha = 0;
        for (let k = 0; k < RUMOS.length; k++) {
          const r = RUMOS[k], dx = dirX * r.c + dirZ * r.s, dz = dirZ * r.c - dirX * r.s, muro = parede(custo, x0, z0, dx, dz);
          for (let v = 0; v < 2; v++) {
            const f = v ? .5 : 1, s = quer * f;
            const nota = (1 - f * r.c) * 1.05 + r.lado + Math.abs(r.a - a.desvio) * .18 + muro * (k ? 1 : .5) + aperto(a, dx * s, dz * s);
            if (nota < melhor) { melhor = nota; vx = dx * s; vz = dz * s; escolha = r.a; }
          }
        }
        const ficar = 1.25 + aperto(a, 0, 0) * .8;
        if (ficar < melhor) { vx = vz = 0; escolha = a.desvio; }
        a.desvio = direto > 0 ? escolha : Math.abs(a.desvio) < .1 ? 0 : a.desvio * .7;
      }
    }
    // inércia: chega à velocidade em uns 0,3 s
    const lim = (a.velMax > 3 ? 11 : 5.5) * dt; let ax = vx - a.vx, az = vz - a.vz; const am = Math.sqrt(ax * ax + az * az);
    if (am > lim) { ax *= lim / am; az *= lim / am; }
    a.vx += ax; a.vz += az;
    let mx = a.vx * dt, mz = a.vz * dt;
    if (rota && rota.i === rota.pontos.length - 1 && quer > 0) { const d = Math.sqrt(alvoX * alvoX + alvoZ * alvoZ); if (Math.sqrt(mx * mx + mz * mz) > d) { mx = alvoX; mz = alvoZ; } }
    if (rota && rota.i >= rota.pontos.length && !a.recuo) { const w = rota.pontos[rota.pontos.length - 1]; mx = w.x - a.x; mz = w.z - a.z; a.vx = a.vz = 0; }
    desloca(todos, a, mx, mz, dt);
  }

  /** A regra dura. */
  function desloca(todos, a, mx, mz, dt) {
    const x0 = a.x, z0 = a.z, cliente = CLASSES[a.classe].cliente, raio = a.raio < .25 ? a.raio : RAIOS.espremido;
    if (mx * mx + mz * mz < 1e-10) { a.vel = 0; gira(a, 0, 0, dt); return; }
    let x = x0 + mx, z = z0 + mz;
    tiraDaParede(x, z, raio, cliente, saida); x = saida.x; z = saida.z;
    for (let volta = 0; volta < 2; volta++) {
      let bateu = false;
      for (let k = 0; k < todos.length; k++) {
        const b = todos[k]; if (b === a) continue;
        const ex = x - b.x; if (ex > .5 || ex < -.5) continue;
        const ez = z - b.z; if (ez > .5 || ez < -.5) continue;
        const d2 = ex * ex + ez * ez, m = minimo(a, b); if (d2 >= m * m - 1e-7) continue;
        const ox = x0 - b.x, oz = z0 - b.z, o2 = ox * ox + oz * oz;
        if (d2 >= o2 - 1e-9) continue;                                // já estava perto e está saindo
        bateu = true;
        // escorrega: tira do passo a parte que vai de encontro
        const o = Math.sqrt(o2) || 1e-6, nx = ox / o, nz = oz / o, dx = x - x0, dz = z - z0, p = dx * nx + dz * nz, folgaR = Math.min(0, m - o);
        const tira = p < folgaR ? folgaR - p : 0; x += nx * tira; z += nz * tira;
        const e2 = (x - b.x) * (x - b.x) + (z - b.z) * (z - b.z);
        if (e2 < m * m - 1e-7 && e2 < o2 - 1e-9) { const e = Math.sqrt(e2) || 1e-6, q = Math.min(m, o) / e; x = b.x + (x - b.x) * q; z = b.z + (z - b.z) * q; }
      }
      if (!bateu) break;
      if (folga(x, z, cliente) < raio - .004) { tiraDaParede(x, z, raio, cliente, saida); x = saida.x; z = saida.z; }
    }
    if (correntePresa && barraCorrente(x, z) && !barraCorrente(x0, z0)) { x = x0; z = z0; }
    // conferência final: se ainda sobrou aperto, este passo não acontece
    for (let k = 0; k < todos.length; k++) {
      const b = todos[k]; if (b === a) continue;
      const ex = x - b.x, ez = z - b.z, d2 = ex * ex + ez * ez, m = minimo(a, b);
      if (d2 < m * m - 1e-5) { const ox = x0 - b.x, oz = z0 - b.z; if (d2 < ox * ox + oz * oz - 1e-9) { x = x0; z = z0; break; } }
    }
    if (folga(x, z, cliente) < raio - .02 && folga(x, z, cliente) < folga(x0, z0, cliente) - 1e-6) { x = x0; z = z0; }
    const dx = x - x0, dz = z - z0, d = Math.sqrt(dx * dx + dz * dz);
    a.x = x; a.z = z; a.vel = d / dt; a.andou += d;
    if (d < Math.sqrt(mx * mx + mz * mz) * .6) { a.vx = dx / dt; a.vz = dz / dt; }   // bateu: perde o embalo do corpo
    gira(a, dx, dz, dt);
  }

  /** O corpo vira para onde vai; quem recua dois passos ou se espreme de lado continua olhando para a frente. */
  function gira(a, dx, dz, dt) {
    let alvo = a.rumo;
    if (a.vel > .15) {
      alvo = atan2(dx, dz);
      const rota = rotaDe(a);
      if (rota && rota.i < rota.pontos.length) {
        const w = rota.pontos[rota.i], frente = atan2(w.x - a.x, w.z - a.z);
        if (a.recuo && a.recuo.re) alvo = normaliza(alvo + Math.PI);
        else if (a.vel < .7 && Math.abs(normaliza(alvo - frente)) > .9) alvo = frente;
      }
    } else if (a.parado && a.rumoAlvo !== null) alvo = a.rumoAlvo;
    const falta = normaliza(alvo - a.rumo), max = (a.vel > .15 ? GIRO : 5) * dt;
    a.rumo = normaliza(a.rumo + (falta > max ? max : falta < -max ? -max : falta));
  }

  /** Quem está logo adiante e atrapalha. */
  function naFrente(todos, a) {
    const rota = rotaDe(a); if (!rota || rota.i >= rota.pontos.length) return null;
    const w = rota.pontos[rota.i], dx = w.x - a.x, dz = w.z - a.z, d = Math.sqrt(dx * dx + dz * dz) || 1;
    let melhor = null, nota = .35;
    for (const b of todos) {
      if (b === a) continue; const ex = b.x - a.x, ez = b.z - a.z, e = Math.sqrt(ex * ex + ez * ez); if (e > 1.15) continue;
      const n = (ex * dx + ez * dz) / (e * d) + (1.15 - e); if (n > nota) { nota = n; melhor = b; }
    }
    return melhor;
  }
  /** O caminho de b nos próximos metros, em segmentos. */
  function caminhoDe(b, metros = 4.5) {
    const l = [], rota = rotaDe(b); let x = b.x, z = b.z;
    if (rota) for (let i = rota.i; i < rota.pontos.length && metros > 0; i++) { const w = rota.pontos[i]; l.push([x, z, w.x, w.z]); metros -= dist(w.x - x, w.z - z); x = w.x; z = w.z; }
    if (!l.length) l.push([x, z, x, z]);
    return l;
  }
  /** a procura um canto livre para b passar. */
  function recua(todos, a, b) {
    const foge = caminhoDe(b); let pontos = rotas.refugio(a.classe, a, todos, foge);
    if (!pontos) {
      // só há saída se quem está atrás também recuar: a leva a pressa de b, e quem está atrás cede a ela
      pontos = rotas.refugio(a.classe, a, todos.filter(c => c === b || c.parado), foge, 6);
      if (!pontos) return false;
      a.heranca = Math.max(a.heranca, importancia(b) / 1000); a.herancaAte = t + 4;
    }
    const w = pontos[0];
    a.recuo = { rota: { pontos, i: 0, comprimento: 0 }, b, ate: t + 6, re: dist(w.x - a.x, w.z - a.z) < .8 && pontos.length === 1 };
    a.desvio = 0; a.refT = t; medidas.recuos++;
    return true;
  }

  function destrava(todos, a) {
    if (a.recuo) {
      const b = a.recuo.b, chegou = a.recuo.rota.i >= a.recuo.rota.pontos.length, dx = a.x - b.x, dz = a.z - b.z, d = dist(dx, dz);
      const passou = d > .7 && (b.vx * dx + b.vz * dz < 0 || d > 2.2) && b.vel > .1;
      if (t > a.recuo.ate || !b.rota && !b.recuo && chegou || chegou && passou) { a.recuo = null; a.querRota = true; a.refX = a.x; a.refZ = a.z; a.refT = t; return; }
      // recuando e barrado por quem vem atrás: esse também recua, agora do caminho de quem recua
      const ex = a.x - a.refX, ez = a.z - a.refZ;
      if (chegou || ex * ex + ez * ez > .04) { a.refX = a.x; a.refZ = a.z; a.refT = t; } else if (t - a.refT > .5 && t > a.travou) {
        a.travou = t + .6; const c = naFrente(todos, a);
        if (c && c !== b && !c.fixo && !(c.recuo && c.recuo.b === a)) { a.heranca = Math.max(a.heranca, importancia(b) / 1000); a.herancaAte = t + 4; recua(todos, c, a); a.recuo.ate = Math.max(a.recuo.ate, t + 4); }
      }
      return;
    }
    if (a.parado || a.fixo || !a.rota) { a.refX = a.x; a.refZ = a.z; a.refT = t; a.travou = 0; return; }
    const ex = a.x - a.refX, ez = a.z - a.refZ;
    if (ex * ex + ez * ez > .09) { a.refX = a.x; a.refZ = a.z; a.refT = t; a.travou = 0; return; }
    const parou = t - a.refT;
    if (parou < .7 || t < a.travou) return;
    a.travou = t + .5;
    const b = naFrente(todos, a);
    if (!b) { if (parou > 1.5) { a.querRota = true; a.travou = t + 1.5; } return; }
    if (b.parado || b.rota && b.vel < .05 && rotaDe(b) && rotaDe(b).i >= rotaDe(b).pontos.length) { b.encolheAte = t + 1.6; a.querRota = true; a.travou = t + (a.rota.aperto ? 1.6 : 1); return; }
    if (b.recuo && b.recuo.b === a) return;
    if (parou > 6) medidas.socorros++;
    if (importancia(a) < importancia(b) || parou > 3.5 && !b.recuo) { if (!recua(todos, a, b) && !b.recuo) recua(todos, b, a); }
    else if (parou > 1.6 && !b.recuo) recua(todos, b, a);
  }

  /** Parado numa vaga, encosta 11 cm na prateleira para alguém passar, e volta. */
  function encolhe(todos, a, dt) {
    if (a.paradoX === undefined || !a.podeEncolher) { gira(a, 0, 0, dt); a.vel = 0; return; }
    const quer = t < a.encolheAte ? .11 : 0, r = a.rumoAlvo === null ? a.rumo : a.rumoAlvo;
    const px = a.paradoX + sen(r) * quer, pz = a.paradoZ + cosseno(r) * quer, dx = px - a.x, dz = pz - a.z, d = dist(dx, dz);
    if (d < .004) { a.vel = 0; gira(a, 0, 0, dt); return; }
    const p = Math.min(d, .3 * dt) / d, andou = a.andou, rumo = a.rumo;
    desloca(todos, a, dx * p, dz * p, dt);
    a.andou = andou + (a.andou - andou) * .5; a.rumo = rumo; a.vel = 0; gira(a, 0, 0, dt);
  }

  return {
    medidas,
    /** @param {Corpo[]} todos @param {number} dt @param {number} agora @param {boolean} presa corrente */
    move(todos, dt, agora, presa) {
      t = agora; correntePresa = presa;
      for (let k = 0; k < todos.length; k++) {
        const a = todos[k];
        if (a.fixo) { a.vx = a.vz = a.vel = 0; gira(a, 0, 0, dt); continue; }   // o gesto segura no lugar
        if (a.parado) { a.vx = a.vz = 0; encolhe(todos, a, dt); continue; }
        if (!rotaDe(a)) { a.vx = a.vz = 0; a.vel = 0; gira(a, 0, 0, dt); continue; }
        anda(todos, a, dt);
      }
      // folga de quem ficou perto demais (fim de um abraço, por exemplo): meio metro por segundo, sem entrar em ninguém
      for (let volta = 0; volta < 2; volta++) for (let i = 0; i < todos.length; i++) for (let j = i + 1; j < todos.length; j++) {
        const a = todos[i], b = todos[j], dx = a.x - b.x; if (dx > .42 || dx < -.42) continue;
        const dz = a.z - b.z, m = minimo(a, b), d2 = dx * dx + dz * dz; if (d2 >= (m - .003) * (m - .003)) continue;
        const d = Math.sqrt(d2) || .01, f = Math.min((m - d) / 2, .25 * dt) / d, ux = d2 ? dx * f : .25 * dt, uz = dz * f;
        const va = a.vel, vb = b.vel, ra = a.rumo, rb = b.rumo;
        if (!a.fixo && !(a.fila && a.parado)) desloca(todos, a, ux, uz, dt);
        if (!b.fixo && !(b.fila && b.parado)) desloca(todos, b, -ux, -uz, dt);
        a.vel = va; b.vel = vb; a.rumo = ra; b.rumo = rb;
      }
      for (let k = 0; k < todos.length; k++) destrava(todos, todos[k]);
    },
    /** Folga lateral pequena de quem anda: o corpo passa de lado. */
    espremido(todos, a) {
      if (a.vel < .15) return false;
      if (folga(a.x, a.z, CLASSES[a.classe].cliente) < a.raio - .005) return true;
      for (const b of todos) if (b !== a) { const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz < .25) return true; }
      return false;
    },
  };
}
