// Pintar: escolher a cor e tocar na parte do desenho. O que foi pintado fica guardado.
const TINTAS = [['vermelho', '#e94b4b'], ['laranja', '#ff9a3d'], ['amarelo', '#ffd34d'], ['verde', '#58b880'], ['azul', '#3f8fe0'], ['roxo', '#8d78dd'], ['rosa', '#f27db4'], ['marrom', '#9a6238']];
// cada pedaço é [nome, forma]; `traço` vai por cima e não se pinta
const DESENHOS = {
  peixe: { nome: 'Peixe', partes: [
    ['água', '<rect x="4" y="4" width="292" height="292" rx="28"/>'],
    ['rabo', '<path d="M206 150 272 92q-16 58 0 116Z"/>'],
    ['barbatana', '<path d="M104 96q36-54 82-34l-14 46Z"/>'],
    ['corpo', '<path d="M32 152q44-72 112-72 60 0 84 72-24 72-84 72-68 0-112-72Z"/>'],
    ['listra', '<path d="M122 82q34 70 0 140l36 1q34-71 0-142Z"/>'],
    ['planta', '<path d="M236 292q-26-30-4-58 16 22 14 58Zm20 0q-6-40 24-58 4 34-8 58Z"/>'],
    ['pedra', '<path d="M24 292q4-40 46-40t50 40Z"/>']],
    traço: '<circle cx="78" cy="138" r="9" fill="#33251f" stroke="none"/><path d="M50 172q14 12 28 4"/>' },
  casa: { nome: 'Casa', partes: [
    ['céu', '<rect x="4" y="4" width="292" height="292" rx="28"/>'],
    ['sol', '<circle cx="242" cy="60" r="32"/>'],
    ['grama', '<path d="M4 232q146-30 292 0v36a28 28 0 0 1-28 28H32a28 28 0 0 1-28-28Z"/>'],
    ['chaminé', '<path d="M86 58h28v60H86Z"/>'],
    ['parede', '<path d="M66 138h152v114H66Z"/>'],
    ['telhado', '<path d="M42 142 142 62l100 80Z"/>'],
    ['porta', '<path d="M86 252v-62a21 21 0 0 1 42 0v62Z"/>'],
    ['janela', '<rect x="150" y="168" width="48" height="44" rx="6"/>']],
    traço: '<path d="M174 168v44m-24-22h48"/><circle cx="118" cy="214" r="3" fill="#33251f"/>' },
  borboleta: { nome: 'Borboleta', partes: [
    ['céu', '<rect x="4" y="4" width="292" height="292" rx="28"/>'],
    ['asa de cima, à esquerda', '<path d="M142 142C120 60 40 36 32 84s40 76 110 58Z"/>'],
    ['asa de cima, à direita', '<path d="M158 142c22-82 102-106 110-58s-40 76-110 58Z"/>'],
    ['asa de baixo, à esquerda', '<path d="M142 150c-66-10-94 34-76 70s70 14 76-70Z"/>'],
    ['asa de baixo, à direita', '<path d="M158 150c66-10 94 34 76 70s-70 14-76-70Z"/>'],
    ['bolinha esquerda', '<circle cx="76" cy="94" r="18"/>'],
    ['bolinha direita', '<circle cx="224" cy="94" r="18"/>'],
    ['corpo', '<rect x="138" y="96" width="24" height="126" rx="12"/>']],
    traço: '<path d="M144 98q-6-34-28-42m40 42q6-34 28-42"/>' },
  sorvete: { nome: 'Sorvete', partes: [
    ['fundo', '<rect x="4" y="4" width="292" height="292" rx="28"/>'],
    ['casquinha', '<path d="m92 164 58 116 58-116Z"/>'],
    ['bola da esquerda', '<circle cx="112" cy="136" r="44"/>'],
    ['bola da direita', '<circle cx="188" cy="136" r="44"/>'],
    ['bola de cima', '<circle cx="150" cy="86" r="44"/>'],
    ['cereja', '<circle cx="150" cy="36" r="16"/>']],
    traço: '<path d="M150 22q4-10 16-12M116 212l54-40m-34 80 56-54M130 172l50 48"/>' }
};
const desenho = (id, vivo) => {
  const d = DESENHOS[id], p = Vila.e.pintura[id] || {};
  return `<svg viewBox="0 0 300 300" fill="none" stroke="${TRACO}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"${vivo ? '' : ' aria-hidden="true"'}>${d.partes.map(([nome, forma], i) =>
    `<g class="parte" fill="${TINTAS[p[i]]?.[1] || '#fff'}"${vivo ? ` data-p="${i}" role="button" tabindex="0" aria-label="${nome}"` : ''}>${forma}</g>`).join('')}<g pointer-events="none">${d.traço}</g></svg>`;
};

// `direto` abre um desenho sem passar pela escolha; é o que o app Hoje usa
function abrePintar({ area, passos, fim }, direto) {
  let cor = 0;
  function escolher() {
    passos(0, 0);
    area.innerHTML = `<div class="quadros seis">${desenhosParaPintar().map(id =>
      `<button type="button" class="quadro" data-id="${id}">${desenho(id)}<b>${DESENHOS[id].nome}</b></button>`).join('')}</div>`;
    area.onclick = ev => { const b = ev.target.closest('.quadro'); if (b) { SOM.toca(); pinta(b.dataset.id); } };
  }
  function pinta(id) {
    if (!direto) fala('cores');
    // desenho terminado recomeça em branco
    const total = DESENHOS[id].partes.length;
    if (Object.keys(Vila.e.pintura[id] || {}).length === total) Vila.e.pintura[id] = {};
    const p = Vila.e.pintura[id] ||= {};
    const quantas = () => Object.keys(p).length;
    area.innerHTML = `<div class="pintura"><div class="folha">${desenho(id, true)}</div>
      <div class="tintas">${TINTAS.map(([nome, c], i) => `<button type="button" class="tinta" data-c="${i}" style="--c:${c}" aria-label="${nome}" aria-pressed="${i === cor}"></button>`).join('')}</div>
      <button type="button" class="botao pronto" hidden>Pronto!</button></div>`;
    const pronto = area.querySelector('.pronto');
    passos(quantas(), total);
    area.onclick = ev => {
      const t = ev.target.closest('.tinta'), g = ev.target.closest('[data-p]');
      if (t) {
        cor = +t.dataset.c; SOM.toca();
        area.querySelectorAll('.tinta').forEach(b => b.setAttribute('aria-pressed', b === t));
      } else if (g) {
        p[g.dataset.p] = cor; g.setAttribute('fill', TINTAS[cor][1]);
        SOM.toca(); passos(quantas(), total); Vila.salva();
        if (quantas() === total && pronto.hidden) { pronto.hidden = false; SOM.pronto(); fala('lindo'); viraAdesivo(id); }
      } else if (ev.target.closest('.pronto')) fim();
    };
  }
  if (direto) pinta(direto); else escolher();
  return () => { area.onclick = null; };
}
