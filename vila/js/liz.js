// Liz: conversa por voz com uma inteligência artificial. O servidor (Worker da Liz, em /liz) guarda as chaves,
// confere cada resposta e limita as conversas do dia. Aqui ficam a tela, o microfone e o áudio.
// O código da família é digitado em Adultos, fica guardado no aparelho e só vai para os servidores da família: o da Liz e o da nuvem.
const LIZ = {
  SERVIDOR: '/liz',
  ENDERECOS: ['celular.mixdavila.com.br', 'localhost'], // só nestes existe /liz; nos outros a Liz não aparece
  VOZ: /^pt-BR-Leticia/,
  PAUSA: 2000,    // silêncio, em ms, que encerra uma fala: folga para quem pensa devagar
  ESPERA: 25000,  // depois disso, o servidor não vem mais
  GANHO: 1.6,     // o iPhone abaixa o som enquanto o microfone está ligado
  ABERTURA: 'Oi! Eu sou a Liz, um robozinho que conversa. Bichos ou cores?',
  DESPEDIDA: 'Acabou por agora. Que tal brincar fora da tela? Tchau!',
  ACABOU: 'As conversas de hoje acabaram. Amanhã tem mais.',
  SDK: 'https://cdn.jsdelivr.net/npm/microsoft-cognitiveservices-speech-sdk@1.53.0/distrib/browser/microsoft.cognitiveservices.speech.sdk.bundle-min.js',
  SELO: 'sha384-YG0CfpDhvvBF6YvDNHgeAPtRBdnkEnbLtXyPhAfT+dB7uCoCZgcIruOnhmQhJQqv'
};
const temLiz = LIZ.ENDERECOS.includes(location.hostname);
const lizPronta = () => temLiz && !!Vila.e.liz.codigo;
const rostoLiz = '<svg class="rostoLiz" viewBox="0 0 100 100" fill="none" aria-hidden="true"><path d="M50 22V11" stroke="#7a5a1e" stroke-width="5" stroke-linecap="round"/><circle class="luz" cx="50" cy="9" r="7" fill="#e2806a"/><path d="M8 48v18M92 48v18" stroke="#7a5a1e" stroke-width="8" stroke-linecap="round"/><rect class="cabeca" x="12" y="21" width="76" height="72" rx="22" fill="#f6c65b"/><rect x="21" y="33" width="58" height="47" rx="15" fill="#fff8e4"/><rect x="33" y="43" width="9" height="13" rx="4.500" fill="#33251f"/><rect x="58" y="43" width="9" height="13" rx="4.500" fill="#33251f"/><path class="boca" d="M37 64q13 12 26 0Z" stroke="#33251f" stroke-width="4" stroke-linejoin="round"/></svg>';

let chegaSdk = null;
function trazSdk() {
  if (window.SpeechSDK) return Promise.resolve();
  if (!chegaSdk) chegaSdk = new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = LIZ.SDK; s.integrity = LIZ.SELO; s.crossOrigin = 'anonymous';
    s.onload = ok; s.onerror = () => { chegaSdk = null; s.remove(); erro(new Error('servidor')); };
    document.head.append(s);
  });
  return chegaSdk;
}

