# Correria no Mix

Jogo para celular inspirado no mercadinho Mix da Vila. Você toca a loja: atende a padaria, os frios e os caixas, manda o Gustavo repor as prateleiras e não deixa o ladrão levar o café.

## Como jogar

- Toque no posto amarelo para atender o cliente. Toque de novo com o marcador no verde: termina na hora e rende gorjeta.
- Prateleira vazia: toque nela (ou no aviso) para o Gustavo repor.
- Ladrão de café: toque nele para o Gustavo correr atrás.
- Lívia e Cecilia: toque nelas e todos os clientes recuperam a paciência.
- No computador, as teclas 1 a 4 atendem os postos e Esc pausa.

O progresso fica salvo no próprio aparelho.

## Arquivos

- `index.html`: página e desenho dos personagens
- `js/loja.js`: desenho da loja em perspectiva e caminhos
- `js/jogo.js`: regras, dias, melhorias e telas
- `js/som.js`: sons
- `css/`: estilos

Não precisa instalar nem compilar nada: é só abrir o `index.html`. Para calibrar a dificuldade, veja `duracao`, `intervalo`, `meta`, `POSTOS` e `MELHORIAS` em `js/jogo.js`.

A fonte Baloo 2 usa a licença SIL OFL (`fontes/LICENCA-Baloo2.txt`).
