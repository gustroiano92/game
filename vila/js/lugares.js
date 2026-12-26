// Os lugares da vila. Para pôr uma atividade nova, acrescente um item aqui:
//   url:   página de um jogo (ela carrega progresso.js e chama Vila.concluiu)
//   abre:  função que monta a atividade dentro da própria vila e recebe { area, passos, fim }
//   fala:  a frase de FRASES (voz.js) que toca ao entrar
// `x` e `y` são o meio da base da construção no desenho de 390 x 520.
//   t:     tamanho da construção no desenho (1 é o cheio)
const LUGARES = [
  { id: 'casa', nome: 'Casa', x: 195, y: 418, abre: c => abreCasa(c) },
  { id: 'escola', nome: 'Escola', x: 195, y: 250, t: .74, abre: c => abreCasa(c, 'escola') },
  { id: 'mercado', nome: 'Mercado', x: 72, y: 268, t: .84, abre: c => abreCasa(c, 'mercado') },
  { id: 'parque', nome: 'Parque', x: 66, y: 385, t: .72, abre: c => abreCasa(c, 'parque') },
  { id: 'padaria', nome: 'Padaria', x: 326, y: 377, t: .7, abre: c => abreCasa(c, 'padaria') },
  { id: 'pares', nome: 'Pares', x: 318, y: 268, t: .84, fala: 'pares', abre: c => abrePares(c) },
  { id: 'pintar', nome: 'Pintar', x: 72, y: 516, t: .84, fala: 'pintar', abre: c => abrePintar(c) },
  { id: 'jardim', nome: 'Jardim', x: 318, y: 516, t: .84, fala: 'jardim', abre: c => abreJardim(c) }
];
