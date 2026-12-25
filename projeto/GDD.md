# Correria no Mix: O Olho do Dono

Especificação de jogo. Vem depois de BRIEFING.md e antes de ARTE.md e ARQUITETURA.md.

**Como ler.** Tudo o que está aqui entra no jogo; o que não está, não entra (ver seção 22). Cada valor numérico vive na tabela da seção 20 ou na tabela da própria regra; se um texto e uma tabela discordarem, vale a tabela. Nomes em `código` são sugestões de nome para estados e parâmetros. Distâncias em metros, no sistema de `js/loja.js` (X de 0 a 9, Z de 0 na rua a 16 no fundo, Y para cima).

> **Atenção, engenharia:** a planta é um sistema **canhoto** (X cresce para a direita de quem olha da rua para o fundo). No Three.js, use `three.z = -Z`. Sem isso a loja sai espelhada.

**Índice.** 1 Concepção · 2 Fluxo · 3 Controles · 4 Câmera · 5 Presença e embalo · 6 Postos · 7 De perto · 8 Clientes · 9 Furto · 10 Equipe · 11 Ambiente · 12 Diretor do dia · 13 Porta, avaliação e economia · 14 Freguesia e rua · 15 Dia a dia · 16 Primeiros 3 minutos · 17 Modo da Lívia · 18 Interface, som e acessibilidade · 19 Dados salvos · 20 Parâmetros · 21 Invariantes e testes · 22 Não vai entrar · Anexos A a E

---

## 1. Concepção

### 1.1 Em um parágrafo
O Gustavo, dono da loja, fica lá dentro cuidando do forno. Mas o **olho** dele está na loja, e o jogador é esse olho. **A câmera é o personagem do jogador.** A loja anda sozinha, no arroz com feijão. Onde a câmera mergulha, você vira as mãos daquela pessoa: despeja pão, corre a máquina de frios, canta as compras no leitor. Se capricha, ela **pega o embalo** e segue rendendo depois que você sai. Aí você corre para o próximo posto antes que o embalo do anterior acabe, e enquanto as mãos trabalham, no fundo da mesma cena, alguém pode estar pondo um café na cintura.

### 1.2 Por que é outro jogo

| No jogo atual | Aqui |
|---|---|
| Três modos separados: Pão, Caixa, Olho Vivo | Uma loja só, um dia só; a graça está em as três coisas disputarem a mesma atenção |
| Nada anda sem o toque do jogador | A loja sempre anda; você decide onde ela anda **bem** |
| A câmera enquadra | A câmera decide o que você pode saber, quem se sente atendido e quem desiste de esconder |
| Pergunta: "qual é a próxima tarefa?" | Pergunta: "**para onde eu olho agora, e quanto tempo posso não olhar para o resto?**" |
| Tocar no suspeito é acusar | Olhar é livre, perguntar é gentil, puxar é compromisso |
| 3 vidas e barra de prejuízo | A porta de aço desce um palmo na frente de quem saiu chateado |
| Eventos sorteados | Consequências: o acerto de um minuto cria o aperto do minuto seguinte |
| Melhorias em porcentagem | Fregueses com nome, que consertam a loja; uma janela na rua para cada um |

### 1.3 Os três pilares (servem para decidir qualquer dúvida)
1. **A câmera é presença.** Estar perto muda as pessoas. Estar longe também.
2. **O capricho fica.** Um gesto bem feito continua rendendo depois que você sai. É isso que transforma três gestos em um jogo só.
3. **Ou a mão, ou o olho.** O polegar é um só. Trabalhando, você não vira a cabeça.

### 1.4 As cinco regras (o jogo inteiro)

| Regra | O que é |
|---|---|
| **Olhar** | A câmera está em um lugar por vez, e o tempo não para |
| **Ponto** | Cada posto tem um gesto contínuo com hora certa de parar: Cravou, Bom ou Passou |
| **Embalo** | O ponto deixa o posto rendendo por um tempo. Com todos no embalo, a loja canta |
| **Contágio** | O humor passa de pessoa para pessoa, por perto |
| **Porta** | Quem sai chateado ou sem pagar abaixa a porta de aço um palmo; no chão, o dia acaba |

### 1.5 A regra geométrica central: quatro postos, quatro corredores
A planta tem quatro corredores, e a câmera de cada posto olha **de ponta a ponta** por um deles. **Escolher onde trabalhar é escolher o que vigiar.**

| Tecla | Posto | Corredor que aparece inteiro ao fundo | X |
|---|---|---|---|
| 1 | Caixa 2, Kethelyn | C1: geladeiras | 1,35 |
| 2 | Caixa 1, Vitoria | C2: mercearia | 3,68 |
| 3 | Padaria, Rachel | C3: salgadinho e chocolate | 5,88 |
| 4 | Frios, Tatiane | C4: café e perfumaria | 7,92 |

Isso foi conferido por cálculo sobre as medidas de `loja.js`: com as câmeras do Anexo B e as posições do Anexo A.1, em pé (390 x 844) e deitado, a cintura, o peito e o rosto ficam visíveis ao longo do corredor e nas vagas de produto do Anexo A.2, com a funcionária, o cliente da frente (rosto e peito livres) e uma fila de 3 no quadro. O cliente ocupa cerca de 26% da largura em pé. Uma pessoa no meio do corredor (Z = 9) aparece com 141 a 174 px de altura em pé e 97 a 117 px deitado: a leitura das mãos tem de funcionar nesse tamanho. **Não mudar móveis nem câmeras sem repetir essa conta.**

### 1.6 Glossário
- **Mergulho:** câmera em um posto. **Visão geral:** câmera do alto. **De perto:** câmera acompanhando uma pessoa.
- **No automático:** funcionária trabalhando sem a câmera nela.
- **Vão:** trecho de prateleira de um produto. **Freguês:** um dos 16 clientes fixos. **De passagem:** os outros.
- **Palmo:** unidade da porta de aço. **Faísca:** acontecimento que o diretor solta. **Corrente:** efeito físico que se espalha pela loja.

---

## 2. Fluxo do jogo e de um dia

```
CAPA -> (arrasta a porta) -> ABRIR -> LOJA -> ULTIMOS -> FECHAR -> RUA -> [REPLAY] -> CAPA do dia seguinte
                                  \-> porta no chão -> FECHOU_CEDO -> RUA -> CAPA do mesmo dia
```

| Estado | Duração | O que acontece |
|---|---|---|
| `CAPA` | livre | Rua ao amanhecer, porta de aço abaixada, luz pela fresta, letreiro MIX DA VILA. Na calçada: a **caderneta** num banquinho (freguesia), a **Lívia** sentada num engradado (chave do modo dela), a **plaquinha** com o dia. Engrenagem discreta no canto. Depois da festa, um **calendário** ao lado da porta abre "Um dia qualquer" |
| `ABRIR` | 8 s | O dedo ergue a porta. A câmera entra passando pela equipe e sobe até a visão geral. Pode ser cortado com um toque |
| `LOJA` | `duracao(n)` | Três marés, com respiro entre elas |
| `ULTIMOS` | até 40 s | Ninguém mais entra; quem está dentro termina. Aos 40 s, quem ainda passeia vai ao caixa |
| `FECHAR` | livre | A alça da porta balança; o dedo puxa até o chão. Se ninguém puxar em 10 s, o Gustavo puxa |
| `RUA` | 8 a 12 s | Avaliação na calçada (seção 13.4) |
| `REPLAY` | 6 s | Só se algo saiu sem pagar: a câmera do poste mostra o gesto. Um toque pula |
| `FECHOU_CEDO` | 6 s | A porta bate no chão, a equipe senta nos engradados, a Rachel ri |

**Horário dentro do jogo:** 7h às 19h, linear na duração. Lê-se no relógio da parede e na luz da rua: manhã dourada e baixa, meio-dia branco, tarde laranja com sombras compridas.

**Pausa:** botão, tecla Esc na visão geral, aba escondida, ligação recebida ou giro do aparelho durante um gesto. A pausa congela a simulação inteira.

---

## 3. Controles

Um polegar faz tudo. A distinção que sustenta o jogo: **toco em gente, o olho vai; toco em coisa pesada, o Gustavo vai; coisa leve responde ao dedo.**

### 3.1 Tabela de gestos

| Onde está a câmera | Gesto | Resultado |
|---|---|---|
| **Visão geral** | Toque em funcionária, posto ou fila dela | Mergulha no posto |
| | Toque num cliente fora de fila | Câmera De perto naquela pessoa |
| | Toque na Lívia | Ela corre até o cliente mais triste (seção 10.6) |
| | Toque em coisa pesada (vão vazio, poça, caixas caídas, cestinha largada, quadro de luz) | O Gustavo entra na fila de tarefas |
| | Toque em coisa leve (porta de geladeira aberta, corrente, porta do forno) | Responde na hora |
| | Arrastar do freezer de sorvetes até um cliente | Dá um picolé |
| | Arrastar a alça da porta para cima, quando ela brilha | Ergue 1 palmo |
| **Mergulho** | Gesto do posto, começando nos 60% de baixo da tela | Trabalha |
| | Arrastar de lado começando nos 40% de cima | **Espiar**: a cabeça vira até 25 graus e volta ao soltar. Enquanto espia, não trabalha |
| | Toque em alguém que aparece ao fundo | Salta direto: funcionária = posto dela, cliente = De perto |
| | Toque no espelho | Visão geral |
| **De perto** | Toque na pessoa | "Posso ajudar?" |
| | Puxar um objeto que aparece no corpo da pessoa (40 px ou mais) | Puxão (seção 9.5) |
| | Arrastar em qualquer outro lugar | Gira em volta da pessoa |
| | Toque no espelho, ou em outro alvo ao fundo | Visão geral, ou salta para o alvo |

### 3.2 Regras de toque
- **Toque x arrasto:** até 220 ms e menos de 12 px é toque. O resto é arrasto ou segurar.
- **Ímã:** o toque procura o alvo mais próximo em 44 px. No empate, vence o mais apertado (menor humor; depois, coisa pedindo cuidado). O alvo é decidido quando o dedo **encosta** e não muda depois.
- **Objeto vence zona:** arrasto que começa em cima de um objeto de trabalho (mortadela, saquinho, latinha, pertence) é do objeto, em qualquer altura da tela. As faixas de 60% e 40% do mergulho só valem para o resto.
- Alvo mínimo de 48 px. O segundo dedo é ignorado. O arrasto é **relativo**: o dedo não precisa estar em cima do objeto.
- **Sem perder toque:** um toque dado durante a viagem da câmera fica guardado (só o último) e vale na chegada.
- `touch-action: none` na área do jogo, `user-select: none`, sem menu de contexto. Toque duplo são dois toques; nunca amplia a página.
- Toda entrada tem resposta visível ou audível em até 100 ms.

### 3.3 Mouse e teclado
Mouse: igual ao toque; roda ou botão direito voltam à visão geral. Teclado:

| Tecla | Ação |
|---|---|
| 1, 2, 3, 4 | Mergulha no caixa 2, caixa 1, padaria, frios (da esquerda para a direita da loja) |
| Espaço | Gesto principal do posto: segurar (pão), passar produto (caixa), "Posso ajudar?" (De perto) |
| Setas | Pão: seta para baixo inclina mais. Frios: esquerda e direita alternadas cortam. De perto: giram. Visão geral: escolhem alvo |
| Enter | Toca no alvo escolhido |
| P | Puxa o objeto visível, no De perto |
| 5 a 0 | No pagamento em dinheiro: 0,50, 1, 2, 5, 10 e 20 |
| Esc | Visão geral. Na visão geral: pausa |
| Tab | Anda pelos botões, como em qualquer página |

---

## 4. A câmera

### 4.1 Situações

| Situação | Entra | Sai | O que faz | O que impede |
|---|---|---|---|---|
| `GERAL` | Começo do dia, espelho, volta automática (dias 1 a 3) | Toque em alvo | Mostra tudo, pequeno. Serve para decidir | Não tem presença: não acalma, não inibe, não trabalha |
| `POSTO` | Toque, tecla ou salto (0,45 s; entre postos, 0,5 s) | Espelho ou salto. Nos dias 1 a 3, também sozinha após 2,5 s sem cliente e sem toque | Trabalho em primeiro plano, corredor ao fundo | Não vê os outros corredores, a não ser espiando |
| `PERTO` | Toque num cliente (0,5 s) | Espelho, salto, ou quando a pessoa sai da loja | Acompanha a pessoa; vê mãos, bolso, bolsa e rosto | Os quatro postos ficam no automático |
| `PORTA` | Abrir e fechar o dia | Fim do gesto | Porta de aço em primeiro plano | |
| `RUA` | Fim do dia | Toque | Dois quadros: da calçada, as janelas do prédio; depois, da rua, a equipe sentada em frente à porta fechada | |
| `CAPA` | Início e entre dias | Arrastar a porta | Da rua, a fachada, com a caderneta, a Lívia e a plaquinha | |
| `LIVIA` | Modo da Lívia (17) | Sozinha | Pão e Caixa usam as câmeras de posto; Levar e Cecilia têm câmera própria (Anexo B) | |
| `POSTE` | Replay | 6 s ou toque | Câmera de segurança: fixa em (5,1; 2,6; 2,8), gira e aproxima até quem escondeu; móveis no caminho em retícula. Imagem dessaturada com horário no canto | |

