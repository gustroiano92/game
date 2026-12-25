// Barramento de eventos (ARQUITETURA 9.1). Erro em um ouvinte é anotado e não derruba os outros.
/** @import {Barramento, Evento} from '../contratos/tipos.js' */

/** @param {{agora?:()=>number, erro?:(e:any, onde:string)=>void, vigia?:(e:Evento)=>void}} [o]
 * agora: tempo da simulação, para os eventos da apresentação. vigia: recebe tudo antes dos ouvintes (QA).
 * @returns {Barramento} */
export function criaBarramento({ agora = () => 0, erro = e => console.error(e), vigia } = {}) {
  /** @type {Map<string, ((e:Evento)=>void)[]>} */
  const ouvintes = new Map();

  function chama(chave, e) {
    const lista = ouvintes.get(chave);
    if (!lista) return;
    for (let i = 0; i < lista.length; i++) {
      try { lista[i](e); } catch (x) { erro(x, 'ouvinte de ' + e.nome); }
    }
  }
  /** @param {Evento} e */
  function solta(e) {
    if (vigia) { try { vigia(e); } catch (x) { erro(x, 'vigia de ' + e.nome); } }
    chama(e.nome, e);
    for (let i = e.nome.lastIndexOf('.'); i > 0; i = e.nome.lastIndexOf('.', i - 1)) chama(e.nome.slice(0, i) + '.*', e);
    chama('*', e);
  }

  return {
    ouve(nome, fn) {
      // a lista é trocada, nunca mexida: cancelar no meio de uma entrega não pula ninguém
      ouvintes.set(nome, [...(ouvintes.get(nome) || []), fn]);
      return () => { ouvintes.set(nome, ouvintes.get(nome).filter(f => f !== fn)); };
    },
    emite(nome, dados) { solta(/** @type {Evento} */ (Object.assign({ t: agora() }, dados, { nome }))); },
    entrega(lista) { for (let i = 0; i < lista.length; i++) solta(lista[i]); },
  };
}
