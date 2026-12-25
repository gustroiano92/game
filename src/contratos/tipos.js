// Contratos do jogo, só tipos (ARQUITETURA 5 a 20). Dono: A8. Mudança só aditiva, pedida ao A8.
// O primeiro bloco é cópia da seção 5; o que o passo 0 acrescentou está marcado com [+].
//
// Como usar num módulo:   /** @import {Estado, Pessoa} from '../contratos/tipos.js' */

/** @typedef {'padaria'|'frios'|'caixa1'|'caixa2'} Posto */
/** @typedef {'cravou'|'bom'|'passou'} Resultado */
/** @typedef {'encantado'|'contente'|'neutro'|'chateado'|'semPagar'} Saida */
/** @typedef {'C1'|'C2'|'C3'|'C4'|'FE'|'FD'|'T'|'RUA'} Zona */
/** @typedef {'direto'|'comum'|'pesquisador'|'passeador'} Jeito */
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
 * @property {{palmos:number, aberta:boolean, alca:boolean, seguidas:number, curso:number}} porta
 *           palmos 0..6; curso [+] 0..1: 0 = no chão, 1 = na altura dos palmos (ABRIR sobe, FECHAR desce)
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
 * @property {'normal'|'qualquer'|'livia'} modo  @property {number} semente   [+] 'qualquer' não mexe em vínculo nem cofrinho; ali semente = AAAAMMDD
 * @property {string} arAmanha @property {string[]} faiscas
 */

// ─────────────────────────────── Simulação (seções 6 e 7) ───────────────────────────────

/** @import * as THREE from 'three' */
/** @import {Comando} from './comandos.js' */

/** @typedef {{x:number, z:number}} Ponto   metros, na planta */

/** @typedef {{nome:string, t:number, x?:number, z?:number, [k:string]:any}} Evento */

/** Pedaço do salvamento que a simulação precisa. Entra copiado; ela nunca escreve nele.
 * @typedef {Object} Perfil
 * @property {Record<number,{v:number,visitas:number,seguidos:number,volta:number,lembra:any[],presente:boolean}>} fregueses
 * @property {number} partidas @property {string} ar @property {string[]} ultimasFaiscas
 * @property {number} fechouCedoSeguidos @property {Record<string,number>} ensinado @property {number[]} presentes
 */

/** @typedef {Object} CfgSim
 * @property {number} dia @property {number} semente @property {'normal'|'qualquer'|'livia'} [modo]
 * @property {Perfil} perfil @property {{maisTempo?:boolean, tocar?:boolean}} [opcoes]
 */

/** @typedef {Object} Sim
 * @property {Estado} estado
 * @property {(c:Comando)=>void} comando         enfileira; vale no próximo passo, na ordem de chegada
 * @property {()=>Evento[]} passo                 avança 1/30 s; devolve os eventos (lista reaproveitada: leia já)
 * @property {()=>ResultadoDia} resultado         só com fase FIM ou FECHOU_CEDO
 * @property {(i:number,t:number)=>{pessoas:Pessoa[], quem:string}} replay   t de 0 a 6 s
 * @property {()=>string} resumo                  hash do estado completo, para o teste de repetição
 * @property {QaSim} qa                           segredos: só testes, robôs e __jogo
 */

/** [+] O que __jogo e os testes usam. Fora de src/sim e src/app/qa.js ninguém toca aqui.
 * @typedef {Object} QaSim
 * @property {Evento[]} segredos                  eventos 'segredo.*' do dia, na ordem
 * @property {()=>{pessoa:string, motivo:string|null, tentacao:number, escondeu:string|null}[]} quem
 * @property {()=>{tick:number, c:Comando}[]} fita
 * @property {(fita:{tick:number, c:Comando}[])=>void} toca    chamar no tick 0
 * @property {(nome:NomeProvoca)=>boolean} provoca             false = não deu para provocar agora
 * @property {(x:number)=>void} hora              pula para a fração x (0..1) do dia
 * @property {(nome:'comum'|'quente'|'chuva')=>void} ar
 */
