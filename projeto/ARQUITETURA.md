# Correria no Mix: O Olho do Dono — Arquitetura técnica

Vem depois de BRIEFING.md e GDD.md. Diz **como** construir o que o GDD manda, para 8 agentes trabalharem ao mesmo tempo na mesma pasta sem se atropelar. Regra de jogo, número e posição na planta: vale o GDD. Aparência: vale ARTE.md. Nome de arquivo, assinatura, unidade, nome de osso, evento ou comando: vale aqui.

**Índice.** 1 Visão geral · 2 O que foi testado na prática · 3 Pastas e donos · 4 Convenções · 5 Contratos de dados · 6 Simulação · 7 Navegação e desvio · 8 Comandos · 9 Eventos · 10 Cena · 11 Personagens · 12 Animação · 13 Câmera · 14 Entrada, alvos e gestos · 15 Postos em cena · 16 Interface · 17 Som e fala · 18 Salvamento · 19 Qualidade e orçamentos · 20 Carregamento · 21 Recursos (Blender e .glb) · 22 Montagem, versão e publicação · 23 Ganchos de teste · 24 Testes obrigatórios · 25 Ordem de integração · 26 Correções ao GDD e riscos

---

## 1. Visão geral

```
 dedo/teclado ─► entrada ─► COMANDOS ─► SIMULAÇÃO (pura, 30 Hz, semente) ─► estado (só leitura)
                    ▲                        │                                   │ interpolado por alfa
                    │ alvos                  └─► eventos do passo ─► barramento   ▼
      cena · gente · postos ◄─────────────────────────────────── câmera · cena · gente · postos · ui · som
```

Seis leis. Quebrar uma delas é defeito, mesmo que a tela pareça certa.

1. **Mão única.** A simulação não conhece Three, DOM, relógio, `Math.random`, `Date`, áudio nem armazenamento. Só recebe comandos; só devolve estado e eventos.
2. **Ninguém escreve no estado.** A apresentação lê `sim.estado`. Para mudar algo, manda comando.
3. **A imagem é função do estado mais o relógio da simulação.** Pose, abertura de porta, humor no corpo: tudo se recalcula a partir de `estado` + `t`. Nada importante mora em temporizador da apresentação. É isso que faz replay, pausa, QA e captura repetível funcionarem de graça.
4. **O dedo responde no quadro; a regra decide no passo.** A assadeira inclina junto com o dedo já; quantos pães caíram quem diz é a simulação.
5. **Segredo não sai da simulação.** `motivo`, `tentacao` e `limite` nunca aparecem em `sim.estado` nem em evento comum (seção 9.3).
6. **Só o dono edita o arquivo.** Precisa de algo no arquivo do outro: peça por mensagem. Precisa mudar contrato: peça ao A8 (seção 3.3).

**Peças de terceiros:** `three@0.188.0` (versão exata), `esbuild`, `@gltf-transform/*`, `meshoptimizer`, `sharp`, `typescript` (só confere tipos por JSDoc). Mais nada entra no jogo.

---

## 2. O que foi testado na prática

Experimento em `/opt/estudio/testes-eng` (rodado aqui; imagens em `saida/tela_*.png`). **Copiem de lá**, não reinventem (a parte de arte, corpo, rosto, cabelo, produto e luz, está em `/opt/estudio/testes`, ver ARTE 22.1): `blender/boneco.py` (esqueleto, morphs, clipes, luz assada), `otimiza.mjs`, `src/multidao.js`, `src/teste.js`, `planta.mjs`, `roda.cjs`.

| Ponto | Resultado | Regra que nasceu |
|---|---|---|
| esbuild + three 0.188 + GLTFLoader + meshopt | 684 KB, **176 KB com gzip**, um arquivo só, `iife` | Um pacote só, sem divisão de código |
| `document.currentScript` no pacote `iife` | Lê `?v=` certo | Mantém a atualização automática atual |
| Decodificador meshopt | Funciona de dentro do pacote (WASM embutido em texto) | Nenhum arquivo extra para servir |
| Planta canhota em `three.z = -Z` | Marcas de teste no lugar certo, sem espelhar | Seção 4.1 |
| Compactar com `quantizationVolume:'mesh'` | **Estraga gente em partes:** cada malha ganha outra matriz de repouso; roupa presa ao esqueleto da outra saiu gigante | Sempre `'scene'` em arquivo com esqueleto |
| `prune()` padrão | **Apaga a UV1** (a da luz assada) porque nenhum material a cita | `keepAttributes:true, keepLeaves:true, keepSolidTextures:true` |
| Osso `cabeca` e malha `cabeca` no mesmo arquivo | O carregador renomeou o osso para `cabeca_1`; o clipe não acharia o osso | Malhas começam com `m_`. **Um esqueleto por arquivo** |
| Três malhas, um esqueleto | O carregador cria 3 objetos `Skeleton`. Unidos em 1, a atualização de matrizes de 24 pessoas caiu de 0,09 para 0,012 ms | `montador` une esqueletos |
| Clipe do adulto na criança | Com todas as faixas, **a criança se desmonta** (posição dos ossos do adulto). Só com rotação + posição do quadril escalada, perfeito; e o arquivo cai de 27,6 para 12,9 KB | Seção 12.2 |
| Taxa do Blender | Arquivo vazio vem a 24 qps: clipe de 1 s saiu com 1,25 s | `scene.render.fps = 30` sempre |
| Morph + esqueleto + meshopt | Sorriso e piscada funcionam por cima da pose; nomes preservados | Seção 11.4 |
| Pose como função do tempo | `action.time = t; mixer.update(0)` dá a mesma pose que chegar lá aos poucos (erro 0) | Lei 3 é viável |
| 40 pessoas instanciadas, com esqueleto | **1 chamada** de desenho + 1 de sombra; poses em textura, cor por pessoa e peças de roupa ligadas por variante, sem erro | Seção 11.5 |
| Luz assada em camadas, misturada no shader | Funciona; no teste de arte, duas camadas RGB guardam a cor rebatida e comprimem melhor | Seção 10.3 |
| WebP com perda juntando 3 luzes nos canais de 1 textura | Erro de até 117/255 nas bordas das ilhas | Não juntar luzes em canais; RGB por camada, q90, margem de 8 px |
| Custo de animar 24 pessoas (2 clipes misturados, 19 ossos) | 0,18 ms de mistura + 0,012 matrizes + 0,012 gravar textura, nesta máquina | Estimativa para 47 ossos em Android fraco: 3 a 4 ms. Por isso a cadência da seção 19.4 |
| Sombra | `PCFSoftShadowMap` foi removido na 0.188 | Usar `PCFShadowMap` |
| Planta do GDD (vagas x móveis x filas) | Uma vaga impossível, duas pessoas presas | Já corrigida no GDD; seção 26 |

O Chromium daqui desenha por software: serve para imagem e lógica, **nunca** para concluir velocidade.

---

## 3. Pastas e donos

### 3.1 Os oito

| Dono | Área | Escreve em |
|---|---|---|
| **A1** | Simulação: gente | `src/sim/` (menos `regras/`), `testes/sim-gente/` |
| **A2** | Simulação: regras | `src/sim/regras/`, `testes/sim-regras/` |
| **A3** | Cenário e luz | `src/cena/`, `tools/blender/loja/`, `recursos/cena/` |
| **A4** | Corpos, rostos, roupas | `src/gente/corpos/`, `tools/blender/gente/`, `recursos/gente/` |
| **A5** | Movimento | `src/gente/movimento/`, `src/gente/index.js`, `tools/blender/clipes/`, `recursos/clipes/` |
| **A6** | Câmera, toque, postos em cena | `src/camera/`, `src/entrada/`, `src/postos/`, `tools/blender/postos/`, `recursos/postos/` |
| **A7** | Interface, som, fala, salvamento | `src/ui/`, `src/som/`, `src/salvar/`, `css/novo.css` |
| **A8** | Plataforma e integração | `src/app/`, `src/comum/`, `src/contratos/`, `src/qualidade/`, `src/substitutos/`, `tools/*.mjs`, `testes/tela/`, `package.json`, `novo.html`, `index.html`, `versao.txt`, `dist/` |

### 3.2 Árvore

```
index.html  versao.txt  manifest.webmanifest  .nojekyll  icones/  fontes/      A8 (só na virada, 22.4)
novo.html                página de desenvolvimento                              A8
package.json  tsconfig.json                                                     A8
css/novo.css                                                                    A7
dist/jogo.js             pacote publicado; ninguém gera aqui além do A8         A8
recursos/                .glb e .webp prontos, commitados
  manifesto.json         gerado: nome -> bytes, hash, etapa                     A8 (tools/manifesto.mjs)
  cena/   loja.glb rua.glb festa.glb (festa e presentes) produtos.glb
          luz-{estrutura,moveis,rua}-{a,b}.webp luz.json sondas.bin
          rotulos.webp rotulos-2k.webp icones-produtos.webp                     A3
  gente/  gustavo.glb rachel.glb tatiane.glb vitoria.glb kethelyn.glb
          livia.glb cecilia.glb clientes-base.glb clientes.glb retratos.webp    A4
  clipes/ base.glb mais.glb                                                     A5
  postos/ postos.glb                                                            A6
src/
  contratos/  tipos.js planta.js produtos.js fregueses.js cameras.js
              nomes.js comandos.js eventos.js                                   A8 (congelado no passo 0)
  comum/      barramento.js mat.js util.js                                      A8
  sim/        index.js mundo.js rng.js replay.js visivel.js                     A1
    nav/      malha.js rota.js desvio.js filas.js                               A1
    pessoas/  estados.js cliente.js decisao.js humor.js equipe.js gustavo.js
              kethelyn.js meninas.js olhar.js                                   A1
    regras/   parametros.js padaria.js forno.js frios.js caixa.js embalo.js
              furto.js diretor.js porta.js correntes.js estoque.js economia.js
              freguesia.js progresso.js livia.js robos.js                       A2
  cena/       index.js loja.js rua.js produtos.js luz.js materiais.js
              reticula.js efeitos.js moveis.js                                  A3
  gente/      index.js                                                          A5
    corpos/   montador.js aparencia.js rosto.js lod.js                          A4
    movimento/ animador.js clipes.js olhar.js molas.js multidao.js soquetes.js  A5
  camera/     index.js enquadra.js replay.js                                    A6
  entrada/    index.js alvos.js gestos.js teclado.js                            A6
  postos/     index.js padaria.js frios.js caixa.js puxao.js                    A6
  ui/         index.js capa.js pausa.js caderneta.js cupom.js ajustes.js
              espelho.js baloes.js ajuda.js textos.js                           A7
  som/        index.js musica.js efeitos.js murmurio.js fala.js                 A7
  salvar/     index.js                                                          A7
  qualidade/  index.js perfis.js                                                A8
  app/        entrada.js laco.js carga.js registro.js versao.js qa.js estados.js A8
  substitutos/ sim-falsa.js cena-falsa.js gente-falsa.js som-mudo.js ...        A8
tools/
  monta.mjs serve.mjs otimiza.mjs manifesto.mjs versao.mjs confere-glb.mjs      A8
  blender/comum/esqueleto.py exporta.py                                         A4 (A5 e A6 só importam)
  blender/loja/  A3    blender/gente/  A4    blender/clipes/  A5    blender/postos/  A6
testes/sim-gente/ A1   testes/sim-regras/ A2   testes/tela/ A8
js/  css/jogo.css  css/loja.css     jogo antigo: intocado até a virada; quem remove é o diretor
```