function abreLiz({ area }) {
  let c = null; // a conversa aberta; tudo o que chega de uma conversa antiga é ignorado
  const q = s => area.querySelector(s);
  const acabouHoje = () => Vila.e.liz.acabou === Vila.chaveDia();

  // ---------- telas ----------
  function comeco() {
    area.innerHTML = `<div class="liz">${rostoLiz}<button type="button" class="botao" data-a="comeca">Conversar</button><p class="aviso">A Liz é uma inteligência artificial, não uma pessoa.</p></div>`;
  }
  function telaConversa() {
    area.innerHTML = `<div class="liz" data-estado="abrindo">${rostoLiz}<b role="status">Só um pouquinho</b><p class="fala"></p><button type="button" class="botao" data-a="para">Parar</button></div>`;
  }
  function recado(t) {
    area.innerHTML = `<div class="liz">${rostoLiz}<p class="grande" role="status">${t}</p><button type="button" class="botao" data-a="inicio">Voltar ao início</button></div>`;
  }
  // a frase foi guardada na voz da Liz na última conversa de algum dia
  async function mostraAcabou(quieta) {
    recado(LIZ.ACABOU);
    if (quieta) return;
    try { const som = await Banco.le('falas', 'lizAcabou'); if (som && !c && q('.grande')) await toca(null, await audio.decodeAudioData(som.slice(0))); } catch (_) { /* fica só o texto */ }
  }
  const NOMES = { ouvindo: 'Pode falar', pensando: 'Pensando', falando: 'Escute' };
  const estado = e => { q('.liz').dataset.estado = e; q('[role=status]').textContent = NOMES[e]; };
  const escreve = t => { q('.fala').textContent = t; };

  // ---------- servidor ----------
  async function pede(meu, rota, dados) {
    const corte = meu.corte = new AbortController(), relogio = setTimeout(() => corte.abort(), LIZ.ESPERA);
    try {
      const r = await fetch(LIZ.SERVIDOR + rota, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(dados), signal: corte.signal });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.erro || 'servidor');
      return j;
    } finally { clearTimeout(relogio); }
  }

  // ---------- voz da Liz ----------
  let fonte = null;
  const escapa = t => t.replace(/[<>&"']/g, l => `&#${l.charCodeAt(0)};`);
  function sintetiza(meu, t) {
    const cfg = SpeechSDK.SpeechConfig.fromAuthorizationToken(meu.azure, meu.regiao);
    cfg.speechSynthesisOutputFormat = SpeechSDK.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3;
    const s = new SpeechSDK.SpeechSynthesizer(cfg, null);
    const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="pt-BR"><voice name="${escapa(meu.voz)}"><prosody rate="-8%">${escapa(t)}</prosody></voice></speak>`;
    return new Promise((ok, erro) => s.speakSsmlAsync(ssml, r => {
      s.close();
      r.reason === SpeechSDK.ResultReason.SynthesizingAudioCompleted ? ok(r.audioData) : erro(new Error('voz'));
    }, () => { s.close(); erro(new Error('voz')); }));
  }
  // toca pelo mesmo áudio dos outros apps; termina no fim do som, ou um pouco depois se o iPhone não avisar
  function toca(meu, som) {
    return new Promise(ok => {
      if (c !== meu) return ok();
      acordaSom();
      const f = fonte = audio.createBufferSource(), g = audio.createGain(), teto = audio.createDynamicsCompressor();
      f.buffer = som; g.gain.value = Math.max(.6, Vila.volume()) * (meu ? LIZ.GANHO : 1); // no mudo ainda se ouve: aqui o assunto é a conversa
      f.connect(g).connect(teto).connect(audio.destination);
      f.onended = ok; setTimeout(ok, som.duration * 1000 + 1500);
      f.start();
    });
  }
  // as frases são preparadas juntas e tocadas na ordem, para a primeira sair mais cedo
  async function diz(meu, t) {
    escreve(t);
    const sons = (t.match(/[^.!?…]+[.!?…]*\s*/g) || [t]).map(f => f.trim()).filter(Boolean).map(f => sintetiza(meu, f).then(b => audio.decodeAudioData(b)));
    for (const s of sons) s.catch(() => {});
    for (const s of sons) {
      const som = await s; if (c !== meu) return;
      estado('falando'); await toca(meu, som);
    }
  }

  // ---------- conversa ----------
  const microfone = (meu, ligado) => meu.mic.getAudioTracks().forEach(t => { t.enabled = ligado; });
  function ouve(meu) { if (c !== meu) return; meu.ocupada = false; microfone(meu, true); escreve(''); estado('ouvindo'); }
  async function responde(meu, t) {
    meu.ocupada = true; microfone(meu, false); estado('pensando'); escreve(t);
    meu.falas.push({ de: 'crianca', texto: t });
    try {
      const { texto: r, fim } = await pede(meu, '/conversar', { passe: meu.passe, falas: meu.falas.slice(-60) });
      if (c !== meu) return;
      meu.falas.push({ de: 'amiga', texto: r });
      await diz(meu, r);
      if (c !== meu) return;
      if (fim) await termina(meu); else ouve(meu);
    } catch (e) { if (c === meu) para(e); }
  }
  // no fim do tempo ela termina o que está dizendo e se despede
  async function tempo(meu) {
    if (c !== meu) return;
    if (meu.ocupada) { meu.relogio = setTimeout(() => tempo(meu), 1000); return; }
    meu.ocupada = true; microfone(meu, false);
    try { await diz(meu, LIZ.DESPEDIDA); } catch (_) {}
    if (c === meu) termina(meu);
  }
  const termina = async meu => { para(); if (meu.restam === 0) mostraAcabou(true); };

  function solta() {
    const meu = c; c = null;
    if (fonte) { try { fonte.stop(); } catch (_) {} fonte = null; }
    if (!meu) return;
    clearTimeout(meu.relogio);
    if (meu.corte) meu.corte.abort();
    if (meu.mic) meu.mic.getTracks().forEach(t => t.stop());
    if (meu.rec) { const fecha = () => { try { meu.rec.close(); } catch (_) {} }; try { meu.rec.stopContinuousRecognitionAsync(fecha, fecha); } catch (_) { fecha(); } }
  }
  function para(e) {
    solta();
    if (!e) return recado('Tchau, tchau!');
    if (e.message === 'dia') { Vila.e.liz.acabou = Vila.chaveDia(); Vila.salva(); return mostraAcabou(); }
    recado(e.name === 'NotAllowedError' ? 'O microfone está desligado. Peça ajuda a um adulto.'
      : e.message === 'codigo' ? 'Peça para um adulto ver o código da Liz.'
        : 'A Liz não abriu agora. Tente mais tarde.');
  }
  async function comeca() {
    acordaSom(); calaVoz();
    const meu = c = { falas: [], ocupada: true };
    telaConversa();
    try {
      // o servidor fica por último: microfone ou internet com problema não gastam uma conversa
      await trazSdk();
      if (c !== meu) return;
      const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (c !== meu) { mic.getTracks().forEach(t => t.stop()); return; }
      meu.mic = mic; microfone(meu, false);
      const { passe, azure, regiao, duracao, restam, vozes = [] } = await pede(meu, '/iniciar', { codigo: Vila.e.liz.codigo });
      if (c !== meu) return;
      Object.assign(meu, { passe, azure, regiao, restam, voz: (vozes.find(v => LIZ.VOZ.test(v.id)) || { id: 'pt-BR-LeticiaNeural' }).id });
      if (restam === 0) {
        Vila.e.liz.acabou = Vila.chaveDia(); Vila.salva();
        Banco.le('falas', 'lizAcabou').then(async tem => { if (!tem) await Banco.poe('falas', 'lizAcabou', await sintetiza(meu, LIZ.ACABOU)); }).catch(() => {});
      }
      const cfg = SpeechSDK.SpeechConfig.fromAuthorizationToken(azure, regiao);
      cfg.speechRecognitionLanguage = 'pt-BR';
      cfg.setProperty(SpeechSDK.PropertyId.Speech_SegmentationSilenceTimeoutMs, String(LIZ.PAUSA));
      const rec = meu.rec = new SpeechSDK.SpeechRecognizer(cfg, SpeechSDK.AudioConfig.fromStreamInput(mic));
      rec.recognizing = (_, r) => { if (c === meu && !meu.ocupada) escreve(r.result.text); };
      rec.recognized = (_, r) => { const t = (r.result.text || '').trim(); if (c === meu && !meu.ocupada && t) responde(meu, t); };
      rec.canceled = (_, r) => { if (c === meu && r.reason === SpeechSDK.CancellationReason.Error) para(new Error('azure')); };
      await new Promise((ok, erro) => rec.startContinuousRecognitionAsync(ok, () => erro(new Error('azure'))));
      if (c !== meu) return;
      meu.relogio = setTimeout(() => tempo(meu), duracao * 1000);
      meu.falas.push({ de: 'amiga', texto: LIZ.ABERTURA });
      await diz(meu, LIZ.ABERTURA);
      ouve(meu);
    } catch (e) { if (c === meu) para(e); }
  }

  area.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'comeca') return comeca();
    SOM.toca();
    if (b.dataset.a === 'para') para(); else fechaPalco();
  };
  // fora da frente o microfone não fica ligado
  const saiu = () => { if (document.hidden && c) para(); };
  document.addEventListener('visibilitychange', saiu);
  if (acabouHoje()) mostraAcabou(); else comeco();
  return () => { solta(); document.removeEventListener('visibilitychange', saiu); };
}

// ---------- Adultos ----------
function mostraLizAdultos() {
  $('lizAdultos').hidden = !temLiz;
  $('estadoLiz').textContent = lizPronta() ? 'O código está guardado neste aparelho e a Liz aparece no celular.' : 'Sem o código, a Liz não aparece no celular.';
  $('codigoLiz').value = ''; $('tiraLiz').hidden = !lizPronta();
}
document.getElementById('formLiz').addEventListener('submit', async ev => {
  ev.preventDefault();
  const codigo = $('codigoLiz').value.trim(), b = ev.target.querySelector('button');
  if (!codigo || b.disabled) return;
  b.disabled = true; $('estadoLiz').textContent = 'Conferindo…';
  let r = 0;
  try { r = (await fetch(LIZ.SERVIDOR + '/codigo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codigo }) })).status; } catch (_) { /* sem internet */ }
  b.disabled = false;
  if (r !== 200) { $('estadoLiz').textContent = { 401: 'Esse código não está certo.', 429: 'Muitas tentativas. Espere um minuto.' }[r] || 'Não deu para conferir agora. Veja a internet e tente de novo.'; return; }
  Vila.e.liz = { codigo, acabou: '' }; delete Vila.e.escondidos.liz; Vila.salva();
  document.activeElement.blur(); mostraPainel();
});
document.getElementById('tiraLiz').addEventListener('click', () => { Vila.e.liz = { codigo: '', acabou: '' }; Vila.salva(); mostraPainel(); });
