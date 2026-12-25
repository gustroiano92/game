// Objetos do primeiro plano e puxão (ARQUITETURA 15): existem só no mergulho, respondem ao dedo no mesmo quadro e somem quando a câmera sobe.
/** @import {Postos, CfgPostos, Posto, Quadro} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { criaKit } from './kit.js';
import { criaProdutos } from './produtos.js';
import { criaPadaria } from './padaria.js';
import { criaFrios } from './frios.js';
import { criaCaixa } from './caixa.js';
import { criaPuxao } from './puxao.js';
import { criaLivia } from './livia.js';

/** Versões simples que a cena tem para a visão geral: dão lugar às minhas no mergulho. */
const DA_CENA = {
  padaria: ['pm_assadeira', 'es_assadeira', 'es_saquinho'], frios: ['es_maquina', 'es_balanca', 'pm_maquina', 'pm_balanca'],
  caixa1: ['es_leitor_1', 'es_esteira_1', 'es_visor_1', 'es_gaveta_1', 'es_pote_1'], caixa2: ['es_leitor_2', 'es_esteira_2', 'es_visor_2', 'es_gaveta_2', 'es_pote_2'],
};

/** @param {CfgPostos} cfg @returns {Postos} */
export function criaPostos({ cena3, recursos, camera, gente, barramento, alvos, material }) {
  const grupos = { padaria: new THREE.Group(), frios: new THREE.Group(), caixa: new THREE.Group() };
  for (const k in grupos) { grupos[k].visible = false; grupos[k].name = 'postos_' + k; cena3.add(grupos[k]); }
  /** @type {any} */ let P = null;
  /** @type {Posto|null} */ let aberto = null;
  /** @type {THREE.Object3D[]} */ let escondidos = [];
  const familia = q => q && (q.startsWith('caixa') ? 'caixa' : q);

  const pronto = criaKit({ recursos, material }).then(kit => {
    const produtos = criaProdutos({ kit, recursos }), v3 = new THREE.Vector3(), comum = { kit, barramento, gente, alvos, produtos };
    P = {
      padaria: criaPadaria({ ...comum, grupo: grupos.padaria, aVista: () => aberto === 'padaria' }),
      frios: criaFrios({ ...comum, grupo: grupos.frios, aVista: () => aberto === 'frios', alvoDaMortadela: s => { const a = alvos.pega('mortadela'); if (!a) return false; a.ponto(v3); s.copy(v3); return true; } }),
      caixa: criaCaixa({ ...comum, grupo: grupos.caixa, aVista: () => familia(aberto) === 'caixa', qual: () => aberto }),
      puxao: criaPuxao({ ...comum, cena3, camera }),
    };
    P.livia = criaLivia({ ...comum, cena3, camera, nota: P.caixa.nota });
  });

  function abre(/** @type {Posto|null} */ q) {
    const antes = aberto; aberto = q;
    for (const k in grupos) grupos[k].visible = k === familia(q);
    for (const o of escondidos) o.visible = true; escondidos = [];
    if (q) for (const n of DA_CENA[q]) { const o = cena3.getObjectByName(n); if (o && o.visible) { o.visible = false; escondidos.push(o); } }
    if (familia(q) === 'caixa' && antes !== q) P.caixa.muda();
  }

  return {
    pronto,
    quadro(/** @type {Quadro} */ q) {
      if (!P) return;
      const e = q.estado, no = camera.modo === 'POSTO' || camera.modo === 'LIVIA' ? camera.posto : null;
      // ao sair, os objetos ficam até a câmera chegar aonde vai
      const chegando = no && no !== aberto; if (chegando || (aberto && !no && !camera.viajando)) abre(no);
      if (aberto) { const p = e.postos[aberto]; P[familia(aberto)].quadro(p.obra, p, q.dt, !!chegando, aberto, e.modo === 'livia'); }
      P.puxao.quadro(e, q.dt);
      P.livia.quadro(e, q.dt);
    },
    pega(nome, saida) { return !!P && !!aberto && P[familia(aberto)].pega(nome, saida); },
    descarta() { for (const k in grupos) cena3.remove(grupos[k]); if (P) { P.puxao.descarta(); P.livia.descarta(); } },
  };
}