### 3.3 Convivência na mesma pasta
- **Contratos:** o A8 publica `src/contratos/` no passo 0. Depois disso, mudança só aditiva, feita pelo A8, com aviso a todos. Ninguém contorna contrato com "campo extra" escondido.
- **Saída de montagem:** cada agente monta em pasta própria: `node tools/monta.mjs --saida=/tmp/mix-A3` e serve em porta própria (`8100 + número`). `dist/` só o A8.
- **Dependências:** só o A8 mexe em `package.json`. Ninguém roda `npm install` além dele.
- **Máquina:** 4 núcleos para todos. Blender com `sc.render.threads_mode='FIXED'; sc.render.threads=2` e `nice -n 10`. Uma execução pesada por agente por vez.
- **Processos:** encerre só os que você abriu, pelo número. Nada de `pkill chrome`.
- **Commit:** ninguém; o diretor faz.

---

## 4. Convenções

### 4.1 Eixos e unidades

| | Planta (simulação, GDD) | Blender | Three |
|---|---|---|---|
| Direita de quem olha da rua para o fundo | `X` 0 a 9 | `x` | `x` |
| Rua para o fundo | `Z` 0 a 16 | `y` | `-z` |
| Altura | `Y` | `z` | `y` |

**No Blender se modela direto nas medidas da planta:** `(X, Z, altura)`. A exportação padrão (`export_yup=True`) já entrega `(X, altura, -Z)`. Confirmado por imagem.

- Conversão só por `src/comum/mat.js`: `paraTres(X, Z, Y=0, saida)`, `paraPlanta(v3)`. Ninguém escreve `-z` à mão.
- **Rumo** `r`, em radianos, na planta: `0` = olha para o fundo (+Z), `π/2` = olha para +X, `π` = olha para a rua. Direção `(sen r, cos r)`. No Three: `rotation.y = π - r` (`rumoParaY(r)`).
- **Pessoa no Blender:** de pé na origem, olhando para **-Y**, em pose A (11.1), pés em z = 0. No Three ela olha para +Z local.
- Metro, segundo, grama, real (número com 2 casas; centavo só ,50), radiano. Tempo da simulação em segundos (`t`) e em passos (`tick`, inteiro, 30 por segundo). Ângulo de lente em graus, vertical.
- Cor em arquivo e código: hexadecimal sRGB. Textura de cor sRGB; luz, normal e ORM lineares.

### 4.2 Código
- Módulos ES, português sem acento nos identificadores, `camelCase`; arquivos em minúsculas com hífen. Constantes em `MAIUSCULAS`.
- Tipos por JSDoc, conferidos por `npm run tipos` (`tsc --noEmit --checkJs`), sem TypeScript no código.
- **Sem alocar por quadro** em `quadro()`, `passo()` e no que eles chamam: vetores e listas reaproveitados. Nada de `new Vector3` dentro de laço.
- `L` e `R` são a esquerda e a direita **da pessoa**. O sufixo é `_L`/`_R`, em inglês de propósito: é o que o Blender entende para espelhar.
- Comentário só onde o porquê não é óbvio.

### 4.3 Identificadores

| Coisa | Valores |
|---|---|
| Posto | `'padaria' 'frios' 'caixa1' 'caixa2'` |
| Equipe (id de pessoa) | `'gustavo' 'rachel' 'tatiane' 'vitoria' 'kethelyn'`; meninas `'livia' 'cecilia'` |
| Cliente (id de pessoa) | `'c1'`, `'c2'`... na ordem em que surgem no dia, nunca reaproveitado |
| Freguês | número 1 a 16 da tabela 14.2 do GDD |
| Produto | `lata garrafa suco arroz leite biscoito salgadinho chocolate cafe sabao xampu congelado ovos picole pao frios` |
| Pertence | `celular carteira garrafinha chaveiro sacola` |
| Vão | igual ao produto (um vão por produto) |
| Lugar do corpo | `cinturaF cinturaT bolso bolsa` |
| Zona | `C1 C2 C3 C4 FE FD T RUA` |
| Resultado | `cravou bom passou` |
| Saída | `encantado contente neutro chateado semPagar` |

---

## 5. Contratos de dados

O A8 copia isto para `src/contratos/tipos.js` como está.

```js
/** @typedef {'padaria'|'frios'|'caixa1'|'caixa2'} Posto */
/** @typedef {'cravou'|'bom'|'passou'} Resultado */
/** @typedef {'ABRIR'|'LOJA'|'ULTIMOS'|'FECHAR'|'FIM'|'FECHOU_CEDO'} FaseDia */

/** O que a pessoa está fazendo com o corpo. A apresentação não precisa saber de regra.
 * @typedef {Object} Corpo
 * @property {string} acao     nome em ACOES (12.3); 'nada' = só locomoção/espera
 * @property {number} desde    t (s) em que a ação começou
 * @property {number} dur      duração real em s (o clipe é esticado para caber); 0 = contínua
 * @property {string|null} alvo  id de pessoa, vão ou 'x,z' que a mão procura
 * @property {'leve'|'neutro'|'inquieto'|'irritado'} postura
 * @property {string} expressao  nome em EXPRESSOES (11.4)
 * @property {{tipo:'pessoa'|'ponto'|'camera'|'frente', id?:string, x?:number, y?:number, z?:number}} olhar
 * @property {number} floreio  0..3, nível de embalo que aparece no corpo
 */

/** Objeto preso ao corpo. Produto e pertence têm a MESMA forma, de propósito.
 * @typedef {Object} Preso
 * @property {string} item       produto ou pertence
 * @property {'cinturaF'|'cinturaT'|'bolso'|'bolsa'} lugar
 * @property {number} fora       fração visível 0..1
 * @property {number} sobe       0..1, quanto a roupa está levantada agora
 * @property {boolean} etiqueta  etiqueta amarela à mostra agora (sempre false em pertence)
 */

/** @typedef {Object} Pessoa
 * @property {string} id
 * @property {'cliente'|'equipe'|'menina'|'entregador'} tipo
 * @property {number|null} fregues
 * @property {Aparencia|null} aparencia   null para elenco fixo
 * @property {number} x  @property {number} z  @property {number} rumo
 * @property {number} xa @property {number} za @property {number} rumoa  valores do passo anterior
 * @property {number} vel     m/s atual
 * @property {number} andou   metros andados desde que surgiu: É A FASE DO PASSO (12.4)
 * @property {number} altura  m, do chão ao topo da cabeça
 * @property {string} estado  nome do estado (GDD 8.3, 9, 10); estados secretos saem disfarçados (9.3)
 * @property {string} zona
 * @property {Corpo} corpo
 * @property {string[]} cesta     itens na cestinha
 * @property {boolean} temCesta
 * @property {string|null} maoL @property {string|null} maoR   'cestinha','sacola','celular','saquinho:7', produto...
 * @property {Preso[]} presos
 * @property {{posto:Posto, lugar:number}|null} fila    lugar 0 = sendo atendido
 * @property {{tipo:'pao'|'frios'|'caixa'|'sempre', n?:number, g?:number}|null} pedido  só do lugar 0
 * @property {boolean} perdida
 * @property {number} visivel    0..1; 1 = existe em cena. Só muda fora da loja (fim da calçada)
 */

/** Dos de passagem, sorteada por rng.aparencia; dos fregueses, fixa. Índices, não nomes de malha (A4 traduz).
 * @typedef {Object} Aparencia
 * @property {number} corpo 0..5 @property {number} largura -1..1 @property {number} altura -1..1
 * @property {number} rosto 0..7 @property {number} idade 0..2  (jovem, adulto, idoso)
 * @property {number} pele 0..7 @property {number} cabelo 0..11 @property {number} corCabelo 0..7
 * @property {number} cima 0..7 @property {number} corCima 0..15 @property {number} baixo 0..4 @property {number} corBaixo 0..9
 * @property {number} sapato 0..3 @property {number} corSapato 0..7
 * @property {number[]} acessorios   0 oculos,1 bone,2 bolsa,3 brinco,4 bengala,5 lenco
 * @property {number|null} assinatura  1..16: peça exclusiva do freguês (fixo em contratos/fregueses.js); null nos de passagem
 */

/** @typedef {Object} EstadoPosto
 * @property {Posto} posto  @property {boolean} liberado  existe neste dia
 * @property {'FECHADO'|'ABRINDO'|'LIVRE'|'CHEGOU'|'AUTO'|'NA_MAO'|'FECHO'|'FECHANDO'} fase
 * @property {number} desde            t em que a fase começou
 * @property {number} embalo           0..36 s  @property {number} nivel 0..3
 * @property {string|null} cliente     id de quem está na frente
 * @property {string[]} fila           ids, na ordem
 * @property {number} progresso        0..1
 * @property {Padaria|Frios|Caixa} obra  estado específico, abaixo
 */
/** @typedef {Object} Padaria
 * @property {number} pedido @property {number} saco  pães já dentro @property {number} noAr  caindo
 * @property {number} inclina 0..1 @property {number} assadeira 0..12 @property {number} carrinho 0..60
 * @property {boolean} fresco @property {number[]} prontos  números nos saquinhos do apoio
 * @property {number} embaixo 0..2  assadeiras cheias de reserva sob o balcão (GDD 6.1)
 * @property {number} lugares 3|4 @property {'VAZIO'|'CARREGANDO'|'ASSANDO'|'DOURADO'|'MORENO'|'ENTREGA'} forno
 * @property {number} fornoP  0..1 da fase  @property {number|null} escrevendo
 */
/** @typedef {Object} Frios
 * @property {number} pedido g @property {number} peso g @property {number} fatias @property {number} peca  g que restam
 * @property {number} penduradas 0..6 @property {number} trava  s que faltam da engasgada @property {boolean} canta
 */
/** @typedef {Object} Caixa
 * @property {{id:number,item:string,preco:number,passou:boolean}[]} esteira  @property {number} atual  id do próximo
 * @property {number} total @property {number} frase  bipes emendados @property {number} falhas
 * @property {null|{tipo:'cartao'|'pix'|'dinheiro', falta:number}} pagamento @property {boolean} balas  pote liberado
 */

/** @typedef {Object} Estado   o que sim.estado devolve; o MESMO objeto a cada passo, só leitura
 * @property {number} tick @property {number} t @property {number} dia @property {FaseDia} fase
 * @property {number} hora       7..19 @property {number} x  0..1 do dia  @property {'comum'|'quente'|'chuva'} ar
 * @property {'normal'|'qualquer'|'livia'} modo
 * @property {Pessoa[]} pessoas        quem existe; ordem estável
 * @property {Record<Posto,EstadoPosto>} postos
 * @property {{palmos:number, aberta:boolean, alca:boolean, seguidas:number}} porta
 * @property {{canta:boolean, ate:number}} correria
 * @property {{piscando:boolean, apagao:boolean, carga:number}} luz
 * @property {Record<string,{n:number, max:number}>} vaos
 * @property {{engradados:number, caixasGondola:number, pilha:number, cestinhas:number, picoles:number}} estoque
 * @property {boolean[]} geladeiras     8 portas, true = aberta
 * @property {number[]} geladeirasDesde t em que cada porta mudou
 * @property {{id:number,tipo:'poca'|'caixas'|'cestinha',x:number,z:number,r:number,desde:number,itens?:string[]}[]} chao
 * @property {{id:number,ate:number,x:number,z:number}|null} cheiro
 * @property {{tarefas:{tipo:string,ref:string|number}[]}} gustavo
 * @property {{venda:number, perdido:number}} caixa
 * @property {{tipo:string,fase:'aviso'|'ativa',desde:number}|null} faisca
 * @property {{latinha:boolean, corrente:'presa'|'solta', quadro:boolean}} objetos
 * @property {number[]} presentes     fregueses (1..8) cujo presente já está na loja
 * @property {Livia|null} livia
 */
/** @typedef {Object} Livia
 * @property {number} rodada 0..7 @property {'pao'|'levar'|'caixa'|'cecilia'|'fim'} jogo
 * @property {any} pedido @property {number} feitos @property {string[]} opcoes @property {number} parado  s sem toque
 */

/** @typedef {Object} ResultadoDia
 * @property {number} dia @property {boolean} completo @property {number} venda @property {number} perdido
 * @property {{encantado:number,contente:number,neutro:number,chateado:number,semPagar:number}} saidas
 * @property {1|2|3|0} carimbo   corrido, bom, redondo; 0 = fechou cedo
 * @property {'espera'|'faltou'|'acusado'|null} motivo  @property {number} cantou
 * @property {{fregues:number, antes:number, depois:number, nivelAntes:number, nivelDepois:number, lembra:any[]}[]} fregueses
 * @property {number[]} replays   índices para sim.replay
 * @property {string} arAmanha @property {string[]} faiscas
 */
```

