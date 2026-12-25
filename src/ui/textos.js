// Todo o texto do jogo. As falas moram em contratos/falas.js, porque a simulação também as usa.
import { PRODUTOS } from '../contratos/produtos.js';
export { FALAS, falaPao, VOZ, vozPao, vozConta, vozLevar, vozOutro } from '../contratos/falas.js';

export const T = {
  jogo: 'Correria no Mix', sub: 'O Olho do Dono', loja: 'Mix da Vila',
  abrir: 'Abrir a loja', dia: n => 'Dia ' + n, caderneta: 'Caderneta', livia: 'Modo da Lívia', qualquer: 'Um dia qualquer', ajustes: 'Ajustes', semSalvar: 'Este aparelho não está guardando o jogo',
  pausa: 'Pausa', voltoJa: 'Volto já', voltar: 'Voltar', sairDoDia: 'Sair do dia', sairMesmo: 'Sair? O dia recomeça', segurePausa: 'Pausa: segure 2 segundos', verLoja: 'Ver a loja toda',
  apagar: 'Apagar progresso', segureApagar: 'Segure para apagar tudo', apagado: 'Tudo novo. Bom começo!',
  carregando: 'Abrindo a loja', semWebgl: 'Seu aparelho não consegue mostrar a loja em 3D. Tente atualizar o navegador.', falhou: 'A loja não abriu. Confira a internet e tente de novo.', tentar: 'Tentar de novo',
  seguir: 'Seguir', proximoDia: 'Próximo dia', tentarDia: 'Abrir de novo', verDeNovo: 'Ver o que escapou', deNovo: 'Brincar de novo', capa: 'Voltar para a capa',
  sempre: 'O de sempre', toque: 'Toque para seguir',
};
export const AJUSTES = [
  { nome: 'som', icone: 'som', texto: 'Som' },
  { nome: 'musica', icone: 'musica', texto: 'Música' },
  { nome: 'vibra', icone: 'vibra', texto: 'Vibração' },
  { nome: 'calma', icone: 'olho', texto: 'Câmera calma', nota: 'Troca de lugar sem viagem' },
  { nome: 'tocar', icone: 'mao', texto: 'Tocar em vez de segurar', nota: 'Um toque começa, outro para' },
  { nome: 'tempo', icone: 'relogio', texto: 'Mais tempo', nota: 'As pessoas esperam mais' },
  { nome: 'canhoto', icone: 'troca', texto: 'Mão esquerda', nota: 'Troca os botões de lado' },
  { nome: 'contraste', icone: 'contraste', texto: 'Contraste', nota: 'Contorno no que se toca' },
];
export const CARIMBOS = ['Fechou cedo', 'Dia corrido', 'Dia bom', 'Dia redondo'];
export const MOTIVOS = { espera: ['relogio', 'Cansou de esperar'], faltou: ['prateleira', 'Faltou na prateleira'], acusado: ['palma', 'Levou bronca à toa'] };
/** Cofrinho da festa (GDD 13.5). */
export const FESTA = [{ v: 2500, nome: 'Varal de luzes' }, { v: 6000, nome: 'Barraquinhas' }, { v: 11000, nome: 'Palco e som' }, { v: 17000, nome: 'Balões' }];
export const LEMBRANCAS = { encantou: 'Saiu encantado da loja', esperou: 'Cansou de esperar na fila', ajudado: 'Gostou da ajuda', acusado: 'Ficou com mágoa' };
export const DIAS_DO_JOGO = 24;

const PLURAL = { cafe: 'cafés', ovos: 'ovos' };
/** Lista do costume, só com o que já se viu. @param {{pao?:number, frios?:number, itens:string[]}} c @param {string[]} sabe */
export function costume(c, sabe) {
  const l = [];
  if (c.pao) l.push(['pao', sabe.includes('pao') ? `${c.pao} pães` : '? pães']);
  if (c.frios) l.push(['frios', sabe.includes('frios') ? `${c.frios} g de frios` : '? g de frios']);
  if (!c.pao && !c.frios || sabe.includes('pao') || sabe.includes('frios')) for (const i of c.itens) l.push([i, PLURAL[i] || PRODUTOS[i].nome.toLowerCase()]);
  return l;
}
