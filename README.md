# Correria no Mix

Jogo para celular inspirado no mercadinho Mix da Vila. Você toca a loja: atende a padaria, os frios e os caixas, manda o Gustavo repor as prateleiras e não deixa o ladrão levar o café.

## Balcão do pão

Tudo é feito tocando nos objetos da loja: escolha o saquinho que serve para o pedido (P até 4 pães, M de 5 a 8, G de 9 em diante; o jogo não conta isso, a pessoa descobre). A Rachel vai ao carrinho e enche sozinha: toque para parar na quantidade certa e depois toque no cliente. Se o saquinho não serve, ela avisa no carrinho antes de encher e volta ao balcão. Se passar da quantidade, o cliente não aceita e ela volta ao carrinho para contar de novo, com o mesmo saquinho. Se faltar pão, o cliente leva, mas cada pão que faltou tira um ponto. De vez em quando chega um pedidão, de 20 a 60 pães. Quem recebe o pão passa no caixa antes de sair; essa parte é só cena. Com a loja vazia, toque na porta do forno.

O objetivo é não deixar faltar pão. O carrinho tem 5 esteiras de 30 pães. A fila vem em levas cada vez maiores; quando a loja fica vazia, dá para mandar o carrinho ao forno e ele volta cheio. O jogo acaba se o pão acabar ou se 3 clientes desistirem. Uma ida ao forno sem nenhuma desistência devolve uma vida. Cada pão vendido vale um ponto. A dificuldade está em `PAO`, no começo de `js/pao.js`.

## Caixa

A Vitória atende o caixa: toque nos produtos para passar, monte o troco com as notas e moedas e entregue. Cada dia tem uma meta de vendas, que sobe junto com a dificuldade. Troco a mais é quebra de caixa e sai do total; troco a menos faz o cliente reclamar. Às vezes acaba o troco (toque na porta do fundo) ou o pão vem com a etiqueta errada (toque na Rachel). Se quem está sendo atendido desiste, a compra é cancelada e precisa voltar para a gôndola. Com 3 desistências o dia acaba. A dificuldade está em `CXA`, no começo de `js/caixa.js`.

## Olho Vivo

Pessoas andam pela loja enchendo a cestinha, mas algumas são ladrões e escondem o produto na roupa ou na bolsa. Toque em quem furtou para dar o flagrante. Ladrão que sai com algo escondido vira prejuízo, e cliente acusado à toa larga as compras, que também viram prejuízo. O Gustavo fica lá dentro e só sai quando o flagrante é certo, para levar o ladrão. Para passar de dia, é preciso pegar metade dos ladrões. O primeiro dia é limpo; depois, cada distração (padaria, preços, entregas, meninas, celular) estreia num dia. O dia acaba se o prejuízo passar do limite ou com 3 acusações erradas. Quem furtou fica com o produto preso na cintura e vai apertando o passo até a porta, mais rápido a cada dia. Cada pessoa faz compras do seu jeito: tem quem vá direto, quem compare preços e quem leve um item só na mão (`JEITO`). A dificuldade está em `OLHO`, no começo de `js/furto.js`.

## Modo criança

Liga e desliga por uma chave na tela inicial. São os mesmos dois modos, para crianças de até uns 4 anos, em `js/crianca.js`. Ninguém desiste, não dá para perder e a voz do próprio aparelho diz o que fazer e conta os pães. No pão, os pedidos vão de 1 a 6, o carrinho enche devagar e para sozinho no número certo. No caixa, em vez de conta, a criança acha a nota ou moeda igual à que aparece.

## Celular

Em `vila/` fica a tela inicial: um celular de brinquedo, com tela de bloqueio, relógio, grade de apps e barra embaixo.

- Apps: Vila, Rotina, Relógio (com espera que se vê diminuir), Contas, Ajustes, Ligar, Câmera, Fotos e Música. Cada um é um item de `vila/js/apps.js`, com o desenho em `ICONES`, e abre no mesmo palco, com o mesmo botão de voltar.
- Adultos: segure o cadeado e responda à conta. Lá ficam contatos, rotina, apps abertos, tempo de vila por dia, recompensas, sons, falas e o resumo dos últimos dias.
- Contatos, rotina, fotos e falas gravadas ficam no aparelho e, se um adulto ligar a nuvem, também nela (veja Nuvem). Quem faz a ligação é o iPhone (`tel:` e `facetime:`).

