// PONTE A1 <-> A2 (ARQUITETURA 6.3 com o que faltava). Só este arquivo importa módulos do A1; se um nome mudar lá, muda só aqui.
//
// ── O A1 CHAMA (tudo vem de src/sim/regras/index.js) ───────────────────────────────────────────────────────────────
//   iniciaRegras(m)      depois de montar m e a equipe em m.gente. Cada regra cria a sua fatia INTEIRA de m.e: fase, hora, x, ar, postos,
//                        porta, correria, luz, vaos, estoque, geladeiras, chao, cheiro, caixa, faisca, objetos, presentes, livia.
//                        Do A1 em m.e: tick, t, dia, modo, pessoas, gustavo.tarefas e postos[x].fila (espelho de nav.filas.ids).
//   passoAntes(m, dt)    itens 3 a 5 do passo      passoDepois(m, dt)   itens 9 e 10
//   comandoRegras(m, c)  -> true = tratei (inclusive se recusei). São meus: pao.*, frios.*, caixa.*, posto.solta, puxa, forno, corrente,
//                        latinha, quadro, geladeira, picole, porta, livia.toque, livia.segura, ensinou.
//                        Do A1: camera (m.olho), gustavo, livia.abraca e ajuda (que pergunta antes a furto.ajuda, abaixo).
//   resultadoDia(m)      -> ResultadoDia           provoca(m, nome) -> boolean      hora(m, x)     ar(m, nome)
//   A fase do dia (ABRIR ... FIM) é minha (diretor.js). m.ultimaChamada = true aos 40 s de ULTIMOS: quem passeia vai ao caixa.
//
//   padaria|frios|caixa.atende(m, p)   quando p chegou de fato ao lugar 0 (estado ATENDIDO). caixa serve aos dois caixas (lê p.fila.posto).
//        Ao terminar eu chamo muda(m, p, 'DECIDE') ou, no caixa, muda(m, p, 'SAI_BEM'). O `sai` de ATENDIDO solta a vaga.
//        Se p mudar de estado por conta própria (DESISTE), eu percebo e solto o posto. Pão e frios entram em p.cesta por mim.
//   troca de fila (diferença maior que 2) e escolha da menor fila são do A1.
//   caixa.espera(m, posto) -> s estimados, para escolher a fila        caixa.aberto(m, 'caixa2') -> boolean
//   caixa.humorVitoria(m) -> 'emburrada'|'entediada'|'impaciente'|'irritada'|'cansada'
//   estoque.tira(m, vao) -> boolean   estoque.devolve(m, vao)   estoque.repoe(m, vao) (Gustavo acabou de repor)
//   estoque.podeRepor(m, vao) -> 'engradado'|'caixa'|'pilha'|null (de onde ele traz)
//   estoque.pegaCestinha(m) -> boolean   estoque.guardaCestinha(m)
//   correntes.pegouBebida(m, p, vao)   ao pegar em geladeira: abre, fecha ou esquece aberta
//   correntes.suja(m, tipo, x, z, itens) -> id   correntes.limpa(m, id) -> itens[] (já devolvidos aos vãos)
//   correntes.religa(m)   correntes.barulho(m, x, z, raio, fonte)
//   m.barulhos = [{x, z, raio, t, fonte}]   os de menos de 2 s: viram cabeças; nesse tempo a equipe no raio não é presença
//   furto.ronda(m, p, vao) -> boolean     em EXAMINA: esta pessoa vai pegar e largar (RONDA) neste vão?
//   furto.aoPegar(m, p, vao) -> 'segue'|'esconde'    com o produto já na mão. 'esconde': faça muda(m, p, 'ESCONDE', {vao}).
//        Se o limite estourar em RONDA ou EXAMINA, sou eu quem muda para ESCONDE.
//   furto.ajuda(m, p) -> resposta|null    "Posso ajudar?" em quem começou a esconder ou já escondeu; null = caso comum, é do A1.
//   forno.entregando(m) -> true: ele leva assadeira ao carrinho e não aceita sair
//   caixa.irrita(m)   a Kethelyn dançou com 3 ou mais na fila dela      correntes.derrubaPilha(m)   a Lívia subiu na pilha
//   correntes.suja(..., itens, soItem = true)   largou só os itens, sem cestinha física
//   estoque.esquecido(m) -> vão|null   zerado há mais de 25 s: o Gustavo vai sozinho
//   freguesia.repara(m, p)   a cada "Posso ajudar?": quem tinha mágoa a perde      freguesia.conferiu(m, p, item)   ao pegar item: "Chegou!"
//   porta.saiu(m, p)     ao cruzar Z = 0 para fora. Sem `como`, eu calculo (GDD 8.6). Eu emito 'pessoa.saiu'. Chamar duas vezes não faz mal,
//                        e porta.passo confere sozinha quem já está na rua.
//   Estados registrados por mim: ESCONDE, DISFARCA, FOGE, PEGO, PAGA_PEGO, OFENDIDO, GUARDA (inocente ajeita pertence), ESCORREGA, DEVOLVE_ESCONDIDO.
//        PAGA_PEGO só marca p.pego = true e segue em FILA do caixa (o humor fica parado: humor() ignora quem tem p.humorPreso).
//
//   m.r = dados internos das regras (entram no resumo). iniciaRegras troca m.P por uma cópia com m.P.espera(n) já com "Mais tempo" e a ajuda silenciosa.
//   Humor e chão: divisão combinada em src/sim/RECADO-A1-LEIA.md (contágio, saída de vizinho, Correria e vão vazio são do A1).
//   m.ordens[id] = {acao, estado, desde, dur, alvo}    o que o corpo de alguém deve fazer agora, por ordem de uma regra (despeja, giraSaquinho,
//        buscaAssadeira, soltaCorrente, pedeCom, pagaCelular, encara...). equipe.js e ATENDIDO copiam para corpo e estado; sem ordem, a pessoa
//        vive sozinha. A regra tira a ordem quando acaba. estado 'BUSCA_ASSADEIRA': a Rachel anda até PONTOS.carrinhoRachel e volta em dur s.
//
// ── CAMPOS INTERNOS DA PESSOA QUE COMBINAMOS ─────────────────────────────────────────────────────────────────────
//   lista: {item, n?, g?, preco?, feito?}[]   o A1 marca feito nos de prateleira; eu, em pao e frios. preco = valor cobrado de pao e frios.
//   cesta: itens (com ou sem cestinha física, menos o que está em maoR). desistiu: 'espera'|'faltou'|'acusado'|null (A1 põe os dois primeiros).
//   ficha também traz: perdidaCerta (já entra sem achar), encenado, forcado, confere (item que faltou da outra vez), compraSePerguntar (abrigo), primeiro (no item).
//   p.faltou = itens que a pessoa não achou. Eventos 'segredo.*' saem por m.emite: mande só para sim.qa.segredos.
//   Item que escorrega volta na hora ao vão; ovo quebrado sai de circulação (m.r.estoque.quebrados), para o teste de conservação.
//   pagou: true depois do caixa. escondeu: produto|null. pego, abrigo (veio só olhar), sempre ("o de sempre"), pedidao, magoa (freguês acusado).
//
// ── O QUE EU IMPORTO DO A1 ────────────────────────────────────────────────────────────────────────────────────────
//   pessoas/estados.js  registraEstado, muda, vaiPara, presenca, humor, fala           (6.3)
//        registraEstado(nome, {entra(m, p, dados), passo(m, p, dt), sai(m, p), visivelComo})     visivelComo: string ou (m, p) => string
//        vaiPara(m, p, {x, z}, {vel, aoChegar(m, p)})
//   pessoas/cliente.js  surge(m, ficha) -> PessoaInterna    põe um cliente na ponta da calçada, estado CHEGA (ou em ficha.x, ficha.z).
//        ficha: {fregues, aparencia, altura, jeito, lista, humor, k, passo, motivo, limite, pertences, sempre, abrigo, pedidao, magoa, memoria (o que a última visita deixou), lado, x?, z?}
//                       novaPessoa(m, {id, tipo, x, z, rumo, altura, estado, ...}) -> PessoaInterna   entregador, meninas no modo da Lívia
//                       some(m, p)   tira de m.gente e emite 'pessoa.sumiu'
//   pessoas/gustavo.js  noForno(m) -> boolean   em DENTRO (inclui carregar e entregar fornada; ele não aceita sair no meio da ENTREGA)
//                       pede(m, tipo, ref) -> boolean   'repor' 'poca' 'caixas' 'cestinha' 'quadro'
//                       acode(m, p)   puxão certo: corre até p. Ao chegar perto (1,2 m) chama furto.gustavoChegou(m, p)
//   pessoas/meninas.js  chegam(m)   a faísca das meninas. Enquanto houver tipo 'menina' em m.gente ela está ativa.
//   pessoas/olhar.js    olhaPara(m, p, alvo, dur, prioridade)    alvo = Corpo.olhar; prioridade 'barulho'|'furto'|'fala'|'produto'
//   replay.js           guarda(m, id) -> number   fecha a janela de 6 s do fim do ESCONDE; o índice vai para resultado.replays se escapar
/** @import {Mundo, PessoaInterna, Corpo} from '../../contratos/tipos.js' */
/** Mundo com o que as regras guardam: r = dados internos de cada regra; ordens e barulhos, acima; ultimaChamada, idem.
 * @typedef {Mundo & {r:any, ordens:Record<string,{acao:string, estado:string, desde:number, dur:number, alvo:string|null}>,
 *   barulhos:{x:number,z:number,raio:number,t:number,fonte:string}[], ultimaChamada:boolean}} M */

export { registraEstado, muda, vaiPara, para, presenca, humor, fala, gesto } from '../pessoas/estados.js';
export { surge, novaPessoa, some } from '../pessoas/cliente.js';
export { noPosto } from '../pessoas/equipe.js';
export { noForno, pede, acode } from '../pessoas/gustavo.js';
export { chegam } from '../pessoas/meninas.js';
export { olhaPara } from '../pessoas/olhar.js';
export { guarda } from '../replay.js';