Nos outros arquivos de `contratos/`:
- `planta.js`: `MOVEIS` (tabela 7.1), `VAGAS`, `POSTOS_PLANTA`, `ENTRADA`, `SAIDAS`, `ZONAS`, `zonaDe(x,z)`. Vem do Anexo A do GDD, mais os raios especiais da seção 26.
- `produtos.js`: Anexo A.2 e A.3 (`{id,preco,vaga,peso,roupa,leitor,tamanho:[l,a,p]}`).
- `fregueses.js`: tabela 14.2 e A.4. `cameras.js`: Anexo B, todas, inclusive capa, rua e Lívia, com a direção da luz de gente de cada uma (ARTE 16.2).
- `nomes.js`: ossos, soquetes, `ACOES`, `EXPRESSOES`, morphs, nós. `comandos.js` e `eventos.js`: seções 8 e 9, como constantes.

---

## 6. Simulação

### 6.1 Assinatura pública (`src/sim/index.js`, A1)

```js
export const PASSO = 1/30;
/** @param {{dia:number, semente:number, modo?:'normal'|'qualquer'|'livia', perfil:Perfil,
 *   opcoes?:{maisTempo?:boolean, tocar?:boolean}}} cfg   @returns {Sim} */
export function criaSim(cfg) {}

/** @typedef {Object} Sim
 * @property {Estado} estado
 * @property {(c:Comando)=>void} comando         enfileira; vale no próximo passo, na ordem de chegada
 * @property {()=>Evento[]} passo                 avança 1/30 s; devolve os eventos (lista reaproveitada: leia já)
 * @property {()=>ResultadoDia} resultado         só com fase FIM ou FECHOU_CEDO
 * @property {(i:number,t:number)=>{pessoas:Pessoa[], quem:string}} replay   t de 0 a 6 s
 * @property {()=>string} resumo                  hash do estado completo, para o teste de repetição
 * @property {any} qa                             segredos: só testes, robôs e __jogo.segredos()
 */
/** Perfil: pedaço do salvamento que a simulação precisa. Entra copiado; ela nunca escreve nele.
 * @typedef {{fregueses:Record<number,{v:number,visitas:number,seguidos:number,volta:number,lembra:any[],presente:boolean}>,
 *   partidas:number, ar:string, ultimasFaiscas:string[], fechouCedoSeguidos:number, ensinado:Record<string,number>, presentes:number[]}} Perfil */
```

### 6.2 Ordem dentro de um passo (fixa; parte do contrato)

```
1 guarda xa, za, rumoa   2 comandos   3 diretor   4 estoque, correntes (luz, chão, cheiro, barulho)
5 forno, padaria, frios, caixas, embalo   6 gente: estados (decisão a 5 Hz, em rodízio: (tick + n) % 6 == 0)
7 navegação e desvio   8 humor (1 Hz por pessoa, em rodízio) e olhar   9 furto   10 porta e economia
11 disfarce do estado visível   12 replay (a cada 3 passos)   13 entrega de eventos
```

### 6.3 Mundo e módulos de regra (fronteira A1/A2)

```js
/** @typedef {Object} Mundo   interno à simulação
 * @property {number} tick @property {number} t @property {Estado} e
 * @property {PessoaInterna[]} gente   Pessoa + {jeito, lista, humor, carinhos, motivo, tentacao, limite, lembra, rota, vaga}
 * @property {{publico:Rng,aparencia:Rng,furto:Rng,decisao:Rng,eventos:Rng}} rng
 * @property {Nav} nav @property {typeof PARAMETROS} P
 * @property {(nome:string,dados?:object)=>void} emite
 * @property {(s:number,fn:(m:Mundo)=>void)=>number} depois   agenda em tempo de simulação
 * @property {{modo:string,posto:Posto|null,pessoa:string|null,espia:-1|0|1,emViagem:boolean}} olho  a câmera, como regra
 * @property {(id:string)=>PessoaInterna|undefined} pessoa
 */
/** Todo arquivo de regras/ exporta um destes. @typedef {Object} Regra
 * @property {string} nome @property {(m:Mundo)=>void} inicia
 * @property {(m:Mundo,dt:number)=>void} passo @property {(m:Mundo,c:Comando)=>boolean} [comando]  true = tratei */

// A1 oferece (src/sim/pessoas/estados.js):
export function registraEstado(nome, {entra, passo, sai, visivelComo}) {}  // A2 registra ESCONDE, DISFARCA, FOGE, PEGO, PAGA_PEGO, OFENDIDO; A1, todos os outros
export function muda(m, p, nome, dados) {}
export function vaiPara(m, p, alvo, {vel, aoChegar}) {}
export function presenca(m, x, z) {}            // GDD 5.1 -> boolean; mede do posto ou da pessoa acompanhada, nunca da lente
export function humor(m, p, delta, causa) {}    // único jeito de mexer em humor
export function fala(m, p, chave) {}
// A2 oferece:
porta.saiu(m, p, como);  estoque.tira(m, vao) -> boolean;  estoque.devolve(m, vao);
correntes.barulho(m, x, z, raio, fonte);  correntes.suja(m, tipo, x, z, itens);
padaria.atende / frios.atende / caixa.atende (m, p);   // chamado quando p chega ao lugar 0
furto.aoPegar(m, p, vao) -> 'segue'|'esconde';  diretor.cabe(m, peso) -> boolean;
```

`regras/parametros.js` é a seção 20 do GDD em um objeto só, com funções `clientes(n)`, `duracao(n)` etc. **Nenhum número de equilíbrio fora dele.**

### 6.4 Determinismo
- `src/sim/rng.js`: `sfc32` semeado por `mistura(semente, nomeDoFluxo)`. API: `r()` 0..1, `r.entre(a,b)`, `r.inteiro(n)`, `r.chance(p)`, `r.peso(lista,fn)`, `r.normal()`. Cinco fluxos do GDD 12.7; sorteio só de enfeite (piscar, balançar) usa um gerador da apresentação.
- `Math.sin/cos/atan2/exp/pow/hypot` podem variar entre navegadores. Na simulação use `src/comum/mat.js`: `dist(dx,dz)` com `Math.sqrt`, e `sen`, `cosseno`, `atan2`, `expo` por polinômio. Um teste procura os proibidos em `src/sim/`.
- Nada de iterar `Set`/`Map` cuja ordem dependa de endereço; pessoas sempre na ordem de chegada.
- Semente: dia normal = `mistura(dia, partidas)` (`partidas` do salvamento soma 1 a cada dia aberto: recomeçar nunca repete o mesmo dia); dia 1 fixa; "um dia qualquer" = `AAAAMMDD`.
- Mesmo com pausa, aba escondida ou 15 qps: **mesmos comandos nos mesmos passos, mesmo dia.** `comando` grava `tick`; `qa.fita()` devolve a lista e `qa.toca(fita)` repete.

### 6.5 Laço (`src/app/laco.js`, A8)

```js
quadro(agora) {
  const dt = Math.min((agora - antes) / 1000, 0.1);
  acumulado += dt * escala;                 // escala: 1; 0 na pausa; 0,35 no puxão certo (só apresentação)
  for (let n = 0; acumulado >= PASSO && n < 4; n++) { barramento.entrega(sim.passo()); acumulado -= PASSO; }
  if (acumulado >= PASSO) acumulado = 0;    // engasgou: perde tempo, nunca acelera
  const q = { alfa: acumulado / PASSO, dt, t: estado.t + acumulado, estado, camera, qualidade };
  entrada.quadro(q); camera.quadro(q); cena.quadro(q); gente.quadro(q); postos.quadro(q); ui.quadro(q); som.quadro(q);
  desenha();
}
```
Tempo lento é só `escala`: a simulação não sabe dele. Pausa para o laço de simulação e o relógio de som; a interface segue.

### 6.6 Replay
Memória circular de 8 s a 10 Hz com `id,x,z,rumo,andou,vel,corpo,maos,presos,cesta` de todos. No fim de cada `ESCONDE` a janela de 6 s é guardada (até 4 por dia; o mais antigo sem consequência sai). `sim.replay(i,t)` devolve `pessoas` **no mesmo formato de `Estado.pessoas`**, já interpolado: `gente.quadro` desenha sem saber que é passado.

---

## 7. Navegação e desvio (`src/sim/nav/`, A1)

### 7.1 Obstáculos (`MOVEIS`, em `[x0,x1,z0,z1]`)

```
geladeiras 0 .75 5 12.6 | gondolaA 1.95 3.05 5.7 11.6 | gondolaB 4.3 5.25 5.7 11.6 | gondolaC 6.5 7.3 5.7 11.6
paredeDir 8.55 9 5.7 12.4 | vitrine 3.3 7.1 14.2 14.9 | frios 7.15 9 14.2 14.9 | ilha 4.05 6.4 12.58 13.35
mesa 3.18 4.03 12.76 13.35 | carrinho 2.35 3.05 14 14.5 | papelao 1.85 2.25 15.2 15.6 | engradados .08 .42 15.1 15.6
caixa2 1 1.55 .95 3.15 | caixa1 3 3.55 .95 3.15 | bracos2 .45 1.02 (.95 1.45)(2.65 3.15) | bracos1 2.4 3.02 (idem)
banco 2.32 2.72 1.8 2.25 (só para clientes) | freezer 4.75 5.45 .95 2.8 | poste 5.04 5.16 2.94 3.06
pilha 8.36 8.9 1.26 3 | postesCorrente 1 e 2.5, .35, raio .1 | corrente 1 2.5 .3 .4 (só presa) | cestinhas 6.15 6.55 .95 1.25
```
O carrinho sai da conta enquanto o Gustavo o leva. O cenário (A3) usa **a mesma tabela**; se a malha passar dela em mais de 3 cm, `tools/confere-glb.mjs` reclama.

### 7.2 Interface

