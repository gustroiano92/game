# Correria no Mix: O Olho do Dono. Direção de arte

Vem depois de BRIEFING.md e GDD.md. Nomes de osso, morph, malha, arquivo e todo teto de triângulo, memória e download: ARQUITETURA.md. Quem modela, anima, ilumina ou faz interface trabalha a partir daqui.

**Como ler.** Cada receita tem um selo:
- **[V]** visto: rodei em `/opt/estudio/testes`, olhei a imagem e funciona como está escrito.
- **[P]** provar: é a direção escolhida, mas ainda sem teste. Faça um teste de 1 minuto antes de produzir em série.

**Índice.** 1 Visão · 2 Regras de ouro · 3 Achados que mexem no jogo · 4 Pessoas · 5 Rosto · 6 Cabelo · 7 Corpo e roupa · 8 Rig · 9 Elenco · 10 Clientes · 11 Paleta · 12 Materiais · 13 Loja, área por área · 14 Produtos e marcas · 15 Luz · 16 Tempo real · 17 Partículas · 18 Qualidade e pós · 19 Orçamentos · 20 Interface · 21 Erros que denunciam protótipo · 22 Ordem de produção e arquivos

---

## 1. Visão

**Uma frase:** o mercadinho da esquina visto com o carinho de quem trabalha nele, como um curta de animação: gente de rosto grande e expressivo, materiais de verdade, luz de fim de tarde entrando pela porta de aço.

| É | Não é |
|---|---|
| Formas simplificadas com superfície rica: pão com pestana, jeans com dobra, lata com friso | Primitiva com cor chapada |
| Cor saturada nas **coisas da vida** (produto, roupa, fruta, letreiro) sobre fundo calmo (cimento, bloco claro, aço preto) | Tudo colorido ao mesmo tempo |
| Quente: madeira, papel pardo, luz de vitrine | Branco de farmácia |
| Brasil de verdade: engradado vermelho, porta de aço, cimento queimado, extintor, caneta na orelha, chinelo, calendário, placa escrita à mão | "Mercado americano", nome em inglês, neve, abóbora |
| Imperfeição feita à mão: caixa torta 3 graus, etiqueta colada enviesada, pilha desalinhada | Sujeira, ferrugem, tristeza |

**Reconhecível em relação ao original.** Dez coisas que não podem sumir: engradados vermelhos em fila sobre as geladeiras pretas; portas acesas de bebida; três gôndolas pretas; caixas de papelão em cima da primeira; faixa cinza de cimento queimado no alto do fundo; vitrine amarela acesa da padaria; mortadelas vermelhas no varal; freezer azul e amarelo; corrente zebrada; retângulo de trilhos de LED.

**Hierarquia do olhar, em toda câmera:** 1º rosto e mãos de quem está em cena; 2º o objeto de trabalho; 3º a pessoa no corredor do fundo; 4º produtos; 5º o resto. Se um cartaz chama mais que uma mão, o cartaz está errado.

---

## 2. Regras de ouro

1. **A malha é uma função.** Cabeça, cabelo e corpo nascem de scripts paramétricos (`cabeca.py`, `cabelo.py`, `corpo.py`). Mudar um rosto é mudar um número. Nunca editar malha à mão nem guardar `.blend` como fonte.
2. **Silhueta antes de detalhe.** Cada pessoa é reconhecida em preto a 90 px de altura.
3. **Nada de aresta viva.** Todo objeto tem chanfro com 2 segmentos: 12 mm em móvel, 3 mm em embalagem, 1,5 mm em papel e chapa.
4. **O amarelo da etiqueta (`#FFD92E`) é reservado** à etiqueta de preço. Nenhuma roupa, pertence, acessório ou placa usa esse tom. Prendedor da Vitoria, tênis e laços usam o amarelo-ouro `#F7B90A`, e **nenhum cliente tem peça amarela da cintura até o bolso**.
5. **Preto nunca é preto.** O preto mais escuro de um material é `#1B1C20` (avental) ou `#34363D` (móveis). Abaixo disso, a sombra vira buraco **[V]**.
6. **A peça principal se mexe por uma causa.** Nenhum balanço decorativo.
7. **Uma ideia por objeto.** Rótulo tem um nome grande, um desenho e uma faixa. Placa tem uma palavra.

---

## 3. Achados dos testes que mexem no jogo

Todos já decididos e levados para o GDD. As medidas são do teste em Three.js com as câmeras do Anexo B do GDD.

1. **Rachel sai cortada em pé.** Na câmera da padaria em retrato (p X 5,62, campo 46°, 390 x 844), a meia largura no plano dela é 0,65 m. Com ela em X 4,95, metade do corpo fica fora. Em X 5,20 ela caberia, mas taparia o peito e metade do rosto do cliente da frente (X 5,05). **Decidido: Rachel em X 6,05**, do outro lado da assadeira (5,45 a 5,65), de três quartos para ela. Calculado em pé e deitado: Rachel inteira, rosto e peito do cliente 100% livres, corredor 3 livre.
2. **Padaria e frios mostram as costas.** O rosto da Rachel e da Tatiane quase não aparece ali. Solução de arte: (a) cabelo, laço e alças do avental nas costas são peças de primeira linha; (b) elas trabalham com o tronco virado uns 35° para a câmera; (c) a cabeça vira para o ombro, olhando para nós, em `CHEGOU`, no Cravou e na conversa.
3. **O avesso do balcão é o maior objeto da tela** nessas duas câmeras: ocupa cerca de 40% da altura em pé. Precisa ser cenário de verdade: ver 13.7.
4. **Tamanho da etiqueta.** Uma pessoa no meio do corredor tem 141 a 174 px de altura, ou seja, cerca de 1 px por centímetro. A etiqueta de preço no produto mede **70 x 45 mm**, com fio preto de 3 mm, (em pé, 45 x 70, nas embalagens estreitas). Fica na ponta que sobra para fora da roupa: `pista(n)` é a fração do **produto** à mostra, e na `janela(n)` a etiqueta aparece inteira. Menor que isso não existe na tela.
5. **O teto precisa existir** para as câmeras de dentro e de frente; sem ele aparece céu acima da parede do fundo. Teto de face única olhando para baixo: some sozinho na visão geral. Ele também precisa estar no assado, senão o céu lava a loja.
6. **Luz principal acompanha a câmera.** Com direção fixa no mundo, o cliente visto de trás do balcão fica com o rosto apagado. A direção da luz de gente é definida por câmera (seção 16.2) **[V]**.

---

## 4. Pessoas: proporção e forma

**Estilo:** adultos com cerca de 5,2 cabeças de altura, crianças com 3,2 a 3,6. Cabeça grande, mãos 10% maiores que o natural, pés curtos e gordinhos, pescoço fino, corpo quase realista na roupa. Olho grande dá leitura; roupa com dobra dá verossimilhança.

**Linguagem de forma** (o que a silhueta diz):

| Pessoa | Forma mãe | Tradução |
|---|---|---|
| Gustavo | Barril | Tronco oval, ombro caído, barba em V |
| Rachel | Gota aberta | Cabelo que desce e abre, braço sempre aberto |
| Tatiane | Sino | Corte reto na altura do ombro, postura ereta |
| Vitoria | Vírgula | Quadril deslocado, rabo de lado, ombros arriados |
| Kethelyn | Palito com dois aros | Tudo fino, óculos enormes, rabo alto |
| Lívia | Pompom | A cabeleira é mais larga que os ombros |
| Cecilia | Bolinha | Barriga à frente, passo de quem aprendeu a correr ontem |

