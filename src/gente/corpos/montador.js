// Monta gente (ARQUITETURA 11): elenco clonado do próprio arquivo, cliente montado por partes. Devolve o Boneco do contrato.
/** @import {Boneco, CfgMontador, Montador, Pessoa} from '../../contratos/tipos.js' */
import * as THREE from 'three';
import { ELENCO, MORPHS, MORPHS_LOD1 } from '../../contratos/nomes.js';
import { criaLuzDePessoa } from '../../cena/materiais.js';
import { criaClientes } from './aparencia.js';
import { abre, esqueleto, geometria, vestida } from './malha.js';
import { criaRosto } from './rosto.js';

export const ATLAS = 'gente/atlas.webp';

/** Brilho por ponto (pele, pano, cabelo, óculos) no mesmo programa da família 'gente'. */
const BRILHO = {
  chave: 'gente-rug',
  /** @param {any} s */
  muda(s) {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float rug; varying float vRug;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRug=rug;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRug;').replace('#include <normal_fragment_begin>', 'roughnessFactor=vRug;\n#include <normal_fragment_begin>');
  },
};

/** @param {CfgMontador} cfg @returns {Montador} */
export function criaMontador({ recursos, material, qualidade }) {
  /** @type {Map<string, any>} */ const formas = new Map();
  /** @type {Map<string, any[]>} */ const guardados = new Map();
  const clientes = criaClientes(recursos);
  const mapa = () => recursos.ja(ATLAS);
  const pronto = Promise.all([recursos.pega(ATLAS), recursos.pega('gente/clientes-base.glb'), ...Object.values(ELENCO).filter(e => e.arquivo !== 'gente/cecilia.glb').map(e => recursos.pega(e.arquivo))]).then(() => {
    const t = mapa();
    t.anisotropy = 2; t.needsUpdate = true;
  });

  /** @param {string} id */
  function doElenco(id) {
    let f = formas.get(id);
    if (!f) {
      const gltf = recursos.ja(ELENCO[id].arquivo);
      if (!gltf) return null;
      const { malhas: m, ossos } = abre(gltf);
      f = { ossos, lod0: geometria([m.m_corpo, m.m_cabelo, m.m_oculos].filter(Boolean)), rosto: geometria([m.m_rosto], MORPHS), lod1: geometria([m.m_lod1], MORPHS_LOD1), lod2: geometria([m.m_lod2]), multidao: null };
      formas.set(id, f);
    }
    return f;
  }

  /** @param {string} chave @param {any} f @param {string} id @param {string} padrao @returns {any} */
  function veste(chave, f, id, padrao) {
    const luz = criaLuzDePessoa(), { raiz: osso0, esqueleto: esq } = esqueleto(f.ossos), raiz = new THREE.Group();
    const mat = material('gente', { mapa: mapa(), porVertice: true, pele: 'alfa', pessoa: luz, extra: BRILHO });
    const corpo = vestida(f.lod0, mat, esq, 'corpo'), rosto = vestida(f.rosto, mat, esq, 'rosto', MORPHS), um = vestida(f.lod1, mat, esq, 'lod1', MORPHS_LOD1), dois = vestida(f.lod2, mat, esq, 'lod2');
    /** @type {Record<string, THREE.Bone>} */ const ossos = Object.fromEntries(esq.bones.map(b => [b.name, b]));
    raiz.add(osso0, corpo, rosto, um, dois);
    raiz.name = chave;
    const cara = criaRosto(id, { rosto, lod1: um, ossos, padrao });
    const b = {
      raiz, esqueleto: esq, ossos, malhas: [corpo, rosto, um, dois], rosto, material: mat, chave, nivel: -1,
      alturaQuadril: ossos.quadril.position.y + ossos.raiz.position.y, escala: f.escala || 1,
      /** @param {0|1|2} n */ lod(n) { if (b.nivel === n) return; b.nivel = n; corpo.visible = rosto.visible = n === 0; um.visible = n === 1; dois.visible = n === 2; },
      expressao: cara.expressao, mistura: cara.mistura, pisca: cara.pisca, fala: cara.fala, olhar: cara.olhar,
      luz: luz.poe, furo(v) { luz.furo.value = v; }, multidao: f.multidao,
      /** volta à pose de repouso, cara padrão e sem retícula */
      limpa() { esq.pose(); cara.pisca(0); cara.fala(0); cara.olhar(0, 0); cara.expressao(padrao, 1); luz.furo.value = 1; raiz.position.set(0, 0, 0); raiz.rotation.set(0, 0, 0); raiz.scale.setScalar(b.escala); b.lod(0); },
    };
    b.limpa();
    return b;
  }

  return {
    pronto,
    /** null só enquanto o arquivo da pessoa não chegou (Cecilia, na etapa 3) */
    monta(/** @type {Pessoa} */ p) {
      const elenco = ELENCO[p.id], chave = elenco ? p.id : clientes.chave(p), livre = guardados.get(chave);
      if (livre && livre.length) { const b = livre.pop(); b.limpa(); return b; }
      let f = elenco ? doElenco(p.id) : formas.get(chave);
      if (!f && !elenco) { f = clientes.monta(p); if (f) formas.set(chave, f); }
      return f ? veste(chave, f, p.id, elenco ? elenco.expressao : 'neutro') : /** @type {any} */ (null);
    },
    devolve(/** @type {any} */ b) {
      if (b.raiz.parent) b.raiz.parent.remove(b.raiz);
      const l = guardados.get(b.chave) || [];
      l.push(b); guardados.set(b.chave, l);
      if (!ELENCO[b.chave]) enxuga(formas, guardados);
    },
    aquece(n) { for (const p of clientes.exemplos(n)) { const b = this.monta(p); if (b) this.devolve(b); } },
  };
}

/** Clientes guardados demais: solta os mais antigos. */
const LIMITE = 24;
function enxuga(formas, guardados) {
  let soltos = [...guardados].filter(([k, l]) => !ELENCO[k] && l.length).map(([k]) => k);
  while (soltos.length > LIMITE) {
    const k = /** @type {string} */ (soltos.shift()), f = formas.get(k);
    for (const b of guardados.get(k)) { b.material.dispose(); b.esqueleto.dispose(); }
    guardados.delete(k); formas.delete(k);
    if (f) for (const g of [f.lod0, f.rosto, f.lod1, f.lod2]) g.dispose();
  }
}