/** @typedef {'furto'|'inocente'|'apagao'|'poca'|'pedidao'|'onibus'|'meninas'|'entregador'|'correria'|'porta0'} NomeProvoca */

/** [+] src/sim/regras/robos.js (A2): criaRobo(nome, semente) -> Robo
 * @typedef {Object} Robo
 * @property {(estado:Estado, eventos:Evento[], qa:QaSim)=>Comando[]} passo   chamado depois de cada passo; lista reaproveitada
 */
/** @typedef {'parado'|'mediano'|'bom'|'otimo'} NomeRobo */

/** @typedef {<T>(lista:T[], fn:(x:T)=>number)=>T} SorteiaPeso */
/** @typedef {Object} Rng
 * @property {()=>number} r               0..1; os outros saem dele
 * @property {(a:number,b:number)=>number} entre @property {(n:number)=>number} inteiro   0..n-1
 * @property {(p:number)=>boolean} chance @property {SorteiaPeso} peso @property {()=>number} normal
 */

/** @typedef {{pontos:Ponto[], i:number, comprimento:number}} Rota   i = próximo ponto a alcançar */
/** @typedef {{id:string,x:number,z:number,rumo:number,vel:number,velMax:number,raio:number,andou?:number,
 *   rota:Rota|null,parado:boolean,prioridade:number,ignora?:string[],par?:string}} Agente */
/** @typedef {Object} FilaVagas
 * @property {(posto:Posto,id:string)=>number} entra @property {(id:string)=>void} sai
 * @property {(posto:Posto)=>string[]} ids @property {(posto:Posto,lugar:number)=>Ponto} ponto
 */
/** @typedef {Object} Nav
 * @property {(de:Ponto,para:Ponto,o?:{raio?:number,evita?:number[],velha?:Rota})=>Rota|null} rota
 * @property {(id:string,forma:{x:number,z:number,r:number},custo?:number)=>void} bloqueia  custo Infinity = parede; 3 = poça
 * @property {(id:string)=>void} libera
 * @property {(x:number,z:number,raio:number)=>boolean} livre
 * @property {(agentes:Agente[],dt:number)=>void} move      desvio + separação; escreve x, z, rumo, vel, andou
 * @property {(a:Ponto,b:Ponto,altura?:number)=>boolean} ve  linha de visada entre móveis (presença, olhar)
 * @property {FilaVagas} filas
 */

/** Pessoa por dentro da simulação. Nada do que está aqui sai em sim.estado (lei 5).
 * @typedef {Pessoa & {jeito:Jeito, lista:{item:string,n?:number,g?:number,feito?:boolean}[], humor:number, carinhos:number,
 *   motivo:'distraido'|'hesitante'|'esperto'|null, tentacao:number, limite:number,
 *   lembra:{vaziou:string[], filaDesistida:string[], vistoPelaCamera:number, viuFurto:string|null, ajudadoPor:string|null},
 *   rota:Rota|null, vaga:string|null, pertences:string[], [k:string]:any}} PessoaInterna */

/** Interno à simulação; fronteira entre A1 e A2 (6.3).
 * @typedef {Object} Mundo
 * @property {number} tick @property {number} t @property {Estado} e
 * @property {PessoaInterna[]} gente
 * @property {{publico:Rng,aparencia:Rng,furto:Rng,decisao:Rng,eventos:Rng}} rng
 * @property {Nav} nav @property {Record<string,any>} P   PARAMETROS de regras/parametros.js
 * @property {CfgSim} cfg                                 [+] o que criaSim recebeu (dia, perfil, opções)
 * @property {(nome:string,dados?:object)=>void} emite
 * @property {(s:number,fn:(m:Mundo)=>void)=>number} depois   agenda em tempo de simulação
 * @property {{modo:string,posto:Posto|null,pessoa:string|null,espia:-1|0|1,emViagem:boolean}} olho
 * @property {(id:string)=>PessoaInterna|undefined} pessoa
 */