**Medidas (m).** `alt` sem contar o volume do cabelo; `cab` do queixo ao topo do crânio. Os valores são meia largura, exceto alturas. Tudo **[V]** em `t3_corpo.png`, já com a cabeça 7% maior.

| | alt | cab | cabeças | ombro | cintura | quadril | braço (raio) | coxa (raio) | barriga |
|---|---|---|---|---|---|---|---|---|---|
| Gustavo | 1,80 | 0,337 | 5,3 | 0,205 | 0,185 | 0,180 | 0,052 | 0,085 | +0,055 |
| Rachel | 1,66 | 0,321 | 5,2 | 0,158 | 0,118 | 0,158 | 0,036 | 0,072 | 0 |
| Tatiane | 1,64 | 0,319 | 5,1 | 0,160 | 0,124 | 0,164 | 0,037 | 0,075 | 0 |
| Vitoria | 1,68 | 0,319 | 5,3 | 0,165 | 0,126 | 0,166 | 0,038 | 0,076 | 0 |
| Kethelyn | 1,67 | 0,312 | 5,3 | 0,140 | 0,092 | 0,122 | 0,026 | 0,054 | 0 |
| Lívia | 1,04 | 0,289 | 3,6 | 0,098 | 0,090 | 0,098 | 0,026 | 0,050 | +0,012 |
| Cecilia | 0,86 | 0,270 | 3,2 | 0,088 | 0,092 | 0,095 | 0,027 | 0,050 | +0,020 |

Linhas do corpo, como fração da altura do queixo `ch = alt - cab`: gancho 0,575 (criança 0,50); cintura 0,755 (0,70); joelho 0,52 do gancho; ombro `ch - 0,055` (criança `ch - 0,035`). Braço 0,152 x alt, antebraço 0,132 x alt. Pé 0,158 x alt (criança 0,175).

---

## 5. Rosto

Fonte: `/opt/estudio/testes/cabeca.py`. Imagens: `t1_a.png`, `t2_elenco.png`, `t8_humores.png`.

### 5.1 Construção **[V]**
1. **Cubo-esfera** 16 x 16 por face (LOD1) ou 32 x 32 (LOD0). Na face da frente, dois blocos de 6 x 6 (olhos) e um de 8 x 4 (boca) são trocados por **anéis concêntricos**; embaixo, um bloco 8 x 8 vira o pescoço. É topologia de animação sem modelar à mão, idêntica em todas as cabeças e expressões.
2. **Volume** = máximo suave de dois elipsoides (crânio e mandíbula) mais saliências gaussianas: maçã, queixo, arcada, nariz (ponta, duas asas, ponte).
3. **Pálpebra** são os 5 anéis internos do olho presos a uma casca de 1,06 a 1,115 vezes o raio do globo. Piscar desliza a borda; os anéis do meio seguem 25, 50, 75 e 100%. Com menos anéis, o globo fura a pele: aconteceu.
4. **Pele em volta** sobe sobre a casca com máximo suave (k = 0,05) e recebe 15 passadas de Laplace com peso (6 na malha leve), prendendo pálpebra e lábio. Sem isso, o olho parece colado.
5. **Lábio** são 6 anéis com arco de cupido e volume, mais 3 anéis para dentro formando a boca. A mandíbula gira 0,30 rad em torno de (0; 0,06; -0,12).
6. **Peças soltas:** globo ocular, dentes de cima (arco único, sem riscos entre os dentes), língua, sobrancelha (fita que segue a pele), cílios (4 a 6 tufos mais a linha), orelhas, óculos.

### 5.2 Parâmetros (altura da cabeça = 1)

| Parâmetro | Mulher adulta | Gustavo | Crianças |
|---|---|---|---|
| Raio do globo / largura da abertura | 0,120 / 0,112 | 0,108 / 0,100 | 0,138 a 0,142 / 0,128 |
| Abertura em cima / embaixo | 0,092 / 0,072 | 0,074 / 0,060 | 0,112 / 0,090 |
| Olho em X / Z | 0,150 / 0,030 | 0,150 / 0,030 | 0,165 / -0,02 a -0,045 |
| Boca em Z / meia largura | -0,238 / 0,098 | igual | -0,262 / 0,085 |
| Nariz: saliência / largura | 0,066 / 0,034 | 0,082 / 0,042 | 0,046 / 0,030 |
| Maçã | 0,016 a 0,034 | 0,018 | 0,050 a 0,060 |

**Olho:** esclera `#F6EFE9`, nunca branco puro; íris com 56% do raio visível, fio radial, mais clara embaixo, anel escuro; pupila 28%; **dois brilhos pintados** (grande em cima à esquerda, pequeno embaixo à direita) que não dependem da luz. A íris encosta na pálpebra de cima. A esclera fica **fora** da oclusão assada, senão o olho fica cinza **[V]**.

### 5.3 Morph targets
Doze morphs, por reavaliação da mesma função. Os do teste foram exportados e lidos no Three.js **[V]**; os outros já existem como parâmetro.

`pisca_L` · `pisca_R` (separados: o olho fechado do Gustavo é marca dele) · `sorri` (negativo = boca para baixo) · `abre` · `bico` · `brava` · `sob` (sobrancelha sobe) · `arreg` (arregala) · `triste` · `pal` (pálpebra a meio) · `palinf` · `torto` (canto da boca)

Fala não tem morph próprio: é `abre` e `bico` no compasso do murmúrio.

- **Olhar é osso ou rotação do globo**, nunca morph. Limite de 28° para os lados, 20° para cima e para baixo; passou disso, vira a cabeça.
- LOD1 leva só `pisca` (os dois olhos; parcial faz as vezes de `pal`), `sorri`, `abre`, `brava`, `sob`. LOD2 não tem morph: troca a textura da boca se precisar.
- No Blender 5.3 a shape key **nasce valendo 1**. Zerar logo depois de criar, senão todos os rostos saem somados **[V]**.
- Sobrancelha, cílios e dentes recebem os mesmos morphs, com o mesmo nome.

### 5.4 Receitas de expressão

O nome entre crases é o de `EXPRESSOES` na ARQUITETURA.

| Expressão | Números | Quando |
|---|---|---|
| Rachel, padrão: `radiante` | sorri 1, abre 0,42, sob 0,25 | Quase sempre |
| Tatiane, `orgulho` | sorri 0,55, pal 0,12 | Cravou |
| Vitoria `emburrada` | pal 0,48, sorri -0,45, brava 0,42, torto 0,35 | Padrão |
| `entediada` | pal 0,72, sorri -0,12, torto 0,2, olhar para baixo e para o lado | |
| `impaciente` | pal 0,30, sorri -0,30, brava 0,55, torto 0,7, olhar 0,7 de lado | |
| `irritada` | pal 0,35, palinf 0,6, sorri -0,8, brava 1 | |
| `cansada` | pal 0,62, palinf 0,3, sorri -0,35, triste 0,9, abre 0,06 | |
| `quase`, o tremor (dia redondo) | emburrada, mas torto vai a -0,75 e sorri a 0,10 por 0,5 s | A piada |
| Kethelyn, `caraDeNada` | pal 0,18, sorri 0, sob 0; olhar parado | Tempo livre |
| Gustavo, `esbaforido` | sorri 0,55, abre 0,25, triste 0,22, sob 0,2 | Padrão esbaforido |
| Culpa engraçada, `vergonha` | sorri 0,4, abre 0,15, sob 0,8, triste 0,6, olhar foge | `PEGO` |
| Procurando, `procura` | sob 0,7, bico 0,3, torto 0,2 | `PROCURA` |

