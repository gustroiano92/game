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
  const chegando = new Map(); // id -> promessa de download
  let tocando = null, pedido = 0, gravador = null, relogio = 0;

  async function carrega() {
    try {
      for (const [id] of FRASES) {
        const som = await Banco.le('falas', id);
        if (som) gravadas.set(id, som);
      }
      // falas gravadas para os passos da rotina e nomes dos personagens da casa
      for (const id of await Banco.ids('falas')) if (/^(passo|gente)-/.test(id)) gravadas.set(id, await Banco.le('falas', id));
    } catch (_) { /* sem banco, segue sem falas */ }
    try {
      const lista = await (await fetch('falas/lista.json?v=' + Vila.VERSAO)).json();
      await Promise.all(lista.map(async id => {
        const r = await fetch(`falas/${id}.mp3?v=${Vila.VERSAO}`);
        if (r.ok) doSite.set(id, await r.arrayBuffer());
      }));
    } catch (_) { /* sem internet, ficam as do aparelho */ }
  }
  function cala() {
    pedido++;
    if (tocando) { try { tocando.stop(); } catch (_) {} tocando = null; }
  }
  // busca na hora uma fala que não está em lista.json, ou um endereço que começa com /; diz se ela existe
  function traz(id) {
    if (!chegando.has(id)) chegando.set(id, fetch(id[0] === '/' ? id : `falas/${id}.mp3?v=${Vila.VERSAO}`).then(async r => {
      if (!r.ok) return false; // não existe: não pergunta de novo
      doSite.set(id, await r.arrayBuffer()); return true;
    }).catch(() => { chegando.delete(id); return false; }));
    return chegando.get(id);
  }
  // termina quando a fala acaba ou é interrompida; devolve true se tocou até o fim
  async function toca(id) {
    cala();
    const dados = gravadas.get(id) || doSite.get(id);
    if (!dados || !audio) return false;
    const meu = pedido;
    try {
      const som = await audio.decodeAudioData(dados.slice(0));
      if (meu !== pedido) return false;
      tocando = audio.createBufferSource();
      tocando.buffer = som; const ganho = audio.createGain(); ganho.gain.value = Vila.volume();
      tocando.connect(ganho).connect(audio.destination);
      const fim = new Promise(ok => { tocando.onended = ok; });
      tocando.start(); await fim;
      return meu === pedido;
    } catch (_) { return false; }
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
      await Banco.poe('falas', id, som);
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
        await Banco.poe('falas', id, som);
        gravadas.set(id, som);
      } catch (_) { recusados.push(f.name); }
    }
    return recusados;
  }
  async function apaga(id) { await Banco.tira('falas', id); gravadas.delete(id); }
  // fala gravada em outro aparelho, que chegou da nuvem; sem som, ela foi apagada lá
  function recebe(id, som) { if (som) gravadas.set(id, som); else gravadas.delete(id); }
  const pronto = carrega();
  return { pronto, recebe, daqui: id => gravadas.has(id), tem: id => gravadas.has(id) || doSite.has(id), traz, toca, cala, grava, para, importa, apaga };
})();