```js
/** @typedef {Object} Nav
 * @property {(de:Ponto,para:Ponto,o?:{raio?:number,evita?:number[],velha?:Rota})=>Rota|null} rota
 * @property {(id:string,forma:{x:number,z:number,r:number},custo?:number)=>void} bloqueia  custo Infinity = parede; 3 = poça
 * @property {(id:string)=>void} libera
 * @property {(x:number,z:number,raio:number)=>boolean} livre
 * @property {(agentes:Agente[],dt:number)=>void} move      desvio + separação; escreve x, z, rumo, vel, andou
 * @property {(a:Ponto,b:Ponto,altura?:number)=>boolean} ve  linha de visada entre móveis (presença, olhar)
 * @property {FilaVagas} filas */
/** @typedef {{id:string,x:number,z:number,rumo:number,vel:number,velMax:number,raio:number,
 *   rota:Rota|null,parado:boolean,prioridade:number,ignora?:string[],par?:string}} Agente */
/** @typedef {Object} FilaVagas
 * @property {(posto:Posto,id:string)=>number} entra @property {(id:string)=>void} sai
 * @property {(posto:Posto)=>string[]} ids @property {(posto:Posto,lugar:number)=>Ponto} ponto */
```

### 7.3 Como fazer
- **Malha** de 0,10 m sobre X -6 a 15, Z -2 a 17; custo dinâmico por cima do fixo. A* com 8 vizinhos, puxão de corda no resultado. No máximo **2 rotas novas por passo** (o resto espera a vez).
- **Desvio** por amostragem: 9 rumos x 3 velocidades por pessoa, nota por proximidade do rumo desejado, tempo até bater (horizonte 1,2 s) e preferência por **passar pela direita**. Depois, separação dura em 2 repetições.
- **Distâncias medidas na planta** (`planta.mjs`): corredor de 1,25 m; quem passa por alguém parado numa vaga fica a **0,53 m** no corredor das geladeiras e a 0,59 a 0,64 m nos outros. Logo: conforto 0,56 m; **mínimo duro 0,42 m**, com raio de parede 0,26 ao espremer; `corpo.acao='passaDeLado'` quando a folga for menor que 0,56.
- Nunca atravessa: se em 2 s não andou 0,3 m, refaz a rota; se em 6 s não resolveu, o de menor prioridade recua até o último ponto livre (procura, não teletransporte).
- Impasse de frente no corredor: quem está mais perto da ponta sai de lado; critério de empate, `id`.
- Vagas e lugares de fila são reservados antes de andar. Quem chega à fila mira o último lugar livre e **corrige no caminho**.
- Abraço, conversa e puxão usam `par`: a separação cai para 0,35 m só entre os dois.

---

## 8. Comandos (única entrada da simulação)

Objeto simples com `c`. Comando impossível é ignorado em silêncio e devolve o evento `comando.recusado {c, porque}`. A entrada mede o gesto; **quem julga é a simulação.**

| `c` | Dados | Observação |
|---|---|---|
| `camera` | `modo:'GERAL'\|'POSTO'\|'PERTO'\|'PORTA'\|'RUA'`, `posto?`, `pessoa?`, `espia:-1\|0\|1`, `viagem:boolean` | Mandado ao partir (`viagem:true`) e ao chegar. Presença só com `viagem:false` |
| `pao.inclina` | `v:0..1` | 0 solta; 0,33 é só segurar; 1 são 90 px puxados. Mandar quando mudar mais de 0,03, no máximo 1 por quadro |
| `pao.pronto` | `lugar:0..3` | Entrega saquinho pronto |
| `frios.passada` | `tam:0..1`, `dur:s` | Uma ao fim de cada passada (inversão do dedo) |
| `frios.peca` | | Puxou a mortadela |
| `caixa.passa` | `item:id`, `ms:number` | Tempo que o dedo levou para cruzar os 120 px |
| `caixa.moeda` | `valor` | 0,5 1 2 5 10 20 |
| `caixa.balas` | | |
| `posto.solta` | `posto` | Dedo saiu; começa a contar 1,5 s |
| `ajuda` | `pessoa` | "Posso ajudar?" |
| `puxa` | `pessoa`, `preso:indice` | Só depois dos 40 px |
| `forno` · `corrente` · `latinha` · `quadro` | | Toque no objeto |
| `gustavo` | `tipo:'repor'\|'poca'\|'caixas'\|'cestinha'`, `ref` | |
| `geladeira` | `porta:0..7` | |
| `picole` | `pessoa` | |
| `livia.abraca` | | Toque na Lívia, modo normal |
| `porta` | `palmos:+1`, `abre:0..1` ou `fecha:0..1` | Erguer no meio do dia; abrir em `ABRIR`; puxar em `FECHAR` |
| `livia.toque` | `alvo:string` | Modo da Lívia |
| `livia.segura` | `alvo`, `liga:boolean` | |
| `ensinou` | `gesto` | A ajuda mostrou; conta em `ensinado` |

---

## 9. Eventos

### 9.1 Barramento (`src/comum/barramento.js`, A8)

```js
/** @typedef {{nome:string, t:number, x?:number, z?:number, [k:string]:any}} Evento */
criaBarramento() -> {
  ouve(nome, fn) -> cancela,      // 'pao.*' e '*' valem
  emite(nome, dados),             // para eventos da apresentação
  entrega(lista)                  // eventos do passo, na ordem
}
```
Erro em um ouvinte é anotado em `__jogo.erros` e **não** derruba os outros. Ouvinte não manda comando na hora: devolve pela entrada, no próximo quadro. Evento com lugar traz `x,z`.

### 9.2 Catálogo da simulação

| Evento | Dados | Quem costuma usar |
|---|---|---|
| `dia.abriu` | `dia, ar, estreias[]` | todos |
| `dia.mare` | `n:1..3, fase:'sobe'\|'desce'` | som |
| `dia.ultimos` · `dia.fechar` · `dia.acabou` · `dia.fechouCedo` | | app, ui, câmera |
| `porta.desceu` | `palmos, motivo:'chateado'\|'semPagar', id` | cena, som |
| `porta.subiu` · `porta.alca` | `palmos` · `pronta` | cena, som |
| `pessoa.surgiu` · `pessoa.sumiu` | `id` (na ponta da calçada) | gente |
| `pessoa.entrou` · `pessoa.saiu` | `id, fregues` · `id, como` | ui, som |
| `pessoa.pegou` · `pessoa.devolveu` | `id, item, vao` | gente, cena |
| `pessoa.faltou` · `pessoa.desistiu` · `pessoa.ofendida` | `id, item` · `id, motivo` · `id` | gente, som |
| `pessoa.fila` · `pessoa.trocouFila` | `id, posto, lugar` · `id, de, para` | |
| `pessoa.bufou` · `pessoa.sorriu` · `pessoa.perdida` · `pessoa.acenou` | `id` | gente, som |
| `pessoa.ajudada` | `id, por, resposta` | ui, som |
| `pessoa.conversa` | `a, b, liga` | som |
| `pessoa.escorregou` · `pessoa.impulso` | `id, x, z` · `id` | gente, som |
| `fala` | `quem, chave, texto` | ui, som |
| `posto.chegou` | `posto, id, pedido, sempre:boolean` | ui, câmera |
| `posto.maos` | `posto, quem:'mao'\|'auto'` | postos |
| `posto.ponto` | `posto, resultado, id, valor` | som, postos |
| `posto.embalo` · `posto.quaseAcaba` | `posto, nivel, antes` · `posto` | som, cena |
| `posto.sempreMostra` | `posto, n` (funcionária conta nos dedos) | gente |
| `pao.rolou` · `pao.caiu` | `n` · `n, pedido` (dentro do saquinho) | postos, som |
| `pao.fechou` · `pao.excesso` · `pao.avulso` · `pao.assadeira` · `pao.faltou` | `n, pedido` · `n` · `n, lugar` · `resta` · | postos, som |
| `forno.fase` | `de, para, dourada` | cena, som |
| `frios.fatia` | `g, peso, tam, ritmo:0..1` | postos, som |
| `frios.engasgou` · `frios.canta` · `frios.peca` · `frios.fechou` | · `liga` · `resta` · `peso, pedido` | postos, som |
| `caixa.bip` | `posto, item, nota, frase` | postos, som |
| `caixa.falha` | `posto, item, porque:'rapido'\|'ovo'\|'troco'` | postos, som |
| `caixa.pagamento` · `caixa.moeda` · `caixa.fechou` | `posto, tipo, falta` · `posto, valor, falta, voltou` · `posto, total` | postos, ui, som |
| `caixa2.fase` | `para` | cena, som |
| `correria` | `liga` | todos |
| `cheiro` | `liga, x, z, raio` | cena |
| `barulho` | `x, z, raio, fonte` | som, ui (espelho), gente |
| `chao` | `id, tipo, x, z, liga` | cena |
| `geladeira` · `vao` · `estoque` | `porta, aberta` · `vao, n` · `qual, n` | cena, som |
| `luz` | `estado:'normal'\|'piscando'\|'apagao'` | cena, som |
| `gustavo` | `tarefa, ref, fase:'aceita'\|'cheio'\|'comeca'\|'acaba'` | gente, som |
| `meninas` | `quem, fez, alvo?` | gente, som |
| `pessoa.encarada` | `id` (a Vitoria olhou para quem passa) | gente, som |
| `freguesia.presente` | `fregues, fase:'chega'\|'deixa'` | gente, cena, som |
| `puxao` | `id, item, deu:'certo'\|'escapou'\|'inocente'` | laço (tempo lento), postos, som |
| `faisca` | `tipo, fase:'aviso'\|'comeca'\|'acaba'` | cena, som |
| `ensino` | `gesto, passo:'olha'\|'convida'\|'mostra', alvo` | ui, gente |
| `livia.*` | `rodada` · `toque {certo, alvo}` · `conta {n}` · `nota {i}` · `ajuda {passo}` · `acabou` | ui, som |
| `comando.recusado` | `c, porque` | som (toque surdo), QA |

### 9.3 Segredos
Eventos `segredo.*` (`segredo.motivo`, `segredo.tentacao`, `segredo.escondeu`, `segredo.escapou`) **não passam pelo barramento**: ficam em `sim.qa.segredos`. `estado.pessoas[i].estado` nunca vale `ESCONDE`, `DISFARCA` nem revela `RONDA` de mão-leve: `visivelComo` troca por `EXAMINA` ou `ANDA`. O que a pessoa faz com as mãos aparece em `corpo.acao` (`escondeCinturaF`...), porque é a pista honesta; guardar celular usa ações da mesma família. Um teste varre o código fora de `src/sim` e `src/app/qa.js` atrás de `motivo`, `tentacao`, `segredo` e `.qa`.

### 9.4 Eventos da apresentação
`app.estado {de,para}` · `app.carga {etapa,p}` · `app.pausa {liga}` · `app.tamanho {l,a,emPe}` · `app.qualidade {nivel,antes}` · `app.contexto {perdido}` · `cam.partiu {de,para}` · `cam.chegou {modo,posto,pessoa}` · `toque {alvo,tipo}` · `toque.vazio {x,y}` · `gesto {nome,fase,v}` · `ajuste {nome,valor}` · `salvou {ok}`.

---

## 10. Cena (`src/cena/`, A3)

