// Contas: calcula como a calculadora de um celular e mostra a conta com figuras que se contam no toque.
//   Calcular: conta livre. Até 20 aparecem figuras; de 21 a 99, barras de dez e pontos soltos.
//   Quanto dá?: a tela mostra uma conta pequena e a criança responde. O total começa em até 4
//   e sobe um a cada três acertos, até 20. Sem erro nem tempo: se não for,
//   as figuras são contadas junto com ela, e ela tenta de novo.
// Falas em vila/falas/contas: n0 a n20, mais, menos, vezes, dividido, igual, quanto, contar e tente.
const SINAIS = { '+': 'mais', '−': 'menos', '×': 'vezes', '÷': 'dividido' };
const FIGURAS_CONTAS = ['strawberry', 'cupcake', 'doughnut', 'front-facing-baby-chick', 'lady-beetle', 'balloon', 'sunflower'];
const calcula = (a, b, s) => s === '+' ? a + b : s === '−' ? a - b : s === '×' ? a * b : b ? a / b : NaN;
// tira o resto de contas quebradas do computador (0,1 + 0,2) sem perder precisão que se veja
const limpaNumero = n => Number(n.toPrecision(12));
const escreveNumero = n => !Number.isFinite(n) ? 'Não dá' : Math.abs(n) >= 1e10 ? 'Grande demais'
  : n.toLocaleString('pt-BR', { useGrouping: false, maximumFractionDigits: n && Math.abs(n) < .01 ? 8 : 4 }).replace('-', '−');

