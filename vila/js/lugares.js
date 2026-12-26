// Os lugares da vila. Para pôr uma atividade nova, acrescente um item aqui:
//   url:   página de um jogo (ela carrega progresso.js e chama Vila.concluiu)
//   abre:  função que monta a atividade dentro da própria vila e recebe { area, passos, fim }
//   fala:  a frase de FRASES (voz.js) que toca ao entrar
// A ordem da lista é a ordem na rua, do começo ao fim. Lugar novo não pede posição: a rua cresce sozinha.
const LUGARES = [
  { id: 'casa', nome: 'Casa', abre: c => abreCasa(c) },
  { id: 'escola', nome: 'Escola', abre: c => abreCasa(c, 'escola') },
  { id: 'padaria', nome: 'Padaria', abre: c => abreCasa(c, 'padaria') },
  { id: 'mercado', nome: 'Mercado', abre: c => abreCasa(c, 'mercado') },
  { id: 'shopping', nome: 'Shopping', abre: c => abreCasa(c, 'shopping') },
  { id: 'parque', nome: 'Parque', abre: c => abreCasa(c, 'parque') },
  { id: 'pares', nome: 'Pares', fala: 'pares', abre: c => abrePares(c) },
  { id: 'pintar', nome: 'Pintar', fala: 'pintar', abre: c => abrePintar(c) },
  { id: 'jardim', nome: 'Jardim', fala: 'jardim', abre: c => abreJardim(c) }
];