```js
/** Todas as peças da apresentação têm esta forma. @typedef {Object} Peca
 * @property {(q:Quadro)=>void} quadro
 * @property {(n:PerfilQualidade)=>void} [qualidade] @property {()=>void} [descarta] */
/** @typedef {{alfa:number,dt:number,t:number,estado:Estado,camera:Camera,qualidade:Qualidade}} Quadro */

export function criaCena({cena3, render, recursos, barramento, alvos, qualidade}) {} // -> Cena
/** @typedef {Peca & {
 *   luzEm:(x:number,z:number,saida:Float32Array, y?:number)=>Float32Array,   // 18 números: cubo ambiente de 6 faces RGB (ARTE 15.2), y=1.1, já com hora, porta, embalo e apagão
 *   noDe:(nome:string)=>THREE.Object3D|null,                     // 'forno.porta', 'geladeira.3', 'porta.alca'...
 *   pontoDe:(nome:string,saida:THREE.Vector3)=>THREE.Vector3,
 *   reticula:(alvos:THREE.Vector3[],camera:THREE.Camera)=>void,   // quem tampa vira retícula
 *   rua:{janela:(n:number,nivel:number,agora?:boolean)=>void, festa:(nivel:number)=>void, ceu:(ar:string)=>void},
 *   presentes:(lista:number[])=>void,                             // objetos dos fregueses 1 a 8
 *   giz:(liga:boolean)=>void }} Cena */
```

### 10.1 Malhas
- **Estático** por móvel: um nó por móvel (`mv_gondolaA`), um material atlas para tudo que é opaco. Meta: até 28 chamadas para a loja inteira, 10 para a rua.
- **Produtos:** `InstancedMesh` por produto. No nível B, e em toda prateleira a mais de 8 m, o enchimento vira uma malha só de caixas com o rótulo do atlas (1 chamada para todos os produtos). Enchimento de prateleira (decorativo) e as 8 unidades do vão na mesma malha instanciada; unidade que sai é trocada com a última da faixa e `count` diminui.
- **Peças móveis** são nós próprios com pivô no lugar certo (21.3); as repetidas (engradados, caixas, mortadelas, cestinhas) são instanciadas em tempo de carga a partir do primeiro nó, com os outros servindo de posição: portas das geladeiras, porta de aço (uma malha com a altura no shader, não 5 partes), porta do forno, corrente, mortadelas, caixas, engradados, cestinhas.
- A parede do fundo e a fachada são de face única (`side: FrontSide`), como manda o Anexo B.

### 10.2 Materiais (`materiais.js`)
Uma fábrica só; ninguém cria material fora dela (nem A4, A5, A6: importam `material(familia, opcoes)`). Famílias: `solido` (luz assada), `produto` (instanciado), `gente`, `multidao`, `vidro`, `aceso`, `rua`, `efeito`. **Meta: 12 programas de shader no jogo.** Toda alteração por `onBeforeCompile` precisa de `customProgramCacheKey` próprio.
`renderer`: `outputColorSpace` sRGB, `toneMapping` `NeutralToneMapping`, exposição 0,72, sem pós-processamento em nenhum nível: brilho de lâmpada é cartão com textura.

### 10.3 Luz
Receita, números e horas do dia: ARTE 15 e 16. Aqui, o contrato.
- **Duas camadas assadas em RGB**, A (trilhos, vitrine, geladeiras) e B (rua), em 3 atlas (`estrutura`, `moveis`, `rua`): `luz-<atlas>-<a|b>.webp`, gravadas em raiz, com as faixas em `luz.json`. O shader soma `A² · faixaA · uTrilhos + B² · faixaB · uRua · uPorta`. Hora muda `uRua`; porta muda `uPorta`; apagão derruba `uTrilhos`. Nada é assado de novo.
- **Embalo por posto:** quatro manchas suaves somadas no mesmo shader (`uEmbalo`, centro fixo, cor por nível), sem luz dinâmica e sem textura.
- **Gente e objeto móvel** usam `luzEm(x,z)`: sondas de 9 x 18 x 3 pontos com cubo ambiente de 6 cores (`sondas.bin`), interpoladas 10 vezes por segundo por pessoa. No LOD 2 basta a média das 6. A luz principal é calculada no shader de gente, com direção `camera.luzGente`; **não há luz do Three iluminando a cena**.
- **Sombra:** mancha macia instanciada sob cada pessoa em todo nível. No nível A, soma-se um mapa de 1024 com gente e objetos móveis (malha do LOD 1), vindo do alto, que escurece até 35%; a câmera de sombra encaixa no texel para não tremer.

### 10.4 Retícula
`uFuro` por móvel (compartilhado com os produtos dele) e por pessoa: descarte por matriz de Bayer 4x4, 35% visível, 150 ms. Sem transparência ordenada. Teste de oclusão contra `MOVEIS` na CPU, 10 vezes por segundo.

---

## 11. Personagens (`src/gente/corpos/`, A4)

```js
export function criaMontador({recursos, material, qualidade}) {} // -> Montador
/** @typedef {Object} Montador
 * @property {(p:Pessoa)=>Boneco} monta      cliente: junta partes; elenco: clona. Usa cache por aparência
 * @property {(b:Boneco)=>void} devolve @property {(n:number)=>void} aquece   monta n clientes durante a carga */
/** @typedef {Object} Boneco
 * @property {THREE.Group} raiz @property {THREE.Skeleton} esqueleto @property {Record<string,THREE.Bone>} ossos
 * @property {THREE.SkinnedMesh[]} malhas @property {THREE.SkinnedMesh} rosto
 * @property {number} alturaQuadril  m @property {number} escala
 * @property {(lod:0|1|2)=>void} lod @property {(nome:string,forca:number)=>void} expressao
 * @property {(v:Float32Array)=>void} luz   os 18 números de luzEm @property {(v:number)=>void} furo
 * @property {{variante:number[], cores:number[]}} multidao   dados para o LOD 2 */
```

### 11.1 Esqueleto único: 47 articulações, 40 deformam

```
raiz
└ quadril └ coluna1 └ coluna2 └ peito
   │                              ├ pescoco └ cabeca ├ olho_L, olho_R, soq_cabeca ├ cabelo1 └ cabelo2 └ cabelo3
   │                              └ clavicula_* └ braco_* └ antebraco_* └ mao_* ├ polegar1_* └ polegar2_*
   │                                                                            ├ indicador1_* └ indicador2_*
   │                                                                            ├ dedos1_* └ dedos2_*
   │                                                                            └ soq_mao_*
   ├ coxa_* └ perna_* └ pe_* └ ponta_*
   └ soq_cinturaF  soq_cinturaT  soq_bolso  soq_bolsa
```
- **Repouso em A, braço a 38° do corpo**, em todos, crianças inclusive (é a pose em que os corpos da ARTE são gerados; o boneco do experimento era em T: refazer). Criado **só** por `tools/blender/comum/esqueleto.py` (`cria(proporcoes)`). **A direção de cada osso em repouso é igual em todos os corpos; só o comprimento muda.** É a condição para um clipe servir a todos.
- Soquetes: `use_deform=False`, exportados com `export_def_bones=False`. Eixo do soquete da mão: +Y sai da palma, +Z para os dedos.
- Até 4 influências por vértice. Nenhum ponto, espaço ou dois-pontos em nome (o Three os apaga).

### 11.2 Arquivos
- Elenco: um `.glb` por pessoa. Malhas `m_corpo`, `m_rosto`, `m_cabelo`, `m_oculos` (LOD 0) e `m_lod1`. **Nunca duas pessoas no mesmo arquivo** (os ossos seriam renomeados).
- Clientes: **um** `clientes.glb`, um esqueleto, todas as partes: `m_corpo_0..5`, `m_rosto_0..7`, `m_cabelo_0..11`, `m_cima_0..7`, `m_baixo_0..4`, `m_sapato_0..3`, `m_ac_<nome>`, `m_ass_1..16` (assinatura dos fregueses), e as versões `m1_*` (LOD 1) e `m2_*` (LOD 2).
- Partes de corpo e roupa têm os **mesmos** morphs de forma: `f_largo`, `f_magro`, `f_barriga`, `f_curvado`. O montador os aplica na CPU, uma vez, e descarta: não custam nada no jogo.

### 11.3 Montagem do cliente
Escolhe as partes, aplica `f_*`, altera comprimentos (translação dos ossos, até 8%), junta tudo que não é rosto em **uma** `BufferGeometry` (`mergeGeometries`; zerar `morphAttributes` **e** `morphTargetsRelative`, senão ele devolve `null`), e grava a cor por vértice a partir da faixa (`pele, cima, baixo, sapato, cabelo, acessorio`). Resultado: 2 chamadas por cliente (corpo, rosto). Montagem fora da tela, na carga e depois no máximo uma por quadro, quando `pessoa.surgiu`.

### 11.4 Rosto
Morphs só em `m_rosto`, 12, sem normais de morph (metade da memória; ligar só se a luz denunciar), com os nomes do gerador já testado (ARTE 5.3):
`pisca_L pisca_R sorri abre bico brava sob arreg triste pal palinf torto`. `sorri` aceita valor negativo. No LOD 1: `pisca sorri abre brava sob`.
`EXPRESSOES` (receitas na ARTE 5.4): `neutro feliz radiante orgulho triste brava emburrada entediada impaciente irritada cansada esbaforido procura surpresa vergonha esforco sono caraDeNada` e `quase` (o canto da boca da Vitoria). Olhos giram por osso. Trocas em 150 ms.
A Vitoria não tem `feliz`, `radiante` nem `orgulho`, e nela `sorri` nunca passa de 0,10: `expressao()` ignora e anota erro em teste.

### 11.5 Três níveis de detalhe

| | Quando (altura na tela, px CSS) | Triângulos (elenco / cliente) | Desenho |
|---|---|---|---|
| LOD 0 | mais de 260 | 24 mil / 12 mil | `SkinnedMesh`, rosto com morph, molas |
| LOD 1 | 90 a 260 | 8 mil / 5 mil | `SkinnedMesh` única, com os 5 morphs acima |
| LOD 2 | menos de 90 | 1,5 mil / 1,2 mil | clientes: **todos em 1 chamada** (multidão); elenco: `SkinnedMesh` |

Folga de 12% entre subir e descer. Mãos, presos e etiqueta existem do LOD 1 para cima (é onde o furto se lê). **Multidão** (`multidao.js`, código testado): uma geometria com todas as variantes, cada vértice com o atributo `variante` (a GPU percorre todas as variantes para cada pessoa: a geometria somada não passa de 9 mil triângulos); o shader recolhe o que não é daquela pessoa; pose vem de uma `DataTexture` RGBA32F de `ossos*3` por `pessoas`; sombra com `customDepthMaterial` igual. Nos dados por pessoa: linha da pose, variantes e índices de cor.

---

## 12. Animação (`src/gente/movimento/`, A5)

```js
export function criaGente({cena3, recursos, montador, luzEm, barramento, alvos, qualidade}) {} // -> Gente
/** @typedef {Peca & {
 *   boneco:(id:string)=>Boneco|null,
 *   ponto:(id:string, onde:'cabeca'|'peito'|'maoL'|'maoR'|'cinturaF'|'cinturaT'|'bolso'|'bolsa'|'balao', saida:THREE.Vector3)=>THREE.Vector3,
 *   pessoas:(lista:Pessoa[]|null)=>void }} Gente      // null = usa o estado; lista = replay, capa, calçada */
```

### 12.1 Camadas, de baixo para cima
1. **Locomoção:** parado ↔ andar ↔ correr por `vel`; fase por `andou`. 2. **Postura** por humor. 3. **Ação** de corpo inteiro ou só do tronco. 4. **Olhar** procedural: cabeça até 70°, olhos até 30°, prioridade do GDD 8.3. 5. **Mão no alvo:** IK de dois ossos só perto do contato, LOD 0 e 1. 6. **Molas** em cabelo e avental, LOD 0. 7. **Rosto.**

