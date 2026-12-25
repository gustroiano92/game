// Baixa e guarda os recursos (ARQUITETURA 20): 4 por vez, 2 novas tentativas, 20 s de limite, endereço com hash.
/** @import {Recursos} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { espera } from '../comum/util.js';

/** Embutido por tools/monta.mjs: nome -> {h: hash, b: bytes, e: etapa}, já na ordem de baixar.
 * @type {Record<string, {h:string, b:number, e:number}>} */
const MANIFESTO = typeof __MANIFESTO__ === 'undefined' ? {} : __MANIFESTO__;
const JUNTOS = 4, TENTATIVAS = 3, LIMITE = 20000;

/** @returns {Recursos} */
export function criaRecursos() {
  /** @type {Map<string, Promise<any>>} */ const pedidos = new Map();
  /** @type {Map<string, any>} */ const prontos = new Map();
  const leitor = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let abertos = 0;
  /** @type {(()=>void)[]} */ const fila = [];

  const vez = () => new Promise(r => { if (abertos < JUNTOS) { abertos++; r(0); } else fila.push(() => { abertos++; r(0); }); });
  const solta = () => { abertos--; const f = fila.shift(); if (f) f(); };

  function url(nome) {
    const m = MANIFESTO[nome];
    // o substituto do boneco mora junto do código, não em recursos/
    return (nome.startsWith('substitutos/') ? 'src/' : 'recursos/') + nome + (m ? '?h=' + m.h : '');
  }

  async function baixa(nome) {
    let erro;
    for (let i = 0; i < TENTATIVAS; i++) {
      if (i) await espera(400 * i * i);
      const corta = new AbortController(), relogio = setTimeout(() => corta.abort(), LIMITE);
      try {
        const r = await fetch(url(nome), { signal: corta.signal });
        if (!r.ok) throw new Error(`${nome}: resposta ${r.status}`);
        return await r.arrayBuffer();
      } catch (e) { erro = e; } finally { clearTimeout(relogio); }
    }
    throw erro;
  }

  async function textura(nome, dados) {
    const tipo = nome.endsWith('.png') ? 'image/png' : 'image/webp', u = URL.createObjectURL(new Blob([dados], { type: tipo }));
    try {
      const im = new Image(); im.src = u; await im.decode();
      const t = new THREE.Texture(im), luz = nome.startsWith('cena/luz');
      t.name = nome; t.flipY = false;
      t.colorSpace = luz ? THREE.NoColorSpace : THREE.SRGBColorSpace;
      if (luz) { t.channel = 1; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }   // luz assada não tem mipmap (ARTE 19.2)
      t.needsUpdate = true;
      return t;
    } finally { URL.revokeObjectURL(u); }
  }

  async function busca(nome) {
    if (!tem(nome)) throw new Error('recurso fora do manifesto: ' + nome);
    await vez();
    let dados;
    try { dados = await baixa(nome); } finally { solta(); }
    const v = nome.endsWith('.glb') ? await leitor.parseAsync(dados, '')
      : nome.endsWith('.json') ? JSON.parse(new TextDecoder().decode(dados))
        : /\.(webp|png)$/.test(nome) ? await textura(nome, dados) : dados;
    prontos.set(nome, v);
    return v;
  }

  const tem = nome => nome in MANIFESTO;

  function pega(nome) {
    let p = pedidos.get(nome);
    if (!p) {
      p = busca(nome);
      pedidos.set(nome, p);
      p.catch(() => pedidos.delete(nome));   // falhou: o próximo pedido tenta de novo
    }
    return p;
  }

  /** @param {number} numero @param {(p:number)=>void} [avisa] */
  async function etapa(numero, avisa = _ => {}) {
    const nomes = Object.keys(MANIFESTO).filter(k => MANIFESTO[k].e === numero), total = nomes.reduce((s, k) => s + MANIFESTO[k].b, 0);
    if (!nomes.length) { avisa(1); return; }
    let feito = 0, erro = null;
    await Promise.all(nomes.map(k => pega(k).then(() => { feito += MANIFESTO[k].b; avisa(feito / total); }, e => { erro = erro || e; })));
    if (erro) throw erro;
  }

  return { pega, ja: nome => prontos.get(nome) ?? null, tem, url, etapa };
}
