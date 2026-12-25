// Os apps do celular. Para pôr um app novo, acrescente um item aqui:
//   abre:  monta o app no palco e recebe { area, passos, fim }; pode devolver uma função de limpeza
//   vai:   para apps com tela própria
// Os quatro últimos ficam na barra de baixo, e a criança pode trocar a ordem. `fixo` impede o adulto de esconder.
//   pronta: opcional; o app só aparece quando ela devolve true
const APPS = [
  { id: 'vila', nome: 'Vila', cor: '#cfeecb', fixo: true, vai: () => mostra('vila') },
  { id: 'rotina', nome: 'Rotina', cor: '#ffe9b8', abre: c => abreRotina(c) },
  { id: 'relogio', nome: 'Relógio', cor: '#d9e2ff', abre: c => abreRelogio(c) },
  { id: 'calculadora', nome: 'Contas', cor: '#ffdccf', abre: c => abreCalculadora(c) },
  { id: 'ajustes', nome: 'Ajustes', cor: '#dcdfe8', abre: c => abreAjustes(c, '') },
  { id: 'adultos', nome: 'Adultos', cor: '#e9e2d4', fixo: true, segura: true },
  { id: 'liz', nome: 'Liz', cor: '#ffe0b0', pronta: () => lizPronta(), abre: c => abreLiz(c) },
  { id: 'hoje', nome: 'Hoje', cor: '#d3f0ea', abre: c => abreHoje(c) },
  { id: 'ligar', nome: 'Ligar', cor: '#4d9d6b', abre: c => abreLigar(c) },
  { id: 'camera', nome: 'Câmera', cor: '#e9e2d4', abre: c => abreCamera(c) },
  { id: 'fotos', nome: 'Fotos', cor: '#fff', abre: c => abreFotos(c) },
  { id: 'musica', nome: 'Música', cor: '#f6d5e6', abre: c => abreMusica(c) }
];
const ICONES = {
  vila: '<path d="M8 64q32-14 64 0v8H8Z" fill="#58a870"/><path d="M14 38h24v28H14Z" fill="#f7d880"/><path d="M9 40 26 22l17 18Z" fill="#d2595c"/><path d="M40 46h26v20H40Z" fill="#93a2e6"/><path d="M35 48 53 30l18 18Z" fill="#55619f"/><path d="M22 66V52h9v14Zm27 0V54h9v12Z" fill="#8f4a2a"/>',
  rotina: '<rect x="16" y="14" width="48" height="56" rx="8" fill="#fff"/><rect x="28" y="8" width="24" height="13" rx="6" fill="#d2595c"/><path d="m24 34 4 4 7-8m-11 24 4 4 7-8" stroke="#3b8a58" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 36h14M42 56h14" stroke="#bba98f" stroke-width="5" stroke-linecap="round"/>',
  relogio: '<circle cx="40" cy="40" r="28" fill="#fff" stroke="#55619f" stroke-width="7"/><path d="M40 24v17l11 7" stroke="#33251f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
  calculadora: '<rect x="16" y="10" width="48" height="60" rx="9" fill="#e2806a"/><rect x="23" y="17" width="34" height="14" rx="4" fill="#fff"/><g fill="#fff"><circle cx="29" cy="42" r="5"/><circle cx="41" cy="42" r="5"/><circle cx="29" cy="57" r="5"/><circle cx="41" cy="57" r="5"/></g><rect x="49" y="37" width="9" height="25" rx="4.500" fill="#ffd34d"/>',
  ajustes: '<g fill="#5d6478">' + [0, 45, 90, 135].map(g => `<rect x="33" y="7" width="14" height="66" rx="5" transform="rotate(${g} 40 40)"/>`).join('') + '<circle cx="40" cy="40" r="24"/></g><circle cx="40" cy="40" r="11" fill="#dcdfe8"/>',
  adesivos: '<path d="M14 10h52a6 6 0 0 1 6 6v32L48 72H14a6 6 0 0 1-6-6V16a6 6 0 0 1 6-6Z" fill="#ffd34d"/><path d="M72 48H54a6 6 0 0 0-6 6v18Z" fill="#d99b1c"/><path d="M36 56C20 45 17 37 17 30a9 9 0 0 1 19-4 9 9 0 0 1 19 4c0 7-3 15-19 26Z" fill="#e0454f"/>',
  papeis: '<rect x="20" y="8" width="40" height="64" rx="9" fill="#33251f"/><path d="M25 14h30v52H25Z" fill="#8fcbe6"/><circle cx="46" cy="26" r="6" fill="#ffd34d"/><path d="M25 50q14-14 30-3v19H25Z" fill="#6fb37d"/>',
  adultos: '<path d="M26 38V28a14 14 0 0 1 28 0v10" stroke="#6d5d4b" stroke-width="7"/><rect x="18" y="36" width="44" height="32" rx="8" fill="#6d5d4b"/><circle cx="40" cy="50" r="5" fill="#fff"/><path d="M40 52v7" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
  liz: '<path d="M40 18V10M8 40v14M72 40v14" stroke="#a5651f" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="9" r="5" fill="#e2806a"/><rect x="12" y="17" width="56" height="54" rx="16" fill="#f08a4b"/><rect x="19" y="26" width="42" height="35" rx="11" fill="#fff8e4"/><rect x="28" y="34" width="7" height="10" rx="3.500" fill="#33251f"/><rect x="45" y="34" width="7" height="10" rx="3.500" fill="#33251f"/><path d="M31 50q9 8 18 0" stroke="#33251f" stroke-width="3.500" stroke-linecap="round"/>',
  ligar: '<path d="M24 14c-7 3-11 9-9 18 4 18 15 29 33 33 9 2 15-2 18-9 1-2 0-4-2-5l-11-7c-2-1-4-1-5 1l-4 5c-8-4-13-9-16-16l5-4c2-2 2-4 1-6l-6-9c-1-2-3-2-4-1Z" fill="#fff"/>',
  camera: '<path d="M28 20l5-8h14l5 8h12a7 7 0 0 1 7 7v33a7 7 0 0 1-7 7H16a7 7 0 0 1-7-7V27a7 7 0 0 1 7-7Z" fill="#4f4a55"/><circle cx="40" cy="43" r="16" fill="#fff"/><circle cx="40" cy="43" r="10" fill="#8fcbe6"/><circle cx="61" cy="30" r="3" fill="#ffd34d"/>',
  fotos: '<rect x="10" y="16" width="60" height="48" rx="8" fill="#bfe3f2"/><circle cx="54" cy="30" r="7" fill="#ffc62e"/><path d="M10 54 28 36l16 16 8-7 18 15a7 7 0 0 1-7 4H17a7 7 0 0 1-7-7Z" fill="#58a870"/>',
  musica: '<path d="M32 56V20l30-7v36" stroke="#a94a7d" stroke-width="7" stroke-linejoin="round"/><ellipse cx="24" cy="57" rx="11" ry="9" fill="#a94a7d"/><ellipse cx="54" cy="50" rx="11" ry="9" fill="#a94a7d"/>'
};
const appAberto = a => !Vila.e.escondidos[a.id] && (!a.pronta || a.pronta());
const icone = a => `<span class="icone" style="background:${a.cor}"><svg viewBox="0 0 80 80" fill="none" aria-hidden="true">${ICONES[a.id]}</svg></span>`;