Voltar à visão geral leva 0,35 s. Posições exatas no Anexo B.

### 4.2 Regras
- **Mergulho inverte a loja de propósito.** Padaria e frios são vistos de trás do balcão, olhando para a **rua** (a parede do fundo não é desenhada por esse lado). Os caixas são vistos da calçada, olhando para o **fundo**. O corredor vira o ponto de fuga.
- **De perto, a câmera chega sempre pelo lado da rua**, a 2,6 m, altura 1,45, mirando 1,05. Nunca escolhe o lado que mostra o volume: isso seria apontar o culpado. Quem quer ver as costas gira.
- **Nada tampa o alvo.** Móvel, porta de aço, pilha ou pessoa entre a câmera e o alvo fica em retícula (35% visível), com transição de 150 ms. A porta de aço meio abaixada também, nas câmeras dos caixas e na visão geral.
- **Gente na visão geral:** em pé, uma pessoa teria menos de 30 px. A figura cresce até 1,5x, só na imagem, ao subir para a visão geral; balões e bufadas têm tamanho mínimo de 28 px.
- Aproxima 5% enquanto o gesto está perto do ponto e recua no fecho. Sem tremor contínuo.
- A câmera **nunca se move sozinha durante um gesto**. A volta automática espera o dedo sair e só existe nos dias 1 a 3: depois disso, ficar num posto vazio só para vigiar o corredor é uma escolha do jogador, e a câmera a respeita.
- **Entre dois clientes** no mesmo posto a câmera fica onde está.
- Tempo lento só no puxão certo: 0,35x por 0,6 s.
- **Câmera calma** (opção, ligada sozinha com `prefers-reduced-motion`): troca com esmaecer de 200 ms, sem aproximar 5%, sem tempo lento.

### 4.3 O espelho
Um espelho convexo de mercadinho, redondo, com 88 px, preso no canto superior direito em `POSTO` e `PERTO`. É ao mesmo tempo o botão de voltar e um resumo do resto da loja.
- **Conteúdo:** textura de 192 px com a planta assada em curva e, por cima, silhuetas das pessoas na cor da roupa, em suas posições. Atualiza 8 vezes por segundo. É uma implementação só, igual em todo aparelho; não renderiza a cena de novo.
- Mostra que há **movimento e fila**, nunca detalhe. Não distingue suspeito.
- Quando há barulho fora do quadro, a borda brilha por 0,6 s do lado de onde veio (par visual do som).

### 4.4 O que cada câmera enxerga (para a simulação)
A simulação roda sem tela, então a visão é por zonas, não por pixels: `C1` a `C4` (corredores, Z de 5,4 a 11,9), `FE` e `FD` (frente à esquerda e à direita de X = 4,6; Z de 0 a 5,4), `T` (fundo, Z acima de 11,9).

| Câmera | Zonas vistas |
|---|---|
| `GERAL` | todas, sem detalhe |
| Caixa 2 | C1, FE |
| Caixa 1 | C2, FE, FD |
| Padaria | C3, T |
| Frios | C4, T |
| Espiando | acrescenta a zona vizinha do lado para onde virou |
| `PERTO` | a zona onde a pessoa está |

---

## 5. Presença, embalo e a loja que canta

### 5.1 Presença
Há **presença** num ponto quando existe, a até 3 m e sem móvel no meio, a câmera em `POSTO` ou `PERTO`, ou alguém da equipe que não esteja com a cabeça virada por um barulho. A distância é medida do ponto de trabalho do posto (Anexo A.1) ou da pessoa acompanhada, nunca da lente, que fica fora da loja. Ver um corredor ao fundo de um mergulho **não** é presença: dá para ver o furto acontecer.

- Na fila do posto onde está a câmera, o humor cai pela metade.
- Quem está tentado esfria (seção 9.2).
- Encarar a mesma pessoa no `PERTO` por mais de 5 s, sem conversar e sem que ela esteja levando algo escondido, incomoda: -1 de humor por segundo.

### 5.2 O ponto

| Resultado | Embalo | Humor do cliente | Vale como carinho? |
|---|---|---|---|
| **Cravou** | +16 s | +12 | sim |
| **Bom** | +9 s | +6 | não |
| **Passou** | -6 s | 0 | não |

Se a funcionária já tinha feito mais da metade do serviço quando você chegou, o melhor resultado possível é Bom. Se você sai no meio, ela termina no automático, do ponto onde parou.

### 5.3 Embalo
Cada posto guarda `embalo` em segundos, de 0 a 36. Com a câmera no posto, não cai. Fora dele, cai 1 por segundo.

| Nível | Segundos | Velocidade no automático | Corpo | Luz do trilho sobre o posto | Som |
|---|---|---|---|---|---|
| 0 | 0 | 1,0 | postura normal | branco neutro | mudo |
| 1 | 0 a 12 | 1,3 | ombros soltos, move no compasso | levemente quente | instrumento entra baixo |
| 2 | 12 a 24 | 1,6 | gesto cheio | quente | instrumento inteiro |
| 3 | 24 a 36 | 1,9 | floreio próprio a cada serviço | dourado | instrumento com variação |

Floreios: a Rachel gira o saquinho por trás das costas; a Tatiane faz a fatia cair em leque; a Vitoria passa produto sem olhar, entediada de tão boa; a Kethelyn passa dançando.

**Aviso de queda:** nos últimos 3 s, o instrumento do posto perde o compasso e a luz pisca uma vez para o branco. Nada além disso.

### 5.4 Correria Gostosa (a loja canta)
- **Gatilho:** padaria, frios (a partir do dia 3) e pelo menos um caixa no nível 1 ou mais, ao mesmo tempo, por 2 s.
- **Efeito por 8 s:** todos os postos trabalham na velocidade 1,9; nenhum embalo cai; o humor de todos sobe 1,25 por segundo.
- **Cena:** a música abre inteira, os clientes balançam a cabeça, a Kethelyn dança e a Vitoria bate o pé com cara de quem foi obrigada.
- **Intervalo:** 50 s até poder acontecer de novo.
- Não é botão nem poder. É o estado que se persegue.

---

## 6. Os postos

Cada posto tem **um** gesto contínuo. Regra de qualidade: o objeto se mexe junto com o dedo, o material muda a sensação, há uma beirada (mais rápido = mais arriscado) e um fecho que diz "ficou bom".

Estados comuns a todo posto: `LIVRE` → `CHEGOU` (cliente na frente, 0,4 s para mostrar o pedido) → `AUTO` ou `NA_MAO` → `FECHO` (0,35 s) → `LIVRE`. Entrar com a câmera troca `AUTO` por `NA_MAO` no primeiro toque de trabalho; sair, ou ficar 1,5 s sem tocar com serviço pela metade, devolve a `AUTO` com o progresso mantido.

### 6.1 Padaria, com a Rachel: soltar na hora
**Cena.** Uma **assadeira** com até 12 pães fica apoiada e inclinável no balcão, com a boca do saquinho embaixo. Embaixo do balcão, à vista da câmera, há lugar para **2 assadeiras de reserva**: trocar a vazia por uma delas leva 0,7 s, sozinha, mesmo no meio do gesto. O **carrinho**, a uns 3 m dali, guarda até 5 assadeiras (60 pães): é o estoque, e o buraco aparece quando ela tira uma. Sem cliente e com lugar embaixo, a Rachel anda até o carrinho e traz até 2 (`BUSCA_ASSADEIRA`, 4,5 s); se a reserva acabar no meio de um serviço, faz essa mesma viagem na hora. Pão nenhum aparece do nada.

**Pedido.** Balão com o número e um pão. De 2 a 12 (distribuição: 2 a 4, 35%; 5 a 8, 45%; 9 a 12, 20%). R$ 1 cada.

**Gesto.** Segurar inclina a assadeira e os pães rolam a 4 por segundo. **Puxar para baixo sem soltar inclina mais**: até 12 por segundo com 90 px. Soltar endireita, mas **pão que já passou da borda cai**. Cada pão entra com um estalo uma nota acima, e a cada 5 há um acorde: dá para contar de ouvido e pela barriga do saquinho.
- **Material:** pão de fornada recente (menos de 30 s) rola 25% mais rápido; os 4 últimos da assadeira vêm aos soquinhos.
- **Beirada:** puxar tudo e aliviar no fim.
- **Fecho:** 0,25 s sem cair pão e com o número atingido, o saquinho gira, fecha e vai para a mão do cliente. Ninguém precisa tocar em "entregar".

| Resultado | Efeito |
|---|---|
| Exato | **Cravou** |
| 1 a mais | "Leva um de brinde!" **Bom**. O pão a mais não é cobrado |
| 2 ou mais a mais | A Rachel devolve o excesso, 1,5 s. **Passou** |
| A menos | O saquinho continua aberto: é só segurar de novo. Sem punição |

**Saquinhos prontos.** Sem cliente na frente, o gesto enche um saquinho avulso. Ao soltar, a Rachel escreve o número com caneta e põe no apoio (3 lugares; 4 com o presente do Seu Antenor). Quando alguém pede um número que está no apoio, a Rachel olha para o saquinho: **tocar nele** entrega em 0,6 s e vale **Cravou**. Preparar não dá embalo. No automático ela também usa o que está pronto (2 s). É aqui que reconhecer quem vem entrando vira velocidade.

**"O de sempre."** Ver 14.3.

**No automático:** 12 s por cliente. A cada 3 clientes com humor de 60 ou mais ela conversa 3 s a mais e dá +4 de humor.

**Falta pão:** com o carrinho vazio, o cliente espera o forno se faltarem menos de 12 s; senão a Rachel abre os braços, ele risca o pão da lista (-10) e segue para o próximo item. Não é fim de jogo.

**Forno (com o Gustavo).** `VAZIO` → `CARREGANDO` (3 s) → `ASSANDO` (25 s, **só avança com o Gustavo lá dentro**) → `DOURADO` (6 s) → `MORENO` → `ENTREGA` (o Gustavo leva 3 assadeiras ao carrinho, 4 s).
- Ele começa sozinho quando o carrinho tem 30 pães ou menos. Tocar na porta do forno com ele vazio e o carrinho em 48 ou menos começa antes.
- **Tocar na porta no `DOURADO`** é a fornada dourada: solta o **cheiro** (11.2). Sem toque, passa a `MORENO` e o Gustavo tira sozinho após 4 s: o pão vende igual, sem cheiro.
- Com o Gustavo fora, o forno **congela na fase em que está**, inclusive no dourado. Assadeira que não cabe no carrinho espera no forno, que só volta a `VAZIO` quando entregar todas.
- Tocar durante o `ASSANDO`: vaporzinho e um "ainda não" sonoro. Sem punição.
- Aviso do dourado: campainha de forno, luz dourada escorrendo no piso em frente à porta e fio de vapor. Aparece na visão geral e no espelho (borda).

### 6.2 Frios, com a Tatiane: a mão leve
**Pedido.** 100, 150, 200, 250 ou 300 g. A balança tem ponteiro e uma marca vermelha no peso pedido. R$ 6 por 100 g, arredondado para o real.

**Gesto.** Vaivém de lado. Cada passada corta uma fatia, e **o tamanho da passada é o tamanho da fatia**: passada inteira (45% da largura da tela ou mais, mínimo de 140 px) corta 24 g; passada curta corta até 8 g. Vai-se de passada larga no começo e de lasquinha no fim.
- **Fio contínuo:** 4 passadas ou mais com intervalo parecido (variação de até 20%) e a máquina canta; as fatias caem em leque. Dá +3 de humor.
- **Beirada:** menos de 0,30 s por passada, a lâmina engasga e trava 1,2 s.
- **Fecho:** 0,7 s sem cortar, com o ponteiro na faixa: ela dobra o papel e entrega.

| Resultado | Efeito |
|---|---|
| Até 8 g de diferença | **Cravou** |
| 9 a 30 g a mais | "Passou um pouquinho, pode ser?" Humor 45 ou mais: aceita e **paga a mais**, **Bom**. Menos de 45: ela tira a fatia (1,5 s), **Bom** |
| Mais de 30 g a mais | Tira o excesso, 2 s, **Passou** |
| A menos | Continua cortando |

**A peça.** Rende 800 g. No fim, o som fica oco e o corte cai para 8 g por passada. **Puxar uma mortadela pendurada para baixo** troca a peça em 0,8 s; no automático a Tatiane troca em 3 s. São 6 penduradas, e sobra para o dia.

**No automático:** 17 s, peso sempre certo. Lenta e perfeita: é o posto que mais ganha com a sua mão. A fila de frios com 4 pessoas **entra no corredor do café e tapa a vista** justamente do lugar mais tentador da loja.

### 6.3 Caixas, com a Vitoria e a Kethelyn: a frase
**Cena.** Os produtos que a pessoa realmente pegou, na esteira, mais pão e frios. O cliente do outro lado.