### 12.2 Clipes
- Arquivos só com esqueleto, sem malha. `base.glb` (etapa 1) e `mais.glb` (etapa 2).
- Faixas: **rotação dos ossos + posição do `quadril`**. `tools/otimiza.mjs` apaga o resto (escala, posições, `soq_*`). Na hora de usar, a posição do quadril é multiplicada por `boneco.alturaQuadril / 0,92`.
- 30 qps, primeiro quadro no 0, **último quadro exato** (`dur*30`), contínuos com primeiro = último.
- Corpo de referência: 1,70 m, quadril a 0,92 m.
- Captura CMU: `data/<sujeito 3 dígitos>/<arquivo>.bvh`, índice em `cmu-mocap-index-text.txt` (acesso confirmado). Serve de base para andar, correr e gestos largos; mãos são feitas por nós.

### 12.3 Ações (`ACOES` em `nomes.js`)
`nome: {dur, contato, camada:'corpo'|'tronco'|'braco_R', laco, etapa}`. `contato` é a fração em que a mão toca: a simulação muda o dono do objeto **nesse instante** e a animação põe a mão lá. Nome da ação = nome do clipe.

| Grupo | Ações (`dur` s; `contato`) |
|---|---|
| Base | `parado parado2 parado3 andar andarLeve andarPesado andarIdoso correr passaDeLado` (contínuas) |
| Mãos | `pegaAlto pegaBaixo` (1,1; .45) `poeCesta` (.6; .6) `compara` (1,6) `devolve` (.9; .55) `seguraItem` (contínua) |
| Esconder | `escondeCinturaF escondeCinturaT escondeBolso escondeBolsa` (`gesto(n)`; .55) |
| Guardar | `guardaCinturaF guardaCinturaT guardaBolso guardaBolsa mexeCelular bebeGarrafinha` (mesmas durações, mesmo desenho geral) |
| Espera | `trocaPe relogio cruzaBraco bufa viraPorta procura examina` |
| Social | `conversa1 conversa2 acena mostraDedos pedeCom fala1 ri abraca recebeAbraco entregaPresente` |
| Percalço | `escorrega abaixaPorta largaCesta ofendida pego vergonha desiste devolveContrariado` |
| Pagar | `pagaCelular daDinheiro recebeTroco pegaSacola danca1 danca2` |
| Rachel | `despeja giraSaquinho giraCostas escreve contaDedos abreBracos trocaAssadeira riSentada arrumaPao buscaAssadeira` |
| Tatiane | `corta dobraPapel leque trocaPeca batom alinha` |
| Vitoria | `passaItem passaSemOlhar reviraOlhos lixaUnha encara bebeLata bateUnha anuncia quaseSorri` |
| Kethelyn | `passaDancando celular espana dancaK1 dancaK2 soltaCorrente iluminaCelular neutra` |
| Gustavo | `ofega carregaCaixa repoe rodo levantaCaixas quadroLuz joinha negaCabeca puxaPorta tiraFornada` |
| Meninas | `correM pula sobe aponta comePicole esconde espia boceja` |
| Fim do dia | `sentaEngradado sentado levanta` |

São mais de 100 clipes, e nem todos cabem. Prioridade de produção: a do Anexo C do GDD. **Reserva** (campo `reserva` em `ACOES`; não é defeito usar): `parado2 parado3 → parado`, `andarLeve andarPesado andarIdoso → andar`, `conversa2 fala1 → conversa1`, `danca2 → danca1`, `dancaK2 → dancaK1`, `batom alinha arrumaPao bateUnha → examina`, `anuncia → acena`, `guarda* → esconde*` correspondente. Os clipes de mãos e de esconder não têm reserva: sem eles não há furto justo. Faltou clipe: `animador` cai em `parado`, anota o nome em `__jogo.faltando` e o jogo segue.

### 12.4 Regras
- `ação.tempo = (t - corpo.desde) / corpo.dur * clipe.duration`; `mixer.update(0)`. **Nunca** `mixer.update(dt)`.
- Fase do passo = `andou / passada`, com `passada` medida em cada clipe (metros por ciclo, na tabela de `clipes.js`) e proporcional à perna. Pé não escorrega e o replay sai igual.
- Transição de 0,18 s entre ações, com peso calculado de `t - desde` (a ação anterior fica guardada em `antes`).
- Objeto na mão muda de pai no `contato`, por `soquetes.js`; nunca some e aparece.

---

## 13. Câmera (`src/camera/`, A6)

```js
export function criaCamera({gente, cena, barramento, manda}) {} // -> Camera
/** @typedef {Peca & {
 *   tres:THREE.PerspectiveCamera, modo:'GERAL'|'POSTO'|'PERTO'|'PORTA'|'RUA'|'POSTE'|'CAPA'|'LIVIA', posto:Posto|null, pessoa:string|null,
 *   viajando:boolean, chegaEm:number, luzGente:THREE.Vector3, ocupada:boolean,        // ocupada = gesto em curso: não se mexe sozinha
 *   vai:(destino:{modo:string,posto?:Posto,pessoa?:string,quadro?:'janelas'|'equipe'|'levar'|'cecilia'}, o?:{dur?:number,corta?:boolean})=>void,
 *   espia:(v:-1|0|1)=>void, gira:(dx:number)=>void, aproxima:(p:number)=>void,
 *   mostraReplay:(i:number)=>Promise<void>, calma:(liga:boolean)=>void,
 *   tamanho:(l:number,a:number)=>void, escalaFigura:number,
 *   paraTela:(v:THREE.Vector3,saida:{x:number,y:number,atras:boolean})=>void }} Camera */
```
- Destinos em `contratos/cameras.js` (Anexo B), interpolados por proporção da tela entre 0,46 e 2,16.
- Viagem: posição por curva que passa por cima dos móveis (altura mínima 2,3 m no meio quando cruza gôndola), mira e campo com a mesma suavização; a troca no meio parte de onde está, nunca pula.
- Manda `camera` à simulação ao partir e ao chegar. A volta automática (2,5 s, só nos dias 1 a 3) mora aqui e respeita `ocupada`.
- `PERTO`: acompanha com mola crítica (0,25 s) a posição interpolada; gira por arrasto; se um móvel entra na frente, quem resolve é a retícula, não a câmera.
- **`escalaFigura`:** pelo cálculo das câmeras do Anexo B, na visão geral em pé (390 x 844) uma pessoa de 1,65 m fica com **23 a 28 px** de altura (31 a 36 px deitado; 71 a 83 px em 1440 x 900). Pequeno demais para ler humor. A câmera publica um fator (1 nos mergulhos, até 1,5 na geral em pé) e a gente cresce em torno dos pés durante a viagem. Só imagem; a simulação não muda. Balões e bufadas têm tamanho mínimo em tela.

---

## 14. Entrada, alvos e gestos (`src/entrada/`, A6)

```js
/** Quem desenha registra o que pode ser tocado. @typedef {Object} Alvo
 * @property {string} id   'pessoa:c12' 'posto:frios' 'vao:cafe' 'chao:3' 'geladeira:2' 'forno' 'corrente' 'latinha' 'freezer'
 *                         'quadro' 'porta.alca' 'saquinho:1' 'mortadela' 'item:4' 'moeda:5' 'balas' 'preso:c12:0' 'livia' 'espelho'
 *                         na capa: 'capa:caderneta' 'capa:livia' 'capa:calendario'
 * @property {string} tipo @property {any} ref
 * @property {(saida:THREE.Vector3)=>void} ponto   centro no mundo
 * @property {number} raio    m; vira px na tela, mínimo 24 (44 no modo da Lívia)
 * @property {(ctx:{modo:string,posto:Posto|null,estado:Estado})=>boolean} vale
 * @property {(estado:Estado)=>number} [aperto]   desempate: maior vence
 * @property {string} rotulo   texto para leitor de tela e teclado
 */
alvos.poe(alvo); alvos.tira(id); alvos.em(xpx, ypx, raioPx=44) -> Alvo|null; alvos.lista() -> Alvo[] visíveis;
criaEntrada({elemento, alvos, camera, manda, barramento}) -> Peca & { liga(bool), modo(nome) }
```
- **Escolha por distância na tela**, não por raio na malha: projeta os centros, pega o mais perto até 44 px, desempata por `aperto`. Alvo atrás de móvel não vale (mesma conta da retícula), salvo se está em retícula.
- `pointerdown` escolhe o alvo e **trava**. Um ponteiro só; os outros são ignorados. `pointercancel`, giro da tela e perda de foco encerram o gesto como "soltou".
- Tempos por `event.timeStamp` e trajetória por `getCoalescedEvents()` quando existir (iPhone antigo não tem): o leitor do caixa mede 60 ms mesmo a 30 qps.
- Toque durante viagem: guarda o último e executa em `cam.chegou`.
- `gestos.js` traduz arrasto em número, um tradutor por contexto (`inclina`, `vaivem`, `cruzaLeitor`, `puxa`, `gira`, `espia`, `alca`, `picole`). Só ele conhece pixels; os limites vêm da tabela do GDD.
- Proteções da página: `touch-action:none`, `user-select:none`, bloqueio de `gesturestart`, `dblclick` e do segundo `touchend` em menos de 400 ms, exceto em cima de botão (igual ao final do `js/jogo.js` atual), sem menu de contexto.
- Teclado: GDD 3.3; foco circula por `alvos.lista()`; botões da interface são HTML de verdade.

---

## 15. Postos em cena (`src/postos/`, A6)

`criaPostos({cena3, recursos, camera, gente, barramento, alvos, material}) -> Peca`. Desenha só o que está em primeiro plano no mergulho: assadeira e pães rolando, saquinho que engorda (morph `cheio`), rótulo à caneta, fatias, ponteiro, papel, esteira, leitor, gaveta, dinheiro; e o puxão no `PERTO`.
- **Pães:** até 12 na assadeira + 12 no saquinho, instanciados. O caminho de cada um é uma curva calculada (rola, borda, 0,22 s de queda), acertada por `pao.rolou` e `pao.caiu`. Sem física de corpos rígidos.
- O dedo mexe o objeto no quadro (`gesto`); se a simulação discordar, o objeto se acerta em 120 ms.
- Mão da funcionária: `corpo.acao` do posto dá o gesto geral e a IK encosta a mão no objeto (`postos.pega(nome)` expõe o ponto).
- Fora do mergulho este módulo fica invisível e sem custo; na visão geral quem mostra o posto é a cena.

---

## 16. Interface (`src/ui/`, A7)

```js
criaUi({raiz, barramento, manda, camera, gente, salvar, som, app}) -> Peca & {
  tela(nome:'carregando'|'capa'|'pausa'|'caderneta'|'ajustes'|'cupom'|'semWebgl'|null, dados?) }
app -> { estado, comeca({modo}), pausa(liga), saiDoDia(), ajuste(nome, valor) }   // oferecido pelo A8
```
- HTML e CSS sobre o canvas; `pointer-events:none` na raiz, `auto` só nos botões. Balões: elementos reaproveitados (6 de pedido, 2 de fala), movidos por `transform`, sem ler layout por quadro.
- **Espelho:** `<canvas>` 2D de 192 px, 8 vezes por segundo, planta assada + silhuetas com `aparencia.corCima` (ou a cor da blusa do elenco). Não usa WebGL.
- Uma fonte: `fontes/baloo2.woff2`. Texto do jogo todo em `src/ui/textos.js`, inclusive as falas do Anexo D por chave.
- Estados do app (`src/app/estados.js`): `CARREGANDO CAPA ABRIR LOJA ULTIMOS FECHAR RUA REPLAY FECHOU_CEDO PAUSA`. Só o app troca; os outros ouvem `app.estado`.
- Sem WebGL2: `tela('semWebgl')` antes de baixar qualquer recurso. O teste cria o contexto de verdade.