- Ajustes é o app de configurações da criança: papel de parede, adesivos, cores e ícones, ordem dos apps, sons, relógio e brilho (`vila/js/ajustes.js`).
- Atualizar: quando `versao.txt` traz uma versão nova já publicada, um ícone aparece no alto da tela de início; sem versão nova, ele não existe. Ao publicar, troque também `NOVIDADES`, em `vila/js/ajustes.js`, que ela vê depois de atualizar.
- Rotina: cada passo tem começo, fim e dias da semana. A criança só marca o passo de agora, um por vez, depois de um tempo mínimo; o que passou da hora fica como "Passou". Horários, etapas, confirmação e ajustes do dia ficam em Adultos (`vila/js/rotina-adultos.js`). Passo novo pronto: um item em `PASSOS_ROTINA` e outro em `HORA_SUGERIDA`, em `vila/js/rotina.js`, e a fala em `vila/falas/rotina/<id>.mp3`. O dia sugerido, do acordar ao dormir, está em `DIA_COMPLETO`; brincar e tempo livre só aparecem, não se marcam.
- O que eu comi (`vila/js/comida.js`): na Rotina, a criança escolhe por figuras o que comeu em cada refeição, a qualquer hora depois que ela começa. É um diário: sem moedas nem certo ou errado. Comida nova: um item em `COMIDAS` e a fala em `vila/falas/comida/<id>.mp3`.
- Liz: conversa por voz com uma IA (`vila/js/liz.js`). Só aparece depois que um adulto digita o código da família em Adultos; o código fica no aparelho. As chaves, a revisão das respostas e o limite por dia ficam no servidor dela.
- Hoje: a novidade do dia (`vila/js/hoje.js`), com história de quatro cenas, três perguntas, um desenho para pintar que vira adesivo e uma missão fora da tela. O lugar das partes não muda, só o conteúdo. Sem pacote do servidor, entra um dos três da `RESERVA`, com falas em `vila/falas/hoje/`. Em Adultos dá para ler tudo e trocar o do dia.
- Gerador da novidade: `amiga/novidades.js`, dentro do Worker `amiga-teste`. Roda de madrugada por agendamento, pede um pacote ao Claude, confere campo por campo, passa por uma segunda leitura (`novidades-revisao.txt`) e grava as falas no Azure. O celular só lê `/liz/novidades`; nenhum pedido dele chama o Claude. `NOVIDADES_TETO_USD` limita o gasto do mês (padrão 5 dólares). Para ligar, `servidor.js` importa `agendado` e `rota`.
- Aparelho mínimo: iOS 15.8, tela de 375x667 (iPhone 6s). O Safari dele não tem `cqw`, `cqh` nem `@container`: use `--l1` e `--a1` (1% da largura e da altura da área), medidos em `vila/js/celular.js`. A galeria mostra miniaturas e abre uma foto inteira por vez, por causa da memória.
- Contas (`vila/js/calculadora.js`): calcula como uma calculadora comum e mostra a conta com figuras. Até 20 elas aparecem uma a uma e são contadas em voz alta; tocar em uma figura também conta. De 21 a 99 viram barras de dez. "Quanto dá?" propõe contas pequenas, com total de até 4 no começo e até 20 conforme os acertos. Áudios em `vila/falas/contas/`.
- Adesivos: a criança cola, arrasta, gira e aumenta nas telas de início e de bloqueio (em Ajustes) e nas fotos (em Fotos, que guarda uma cópia). Para criar um, acrescente um item em `ADESIVOS`, em `vila/js/adesivos.js`; preço 0 já vem livre.
- Hora falada: tocar em qualquer relógio diz a hora, e o desenho acompanha a fala (`vila/js/hora.js`, áudios em `vila/falas/horas/`). O celular mostra 12 horas, para o número ser igual ao que a voz diz.

### Nuvem

Há um conjunto de dados só, igual em todos os aparelhos da família, sem escolher nada nem apertar para sincronizar. O aparelho é reconhecido uma vez, quando um adulto digita o código da família (na Liz ou no alto de Adultos), e nunca mais.