As seis da Vitoria foram vistas lado a lado e se distinguem **[V]** (`t8_humores.png`). **Regra:** `sorri` da Vitoria nunca passa de 0,10.

Vida mínima, em código: piscar a cada 2,5 a 6 s (fecha em 70 ms, abre em 130 ms, 15% duplas); microssalto do olhar a cada 0,8 a 2 s; o olho chega ao alvo 80 ms antes da cabeça.

---

## 6. Cabelo

Fonte: `cabelo.py`. **Mechas**, não fios nem placas com transparência: não há ordenação de alfa e o celular agradece.

1. **Touca:** cópia da pele com +0,012 onde há cabelo, um tom mais escuro que a mecha. Copiar a **pele com relevo**, não o crânio liso, senão ela atravessa a testa. A borda escorrega até a linha do cabelo por busca binária: sem dente de serra **[V]**.
2. **Mecha:** perfil de folha com 6 pontos e dois frisos, varrido por uma guia que anda sobre o crânio e cai com gravidade, empurrada para fora da cabeça e dos ombros. Alisar a guia 3 vezes, senão quebra em quina no ombro **[V]**.
3. **Ponta:** cabelo liso termina em 42 a 62% da largura; ponta fina em tudo vira estalactite **[V]**.
4. **Janela do rosto:** abaixo da testa, a guia não entra em |x| menor que 0,325.
5. **Raiz:** a mecha nasce com 35% da espessura e enterrada na touca. Degrau na linha da testa é defeito conhecido do teste (Vitoria, Kethelyn): resolver na produção começando a mecha 0,03 atrás da linha.
6. **Textura única** de 128 px em tons de cinza: 40 a 100 fios ao longo da largura, raiz 20% mais escura, contraste baixo. Contraste alto em cabelo loiro parece madeira **[V]**. A cor vem do vértice.
7. **Oclusão do cabelo é calculada, não assada:** 0,52 na raiz a 1,0 em 0,075 de distância do crânio. A assada por vértice mancha **[V]**.
8. **Toda malha tem UV de verdade.** UV constante dá derivada zero e vira chuvisco no Three.js com anisotropia **[V]**.

| Pessoa | Receita | Mechas |
|---|---|---|
| Gustavo | Laterais rentes em 3 fileiras, topo penteado para o lado; **barba** de 4 fileiras de baixo para cima com pontas convergindo no queixo, costeleta e bigode de 8 mechas | 61 e 54 |
| Rachel | `liso` comprimento 1,62, repartido em 0,06, 2 camadas | 52 |
| Tatiane | `liso` 1,08, corte reto, franja de 8 mechas até 1 cm acima da sobrancelha | 60 |
| Vitoria | `puxado` para o nó em (0,24; 0,12; 0,40), rabo de 8 mechas, prendedor ouro de 6 cm | 32 |
| Kethelyn | `puxado` para trás e alto, uma mecha loira a cada três, elástico rosa | 32 |
| Lívia | `cachos` 104, hélice de raio 0,062 e 3,2 voltas, tubo de 5 lados; metade nasce no alto | 104 |
| Cecilia | `cachos` 96 curtos, 1,6 volta | 96 |

**Movimento:** uma cadeia de 3 ossos (`cabelo1` a `cabelo3`) por cabeça, com mola simples: rigidez 90, amortecimento 12, limite de 25° **[P]**. Nada de simulação de tecido.

---

## 7. Corpo e roupa

Fonte: `corpo.py`. Não existe corpo por baixo: a roupa é o corpo.

1. Peças em **tubos de seção elíptica** (tronco, manga, perna, dedo), com perfil de raios interpolado.
2. **Fundir por voxel** (camiseta 8,5 mm, calça 9,5 mm, mão 4,2 mm), suavizar 5 ou 6 vezes, deslocar as dobras, reduzir com decimate **[V]**. Uma pessoa inteira nasce em 1 a 3 s.
3. **Dobras** só onde há causa: axila, cintura, joelho, tornozelo. Seno amortecido, amplitude 3,5 a 6,5 mm, passo de 30 a 40 mm.
4. **Mão:** palma mais 4 dedos cheios e polegar, 900 triângulos no LOD0, 320 no LOD1. Raio do punho igual ao do antebraço, senão aparece degrau. A mão tem 5 poses, por osso: aberta, pinça, segura lata, segura alça, aponta.
5. **Avental:** folha recortada em 2D, projetada no corpo por raio, com 6 mm de espessura, bolso com viés `#3A3B44` e alças. **Nas costas:** alças em X e laço na cintura, obrigatórios (o teste ainda não tem).
6. **Gola:** anel de 7,5 mm colado na borda da camiseta. Gola flutuando é defeito conhecido do teste, mais visível nas meninas: usar o contorno real da borda.
7. **Bainha:** camiseta de criança passa 3 cm **por fora** do short.
8. **Tênis:** cabedal e sola separados, sola 14 mm, 3 passadas de cadarço, bico arredondado.
9. **Ombro:** a manga nasce caída. Ombro bufante envelhece a pessoa; Gustavo ainda precisa baixar 1,5 cm.

---

## 8. Rig e pesos

Receita **[V]** (`t5_rig.py`):
1. Montar todas as peças e fazer uma cópia fundida por voxel de 14 mm: o **corpo-mestre**.
2. Pesos automáticos no corpo-mestre.
3. Copiar para as peças com Data Transfer (`POLYINTERP_NEAREST`), limitar a 4 influências, normalizar.
4. Cabeça, cabelo, óculos e dentes: presos ao osso `cabeca`, sem pesos.

Manga, braço, alça e avental dobram juntos, sem buraco. **Correção obrigatória:** a barra do avental herda peso das coxas e rasga quando uma perna sobe. Repintar: abaixo da cintura, 70% quadril e 15% cada coxa.

**Ossos:** os 47 da ARQUITETURA 11.1 (40 deformam), os mesmos em todo mundo. O teste usou 18 com outros nomes; ao copiar o código, trocar pelos de lá. Mandíbula é morph, não osso.

Pose de descanso em A, braço a 38° do corpo, **igual em todas as pessoas, crianças inclusive** (condição para um clipe servir a todos). **Assar a oclusão com o braço a 50°**: a 38°, a barriga do Gustavo escurece o antebraço dele **[V]**.

---

## 9. Elenco: cores e assinatura

| | Pele | Lábio | Íris | Cabelo (sombra / luz) | Blusa | Calça | Tênis / sola | Detalhe |
|---|---|---|---|---|---|---|---|---|
| Gustavo | `#DFA27A` | `#B4605A` | `#4A2C18` | `#2C170D` / `#8A5834` | `#1B1C20` | `#3F6187` | `#F3F1EC` / `#EE2F8A` | Pano de prato no ombro, farinha na camiseta, testa brilhando |
| Rachel | `#F4BD98` | `#C9455A` | `#5C4A2C` | `#B9791F` / `#FFDF86` | `#F0509A` | `#4A7099` | `#F3F1EC` / branco | Óculos redondos `#D8152C`, caneta na orelha |
| Tatiane | `#F0B792` | `#C01230` | `#4A2716` | `#1C0E0A` / `#6B4030` | `#202127` | `#4A7099` | `#F7B90A` / branco | Pinta na bochecha esquerda (raio 3,5 mm), 6 cílios por olho, unha vermelha |
| Vitoria | `#9A6142` | `#8C3A35` | `#3A1D10` | `#150C09` / `#5A3A28` | `#17B596` | `#4A7099` | `#F7B90A` / branco | Prendedor ouro, lixa no bolso, latinha preta e verde |
| Kethelyn | `#F2BD9A` | `#C4606A` | `#4A2C18` | `#24140D` / `#6B4630` e `#B07C34` / `#FFDC92` | `#8A4BE0` | `#4A7099` | `#FF3E93` / branco | Óculos `#17171D` de 14,2% da cabeça, elástico e celular rosa, espanador azul |
| Lívia | `#F3BD97` | `#C9545C` | `#5A3116` | `#3A1C0E` / `#A8653A` | `#A5E3A6` | `#1E1F25` | `#FF3E93` / branco | Dois laços `#F7B90A`, meia branca caída |
| Cecilia | `#F7C8A6` | `#D0626A` | `#3A2010` | `#4A2815` / `#C08048` | `#FF82BD` | `#E0282E` | `#FF3E93` / branco | Um laço `#FF4F9E`, um dente só embaixo |