**Gesto.** Passar cada produto pelo leitor com um traço de lado, para qualquer lado. O produto anda junto com o dedo, onde quer que o dedo comece; conta o tempo dos 120 px de percurso em que o produto está sobre o leitor:

| Tempo no leitor | Efeito |
|---|---|
| Menos de 60 ms | Não lê; o produto volta, 0,4 s. É uma falha |
| 60 a 400 ms | Bip |
| Mais de 400 ms | Lê, mas quebra a frase |

- **Frase:** bipes com até 0,8 s entre um e outro emendam uma melodia, que cresce com a compra e fecha com a gaveta.
- **Material:** lata desliza; garrafa grande e arroz chegam 120 ms atrasados em relação ao dedo; **ovo** quebra se passar em menos de 140 ms (falha, R$ 12 de perda, 2 s limpando); salgadinho escapa e faz barulho.
- **Beirada:** passar rápido sem perder leitura e sem quebrar ovo.

**Pagamento.** 65% cartão ou Pix: sozinho, 0,8 s, com o plim. 35% em dinheiro (a partir do dia 4): o visor mostra **quanto falta de troco**; tocar nas notas e moedas da gaveta até zerar. O sorteio garante que sempre dá com **no máximo 3 peças**. Zerou, a gaveta bate e a compra fecha.
- Peça que passaria do valor volta sozinha em 0,5 s. É uma falha.
- **Balinha de troco** (a partir do dia 9): faltando R$ 1 ou menos, tocar no pote de balas fecha a conta. Humor 60 ou mais: a pessoa ri. Abaixo: aceita, com -3.
- Centavos (só ,50) a partir do dia 13.

| Resultado | Condição |
|---|---|
| **Cravou** | Nenhuma falha e a frase inteira emendada |
| **Bom** | Uma falha, ou frase quebrada |
| **Passou** | Duas falhas ou mais |

**No automático:** 6 s mais 2 s por item. **Vitoria:** tempo x 0,87 e -3 de humor em cada cliente. **Kethelyn:** tempo x 1,10 e +4.

**Fluxo.** Quem chega escolhe a fila com menor espera estimada. Se a diferença passar de 2 pessoas, o último da fila maior troca, e a Vitoria anuncia: "Próximo...".

**Caixa 2.** Fechado pela **corrente zebrada**. Abre quando há 3 pessoas na fila da Vitoria, ou quando o jogador **toca na corrente** ou mergulha nele (a partir do dia 5). A Kethelyn larga tudo, solta o gancho (2 s) e atende. Fecha após 12 s vazio.

---

## 7. De perto: "Posso ajudar?"

É a frase que toda loja usa tanto para acolher quanto para avisar que está vendo. Um toque só, e a resposta conta quem é a pessoa. Quem fala é a funcionária livre mais próxima; se não há, a voz vem do balcão. Uma vez a cada 10 s por pessoa.

| Situação da pessoa | O que acontece |
|---|---|
| **Perdida** (`PROCURA`) | "Ah, no outro corredor!" +12 de humor, conta como carinho, vai direto ao produto |
| **Comprando, tranquila** | "Só olhando, obrigada." 0 |
| **Com pressa** (jeito direto) | "Não precisa." -4 |
| **Em `CONVERSA`** | A conversa termina e o corredor abre. -2 em cada |
| **Freguês com mágoa** | Reparo: apaga a mágoa (14.4) |
| **Começando a esconder** | Disfarça e devolve à prateleira |
| **Já escondeu** | Depende do motivo: ver 9.4 |

Só olhar, sem tocar na pessoa, nunca acusa nem ofende (fora os 5 s de encarada).

---

## 8. Clientes

### 8.1 Dados de uma pessoa

```
pessoa {
  id, fregues|null, aparencia (rng.aparencia), jeito, lista[1..4], humor 0..100,
  carinhos, cestinha[], mao|null, pertences[0..2], levando|null,
  motivo|null, tentacao, limite,          // secreto (rng.furto)
  lembra { vaziou[], filaDesistida[], vistoPelaCamera s, viuFurto id, ajudadoPor },
  estado, alvo, rota, vaga
}
```

### 8.2 Jeitos

| Jeito | Parte | Passo | Itens | Impaciência (`k`) | Hábito |
|---|---|---|---|---|---|
| Direto | 28% | 1,6 m/s | 1 a 2 | 1,35 | Item único vai na mão; detesta conversa |
| Comum | 37% | 1,25 m/s | 2 a 3 | 1,0 | Cestinha |
| Pesquisador | 20% | 1,0 m/s | 1 a 3 | 0,85 | Pega, compara e devolve 1 ou 2 antes de decidir |
| Passeador | 15% | 0,9 m/s | 1 a 3 | 0,7 | Para e conversa; muda de ideia |

A lista soma, aos itens de prateleira acima, pão (55%) e frios (30%, do dia 3 em diante), em ordem sorteada. Um freguês usa o próprio jeito e, em 70% das visitas, o próprio costume. **O que ainda não estreou não entra em lista nem em costume** (frios antes do dia 3, ovos antes do 6): vira pão.

### 8.3 Estados e transições

| Estado | O que faz | Sai para |
|---|---|---|
| `CHEGA` | Vem andando pela calçada, de um dos lados | `ENTRA`; se a loja está cheia, espia e espera até 8 s, depois segue rua |
| `ENTRA` | Passa pela porta em X de 5,8 a 8; pega cestinha na pilha se vai levar 2 itens ou mais | `DECIDE` |
| `DECIDE` | 0,2 s; escolhe o próximo desejo (8.4) | `ANDA`, ou `FILA(caixa)` se a lista acabou e tem algo, `SAI_NEUTRO` se a lista já nasceu vazia, ou `DESISTE` se tinha lista e não achou nada |
| `ANDA` | Segue o grafo até a vaga | `EXAMINA`, `FILA`, `PROCURA`, `CONVERSA` |
| `EXAMINA` | 1 a 2,5 s olhando a prateleira; pesquisador compara | `PEGA`, `RONDA`, ou risca o item se o vão está vazio (-10) |
| `PEGA` | 1,1 s; mão sai com o produto e põe na cestinha, ou segura | `DECIDE`; ou `ESCONDE` (9.3) |
| `DEVOLVE` | 0,9 s; volta o produto ao vão | `DECIDE` |
| `RONDA` | Fica no vão pegando e largando produtos, até 15 s. Fazem isso as mãos-leves hesitantes e espertas **e também** 25% dos pesquisadores e passeadores inocentes, para não virar marca | Limite de tentação estourado → `ESCONDE`; 15 s sem ocasião → compra normal, `DECIDE` |
| `PROCURA` | 12% dos itens (do dia 1): para, cabeça de um lado para o outro; -1 de humor/s | Ajuda → `ANDA`. Após 14 s: desiste do item (-10) → `DECIDE` |
| `CONVERSA` | Dois se viram um para o outro, 5 a 9 s; ocupam a passagem; o humor não cai | `DECIDE` |
| `FILA(posto)` | Avança pelas vagas do Anexo A; humor cai | `ATENDIDO`; `DESISTE`; ou troca de plano se ainda não está entre os 2 primeiros e a fila tem 4 ou mais (50%, uma vez) |
| `ATENDIDO` | Na frente; humor cai a 30% do normal | `DECIDE`, ou `SAI_BEM` no caixa |
| `SAI_BEM` | Deixa a cestinha no apoio do caixa, leva a sacola, sai pela frente | `FORA` |
| `SAI_NEUTRO` | Veio só olhar ou se abrigar: passeia por 1 ou 2 vãos, 10 a 20 s, e sai | `FORA` |
| `DESISTE` | Humor 15 ou menos: bufa, larga a cestinha **onde está** e vai embora | `FORA` como chateado |
| `OFENDIDO` | Foi puxado à toa: larga as compras no chão, 1,5 s, sai | `FORA` como chateado |
| `DISFARCA`, `FOGE`, `PEGO`, `PAGA_PEGO` | Ver 9 | |
| `FORA` | Anda pela calçada até sumir do quadro | remove |

**Camadas por cima de qualquer estado:** cabeça (`olharPara`, com prioridade: barulho > furto visto > quem fala com ela > produto > caminho), postura (humor) e fala.

### 8.4 Decisão
A cada item resolvido (e de novo a cada 2 s em `ANDA`), entre os desejos que faltam:

```
nota = vontade / (1 + 0.12*distancia + 0.25*pessoasNaFila) ; vontade: costume 1.5, pão com cheiro 1.6, resto 1.0
```

Escolhe por sorteio proporcional à nota ao quadrado (`rng.decisao`). Consequências naturais: fila de pão enorme manda gente aos frios antes; o cheiro muda planos.

**Conversa:** dois clientes parados ou se cruzando a menos de 1,2 m, um deles passeador, ambos com humor de 45 ou mais, 35% de chance, no máximo 1 conversa por corredor. Fregueses conhecidos entre si (Anexo A.4): 80%.

**Compra por impulso:** quem passa 4 s na fila do caixa 1 ao lado do freezer compra um picolé em 15% dos casos.

### 8.5 Humor
Começa em 68, mais ou menos 7, mais 4 por nível de janela (0 a 3, ver 14.1).

| Acontecimento | Efeito |
|---|---|
| Esperar em fila | `-espera(n) * k` por segundo; metade com a câmera no posto; 30% sendo atendido |
| Cravou / Bom / Passou | +12 / +6 / 0 |
| Atendida no automático | +4 (padaria e frios), -3 (Vitoria), +4 (Kethelyn) |
| Vão vazio, item desistido | -10 |
| "Posso ajudar?" em quem estava perdido | +12 |
| Picolé | +15 |
| Abraço da Lívia | +15 |
| Cheiro de pão | +8, uma vez |
| Escorregar | -8 |
| Desviar de passagem fechada | -3 |
| Ver alguém ser acusado à toa, a até 4 m | -10 |
| Correria Gostosa | +1,25 por segundo |

**Contágio:** a cada segundo, o humor de cada pessoa anda 4% em direção à média dos vizinhos a até 1,8 m. Quem sai encantado dá +3 aos vizinhos; quem sai chateado, -5. Humor de crianças e da equipe não entra na média.

**Como se vê (nunca há barra):**

| Humor | Corpo |
|---|---|
| 75 a 100 | Passo leve, sorri para quem atende |
| 50 a 74 | Neutro |
| 35 a 49 | Troca o pé de apoio, olha o relógio |
| 16 a 34 | Cruza o braço, bufa (nuvenzinha visível da visão geral, uma a cada 4 s), vira o corpo para a porta |
| 15 ou menos | Desiste |

### 8.6 Como cada pessoa saiu

| Saída | Condição | Porta | Janela (freguês) |
|---|---|---|---|
| **Encantado** | Recebeu ao menos um carinho (Cravou, ajuda, picolé ou abraço) e sai com humor de 50 ou mais | conta para erguer | +1 |
| **Contente** | Pagou | conta para erguer | 0 |
| **Neutro** | Lista vazia desde o começo, ou largou o que escondia e saiu | nada | 0 |
| **Chateado** | Desistiu, ofendeu-se, ou tinha lista e não achou nada | desce 1 | -1 (acusado à toa: -2) |
| **Sem pagar** | Saiu com algo escondido | desce 1 | 0 |

### 8.7 Movimento
- Grafo com nós nas pontas dos corredores e nas vagas do Anexo A. Cada vaga é reservada por uma pessoa. Corredor comporta duas pessoas lado a lado; a terceira espera ou desvia.
- Raio de cada um: 0,28 m. Desvio local simples entre quem se cruza; **ninguém atravessa ninguém nem móvel**.
- Passagem fechada por mais de 2 s (caixas, conversa, poça com fila): refaz a rota.
- Todos entram e saem andando pela rua. Ninguém surge nem some em cena.
- **Cestinhas:** a pilha da entrada começa com 36. Quem paga deixa a sua no apoio do caixa. Cestinha nunca passa de Z = 0. Largada no chão, fica lá até o Gustavo recolher.

### 8.8 Memória na visita
- `vaziou`: não volta ao vão que viu vazio, a menos que o veja reposto.
- `filaDesistida`: não volta àquela fila antes de ela cair para 2.
- `ajudadoPor`: ao cruzar com essa funcionária, acena.
- `viuFurto`: quem viu alguém esconder fica olhando para a pessoa por 2 s. É pista para o jogador, não alerta.

A memória entre dias é da freguesia (14.4).

---

## 9. Furto

Não existe personagem ladrão. Existe **ocasião**. O furto nasce do estado da loja, e uma loja bem cuidada pode passar o dia sem nenhum.

### 9.1 Quem
A cada dia, `maosLeves(n)` das visitas recebem em segredo um motivo. O sorteio usa `rng.furto`, separado de `rng.aparencia`, e não consulta aparência, idade, roupa, jeito, nem se é freguês. Um teste automático confere (seção 21).