## 17. Som e fala (`src/som/`, A7)

```js
criaSom({barramento, camera}) -> Peca & {
  destrava():Promise<void>,                                 // no primeiro toque; chamar em todo pointerup até funcionar
  toca(nome, {x,z,vol=1,tom=0,quando=0}={}),                // com x,z: panorama e volume pela câmera
  musica({niveis:Record<Posto,0|1|2|3>, correria:boolean, tensao:boolean}),
  volumes({som,musica}), pausa(liga) }
criaFala() -> { diz(texto,{corta=true}={}), cala(), temVoz():boolean }   // speechSynthesis pt-BR, só no modo da Lívia
```
- Web Audio, tudo sintetizado. Relógio único com agenda de 120 ms à frente; 104 bpm; mesma tonalidade para pão, bipe e música.
- Ruídos longos (loja, rua) e instrumentos são **renderizados uma vez** em `OfflineAudioContext` na carga: tocar é só `AudioBufferSourceNode`. Até 24 vozes; a mais antiga e mais baixa cede.
- iPhone: `AudioContext` nasce suspenso e volta de ligação como `interrupted`; `destrava()` cobre os dois. Voz: carregar `getVoices()` de novo em `voiceschanged`.

## 18. Salvamento (`src/salvar/`, A7; conta pura em `src/sim/regras/progresso.js`, A2)

```js
criaSalvar() -> { le():Salvo, grava(s:Salvo):boolean, muda(fn:(s:Salvo)=>void), apaga(), disponivel:boolean }
aplicaResultado(s:Salvo, r:ResultadoDia) -> Salvo      // pura, devolve novo; A2
perfilDe(s:Salvo) -> Perfil                            // pura; A2
```
Formato, chave `mix-olho-do-dono` e tolerância: GDD 19. A chave antiga não é tocada. `?salvo=memoria` nunca escreve no aparelho.

---

## 19. Qualidade e orçamentos

### 19.1 Contrato (`src/qualidade/`, A8)
`criaQualidade({render, barramento}) -> { nivel:'A'|'M'|'B', perfil:PerfilQualidade, mede(ms), trava(nivel|null) }`

| `PerfilQualidade` | A (alto) | M (médio) | B (baixo) |
|---|---|---|---|
| Alvo | 60 qps | 60, aceita 30 | 30 |
| Densidade máxima de pixels | 2 | 1,5 | 1,1 |
| Suavização de borda do canvas | sim | sim | sim no 1º quadro da sessão; não muda depois |
| Sombra de gente | mancha e mapa de 1024 | mancha | mancha |
| Gente a menos de 90 px | LOD 1 (visão geral larga) / LOD 2 | LOD 2 | LOD 2 |
| LOD 0 ao mesmo tempo | 4 | 3 | 2 |
| Cadência de pose: em foco / meio / longe | 60 / 60 / 30 Hz | 60 / 30 / 20 | 30 / 15 / 10, com poses compartilhadas |
| Molas, IK | sim | só em foco | não |
| Textura (lado máximo) | 2048 | 2048 | 1024 |
| Partículas vivas | 300 | 150 | 60 |

### 19.2 Orçamento por quadro (pior caso: 12 clientes, 5 da equipe, 2 meninas)

| | A | M | B |
|---|---|---|---|
| Chamadas de desenho (no A, com sombra) | 140 | 90 | 60 |
| Triângulos (no A, com sombra) | 400 mil | 210 mil | 130 mil |
| – loja e rua | 90 mil | 70 mil | 42 mil |
| – produtos | 70 mil | 50 mil | 23 mil |
| – gente à vista | 140 mil | 90 mil | 65 mil |
| Memória de textura | 120 MB | 90 MB | 45 MB |
| CPU total no aparelho-alvo | 8 ms | 10 ms | 22 ms |
| – simulação, por passo | 1,5 ms | 2 ms | 4 ms |
| – gente | 2,5 | 3 | 7 |
| – câmera, cena, postos, ui | 1,5 | 2 | 4 |
| – envio ao WebGL | 2,5 | 3 | 7 |

Nesta máquina, a simulação tem de fazer um dia inteiro (270 s) em **menos de 0,5 s** em Node, para o QA rodar milhares de dias.

### 19.3 Ajuste automático
- Partida: `B` se `deviceMemory <= 3` ou `hardwareConcurrency <= 4` fora de Apple; `A` em Apple e computador; `M` no resto. O último nível bom fica em `sessionStorage`.
- Mede a mediana e o percentil 80 do intervalo entre quadros em janelas de 2 s, ignorando aba escondida, carga e viagem de câmera. Duas janelas ruins (P80 acima de 22 ms no alvo 60, ou de 40 ms no alvo 30): desce um degrau. Subir: 25 s de folga, só na `CAPA` ou entre dias.
- Degraus de A até B: densidade de pixels em passos de 0,25 → mapa de sombra → LOD e cadência → travar em 30. Um por vez.
- **Modo de economia do iPhone** trava em 30 qps: se descer dois degraus não melhorou o intervalo, a causa não é peso; volta e aceita 30.
- Mudança que recompila shader só na capa, na pausa ou no meio de uma viagem.

### 19.4 Celular fraco
1. **Poses compartilhadas:** longe e só andando, a pessoa usa uma das 8 fases já calculadas do seu tipo de andar (a linha da textura é a mesma para várias). 2. **Rodízio:** pose de longe é refeita em quadros alternados, um terço das pessoas por vez; posição no chão continua a cada quadro. 3. **Uma chamada para todos** em LOD 2. 4. Prateleira vira caixas com rótulo, uma chamada (10.1). 5. O espelho não custa GPU.

### 19.5 Contexto perdido
`webglcontextlost`: `preventDefault`, pausa, tela de carregando. `webglcontextrestored`: refaz texturas de dados (poses, sondas) e segue. Testar com `WEBGL_lose_context`.

---

## 20. Carregamento

| Etapa | O que | Teto de download | Libera |
|---|---|---|---|
| 0 | `index.html` + CSS + fonte | 90 KB | Porta de aço desenhada em CSS, já no lugar da capa |
| 1 | `dist/jogo.js` | 260 KB com gzip | Teste de WebGL2 |
| 2 | loja, rua com fachada e prédio, luz, sondas, produtos com rótulos em 1024, elenco (5), Lívia, Seu Antenor e 4 clientes, clipes base, postos | acumulado **6 MB** | Capa em 3D, o dia 1 e o modo da Lívia |
| 3 | nesta ordem: Cecilia, todas as partes de clientes, `mais.glb`, `festa.glb`, rótulos em 2048 | acumulado **12 MB** | Dia 2 em diante; baixa durante a capa e o dia 1 |

Tetos (MB). Etapas 0 e 1: 0,35. **Etapa 2:** loja 1,0 · rua 0,5 · luz e sondas 0,55 · produtos e rótulos 0,4 · elenco 0,28 cada (estimado: 0,23 a 0,26 com 24 mil triângulos; a Rachel do teste, sem enxugar, deu 0,455) · Lívia 0,28 · `clientes-base.glb` 0,7, **autossuficiente** · clipes base 0,3 · postos 0,4. Acumulado: **5,9**. **Etapa 3:** Cecilia 0,28 · `clientes.glb` 2,0 · `mais.glb` 0,6 · festa e presentes 0,9 · rótulos 0,5. Total: **10,2**.
- `recursos.pega(nome) -> Promise<GLTF|Texture|any>` e `recursos.ja(nome) -> valor|null` (`src/app/carga.js`). Até 4 pedidos juntos, 2 novas tentativas, tempo limite de 20 s. Falhou na etapa 3: o jogo segue com o que tem e tenta de novo.
- Endereço: `recursos/x.glb?h=<hash>`, com o hash do manifesto embutido no pacote. Pacote novo nunca pega recurso velho do cache.
- Fim da etapa 2: `renderer.compileAsync(cena, camera)` com uma pessoa de cada família de material, e desenho de 1 quadro fora da tela, para não engasgar no primeiro mergulho.
- A porta da capa sobe um palmo conforme `app.carga`; ela só fica arrastável com tudo pronto.

---

## 21. Recursos

### 21.1 Caminho
`tools/blender/<area>/*.py` → `/opt/estudio/obra/<area>/*.glb` (bruto, fora do repositório) → `node tools/otimiza.mjs <bruto> <recursos/...>` → `node tools/confere-glb.mjs`. Rodar Blender: `/opt/estudio/bl/bin/python tools/blender/loja/faz.py`. Cada script refaz tudo do zero, com semente fixa.

### 21.2 `otimiza.mjs` (a ordem importa)
```
dedup → prune({keepAttributes:true, keepLeaves:true, keepSolidTextures:true}) → weld → resample(1e-4)
→ [clipes: apaga faixas proibidas] → texturas WebP (cor q82, normal q90, luz quase sem perda) → reorder('size')
→ quantize({quantizationVolume: temEsqueleto ? 'scene' : 'mesh', quantizePosition:14, quantizeNormal:10, quantizeTexcoord:14})
→ EXT_meshopt_compression, método FILTER
```
Proibidos: `flatten`, `join`, `instance`, `palette`, `simplify` (perdem nomes de nó ou estragam morph). LOD se faz no Blender. Nunca usar o comando pronto `gltf-transform optimize`, que aplica alguns deles.

### 21.3 Nomes no .glb

| Prefixo | O quê | Exemplo |
|---|---|---|
| `mv_` | Móvel fixo, nome igual ao de `MOVEIS` | `mv_gondolaA` |
| `pm_` | Peça móvel; origem no eixo do movimento | `pm_geladeira_0..7` (dobradiça), `pm_forno`, `pm_portaAco`, `pm_corrente`, `pm_quadro`, `pm_mortadela_0..5`, `pm_caixa_0..5`, `pm_engradado_0..9`, `pm_pilha_0..5`, `pm_latinha`, `pm_carrinho`, `pm_alca`, `pm_assadeira`, `pm_presente_1..8`, `pm_caderneta`, `pm_plaquinha`, `pm_calendario` |
| `pr_` | Produto (1 unidade, origem no centro da base) | `pr_cafe`, `pr_cestinha`, `pr_sacola`, `pr_etiqueta` |
| `pt_` | Vazio: ponto ou direção | `pt_vao_cafe_0..7`, `pt_forno_vapor`, `pt_monitor1` |
| `jn_` | Janela da rua | `jn_1..16` |
| `m_ m1_ m2_` | Malha de gente, LOD 0, 1, 2 | `m_rosto`, `m1_cima_3` |
| `mat_` | Material; o jogo troca pela família | `mat_solido`, `mat_vidro`, `mat_aceso`, `mat_pele` |