- **Rubor** no vértice (bochecha e nariz, `#E2574C`): 0,18 na pele escura, 0,35 nas claras, 0,45 no Gustavo, 0,50 a 0,55 nas crianças.
- A pele da Vitoria é morena **neutra**: conferir sempre na luz final, porque a luz da tarde puxa para o laranja.
- Avental de todas: `#1D1D22` com o bordado "MIX da Vila" no peito, 9 cm, linha creme.
- Tatiane é toda preta: o avental precisa de viés cinza e a blusa 8% mais clara que ele, senão some a separação.

---

## 10. Clientes

### 10.1 Montagem
Três corpos (`fino`, `médio`, `cheio`) em duas construções, altura de 1,50 a 1,86, 8 rostos, 12 cabelos, 8 partes de cima, 5 de baixo, 4 calçados, 6 acessórios (óculos, boné, bolsa, brinco, bengala, lenço). Os 16 fregueses são fixos: usam essas mesmas partes, com cores próprias, mais **uma peça-assinatura exclusiva** cada (`m_ass_1` a `m_ass_16`: boina, chapéu de palha, faixa, coque, tranças...), que aparece em todos os níveis de detalhe; os de passagem saem do sorteio `rng.aparencia`.

**Peles** (usar as oito, com peso igual): `#F7CDB0` `#F0B792` `#DFA27A` `#C68A62` `#A9704B` `#8A5638` `#6B3F29` `#4B2C1E`. Lábio e rubor derivam da pele, nunca um rosa fixo.

**Regra de justiça visual.** Aparência, roupa, idade, bolsa e cara fechada não informam nada sobre furto. Todos têm cintura, bolso ou bolsa visíveis na mesma proporção. Capuz, óculos escuros e casaco fechado **não existem** no guarda-roupa. Nenhum cliente nasce com expressão suspeita.

### 10.2 Os 16 fregueses

| # | Nome | alt | Corpo e assinatura |
|---|---|---|---|
| 1 | Seu Antenor, 72 | 1,64 | Fino, curvado; boina xadrez, bigode branco, camisa social azul, sandália com meia |
| 2 | Dona Cida, 58 | 1,57 | Cheia; cabelo curto acaju, vestido floral verde, óculos na corrente |
| 3 | Beto, 34 | 1,78 | Médio; pele escura, careca, macacão de eletricista cinza, fita métrica |
| 4 | Marlene, 49 | 1,62 | Cheia; black power com faixa vinho, brincão, blusa laranja |
| 5 | Jair, 41 | 1,72 | Médio; camisa listrada verde e branca (sem escudo), bermuda, chinelo |
| 6 | Neide, 63 | 1,55 | Média; coque grisalho, cardigã lilás, sacola de crochê |
| 7 | Tião, 55 | 1,76 | Cheio e forte; pele escura, chapéu de palha, camisa xadrez vermelha |
| 8 | Priscila, 27 | 1,68 | Fina; tranças longas com ponta turquesa, jardineira manchada de tinta |
| 9 | Seu Osvaldo, 80 | 1,60 | Fino; suspensório, bengala, calça alta, orelhas grandes |
| 10 | Juliana, 31 | 1,66 | Média; roupa de enfermagem verde-clara, coque, tênis branco |
| 11 | Rafa, 19 | 1,80 | Fino; cacho no topo, camiseta larga roxa, fone no pescoço |
| 12 | Dona Zuleica, 70 | 1,52 | Cheia; cabelo armado prata azulado, colar de contas, vestido vinho |
| 13 | Wellington, 38 | 1,84 | Cheio; barba curta, colete de entregador azul, boné virado para trás |
| 14 | Bia, 22 | 1,60 | Média; cabelo curto cor de cobre, óculos quadrados, moletom telha `#B5532E` (mostarda confundiria com a etiqueta) |
| 15 | Carlos, 45 | 1,74 | Médio; camisa clara dobrada, gravata frouxa, começo de calvície |
| 16 | Ingrid, 36 | 1,70 | Fina; pele clara, sardas, rabo baixo, roupa de corrida coral |

Andar é assinatura: Seu Osvaldo arrasta, Tião balança, Rafa quica, Dona Zuleica desliza.

---

## 11. Paleta

**Marca:** vermelho `#D8182B` (escuro `#A00F1F`), ouro `#FFC21A` (escuro `#D9930A`), creme `#FFF8EC`, café `#2A1C16`.

| Uso | Hex |
|---|---|
| Bloco claro das paredes / junta | `#E9E6DE` / `#CFCBC0` |
| Parede do fundo, rosada | `#E3CFC2` |
| Cimento queimado | `#70777B`, manchas `#5E656A` e `#8A9296` |
| Piso de cimento / juntas | `#B9BCBB` / `#98A0A2` |
| Móvel preto / inox | `#34363D` / `#C9CED0` |
| Engradado / extintor | `#D8182B` |
| Papelão / fita | `#CF9152` / `#E9D3A4` |
| Freezer de sorvete | `#1A74D6` e `#FFC21A` |
| Vitrine, luz de dentro | `#FFCC7A` |
| Etiqueta de preço (exclusiva) | `#FFD92E` com texto `#17171D` |
| Calçada / asfalto | `#A3A39C` / `#4D5056` |
| Prédio da frente | `#C98F72`, `#D9B98A`, `#8FA69A` |

**Dosagem na tela:** 60% neutro (piso, parede, móvel), 25% produtos, 10% pessoas, 5% ouro e vermelho de marca.

---

## 12. Materiais PBR

Valores de `MeshStandardMaterial`; `Physical` só onde indicado. Metal é 0 ou 1; o meio-termo só na lata impressa.

| Material | Rug. | Metal | Extra |
|---|---|---|---|
| Pele | 0,48 | 0 | Luz macia da 16.2; brilho extra na testa do Gustavo (0,30) |
| Olho | 0,12 | 0 | Clearcoat 1, rug. 0,02 (LOD0); LOD1 usa só o brilho pintado |
| Cabelo | 0,34 (crespo 0,42) | 0 | Fio em textura; anisotropia desligada em tempo real |
| Malha de algodão | 0,82 | 0 | Contraluz leve; normal de trama 256 px a 40 repetições por metro **[P]** |
| Jeans | 0,78 | 0 | Sarja diagonal, coxa e joelho 12% mais claros |
| Avental de brim | 0,72 | 0 | Viés, pesponto creme |
| Borracha da sola | 0,55 | 0 | |
| Piso de cimento | 0,55, manchas de 0,40 a 0,70 | 0 | Reflexo borrado do trilho pelo mapa de ambiente |
| Bloco pintado | 0,85 | 0 | Junta de 8 mm no normal |
| Pintura preta de móvel | 0,50 | 0 | Aresta 15% mais clara |
| Inox | 0,30 | 1 | Escovado: textura esticada na rugosidade |
| Lata impressa | 0,28 | 0,35 | |
| Alumínio | 0,25 | 1 | |
| Filme plástico (salgadinho) | 0,22 | 0 | Clearcoat 0,4 no LOD0 |
| Papel cartão | 0,55 | 0 | |
| Papelão | 0,85 | 0 | |
| Casca do pão | 0,55 | 0 | Cor no vértice |
| Vidro de geladeira | 0,05 | 0 | Opacidade 0,12 e listra diagonal de brilho pintada; **sem** `transmission` |
| Poça | 0,03 | 0 | Escurece o piso 25% e reflete o ambiente |