| Motivo | Parte | Como age |
|---|---|---|
| **Distraído** | 30% | Guarda sem perceber, no meio de um celular ou conversa. Não olha em volta, anda normal. Não precisa de ocasião |
| **Hesitante** | 30% | Pega, devolve, pega de novo. Olha para gente, não para produto |
| **Esperto** | 40% (só do dia 16; antes, metade para cada um dos outros) | Espera barulho ou corredor sem ninguém. Rápido, passo apertado |

### 9.2 Tentação (hesitante e esperto)
Só conta em `EXAMINA`, `PEGA` e `RONDA`, num vão com produto que cabe na roupa (Anexo A.2). Quem recebe um motivo tem sempre ao menos um produto desses na lista. O total não zera entre um vão e outro.

| Condição | Tentação |
|---|---|
| Sem presença (5.1) | +1 por segundo |
| Barulho a até 8 m | +3 |
| No apagão | soma em dobro |
| Com presença | -2 por segundo |

Limite pessoal: hesitante de 8 a 14; esperto de 5 a 9. Passou do limite e a carga do diretor permite (12.3): `ESCONDE`. O **distraído** não usa tentação: em cada `PEGA` de produto que cabe na roupa, 60% de chance de guardar sem perceber. Ninguém esconde mais de um produto por visita.

**Garantia dos dias de aprender (2 a 6):** se até 60% do dia não houve caso, o diretor escolhe uma mão-leve no corredor do posto que o jogador mais usou e zera o limite dela. Do dia 7 em diante não há garantia.

### 9.3 O gesto e a pista
`PEGA` → `ESCONDE` (dura `gesto(n)`; olha para os lados antes, exceto o distraído) → `DISFARCA` → porta. Se a câmera chega em `PERTO` nos primeiros 40% do gesto, a pessoa devolve o produto.

**Onde esconde:** cintura da frente, cintura de trás, bolso ou bolsa, sorteado com `rng.furto` entre o que a pessoa tem.

**A pista física: a etiqueta amarela.** Todo produto da loja tem uma etiqueta amarela de preço. **Pertence de cliente não tem.** O produto escondido é o objeto de verdade, com a fração `pista(n)` para fora da roupa, e a cada dois passos (cerca de 1,1 s) a roupa sobe e mostra a etiqueta por `janela(n)`. Depois de pago, o produto sai na sacola do Mix. O jogo nunca explica isso; a pessoa descobre.

**Outros sinais, nenhum deles prova:**
- O produto saiu da prateleira e não foi para a cestinha.
- Não passa no caixa, ou paga só o resto (60% dos casos em que há mais itens).
- Aperta o passo em direção à porta: de 1,3 a 2,3 m/s conforme o dia.
- Funcionária livre com vista a até 5 m vira a cabeça e arregala os olhos por 2 s (100% nos dias 2 a 5; 60% depois). Clientes e a Lívia também olham.

**Regra de justiça:** entre o fim do gesto e a porta há **no mínimo 7 s** (se o caminho é curto, a pessoa disfarça olhando outra prateleira). O trajeto sempre cruza a frente da loja. A pista nunca some. Nunca há seta, brilho nem som apontando o culpado.

**Inocentes parecidos** guardam ou ajeitam pertences com os mesmos gestos, bolsos e bolsas: celular (dia 6), carteira (9), garrafinha (13), chaveiro e sacola de pano dobrada (17).

### 9.4 "Posso ajudar?" para quem já escondeu

| Motivo | Resposta |
|---|---|
| Distraído | "Ih, guardei sem ver!" Põe na cestinha e vai pagar. Sempre |
| Hesitante, humor 50 ou mais | Fica vermelho e devolve à prateleira. Se é freguês, vínculo +1 |
| Hesitante, humor abaixo de 50 | "Não, nada." Desvia o olhar e segue para a porta |
| Esperto | "Só olhando..." e aperta o passo 20% |

A gentileza é segura e às vezes resolve; também revela. Cuidar bem da loja (humor alto) faz a gentileza funcionar mais.

### 9.5 O puxão
De perto, **puxar com o dedo o objeto que aparece no corpo**. O dedo tem de **começar no objeto** (ímã de 28 px) e arrastar 40 px para fora; começando em outro lugar, o arrasto só gira a câmera. Vale para qualquer pertence visível: é isso que torna o gesto um compromisso.

| Caso | Resultado |
|---|---|
| Produto da loja, com a etiqueta à mostra | Sai limpo. Tempo lento de 0,6 s, `PEGO`: a pessoa congela 5 s com a mão na testa |
| Produto da loja, fora da hora | Escapa da mão. A pessoa corre a 3 m/s (`FOGE`). Dá para tentar **mais uma vez**, em qualquer momento antes da porta |
| Pertence de inocente | Sai um celular, uma garrafinha. `OFENDIDO`: larga as compras, porta desce 1, vizinhos veem |

Nos dias 2 a 5 qualquer puxão no produto escondido vale, sem hora certa.

**A chegada do Gustavo.** Com o puxão certo, ele sai correndo do fundo (4,5 m/s), esbaforido.
- Chegou nos 5 s (do forno à frente da loja são cerca de 4): a pessoa "lembra" que esqueceu e vai para a **fila do caixa**, paga, encarada pela Vitoria. O humor dela congela em 50 até sair. Conta como contente.
- Estava ocupado e não chegou: a pessoa põe o produto no chão e vai embora. Não houve prejuízo nem venda; a porta não se mexe.

**A Vitoria.** Quem passa a até 2,5 m do caixa 1 com algo escondido, com ela sem cliente na frente, leva uma encarada. Distraído e hesitante deixam o produto no balcão e saem; conta como neutro. O esperto passa longe, por X acima de 6.

### 9.6 Escapou
A porta desce 1 palmo quando a pessoa cruza Z = 0. O jogo não acusa quem foi. No fim do dia, o replay do poste mostra o gesto. Guarda-se, para isso, a cena de cada `ESCONDE`: posição e estado de animação de todos, 6 s a 10 Hz.

**Tom:** vergonha engraçada. Sem polícia, algema, gritaria, humilhação nem motivo triste. Criança nunca furta.

### 9.7 Escada de dificuldade

| Dias | Mãos-leves | Gesto | Pista (fração visível) | Janela da etiqueta | Passo de saída |
|---|---|---|---|---|---|
| 1 | 0 | | | | |
| 2 a 5 | 1 | 2,5 s | 0,90 | sempre | 1,3 m/s |
| 6 a 9 | 1 a 2 | 2,0 s | 0,75 | 0,45 s | 1,5 |
| 10 a 15 | 1 a 2 | 1,7 s | 0,60 | 0,40 s | 1,8 |
| 16 a 20 | 1 a 3 | 1,4 s | 0,50 | 0,35 s | 2,1 |
| 21 em diante | 1 a 3 | 1,2 s | 0,40 | 0,30 s | 2,3 |

---

## 10. Equipe

Ninguém é barra de energia. O jeito de cada uma é regra de jogo e se lê no corpo. Entre serviços, todas fazem algo com sentido: arrumar, limpar, olhar quem chega. Nada de gesto em repetição curta.

### 10.1 Rachel
`LIVRE`, `AUTO`, `NA_MAO`, `CONVERSA`, `TROCA_ASSADEIRA`, `BUSCA_ASSADEIRA`. Sempre alegre. Livre, arruma os pães na vitrine e acena para quem entra. Conhece todo mundo: mostra com os dedos o número do "de sempre" se a câmera estiver nela por 2,5 s. Quando o dia fecha cedo, é ela quem ri e levanta os outros.

### 10.2 Tatiane
`LIVRE`, `AUTO`, `NA_MAO`, `TROCA_PECA`. Nos dias 1 e 2 ela está lá, limpando a máquina, mas ninguém pede frios. Vaidosa e exata: livre, retoca o batom no reflexo da balança e alinha as mortadelas. Vê quase tudo do corredor 4: é a que mais vira a cabeça.

### 10.3 Vitoria
`LIVRE`, `AUTO`, `NA_MAO`, `ENCARA`. **Nunca fica feliz.** O humor dela muda por causa, não por sorteio:

| Humor | Entra quando | Efeito no trabalho |
|---|---|---|
| **Emburrada** | Padrão | Nenhum |
| **Entediada** | 15 s sem cliente | Lixa a unha; o próximo atendimento demora 10% a mais |
| **Impaciente** | Fila de 4 ou mais | 15% mais rápida; tira 5 de humor em vez de 3 |
| **Irritada** | Por 20 s, após alguém sair chateado ou a Kethelyn dançar com 3 na fila dela | A encarada pega mesmo com cliente na frente |
| **Cansada** | Depois de 60% do dia, se não bebeu nada | 15% mais lenta. **Tocar na latinha** do balcão: ela bebe (1,5 s) e volta à emburrada. Uma por dia |

No embalo ela apenas fica menos contrariada. **A piada:** em dia redondo, na cena da calçada, o canto da boca dela treme por meio segundo; ela percebe a câmera e fecha a cara.

### 10.4 Kethelyn
`FECHADA` → `ABRINDO` (2 s) → `AUTO` ou `NA_MAO` → `ESPERANDO` → `FECHANDO`. Fechada, alterna por vontade: celular (10 a 16 s), espanar a ponta da gôndola A (8 s, e ali ela é presença), dançar (6 s, se houver música em algum posto), cara neutra olhando para o nada. Chegou cliente no caixa dela, larga tudo na hora. **A dupla:** quando a Vitoria está impaciente e ela aberta, a Vitoria puxa clientes para si sem ninguém pedir, bufando.

### 10.5 Gustavo: um corpo só
Estados: `DENTRO` (forno avança) → `CORRE` → `FAZ` → `VOLTA`. Corre a 4,5 m/s, faz **uma coisa por vez** e guarda até **2 tarefas** na fila (joinha ao aceitar; balança a cabeça se está cheio).

| Tarefa | Tempo no lugar | Observação |
|---|---|---|
| Repor um vão | 5 s | Traz 1 caixa ou engradado do estoque visível |
| Secar poça | 4 s | |
| Levantar caixas ou recolher cestinha largada | 4 s | Devolve os produtos aos vãos |
| Religar a luz | 3 s | Quadro em X 0, Z 0,9 |
| Puxão certo | até a pessoa ir para a fila | Passa na frente da fila de tarefas; se está com caixa nos braços, termina antes |

**Sozinho**, só com o forno vazio e sem tarefas, ele repõe um vão zerado há mais de 25 s. Tirá-lo do forno na hora errada custa pão dali a pouco: esse é o preço de cada chamada.

### 10.6 Lívia e Cecilia
Entram correndo da rua nos dias em que a faísca delas sai (do 7 em diante) e ficam de 40 a 60 s. Não recebem ordens; seguem vontades, com rota pelo grafo como todo mundo: `CORRE` (gargalhada = barulho, no máximo uma a cada 12 s), `SORVETE` (a Lívia pega um picolé; em 40% das vezes pinga e faz poça), `SOBE` (na pilha de caixas, se tiver 4 ou mais; após 4 s, caem), `PEGA_PAO` (a Cecilia ganha um pãozinho da Rachel), `ABRACA`, `APONTA`, `VAI_EMBORA`.
- **Tocar na Lívia:** ela corre até o cliente de menor humor e dá um abraço (+15). Intervalo de 30 s.
- **`APONTA`:** se está a até 3 m e vê alguém guardar algo no corpo, em 35% das vezes para e aponta por 1,5 s: "Guardou uma coisa ali!". É sempre verdade, mas vale igual para celular e carteira, e acontece no máximo uma vez por visita dela: é uma criança fofoqueira, não um radar.

São alegria e risco no mesmo pacote. Ficam na conta de carga do diretor.

---

## 11. O ambiente trabalha

### 11.1 Tabela de interações

| Objeto | Gesto | Quem age | Efeito | Muda de aparência |
|---|---|---|---|---|
| **Porta de aço** | Arrastar | Dedo | Abre e fecha o dia; ergue 1 palmo | Altura = situação do dia |
| **Assadeira e carrinho de pães** | Segurar, puxar | Rachel | Serve; estoque | Assadeiras somem uma a uma |
| **Porta do forno** | Toque | Gustavo | Começa ou tira a fornada | Luz, vapor |
| **Saquinhos prontos** | Toque | Rachel | Entrega na hora | Número à caneta |
| **Máquina, balança** | Vaivém | Tatiane | Serve | Ponteiro, leque de fatias |
| **Mortadelas penduradas** | Puxar | Tatiane | Troca a peça | Uma a menos no varal |
| **Leitor, gaveta, pote de balas** | Traço, toque | Caixa | Cobra | Pote esvazia |
| **Monitores dos caixas** | nenhum | | Mostram a venda do dia; é o único placar | Número |
| **Corrente zebrada** | Toque | Kethelyn | Abre o caixa 2 | Solta e pendurada |
| **Latinha da Vitoria** | Toque, no caixa 1 | Vitoria | Cura o cansaço | Vazia e amassada |
| **Freezer de sorvetes** (do dia 7) | Arrastar até alguém | Dedo | Picolé: +15 e carinho. 4 por dia para dar, R$ 4 de custo; os vendidos e o da Lívia não descontam desses 4 | Buracos na grade |
| **Portas das geladeiras** | Toque na que ficou aberta | Dedo | Fecha com um baque | Embaça em 6 s; pinga em 15 s |
| **Engradados vermelhos** (10) | Toque no vão vazio de bebida | Gustavo | Reposição de bebidas | Um a menos em cima |
| **Caixas sobre a gôndola A** (6) | Toque no vão vazio | Gustavo | Reposição do resto | Uma a menos |
| **Pilha de caixas da direita** (2; +4 com o entregador) | Toque, se caiu | Gustavo | É usada antes das caixas da gôndola; cai com esbarrão se tiver 4 ou mais | Encolhe, tomba |
| **Vãos de prateleira** (8 unidades) | Toque, se vazio | Gustavo | Repõe | Esvazia unidade por unidade |
| **Quadro de luz** | Toque, no apagão | Gustavo | Religa | Chave caída |
| **Trilhos de LED** | nenhum | | Mostram o embalo de cada posto; piscam antes do apagão | Cor |
| **Espelho convexo** | Toque | Olho | Visão geral | Silhuetas |
| **Câmera do poste** | nenhum | | Replay do fim do dia | Luzinha acesa |
| **Janelas da rua** | nenhum | | Vínculo de cada freguês | Acesas, com gente |

