// Progresso da vila: moedas, estrelas do dia, enfeites e ajustes dos adultos.
// Este arquivo é a ponte com os jogos: qualquer página do mesmo endereço pode carregá-lo
// e chamar Vila.concluiu('id do lugar') quando a criança termina uma atividade.
const Vila = (() => {
  const CHAVE = 'vila';
  const MOEDAS = 5, ESTRELAS = 3, PRESENTE = 10;
  const novo = () => ({
    nome: 'Lívia', som: true, voz: true, moedas: 0,
    escondidos: {},          // lugares que o adulto fechou
    itens: {},               // enfeite comprado: true na vila, false guardado
    ceu: 'dia', ceus: { dia: true },
    limite: 0,               // minutos por dia; 0 é livre
    dias: {},                // 'aaaa-mm-dd': { seg, extra, feitos: { lugar: vezes } }
    niveis: {}, pintura: {}
  });
  let e = novo();

  function carrega() {
    try {
      const s = JSON.parse(localStorage.getItem(CHAVE));
      if (s && typeof s === 'object') e = { ...novo(), ...s };
    } catch (_) { /* sem armazenamento, vale só enquanto a página está aberta */ }
  }
  function salva() { try { localStorage.setItem(CHAVE, JSON.stringify(e)); } catch (_) {} }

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
    if (document.hidden || resta() <= 0) return;
    hoje().seg += 5;
    salva();
  }, 5000);

  return {
    get e() { return e; },
    ESTRELAS, carrega, salva, hoje, chaveDia, totalDe, estrelas, concluiu, resta,
    apaga() { e = novo(); salva(); }
  };
})();