---

## 13. A loja, área por área

Medidas do `js/loja.js`. Blender X = X da planta, Blender Y = Z da planta, Z = altura: o glTF exportado sai com `three.z = -Z` sozinho **[V]**. Toda área tem **uma peça interativa que chama** e **uma marca de uso**.

**13.1 Rua e fachada.** Calçada de placas com rejunte irregular, meio-fio pintado, bueiro, poste, uma muda de árvore no canteiro. Porta de aço de lâminas com 9 cm, trilhos laterais, alça e cadeado; lâminas de verdade na borda, normal no resto. Letreiro **MIX DA VILA** em caixa de luz vermelha com letra creme e aro ouro. Prédio de três cores com 16 janelas (0,8 a 2,9 m de altura, Z -9), cada uma com moldura, cortina e um objeto do freguês: gaiola vazia com planta, rádio, gato, bola, vaso, cavalete.

**13.2 Caixas.** Móvel `#34363D`, tampo de inox com quina arredondada, esteira de borracha com textura que anda, leitor com luz vermelha, gaveta com divisões reais (moeda e nota desenhadas por nós), monitor em braço preto, pote de balas de vidro. Coisas da Vitoria: latinha, lixa, chiclete grudado. Coisas da Kethelyn: espanador, capinha rosa, planta de plástico. Letra "CAIXA 1" amarelo-ouro na lateral.

**13.3 Freezer de sorvetes.** Azul e ouro, tampas de correr de vidro com gelo no canto (textura), 12 vagas visíveis de picolé, adesivo "Lambe-Lambe" gasto na altura da mão de criança.

**13.4 Entrada e direita.** Pilha de cestinhas vermelhas com alça preta, caixas de papelão com fita e carimbo, extintor em cavalete, tapete de borracha, corrente zebrada em postes com base de cimento.

**13.5 Corredor 1, geladeiras.** Corpo preto, 8 portas com perfil de alumínio, puxador vertical, luz fria `#DDF2FF` por dentro, engradados vermelhos vazados em cima (grade no normal, vazado na silhueta das bordas). Marca de uso: uma porta com adesivo "feche a porta" descolando.

**13.6 Gôndolas.** Chapa preta perfurada no fundo, bandejas com borda e trilho de etiqueta amarela, base recuada, pontas com oferta. Fileiras de produtos com 2 a 5% de rotação, uma unidade virada a cada 20, recuo que revela o vão vazio com a chapa ao fundo. A gôndola de café tem madeira na testeira e cheiro de feira.

**13.7 Padaria e frios, dois lados.**
- **Frente:** vitrine com vidro curvo, luz `#FFCC7A`, 3 andares de pães doces, sonhos e bolo; letra "PADARIA" recortada.
- **Avesso (peça de primeira linha):** tampo de inox com farinha, prateleira aberta com **2 lugares de assadeira de reserva** e sacos de papel em pilha, rolo, pegador, pano, tábua, bilhetes presos com ímã, foto da equipe. A assadeira de alumínio com marcas de forno e os saquinhos pardos ficam em primeiro plano. **Faixa de Y 0,2 a 1,1 nunca vazia.**
- **Frios:** máquina vermelha `#D8182B` com disco de inox e proteção, balança de ponteiro com mostrador creme e marca vermelha, papel em bobina, varal com 6 mortadelas (casca `#B3243A`, malha de barbante, gordura visível no corte).

**13.8 Fundo.** Porta branca do estoque com janelinha redonda e luz quente do forno por trás; carrinho de pães de tubo claro com 5 assadeiras; ilha de congelados preta canelada com névoa parada; relógio redondo de verdade na faixa de cimento; calendário; espelho convexo.

**13.9 Trilhos de LED.** Perfil preto de 6 cm com difusor emissivo de 2,5 cm, suspenso por cabo fino. A cor muda por posto (15.3).

**Placas:** pintadas à mão, letra Baloo 2 pesada com contorno e sombra, chapa `#17171D` ou madeira. Uma palavra por placa. Nenhuma placa usa vermelho cheio: é a cor da marca e do engradado.

---

## 14. Produtos e marcas

Todas inventadas por nós. **Antes de publicar, fazer uma busca simples de cada nome**; se existir algo igual no ramo, trocar.

| Produto | Marca | Fundo / letra | Desenho | Medida L x P x A (mm) | LOD0 / LOD1 tri |
|---|---|---|---|---|---|
| Lata | Bolhinha (Cola da Vila; Guaraná) | `#C9152B` ou `#0D8A4C` / creme | Bolhas | 66 x 66 x 122 | 400 / 48 |
| Garrafa grande | Bolhona | igual | Bolhas | 100 x 100 x 330 | 260 / 60 |
| Suco | Pomar da Vó | `#F58A1F` / branco | Laranja com avental | 80 x 80 x 240 | 200 / 40 |
| Arroz | Panela Cheia | `#F7F2E4` / `#D8232A` | Onda bege | 200 x 100 x 280 | 670 / 60 |
| Leite | Bom Bezerro | `#F4F8FB` / `#1A6FC4` | Onda azul, bezerro | 74 x 70 x 200 | 44 / 12 |
| Biscoito | Nhac Nhac | `#FFB400` / branco, contorno café | Mordida no canto | 160 x 50 x 70 | 44 / 12 |
| Salgadinho | Crocodito | `#6A2FC9` / `#D8FF3E` | Jacaré de óculos | 170 x 75 x 230 | 670 / 60 |
| Chocolate | Cacau Lelé | `#4A1F12` / `#FFCF6B` | Cacau tonto | 150 x 16 x 55 | 44 / 12 |
| Café | Acorda Zé | `#7A1220` / `#FFD98A` | Sol nascendo | 78 x 55 x 150 | 44 / 12 |
| Sabão | Espumoso | `#1FA6D9` / branco | Bolha com cara | 160 x 60 x 210 | 44 / 12 |
| Xampu | Cabeleira | `#B24BC9` / branco | Silhueta de cacho | 60 x 40 x 190 | 180 / 40 |
| Congelado | Gelou! | `#0B4F8A` / branco | Lasanha com cachecol | 210 x 40 x 150 | 44 / 12 |
| Ovos | Titia Cocó | Papelão `#B9A58C` | Selo redondo | 250 x 200 x 70 | 420 / 60 |
| Picolé | Lambe-Lambe | 4 cores | Língua | 60 x 20 x 150 | 120 / 24 |
| Latinha da Vitoria | Tranco | `#17171D` / `#5FE03A` | Raio | lata | |

**Receita de rótulo [V]** (`t6_produtos.py`, `t6_produtos.png`): desenhar em PIL a 4 vezes o tamanho, nome com Baloo 2 ExtraBold ocupando 86% da largura, girado de -10 a 8 graus, contorno de 9% da letra, uma faixa com o tipo, um desenho simples; reduzir com LANCZOS. Na **lata**, o nome ocupa no máximo **45% da volta**: com mais, corta nos lados (visto no teste).