Todo o resto (balança, luminária, placas) é cenário parado. **Nada se mexe sem causa.** É assim que se evita a poluição de que o dono reclamou.

### 11.2 As quatro correntes
São efeitos físicos que se espalham e encadeiam sozinhos.

**Cheiro.** Nasce da fornada dourada. Por 25 s, raio de 6 m a partir da padaria: +8 de humor (uma vez por pessoa); 40% de quem não tinha pão na lista acrescenta 4, 5 ou 6 pães (no máximo 4 pessoas); as 2 próximas chegadas se adiantam. *O acerto cria a próxima fila.*

**Barulho.** Vira as cabeças no raio por 2 s, inclusive as da equipe, que deixam de ser presença nesse tempo.

| Fonte | Raio |
|---|---|
| Caixas caindo, puxão | 6 m |
| Ônibus | 5 m a partir da porta |
| Escorregão, gargalhada | 4 m |
| Geladeira batendo, cestinha largada, ovo quebrado | 3 m |

**Chão.** Poça (geladeira aberta 15 s, picolé, chuva na entrada), caixas caídas, cestinha largada, conversa, fila comprida. Estreita ou fecha a passagem. Quem cruza uma poça a mais de 1,4 m/s tem 35% de chance de escorregar: se equilibra, deixa cair um item, faz barulho. Ninguém se machuca. No máximo 3 poças.

**Luz.** A partir do dia 8. `carga = 45 + 30 (forno assando) + 12 (dia quente) + 8 por geladeira aberta`. Cada cliente que pega bebida deixa a porta aberta em 20% das vezes (35% no dia quente); outra pessoa que passa fecha em 30%.
- Acima de 100 por 2 s: as lâmpadas piscam por 8 s. Fechar uma porta, ou o forno terminar, resolve.
- Ninguém agiu: **apagão**. Leitor só aceita dinheiro, máquina de frios para (a Tatiane espera), trilhos apagados, tentação em dobro. A Kethelyn ilumina com o celular. Dura até o Gustavo religar, por toque no quadro; sem toque, ele vai sozinho após 6 s.

---

## 12. Diretor do dia

O diretor controla **só** quem entra, quando, o ar do dia e as faíscas. Nunca dispara desastre: apagão, queda, poça e briga de fila são consequência das regras.

### 12.1 Chegadas
`clientes(n)` pessoas no dia, até 93% da duração, em três marés. Intensidade em função de `x` (0 a 1 do dia):

```
f(x) = 0.45 + 1.00*g(x,0.20,0.07) + 1.25*g(x,0.50,0.08) + 1.40*g(x,0.80,0.07)   ; g(x,m,s) = exp(-((x-m)/s)^2)
```

Os centros (0,20 / 0,50 / 0,80) andam até 0,05 para cada lado e a força de cada maré varia 20%, por sorteio do dia (`rng.publico`); do dia 7 em diante, em 1 dia a cada 4 uma das marés vem fraca (metade) e outra, 50% mais forte. Ninguém decora a hora do aperto. Os vales entre marés são o respiro. Cada palmo abaixado corta 12% das chegadas seguintes. No máximo `dentro(n)` pessoas na loja.

**Gosto da maré:** manhã, pão 70%; meio-dia, frios 40% e jeito direto 40%; tarde, médias.

### 12.2 Ar do dia
Sorteado ao fechar o dia anterior; aparece no céu da cena final e da capa. Nunca dois iguais seguidos, salvo o comum.

| Ar | Chance | Desde | O que muda |
|---|---|---|---|
| Comum | 60% | 1 | |
| Quente | 20% | 8 | +12 na luz, bebida pesa o dobro na lista, geladeira esquecida 35% |
| Chuva | 20% | 15 | Entre 30% e 70% do dia: poça na entrada a cada 40 s; 35% de quem entra vem só se abrigar (lista vazia; 30% deles compram 1 item se ouvirem "Posso ajudar?"); guarda-chuvas |

### 12.3 Carga de atenção (a garantia de não saturar)
Cada problema aberto pesa:

| Problema | Peso |
|---|---|
| Posto com alguém na fila abaixo de 35 de humor | 1 |
| Mão-leve com produto escondido | 1,5 |
| Apagão / lâmpadas piscando | 2 / 1 |
| Pedidão na frente da fila | 1 |
| Ônibus (20 s) | 1,5 |
| Pessoa perdida, vão zerado, poça, caixas caídas, meninas na loja, entregador na porta, fornada dourada | 0,5 cada |

`limiteCarga(n) = min(6, 2,5 + 0,2n)`. Uma faísca só sai se `carga + peso da faísca` (tabela 12.4) couber no limite; depois de solta, conta pelo peso desta tabela. Um `ESCONDE` só começa se a carga couber, se não houver outro furto em curso e se houver no máximo 1 problema de peso 1,5 ou mais. As consequências físicas não são barradas; o que se barra é somar coisa nova por cima.

Também vale sempre: no máximo 2 falas na tela, 1 gargalhada a cada 12 s, 1 faísca ativa por vez.

### 12.4 Faíscas

| Faísca | Desde | Peso | Aviso em cena | Pré-condições | Efeito |
|---|---|---|---|---|---|
| **Pedidão** | 5 | 1 | Pessoa atravessa a rua com caixa térmica | Fila do posto com 2 ou menos; padaria: forno assando ou 30 pães no carrinho | 20 a 40 pães (75%) ou 600 g de frios (25%, do dia 9). Paciência x 0,4. Cravou enche o embalo |
| **Meninas** | 7 | 1 | Risada vindo da rua | Sem apagão; sem chuva | 10.6 |
| **Ônibus** | 10 | 1,5 | Motor, freio, porta | 3 palmos ou mais; caixa 1 com 3 ou menos na fila | As 5 próximas chegadas vêm juntas, em 4 s |
| **Entregador** | 14 | 1 | Bip de ré, caminhão encosta | Pilha com 2 ou menos; 3 palmos ou mais; sem meninas na frente | Boné azul e carrinho; 12 s estreitando a entrada; +4 caixas na pilha |

### 12.5 Regras de sorteio

```
no começo do dia: q = min(faiscas(n), faíscas já liberadas) -> monta o baralho com q cartas, sem repetir
   peso de cada carta: 1; 0.5 se saiu ontem
   havendo mais liberadas do que q, o conjunto do dia não pode ser igual ao de ontem (sorteia de novo)
   o trecho de 10% a 85% do dia é dividido em q janelas iguais; a ordem das cartas é sorteada
   a hora dentro da janela é sorteada; do dia 11 em diante, cada carta que não é estreia tem 20% de chance de sair em branco
   dia 24, fixo: pedidão, meninas, ônibus, pedidão
   estreia do dia (seção 15): carta obrigatória, na janela mais perto do meio do dia, só com carga até 1.5
a cada 1 s: se há faísca ativa ou passaram menos de 25 s da última: nada
   carta na janela, com pré-condições e carga: solta | janela passou: descarta (não acumula)
```

`faiscas(n)`: dias 1 a 4, 0; 5 e 6, 1; 7 a 12, 2; 13 a 23, 3; 24, 4.

### 12.6 Combinações
Proibidas ao mesmo tempo: ônibus com apagão; entregador com meninas; pedidão com ônibus; chuva com meninas na calçada. Todo o resto pode e deve se cruzar.

Exemplos do que tem de surgir **sem ser escrito**:
1. Fornada dourada → cheiro → fila do pão dobra → aperta a passagem do fundo → quem ia ao café dá a volta → o corredor 4 enche e a Tatiane perde a vista.
2. Dia quente → geladeiras abertas com forno ligado → luz pisca → Gustavo no quadro → forno para → falta pão 40 s depois.
3. Lívia pinga picolé → poça → um apressado escorrega → todos olham → alguém aproveita.
4. Vitoria impaciente azeda a fila → quem sai dela contamina quem espera pão → a Rachel desfaz com conversa.

### 12.7 Sorteios separados
Semente por partida (dia e `partidas`, seção 19); o dia 1 e "Um dia qualquer" têm semente fixa. Fluxos independentes: `rng.publico`, `rng.aparencia`, `rng.furto`, `rng.decisao`, `rng.eventos`. Mesma semente e mesmas entradas repetem o dia exato.

### 12.8 Ajuda silenciosa
Após 2 dias seguidos fechando cedo: espera 10% mais lenta e janelas de ponto 15% maiores, até o próximo dia completo. O jogo não avisa.

---

## 13. Porta, avaliação e economia

### 13.1 Por que não há vidas
Um coração trata igual um pão a menos e uma humilhação, corta a história no melhor momento e não diz o que aconteceu. A porta já está na cena e conta tudo: quem abaixou, quando, e quanto falta.

### 13.2 A porta de aço
5 palmos. Borda da chapa em Y 2,75 / 2,35 / 2,0 / 1,65 / 1,3 / 0 para 5, 4, 3, 2, 1 e 0 palmos; escancarada, 3,3. Com 2 palmos os altos se abaixam; com 1, todos. A última queda é a maior de propósito.
- **Desce 1 palmo**, com o estrondo, no instante em que alguém **chateado** ou **sem pagar** cruza a soleira. Causa e efeito no mesmo lugar e na mesma hora.
- **Sobe 1 palmo:** a cada **5 pessoas seguidas** saindo bem, a alça brilha e balança. Uma saída chateada ou sem pagar zera a contagem. O jogador a arrasta para cima, na visão geral. Guarda no máximo 1 subida. Neutros não contam nem quebram a sequência.
- Cada palmo a menos: menos luz da rua, 12% menos gente. Quem vai mal ganha fôlego.
- **Escancarada** (do dia 8): com a porta toda aberta e a alça brilhando, dá para erguer um 6º palmo. Entra 15% mais gente e cada encantado vale em dobro na janela. Só vai quem quer.
- **1 palmo restante:** a equipe olha para a porta; a base da música some e ficam só os postos no embalo. Todos se abaixam para passar.
- **0:** `FECHOU_CEDO`.

### 13.3 Derrota
O dia fecha mais cedo. O que foi vendido vai para o cofrinho e os vínculos ficam. **Só o calendário não anda:** o mesmo dia volta, com outra gente. Sem espera, moeda ou anúncio.

### 13.4 Avaliação, na calçada
A equipe senta nos engradados. Três coisas, em sequência, sem planilha:
1. **Janelas:** as dos fregueses de hoje acendem ou apagam, uma a uma, com som.
2. **Cupom:** sai da maquininha com o total vendido, o recorde, o que se perdeu e o carimbo.
3. **Cofrinho:** as notas entram; se algo novo da festa foi comprado, aparece na rua.

| Carimbo | Condição |
|---|---|
| **Dia corrido** | Chegou ao fim |
| **Dia bom** | 85% ou mais saíram bem (encantados e contentes, sobre todos menos neutros) |
| **Dia redondo** | 95% ou mais, nada sem pagar e a loja cantou ao menos uma vez |

Se alguém escapou, vem o replay. Se alguém saiu chateado, um desenho no cupom diz o motivo mais comum: relógio (espera), prateleira vazia ou mão espalmada (acusado à toa).

### 13.5 Economia
- **Entra:** tudo que passou no caixa. Preços no Anexo A.2; compra média esperada perto de R$ 25.
- **Sai:** pão de brinde, ovo quebrado, picolé dado e valor do que saiu sem pagar. Aparecem no cupom como "perdido"; não há conta a pagar.
- **Serve para:** o **cofrinho da festa**, acumulado para sempre. Não se compra nada em menu.

| Cofrinho | A rua ganha | Dia esperado |
|---|---|---|
| R$ 2.500 | Varal de luzes | 6 |
| R$ 6.000 | Barraquinhas | 11 |
| R$ 11.000 | Palco e caixa de som | 15 |
| R$ 17.000 | Balões e bandeirinhas | 21 |

Aparecem na rua assim que comprados e ficam à vista nos mergulhos da padaria e dos frios, pelo vão da porta.

---

## 14. Freguesia e rua

