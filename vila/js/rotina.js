// Rotina: uma coisa de cada vez, na ordem que o adulto montou. Recomeça todo dia.
const PASSOS_ROTINA = {
  acordar: ['Acordar', '<path d="M40 8v8M16 18l6 6m42-6-6 6M6 44h8m52 0h8" stroke="#ffb01f" stroke-width="6" stroke-linecap="round"/><path d="M20 54a20 20 0 0 1 40 0Z" fill="#ffc62e"/><path d="M8 58h64" stroke="#58a870" stroke-width="7" stroke-linecap="round"/>'],
  dentes: ['Escovar os dentes', '<path d="M46 42V26h24v16Z" fill="#fff" stroke="#8fa9c4" stroke-width="3"/><path d="M54 28v14m8-14v14" stroke="#8fa9c4" stroke-width="3"/><path d="M46 24q6-10 12-4t12-4v10H46Z" fill="#ef5da0"/><rect x="5" y="41" width="70" height="12" rx="6" fill="#3f8fe0"/>'],
  comer: ['Comer', '<circle cx="42" cy="42" r="25" fill="#fff" stroke="#c7b79c" stroke-width="4"/><path d="M28 42a14 14 0 0 1 28 0Z" fill="#e2a04a"/><path d="M28 45h28a14 14 0 0 1-28 0Z" fill="#58a870"/><path d="M8 16v14m0 0v34M4 16v10q0 5 4 5t4-5V16m62 48V16q-7 6-6 24h6" stroke="#6d5d4b" stroke-width="4" stroke-linecap="round"/>'],
  escola: ['Escola', '<path d="M30 18v-4a10 10 0 0 1 20 0v4" stroke="#8a3437" stroke-width="6"/><path d="M16 36a24 20 0 0 1 48 0v30a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6Z" fill="#d2595c"/><rect x="25" y="46" width="30" height="18" rx="5" fill="#f7d880"/><path d="M28 32h24" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'],
  licao: ['Lição', '<path d="M10 18q15-6 30 2 15-8 30-2v46q-15-6-30 2-15-8-30-2Z" fill="#fff" stroke="#55619f" stroke-width="5" stroke-linejoin="round"/><path d="M40 20v46M18 32h14M18 44h14" stroke="#55619f" stroke-width="4" stroke-linecap="round"/><path d="m52 52 16-28" stroke="#ffb01f" stroke-width="8" stroke-linecap="round"/>'],
  brincar: ['Brincar', FIGURAS.bola],
  banho: ['Banho', '<path d="M8 42h64v6a20 20 0 0 1-20 20H28A20 20 0 0 1 8 48Z" fill="#fff" stroke="#8fa9c4" stroke-width="4"/><path d="M18 42V18a8 8 0 0 1 16 0" stroke="#8fa9c4" stroke-width="5"/><g fill="#8fcbe6"><circle cx="34" cy="34" r="8"/><circle cx="48" cy="36" r="10"/><circle cx="60" cy="34" r="6"/></g>'],
  arrumar: ['Arrumar', '<path d="M10 36h60l-5 32H15Z" fill="#e2a04a"/><path d="M10 36h60v9H10Z" fill="#b8742c"/><circle cx="28" cy="26" r="11" fill="#e94b4b"/><path d="M42 14h18v22H42Z" fill="#3f8fe0"/>'],
  passear: ['Passear', '<path d="M8 66h64" stroke="#58a870" stroke-width="7" stroke-linecap="round"/><path d="M26 64V44" stroke="#8a5a34" stroke-width="7"/><circle cx="26" cy="30" r="18" fill="#58a870"/><path d="M50 64V46h16v18" stroke="#b57a48" stroke-width="6" stroke-linejoin="round"/>'],
  dormir: ['Dormir', FIGURAS.lua]
};
const pic = p => `<svg viewBox="0 0 80 80" fill="none" aria-hidden="true">${(PASSOS_ROTINA[p] || PASSOS_ROTINA.brincar)[1]}</svg>`;
// `feitosRotina` conta quantos passos já foram; a ordem é sempre a da lista
const rotinaFeita = () => Math.min(Vila.hoje().rotina || 0, Vila.e.rotina.length);
const agoraRotina = () => Vila.e.rotina[rotinaFeita()];

function abreRotina({ area, passos }) {
  function mostra() {
    const l = Vila.e.rotina, n = rotinaFeita(), agora = l[n], depois = l[n + 1];
    passos(n, l.length);
    area.innerHTML = !l.length ? '<p class="vazio">Peça para um adulto montar a sua rotina.</p>'
      : agora ? `<p class="quando">Agora</p><div class="agora">${pic(agora.p)}<b>${texto(agora.nome)}</b></div>
        <button type="button" class="botao" data-a="fiz">Já fiz!</button>
        ${depois ? `<div class="depois"><span>Depois</span>${pic(depois.p)}<b>${texto(depois.nome)}</b></div>` : ''}`
      : `<div class="agora">${figura('estrela')}<b>Tudo pronto por hoje!</b></div>`;
    if (n) area.insertAdjacentHTML('beforeend', '<button type="button" class="leve" data-a="desfaz">Voltar um passo</button>');
  }
  area.onclick = ev => {
    const a = ev.target.closest('button')?.dataset.a; if (!a) return;
    Vila.hoje().rotina = rotinaFeita() + (a === 'fiz' ? 1 : -1); Vila.salva();
    if (a === 'fiz') { SOM.pronto(); fala('muitobem'); } else SOM.toca();
    mostra();
  };
  mostra();
}
