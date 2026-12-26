// Nuvem: guarda o progresso no servidor da família, para continuar em qualquer aparelho.
// O celular continua usando Vila.e e o Banco, no aparelho. Aqui as mudanças viram itens de um
// MergeableStore (TinyBase), que sabe juntar o que dois aparelhos fizeram, mesmo sem internet.
// Nada sai do aparelho antes de um adulto ligar a nuvem com o código da família.

// ---------- o progresso como uma lista de itens: 'gosto|cor' -> '"azul"' ----------
const Itens = (() => {
  // somados por aparelho: cada um escreve só a sua parte, e nenhuma moeda se perde
  const SOMA = /^(moedas|dias\|[^|]+\|(seg|extra|feitos\|[^|]+))$/;
  // não se mistura por dentro: vale o mais recente inteiro (listas já são assim)
  const BLOCO = /^(casa|comidas\|[^|]+|novidade\|desenhos\|[^|]+|dias\|[^|]+\|rot\|[^|]+)$/;
  // `liz` tem o código da família, e o pacote do dia vem pronto de outro lugar
  const FORA = /^(liz|novidade\|(dia|pacote))$/;
  const PARTE = '|@', ARQUIVO = 'arq|';

  function desmonta(e) {
    const saida = {};
    (function anda(v, k) {
      if (v === undefined || FORA.test(k)) return;
      if (k === 'comidas') { for (const c of v) anda(c, `comidas|${c.id}`); return; }
      if (k === 'novidade|feitos') { for (const p of Object.keys(v)) anda(v[p], `novidade|feitos|${e.novidade.dia}|${p}`); return; }
      if (v && typeof v === 'object' && !Array.isArray(v) && !BLOCO.test(k)) { for (const f of Object.keys(v)) anda(v[f], k ? `${k}|${f}` : f); return; }
      saida[k] = SOMA.test(k) ? +v || 0 : JSON.stringify(v);
    })(e, '');
    return saida;
  }
  // o contrário; `atual` empresta o que nunca sai do aparelho
  function monta(itens, atual) {
    const e = Vila.novo(), hoje = atual.novidade.dia;
    e.liz = atual.liz; e.novidade.dia = hoje; e.novidade.pacote = atual.novidade.pacote;
    for (const k of Object.keys(itens).sort()) {
      const v = SOMA.test(k) ? Math.max(0, itens[k]) : JSON.parse(itens[k]), p = k.split('|');
      if (p[0] === 'comidas') { e.comidas.push(v); continue; }
      if (k.startsWith('novidade|feitos|')) { if (p[2] === hoje) e.novidade.feitos[p[3]] = v; continue; }
      let o = e;
      for (const f of p.slice(0, -1)) o = Object.hasOwn(o, f) && o[f] && typeof o[f] === 'object' ? o[f] : (o[f] = {});
      o[p[p.length - 1]] = v;
    }
    for (const k of Object.keys(e.dias)) e.dias[k] = { seg: 0, extra: 0, feitos: {}, ...e.dias[k] };
    // um adulto trocou a novidade de hoje em outro aparelho: aqui ela também sai
    if (e.novidade.pacote && e.novidade.recusado === e.novidade.pacote.dia) Object.assign(e.novidade, { dia: '', pacote: null });
    return e;
  }

  const nova = () => TinyBase.createMergeableStore();
  const APAGADO = '\uFFFC'; // o TinyBase marca o apagado com undefined, que o JSON não guarda
  const abre = corpo => { const s = nova(); s.setMergeableContent(JSON.parse(corpo, (_, v) => v === APAGADO ? undefined : v)); return s; };
  // o que foi apagado deixa uma marca; as de dias antigos não servem mais
  function fecha(s) {
    const c = s.getMergeableContent(), velho = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
    for (const k of Object.keys(c[1][0])) { const d = c[1][0][k][0] === undefined && k.match(/\d{4}-\d\d-\d\d/); if (d && d[0] < velho) delete c[1][0][k]; }
    return JSON.stringify(c, (_, v) => v === undefined ? APAGADO : v);
  }
  // soma as partes e deixa de lado os arquivos
  function le(s) {
    const itens = {}, v = s.getValues();
    for (const k of Object.keys(v)) {
      if (k.startsWith(ARQUIVO)) continue;
      const i = k.indexOf(PARTE);
      if (i < 0) itens[k] = v[k]; else { const c = k.slice(0, i); itens[c] = (itens[c] || 0) + v[k]; }
    }
    return itens;
  }
  // passa para `s` o que mudou desde `sombra`; devolve se mudou algo
  function anota(s, agora, sombra, aparelho) {
    const padrao = desmonta(Vila.novo()); let mudou = false;
    const poe = (k, v) => { s.setValue(k, v); mudou = true; };
    s.transaction(() => {
      for (const k of Object.keys(agora)) {
        if (agora[k] === sombra[k]) continue;
        if (SOMA.test(k)) { const d = agora[k] - (sombra[k] || 0), minha = k + PARTE + aparelho; if (d) poe(minha, (s.getValue(minha) || 0) + d); }
        // o valor de fábrica de um campo novo não passa por cima do que ela já escolheu em outro aparelho
        else if (k in sombra || agora[k] !== padrao[k]) poe(k, agora[k]);
      }
      const saiu = Object.keys(sombra).filter(k => !(k in agora));
      if (saiu.length) for (const k of s.getValueIds()) if (saiu.includes(k.split(PARTE)[0])) { s.delValue(k); mudou = true; }
    });
    return mudou;
  }
  const arquivos = s => Object.fromEntries(Object.entries(s.getValues()).filter(([k]) => k.startsWith(ARQUIVO)).map(([k, h]) => [k.slice(ARQUIVO.length), h]));
  return { desmonta, monta, nova, abre, fecha, le, anota, arquivos, ARQUIVO };
})();

