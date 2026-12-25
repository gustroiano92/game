// Brinquedos do modo da Lívia (GDD 17): alvos grandes, a bandeja da ponta da gôndola com três produtos gigantes e as duas notas.
/** @import {Kit} from './kit.js' */
/** @import {Barramento, Alvos, Estado, Camera} from '../contratos/tipos.js' */
import * as THREE from 'three';
import { PRODUTOS } from '../contratos/produtos.js';
import { POSTOS_PLANTA } from '../contratos/planta.js';
import { limita, paraTres } from '../comum/mat.js';
import { puxa } from '../camera/molas.js';
import { criaPoeira, estoura } from './kit.js';

/** Bandeja na ponta da gôndola B e quanto o produto cresce. */
const BANDEJA = [4.78, 5.42, .78], GRANDE = 2.5, ALTO_MAX = .52, PASSO = .40;
/** Esconderijos da Cecilia: onde tocar, [x, z, altura]. */
const ESCONDE = { freezer: [5.1, 2.6, .9], pilha: [8.6, 2.6, .8], gondolaB: [5.3, 5.8, .9], gondolaC: [7.25, 5.8, .9] };

/** @param {{kit:Kit, cena3:THREE.Object3D, barramento:Barramento, alvos:Alvos, camera:Camera, produtos:ReturnType<import('./produtos.js').criaProdutos>, nota:(valor:number)=>THREE.Object3D}} cfg */
export function criaLivia({ kit, cena3, barramento, alvos, camera, produtos, nota }) {
  const grupo = new THREE.Group(); cena3.add(grupo); grupo.visible = false;
  const poeira = criaPoeira(kit, grupo, 32), v = new THREE.Vector3(), mesa = kit.peca('tabua', null, grupo); paraTres(...BANDEJA, mesa.position); mesa.rotation.y = Math.PI; mesa.scale.set(1.12, 1.18, 1.15);
  /** @type {{nome:string, o:THREE.Object3D, casa:THREE.Vector3, pulo:any, danca:number, entra:number, sai:number}[]} */ let coisas = [];
  /** @type {Estado} */ let estado = null; let chave = '', relogio = 0, ajuda = 0;
  const jogo = () => estado && estado.livia ? estado.livia.jogo : '';
  const aqui = () => camera.modo === 'LIVIA' && !camera.viajando;

  // pão e caixa: a cena é a do posto; aqui só entram alvos do tamanho da mão dela
  const fixo = (nome, raio, x, z, y, quando) => alvos.poe({ id: 'livia:' + nome, tipo: 'item', ref: nome, raio, rotulo: nome, ponto: s => { paraTres(x, z, y, s); }, vale: () => aqui() && quando() });
  const [ax] = POSTOS_PLANTA.padaria.objeto.assadeira, [lx] = POSTOS_PLANTA.caixa2.objeto.leitor;
  fixo('pao', .34, ax, 14.65, 1.32, () => jogo() === 'pao'); fixo('saquinho', .2, ax, 15, 1, () => jogo() === 'pao');
  fixo('item', .3, lx, 1.8, 1, () => jogo() === 'caixa' && estado.livia.opcoes.length === 0); fixo('leitor', .24, lx, 1.5, .92, () => jogo() === 'caixa' && estado.livia.opcoes.length === 0);
  for (const nome in ESCONDE) { const [x, z, y] = ESCONDE[nome]; fixo(nome, .45, x, z, y, () => jogo() === 'cecilia'); }
  // opções da rodada: três lugares, alvo com o nome do que está ali
  for (let i = 0; i < 3; i++) alvos.poe({ id: 'livia:opcao' + i, tipo: 'item', get ref() { return coisas[i] ? coisas[i].nome : ''; }, raio: .2, rotulo: 'Escolha ' + (i + 1), ponto: s => { if (coisas[i]) { coisas[i].o.getWorldPosition(s); s.y += coisas[i].nome.startsWith('nota') ? 0 : .18; } }, aperto: () => 9, vale: () => aqui() && !!coisas[i] && !coisas[i].sai });

  barramento.ouve('livia.toque', e => {
    const nome = String(e.alvo).replace(/^livia:/, ''), c = coisas.find(q => q.nome === nome); if (!c) return;
    // o diferente dança e volta; o igual salta para a mão dela
    if (e.certo) { c.sai = .001; c.o.getWorldPosition(v); poeira.sopra(v, { n: 16, forca: .9, sobe: 1.2, r: .02, dura: .8, cai: 2, cresce: false, cores: [0xffc21a, 0xff4f9e, 0xa5e3a6, 0x8a4be0] }); } else { c.danca = 1; c.pulo.v += 1.6; }
  });
  barramento.ouve('livia.ajuda', () => { ajuda = 1.6; });

  function arruma(l) {
    for (const c of coisas) grupo.remove(c.o); coisas = [];
    if (!l || (l.jogo !== 'levar' && !(l.jogo === 'caixa' && l.opcoes.length))) return;
    l.opcoes.forEach((nome, i) => {
      const g = new THREE.Group(), casa = new THREE.Vector3();
      if (l.jogo === 'levar') { const o = produtos.faz(nome), e = Math.min(GRANDE, ALTO_MAX / PRODUTOS[nome].tamanho[1], .34 / PRODUTOS[nome].tamanho[0]); o.scale.multiplyScalar(e); g.add(o); paraTres(BANDEJA[0] + (i - 1) * PASSO, BANDEJA[1] - .02, BANDEJA[2] + .004, casa); } else { const o = nota(Number(nome.split(':')[1])); o.scale.setScalar(.36); o.rotation.x = 1.05; g.add(o); paraTres(lx + (i - .5) * .44, 1.05, 1.16, casa); }
      g.position.copy(casa); grupo.add(g); coisas.push({ nome, o: g, casa, pulo: kit.mola(), danca: 0, entra: -.12 * i, sai: 0 });
    });
  }

  return {
    /** @param {Estado} e */
    quadro(e, dt) {
      estado = e; const l = e.livia, nova = l ? l.rodada + l.jogo + l.opcoes.join() : '';
      if (nova !== chave) { chave = nova; arruma(l); }
      grupo.visible = e.modo === 'livia'; if (!grupo.visible) return;
      mesa.visible = camera.modo === 'LIVIA' && !!l && (l.jogo === 'levar' || camera.viajando);
      relogio += dt; ajuda = Math.max(0, ajuda - dt);
      for (const c of coisas) {
        c.entra = Math.min(1, c.entra + dt / .4); c.danca = Math.max(0, c.danca - dt / .8); puxa(c.pulo, 0, 3, .3, dt);
        const certo = l && c.nome === l.pedido, chama = ajuda && certo ? Math.abs(Math.sin(relogio * 8)) * .07 * Math.min(1, ajuda) : 0;
        c.o.position.copy(c.casa); c.o.position.y += Math.abs(c.pulo.x) * .35 + chama + Math.sin(relogio * 2.2 + c.casa.x * 9) * .004;
        c.o.rotation.set(0, Math.sin(relogio * 16) * .5 * c.danca, Math.sin(relogio * 21) * .22 * c.danca);
        let s = Math.max(.001, estoura(limita(c.entra)));
        if (c.sai) { c.sai += dt; const q = limita(c.sai / .45); c.o.position.y += Math.sin(q * Math.PI * .6) * .45; c.o.rotation.y = q * 6.3; s *= 1 + .3 * Math.sin(q * 3.1) - q; }
        c.o.scale.setScalar(Math.max(.001, s)); c.o.visible = c.entra > 0 && !(c.sai > .45);
      }
      poeira.quadro(dt);
    },
    descarta() { cena3.remove(grupo); },
  };
}