- UV0 cor; **UV1 luz assada**, chamada `luz` no Blender, margem de 8 px. No Three: `textura.channel = 1`, `flipY = false`, `colorSpace = NoColorSpace`.
- Escala e rotação aplicadas; nada de escala negativa. Sem luz nem câmera no arquivo. Materiais sem imagem de cor definitiva: a fábrica troca por nome.
- Atributo próprio, se houver, começa com `_` e chega **em minúsculas** no Three.
- `confere-glb.mjs` falha se: nome fora da tabela, nó repetido, osso faltando ou com repouso girado diferente da referência, mais de um esqueleto, morph faltando, UV1 ausente em `mv_`, peso ou triângulos acima do teto, malha fora do obstáculo.

---

## 22. Montagem, versão e publicação

### 22.1 Montar
`esbuild src/app/entrada.js --bundle --minify --format=iife --target=es2020,safari15 --outfile=dist/jogo.js`, com `define` do manifesto. `tools/monta.mjs` aceita `--saida=` e `--dev` (mapa de código, sem minificar). `iife` é obrigatório: `document.currentScript` só existe em script clássico, e só fora de função assíncrona; `entrada.js` lê na primeira linha.

### 22.2 Comandos
`npm run monta · serve · tipos · teste` (Node, sim) `· tela` (Playwright) `· recursos · versao`.

### 22.3 Atualização automática: comportamento de hoje, preservado
`index.html` carrega `dist/jogo.js?v=N` e `css/novo.css?v=N`; `versao.txt` tem o mesmo `N`. `src/app/versao.js`:
- Confere `versao.txt?<agora>` com `cache:'no-store'` ao abrir e sempre que a página volta a ficar visível, no máximo a cada 30 s, só em `http(s)`.
- Aceita só número. Se for diferente do `?v=` do próprio pacote, recarrega com `location.replace(pathname + '?n=' + nova)`.
- **Só na `CAPA`**, nunca no meio de um dia, nem na pausa, cupom ou replay; confere de novo toda vez que a capa abre.
- Uma vez por versão, com `sessionStorage['foi']`; sem `sessionStorage`, não recarrega (evita laço).

`npm run versao` soma 1 em `versao.txt` e troca os `?v=` do `index.html` juntos. Hoje é 29: a virada sai com 30 ou mais, e quem tem o jogo antigo aberto na tela inicial recebe o novo sozinho.

### 22.4 Virada
Enquanto se constrói, tudo roda em `novo.html`; o jogo publicado não muda. Na virada, o A8 põe o conteúdo em `index.html`, sobe a versão e avisa o diretor, que remove `js/`, `css/jogo.css` e `css/loja.css`. `icones/`, `manifest.webmanifest` e `.nojekyll` ficam. Todos os caminhos são relativos (o site mora em subpasta).

---

## 23. Ganchos de teste: `window.__jogo` (`src/app/qa.js`, A8)

Sempre existe `{versao, erros, faltando}`. O resto só com `?qa=1`.

```js
window.__jogo = {
  versao, erros: string[], faltando: string[], pronto: Promise<void>,   // resolve com a capa interativa
  app(): string,                                   // CAPA, LOJA...
  estado(): Estado,                                // cópia em JSON
  segredos(): {pessoa:string, motivo:string, tentacao:number, escondeu:string|null}[],
  comeca({dia=1, semente=1, modo='normal', perfil}={}): Promise<void>,   // pula capa e abertura
  avanca(seg): Evento[],                           // passos sem desenhar, depois 1 quadro. Não depende de tempo real
  ate(fn | nomeDoEvento, maxSeg=300): boolean,     // avança até acontecer
  congela(liga),                                   // para o laço; avanca() continua valendo
  comando(c), eventos(desde=0): Evento[], fita(), toca(fita),
  camera(): {modo, posto, pessoa, viajando}, vai(destino),          // vai() corta, sem viagem
  alvo(id): {x, y, visivel, raio} | null,          // px CSS, para o Playwright tocar de verdade
  alvos(): {id, tipo, x, y}[],
  robo(nome: 'parado'|'mediano'|'bom'|'otimo'|null),
  provoca(nome: 'furto'|'inocente'|'apagao'|'poca'|'pedidao'|'onibus'|'meninas'|'entregador'|'correria'|'porta0'),
  hora(x), ar(nome), qualidade(nivel),
  medidas(): {qps, p80, chamadas, triangulos, programas, texturas, passoMs, genteMs, nivel},
  linhas(liga)                                     // desenha obstáculos, rotas, alvos e raios por cima
}
```
Endereço: `?qa=1&dia=10&semente=7&modo=livia&robo=bom&nivel=B&vel=4&pula=1&salvo=memoria&calma=1&falso=gente,som&linhas=1`.

Playwright: `executablePath` padrão, `args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']`, `require('/opt/node-tools/node_modules/playwright')`. Telas de 390x844, 844x390, 320x568, 1440x900. Padrão: `congela(true)`, `comeca()`, `avanca(n)`, captura. **Nunca** esperar por tempo real nem medir qps aqui.

---

## 24. Testes obrigatórios

| Dono | O que prova |
|---|---|
| A1 | GDD 21, itens 1 a 5; ninguém parado mais de 8 s sem motivo; 200 dias sem impasse; proibidos em `src/sim` |
| A2 | Itens 6 a 9, tabela de equilíbrio com os 4 robôs (100 dias por caso), saturação; cada posto por fita de comandos; `aplicaResultado` com salvamentos quebrados |
| A3 | `confere-glb`; nenhum móvel fora de `MOVEIS`; chamadas de desenho |
| A4 | Vitoria sem sorriso; 200 aparências montadas sem `null`; os 7 do elenco reconhecíveis em folha de captura |
| A5 | Todo nome de `ACOES` tem clipe; pé parado no apoio (menos de 2 cm); `quadro()` duas vezes no mesmo `t` dá a mesma pose |
| A6 | Visibilidade das 8 câmeras com fila de 3; toque duplo, dois dedos, giro no gesto, troca de aba |
| A7 | Telas de 320x568 a 1920x1080; nada depende só de cor ou som; `localStorage` ausente |
| A8 | Fumaça: capa → dia 1 inteiro com robô → cupom → dia 2, nas 4 telas, sem erro; modo da Lívia inteiro; versão nova recarrega só na capa; peso do download |

Cada execução em até 2 minutos; baterias longas em pedaços por argumento (`--de=0 --ate=500`).

---

## 25. Ordem de integração

**Passo 0 (A8, sozinho, antes de todos).** `package.json`, `tools/`, `src/contratos/` completo, `src/comum/`, laço, estados, `__jogo` e **um substituto em cada caminho definitivo**: `src/cena/index.js` nasce exportando `criaCena` de `substitutos/cena-falsa.js`, e assim por diante. O dono apaga a linha e põe a sua. `src/app/registro.js` importa sempre os caminhos definitivos; `?falso=cena,gente` força o substituto, para isolar defeito.

| Substituto | O que faz | Quem depende |
|---|---|---|
| `sim-falsa` | 10 pessoas andando em rotas fixas da planta, percorrendo todas as `ACOES`; postos que respondem a comandos com números simples; emite todos os eventos em rodízio | A3 a A7 |
| `cena-falsa` | Caixas de `MOVEIS` coloridas, alvos nos lugares certos, `luzEm` constante | A5, A6, A7 |
| `gente-falsa` | Cápsula com nariz (para ver o rumo) e cor por pessoa; `ponto()` aproximado | A3, A6, A7 |
| `boneco.glb` | Boneco do experimento com os 47 ossos em pose A e nomes finais | A5 enquanto A4 trabalha; A4 testa peso com clipes simples |
| `camera-falsa` | Corta entre os destinos do Anexo B com teclas 1 a 4 | A3, A5 |
| `som-mudo`, `ui-crua` | Escrevem no console; botões simples | todos |

**Encaixe, em ondas.** Cada onda termina com a fumaça do A8 verde; quem quebrou conserta antes de seguir.

1. **Loja que anda (sem arte):** nav + clientes + filas (A1), padaria, caixa e porta (A2), câmera e toque (A6), cápsulas. *Já dá para jogar o dia 1 feio. É a prova da ideia: se não divertir aqui, avisar o diretor.*
2. **Primeira cara:** loja real com as duas camadas de luz (A3), Rachel, Vitoria e um cliente (A4), andar, parado, pegar, despejar, passar (A5), padaria e caixa em primeiro plano (A6), sons de toque (A7).
3. **Todas as regras:** frios, furto, puxão, forno, correntes, diretor, freguesia, replay; elenco completo; clientes montados; música em camadas; espelho e caderneta.
4. **Rua, festa, modo da Lívia**, multidão e nível B, etapas de carga, teto de download.
5. **Acabamento:** equilíbrio com robôs, falhas de imagem nas 4 telas, virada (22.4).

Quem terminar a onda antes ajuda com testes do próprio módulo contra o módulo real vizinho; não invade pasta.

---

## 26. Correções ao GDD e riscos

Saíram do cálculo da planta (`planta.mjs` e `planta-corrigida.mjs`: vagas, móveis, raio 0,28 m) e das câmeras. As posições **já estão corrigidas no Anexo A.1 do GDD**; ficam aqui os porquês e o que é só de código.

1. **Fila dos frios.** A 3ª vaga antiga ficava a 11 cm da prateleira. A nova, (8,5; 12,68), cabe entre a ponta da prateleira e o balcão e, com 3 na fila, deixa livres as vagas de sabão e xampu; uma alternativa em (8,25; 12,5) tapava 70% delas. A partir da 4ª pessoa a fila tapa o corredor 4, como o GDD quer.
2. **Kethelyn está presa:** entre a parede e os braços do caixa 2 sobram 45 cm. Ela usa raio 0,20 (testado: alcança a corrente e a gôndola) e `passaDeLado` ali.
3. **O banco da Vitoria ocupa o lugar dela** (2,72; 2,0). Ela fica encostada ou sentada nele; o banco só é obstáculo para clientes.
4. **Rachel em (6,05; 15,3).** Em 4,95 saía cortada em pé; em 5,20 tapava o cliente. Ela alcança o carrinho por trás do balcão, por (3,0; 15,0): o A1 confere essa rota (`BUSCA_ASSADEIRA`).
5. **Gente pequena na visão geral** (23 a 28 px em pé): ver `escalaFigura`, seção 13. O diretor deve olhar isso já na onda 1. Se 1,5x não bastar, aproximar a visão geral e deixar arrastar para os lados.
6. **"Bit a bit igual"** (GDD 21, item 5) é garantido na mesma versão do jogo; entre navegadores, só com `mat.js` (6.4).

| Risco ainda aberto | Sinal | Plano |
|---|---|---|
| Velocidade em Android de verdade não foi medida (aqui não há GPU) | `medidas()` num aparelho real, na onda 2 | Descer LOD e densidade; os níveis já existem |
| Corredor cheio trava o desvio | Teste de 200 dias do A1 | Custo por ocupação na rota; menos gente dentro (`dentro(n)`) |
| Pista do furto ilegível a 97 a 117 px (deitado) | Folha de captura das câmeras com `provoca('furto')` | Produto na cintura 15% maior, etiqueta com emissão leve; igual para pertences |
| Clientes parecidos entre si | Folha com 24 aparências | Mais rostos antes de mais roupas |
| Baterias de recursos disputando 4 núcleos | Execuções acima de 2 min | Assar em 512 px até a onda 4; final em 1024 ou 2048 |
| `clientes.glb` passar de 2 MB | `confere-glb` | Cortar LOD 0 de roupa para 8 mil; partilhar texturas |