/** Todo arquivo de regras/ exporta um destes.
 * @typedef {Object} Regra
 * @property {string} nome @property {(m:Mundo)=>void} inicia
 * @property {(m:Mundo,dt:number)=>void} passo @property {(m:Mundo,c:Comando)=>boolean} [comando]  true = tratei
 */

// ─────────────────────────────── Apresentação (seções 9 a 17) ───────────────────────────────

/** @typedef {Object} Barramento
 * @property {(nome:string, fn:(e:Evento)=>void)=>(()=>void)} ouve   'pao.*' e '*' valem; devolve quem cancela
 * @property {(nome:string, dados?:object)=>void} emite               eventos da apresentação
 * @property {(lista:Evento[])=>void} entrega                         eventos do passo, na ordem
 */

/** Todas as peças da apresentação têm esta forma.
 * As fábricas são síncronas e devolvem na hora; quem precisa de arquivo pede a recursos.pega() e avisa por `pronto` [+].
 * @typedef {Object} Peca
 * @property {(q:Quadro)=>void} quadro
 * @property {(n:PerfilQualidade)=>void} [qualidade] @property {()=>void} [descarta]
 * @property {Promise<void>} [pronto]
 */

/** O MESMO objeto a cada quadro: leia, não guarde.
 * @typedef {Object} Quadro
 * @property {number} alfa    0..1 entre o passo anterior (xa, za, rumoa) e o atual
 * @property {number} dt      s desde o quadro anterior, 0 a 0,1; vale também na pausa
 * @property {number} t       tempo da simulação, já com a fração do passo; parado na pausa. Na capa e na rua a simulação está
 *                            parada e t segue andando sozinho, para as pessoas de fora terem pose
 * @property {Estado} estado @property {Camera} camera @property {Qualidade} qualidade
 * @property {{i:number, t:number, quem:string, pessoas:Pessoa[]}|null} replay   [+] só no estado REPLAY
 */

/** @typedef {(familia:'solido'|'produto'|'gente'|'multidao'|'vidro'|'aceso'|'rua'|'efeito', opcoes?:Record<string,any>)=>THREE.Material} FabricaMaterial
 *   única fábrica de materiais: src/cena/materiais.js (A3), exporta `material` */

/** @typedef {{cena3:THREE.Scene, render:THREE.WebGLRenderer, recursos:Recursos, barramento:Barramento, alvos:Alvos, qualidade:Qualidade}} CfgCena */
/** @typedef {Peca & {
 *   luzEm:(x:number,z:number,saida:Float32Array,y?:number)=>Float32Array,
 *   noDe:(nome:string)=>THREE.Object3D|null,
 *   pontoDe:(nome:string,saida:THREE.Vector3)=>THREE.Vector3,
 *   reticula:(alvos:THREE.Vector3[],camera:THREE.Camera)=>void,
 *   rua:{janela:(n:number,nivel:number,agora?:boolean)=>void, festa:(nivel:number)=>void, ceu:(ar:string)=>void},
 *   presentes:(lista:number[])=>void,
 *   giz:(liga:boolean)=>void }} Cena
 *   luzEm: 18 números, cubo ambiente nas faces +x -x +y -y +z -z do THREE, RGB linear; y padrão 1,1; já com hora, porta, embalo e apagão.
 *   noDe('forno.porta'), noDe('geladeira.3'): nomes em NOS_DE (nomes.js). reticula: quem tampa os alvos vira retícula. presentes: fregueses 1 a 8 */

/** @typedef {{recursos:Recursos, material:FabricaMaterial, qualidade:Qualidade}} CfgMontador */
/** @typedef {Object} Montador
 * @property {(p:Pessoa)=>Boneco} monta      cliente: junta partes; elenco: clona. Usa cache por aparência
 * @property {(b:Boneco)=>void} devolve @property {(n:number)=>void} aquece   monta n clientes durante a carga
 * @property {Promise<void>} [pronto]
 */
