// Progresso e ajustes do celular e da vila: moedas, estrelas do dia, enfeites e ajustes dos adultos.
// Este arquivo é a ponte com os jogos: qualquer página do mesmo endereço pode carregá-lo
// e chamar Vila.concluiu('id do lugar') quando a criança termina uma atividade.
// Com a nuvem ligada, tudo o que está em novo() vai para o servidor, menos `liz`: veja nuvem.js.
const Vila = (() => {
  // o mesmo número do ?v= no index.html e de versao.txt
  const VERSAO = new URL(document.currentScript.src).searchParams.get('v') || '';
  const CHAVE = 'vila';
  const MOEDAS = 5, ESTRELAS = 3, PRESENTE = 10;
  // gostos da criança, mudados no app Ajustes
  const GOSTO = { cor: 'vermelho', forma: 'quadrado', tamanho: 'medio', ordem: [], volume: 2, toque: 'gota', relogio: 'numeros', brilho: 'alto' };
  const novo = () => ({
    gosto: { ...GOSTO },
    nome: '', som: true, voz: true, moedas: 0,
    escondidos: {},          // lugares que o adulto fechou
    itens: {},               // enfeite comprado: true na vila, false guardado
    ceu: 'dia', ceus: { dia: true },
    adesivos: { tem: {}, inicio: [], bloqueio: [] }, // colados: { id, x, y, g (graus), t (escala) }
    comidas: [],             // comidas que a criança criou: { id, nome, foto }; o que comeu fica em dias[...].comi
    liz: { codigo: '', acabou: '' }, // código da família e dia em que as conversas acabaram
    limite: 0,               // minutos por dia; 0 é livre
    dias: {},                // 'aaaa-mm-dd': { seg, extra, feitos: { lugar: vezes }, cine: { filme: segundo }, cineMais }
    niveis: {}, pintura: {},
    casa: { gente: [], moveis: {}, tem: {}, cor: {}, visto: { dia: '', n: 0 } }, // o que a criança criou na Casa (vila/casa/dados.js)
    novidade: { dia: '', pacote: null, feitos: {}, recusado: '', desenhos: {}, adesivos: {} }, // app Hoje
    // o que o adulto liberou no cinema: canais ou listas do YouTube, filmes tirados, filmes por dia e minutos de cada um (vila/cinema/)
    cinema: { canais: [{ id: 'UCKe6w0exI94U-RzqAyoY1VA', nome: 'Maria Clara e JP' }, { id: 'UCMQGjL7ft6aNLKPp5xN-P3A', nome: 'Mileninha' }], fora: {}, porDia: 2, maximo: 25 },
    papel: 'dia',            // papel de parede do celular; usa os mesmos céus da vila
    contatos: [],            // { nome, numero, tipo: 'tel' ou 'facetime', foto }
    rotina: [['acordar', 'Acordar'], ['dentes', 'Escovar os dentes'], ['comer', 'Comer'], ['brincar', 'Brincar'], ['banho', 'Banho'], ['dormir', 'Dormir']].map(([p, nome]) => ({ p, nome }))
  });
  let e = novo();
  let naVila = true; // o tempo só conta na vila e nos jogos dela, não no resto do celular

  function carrega() {
    try {
      const s = JSON.parse(localStorage.getItem(CHAVE));
      if (s && typeof s === 'object') e = { ...novo(), ...s, gosto: { ...GOSTO, ...s.gosto }, adesivos: { ...novo().adesivos, ...s.adesivos }, liz: { ...novo().liz, ...s.liz }, novidade: { ...novo().novidade, ...s.novidade }, casa: { ...novo().casa, ...s.casa }, cinema: { ...novo().cinema, ...s.cinema } };
    } catch (_) { /* sem armazenamento, vale só enquanto a página está aberta */ }
  }
  let aoSalvar = () => {}; // a nuvem (nuvem.js) fica sabendo por aqui que algo mudou
  function salva() { try { localStorage.setItem(CHAVE, JSON.stringify(e)); } catch (_) {} aoSalvar(); }

  const chaveDia = (d = new Date()) =>
    [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  function hoje() {
    const k = chaveDia();
    if (!e.dias[k]) {
      e.dias[k] = { seg: 0, extra: 0, feitos: {} };
      for (const velho of Object.keys(e.dias).sort().slice(0, -7)) delete e.dias[velho];
    }
    return e.dias[k];
  }
  const totalDe = dia => Object.values(dia.feitos).reduce((a, b) => a + b, 0);
  const estrelas = () => Math.min(ESTRELAS, totalDe(hoje()));

  // devolve o que a criança ganhou, para a tela de parabéns mostrar
  function concluiu(id) {
    const dia = hoje();
    dia.feitos[id] = (dia.feitos[id] || 0) + 1;
    const presente = totalDe(dia) === ESTRELAS ? PRESENTE : 0;
    e.moedas += MOEDAS + presente;
    salva();
    return { moedas: MOEDAS, presente, estrelas: estrelas() };
  }

  // segundos que ainda faltam hoje; Infinity quando o tempo é livre
  const resta = () => e.limite ? (e.limite + hoje().extra) * 60 - hoje().seg : Infinity;

  carrega();
  setInterval(() => {
    if (!naVila || document.hidden || resta() <= 0) return;
    hoje().seg += 5;
    salva();
  }, 5000);

  return {
    get e() { return e; },
    VERSAO, GOSTO, ESTRELAS, carrega, salva, hoje, chaveDia, totalDe, estrelas, concluiu, resta,
    // 1 é o volume de sempre; vale para os sons e as falas, aqui e nos jogos
    volume: () => ([0, .4, .7, 1][e.gosto.volume] ?? .7) / .7,
    conta(sim) { naVila = sim; },
    novo,
    aoSalvar(faz) { aoSalvar = faz; },
    // põe no lugar o que veio da nuvem; falha se não couber no aparelho
    troca(estado) { localStorage.setItem(CHAVE, JSON.stringify(estado)); carrega(); },
    // apaga o que a criança conquistou; ajustes, contatos e rotina ficam
    apaga() {
      const { moedas, itens, ceu, ceus, dias, niveis, pintura, papel, casa } = novo();
      e = { ...e, moedas, itens, ceu, ceus, dias, niveis, pintura, papel, casa }; salva();
    }
  };
})();