- `vila/js/nuvem.js` compara `Vila.e` com a última versão juntada e põe só as mudanças em um `MergeableStore` do TinyBase 10.1.0 (licença MIT), que resolve o encontro de dois aparelhos: em cada item vale a mudança mais recente. Moedas, minutos e atividades são somados por aparelho, para nada se perder.
- Campo novo em `novo()`, no `progresso.js`, já vai junto. Se ele não puder ser misturado campo a campo, acrescente em `BLOCO`. `liz` e o pacote do dia ficam só no aparelho.
- Cada pessoa da casa é um item, pelo `id`, e a posição dela é outro. Por isso o `id` não muda, não se repete e não leva `|`.
- Um aparelho novo que já tinha dados se junta aos outros (`une`): o que só existia nele entra, as moedas se somam e, no que existe nos dois, vale o da nuvem. Se a pessoa `eu` foi mudada nos dois, a de lá fica e a daqui vira mais uma.
- Sem internet tudo funciona igual; as mudanças ficam guardadas e vão depois. O que chega entra só nas telas de início e de bloqueio, nunca no meio de uma atividade.
- O servidor guarda uma cópia por dia, dos últimos 7, e o que cada aparelho tinha antes de se juntar, por 30 dias. Servem só para socorro, pelo painel da Cloudflare.
- `FORMATO`, em `nuvem.js` e em `servidor.js`, sobe quando o jeito de guardar muda: o celular antigo para de enviar até ser atualizado, sem perder nada. Publique o servidor primeiro.
- Servidor em `nuvem/`: Worker `celular-guarda`, com D1 (progresso, cópias) e KV (fotos e falas), chamado pelo Worker `celular` em `/guarda/*`. O código da família é conferido no Worker da Liz; cada aparelho recebe um passe próprio, e o banco só guarda o resumo dele. As tabelas estão em `nuvem/esquema.sql`.
- `nuvem/celular.mjs` é o Worker `celular`, que atende o endereço do celular e repassa `/liz/*` e `/guarda/*`.
- Testes: `node --test nuvem/servidor.test.mjs`.

### Vila

O app Vila tem a Casa, a Escola e o Mercado, para explorar e criar, e três lugares com atividades curtas: Pares, Pintar e Jardim, uma respiração guiada. Nada tem cronômetro nem derrota.

- Cada atividade terminada rende uma estrela do dia e 5 moedas. A terceira estrela traz um presente de 10 moedas. As moedas compram enfeites e céus, que também servem de papel de parede.
- Pares, Pintar e Jardim são feitos com o Phaser 4.3.0 (`vila/js/phaser-4.3.0.min.js`, licença MIT), sobre uma base comum, `vila/js/jogos.js`. Um jogo novo é uma função `monta(j)` aberta com `Jogos.abre(monta, ctx)`; o começo do arquivo explica o que o `j` oferece. A base cuida do tamanho da tela, das texturas, de abrir e fechar e de menos movimento quando o iPhone pede. As telas do celular continuam em HTML.
- Figuras prontas: `vila/js/figuras-prontas.js` tem 39 desenhos do Fluent Emoji, da Microsoft (licença MIT). Prefira um recurso pronto com licença livre a fazer outro.
- O desenho pintado se mexe no fim: veja `mexe` e `jeito` em `vila/js/pintar.js`.
- A vila é uma rua (`vila/js/rua.js`): um lugar no meio, um pedaço dos vizinhos dos lados e árvores no começo e no fim. A criança passeia arrastando a rua, com o Embla Carousel 8.6.0 (`vila/js/embla-8.6.0.umd.js`, licença MIT), ou arrastando a menina; levada até a construção, ela entra. Tocar no lugar também abre. A rua abre onde ela parou, guardado só no aparelho.
- Para criar um lugar, acrescente um item em `vila/js/lugares.js` e a construção em `CASAS`, em `vila/js/desenhos.js`. Um jogo em outra página carrega `vila/js/progresso.js` e chama `Vila.concluiu('id do lugar')` no fim. A rua cresce sozinha, na ordem da lista.
- Falas: as frases ficam em `vila/js/voz.js` e os áudios em `vila/falas/<id>.mp3`, com os ids em `vila/falas/lista.json`. Uma gravação feita na área dos adultos tem preferência. Não há voz sintética.

### Casa

A Casa é um mundo em Phaser com quarto, banheiro, cozinha, sala e sala de cinema. A criança anda tocando no chão, mexe nos móveis, arruma tudo do jeito dela, cria personagens e pratica tarefas de verdade. Fica em `vila/casa/`.

