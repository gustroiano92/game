// Guarda no aparelho o que é grande demais para o progresso: falas e fotos (IndexedDB).
const Banco = (() => {
  const abre = () => new Promise((ok, erro) => {
    const r = indexedDB.open('vila', 2);
    r.onupgradeneeded = () => { for (const l of ['falas', 'fotos', 'minis']) if (!r.result.objectStoreNames.contains(l)) r.result.createObjectStore(l); };
    r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error);
  });
  async function usa(loja, modo, faz) {
    const b = await abre();
    try {
      return await new Promise((ok, erro) => {
        const t = b.transaction(loja, modo), r = faz(t.objectStore(loja));
        t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => erro(t.error);
      });
    } finally { b.close(); }
  }
  return {
    le: (loja, id) => usa(loja, 'readonly', s => s.get(id)),
    ids: loja => usa(loja, 'readonly', s => s.getAllKeys()),
    poe: (loja, id, valor) => usa(loja, 'readwrite', s => s.put(valor, id)),
    tira: (loja, id) => usa(loja, 'readwrite', s => s.delete(id))
  };
})();
