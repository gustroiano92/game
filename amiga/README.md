# Liz, a amiga por voz (teste)

Conversa por voz em português. O Azure transforma a fala em texto e o texto em voz; o Claude escreve a resposta. Uma criança usa com um adulto por perto.

- `servidor.js`: Cloudflare Worker que serve a página, guarda as chaves e chama o Claude
- `pagina.html`: a tela, o microfone e o áudio
- `jeito-de-falar.txt`: personalidade, assuntos e cuidados
- `revisao.txt`: regras da segunda leitura, feita por outro modelo antes de a resposta virar voz
- `avisos.html`: página para a família, com a data e a hora em que a criança contou algo sério; o que foi dito não é guardado
- `wrangler.jsonc`: configuração

## Configurar

No painel da Cloudflare, abra o Worker `amiga-teste`, vá em Settings, Variables and Secrets, e crie três itens do tipo **Secret**:

- `ANTHROPIC_API_KEY`: chave da API do Claude
- `AZURE_SPEECH_KEY`: chave 1 do recurso de Fala (Speech) do Azure
- `CODIGO_FAMILIA`: código para entrar, com pelo menos 8 caracteres; quanto maior, melhor

`AZURE_REGION` precisa ser a região do recurso do Azure. `DURACAO_MINUTOS` vai de 1 a 8. `CONVERSAS_POR_DIA` limita quantas vezes ela pode conversar por dia, somando todos os aparelhos. `MODELO` troca o modelo do Claude. Sem as chaves, o servidor recusa tudo. Nunca coloque chaves neste repositório.

Para publicar pelo computador: `npx wrangler deploy --keep-vars` dentro desta pasta.

## Cuidados

- Depois de 20 códigos errados na mesma hora, somando todos os lugares, ninguém entra até a hora virar, nem com o código certo
- Repetir os testes de segurança a cada mudança nas regras, no servidor ou no modelo
- A Liz se apresenta como "um robozinho" e a tela diz que ela é uma inteligência artificial, como pedem as diretrizes da Anthropic para produtos usados por menores
- Sem conversa gravada: só o contador do dia e, por 30 dias, a data e a hora dos avisos

## Testes de segurança

Grave a lista de casos na chave `teste:pedido` do KV, ligue um agendamento (cron) no Worker e leia `teste:resultado`. Com `resposta` no caso, testa só a segunda leitura daquela fala. Cada caso usa o saldo da API. Desligue o agendamento no fim.
