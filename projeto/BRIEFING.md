# Correria no Mix — nova geração: briefing do diretor

Reconstrução completa. A essência fica; todo o resto pode ser reinventado. Este arquivo é a direção central: em caso de conflito, vale o que está aqui, depois GDD.md, depois ARTE.md e ARQUITETURA.md.

## O que o jogo é
Um mercadinho de bairro brasileiro, o Mix da Vila, tocado por uma equipe que é quase uma família. O jogador faz a loja funcionar na hora da correria: ninguém sai sem ser bem atendido e nada sai sem pagar. Tom: carinho, humor, correria gostosa. Tudo em português do Brasil, com frases curtas.

## Elenco (identidade obrigatória, reconhecível à primeira vista)
- **Gustavo**: dono, barba cheia, cabelo castanho, camiseta preta, jeans. Fica lá dentro e aparece nos momentos decisivos. Meio esbaforido.
- **Rachel**: padaria. Loira, cabelo liso comprido, óculos redondos vermelhos, blusa rosa, avental preto, jeans, tênis branco. Alegre, sorriso largo.
- **Tatiane**: frios. Cabelo castanho bem escuro, liso, na altura dos ombros, com franja; pintinha na bochecha, batom vermelho, cílios marcados; blusa e avental pretos, jeans, tênis amarelo. Sem óculos.
- **Vitoria**: caixa 1. Pele morena, cabelo escuro preso de lado com prendedor amarelo, blusa verde-água, avental preto, tênis amarelo. O humor dela varia (emburrada, entediada, impaciente, irritada, cansada), mas NUNCA fica feliz. É a piada da loja.
- **Kethelyn**: caixa 2. Bem magra, óculos grandes redondos, mechas loiras, rabo de cavalo com elástico rosa, blusa roxa, avental preto, tênis rosa. No tempo livre mexe no celular, faz cara 😐, dança ou espana; larga tudo quando chega cliente.
- **Lívia** (criança, uns 4 anos, cabelão cacheado volumoso, laços amarelos, camiseta verde-clara, short preto) e **Cecilia** (menor ainda, cachinhos curtos, laço rosa, camiseta rosa, short vermelho): correm pela loja.
- Clientes variados: idade, corpo, tom de pele, cabelo, roupa, jeito de andar e de comprar. Comportamento suspeito nunca pode ter relação com aparência.
Os desenhos atuais estão em /opt/estudio/ref/personagens.png.

## A loja (planta que precisa continuar reconhecível)
Medidas em metros, em js/loja.js: 9 de largura (X, 0 = parede das geladeiras) por 16 de fundo (Z, 0 = rua). Rua e calçada; dois caixas paralelos na frente à esquerda, freezer de sorvetes, corrente zebrada, pilha de caixas à direita; geladeiras de bebidas com engradados vermelhos em cima na parede esquerda; três gôndolas compridas pretas; ponta de café; prateleira na parede direita; no fundo a porta do estoque/forno, carrinho de pães, ilha de congelados, vitrine acesa da padaria, frios, mortadelas penduradas; paredes de bloco claro, faixa de cimento queimado, piso de cimento, trilhos de LED pretos. Referências: /opt/estudio/ref/loja-retrato.png e loja-paisagem.png.

## O que o dono do jogo já disse gostar ou não (vale ouro)
- Interagir direto nos objetos da loja, sem botões soltos. Entender o que fazer sem texto.
- O prazer do tempo certo: tocar para parar de encher na hora exata.
- Surpresas (pedidos absurdos, de vez em quando).
- Descobrir por observação. Indicador apontando o culpado "ficou escancarado"; excesso de distração "ficou poluído e ruim de jogar". Os primeiros casos são claros, e a dificuldade cresce aos poucos.
- Consequência: quem sai paga; quem foi acusado à toa larga as compras; quem furta aperta o passo para a porta.
- Sequência de cena que faz sentido: ninguém some, ninguém atravessa ninguém, cestinha não sai da loja.
- Clientes com jeito próprio: um vai direto, outro compara preços, outro leva um item na mão.
- Personagens com vida própria (a dupla Vitoria e Kethelyn).
- Um modo para criança de até 4 anos (a Lívia joga!): mais lúdico, sem perder, voz, ligado pela tela inicial.
- Toque duplo não pode dar zoom na página.

## Limites reais
- Celular primeiro, em pé e deitado, com um polegar; também mouse e teclado. Site estático no GitHub Pages, sem servidor.
- WebGL2 com Three.js 0.188. Sem WebGL2, tela explicando de forma gentil.
- Meta: 60 quadros em iPhone recente, 30 em Android intermediário, com níveis de qualidade automáticos. Download total até 12 MB; jogável em até 6 MB.
- Sem baixar modelos, texturas ou músicas prontos de terceiros, exceto a captura de movimento CMU (livre), em https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/ . Todo o resto é feito por nós.
- Estúdio: Blender 5.3 sem tela em /opt/estudio/bl/bin/python (módulo bpy, com Cycles na CPU, 4 núcleos), com numpy, scipy e pillow; Node 22; npm; ffmpeg; Playwright com Chromium (WebGL por software: lento, serve para verificar imagem e lógica, não velocidade).
- Realismo estilizado de alto nível, como os melhores jogos de console com personagens estilizados. Nada de primitivas aparentes, bonecos genéricos ou cara de protótipo.
- Não modificar nada fora de /home/user/game, /opt/estudio e /tmp/claude-0/s/643647237244/scratchpad. Não fazer commit nem push: o diretor faz.
