// Catálogo de eventos (ARQUITETURA 9). Valor = campos em `dados`; '?' = pode faltar. Todo evento traz também nome e t.
// `nome` e `t` são do evento: por isso gesto e ajuste usam {gesto, ...} e {ajuste, ...} no lugar do `nome` da ARQUITETURA 9.4.
// Evento com lugar traz x e z, mesmo quando não está escrito aqui.

/** Saem de sim.passo(). */
export const EVENTOS = {
  'dia.abriu': 'dia ar estreias', 'dia.mare': 'n fase', 'dia.ultimos': '', 'dia.fechar': '', 'dia.acabou': '', 'dia.fechouCedo': '',
  'porta.desceu': 'palmos motivo id', 'porta.subiu': 'palmos', 'porta.alca': 'pronta',
  'pessoa.surgiu': 'id', 'pessoa.sumiu': 'id', 'pessoa.entrou': 'id fregues', 'pessoa.saiu': 'id como',
  'pessoa.pegou': 'id item vao', 'pessoa.devolveu': 'id item vao',
  'pessoa.faltou': 'id item', 'pessoa.desistiu': 'id motivo', 'pessoa.ofendida': 'id',
  'pessoa.fila': 'id posto lugar', 'pessoa.trocouFila': 'id de para',
  'pessoa.bufou': 'id', 'pessoa.sorriu': 'id', 'pessoa.perdida': 'id', 'pessoa.acenou': 'id',
  'pessoa.ajudada': 'id por resposta', 'pessoa.conversa': 'a b liga',
  'pessoa.escorregou': 'id x z', 'pessoa.impulso': 'id', 'pessoa.encarada': 'id',
  'fala': 'quem chave texto',
  'posto.chegou': 'posto id pedido sempre', 'posto.maos': 'posto quem', 'posto.ponto': 'posto resultado id valor',
  'posto.embalo': 'posto nivel antes', 'posto.quaseAcaba': 'posto', 'posto.sempreMostra': 'posto n',
  'pao.rolou': 'n', 'pao.caiu': 'n pedido', 'pao.fechou': 'n pedido', 'pao.excesso': 'n', 'pao.avulso': 'n lugar', 'pao.assadeira': 'resta', 'pao.faltou': '',
  'forno.fase': 'de para dourada',
  'frios.fatia': 'g peso tam ritmo', 'frios.engasgou': '', 'frios.canta': 'liga', 'frios.peca': 'resta', 'frios.fechou': 'peso pedido',
  'caixa.bip': 'posto item nota frase', 'caixa.falha': 'posto item porque', 'caixa.pagamento': 'posto tipo falta',
  'caixa.moeda': 'posto valor falta voltou', 'caixa.fechou': 'posto total', 'caixa2.fase': 'para',
  'correria': 'liga', 'cheiro': 'liga x z raio', 'barulho': 'x z raio fonte', 'chao': 'id tipo x z liga',
  'geladeira': 'porta aberta', 'vao': 'vao n', 'estoque': 'qual n', 'luz': 'estado',
  'gustavo': 'tarefa ref fase', 'meninas': 'quem fez alvo?', 'freguesia.presente': 'fregues fase',
  'puxao': 'id item deu', 'faisca': 'tipo fase', 'ensino': 'gesto passo alvo',
  'livia.rodada': 'rodada', 'livia.toque': 'certo alvo', 'livia.conta': 'n', 'livia.nota': 'i', 'livia.ajuda': 'passo', 'livia.acabou': '',
  'comando.recusado': 'c porque',
};

/** Saem da apresentação, por barramento.emite. */
export const EVENTOS_APP = {
  'app.estado': 'de para', 'app.carga': 'etapa p', 'app.pausa': 'liga', 'app.tamanho': 'l a emPe', 'app.qualidade': 'nivel antes', 'app.contexto': 'perdido',
  'cam.partiu': 'de para', 'cam.chegou': 'modo posto pessoa', 'toque': 'alvo tipo', 'toque.vazio': 'x y', 'gesto': 'gesto fase v alvo?',
  'ajuste': 'ajuste valor', 'salvou': 'ok',
};

/** Nunca passam pelo barramento: ficam em sim.qa.segredos (9.3). */
export const SEGREDOS = { 'segredo.motivo': 'id motivo', 'segredo.tentacao': 'id tentacao limite', 'segredo.escondeu': 'id item lugar', 'segredo.escapou': 'id item' };

/** Valores fechados dos campos acima. A chave é 'evento.campo'. */
export const VALORES = {
  'dia.mare.n': [1, 2, 3], 'dia.mare.fase': ['sobe', 'desce'], 'dia.abriu.ar': ['comum', 'quente', 'chuva'],
  'porta.desceu.motivo': ['chateado', 'semPagar'],
  'pessoa.saiu.como': ['encantado', 'contente', 'neutro', 'chateado', 'semPagar'],
  'pessoa.desistiu.motivo': ['espera', 'faltou', 'acusado'],
  'pessoa.ajudada.resposta': ['perdida', 'tranquila', 'pressa', 'conversa', 'magoa', 'devolveu', 'pagar', 'nega', 'aperta'],
  'posto.maos.quem': ['mao', 'auto'], 'posto.ponto.resultado': ['cravou', 'bom', 'passou'],
  'forno.fase.para': ['VAZIO', 'CARREGANDO', 'ASSANDO', 'DOURADO', 'MORENO', 'ENTREGA'],
  'caixa.falha.porque': ['rapido', 'ovo', 'troco'], 'caixa.pagamento.tipo': ['cartao', 'pix', 'dinheiro'],
  'caixa2.fase.para': ['FECHADO', 'ABRINDO', 'LIVRE', 'FECHANDO'],
  'barulho.fonte': ['caixas', 'puxao', 'onibus', 'escorregao', 'gargalhada', 'geladeira', 'cestinha', 'ovo'],
  'chao.tipo': ['poca', 'caixas', 'cestinha'], 'estoque.qual': ['engradados', 'caixasGondola', 'pilha', 'cestinhas', 'picoles'],
  'luz.estado': ['normal', 'piscando', 'apagao'],
  'gustavo.tarefa': ['repor', 'poca', 'caixas', 'cestinha', 'quadro', 'puxao', 'forno'], 'gustavo.fase': ['aceita', 'cheio', 'comeca', 'acaba'],
  'meninas.quem': ['livia', 'cecilia'], 'meninas.fez': ['corre', 'sorvete', 'sobe', 'pegaPao', 'abraca', 'aponta', 'vaiEmbora'],
  'freguesia.presente.fase': ['chega', 'deixa'], 'puxao.deu': ['certo', 'escapou', 'inocente'],
  'faisca.tipo': ['pedidao', 'meninas', 'onibus', 'entregador'], 'faisca.fase': ['aviso', 'comeca', 'acaba'],
  'ensino.passo': ['olha', 'convida', 'mostra'],
};

/** @param {{nome:string}} e @param {Record<string,string>} [catalogo] @returns {string|null} null = certo */
export function erroDoEvento(e, catalogo = EVENTOS) {
  const campos = catalogo[e.nome];
  if (campos === undefined) return 'evento fora do catálogo: ' + e.nome;
  for (const k of campos.split(' ')) {
    if (!k || k.endsWith('?')) continue;
    if (e[k] === undefined) return `${e.nome}: falta ${k}`;
    const v = VALORES[e.nome + '.' + k];
    if (v && !v.includes(e[k])) return `${e.nome}: ${k} = ${e[k]} não existe`;
  }
  return null;
}