// ---------- ligação com o servidor ----------
const Nuvem = (() => {
  const CHAVE = 'vila.nuvem', APLICANDO = 'vila.nuvem.aplicando', SERVIDOR = '/guarda';
  const temNuvem = LIZ.ENDERECOS.includes(location.hostname);
  const PAUSA = 3000, INTERVALO = 30000, OLHA = 60000;
  const LOJAS = ['fotos', 'falas'], SO_DAQUI = ['lizAcabou'];
  // passe, serie, versao: do servidor. aparelho: nome da parte dele nas somas. sombra: o que já está no store.
  // enviados: { 'fotos|id': hash } que este aparelho e a nuvem têm. mexidos e tirados: feito aqui e ainda não enviado
  let g = null, store = null, suja = 0, rodando = null, denovo = false, relogio = 0, ultimo = 0, falta = false, recado = '';

  class Erro extends Error { constructor(status, erro) { super(erro); this.status = status; } }
  // sem isso, um pedido que o iPhone congelou no fundo pararia tudo
  async function busca(url, opcoes, tempo = 30000) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), tempo);
    try { const r = await fetch(url, { cache: 'no-store', ...opcoes, signal: c.signal }); return { ok: r.ok, status: r.status, dados: await r.arrayBuffer() }; } finally { clearTimeout(t); }
  }
  const comoJson = r => { try { return JSON.parse(new TextDecoder().decode(r.dados)); } catch (_) { return {}; } };
  async function pede(rota, corpo, passe = g && g.passe) {
    const r = await busca(`${SERVIDOR}/${rota}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${passe}` }, body: JSON.stringify(corpo || {}) });
    const d = comoJson(r);
    if (!r.ok) throw new Erro(r.status, d.erro || 'servidor');
    return d;
  }
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const resumir = async dados => hex(await crypto.subtle.digest('SHA-256', dados));
  async function envia(dados, passe = g.passe) {
    const hash = await resumir(dados);
    const r = await busca(`${SERVIDOR}/arquivo/${hash}`, { method: 'PUT', headers: { authorization: `Bearer ${passe}` }, body: dados }, 90000);
    if (!r.ok) throw new Erro(r.status, comoJson(r).erro || 'servidor');
    return hash;
  }
  async function baixa(hash) {
    const r = await busca(`${SERVIDOR}/arquivo/${hash}`, { headers: { authorization: `Bearer ${g.passe}` } }, 90000);
    if (!r.ok) throw new Erro(r.status, 'arquivo');
    return r.dados;
  }

  function guarda() { g.doc = Itens.fecha(store); g.suja = !!suja; localStorage.setItem(CHAVE, JSON.stringify(g)); }
  function carrega() {
    try { g = JSON.parse(localStorage.getItem(CHAVE)); store = g && Itens.abre(g.doc); } catch (_) { g = store = null; }
    if (!g) return;
    suja = g.suja ? 1 : 0;
    // o aparelho desligou no meio da troca: termina, sem tomar o que veio da nuvem por mudança daqui
    try { if (localStorage.getItem(APLICANDO)) poeNoCelular(); } catch (_) { /* sem espaço: tenta de novo na próxima vez */ }
    // pode ter chegado algo que não deu tempo de mostrar
    falta = true; aplica();
  }
  // o que mudou aqui desde a última vez entra no store
  function junta() {
    if (!g) return;
    const agora = Itens.desmonta(Vila.e);
    if (Itens.anota(store, agora, g.sombra, g.aparelho)) suja++;
    g.sombra = agora;
    try { guarda(); } catch (_) { recado = 'Este aparelho está sem espaço.'; }
  }
  function poeNoCelular() {
    const itens = Itens.le(store);
    // dois aparelhos sem internet gastaram as mesmas moedas: perdoa a diferença
    if (itens.moedas < 0) { const k = `moedas|@${g.aparelho}`; store.setValue(k, (store.getValue(k) || 0) - itens.moedas); itens.moedas = 0; suja++; }
    const novo = Itens.monta(itens, Vila.e);
    const antes = g.sombra;
    try {
      g.sombra = Itens.desmonta(novo);
      localStorage.setItem(APLICANDO, '1');
      guarda(); Vila.troca(novo);
    } catch (e) { g.sombra = antes; falta = true; localStorage.removeItem(APLICANDO); guarda(); throw e; } // sem espaço: fica como estava
    localStorage.removeItem(APLICANDO);
    falta = false;
    for (const [id, d] of Object.entries(Vila.e.novidade.desenhos)) try { registraDesenho(id, d); } catch (_) { /* desenho com defeito não aparece */ }
    if (Vila.e.novidade.pacote) figuraDoDia(); else buscaHoje();
  }
  // só nas telas paradas: no meio de uma atividade, a tela guarda pedaços do estado antigo
  const parada = () => $('cola').hidden && (!$('inicio').hidden || !$('bloqueio').hidden);
  function aplica(jaPode) {
    if (!falta || !(jaPode || parada())) return;
    junta(); try { poeNoCelular(); } catch (_) { recado = 'Este aparelho está sem espaço.'; return; }
    if (parada()) mostra($('inicio').hidden ? 'bloqueio' : 'inicio');
  }

  // ---------- fotos e falas ----------
  const chaveDe = (loja, id) => `${loja}|${id}`;
  const daChave = k => { const i = k.indexOf('|'), loja = k.slice(0, i), id = k.slice(i + 1); return [loja, loja === 'fotos' ? +id : id]; };
  const { poe, tira } = Banco;
  function mexeu(loja, id, foi) {
    if (!g || !LOJAS.includes(loja) || SO_DAQUI.includes(id)) return;
    const k = chaveDe(loja, id); delete g.mexidos[k]; delete g.tirados[k]; g[foi][k] = 1;
    try { guarda(); } catch (_) { /* tenta de novo no próximo junta() */ }
    marca();
  }
  Banco.poe = async (loja, id, valor) => { const r = await poe(loja, id, valor); mexeu(loja, id, 'mexidos'); return r; };
  Banco.tira = async (loja, id) => { const r = await tira(loja, id); mexeu(loja, id, 'tirados'); return r; };
  async function recebe(k, hash) {
    const [loja, id] = daChave(k), dados = await baixa(hash);
    if (!g || g.tirados[k] || g.mexidos[k]) return;
    await poe(loja, id, dados);
    if (loja === 'falas') Voz.recebe(id, dados);
    g.enviados[k] = hash;
  }
  async function arquivos() {
    const minha = g, vale = () => g === minha, poeItem = (k, h) => { store.setValue(Itens.ARQUIVO + k, h); g.enviados[k] = h; if (++suja % 10 === 0) guarda(); };
    for (const k of Object.keys(g.tirados)) { if (store.hasValue(Itens.ARQUIVO + k)) { store.delValue(Itens.ARQUIVO + k); suja++; } delete g.enviados[k]; delete g.tirados[k]; }
    const aqui = [];
    for (const loja of LOJAS) for (const id of await Banco.ids(loja)) if (!SO_DAQUI.includes(id)) aqui.push(chaveDe(loja, id));
    if (!vale()) return;
    const la = Itens.arquivos(store);
    // um arquivo que falha não segura os outros; a próxima rodada tenta de novo
    let problema = null;
    const tenta = async faz => { try { await faz(); } catch (e) { if (!(e instanceof Erro) || [401, 429, 507].includes(e.status)) throw e; problema = e; } };
    for (const k of aqui) {
      if (!vale()) return;
      const [loja, id] = daChave(k), tem = g.enviados[k];
      if (g.tirados[k]) continue;
      if (g.mexidos[k] || (!la[k] && !tem)) await tenta(async () => {
        delete g.mexidos[k];
        try { const h = await envia(await Banco.le(loja, id)); if (vale() && !g.tirados[k]) poeItem(k, h); } catch (e) { if (vale()) g.mexidos[k] = 1; throw e; }
      });
      else if (!la[k]) { // apagado em outro aparelho
        await tira(loja, id); if (loja === 'fotos') await tira('minis', id); else Voz.recebe(id);
        delete g.enviados[k];
      } else if (la[k] !== tem) await tenta(async () => {
        if (await resumir(await Banco.le(loja, id)) === la[k]) g.enviados[k] = la[k]; else await recebe(k, la[k]);
      });
    }
    for (const k of Object.keys(la)) if (vale() && !aqui.includes(k)) await tenta(() => recebe(k, la[k]));
    if (problema) throw problema;
  }

  // ---------- idas e vindas ----------
  const resumo = (e, s) => {
    const conta = o => Object.keys(o || {}).length, dias = Object.keys(e.dias).filter(k => e.dias[k].seg || conta(e.dias[k].feitos) || conta(e.dias[k].rot)).sort();
    return { moedas: e.moedas, adesivos: conta(e.adesivos.tem), enfeites: conta(e.itens), desenhos: conta(e.novidade.adesivos) + conta(e.pintura), comidas: e.comidas.length, contatos: e.contatos.length, fotos: s ? Object.keys(Itens.arquivos(s)).filter(k => k.startsWith('fotos|')).length : 0, dia: dias[dias.length - 1] || '' };
  };
  const pacote = (s, e) => ({ corpo: Itens.fecha(s), resumo: JSON.stringify(resumo(e, s)), arquivos: [...new Set(Object.values(Itens.arquivos(s)))] });
  const estadoDe = s => Itens.monta(Itens.le(s), Vila.e);

  // recebe, junta e envia o progresso
  async function progresso() {
    for (let i = 0; i < 4 && g; i++) {
      const minha = g;
      junta();
      const r = await pede('ler', { serie: g.serie, versao: g.versao });
      if (g !== minha) return;
      if (r.vazio) return desliga('Os dados foram apagados da nuvem. O que está neste aparelho continua aqui.');
      if (!r.igual) {
        if (r.serie !== g.serie) {
          // outro aparelho escolheu recomeçar de outro ponto; espera ela sair da atividade
          if (!parada()) return;
          junta();
          if (suja) { await pede('copiar', pacote(store, Vila.e)); if (g !== minha) return; if (!parada()) return; }
          store = Itens.abre(r.corpo); suja = 0; g.serie = r.serie; g.enviados = {}; g.versao = r.versao;
          poeNoCelular(); mostra($('inicio').hidden ? 'bloqueio' : 'inicio');
        } else { store.merge(Itens.abre(r.corpo)); g.versao = r.versao; falta = true; aplica(); guarda(); }
      }
      if (!suja) { g.quando = Date.now(); guarda(); return; }
      const enviando = suja;
      try {
        const { versao } = await pede('gravar', { serie: g.serie, versao: g.versao, ...pacote(store, estadoDe(store)) });
        if (g !== minha) return;
        g.versao = versao; g.quando = Date.now(); if (suja === enviando) suja = 0; guarda(); return;
      } catch (e) { if (e.status !== 409) throw e; } // outro aparelho gravou antes: junta e tenta de novo
    }
  }
  function sincroniza() {
    if (!g) return Promise.resolve();
    if (rodando) { denovo = true; return rodando; }
    clearTimeout(relogio); relogio = 0; ultimo = Date.now();
    return rodando = (async () => {
      try {
        do {
          denovo = false; recado = '';
          await progresso();
          if (g) { const antes = suja; try { await arquivos(); } finally { if (g) guarda(); if (g && suja !== antes) await progresso(); } }
        } while (denovo && g);
      } catch (e) {
        if (e.status === 401) desliga('Este aparelho foi desligado da nuvem. O que está nele continua aqui.');
        else recado = { cheio: 'O espaço da nuvem acabou. O progresso continua sendo guardado, mas as fotos novas não.', amanha: 'As fotos que faltam vão amanhã.' }[e.message] || 'Sem ligação com a nuvem agora. As mudanças estão neste aparelho e vão depois.';
      }
      rodando = null; mostraEstado();
    })();
  }
  function marca() { if (g && !relogio) relogio = setTimeout(sincroniza, Math.max(PAUSA, ultimo + INTERVALO - Date.now())); }
  function desliga(aviso = '') {
    g = store = null; suja = 0; falta = false; clearTimeout(relogio); relogio = 0;
    localStorage.removeItem(CHAVE); recado = aviso; mostraEstado();
  }

  // ---------- ligar, com a escolha da primeira vez ----------
  function semente() { const s = Itens.nova(), aparelho = hex(crypto.getRandomValues(new Uint8Array(6))); Itens.anota(s, Itens.desmonta(Vila.e), {}, aparelho); return { s, aparelho }; }
  // endereço de cada foto e fala daqui; com `manda`, envia as que não estão em `la`
  async function meusArquivos(s, passe, la) {
    for (const loja of LOJAS) for (const id of await Banco.ids(loja)) {
      if (SO_DAQUI.includes(id)) continue;
      const k = chaveDe(loja, id), dados = await Banco.le(loja, id);
      // só o que seria trocado pelo da nuvem precisa ir agora; o resto se junta depois
      if (la[k] && la[k] !== await resumir(dados)) s.setValue(Itens.ARQUIVO + k, await envia(dados, passe));
    }
  }
  const comeca = (passe, serie, versao, s, aparelho) => {
    store = s; suja = 0; falta = false;
    g = { passe, serie, versao, aparelho, sombra: Itens.desmonta(Vila.e), enviados: {}, mexidos: {}, tirados: {}, quando: Date.now() };
  };
  // este aparelho passa a ser o que está na nuvem
  async function usaNuvem(passe, visto) {
    const r = await pede('ler', {}, passe);
    if (r.vazio || r.serie !== visto.serie) throw new Erro(409, 'mudou');
    const { s, aparelho } = semente(), da = Itens.abre(r.corpo);
    await meusArquivos(s, passe, Itens.arquivos(da));
    await pede('copiar', pacote(s, Vila.e), passe);
    comeca(passe, r.serie, r.versao, da, aparelho);
    try { poeNoCelular(); } catch (e) { desliga(); throw e; }
  }
  // a nuvem passa a ser o que está neste aparelho; as fotos dos dois ficam
  async function usaDaqui(passe, visto) {
    const { s, aparelho } = semente();
    let la = {};
    if (visto) {
      const r = await pede('ler', {}, passe);
      if (r.vazio || r.serie !== visto.serie || r.versao !== visto.versao) throw new Erro(409, 'mudou');
      la = Itens.arquivos(Itens.abre(r.corpo));
      for (const k of Object.keys(la)) s.setValue(Itens.ARQUIVO + k, la[k]);
      await meusArquivos(s, passe, la);
    }
    const r = await pede('trocar', { ...(visto && { serie: visto.serie, versao: visto.versao }), ...pacote(s, Vila.e) }, passe);
    comeca(passe, r.serie, r.versao, s, aparelho);
    guarda();
  }
  // volta para uma cópia em todos os aparelhos; o de agora também vira cópia
  async function volta(id) {
    await sincroniza();
    if (!g) return;
    const { corpo } = await pede('copia', { id }), da = Itens.abre(corpo), s = Itens.nova(), minha = g;
    const estado = estadoDe(da);
    Itens.anota(s, Itens.desmonta(estado), {}, g.aparelho);
    for (const x of [store, da]) for (const [k, h] of Object.entries(Itens.arquivos(x))) s.setValue(Itens.ARQUIVO + k, h);
    const r = await pede('trocar', { serie: g.serie, versao: g.versao, ...pacote(s, estado) });
    if (g !== minha) return;
    store = s; suja = 0; g.enviados = {}; g.serie = r.serie; g.versao = r.versao;
    poeNoCelular(); sincroniza();
  }

  // ---------- Adultos ----------
  let passeNovo = null, visto = null, digita = false, ocupado = false, copias = null;
  const dataBoa = t => new Date(t).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const plural = (n, um, varios) => n ? [`${n} ${n === 1 ? um : varios}`] : [];
  function conta(r) {
    if (typeof r === 'string') try { r = JSON.parse(r); } catch (_) { r = {}; }
    const l = [moedas(+r.moedas || 0), ...plural(+r.adesivos, 'adesivo', 'adesivos'), ...plural(+r.enfeites, 'enfeite', 'enfeites'), ...plural(+r.desenhos, 'desenho', 'desenhos'), ...plural(+r.comidas, 'comida criada', 'comidas criadas'), ...plural(+r.contatos, 'contato', 'contatos'), ...plural(+r.fotos, 'foto', 'fotos')].join(', ');
    return texto(l + (/^\d{4}-\d\d-\d\d$/.test(r.dia) ? `. Último dia de uso: ${r.dia.split('-').reverse().slice(0, 2).join('/')}` : '') + '.');
  }
  const botao = (a, t, extra = 'claro') => `<button type="button" class="botao ${extra}" data-n="${a}"${ocupado ? ' disabled' : ''}>${t}</button>`;
  const MOTIVOS = { dia: 'Cópia do dia', troca: 'Antes de uma troca', aparelho: 'O que havia em um aparelho' };
  function mostraEstado(aviso) {
    if ($('painel').hidden) return;
    if (aviso !== undefined) recado = aviso;
    $('nuvemAdultos').hidden = !temNuvem; if (!temNuvem) return;
    // não apaga o código que o adulto está digitando
    const escrito = $('codigoNuvem') ? $('codigoNuvem').value : '', rec = `<p role="status">${texto(recado)}</p>`;
    if (visto) $('nuvem').innerHTML = `<p>Já existe um progresso guardado na nuvem. Qual deles continua? O outro fica como cópia por 30 dias, e as fotos dos dois são mantidas.</p>
      <p><b>Na nuvem</b>, guardado em ${dataBoa(visto.quando)}<br>${conta(visto.resumo)}</p>${botao('nuvem', 'Continuar com o da nuvem')}
      <p><b>Neste aparelho</b><br>${conta(visto.daqui)}</p>${botao('daqui', 'Continuar com o deste aparelho')}${botao('nada', 'Agora não')}${rec}`;
    else if (!g) $('nuvem').innerHTML = `<p>Guarda na nuvem da família tudo o que está neste celular, para ele ser igual em outro aparelho: progresso, ajustes, nome, contatos, comidas, fotos da Câmera e falas gravadas. As conversas com a Liz não são guardadas.</p>
      <form id="formNuvem">${Vila.e.liz.codigo && !digita ? '' : '<label for="codigoNuvem">Código da família</label><input id="codigoNuvem" type="password" autocomplete="off" autocapitalize="off">'}<button class="botao claro"${ocupado ? ' disabled' : ''}>Ligar a nuvem</button></form>${rec}`;
    else $('nuvem').innerHTML = `<p>Ligada. Em outro aparelho, abra esta mesma tela e digite o código da família.</p><p>${suja || rodando ? 'Enviando as mudanças.' : `Tudo guardado em ${dataBoa(g.quando)}.`}</p>${rec}${botao('agora', 'Guardar agora')}
      ${copias ? `<ul class="copias">${copias.map(c => `<li><span><b>${MOTIVOS[c.motivo] || ''}, ${dataBoa(c.quando)}</b><small>${conta(c.resumo)}</small></span><button type="button" data-n="volta" data-id="${+c.id}">Voltar</button></li>`).join('') || '<li>Ainda não há cópias.</li>'}</ul>` : botao('copias', 'Ver as cópias guardadas')}
      ${botao('sai', 'Desligar neste aparelho')}<button type="button" class="apaga" data-n="apaga">Apagar tudo da nuvem</button>`;
    if ($('codigoNuvem')) $('codigoNuvem').value = escrito;
  }
  const FALHAS = { codigo: 'Esse código não está certo.', calma: 'Muitas tentativas. Tente de novo daqui a uma hora.', mudou: 'A nuvem mudou enquanto você escolhia. Tente de novo.' };
  async function faz(oQue) {
    if (ocupado) return;
    ocupado = true; mostraEstado('Um momento…');
    let fim = '';
    try { fim = await oQue() || ''; } catch (e) { fim = FALHAS[e.message] || 'Não deu certo agora. Nada mudou neste aparelho. Veja a internet e tente de novo.'; if (e.message === 'mudou') visto = null; if (e.message === 'codigo') digita = true; }
    ocupado = false; recado = fim;
    if (!$('painel').hidden) mostraPainel();
  }
  async function ligou(codigo) {
    visto = null; passeNovo = null; aplicaGosto();
    if (codigo && LIZ.ENDERECOS.includes(location.hostname) && !Vila.e.liz.codigo) { Vila.e.liz = { codigo, acabou: '' }; Vila.salva(); }
    sincroniza();
    return 'Pronto! Este aparelho está ligado à nuvem.';
  }
  let codigoCerto = '';
  const semNada = r => !r.moedas && !r.adesivos && !r.enfeites && !r.desenhos && !r.comidas && !r.contatos && !r.dia && !Vila.e.nome;
  if (temNuvem) {
    $('nuvem').addEventListener('submit', ev => {
      ev.preventDefault();
      const codigo = $('codigoNuvem') ? $('codigoNuvem').value.trim() : Vila.e.liz.codigo; if (!codigo) return;
      if (document.activeElement) document.activeElement.blur();
      faz(async () => {
        const { passe, atual } = await pede('entrar', { codigo }, '');
        passeNovo = passe; codigoCerto = codigo;
        if (!atual) { await usaDaqui(passe, null); return ligou(codigo); }
        const daqui = resumo(Vila.e); daqui.fotos = (await Banco.ids('fotos').catch(() => [])).length;
        if (semNada(daqui)) { await usaNuvem(passe, atual); return ligou(codigo); }
        visto = { ...atual, daqui };
      });
    });
    $('nuvem').addEventListener('click', ev => {
      const b = ev.target.closest('[data-n]'); if (!b || ocupado) return;
      const n = b.dataset.n;
      if (['volta', 'apaga', 'sai'].includes(n) && !b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = { volta: 'Voltar mesmo?', apaga: 'Toque de novo para apagar da nuvem', sai: 'Toque de novo para desligar' }[n]; return; }
      if (n === 'nuvem') faz(async () => { await usaNuvem(passeNovo, visto); return ligou(codigoCerto); });
      else if (n === 'daqui') faz(async () => { await usaDaqui(passeNovo, visto); return ligou(codigoCerto); });
      else if (n === 'nada') { const p = passeNovo; visto = passeNovo = null; pede('sair', {}, p).catch(() => {}); mostraEstado(''); }
      else if (n === 'agora') faz(async () => { await sincroniza(); return recado === 'Um momento…' ? '' : recado; });
      else if (n === 'copias') faz(async () => { copias = (await pede('copias')).copias; });
      else if (n === 'volta') faz(async () => { await volta(+b.dataset.id); copias = null; return 'Pronto! Voltou para a cópia, e os outros aparelhos vão acompanhar.'; });
      else if (n === 'sai') faz(async () => { await sincroniza(); if (g) await pede('sair'); desliga(); copias = null; return 'Nuvem desligada neste aparelho. O que está nele continua aqui.'; });
      else if (n === 'apaga') faz(async () => { while ((await pede('apagar', { certeza: 'apagar tudo' })).falta); desliga(); copias = null; return 'Tudo foi apagado da nuvem. O que está em cada aparelho continua nele.'; });
    });
    carrega();
    Vila.aoSalvar(marca);
    addEventListener('load', sincroniza);
    addEventListener('pagehide', junta);
    // saiu da frente: envia já, porque a bateria pode acabar
    document.addEventListener('visibilitychange', () => { if (document.hidden) junta(); sincroniza(); });
    addEventListener('online', sincroniza);
    setInterval(() => { if (!g || document.hidden) return; aplica(); if (Date.now() - ultimo > OLHA && parada()) sincroniza(); }, 5000);
  }
  return { ligada: () => !!g, sincroniza, mostraEstado };
})();
function mostraNuvemAdultos() { Nuvem.mostraEstado(); }