- `dados.js` tem cômodos, móveis, preços e atividades; `mundo.js`, o passeio; `vida.js`, o que os moradores fazem sozinhos, o que abre, a luz, a comida e as brincadeiras; `atividades.js` e `higiene.js`, as seis atividades; `gente.js`, os personagens; `casa.js`, as telas em volta.
- Ligação com a Rotina: a atividade do passo de agora fica destacada e, no fim, "Agora de verdade!" abre a Rotina. Brincar na Casa nunca marca o passo. O quadro do quarto mostra o dia, com estrela no que foi feito de verdade.
- Tudo o que ela cria fica em `Vila.e.casa`: `gente` (até 20 personagens), `moveis` (onde cada um está; 0 é guardado), `tem` (comprados) e `cor` (parede e chão). O nome gravado com a voz fica no Banco, em `falas`, como `gente-<id>`.
- Os nomes podem ser de pessoas reais: ficam só no aparelho e na nuvem da família. Nunca os mande para outro serviço, nem para registros de erro.
- **Jogo que nasce de um objeto:** `JOGOS_DO_MUNDO`, em `dados.js`, liga cada objeto aos ids de `LUGARES` ou `APPS`. A criança toca na escrivaninha, escolhe, a câmera chega perto e o jogo abre com `abreDoMundo` (`js/vila.js`); ao sair, ela está de novo no mesmo lugar. O que o adulto esconde não aparece. Os dois últimos desenhos terminados em Pintar ficam na parede do quarto (`Vila.e.casa.quadros`).
- Vida própria: `vida`, em cada lugar de `MUNDO`, lista o que os moradores fazem em cada fase do dia, em textos curtos como `'mesa:mesa:sopa'`. A fase vem do passo de agora da Rotina ou, sem passo, do relógio. À noite a casa dorme e as luzes se apagam. Ninguém fica triste nem com fome, e nada chama a criança de volta.
- Corpo e cabelo de cada personagem (`gente.js`): `idade` (de bebê a avós), `alt`, `corpo`, `preso` (penteado) e `enfeite` são opcionais. Quem não tem esses campos continua com o desenho de sempre. `corpoDe(p)` dá as medidas, e `t` segue dizendo só se é criança ou adulto, para as regras do fogão e da piscina. Cabelo novo do Avataaars: a lista em `ferramentas/avatar.mjs` e o grupo em `GRUPOS_CABELO`.
- Quem fica em cada lugar: `em`, em cada personagem, lista os lugares onde ele aparece. Criar alguém começa com `em: []`, e a criança chama ou se despede em Personagens, pela porta da sala ou pelo Tchau de quem ela toca. Despedir-se nunca apaga; só "Apagar este personagem" tira de `gente`.
- Comer: `mordida.js` leva a comida à boca, tira um pedaço a cada mordida e deixa o prato vazio. Bebida baixa no copo, e sopa, no prato fundo. Quando ela come à mesa, quem está perto vem comer junto. Com comida na mão e alguém por perto (até três), ela escolhe entre comer e dividir, em qualquer lugar: a comida vira partes iguais, contadas em voz alta, e cada um come a sua. O que não se corta (`PORCAO`), as bebidas e a sopa viram porções menores. Bicho só come a comida dele: com a de gente, vira o rosto com carinho.
- Andar: ela arrasta o personagem com o dedo (`andaComDedo` e `soltou`, em `mundo.js`), e ele caminha atrás do dedo, desvia dos móveis e passa de um cômodo a outro. Solto em cima de um objeto, usa o objeto. Vale para todos os personagens. Tocar no destino também funciona, e só o toque no balão abre uma atividade.
- Ser outra pessoa: tocar em alguém oferece virar essa pessoa. `euDaCasa()` diz quem ela é agora, e `elaMesma()`, a personagem dela; as atividades usam `euDaCasa()`. Fica só na memória, moedas e progresso são sempre dela, e o botão "Ser eu" aparece enquanto ela é outra pessoa. Bicho não entra na troca. Sendo um adulto, ela é o adulto do fogão e da piscina. Comida nova só precisa estar em `DE_COMER`, em `vida.js`, e em `figuras.js`.
- O que abre: `ABRE`, em `vida.js`, diz que pedaço do desenho de cada móvel é gaveta ou porta e o que tem dentro. Geladeira e forno abertos são figuras do conjunto `aberto`.
- Segurança: o fogão só liga com um adulto do lado. O mesmo vale para faca, remédio, tomada, sair e piscina em qualquer lugar novo. No banheiro, porta e cortina ficam fechadas e só os objetos aparecem. Comer não dá moedas.
- Sala de cinema (aberta; para fechar, ponha `false` em `CINEMA_NA_CASA`, em `dados.js`): o telão, ou sentar na poltrona com a pipoca, apaga a luz e abre `abreCinema` (`vila/cinema/`). Assistir e fazer pipoca não dão moedas. Com os filmes do dia vistos, a casa diz que o cinema abre amanhã e oferece outra coisa.
- Móvel novo: acrescente o modelo no conjunto `casa` de `ferramentas/moveis.mjs`, gere `moveis.webp` e `moveis.js`, e dê nome e preço a ele em `NOMES_MOVEL` e `LOJA`.
- Atividade nova: uma função em `atividades.js`, com o `kit(j)` (arrastar ou tocar, dica e instrução), e um item em `ATIVIDADES`, com o móvel onde ela aparece e os passos da Rotina a que corresponde. Falas em `vila/falas/casa/`.
- A ajuda chega aos poucos, em `k.dica`: primeiro a criança tenta, depois a peça se mexe e só então uma mão mostra. `Vila.e.casa.sabe` conta, por passo, quantas vezes foi sem a mão, e a espera cresce com isso. Quem termina sem a mão ouve "Você fez tudo sozinha!". Em um passo que não usa `k.solta`, chame `k.aprendeu()` quando ele acabar.
- Banheiro (`higiene.js`): dois caminhos, escolhidos por figura, sempre só com objetos. Descarga e mãos andam juntas: depois da água, a pia chama, na atividade e no passeio, e os moradores fazem o mesmo.
- A Escola (`escola.js`) usa o mesmo passeio, com entrada, sala de aula e pátio, e quatro atividades: arrumar a mochila pela lista, montar o nome de um personagem com letras, pedir ajuda levantando a mão e esperar a vez no escorregador. Cada personagem diz em `em` os lugares onde aparece; a professora chega na primeira visita e pode ser mudada.
- O Mercado (`mercado.js`) tem entrada com padaria, frutas, prateleiras e caixa. As tarefas seguem a ordem de verdade: a lista enche `Vila.e.casa.carrinho`, o caixa passa tudo para `Vila.e.casa.sacola`, e a Casa ganha a atividade de guardar. `proxima`, em cada lugar, diz qual tarefa continua a anterior. Com a prática, a lista fica só com palavras e as contagens vão até 20. Produto novo: `PRODUTOS`, figura em `figuras.js` e fala em `vila/falas/comida/`. O balcão da padaria abre o Correria no Mix.
- O Parque aquático (`parque.js`) tem entrada, piscina, toboágua e areia. `proxima` chama para se preparar (protetor, colete e água) uma vez por dia, em `Vila.e.casa.protetor`. Entrar na piscina ou no toboágua chama um adulto antes, sempre. Os patinhos vão até 20, o toboágua conta os degraus e espera o sinal verde, e o castelo que ela monta fica em `Vila.e.casa.castelo` e aparece no lugar. `traje` muda a roupa de quem está ali, sem mexer no personagem.
- A Padaria (`padaria.js`) tem balcão com vitrine, cozinha e mesinhas. Fazer pão vai de lavar as mãos até o forno, que só o adulto mexe; a última fornada fica em `Vila.e.casa.fornada` e aparece na vitrine. O bolo que ela enfeita fica em `Vila.e.casa.bolo` e aparece no pedestal. Atender é contar o que cada pessoa pediu, até 10 de cada, uma ou duas coisas por vez. Faltam gravar as falas `padaria/oi`, `tigela`, `amasse`, `forma`, `adulto`, `enfeite`, `pedido` e `quem`: o código já as pede, e sem elas fica o texto. O cardápio na parede abre o Correria.
- O Shopping (`shopping.js`) tem entrada, loja de brinquedos, loja de roupas e praça de alimentação. O brinquedo comprado fica em `Vila.e.casa.tem`, como `brinquedo-<figura>`, e aparece no quarto; brinquedo novo é um item em `BRINQUEDOS`. O preço vai de 2 a 20 e, com a prática, chegam as notas de 5 e 10; o dinheiro é de faz de conta e não gasta as moedas da vila. No provador, a roupa só muda se ela tocar em "Vou levar!". O lanche tem senha, e volta com ela na mão para a praça. "Pedir ajuda" treina parar, achar quem usa crachá e dizer o nome. `usos` liga a um objeto um jeito próprio de usar, como a escada rolante e o cavalinho, que vale também para quem ela arrasta. Faltam gravar as falas `shopping/oi`, `escolha`, `prove`, `senha`, `pare`, `cracha` e `nome`.
- `montaLivre`, em `atividades.js`, serve para tudo que ela monta do jeito dela, como o castelo e o bolo.
- Lugar novo no mundo: um item em `MUNDO` (cômodos, base, atividades, falas e desenhos), um conjunto em `ferramentas/moveis.mjs`, e um item em `js/lugares.js` que abre com `abreCasa(c, '<id>')`.
- Tudo foi feito com recursos prontos de licença livre, listados em `vila/casa/LICENCAS.txt`.