- **Saco inflado [V]:** duas folhas 12 x 14 com barriga em seno elevado a 0,5 e enrugado perto das soldas.
- **Pão francês [V]:** fuso de 150 x 68 x 46 mm, base reta, pestana aberta ao longo com lábio levantado; crosta de `#D98A34` a `#9A4D14`, miolo da pestana `#F3D59A`. Cinco variações por semente. LOD0 2.400 triângulos só na mão; 260 na assadeira.
- **Vale para toda embalagem:** marca de um lado e do outro; etiqueta amarela de 70 x 45 mm com o preço em ExtraBold; quina gasta 5% mais clara.
- **Pertences**, sempre **sem** etiqueta e fora do amarelo: celular com capinha (azul, grafite, coral), carteira marrom, garrafinha de metal verde, chaveiro com fita do Bonfim, sacola de pano crua.

---

## 15. Luz

### 15.1 Camadas assadas **[V]** (`t4_luz.py`, `web_horas.png`)
Luz soma. Assamos cada fonte separada e o jogo mistura em tempo real:

| Camada | Conteúdo | Canais |
|---|---|---|
| **A, trilhos** | LED do teto, vitrine, geladeiras, com rebatidas | RGB |
| **B, rua** | Sol e céu brancos pela porta aberta | RGB |

```
luz = A² * faixaA * corTrilhos + B² * faixaB * corRua(hora) * aberturaPorta + Σ mancha_i(x,z) * corEmbalo_i
irradiance += luz * PI      // no lugar de lights_fragment_maps
```

**Embalo não é assado:** são 4 manchas suaves, de centro fixo sobre cada posto, calculadas no shader e somadas também às sondas. (A camada C do teste ficou fraca e custaria mais três texturas.)

Dia, noite, porta abaixando, embalo e apagão saem **dos mesmos dois mapas**, sem carregar nada. Com a porta mais baixa, multiplicar B por `(altura da borda / 2,75)^1.3`.

**Como assar:** Cycles CPU, `bake(type='DIFFUSE', pass_filter={'DIRECT','INDIRECT'})`, 32 amostras, 6 rebatidas, margem de 8 px, teto presente, imagem float linear; limpar com OIDN pelo nó Denoise do compositor com **`compositor_device='CPU'`** (sem isso o Blender sem tela cai); guardar `raiz(x / faixa)` em 8 bits, WebP qualidade 90. A malha exportada leva o UV da luz; textura com `flipY = false` e `NoColorSpace`.

**Teto e paredes se sobrepõem 10 cm.** No teste havia uma fresta de 5 cm e o sol riscou a parede inteira (a linha clara à esquerda em `web_horas.png`).

Medido: 1024 px, 34 mil faces, trilhos 33 s, rua 18 s, limpeza 0,2 s; arquivos de 156 KB e 69 KB.

**Atlas de luz:** três, cada um com as camadas A e B: `estrutura` 1024, `moveis` 1024, `rua` 512. Não usar 2048: passa de 2 minutos por camada. Densidade: piso 64 px/m, paredes 28 px/m, móveis 40 px/m, faces nunca vistas 4 px/m.

**Não vai para o lightmap:** produtos em instância, carrinho, porta, caixas que somem, cestinhas. Recebem a luz das sondas.

### 15.2 Sondas para gente e coisas soltas **[V]**
Grade de 9 x 18 x 3 pontos (1 m; alturas 0,35, 1,10 e 1,75), cada um com 6 cores (cubo ambiente), assada de uma vez: um cubinho por ponto, 1 pixel por face. Menos de 1 s por camada. O jogo interpola na posição da pessoa, 10 vezes por segundo, e manda 6 `vec3` ao material. A pessoa escurece no fundo do corredor e esquenta na porta. Guardar em binário de 8 bits: cerca de 9 KB por camada.

### 15.3 Horas do dia
Cor x força, vistas no teste com exposição 0,72 e `NeutralToneMapping` (menos a chuva, que é proposta):

| Hora no jogo | Trilhos | Rua | Céu | Luz de gente |
|---|---|---|---|---|
| Abertura, 7h | (1, 0,97, 0,92) x 0,85 | (1, 0,80, 0,58) x 1,5 | `#FFD9AD` | `#FFDCAE` |
| Meio-dia | (1, 0,98, 0,95) x 0,80 | (1, 1, 1) x 1,7 | `#DFF0FF` | `#FFFAF0` |
| Fim de tarde, 17h | (1, 0,95, 0,88) x 0,95 | (1, 0,62, 0,36) x 1,5 | `#FFB072` | `#FFB87A` |
| Noite (festa) | (1, 0,93, 0,84) x 1,05 | (0,30, 0,42, 0,85) x 0,18 | `#1C2748` | `#FFE6C7` |
| Apagão | (0,4, 0,5, 0,9) x 0,06 | a da hora x 0,75 | a da hora | 30% da força |
| Chuva | x 1,0 | (0,80, 0,88, 0,95) x 0,8 | `#B8C4CC` | `#EAF0F2` |

- Interpolar continuamente entre as horas. O **ângulo do sol é um só** no mapa (58° do alto, vindo levemente da direita); quem conta a hora é a cor e a força. Sombras longas à tarde: segunda camada B só se sobrar orçamento.
- No apagão, mínimo de 0,06: dá para ver silhueta, e o celular da Kethelyn é uma luz de verdade.
- **Embalo nos trilhos:** nível 0 `#F4F7FF`, 1 `#FFEFD6`, 2 `#FFD9A0`, 3 `#FFBE5C`, troca em 0,5 s. Queda: um pulso de 150 ms para `#FFFFFF`.

### 15.4 Oclusão
- Loja: já vem no lightmap.
- Pessoas: por vértice, distância 0,22 m, 24 amostras, 1,5 a 2 s por pessoa **[V]**. Multiplica a cor: roupa de 0,30 a 1, pele de 0,62 a 1, olho e dente fora, cabelo calculado (seção 6).

---

## 16. O que é em tempo real

**16.1 Tom.** `NeutralToneMapping`, exposição 0,72. AgX lavou as cores dos produtos e da roupa na mesma cena **[V]** (`web_agx.png`; repetir com `tom=agx` em `web.html`).

**16.2 Material de gente [V]** (código em `/opt/estudio/testes/web.html`, função `matGente`):
- **Ambiente:** cubo de 6 cores da sonda.
- **Principal:** uma luz falsa no shader, sem `DirectionalLight`, com direção **por câmera** (`camera.luzGente`): 35° para o lado e 35° acima do eixo da câmera, do lado contrário ao posto. Força 0,7 a 0,9, multiplicada pela claridade da sonda.
- **Pele macia:** transição por canal: vermelho começa em -0,42, verde em -0,20, azul em -0,12. A borda da sombra fica avermelhada, como pele. Roupa: um canal só, de -0,15 a 1.
- **Piso de leitura:** à noite, no teste, o rosto da Vitoria ficou escuro demais. A força da luz principal tem mínimo de 0,45 em qualquer hora (0,25 no apagão), e a prova é sempre feita com a pele mais escura do elenco **[P]**.
- **Contorno de luz:** ambiente x fresnel elevado a 3, 1,1 na pele e 0,7 na roupa.
- **Reflexo:** PMREM de uma caixinha com 3 trilhos e o vão da porta, intensidade 0,55, sem contribuição difusa (removê-la do shader), multiplicado pela claridade local.

**16.3 Sombras.** Mancha macia no chão sob cada pessoa (0,95 x 0,75 m, opacidade 0,75 no centro) em todo nível **[V]**. No nível alto, somar um mapa de sombra de 1024 só com pessoas e objetos móveis, vindo do alto, que escurece até 35% **[P]**.

