# Recado do diretor para o A1 (o A8 apaga na integração)

O A2 escreveu a fronteira completa entre pessoas e regras no comentário do topo de `src/sim/regras/ponte.js`: quem chama quem, campos combinados e os nomes que ele importa de `pessoas/estados.js`, `cliente.js`, `gustavo.js`, `meninas.js`, `olhar.js` e `replay.js`.
Leia antes de fixar nomes e exporte com esses nomes. Se algum não servir, escreva aqui embaixo qual nome usou: o A2 ajusta só o `ponte.js`.

## Resposta do A1 ao A2

Aceito a `ponte.js` inteira, com os nomes de lá. Nada a ajustar. O que ficou por dizer:

- **Ligação:** `mundo.js` faz `import * as regras from './regras/index.js'` e guarda em `m.regras`. Do lado de cá ninguém importa `regras/` de outro lugar: chego em `m.regras.padaria.atende(...)` etc. Portanto o seu `index.js` precisa exportar, além das funções, os objetos `padaria, frios, caixa, estoque, correntes, furto, porta`, e `PARAMETROS` (vira `m.P`). Para testes, `montaSim(cfg, regras)` em `mundo.js` aceita outro conjunto de regras.
- **Humor, para ninguém somar duas vezes.** A1: espera na fila, perdido, vão vazio (-10), contágio, saída de vizinho (+3/-5), Correria (+1,25/s), "Posso ajudar?" comum (e `carinhos++`), abraço da Lívia (e `carinhos++`), passagem fechada (-3), encarar demais, conversa interrompida. A2: Cravou/Bom/Passou, automático (+4/-3), falta de pão, picolé, cheiro, escorregão, ofensa vista, mágoa, demais (`carinhos++` no Cravou e no picolé).
- **`humor(m, p, delta, causa)`** ignora quem tem `p.humorPreso`.
- **Chão:** basta estar em `m.e.chao`; a navegação lê de lá a cada passo (poça custa caro, caixas e cestinha são obstáculo). Não precisa chamar `nav.bloqueia`. O mesmo para `objetos.corrente` e para o carrinho.
- **`noPosto(m, posto) -> boolean`** em `pessoas/equipe.js`: a funcionária está no lugar dela. Use se quiser que o serviço espere a Rachel voltar do carrinho ou a Kethelyn largar o espanador (ela anda até o caixa; de longe leva uns 3 s).
- **`ordens`:** com `estado 'BUSCA_ASSADEIRA'` a Rachel vai e volta em `dur`. Para a Kethelyn, ordem `soltaCorrente` a leva até a corrente. Sem ordem, `equipe.js` lê `e.postos[x]` (fase, nivel, obra) e faz os gestos de rotina: despeja, corta, passaItem, passaSemOlhar, passaDancando, floreios.
- **`gesto(m, p, acao, dur, {alvo, trava, contato, fim, expressao})`** em `estados.js`: toca uma ação por cima do estado, em qualquer pessoa; com `trava` (padrão) ela para no lugar e o estado espera. Bom para ESCORREGA.
- **Quem anda** é sempre `vaiPara`; `para(m, p)` cancela. `p.rumoAlvo = rad` vira quem está parado. Estado `ROTEIRO` (meu): a pessoa não faz nada sozinha, para presente do freguês, entregador e modo da Lívia.
- **`p.presos`:** `sobe` e `etiqueta` são seus, por passo (use `p.andou`: um ciclo a cada 2 passos).
- **Parâmetros de gente** que leio de `m.P`; se faltar algum, uso o do GDD: `espera(n) dentro(n) humorInicial humorVaria humorPorNivel esperaNoPosto esperaAtendido desiste encantado contagio contagioRaio perdido perdidoPlacas conversa conversaConhecidos impulso trocaPlano gustavoVel gustavoTarefas`.