### 14.1 Dezesseis janelas
Do outro lado da rua há um prédio com **16 janelas, uma para cada freguês**. É mapa, placar e memória numa imagem só. São duas fileiras de 8, em X de 2 a 7, entre 0,8 e 2,9 m de altura, em Z = -9: assim aparecem pelo vão da porta durante o jogo.

| Vínculo (0 a 6) | Nível | Janela |
|---|---|---|
| 0 | 0 | Escura, cortina fechada |
| 1 e 2 | 1 | Luz fraca |
| 3 a 5 | 2 | Acesa, com um objeto da pessoa no parapeito |
| 6 | 3 | Acesa, com a pessoa à janela, que acena |

Vínculo: encantado +1; acertar "o de sempre" +1 extra; hesitante tratado com gentileza +1; chateado -1; acusado à toa -2.

### 14.2 Os 16 fregueses

| # | Nome | Idade | Jeito | Costume | Presente (vínculo 3) |
|---|---|---|---|---|---|
| 1 | Seu Antenor | 72 | Passeador | 3 pães, 1 café | **Apoio de madeira:** 4º saquinho pronto |
| 2 | Dona Cida | 58 | Pesquisadora | 200 g, 1 leite | **Toldo:** chuva não molha a entrada; quente soma 4, não 12 |
| 3 | Beto | 34 | Direto | 4 pães, 1 lata | **Quadro de luz novo:** limite de 100 para 120 |
| 4 | Marlene | 49 | Passeadora | 10 pães, 1 ovos | **Timer de forno antigo:** dourado de 6 para 9 s |
| 5 | Jair | 41 | Comum | 2 pães, 1 suco | **Espelho no corredor 1:** ali a tentação sobe 40% mais devagar |
| 6 | Neide | 63 | Passeadora | 6 pães, 1 biscoito | **Caixinha de som:** embalo cai 20% mais devagar |
| 7 | Tião | 55 | Comum | 12 pães | **Carrinho de carga:** repor leva 3 s e enche 2 vãos vizinhos |
| 8 | Priscila | 27 | Direta | 150 g, 1 chocolate | **Placas pintadas à mão:** perdidos de 12% para 5% |
| 9 | Seu Osvaldo | 80 | Passeador | 5 pães, 1 sabão | |
| 10 | Juliana | 31 | Direta | 1 café, 1 leite | |
| 11 | Rafa | 19 | Pesquisador | 2 pães, 1 salgadinho | |
| 12 | Dona Zuleica | 70 | Passeadora | 7 pães, 1 arroz | |
| 13 | Wellington | 38 | Comum | 8 pães, 1 garrafa grande | |
| 14 | Bia | 22 | Pesquisadora | 1 congelado, 1 suco | |
| 15 | Carlos | 45 | Comum | 100 g, 1 café | |
| 16 | Ingrid | 36 | Direta | 1 ovos, 1 suco | |

Cada um tem rosto, corpo, roupa-assinatura e passo próprios (ARTE.md). Os de passagem são montados por partes, sem nome. Trabalho, aparência e costume **não** entram no sorteio do furto: qualquer freguês pode ter um dia ruim.

**Presente:** na manhã seguinte ao vínculo 3, a pessoa aparece na abertura (4 s) e deixa o objeto, que passa a existir na loja. Não se perde se o vínculo cair.

**Quem vem:** `fregueses(n)` por dia, sorteados com peso 1 + 0,2 x vínculo; ninguém vem mais de 3 dias seguidos, exceto o Seu Antenor, que vem todo dia até o dia 5.

### 14.3 "O de sempre"
Da 3ª visita em diante, com vínculo 1 ou mais, em 70% das vezes, quem tem pão ou frios no costume diz só "**O de sempre!**", com o balão sem número. O jogador lembra, consulta a caderneta na pausa, ou fica 2,5 s olhando: a funcionária mostra o número com os dedos (acima de 10, abre as duas mãos e completa). Cravar vale +1 de vínculo extra. O erro segue as regras normais do posto.

### 14.4 Memória entre dias
Cada freguês guarda as **2** lembranças mais recentes:

| Lembrança | O que muda na visita seguinte |
|---|---|
| `encantou` | Entra acenando para a câmera; +4 de humor |
| `esperou` (saiu por fila) | Vai primeiro à menor fila; -5 |
| `faltou:<produto>` | Vai direto conferir o vão. Se tem: "Chegou!", +8 |
| `ajudado` | Cumprimenta quem ajudou |
| `acusado` | Some por 2 dias; volta com -20 e sem olhar para ninguém. **Reparo:** "Posso ajudar?" ou um Cravou apaga a mágoa e devolve 1 de vínculo |

### 14.5 Caderneta
Na capa e na pausa. Uma página por freguês: retrato, janela, vínculo e **só o que o jogador já viu** (número do "de sempre" depois de atendido uma vez, presente, com quem conversa). É memória, não manual.

### 14.6 Metas longas
1. **A festa**, no dia 24. 2. **As 16 janelas** acesas com gente. 3. Os **8 presentes**. 4. Carimbos redondos, um por dia do calendário. 5. Depois da festa, **Um dia qualquer**.

---

## 15. Dia a dia

24 dias, 4 semanas de 6; o 6º é sábado (15% mais gente). `clientes` e `duração` na seção 20.

| Dia | Clientes | Estreia (encenada, uma por vez) | Observação |
|---|---|---|---|
| 1 | 12 | Padaria, caixa 1, perdido, fornada | Porta não desce |
| 2 | 15 | Primeiro furto; "o de sempre" do Seu Antenor, os 3 pães de ontem (exceção: já na 2ª visita, com qualquer vínculo) | Gesto de 2,5 s no corredor do posto em uso |
| 3 | 18 | Frios e Tatiane | A loja canta passa a exigir 3 |
| 4 | 21 | Dinheiro e troco; vão vazio e reposição | |
| 5 | 24 | Caixa 2 e corrente; pedidão | |
| 6 | 31 | Inocente com celular; ovos | Sábado. A etiqueta passa a ter hora certa |
| 7 | 30 | Lívia e Cecilia; picolé | |
| 8 | 33 | Dia quente e luz; escancarada; latinha da Vitoria | Ar do dia forçado: quente |
| 9 | 36 | Carteira; balinha de troco; pedidão de frios | |
| 10 | 39 | Ônibus | |
| 11 | 42 | nada | Consolida |
| 12 | 52 | nada | Sábado |
| 13 | 46 | Centavos; garrafinha | |
| 14 | 46 | Entregador | |
| 15 | 46 | Chuva | Ar do dia forçado: chuva |
| 16 | 46 | O esperto | |
| 17 | 46 | Chaveiro e sacola de pano | |
| 18 | 53 | nada | Sábado |
| 19 a 23 | 46 | nada: tudo junto, pistas menores | |
| 24 | 53 | **Festa da Rua** | |

**Regra de estreia:** posto novo e inocente novo nunca estreiam no mesmo dia. Havendo mais de uma estreia no dia, uma por maré.

**Festa da Rua (dia 24).** Mesmas regras, porta escancarada e **que não desce**. Os fregueses de vínculo 3 ou mais vêm todos. 2 pedidões garantidos. A rua tem o que o cofrinho comprou. No fim, anoitece e a festa acontece na calçada: em pequena (até 5 janelas acesas), média (6 a 11) ou grande (12 a 16), com os fregueses dançando, a equipe na foto e a Vitoria tremendo o canto da boca. Os créditos passam nas janelas.

**Depois da festa.** Os dias seguem (25 em diante, regras do 23, sábados a cada 6), para acender o que falta. E abre **Um dia qualquer**: semente igual à data (`AAAAMMDD`), regras do dia 18, igual para todos, com melhor resultado guardado. Não mexe em vínculo nem em cofrinho.

---

## 16. Os primeiros 3 minutos, sem texto

Dia 1, 150 s de loja, semente fixa, ordem de abertura fixa. O resto já é a simulação.

| Tempo | O que acontece | O que se aprende |
|---|---|---|
| 0:00 | Capa. Porta abaixada, luz pela fresta, a chapa treme de leve para cima | Arrastar abre (e libera o som do navegador) |
| 0:08 | O Seu Antenor, que já esperava na porta, entra junto com a câmera: a Vitoria revira os olhos, a Kethelyn dança, a Rachel acena. Sobe até a visão geral | O lugar e as pessoas |
| 0:24 | O Seu Antenor chega ao balcão e mostra 3 dedos. A Rachel olha para a câmera | Tocar em gente |
| 0:28 | Mergulho. Saquinho aberto com 3 pães desenhados; a assadeira balança | Segurar enche |
| 0:36 | Um, dois, três: acorde, giro, ele cheira o pão. O surdo entra, o trilho esquenta | Soltar na hora; capricho |
| 0:42 | Ao fundo, outra pessoa vem pelo corredor. A câmera volta sozinha | O fundo da cena é informação |
| 0:58 | O Seu Antenor pegou um café no caminho e está no caixa. A Vitoria bate as unhas | Trocar de posto |
| 1:02 | Mergulho. Pão e café: bip, bip, plim | Passar de lado |
| 1:12 | Chegam dois, um em cada posto. **Os dois serão atendidos sem ajuda, devagar** | A loja anda sozinha; eu escolho |
| 1:28 | Uma senhora parada, cabeça de um lado para o outro | Tocar nela; tocar de novo: "Posso ajudar?" |
| 1:45 | Primeira maré: 4 pessoas. No mergulho, o espelho reflete o sol | Espelho = ver tudo |
| 2:00 | Os dois postos no embalo: **a loja canta** | O auge |
| 2:15 | Respiro. Campainha do forno (fornada marcada para esta hora), luz dourada no piso | Tocar em coisa; o cheiro chama gente |
| 2:38 | Últimos clientes, luz laranja | O dia se lê na luz |
| 2:55 | A alça da porta balança. O dedo puxa. A janela do Seu Antenor acende | Para que serve tudo isso |

**Ajuda só para quem travou** (vale para todo gesto novo, em qualquer dia): 4 s parado, quem está em cena olha para a câmera; 8 s, repete o convite com o corpo; 12 s, uma mão translúcida faz o gesto uma vez sobre o objeto. Nunca há caixa de texto. O gesto já feito 2 vezes não é mais ensinado.

**Estreias dos outros dias** seguem o mesmo molde: acontecem com a carga em 1,5 ou menos, uma vez, com o personagem demonstrando.

**O primeiro furto (dia 2):** loja tranquila; um cliente de passagem põe um pacote grande de biscoito (se o jogador está no caixa) ou uma barra grande de chocolate (se está na padaria) na cintura da frente, num gesto de 2,5 s, no corredor que ele está vendo. Se estiver na visão geral, espera-se o próximo mergulho. A funcionária vê, arregala os olhos e olha para a câmera. Perguntar ou puxar, os dois resolvem.

---

## 17. Modo da Lívia (até 4 anos)

**A mesma loja, em outro tempo, e a Lívia é a personagem.** Liga na capa: tocar na Lívia, sentada no engradado. Ela pula, a porta ganha desenhos de giz e a chave ("Modo da Lívia", com `role="switch"`) fica ligada até tocar de novo. Pode ser jogado desde a primeira abertura; não depende de progresso nem mexe nele.

### 17.1 Regras
- **Não há** perder, relógio, humor caindo, porta de perigo, furto, bronca nem lâmina.
- **8 rodadas**, nesta ordem: Pão, Levar, Caixa, Cecilia, Pão, Levar, Caixa, Cecilia. Cerca de 3 minutos.
- Uma pessoa por rodada, no máximo 4 na loja. A equipe está toda ali. A Vitoria continua emburrada; as crianças acham graça.
- **A câmera leva sozinha** de uma brincadeira à outra, seguindo a Lívia, em 1,2 s, sempre calma (câmeras no Anexo B).
- A Lívia fica disponível desde a primeira carga; a Cecilia é o primeiro recurso da segunda. Se ela ainda não chegou, a rodada dela é trocada por Pão.
- Alvo mínimo de 88 px. Só **toque e segurar**. Vários dedos e palma apoiada são ignorados: vale o primeiro toque.
- **Todo toque responde**, mesmo no lugar errado: a geladeira abre e embaça, a mortadela balança, a Kethelyn dança, a Vitoria faz careta.
- **Ajuda por tempo parado:** 5 s, o alvo balança; 8 s, a voz repete; 10 s, a Lívia puxa o alvo pela mão; 16 s, ela faz junto.
- Sair ou pausar: segurar o canto por 2 s, com anel que completa.

### 17.2 As quatro brincadeiras