**16.4 O que aparece em retícula** (GDD 4.2) usa padrão de Bayer 4 x 4 com `discard`, nunca transparência.

---

## 17. Partículas e efeitos

Uma única malha instanciada de quadradinhos e um atlas de 512. Teto de 300 vivas no alto, 150 no médio, 60 no baixo. Desenho de forma cheia e macia, nunca pontinho branco.

| Efeito | Aparência | Vida |
|---|---|---|
| Farinha ao fechar o saquinho | 6 nuvenzinhas creme, crescem e somem | 0,5 s |
| Cheiro da fornada | 3 fitas douradas `#FFCE73`, 20% de opacidade, serpenteiam pelo chão até 6 m | 2 s cada |
| Farelo de pão | 4 a 8 migalhas com gravidade | 0,6 s |
| Bufada | Nuvem de traço redondo, 2 quadros | 0,7 s |
| Faísca da máquina engasgando | 5 riscos curtos ouro | 0,2 s |
| Suor do Gustavo | 1 gota por vez, da testa | 0,8 s |
| Vapor da geladeira | Cartão macio que desce | 1,2 s |
| Poeira no raio de sol da porta | 25 grãos parados no ar, só alto e médio | contínua |
| Cravou | 8 confetes de papel nas cores do posto, da mão, nunca da tela inteira | 0,6 s |
| Chuva | Riscos instanciados só na rua, mais anéis na poça | contínua |

---

## 18. Níveis de qualidade e pós-processamento

Densidade de pixels, suavização, sombra, níveis de detalhe e tetos: ARQUITETURA 19. Aqui, só o que muda na aparência:

| | B (baixo) | M (médio) | A (alto) |
|---|---|---|---|
| Sombra de gente | mancha | mancha | mancha e mapa **[P]** |
| Clearcoat | não | olho | olho, lata, filme |
| Brilho dos trilhos e vitrine | cartão com degradê | cartão | cartão |
| Vinheta | CSS, 12% | CSS, 12% | CSS, 12% |
| Partículas vivas | 60 | 150 | 300 |

- **O jogo tem de estar bonito no baixo.** Não há passe de pós em nenhum nível: sem bloom, sem filtro de cor, sem profundidade de campo. Desfoque de fundo no mergulho está **proibido**: o fundo é informação de jogo.
- Correção de cor vai na luz e no `toneMapping`, não em passe extra.
- Medir tempo de quadro em aparelho real; o ambiente do estúdio usa WebGL por software e **não diz nada sobre velocidade**.

---

## 19. Orçamentos

### 19.1 Triângulos

Troca de nível pela altura na tela (ARQUITETURA 11.5). Divisão sugerida para o elenco:

| Peça | LOD0 (mais de 260 px) | LOD1 (90 a 260 px) | LOD2 (menos de 90 px) |
|---|---|---|---|
| Pessoa do elenco inteira | **24 mil** | **8 mil** | **1,5 mil** |
| Cabeça | 8 mil (sem a parte sob o cabelo) | 2,5 mil | 350 |
| Cabelo | 7 mil (Lívia 10 mil) | 2,2 mil | 400 |
| Corpo, roupa, mãos, tênis | 8 mil | 2,9 mil | 650 |
| Olhos, óculos, dentes, acessórios | 1 mil | 400 | 100 |
| **Cliente inteiro** | **12 mil** | **5 mil** | **1,2 mil** |

No teste, a Rachel com 51 mil, 18,9 mil e 4,5 mil triângulos ficou **igual a 160 px de altura** entre os três, e a versão de 18,9 mil não se distinguiu da cheia nem a 600 px **[V]** (`t7_tira.png`). Portanto, os 51 mil do gerador são desperdício: gerar com menos segmentos por mecha (9 em vez de 13), 4 lados nos cachos, orelha sem subdivisão, e apagar o crânio escondido.

**Pessoa = no máximo 2 chamadas** (corpo com peças da cabeça; rosto com morphs). No teste foram mais de 20 por pessoa, porque cada cor era um material: **cor vai no vértice**, um material só.

### 19.2 Texturas

| Atlas | Tamanho | Conteúdo |
|---|---|---|
| Luz A e B | 1024, 1024 e 512 por camada | Seção 15 |
| Estrutura | 1024 repetível | Cimento, bloco, cimento queimado, calçada, com normal e rugosidade em 512 |
| Móveis e objetos | 1024 | Inox, borracha, telas, madeira, placas |
| Embalagens | 2048 (1024 no baixo) | Todos os rótulos e etiquetas |
| Gente | 512 | Fio de cabelo, sarja, trama, 6 olhos, bordado |
| Partículas e retícula | 512 | Seção 17 |
| Janelas da rua | 1024 | 16 interiores pintados |

**Densidade de texel:** embalagem 1.400 px/m; objeto de trabalho 1.000; placa 500; móvel 250; piso e parede 200 com repetição; rua 100; prédio da frente 60. Um rótulo de lata usa 256 x 170 px.

**Memória de vídeo:** tetos na ARQUITETURA 19.2. WebP vira RGBA cheio na placa: contar 4 bytes por pixel, mais um terço com mipmaps. Lightmap sem mipmap.

### 19.3 Download

Tetos e etapas: ARQUITETURA 20. Medido com meshopt e quantização (`peso.mjs`): Rachel do gerador, sem enxugar, 527 KB com normais nos morphs e **455 KB sem**; loja de teste de 34 mil faces, 677 KB. Tirar as normais dos morphs. Com 24 mil triângulos, esperar 230 a 260 KB.

---

## 20. Interface

**Ideia:** a interface é papelaria de mercadinho. Papel creme, carimbo, etiqueta, caneta azul. Nada de painel de vidro, neon, barra de energia ou moldura de aplicativo.

### 20.1 Tipografia
- **Baloo 2** (já temos o arquivo variável, 33 KB) em tudo: 800 para nome, número e placa; 600 para botão e fala; 500 para texto. Uma família só, com pesos bem separados, basta.
- **Cupom:** `ui-monospace, "Courier New", monospace`, maiúsculas, com pontilhado. É o único lugar.
- Tamanhos em px a 390 de largura: título 40, número grande 32, fala 20, botão 18, texto 16. **Nada abaixo de 14.** Escalar com `clamp`. Números que mudam ficam em caixas de largura fixa por algarismo.
- Letra à mão (saquinho, caderneta): Baloo 2 700, inclinada 4°, cor de caneta `#1F3FA8`, linha de base irregular.

### 20.2 Cores e contraste (calculado)

| Par | Contraste |
|---|---|
| Texto `#2A1C16` em creme `#FFF8EC` | 15,6 |
| Texto secundário `#6B5548` em creme | 6,6 |
| Branco em vermelho `#D8182B` | 5,1 |
| Texto `#2A1C16` em ouro `#FFC21A` | 10,2 |
| Branco em verde `#0E7A5F` | 5,3 |
| Branco em rosa `#FF3E93` | 3,3: só desenho grande, nunca texto |