### Cinema

O cinema fica em `vila/cinema/`. A criança liga a tela no controle remoto, troca de canal, escolhe um filme e assiste. Só aparece o que um adulto liberou, sem Shorts, sem busca e sem reprodução automática.

- `cinema.js`: `abreCinema(ctx)` é a tela, e `Cinema` tem `pronto()`, `resta()` (filmes que faltam hoje) e `comecado()`. `comeco.js` traz os dois primeiros canais; `adultos.js`, a parte de Adultos.
- Os ajustes ficam em `Vila.e.cinema` (canais, filmes tirados, filmes por dia, duração máxima), e o que foi visto, em `dias[...].cine`. Trocar de canal não gasta nada; dar o play gasta. Filme pela metade pode ser terminado no mesmo dia sem gastar outro.
- Cada canal mostra quatro filmes por dia, e a pipoca acaba junto com o filme. No fim o player é removido, para não oferecer outro vídeo.
- Termos do YouTube: nada por cima do player, nem bloqueio de anúncio ou link, nem prêmio por assistir. Por isso o cinema nunca chama `Vila.concluiu`.
- Outros canais: Worker `celular-cinema`, em `cinema-servidor/`, com D1 (`esquema.sql`) e a chave da YouTube Data API no segredo `YOUTUBE_KEY`, chamado pelo Worker `celular` em `/cinema/*` (binding `CINEMA`). Sem ele, valem os filmes de `comeco.js`. Testes: `node --test cinema-servidor/servidor.test.mjs`.
- Falas em `vila/falas/cinema/`: ligue, escolha, toque, fim e amanha.

