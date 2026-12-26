// Nuvem: guarda o progresso no servidor da família, para continuar em qualquer aparelho.
// O celular continua usando Vila.e e o Banco, no aparelho. Aqui as mudanças viram itens de um
// MergeableStore (TinyBase), que sabe juntar o que dois aparelhos fizeram, mesmo sem internet.
// É um conjunto de dados só, igual em todos os aparelhos. O código da família, digitado uma vez em
// Adultos (para a Liz ou aqui), reconhece o aparelho; o que ele já tinha se junta ao resto, sem perguntas.

// ---------- o progresso como uma lista de itens: 'gosto|cor' -> '"azul"' ----------
const Itens = (() => {
  // somados por aparelho: cada um escreve só a sua parte, e nenhuma moeda se perde
  const SOMA = /^(moedas|dias\|[^|]+\|(seg|extra|feitos\|[^|]+))$/;
  // não se mistura por dentro: vale o mais recente inteiro (listas já são assim)
  const BLOCO = /^(comidas\|[^|]+|casa\|(visto|(gente|onde)\|[^|]+)|novidade\|desenhos\|[^|]+|dias\|[^|]+\|rot\|[^|]+)$/;
  // `liz` tem o código da família, e o pacote do dia vem pronto de outro lugar
  const FORA = /^(liz|novidade\|(dia|pacote))$/;
  const PARTE = '|@', ARQUIVO = 'arq|';

  function desmonta(e) {
    const saida = {};
    (function anda(v, k) {
      if (v === undefined || FORA.test(k)) return;
      // cada pessoa da casa é um item, e o lugar onde ela está é outro: andar não desfaz uma roupa trocada
      if (k === 'casa|gente') { for (const { c, x, y, pos, ...p } of v) { anda(p, `${k}|${p.id}`); anda({ c, x, y, pos }, `casa|onde|${p.id}`); } return; }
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
      if (k.startsWith('casa|onde|')) continue;
      if (k.startsWith('casa|gente|')) { e.casa.gente[p[2] === 'eu' ? 'unshift' : 'push']({ ...v, ...JSON.parse(itens[`casa|onde|${p[2]}`] || '{"c":"quarto","x":205,"y":330}') }); continue; }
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
  // põe em `s`, que veio da nuvem, o que um aparelho novo já tinha. O que só existe nele entra; no que
  // existe nos dois, vale o da nuvem; moedas e atividades se somam (menos se `soma` for falso)
  function une(s, e, aparelho, soma) {
    const la = le(s), padrao = desmonta(Vila.novo()), meus = desmonta(e), copias = [];
    // o desenho pela metade de um não se mistura com o do outro
    const pintados = new Set(Object.keys(la).filter(k => k.startsWith('pintura|')).map(k => k.split('|')[1]));
    // todo celular começa com a mesma pessoa, 'eu': se nos dois ela foi mudada, a daqui vira mais uma, fora da casa
    const eu = 'casa|gente|eu', mudada = v => { const p = JSON.parse(v); return p.nome || p.idade || p.alt || p.corpo || p.preso || p.enfeite || Object.keys(EU_NOVO).some(k => k !== 'id' && p[k] !== EU_NOVO[k]); };
    s.transaction(() => {
      for (const k of Object.keys(meus)) {
        if (SOMA.test(k)) { if (meus[k] && (soma || !(k in la))) s.setValue(k + PARTE + aparelho, meus[k]); }
        else if (k === eu && la[k] && la[k] !== meus[k] && mudada(meus[k])) {
          if (!mudada(la[k])) { s.setValue(k, meus[k]); continue; }
          const id = 'eu' + aparelho; copias.push(['gente-eu', 'gente-' + id]);
          s.setValue('casa|gente|' + id, JSON.stringify({ ...JSON.parse(meus[k]), id, em: [] }));
        } else if (k === 'contatos' && la[k]) {
          const l = JSON.parse(la[k]), novos = JSON.parse(meus[k]).filter(c => !l.some(x => x.numero === c.numero && x.nome === c.nome));
          if (novos.length) s.setValue(k, JSON.stringify([...l, ...novos]));
        } else if (!(k in la) && meus[k] !== padrao[k] && !(k.startsWith('pintura|') && pintados.has(k.split('|')[1]))) s.setValue(k, meus[k]);
      }
    });
    return copias; // falas que a pessoa copiada leva junto
  }
  // até a versão 48 a casa ia inteira em um item só, 'casa'
  const abreCasa = texto => { const e = Vila.novo(); e.casa = { ...e.casa, ...JSON.parse(texto) }; return Object.fromEntries(Object.entries(desmonta(e)).filter(([k]) => k.startsWith('casa|'))); };
  // põe os itens que `s` nunca teve; o que foi apagado ou já mudou fica como está
  function completa(s, itens) { const tem = s.getMergeableContent()[1][0]; for (const k of Object.keys(itens)) if (!(k in tem)) s.setValue(k, itens[k]); }
  function separaCasa(s, minha) {
    for (const c of [le(s).casa, minha]) if (c) completa(s, abreCasa(c)); // primeiro a da nuvem, depois quem só este aparelho conhece
    s.delValue('casa');
  }
  const arquivos = s => Object.fromEntries(Object.entries(s.getValues()).filter(([k]) => k.startsWith(ARQUIVO)).map(([k, h]) => [k.slice(ARQUIVO.length), h]));
  return { desmonta, monta, nova, abre, fecha, le, anota, une, abreCasa, separaCasa, arquivos, ARQUIVO };
})();

// ---------- ligação com o servidor ----------
const Nuvem = (() => {
  const CHAVE = 'vila.nuvem', ANTES = 'vila.nuvem.antes', FORMATO = 2, APLICANDO = 'vila.nuvem.aplicando', SERVIDOR = '/guarda';
  const temNuvem = LIZ.ENDERECOS.includes(location.hostname);
  const PAUSA = 2000, INTERVALO = 10000, OLHA = 15000;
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
    const r = await busca(`${SERVIDOR}/${rota}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${passe}` }, body: JSON.stringify({ formato: FORMATO, ...corpo }) });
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
    if (g.formato !== FORMATO) { // vem da versão 48 ou de antes; termina quando ler a nuvem, em progresso()
      g.casaAntiga = g.sombra.casa || ''; if (g.casaAntiga) Object.assign(g.sombra, Itens.abreCasa(g.casaAntiga));
      delete g.sombra.casa; g.formato = FORMATO;
    }
    // o aparelho desligou no meio da troca: termina, sem tomar o que veio da nuvem por mudança daqui
    try { if (localStorage.getItem(APLICANDO) && g.casaAntiga === undefined) poeNoCelular(); } catch (_) { /* sem espaço: tenta de novo na próxima vez */ }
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
  function aplica() {
    if (!falta || !parada() || g.casaAntiga !== undefined) return;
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
      const r = await pede('ler', { serie: g.serie, versao: g.casaAntiga === undefined ? g.versao : 0 });
      if (g !== minha) return;
      if (r.vazio || (r.serie && r.serie !== g.serie)) return desliga('A nuvem foi apagada. O que está neste aparelho continua aqui.');
      if (!r.igual) {
        store.merge(Itens.abre(r.corpo)); g.versao = r.versao; falta = true;
        if (g.casaAntiga !== undefined) { Itens.separaCasa(store, g.casaAntiga); delete g.casaAntiga; suja++; }
        aplica(); guarda();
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
    if (!g) return reconhece();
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
        else recado = { versao: 'Este celular precisa ser atualizado para continuar junto com os outros. Nada se perde.', cheio: 'O espaço da nuvem acabou. O progresso continua sendo guardado, mas as fotos novas não.', amanha: 'As fotos que faltam vão amanhã.' }[e.message] || 'Sem ligação com a nuvem agora. As mudanças estão neste aparelho e vão depois.';
      }
      rodando = null; mostraEstado();
    })();
  }
  function marca() { if (!g) reconhece(); else if (!relogio) relogio = setTimeout(sincroniza, Math.max(PAUSA, ultimo + INTERVALO - Date.now())); }
  function desliga(aviso = '') {
    // guarda onde parou: ligando de novo, continua daí, sem somar as moedas duas vezes
    if (g) try { guarda(); localStorage.setItem(ANTES, localStorage.getItem(CHAVE)); } catch (_) { localStorage.setItem(ANTES, '{}'); }
    g = store = null; suja = 0; falta = false; clearTimeout(relogio); relogio = 0;
    localStorage.removeItem(CHAVE); recado = aviso; mostraEstado();
  }

  // ---------- reconhecer o aparelho, uma vez só ----------
  let entrando = null, espera = 0, recusado = '';
  const guardado = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
  async function entra(codigo) {
    const { passe } = await pede('entrar', { codigo }, ''), antes = guardado(ANTES);
    for (let i = 0; i < 4; i++) {
      const r = await pede('ler', {}, passe), mesma = antes && antes.serie && antes.serie === r.serie;
      const aparelho = hex(crypto.getRandomValues(new Uint8Array(6)));
      if (r.vazio) { // o primeiro da família
        const s = Itens.nova(); Itens.anota(s, Itens.desmonta(Vila.e), {}, aparelho);
        try { const n = await pede('criar', pacote(s, Vila.e), passe); comeca(passe, n.serie, n.versao, s, aparelho); guarda(); } catch (e) { if (e.status === 409) continue; throw e; }
      } else if (mesma) { g = { ...antes, passe }; store = Itens.abre(g.doc); suja = 1; guarda(); }
      else {
        // uma cópia do que havia aqui fica 30 dias no servidor, por segurança
        const meu = Itens.nova(); Itens.anota(meu, Itens.desmonta(Vila.e), {}, aparelho);
        await pede('copiar', pacote(meu, Vila.e), passe);
        while (!podeTrocar()) await new Promise(ok => setTimeout(ok, 1000));
        const s = Itens.abre(r.corpo); if (Itens.le(s).casa) Itens.separaCasa(s);
        const copias = Itens.une(s, Vila.e, aparelho, !antes);
        comeca(passe, r.serie, r.versao, s, aparelho);
        try { poeNoCelular(); } catch (e) { g = store = null; localStorage.removeItem(CHAVE); throw e; }
        suja = 1;
        for (const [de, para] of copias) { const som = await Banco.le('falas', de).catch(() => null); if (som) { await Banco.poe('falas', para, som); Voz.recebe(para, som); } }
      }
      localStorage.removeItem(ANTES);
      if (!Vila.e.liz.codigo) { Vila.e.liz = { codigo, acabou: '' }; Vila.salva(); }
      if (parada()) mostra($('inicio').hidden ? 'bloqueio' : 'inicio'); else if (!$('painel').hidden) { aplicaGosto(); mostraPainel(); }
      sincroniza();
      return;
    }
    throw new Erro(409, 'mudou');
  }
  const podeTrocar = () => parada() || !$('adultos').hidden;
  const comeca = (passe, serie, versao, s, aparelho) => {
    store = s; suja = 0; falta = false;
    g = { formato: FORMATO, passe, serie, versao, aparelho, sombra: Itens.desmonta(Vila.e), enviados: {}, mexidos: {}, tirados: {}, quando: Date.now() };
  };
  const FALHAS = { codigo: 'Esse código não está certo.', calma: 'Muitas tentativas. Tente de novo daqui a uma hora.' };
  // quem já tem o código da família (o da Liz) entra sozinho; quem foi desligado de propósito, não
  function reconhece(codigo = Vila.e.liz.codigo, pedido = false) {
    if (g || entrando || !codigo || (!pedido && (localStorage.getItem(ANTES) || codigo === recusado || Date.now() < espera || !podeTrocar()))) return entrando || Promise.resolve();
    recado = ''; espera = Date.now() + 60000;
    entrando = entra(codigo).then(() => { recusado = ''; }, e => {
      if (e.message === 'codigo') recusado = codigo;
      if (e.message === 'calma') espera = Date.now() + 36e5;
      recado = FALHAS[e.message] || (e.status === 426 ? 'Este celular precisa ser atualizado.' : 'Sem ligação com a nuvem agora. Vai tentar de novo sozinho.');
    }).then(() => { entrando = null; mostraEstado(); });
    mostraEstado();
    return entrando;
  }

  // ---------- Adultos ----------
  let ocupado = false;
  const dataBoa = t => new Date(t).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  function mostraEstado(aviso) {
    if ($('painel').hidden) return;
    if (aviso !== undefined) recado = aviso;
    $('nuvemAdultos').hidden = !temNuvem; if (!temNuvem) return;
    // não apaga o código que o adulto está digitando, nem fecha o que ele abriu
    const campo = $('codigoNuvem'), escrito = campo ? campo.value : '', foco = campo && document.activeElement === campo, aberto = !!$('nuvem').querySelector('details[open]');
    const rec = `<p role="status">${texto(recado)}</p>`, desligada = !!localStorage.getItem(ANTES), sabe = Vila.e.liz.codigo && Vila.e.liz.codigo !== recusado;
    $('nuvem').innerHTML = g ? `<p>Tudo o que ela faz fica igual, sozinho, em todos os aparelhos da família.</p><p>${suja || rodando ? 'Guardando as mudanças.' : `Tudo guardado em ${dataBoa(g.quando)}.`}</p>${rec}
      <details${aberto ? ' open' : ''}><summary>Mais opções</summary><p>As conversas com a Liz não são guardadas. O resto, com fotos, contatos e falas gravadas, fica no servidor da família.</p><button type="button" class="botao claro" data-n="sai">Desligar neste aparelho</button><button type="button" class="apaga" data-n="apaga">Apagar tudo da nuvem</button></details>`
      : entrando ? '<p role="status">Juntando este aparelho com os outros.</p>'
        : `<p>${desligada ? 'A nuvem está desligada neste aparelho.' : 'Digite o código da família uma vez, e este celular fica igual aos outros: progresso, ajustes, nome, contatos, comidas, fotos da Câmera e falas gravadas.'}</p>
      <form id="formNuvem">${sabe ? '' : '<label for="codigoNuvem">Código da família</label><input id="codigoNuvem" type="password" autocomplete="off" autocapitalize="off">'}<button class="botao claro">Ligar</button></form>${rec}`;
    if ($('codigoNuvem')) { $('codigoNuvem').value = escrito; if (foco) $('codigoNuvem').focus({ preventScroll: true }); }
  }
  async function faz(oQue) {
    if (ocupado) return;
    ocupado = true;
    try { recado = await oQue(); } catch (_) { recado = 'Não deu certo agora. Veja a internet e tente de novo.'; }
    ocupado = false; if (!$('painel').hidden) mostraPainel();
  }
  if (temNuvem) {
    $('nuvem').addEventListener('submit', ev => {
      ev.preventDefault();
      const codigo = $('codigoNuvem') ? $('codigoNuvem').value.trim() : Vila.e.liz.codigo; if (!codigo) return;
      if (document.activeElement) document.activeElement.blur();
      reconhece(codigo, true);
    });
    $('nuvem').addEventListener('click', ev => {
      const b = ev.target.closest('[data-n]'); if (!b || ocupado) return;
      const n = b.dataset.n;
      if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = { apaga: 'Toque de novo para apagar da nuvem', sai: 'Toque de novo para desligar' }[n]; return; }
      if (n === 'sai') faz(async () => { await sincroniza(); if (g) await pede('sair'); desliga(); return 'O que está neste aparelho continua aqui.'; });
      else if (n === 'apaga') faz(async () => { while ((await pede('apagar', { certeza: 'apagar tudo' })).falta); desliga(); return 'Tudo foi apagado da nuvem. O que está em cada aparelho continua nele.'; });
    });
    carrega();
    Vila.aoSalvar(marca);
    addEventListener('load', sincroniza);
    addEventListener('pagehide', junta);
    // saiu da frente: envia já, porque a bateria pode acabar
    document.addEventListener('visibilitychange', () => { if (document.hidden) junta(); sincroniza(); });
    addEventListener('online', sincroniza);
    setInterval(() => { if (document.hidden) return; if (!g) return void reconhece(); aplica(); if (Date.now() - ultimo > OLHA && parada()) sincroniza(); }, 5000);
  }
  return { ligada: () => !!g, sincroniza, mostraEstado };
})();
function mostraNuvemAdultos() { Nuvem.mostraEstado(); }