### 20.3 Peças
- **Balão de pedido:** papel creme, cantos de 16 px, rabicho curvo, sombra dura de 3 px em café a 25%. Número 32 px à esquerda, desenho do produto à direita. Preso à cabeça da pessoa e sempre dentro da área segura. "O de sempre!": o mesmo balão, com um coraçãozinho a caneta no lugar do número.
- **Fala:** igual, sem número, até 6 palavras, no máximo 2 linhas.
- **Botão:** ouro com letra café, 56 px de altura, borda de baixo de 4 px em `#D9930A` que some ao apertar (desce 4 px em 60 ms). Secundário: creme com fio café de 2 px. Um botão principal por tela.
- **Pausa:** plaquinha creme redonda de 48 px, dois traços vermelhos.
- **Espelho:** 88 px, aro de borracha laranja `#E8641B` de 7 px, brilho em meia-lua, silhuetas cheias com contorno de 1 px. Borda acende em ouro do lado do barulho.
- **Caderneta:** capa de couro sintético vermelho, espiral, folha pautada, retrato em foto 3x4 com fita, janelinha desenhada.
- **Cupom:** papel com serrilha, sai de baixo para cima em linhas; carimbo gira 8° e bate com escala de 1,4 a 1,0 em 120 ms.
- **Capa:** a cena é a tela. Só o letreiro 3D, o dia numa plaquinha pendurada e a engrenagem a 60% de opacidade.
- **Foco de teclado:** anel ouro de 3 px com fio café por fora.

### 20.4 Ícones
Doze, desenhados por nós em SVG de 24 x 24, traço café de 2,25 px com ponta redonda, um preenchimento de cor chapada, sem degradê: pausa, voltar, engrenagem, som, música, vibração, caderneta, relógio (espera), prateleira vazia, mão espalmada (acusado à toa), coração, nuvem cortada (sem salvar). Sem emoji. O desenho do produto nos balões é **render do próprio modelo** a 128 px com contorno creme de 3 px, não ícone.

### 20.5 Movimento

| Movimento | Tempo e curva |
|---|---|
| Entrar (balão, papel) | 220 ms, `cubic-bezier(.2,1.3,.4,1)`, de 0,85 a 1 |
| Sair | 120 ms, `ease-in`, só opacidade e 6 px |
| Resposta ao toque | começa em até 1 quadro; escala 0,96 em 60 ms |
| Papel e carimbo | 120 ms de impacto, 80 ms de assento |
| Entre telas | a câmera anda; o papel fica preso na cena |

No máximo **um** elemento de interface em movimento por vez, fora o que o dedo mexe. Com câmera calma, só opacidade em 150 ms.

---

## 21. Erros que denunciam protótipo

Reprovação automática. Conferir em toda captura.

**Pessoas**
1. Braço em cápsula, mão sem dedo ou dedo em garfo, articulação com degrau.
2. Olho solto na pele, íris sem encostar na pálpebra, dois olhares divergindo sem querer.
3. Boca que é textura parada no LOD0. Sorriso igual em todo mundo.
4. Touca careca aparecendo, linha do cabelo em serra, mecha em ponta de lança.
5. Todos com a mesma altura, a mesma passada, o mesmo tempo de piscar.
6. Pé que patina, mão que atravessa a alça, corpo sem sombra de contato.
7. Pessoa parada em pose de A ou de T por um quadro que seja.

**Objetos e loja**

8. Aresta viva, face única de lado, textura esticada ou borrada ao lado de uma nítida.
9. Repetição visível: três caixas iguais com o mesmo ângulo.
10. Produto flutuando, enterrado na prateleira ou sem etiqueta.
11. Parede ou avesso de móvel vazio enchendo a tela.
12. Céu aparecendo onde devia haver teto.
13. Palavra em inglês, marca real, texto falso ilegível.

**Luz e imagem**

14. Preto esmagado ou branco estourado em mais de 3% da tela.
15. Chuvisco, listras de sombra, costura de lightmap, degrau de cor em parede lisa.
16. Brilho plástico em tudo: rugosidade igual em materiais diferentes.
17. Pele cinza ou laranja. Pessoa que não muda de luz ao mudar de lugar.
18. Bloom ou contorno escondendo falta de forma.

**Interface e movimento**

19. Movimento linear, sem antecipação nem assentamento. Tudo se mexendo ao mesmo tempo.
20. Emoji, sombra padrão de navegador, fonte do sistema, botão com cara de formulário.
21. Balão tampando rosto ou mão.
22. Etiqueta amarela em algo que não é produto da loja: além de feio, quebra a justiça do jogo.

**Prova obrigatória de cada peça:** captura nas câmeras Caixa 1, Padaria e Geral, em pé, ao meio-dia e no fim da tarde. Personagem também: silhueta preta a 90 px e as seis expressões principais.

---

## 22. Produção

### 22.1 Fontes que já funcionam

Em `/opt/estudio/testes`. Copiar para `tools/blender/` (pastas e donos na ARQUITETURA 3) e evoluir; não recomeçar.

| Arquivo | O que faz | Imagem |
|---|---|---|
| `cabeca.py` | Topologia, forma e expressão | `t1_a.png` |
| `cabelo.py` | Guia, liso, puxado, rabo, cachos, curto, barba, touca | `t2_elenco.png`, `t2b.png` |
| `elenco.py`, `cena.py` | Os 7 rostos, óculos, laço, materiais, luz de estúdio | `t8_humores.png` |
| `corpo.py` | Corpo vestido, mão, tênis, avental, medidas | `t3_corpo.png` |
| `t5_rig.py` | Corpo-mestre, pesos, pose, morphs, oclusão, GLB | `t5_rig.png` |
| `t4_luz.py`, `t4b_ruido.py` | Camadas de luz, sondas, limpeza, codificação | `web_horas.png` |
| `t6_produtos.py` | Rótulos, embalagens, pão | `t6_produtos.png`, `t6_atlas.png` |
| `t7_lod.py` | Comparação de níveis | `t7_tira.png` |
| `web.html`, `foto.cjs` | Tudo junto no Three.js, com as câmeras do jogo | `web_final.png` |
| `peso.mjs` | Tamanho após meshopt | |

Rodar: `/opt/estudio/bl/bin/python t3_corpo.py rachel,livia`; `node foto.cjs "nome|cena=caixa&hora=tarde|390|844"`. Cenas: `caixa`, `padaria`, `geral`, `retrato`. Horas: `manha`, `meio`, `tarde`, `noite`, `apagao`.

### 22.2 Cuidados do Blender 5.3 sem tela
- Compositor só com `compositor_device='CPU'`. `Scene.compositing_node_group` funciona e avisa que mudará no 6.0.
- Shape key nova vale 1: zerar.
- Junção de centenas de cubos com operador é lenta (40 s para 700 peças): montar com `from_pydata`.
- Render de prova: Cycles 36 a 48 amostras com redução de ruído, 1500 px, 20 a 35 s.
- Para o GLB levar a cor: `export_vertex_color='ACTIVE'`.

### 22.3 Ordem

Cabe nas ondas da ARQUITETURA 25: etapas 1 e 2 na onda 2 (com a Vitoria e um cliente em versão LOD1); 3, 4 e 5 na onda 3; 6 na onda 4.

| Etapa | Entrega | Pronto quando |
|---|---|---|
| 1 | Rachel completa em 3 LODs, com costas, rig de 47 ossos e 12 morphs | Passa na seção 21 nas três câmeras |
| 2 | Canto da padaria pelos dois lados, com pão, assadeira e saquinho | O gesto do pão já é bonito com luz final |
| 3 | Equipe e meninas | Silhuetas distintas a 90 px |
| 4 | Loja inteira assada, produtos e placas | Horas do dia e apagão funcionando |
| 5 | 16 fregueses e montagem dos de passagem | 12 pessoas em cena, nenhuma repetida |
| 6 | Rua, janelas, festa, interface | Capa e fim de dia |

**Defeitos conhecidos do teste, a resolver na etapa 1:** costas do avental sem laço, gola solta, degrau das mechas na testa, ombro do Gustavo alto, laços da Lívia meio afundados nos cachos, dentes que somem com a boca pouco aberta, orelha pesada demais em triângulos.