/** @typedef {Object} Boneco
 * @property {THREE.Group} raiz @property {THREE.Skeleton} esqueleto @property {Record<string,THREE.Bone>} ossos
 * @property {THREE.SkinnedMesh[]} malhas @property {THREE.SkinnedMesh} rosto
 * @property {number} alturaQuadril  m @property {number} escala
 * @property {(lod:0|1|2)=>void} lod @property {(nome:string,forca:number)=>void} expressao
 * @property {(v:Float32Array)=>void} luz   os 18 números de luzEm @property {(v:number)=>void} furo
 * @property {{variante:number[], cores:number[]}} multidao   dados para o LOD 2
 */

/** @typedef {'cabeca'|'peito'|'maoL'|'maoR'|'cinturaF'|'cinturaT'|'bolso'|'bolsa'|'balao'} OndeNoCorpo */
/** @typedef {{cena3:THREE.Scene, recursos:Recursos, montador:Montador, luzEm:Cena['luzEm'], barramento:Barramento, alvos:Alvos, qualidade:Qualidade}} CfgGente */
/** @typedef {Peca & {
 *   boneco:(id:string)=>Boneco|null,
 *   ponto:(id:string, onde:OndeNoCorpo, saida:THREE.Vector3)=>THREE.Vector3,
 *   pessoas:(lista:Pessoa[]|null)=>void }} Gente      null = usa o estado; lista = replay, capa, calçada. ponto() de quem não existe devolve saida sem mexer */

/** @typedef {'GERAL'|'POSTO'|'PERTO'|'PORTA'|'RUA'|'POSTE'|'CAPA'|'LIVIA'} ModoCamera */
/** @typedef {{modo:ModoCamera, posto?:Posto|null, pessoa?:string|null, quadro?:'janelas'|'equipe'|'levar'|'cecilia'|null}} Destino */
/** @typedef {{gente:Gente, cena:Cena, barramento:Barramento, manda:Manda}} CfgCamera */
/** @typedef {Peca & {
 *   tres:THREE.PerspectiveCamera, modo:ModoCamera, posto:Posto|null, pessoa:string|null,
 *   viajando:boolean, chegaEm:number, luzGente:THREE.Vector3, ocupada:boolean,
 *   vai:(destino:Destino, o?:{dur?:number,corta?:boolean})=>void,
 *   espia:(v:-1|0|1)=>void, gira:(dx:number)=>void, aproxima:(p:number)=>void,
 *   mostraReplay:(i:number)=>Promise<void>, calma:(liga:boolean)=>void,
 *   tamanho:(l:number,a:number)=>void, escalaFigura:number,
 *   paraTela:(v:THREE.Vector3,saida:{x:number,y:number,atras:boolean})=>void }} Camera
 *   luzGente: versor no mundo do THREE, DA PESSOA PARA A LUZ. paraTela: px CSS a partir do canto do canvas.
 *   gira: radianos. mostraReplay: resolve aos 6 s ou no toque; a pessoa e o tempo chegam por q.replay.
 *   Quem chama vai(): a entrada (toque e teclado), a ui (botões e espelho) e o app (capa, porta, geral ao abrir, rua). No modo da
 *   Lívia, a própria câmera ouve 'livia.rodada' e vai ao lugar do jogo, lendo estado.livia.jogo [+] */

/** Só vai para a fila; a simulação recebe no começo do próximo quadro (9.1). Sem dia aberto, é ignorado.
 * @typedef {(c:Comando)=>void} Manda */

/** Quem desenha registra o que pode ser tocado. Formas de id e quem registra: ALVOS em nomes.js.
 * @typedef {Object} Alvo
 * @property {string} id @property {string} tipo @property {any} ref
 * @property {(saida:THREE.Vector3)=>void} ponto   centro no mundo
 * @property {number} raio    m; vira px na tela, mínimo 24 (44 no modo da Lívia)
 * @property {(ctx:{modo:string,posto:Posto|null,estado:Estado})=>boolean} vale
 * @property {(estado:Estado)=>number} [aperto]   desempate: maior vence
 * @property {string} rotulo   texto para leitor de tela e teclado
 */