## A loja inteira (fora do menu por enquanto)

Para voltar ao menu, mude `LOJA_INTEIRA` para `true` em `js/jogo.js`.

- Toque no cliente da frente para atender. Toque de novo com a barrinha no verde: termina na hora e rende gorjeta.
- Prateleira vazia: toque nela (ou no aviso) para o Gustavo repor.
- Ladrão de café: toque nele para o Gustavo correr atrás.
- Lívia e Cecilia: toque nelas e todos os clientes recuperam a paciência.
- No computador, as teclas 1 a 4 atendem os postos e Esc pausa.

O progresso do Correria no Mix fica salvo no próprio aparelho.

## Arquivos

- `index.html`: página e desenho dos personagens
- `js/loja.js`: desenho da loja em perspectiva e caminhos
- `js/jogo.js`: regras, dias, melhorias e telas
- `js/pao.js`: modo Balcão do pão
- `js/som.js`: sons
- `css/`: estilos

Não precisa instalar nem compilar nada: é só abrir o `index.html`. Para calibrar a dificuldade, veja `duracao`, `intervalo`, `meta`, `POSTOS` e `MELHORIAS` em `js/jogo.js`.

A fonte Baloo 2 usa a licença SIL OFL (`fontes/LICENCA-Baloo2.txt`).

## Publicar uma versão nova

Aumente o número do `?v=` nos arquivos do `index.html` e do `vila/index.html` e coloque o mesmo número em `versao.txt`. Quem estiver com o jogo aberto recebe a versão nova sozinho, ao passar pela tela inicial. No celular, o botão de atualizar fica em Ajustes e na área dos adultos.