function abreCalculadora({ area }) {
  const TECLAS = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', 'C', '0', '=', '+'];
  const NOMES = { C: 'Limpar', '÷': 'Dividir', '×': 'Vezes', '−': 'Menos', '+': 'Mais', '=': 'Igual' };
  area.innerHTML = `<div class="quadro"><div class="modos"><button type="button" data-modo="livre">Calcular</button><button type="button" data-modo="desafio">Quanto dá?</button></div>
    <div class="visor" aria-live="polite"><button type="button" data-t="apaga" aria-label="Apagar o último número"><svg viewBox="0 0 32 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 3h18v18H11L2 12Zm5 5 8 8m0-8-8 8"/></svg></button><small></small><b></b></div>
    <div class="mesa"><div class="grupos"></div></div><p class="legenda"></p><button type="button" class="botao outra" hidden>Outra conta</button></div>
    <div class="teclas">${TECLAS.map(t => `<button type="button" data-t="${t}" class="${/\d/.test(t) ? '' : t === '=' ? 'igual' : 'op'}"${NOMES[t] ? ` aria-label="${NOMES[t]}"` : ''}>${t}</button>`).join('')}</div>`;
  const q = s => area.querySelector(s), mesa = q('.mesa'), grupos = q('.grupos');
  let modo = 'livre', fig = '', vez = 0, contei = 0, contando = false;
  let valor = 0, txt = null, antes = null, sinal = '', feita = null; // feita: a última conta pronta { a, b, s }
  let desafio = null; // { a, b, s, certo }

  // ---------- voz ----------
  const fala = id => Vila.e.voz ? Voz.traz('contas/' + id).then(tem => tem && Voz.toca('contas/' + id)) : Promise.resolve(false);
  for (const id of ['mais', 'menos', 'igual', ...Array.from({ length: 21 }, (_, i) => 'n' + i)]) if (Vila.e.voz) Voz.traz('contas/' + id);
  const falavel = n => Number.isInteger(n) && n >= 0 && n <= 20;
  const para = () => { vez++; contando = false; calaVoz(); };
  // diz as partes em seguida; devolve false se a criança já fez outra coisa
  async function diz(ids) {
    const minha = vez;
    for (const id of ids) { await fala(id); if (minha !== vez) return false; }
    return true;
  }
  const frase = ({ a, b, s }, r) => [a, b, r].every(falavel) ? ['n' + a, SINAIS[s], 'n' + b, 'igual', 'n' + r] : [];

  // ---------- figuras ----------
  const trocaFigura = () => { let nova; do nova = FIGURAS_CONTAS[Math.floor(Math.random() * FIGURAS_CONTAS.length)]; while (nova === fig); fig = nova; };
  const uma = (classe = '') => `<i class="f ${classe}"><svg viewBox="0 0 32 32" aria-hidden="true">${FIGURAS_PRONTAS[fig][1]}</svg></i>`;
  const varias = (n, classe) => uma(classe).repeat(n);
  const colunas = n => n > 10 ? 10 : Math.min(5, Math.max(1, n));
  const caixa = (n, dentro, classe = '') => `<div class="caixa ${classe}" style="--c:${colunas(n)}">${dentro}</div>`;
  const barras = (n, classe = '') => `<div class="caixa dezenas ${classe}">${`<span class="barra">${'<i></i>'.repeat(10)}</span>`.repeat(Math.floor(n / 10))}${n % 10 ? `<span class="soltos">${'<i></i>'.repeat(n % 10)}</span>` : ''}</div>`;
  const inteiro = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  // b é null enquanto o segundo número não foi escrito
  function desenhaConta(a, b, s, pronta) {
    const op = `<b class="sinal">${s}</b>`, vazia = caixa(1, '', 'vazia');
    if (!s) return inteiro(a, 20) ? caixa(a, varias(a, 'a')) : inteiro(a, 99) ? barras(a) : '';
    if (!inteiro(a, 99) || (b !== null && !inteiro(b, 99))) return '';
    if (s === '+') {
      if (a + (b || 0) > 99) return '';
      if (a + (b || 0) > 20) return pronta ? barras(a + b) : barras(a, 'a') + op + (b === null ? vazia : barras(b, 'b'));
      if (pronta) return caixa(a + b, varias(a, 'a') + varias(b, 'b'));
      return caixa(a, varias(a, 'a'), 'parcela') + op + (b === null ? vazia : caixa(b, varias(b, 'b'), 'parcela'));
    }
    if (a > 20) return s === '−' && pronta && b <= a ? barras(a - b) : s === '−' || b === null ? barras(a) : '';
    if (s === '−') return b > a ? caixa(a, varias(a, 'a')) : caixa(a, varias(a - (b || 0), 'a') + varias(b || 0, pronta ? 'foi' : 'sai'));
    if (s === '×') return a * (b || 0) > 20 ? pronta && a * b < 100 ? barras(a * b) : '' : caixa(b || 1, varias(b || 0, 'a'), 'grupo').repeat(a) || vazia;
    if (b === null) return caixa(a, varias(a, 'a'));
    return b < 1 || b > 10 ? '' : caixa(a, varias(a, 'a'), 'monte') + '<span class="quebra"></span>' + caixa(Math.min(3, Math.ceil(a / b)), '', 'prato').repeat(b);
  }
  // o maior tamanho que cabe; na soma, tenta também filas mais compridas e fica com a melhor
  function cabe() {
    const soltas = [...grupos.querySelectorAll('.parcela')], poe = c => soltas.forEach(x => x.style.setProperty('--c', Math.min(c, x.children.length || 1)));
    const maior = () => {
      for (let f = 56; f > 12; f -= 2) {
        grupos.style.setProperty('--f', f + 'px');
        if (grupos.offsetHeight <= mesa.clientHeight && grupos.scrollWidth <= mesa.clientWidth) return f;
      }
      grupos.style.setProperty('--f', '12px'); return 12;
    };
    if (!soltas.length) return maior();
    const [, c] = [5, 6, 7, 8, 10].map(c => (poe(c), [maior(), c])).reduce((m, x) => x[0] > m[0] ? x : m);
    poe(c); maior();
  }
  function mostraFiguras(a, b, s, pronta) {
    contei = 0; grupos.innerHTML = desenhaConta(a, b, s, pronta); cabe();
      q('.legenda').textContent = grupos.querySelector('.barra') ? 'Cada barra tem 10.' : s === '−' && b > a && inteiro(a, 20) ? `Só tem ${a} para tirar.` : '';
  }
  const marca = (f, n) => { f.dataset.n = n; f.classList.remove('pula'); void f.offsetWidth; f.classList.add('pula'); };
  // conta as figuras uma a uma, com a voz; qualquer tecla interrompe
  async function contaTodas(figs) {
    const minha = vez;
    contando = true; contei = 0;
    for (const f of figs) {
      marca(f, ++contei);
      const falou = await fala('n' + contei);
      if (minha !== vez) return false;
      await espera(falou ? 120 : 480);
      if (minha !== vez) return false;
    }
    contando = false;
    return true;
  }
  // a divisão reparte as figuras, uma para cada prato
  async function reparte(a, b) {
    const minha = vez, pratos = [...grupos.querySelectorAll('.prato')], q1 = Math.floor(a / b);
    if (!pratos.length) return true;
    contando = true;
    for (let i = 0; i < q1 * b; i++) {
      pratos[i % b].append(grupos.querySelector('.monte .f')); SOM.toca();
      await espera(a > 10 ? 160 : 300);
      if (minha !== vez) return false;
    }
    const monte = grupos.querySelector('.monte'), sobra = a % b;
    if (!sobra) { monte.remove(); grupos.querySelector('.quebra').remove(); } else monte.style.setProperty('--c', colunas(sobra));
    cabe();
    q('.legenda').textContent = `${q1} para cada${sobra ? `. ${sobra === 1 ? 'Sobra' : 'Sobram'} ${sobra}` : ''}.`;
    contando = false;
    return true;
  }
  async function explica(c, r) {
    const minha = vez;
    mostraFiguras(c.a, c.b, c.s, true);
    await espera(350); if (minha !== vez) return false;
    if (c.s === '÷' && !await reparte(c.a, c.b)) return false;
    const figs = [...(c.s === '÷' ? grupos.querySelector('.prato') || document.createElement('i') : grupos).querySelectorAll('.f:not(.foi)')];
    if (!(c.s === '−' && c.b > c.a) && !await contaTodas(figs)) return false;
    return diz(frase(c, r));
  }

  // ---------- tela ----------
  const noVisor = () => txt !== null ? Number(txt) : valor;
  function desenha() {
    const d = desafio, t = d ? txt ?? '?' : txt ?? escreveNumero(valor), b = q('.visor b');
    const c = d || feita;
    q('small').textContent = c ? `${escreveNumero(c.a)} ${c.s} ${escreveNumero(c.b)} =` : sinal ? `${escreveNumero(antes)} ${sinal}` : '';
    b.textContent = t; b.classList.toggle('longo', t.length > 7);
    q('.visor').classList.toggle('certo', !!(d && d.certo));
    q('.outra').hidden = !(d && d.certo);
    for (const m of area.querySelectorAll('[data-modo]')) m.setAttribute('aria-pressed', m.dataset.modo === modo);
    for (const o of area.querySelectorAll('.teclas .op')) o.disabled = modo === 'desafio' && o.dataset.t !== 'C';
  }
  const mostraLivre = () => sinal ? mostraFiguras(antes, txt === null ? null : Number(txt), sinal) : mostraFiguras(noVisor(), null, '');
  function zera() { valor = 0; txt = null; antes = null; sinal = ''; feita = null; }

  function escreveDigito(t) {
    txt = txt === null || txt === '0' ? t : txt.length < (modo === 'desafio' ? 2 : 6) ? txt + t : txt;
    // até vinte diz o número inteiro; depois, a tecla
    fala('n' + (Number(txt) <= 20 ? Number(txt) : t));
  }
  function teclaLivre(t) {
    if (/\d/.test(t)) { if (feita) zera(); escreveDigito(t); mostraLivre(); return; }
    if (t === 'C') { zera(); trocaFigura(); mostraLivre(); return; }
    if (t === 'apaga') {
      if (txt === null) { if (sinal) { valor = antes; sinal = ''; antes = null; } else zera(); }
      else txt = txt.length > 1 ? txt.slice(0, -1) : sinal ? null : '0';
      mostraLivre(); return;
    }
    const n = noVisor(), completa = sinal && txt !== null ? { a: antes, b: n, s: sinal } : null;
    const r = completa ? limpaNumero(calcula(completa.a, completa.b, completa.s)) : sinal ? antes : n;
    zera(); valor = r;
    if (!Number.isFinite(r) || Math.abs(r) >= 1e10) { valor = 0; txt = null; feita = null; mostraFiguras(-1, null, ''); return escreveNumero(r); }
    if (t !== '=') { antes = r; sinal = t; mostraLivre(); diz([SINAIS[t]]); return; }
    if (completa) { feita = completa; explica(completa, r); return; }
    mostraLivre(); contaTodas([...grupos.querySelectorAll('.f')]);
  }

  // ---------- quanto dá? ----------
  function novoDesafio() {
    const nivel = Vila.e.niveis.contas || 0, max = Math.min(20, 4 + Math.floor(nivel / 3)), velho = desafio;
    do {
      const total = 2 + Math.floor(Math.random() * (max - 1)), parte = 1 + Math.floor(Math.random() * (total - 1));
      // depois de seis acertos, entram também as de tirar
      desafio = nivel >= 6 && Math.random() < .5 ? { a: total, b: parte, s: '−' } : { a: parte, b: total - parte, s: '+' };
    } while (velho && velho.a === desafio.a && velho.b === desafio.b && velho.s === desafio.s);
    const { a, b, s } = desafio;
    txt = null; trocaFigura(); mostraFiguras(a, b, s); desenha();
    diz(['n' + a, SINAIS[s], 'n' + b, 'quanto']);
  }
  async function teclaDesafio(t) {
    const d = desafio;
    if (d.certo) return;
    if (t === 'C') txt = null;
    else if (t === 'apaga') txt = txt && txt.length > 1 ? txt.slice(0, -1) : null;
    else if (/\d/.test(t)) escreveDigito(t);
    else if (t === '=' && txt !== null) {
      const r = calcula(d.a, d.b, d.s), minha = vez;
      if (Number(txt) === r) {
        d.certo = true; Vila.e.niveis.contas = (Vila.e.niveis.contas || 0) + 1; Vila.salva();
        SOM.perfeito(); desenha(); mostraFiguras(d.a, d.b, d.s, true);
        [...grupos.querySelectorAll('.f:not(.foi)')].forEach((f, i) => marca(f, i + 1));
        if (await diz(frase(d, r)) && Vila.e.voz) Voz.toca('muitobem');
        return;
      }
      txt = null; desenha(); mostraFiguras(d.a, d.b, d.s, true); q('.legenda').textContent = 'Vamos contar juntos!';
      if (!await diz(['contar'])) return;
      await espera(250); if (minha !== vez) return;
      if (!await contaTodas([...grupos.querySelectorAll('.f:not(.foi)')])) return;
      q('.legenda').textContent = 'Agora é sua vez.'; diz(['tente']);
    }
  }

  area.onclick = ev => {
    const f = ev.target.closest('.f'), b = ev.target.closest('button');
    if (f && !f.classList.contains('foi')) {
      // tocar conta: cada figura nova ganha o próximo número
      const recomeca = contando; para();
      if (recomeca) { contei = 0; for (const x of grupos.querySelectorAll('[data-n]')) delete x.dataset.n; }
      const n = Number(f.dataset.n) || ++contei;
      SOM.toca(); marca(f, n); fala('n' + n); return;
    }
    if (!b || b.disabled) return;
    para(); SOM.toca();
    if (b.matches('.outra')) return novoDesafio();
    if (b.dataset.modo) {
      if (b.dataset.modo === modo) return;
      modo = b.dataset.modo; zera(); desafio = null;
      if (modo === 'desafio') novoDesafio(); else { mostraLivre(); desenha(); }
      return;
    }
    if (modo === 'desafio') { teclaDesafio(b.dataset.t); desenha(); return; }
    const aviso = teclaLivre(b.dataset.t);
    desenha();
    if (aviso) { q('.visor b').textContent = aviso; q('.visor b').classList.toggle('longo', aviso.length > 7); }
  };
  trocaFigura(); desenha(); mostraLivre();
  const vira = new ResizeObserver(cabe); vira.observe(mesa);
  return () => { para(); vira.disconnect(); };
}