/** src/entrada/alvos.js: criaAlvos() -> Alvos. Nasce antes de tudo; a entrada chama `usa` no começo de cada quadro [+].
 * @typedef {Object} Alvos
 * @property {(a:Alvo)=>void} poe        mesmo id substitui
 * @property {(id:string)=>void} tira
 * @property {(x:number,y:number,raioPx?:number)=>Alvo|null} em   px CSS; ímã padrão 44
 * @property {()=>Alvo[]} lista          visíveis agora
 * @property {(id:string)=>Alvo|null} pega   [+]
 * @property {(camera:Camera, estado:Estado)=>void} usa   [+]
 */
/** @typedef {{elemento:HTMLElement, alvos:Alvos, camera:Camera, manda:Manda, barramento:Barramento}} CfgEntrada */
/** @typedef {Peca & {liga:(b:boolean)=>void, modo:(nome:'normal'|'livia')=>void}} Entrada */

/** @typedef {{cena3:THREE.Scene, recursos:Recursos, camera:Camera, gente:Gente, barramento:Barramento, alvos:Alvos, material:FabricaMaterial}} CfgPostos */
/** @typedef {Peca & {pega:(nome:string, saida:THREE.Vector3)=>boolean}} Postos
 *   pega: ponto do mundo onde a mão encosta ('assadeira', 'saquinho', 'maquina', 'item'...); false = nada para pegar agora */

/** @typedef {'carregando'|'capa'|'pausa'|'caderneta'|'ajustes'|'cupom'|'semWebgl'} NomeTela */
/** [+] O que cada tela recebe em `dados`. caderneta e ajustes não recebem nada: leem de `salvar`.
 * @typedef {Object} DadosTela
 * @property {number} [p]                  carregando: 0..1
 * @property {number} [dia]                capa, pausa e cupom
 * @property {ResultadoDia} [resultado]    cupom
 * @property {Salvo} [antes]               cupom: salvamento antes do dia (recorde, cofrinho, vínculos)
 * @property {Salvo} [depois]              cupom: já com o dia somado
 * @property {boolean} [livia]             cupom no modo da Lívia (GDD 17.4): sem conta; de novo = app.comeca({modo:'livia'}), voltar = app.segue()
 */
/** @typedef {{raiz:HTMLElement, barramento:Barramento, manda:Manda, camera:Camera|null, gente:Gente|null, salvar:Salvar, som:Som, fala:Fala, app:App}} CfgUi
 *   sem WebGL2 o app cria só a ui, com camera e gente nulos, e chama tela('semWebgl') */
/** @typedef {Peca & {tela:(nome:NomeTela|null, dados?:DadosTela)=>void}} Ui */

/** @typedef {'CARREGANDO'|'CAPA'|'ABRIR'|'LOJA'|'ULTIMOS'|'FECHAR'|'RUA'|'REPLAY'|'FECHOU_CEDO'|'PAUSA'} EstadoApp */
/** Oferecido pelo A8 à interface.
 * @typedef {Object} App
 * @property {EstadoApp} estado
 * @property {(o?:{modo?:'normal'|'qualquer'|'livia'})=>void} comeca   na CAPA, ou no fim do modo da Lívia
 * @property {(liga:boolean)=>void} pausa
 * @property {()=>void} saiDoDia
 * @property {(nome:string, valor:any)=>void} ajuste      grava, aplica e emite 'ajuste'
 * @property {()=>void} segue      [+] RUA -> REPLAY ou CAPA; REPLAY e FECHOU_CEDO -> o que vem depois
 */

