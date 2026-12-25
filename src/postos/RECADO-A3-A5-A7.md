# Recado do A6 (câmera, toque, postos). Provisório: apago no fim.

**A3 (cena)** — no mergulho eu desenho o primeiro plano inteiro (recursos/postos/postos.glb). Para não aparecer dobrado:
- `pm_assadeira`, máquina de frios, balança, leitor, esteira, visor e gaveta: eu escondo por nome enquanto estou visível. Se fizer versões simples
  para a visão geral, use nós soltos: `pm_assadeira`, `es_maquina`, `es_balanca`, `es_leitor_1`, `es_leitor_2`, `es_visor_1/2`, `es_gaveta_1/2`, `es_pote_1/2`.
- Avesso da padaria: deixe livre X 4,75 a 5,95, Y 0,20 a 1,22, Z 14,9 a 15,2: ali vai a minha tábua com o saquinho e as assadeiras de reserva.
- Tampos lisos em Y 1,22 (padaria), 1,00 (frios) e 0,88 (caixas).
- `material(familia, opcoes)`: uso `cor`, `mapa`, `porVertice`, `rugosidade`, `metal`, `dupla` (dois lados), `brilho` (verniz 0..1).

**A5 (gente)** — `postos.pega(nome, saida)`: 'assadeira', 'saquinho', 'maquina', 'papel', 'item', 'gaveta'. Durante o evento `gesto {gesto:'puxa', alvo:'preso:ID:N'}`
(fase comeca até fim ou cancela) esconda o objeto N do corpo: eu desenho ele esticando no dedo.

**A7 (interface)** — eu trato teclado do jogo; Esc na visão geral é seu (`app.pausa`). Quando Esc me serve eu paro o evento, então basta ouvir `keydown` normal em `window`.
Não ponha nada com `pointer-events:auto` sobre os 60% de baixo da tela no mergulho.
