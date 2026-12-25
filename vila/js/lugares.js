// Os lugares da vila. Para pôr uma atividade nova, acrescente um item aqui:
//   url:   página de um jogo (ela carrega progresso.js e chama Vila.concluiu)
//   abre:  função que monta a atividade dentro da própria vila e recebe { area, passos, fim }
//   fala:  a frase de FRASES (voz.js) que toca ao entrar
// `x` e `y` são o meio da base da construção no desenho de 390 x 520.
const LUGARES = [
  { id: 'mercado', nome: 'Mercado', x: 92, y: 282, url: '../?vila' },
  { id: 'pares', nome: 'Pares', x: 298, y: 282, fala: 'pares', abre: c => abrePares(c) },
  { id: 'pintar', nome: 'Pintar', x: 92, y: 494, fala: 'pintar', abre: c => abrePintar(c) },
  { id: 'jardim', nome: 'Jardim', x: 298, y: 494, fala: 'jardim', abre: c => abreJardim(c) }
];
