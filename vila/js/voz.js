// Falas da vila. Uma frase pode vir de dois lugares:
//   1. deste aparelho: gravada ou escolhida de um arquivo na área dos adultos (tem preferência);
//   2. do site: vila/falas/<id>.mp3, com o id também em vila/falas/lista.json.
// Sem nenhuma das duas a vila fica quieta e tudo continua entendível pelos desenhos; nunca usa voz sintética.
const FRASES = [
  ['oi', 'Oi! Aonde vamos?'],
  ['pares', 'Ache os dois iguais.'],
  ['pintar', 'Escolha um desenho.'],
  ['cores', 'Escolha uma cor e toque no desenho.'],
  ['lindo', 'Ficou lindo! Toque no botão vermelho.'],
  ['jardim', 'Vamos respirar com a flor.'],
  ['puxe', 'Puxe o ar.'],
  ['solte', 'Solte o ar.'],
  ['muitobem', 'Muito bem!'],
  ['presente', 'Você ganhou o presente do dia!'],
  ['enfeite', 'Escolha um enfeite.'],
  ['naVila', 'Já está na vila!'],
  ['faltam', 'Ainda faltam moedas.'],
  ['quase', 'A vila já vai dormir. Dá tempo de mais uma.'],
  ['dormir', 'A vila foi dormir. Até amanhã!']
];
const Voz = (() => {
  const MAXIMO = 10000;
  const gravadas = new Map(); // id -> ArrayBuffer, deste aparelho
  const doSite = new Map();   // id -> ArrayBuffer, de vila/falas
  let tocando = null, pedido = 0, gravador = null, relogio = 0;

  const banco = () => new Promise((ok, erro) => {
    const r = indexedDB.open('vila-falas', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('falas');
    r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error);
  });
  async function noBanco(modo, faz) {
    const b = await banco();
    try {
      return await new Promise((ok, erro) => {
        const t = b.transaction('falas', modo), r = faz(t.objectStore('falas'));
        t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => erro(t.error);
      });
    } finally { b.close(); }
  }
  async function carrega() {
    try {
      for (const [id] of FRASES) {
        const som = await noBanco('readonly', s => s.get(id));
        if (som) gravadas.set(id, som);
      }
    } catch (_) { /* sem banco, segue sem falas */ }
    try {
      const lista = await (await fetch('falas/lista.json')).json();
      await Promise.all(lista.map(async id => {
        const r = await fetch(`falas/${id}.mp3`);
        if (r.ok) doSite.set(id, await r.arrayBuffer());
      }));
    } catch (_) { /* sem internet, ficam as do aparelho */ }
  }
  function cala() {
    pedido++;
    if (tocando) { try { tocando.stop(); } catch (_) {} tocando = null; }
  }
  async function toca(id) {
    cala();
    const dados = gravadas.get(id) || doSite.get(id);
    if (!dados || !audio) return;
    const meu = pedido;
    try {
      const som = await audio.decodeAudioData(dados.slice(0));
      if (meu !== pedido) return;
      tocando = audio.createBufferSource();
      tocando.buffer = som; tocando.connect(audio.destination); tocando.start();
    } catch (_) {}
  }
  function para() { if (gravador && gravador.state === 'recording') gravador.stop(); }
  // termina quando para() é chamado ou no tempo máximo; falha se não houver microfone ou espaço
  async function grava(id) {
    cala();
    const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    try {
      const pedacos = [];
      gravador = new MediaRecorder(mic);
      await new Promise((ok, erro) => {
        gravador.ondataavailable = ev => pedacos.push(ev.data);
        gravador.onstop = ok; gravador.onerror = erro;
        gravador.start(); relogio = setTimeout(para, MAXIMO);
      });
      const som = await new Blob(pedacos, { type: gravador.mimeType }).arrayBuffer();
      await noBanco('readwrite', s => s.put(som, id));
      gravadas.set(id, som);
    } finally { clearTimeout(relogio); gravador = null; mic.getTracks().forEach(t => t.stop()); }
  }
  // arquivos com o nome da frase, como puxe.mp3; devolve os nomes que não serviram
  async function importa(arquivos) {
    const recusados = [];
    for (const f of arquivos) {
      const id = (FRASES.find(([id]) => id.toLowerCase() === f.name.replace(/\.[^.]*$/, '').trim().toLowerCase()) || [])[0];
      try {
        if (!id) throw 0;
        const som = await f.arrayBuffer();
        await audio.decodeAudioData(som.slice(0));
        await noBanco('readwrite', s => s.put(som, id));
        gravadas.set(id, som);
      } catch (_) { recusados.push(f.name); }
    }
    return recusados;
  }
  async function apaga(id) { await noBanco('readwrite', s => s.delete(id)); gravadas.delete(id); }
  const pronto = carrega();
  return { pronto, daqui: id => gravadas.has(id), tem: id => gravadas.has(id) || doSite.has(id), toca, cala, grava, para, importa, apaga };
})();