| Brincadeira | Pedido | Gesto | Sozinho | Fecho |
|---|---|---|---|---|
| **Pão, com a Rachel** | 1 a 5 pães (1ª vez até 3), mostrados como lugares vazios em forma de pão | Cada toque põe um; segurar põe um a cada 0,6 s | A voz conta "um, dois, três" e **para no número certo** | O saquinho gira; a pessoa abraça a Lívia |
| **Levar** | Um produto desenhado grande no balão, igual a um entre 3 na bandeja da ponta da gôndola B, em tamanho de brinquedo (2,5x; diferentes em cor e forma) | Tocar no igual; a Lívia pega e corre até a pessoa | Tocar no diferente: ele dança e volta. "Esse é o suco!" | Abraço |
| **Caixa, com a Kethelyn** | 3 a 5 produtos | Tocar ou arrastar cada um para qualquer lado | Cada bip toca **a próxima nota de uma cantiga** tradicional (Ciranda Cirandinha, Cai Cai Balão ou Marcha Soldado), no tempo da criança | A cantiga toca inteira; no fim, tocar na nota de dinheiro igual entre 2 |
| **Cadê a Cecilia?** | Ela se esconde atrás de um de 4 lugares (freezer, pilha de caixas, ponta da gôndola B, ponta da gôndola C), todos na mesma câmera, com o laço rosa aparecendo | Tocar onde ela está | Risadinha vem do lado certo; lugar errado revela algo engraçado (o Gustavo comendo pão) | "Achou!" e as duas pulam |

### 17.3 Voz
`speechSynthesis` em `pt-BR`, velocidade 0,95, tom 1,15. Uma instrução por vez; a nova corta a antiga. Sem voz em português no aparelho, desenhos e sons bastam: nada depende da fala.

| Momento | Fala |
|---|---|
| Começo | "Vamos abrir a loja? Puxa a porta!" |
| Pão | "Três pães! Toca no pão." / "Um. Dois. Três!" |
| Levar | "Ela quer leite. Cadê o leite?" / "Esse é o suco. Tenta outro!" |
| Caixa | "Passa as compras!" / "Acha o dinheiro igual." |
| Cecilia | "Cadê a Cecilia?" / "Achou!" |
| Elogios (sorteados) | "Muito bem!", "Isso aí!", "Que legal!", "Você conseguiu!" |
| Fim | "Hora de descansar. Tchau, loja!" |

### 17.4 Fim
As meninas bocejam, a criança puxa a porta (qualquer arrasto ou toque serve, na abertura também), fogos de papel, e um botão grande com desenho: jogar de novo. O outro, menor, volta à capa.

---

## 18. Interface, som e acessibilidade

### 18.1 Em cima da cena, só isto
1. **Pausa**, 48 px, canto superior esquerdo. 2. **Espelho**, canto superior direito, em mergulho e de perto. 3. **Balões** de pedido, só de quem está na frente da fila, e de fala. 4. A mão translúcida da ajuda.

O resto mora na loja: hora na luz e no relógio, vendas nos monitores, estoque nas prateleiras, perigo na porta, embalo na luz e na música.

**Telas com texto:** capa (nome do jogo, dia, chave da Lívia, ajustes), pausa (Voltar, Caderneta, Ajustes, Sair do dia), ajustes, caderneta, cupom, sem WebGL2 ("Seu aparelho não consegue mostrar a loja em 3D. Tente atualizar o navegador."), carregando (a porta sobe conforme carrega). Botões reais em HTML, com foco visível e rótulo.

**Áreas seguras:** respeitar `env(safe-area-inset-*)`. Tudo funciona de 320 x 568 a 1920 x 1080, em pé e deitado, e o giro no meio do dia não perde nada.

### 18.2 Som
Tudo sintetizado em Web Audio, num relógio só, 104 bpm, mesma tonalidade.
- **Música em camadas:** base leve (violão e chiado de loja); padaria = surdo; frios = cavaquinho; caixa 1 = tamborim; caixa 2 = agogô. O volume segue o nível de embalo. Correria Gostosa abre tudo e soma melodia.
- **Som de toque nunca espera a batida:** sai em até 50 ms. Só a camada musical se alinha.
- Cada sinal sonoro tem par visual:

| Som | Par visual |
|---|---|
| Estalo do pão subindo de nota | Barriga do saquinho e número |
| Máquina cantando ou engasgando | Leque de fatias; faísca e parada |
| Instrumento que falha | Trilho pisca branco |
| Campainha do forno | Luz dourada no piso |
| Barulho fora do quadro | Borda do espelho |
| Bufada | Nuvenzinha |
| Estrondo da porta | A porta desce |

### 18.3 Acessibilidade e ajustes

| Ajuste | Padrão | O que faz |
|---|---|---|
| Som, Música | ligados | Separados |
| Vibração | ligada onde existe | Toque curto no Cravou, longo na porta. O iPhone não oferece a sites: nunca é a única pista |
| Câmera calma | segue o sistema | 4.2 |
| Tocar em vez de segurar | desligado | Pão: toque começa, toque para. Puxão e porta: toque no objeto |
| Mais tempo | desligado | Todas as janelas 50% maiores, humor cai 25% mais devagar |
| Mão esquerda | desligado | Espelha espelho e pausa |
| Contraste | desligado | Contorno nos alvos de toque, balões com fundo branco sólido |

Nada depende só de cor nem só de som. Embalo se lê também no corpo. Falas de no máximo 6 palavras.

---

## 19. Dados salvos

Chave nova: **`mix-olho-do-dono`**. A antiga, `correria-no-mix`, **não é lida, alterada nem apagada**.

```json
{
  "v": 1,
  "dia": 5, "partidas": 7, "festa": false, "fechouCedoSeguidos": 0, "ultimasFaiscas": ["pedidao"], "ar": "comum",
  "cofrinho": 1480, "recorde": 512,
  "dias": { "1": {"carimbo": 3, "venda": 214}, "2": {"carimbo": 2, "venda": 280} },
  "fregueses": { "1": {"v": 3, "visitas": 4, "seguidos": 1, "volta": 0, "lembra": [["encantou", 4]], "sabe": ["pao"], "presente": true} },
  "ensinado": { "segurar": 2, "vaivem": 1 },
  "qualquer": { "data": "20260114", "venda": 610, "carimbo": 2 },
  "ajustes": { "som": true, "musica": true, "vibra": true, "calma": null, "tocar": false, "tempo": false, "canhoto": false, "contraste": false },
  "livia": false
}
```

- Grava ao fim de cada dia, ao fechar cedo e ao mudar ajuste. Sair no meio recomeça o dia, com outra gente: `partidas` soma 1 a cada dia aberto e entra na semente. `seguidos` conta os dias seguidos em que o freguês veio. Menos de 10 KB.
- Leitura tolerante: campo ausente recebe o padrão; JSON inválido vira jogo novo sem travar; `v` maior que o conhecido não é sobrescrito. Sem `localStorage`, o jogo roda e avisa na capa com um ícone.
- Apagar progresso: em Ajustes, segurando o botão por 2 s.

---

## 20. Parâmetros iniciais

`n` é o dia. Os marcados com (S) saíram de uma simulação de filas com 1.000 dias por caso; os outros são ponto de partida.

| Parâmetro | Valor |
|---|---|
| **Dia** | |
| `clientes(n)` (S) | `min(46, 9 + 3n)`; sábado x 1,15, arredondado |
| `duracao(n)` (S) | `min(270, 150 + 12(n-1))` s |
| `dentro(n)` (S) | `min(12, piso(4 + 0,8n))` |
| `fregueses(n)` | dia 1: 3; depois `min(10, piso(4 + 0,6n))`. Com 16 pessoas e 3 dias seguidos no máximo, mais que isso não fecha a conta |
| `faiscas(n)` | 0 / 1 / 2 / 3 / 4 (12.5) |
| `limiteCarga(n)` | `min(6; 2,5 + 0,2n)` |
| **Humor** | |
| Inicial (S) | 68 ± 7, +4 por nível de janela |
| `espera(n)` (S) | `min(2,2; 1 + 0,12n)` por s, x `k` do jeito |
| Com a câmera / sendo atendido | x 0,5 / x 0,3 |
| Desiste | 15 ou menos |
| Encantado | 50 ou mais, com carinho |
| Contágio | 4% por s, raio 1,8 m |
| **Automático** (S) | |
| Padaria / frios | 12 s / 17 s |
| Caixa | 6 s + 2 s por item; Vitoria x 0,87; Kethelyn x 1,10 |
| **Embalo** (S) | |
| Cravou / Bom / Passou | +16 / +9 / -6 s |
| Teto; níveis | 36 s; a cada 12 s |
| Velocidades | 1,0 / 1,3 / 1,6 / 1,9 |
| Correria Gostosa | 2 s para disparar, 8 s, intervalo 50 s |
| **Pão** | |
| Cadência | 4 a 12 por s (0 a 90 px) |
| Queda do pão | 0,22 s da borda ao saquinho |
| Carrinho; assadeira; reserva; fornada | 60; 12; 2 assadeiras; 36 pães |
| Forno | carrega 3 s, assa 25 s, dourado 6 s, tira sozinho em 4 s |
| **Frios** | |
| Fatia | 8 a 24 g, proporcional à passada |
| Engasga | menos de 0,30 s por passada; trava 1,2 s |
| Tolerâncias | 8 g; 30 g |
| **Caixa** | |
| Leitor | 60 a 400 ms; ovo quebra abaixo de 140 ms |
| Frase | até 0,8 s entre bipes |
| Dinheiro | 35%, do dia 4 |
| **Câmera** | |
| Mergulho / salto / volta / de perto | 0,45 / 0,50 / 0,35 / 0,50 s |
| Volta sozinha | 2,5 s, só nos dias 1 a 3 |
| Espiar | 25 graus |
| **Porta** | |
| Palmos | 5 (6 escancarada) |
| Subir | 5 saídas boas seguidas |
| Corte de chegadas | 12% por palmo |
| **Furto** | tabela 9.7; `maosLeves(n)`: 0; 1; 1 a 2 (6 a 15); 1 a 3 |
| **Gustavo** | 4,5 m/s; 2 tarefas na fila |
| **Simulação** | passo fixo de 30 Hz; decisões a 5 Hz |

Peso de cada produto na lista: Anexo A.2.

---

## 21. Invariantes e testes

A simulação é separada da imagem, roda em Node sem tela e obedece à semente. Testes automáticos obrigatórios:

**Coerência**
1. Toda pessoa que entra sai, pela porta, andando. Ninguém surge nem some com Z acima de 0.
2. Nenhum par de pessoas a menos de 0,40 m entre centros por mais de 0,3 s (folga para quem se cruza de lado; abraço e conversa são exceção); nenhuma dentro de móvel.
3. Cestinha nunca com Z abaixo de 0. Produto: soma de vãos, cestinhas, sacolas, chão e escondidos é constante.
4. Tudo que sai está pago, ou é `SEM_PAGAR` e a porta desceu.
5. Mesma semente e mesmas entradas: mesmo dia, bit a bit.

**Justiça do furto**
6. Em 10 mil dias de público sorteado (só o sorteio, sem simular o dia), correlação entre receber um motivo e qualquer traço (pele, idade, corpo, cabelo, roupa, acessório, jeito, ser freguês) menor que 0,02.
7. Fim do gesto até a porta: 7 s ou mais, sempre.
8. Etiqueta amarela só em produto da loja. Pertences ocupam os mesmos lugares do corpo, na mesma proporção.
9. Nenhum elemento de interface muda com `motivo`.

**Equilíbrio, com quatro robôs** (parado; mediano: 42% Cravou, 40% Bom, demora 1,3 s para decidir, pega 50% dos furtos; bom: 62%, 30%, 0,8 s, 70%; ótimo: 82%, 16%, 0,45 s, 88%). Resultado da simulação de filas que gerou os números, sem chão, luz, faíscas nem contágio:

| Dia | Parado fecha cedo | Mediano fecha cedo | Bom fecha cedo | Loja canta por dia (mediano / bom / ótimo) |
|---|---|---|---|---|
| 1 | 0% | 0% | 0% | 2,4 / 2,6 / 2,8 |
| 6 | 19% | 0% | 0% | 0,6 / 2,4 / 3,3 |
| 10 | 74% | 8% | 0% | 0,7 / 2,8 / 3,9 |
| 15 | 93% | 18% | 2% | 0,7 / 2,9 / 4,1 |
| 24 | 97% | 33% | 3% | 0,7 / 2,9 / 4,2 |

A tabela é anterior às reservas de assadeira, às marés variáveis e ao teto de 10 fregueses: refazer na onda 3.

**Alvos com a simulação completa:** dia 10, parado fecha cedo em 60 a 85%, mediano em até 15%, bom em até 5%. Dia 20, mediano em até 35%. Dia redondo, bom: 40 a 70% dos dias. Se o conjunto completo ficar mais duro que isso, baixar `espera(n)` antes de qualquer outro valor.

**Saturação:** a carga passa do limite em menos de 5% do tempo do dia. Mediana de mergulhos por minuto do robô bom: até 14.

**Câmera:** repetir a conta de visibilidade de 1.5 para as 8 câmeras de posto; falha se cintura, peito ou rosto sumirem em qualquer Z de 5,5 a 11,5 com fila de até 3.

**Entrada:** gravar toque duplo, dois dedos, giro no meio do gesto e troca de aba; nenhum trava, amplia a página ou perde o dia.

---

## 22. Não vai entrar