/** @typedef {{barramento:Barramento, camera:Camera|null}} CfgSom */
/** @typedef {Peca & {
 *   destrava:()=>Promise<void>,
 *   toca:(nome:string, o?:{x?:number,z?:number,vol?:number,tom?:number,quando?:number})=>void,
 *   musica:(o:{niveis:Record<Posto,number>, correria:boolean, tensao:boolean})=>void,
 *   volumes:(o:{som:number,musica:number})=>void, pausa:(liga:boolean)=>void, usa:(camera:Camera)=>void }} Som
 *   volumes 0..1. usa [+]: o som nasce antes da câmera (carregando); o app a entrega depois */
/** @typedef {{diz:(texto:string,o?:{corta?:boolean})=>void, cala:()=>void, temVoz:()=>boolean}} Fala */

// ─────────────────────────────── Salvamento (18, GDD 19) ───────────────────────────────

/** @typedef {Object} Ajustes
 * @property {boolean} som @property {boolean} musica @property {boolean} vibra @property {boolean|null} calma  null = segue o sistema
 * @property {boolean} tocar @property {boolean} tempo @property {boolean} canhoto @property {boolean} contraste
 */
/** @typedef {Object} FreguesSalvo
 * @property {number} v @property {number} visitas @property {number} seguidos @property {number} volta
 * @property {[string,number][]} lembra @property {string[]} sabe @property {boolean} presente
 */
/** @typedef {Object} Salvo
 * @property {number} v @property {number} dia @property {number} partidas @property {boolean} festa
 * @property {number} fechouCedoSeguidos @property {string[]} ultimasFaiscas @property {string} ar
 * @property {number} cofrinho @property {number} recorde
 * @property {Record<string,{carimbo:number,venda:number}>} dias @property {Record<string,FreguesSalvo>} fregueses
 * @property {Record<string,number>} ensinado @property {{data:string,venda:number,carimbo:number}|null} qualquer
 * @property {Ajustes} ajustes @property {boolean} livia
 */
/** @typedef {{le:()=>Salvo, grava:(s:Salvo)=>boolean, muda:(fn:(s:Salvo)=>void)=>void, apaga:()=>void, disponivel:boolean}} Salvar */

// ─────────────────────────────── Plataforma (19, 20, 23) ───────────────────────────────

/** @typedef {'A'|'M'|'B'} Nivel */
/** @typedef {Object} PerfilQualidade
 * @property {Nivel} nivel
 * @property {number} alvo            quadros por segundo: 60 ou 30
 * @property {number} densidade       máxima de pixels
 * @property {boolean} mapaSombra     além da mancha, mapa de 1024
 * @property {1|2} lodLonge           LOD de gente a menos de 90 px
 * @property {number} maxLod0         pessoas em LOD 0 ao mesmo tempo
 * @property {{foco:number, meio:number, longe:number}} cadencia   Hz da pose
 * @property {boolean} posesCompartilhadas
 * @property {'sim'|'foco'|'nao'} molas   vale também para a IK
 * @property {number} textura         lado máximo
 * @property {number} particulas
 */
/** @typedef {{nivel:Nivel, perfil:PerfilQualidade, mede:(ms:number, vale?:boolean)=>void, trava:(n:Nivel|null)=>void, folga:()=>void}} Qualidade
 *   perfil muda de conteúdo ao trocar de degrau e o app chama peca.qualidade(perfil). folga [+]: momento em que pode subir (capa, entre dias) */

/** Nome = caminho dentro de recursos/, com extensão: 'cena/loja.glb'. .glb -> GLTF; .webp .png -> Texture; .json -> objeto; .bin -> ArrayBuffer.
 * @typedef {Object} Recursos
 * @property {(nome:string)=>Promise<any>} pega   o mesmo pedido devolve a mesma promessa; rejeita se não existe
 * @property {(nome:string)=>any} ja              valor já carregado ou null
 * @property {(nome:string)=>boolean} tem         [+] está no manifesto deste pacote
 * @property {(nome:string)=>string} url         [+] endereço com o hash, para <img> e CSS
 * @property {(etapa:number, avisa?:(p:number)=>void)=>Promise<void>} etapa   baixa tudo da etapa, na ordem do manifesto
 */

export {};