- Modos separados no menu; níveis de dificuldade; escolher ou repetir dia passado.
- Vidas, corações, barras de prejuízo, de humor ou de paciência; placar flutuante; missões.
- Loja de melhorias, moedas, preços, compra de mercadoria, contratação, decoração livre, anúncios.
- Menu radial para mandar funcionárias; energia da equipe; mandar funcionária sair do posto.
- Escolher saquinho P, M ou G; tocar para entregar; etiqueta de preço errada; buscar troco no fundo.
- Fatia fina ou grossa como pedido; dois produtos num só traço; arrumar prateleira com o dedo.
- Personagem ladrão, máscara, polícia, algema, briga; quem furta por necessidade; fiado.
- Seta, contorno ou som que aponte culpado. Alerta de "furto!".
- Rever a câmera do poste durante o dia; cena do dia com melhores momentos.
- Boatos, rixas, histórias escritas de fregueses, nova temporada com sorteio de segredos, contas da semana.
- Rádio, sino para chamar gente, tampa do freezer esquecida, luminárias que balançam ao toque.
- Cartões de novidade, caixas de tutorial, falas com mais de 6 palavras.
- Placar na internet, conta, servidor, notificações, instalação obrigatória.
- Modo da Lívia com frios, forno ou qualquer lâmina.
- Outros postos, andares ou lojas.

---

### 22.1 Se o prazo apertar, corta-se nesta ordem

1. Entregador. 2. Chuva. 3. Presentes 5 a 8 (ficam 4). 4. Centavos e balinha de troco. 5. Festa em um tamanho só. 6. Um dia qualquer. 7. Andar próprio de cada freguês (ficam os 4 ritmos). 8. Segunda variação de dança, conversa e parado.

**Nunca se corta:** os quatro postos com embalo, presença, o furto lido nas mãos, a porta, as janelas, a equipe inteira com jeito próprio, as pistas de som com par visual e o modo da Lívia. Uma faísca a menos ninguém nota; um gesto sem capricho, todos.

---

## Anexo A. Pontos da planta

Coordenadas (X, Z). Móveis exatamente como em `loja.js`, com duas correções: o varal de mortadelas sobe 0,15 m (base em Y 2,12), para não tapar a câmera dos frios; a assadeira inclinável fica no balcão da padaria em X 5,45.

### A.1 Postos e filas

| Posto | Funcionária | Objeto de trabalho | Vagas da fila, da frente para trás |
|---|---|---|---|
| Padaria | (6,05; 15,3), virada para a assadeira | (5,45 a 5,65; 14,65) | (5,05; 13,8) (4,45; 13,8) (3,85; 13,8) (3,25; 13,75) (2,6; 13,55) (1,95; 13,4) |
| Frios | (7,5; 15,35) | máquina (8,05; 14,6), balança (7,6; 14,6) | (8,55; 13,8) (8,55; 13,24) (8,5; 12,68) (8,15; 11,95) (7,95; 11,2) (7,92; 10,5) |
| Caixa 1 | (2,72; 2,0) | leitor (3,28; 1,9), gaveta (3,1; 1,2) | (3,95; 1,9) (3,98; 2,75) (4,0; 3,5) (4,0; 4,2) (4,05; 4,9) (4,7; 5,0) |
| Caixa 2 | (0,72; 2,0) | leitor (1,28; 1,9), gaveta (1,1; 1,2) | (1,95; 1,9) (1,95; 2,75) (1,95; 3,5) (1,95; 4,2) (1,95; 4,9) (2,6; 5,0) |

A partir da 4ª pessoa, a fila dos frios ocupa o corredor 4. A partir da 5ª, a do pão aperta a passagem do fundo à esquerda e obriga a volta pelas geladeiras, sem fechar.

Outros pontos: entrada em X de 5,8 a 8, Z 0; saída do caixa 1 por (4,3; 0) e do caixa 2 por (1,95; 0), com a corrente solta; pilha de cestinhas (6,35; 1,1); forno e base do Gustavo (1,15; 16,6), porta em (1,15; 15,6); carrinho (2,7; 14,25); pilha de caixas (8,6; 1,9 a 3,0); quadro de luz (0; 0,92), alcançado por (0,4; 0,6); freezer (5,1; 1,9), acesso por (5,75; 1,9).

### A.2 Produtos

| Produto | R$ | Vaga de compra | Peso na lista | Cabe na roupa | No leitor |
|---|---|---|---|---|---|
| Lata de refrigerante | 5 | C1, geladeira (1,15; 6,4) | 1,4 | sim | desliza |
| Garrafa grande | 9 | C1, geladeira (1,15; 8,3) | 0,8 | não | pesada |
| Suco | 6 | C1, geladeira (1,15; 10,2) | 1,0 | não | desliza |
| Arroz | 24 | C1, gôndola A (1,6; 7,2) | 0,5 | não | pesado |
| Leite | 5 | C2, gôndola A (3,4; 7,2) | 1,2 | não | normal |
| Biscoito | 4 | C2, gôndola B (3,95; 9,4) | 1,2 | sim | normal |
| Salgadinho | 7 | C3, gôndola B (5,6; 7,2) | 1,1 | não | escapa |
| Chocolate | 8 | C3, gôndola C (6,15; 9,4) | 1,0 | sim | normal |
| Café | 18 | C4, ponta do café (7,65; 10,9) | 1,3 | sim | normal |
| Sabão | 9 | C4, parede (8,2; 7,0) | 0,6 | não | normal |
| Xampu | 14 | C4, parede (8,2; 9,0) | 0,6 | sim | desliza |
| Congelado | 15 | T, ilha (5,2; 12,3) | 0,6 | não | normal |
| Ovos | 12 | T, mesa (3,6; 12,4) | 0,5, do dia 6 | não | **frágil** |
| Picolé | 4 | FD, freezer (5,75; 1,9) | impulso | não | normal |
| Pão | 1 cada | padaria | 55% | não | leve |
| Frios | 6 por 100 g | frios | 30% | não | normal |

Cada corredor tem pelo menos um produto que cabe na roupa. Bebidas repõem de engradado; o resto, de caixa. Picolé tem estoque próprio e não repõe.

### A.3 Pertences
Celular, carteira, garrafinha, chaveiro, sacola de pano dobrada. Sem etiqueta amarela. Lugares: cintura da frente, cintura de trás, bolso, bolsa.

### A.4 Quem conversa com quem
1 com 12, 2 com 4, 3 com 13, 5 com 15, 6 com 9, 7 com 13, 8 com 14, 10 com 16, 11 com 14.

---

## Anexo B. Câmeras

`p` posição, `m` mira, campo de visão vertical. Conferidas em 390 x 844 e 844 x 390. Em proporções intermediárias, interpolar; em telas mais largas que 2,16, manter o campo vertical.

| Câmera | Em pé | Deitado |
|---|---|---|
| Padaria | p (5,62; 2,25; 18,6) m (5,55; 1,12; 13) 46° | p (5,70; 2,15; 17,6) m (5,60; 1,15; 13) 36° |
| Frios | p (8,02; 2,00; 18,6) m (7,95; 1,08; 13) 46° | p (8,05; 1,98; 17,6) m (7,75; 1,12; 13) 36° |
| Caixa 1 | p (3,35; 2,45; -2,9) m (3,42; 1,00; 3,4) 46° | p (3,35; 2,30; -1,5) m (3,75; 1,00; 3,4) 36° |
| Caixa 2 | p (1,28; 2,45; -2,9) m (1,38; 1,00; 3,4) 46° | p (1,25; 2,30; -1,5) m (1,75; 1,00; 3,4) 36° |
| Geral | giro 0,20 rad, inclinação 0,98 rad, campo 32°, distância que enquadra a loja com 4% de margem | giro 0,30, inclinação 0,66 |
| De perto | 2,6 m, altura 1,45, mira 1,05, campo 40°, pelo lado da rua | campo 32° |
| Capa e porta | p (4,90; 1,70; -10) m (4,90; 1,90; 0) 46°; ao arrastar a porta, aproxima até Z -6 | p (4,50; 1,70; -9,5) m (4,90; 1,90; 0) 46° |
| Rua, janelas | p (4,50; 1,70; -0,6) m (4,50; 1,85; -9) 68° | mesma, 40° |
| Rua, equipe | p (4,20; 1,50; -7,8) m (4,20; 0,95; -1,3) 46° | mesma, 26° |
| Lívia, Levar | p (4,78; 1,55; 0,9) m (4,78; 0,95; 5,7) 46° | mesma, 30° |
| Lívia, Cecilia | p (6,80; 3,20; -8) m (6,80; 0,90; 4) 46° | p (6,80; 2,60; -5) m (6,80; 0,90; 4) 34° |

(X; Y; Z na ordem da planta.) As cinco últimas foram calculadas só para enquadrar (o que precisa caber, cabe em 390 px); conferir com a cena real na onda 4. Em pé, a capa mostra 3,9 m de fachada: letreiro, caderneta (X 3,4) e Lívia (X 6,3) ficam dentro disso. A equipe senta em X de 3,1 a 5,3, em duas fileiras.

A parede do fundo e o prédio da frente são de face única: não aparecem para as câmeras que estão atrás deles. O mesmo vale para a parede da fachada acima do vão, vista das câmeras dos caixas.

---

## Anexo C. Animações necessárias

**Prioridade 1, as mãos** (o furto só é justo se elas forem legíveis): pegar da prateleira alta e baixa, pôr na cestinha, segurar na mão, comparar dois, devolver, esconder na cintura da frente, atrás, no bolso, na bolsa, guardar celular, guardar carteira, beber da garrafinha.

**2, corpo de cliente:** andar em 4 ritmos, correr, parar, espera neutra, trocar o pé, olhar o relógio, cruzar o braço e bufar, virar para a porta, procurar, conversar (2), aceno, escorregar e se equilibrar, abaixar para passar na porta, largar cestinha, ofendido, pego com a mão na testa, pagar no celular, dar e receber dinheiro, dançar (2).

**3, equipe:** Rachel: despejar, girar saquinho, por trás das costas, escrever, acenar, contar nos dedos, abrir os braços, rir sentada. Tatiane: vaivém, dobrar papel, leque, trocar peça, batom. Vitoria: passar produto, sem olhar, revirar os olhos, lixar unha, encarar, beber, bufar, tremer o canto da boca. Kethelyn: passar dançando, celular, espanar, dançar (2), soltar corrente, iluminar com o celular. Gustavo: correr, ofegar, carregar caixa, despejar, passar rodo, levantar caixa, mexer no quadro, joinha, não com a cabeça, puxar porta.

**4, meninas:** correr, pular, subir, apontar, abraçar, comer picolé, esconder e espiar, bocejar.

Cabeça e olhos são sempre procedurais (`olharPara`), por cima de tudo.

---

## Anexo D. Falas

No máximo 6 palavras. Uma por pessoa a cada 8 s, 2 na tela ao mesmo tempo, sempre com murmúrio sintetizado.

| Quem | Falas |
|---|---|
| Rachel | "Bom dia!" "Quentinho, hein?" "Leva um de brinde!" "Acabou... já sai mais!" "Amanhã tem mais!" |
| Tatiane | "Passou um pouquinho, pode ser?" "Fininho, do jeito certo." "Um capricho." |
| Vitoria | "Próximo..." "CPF na nota?" "Hum." "Eu mereço." "Já vai." |
| Kethelyn | "Aqui tá livre!" "Oi, oi!" "Adoro essa música." "Luz do celular serve?" |
| Gustavo | "Tô indo!" "Cheguei!" "Calma, gente..." "Quem mexeu no forno?" |
| Lívia e Cecilia | "Guardou uma coisa ali!" "Quero sorvete!" "Pão!" "Tio, corre!" |
| Clientes | "O de sempre!" "Seis pãezinhos." "Chegou!" "Que cheirinho bom..." "Desisto." "Só olhando, obrigada." "Ih, guardei sem ver!" "Isso é meu!" "Balinha? Tá bom." |
| Equipe para o cliente | "Posso ajudar?" |

---

## Anexo E. De onde veio

Três concepções foram comparadas, de 1 a 5:

| Critério | O Olho do Dono | Mão Boa | Gente da Vila |
|---|---|---|---|
| Diversão em 5 s | 4 | 5 | 3 |
| Profundidade | 5 | 4 | 5 |
| Clareza sem texto | 4 | 4 | 3 |
| Novidade diante do atual | 5 | 3 | 5 |
| Coerência com o dono | 4 | 5 | 3 |
| Viabilidade no celular | 4 | 4 | 2 |
| **Total** | **26** | **25** | **21** |

**Base: O Olho do Dono.** Única em que a câmera é o próprio jogo. **De Mão Boa:** gesto contínuo com beirada e fecho, tentação, os 7 s de justiça, a porta em palmos, quem é pego paga no caixa, a rua que acende. **De Gente da Vila:** motivos diferentes por trás do furto, "o de sempre", memória e reparo, humor da Vitoria com causa, espelho. **Novo neste documento:** um corredor por posto, a etiqueta amarela, a passada que decide a fatia, uma janela por freguês, o cofrinho da festa e a calibração por simulação. Os números originais da base foram descartados: neles, quem não tocava em nada nunca perdia, nem no dia 24.
