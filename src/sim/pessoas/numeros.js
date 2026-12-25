// Medidas do corpo e dos hábitos que não mexem no equilíbrio (o equilíbrio está em regras/parametros.js).
export const G = {
  decide: .2, repensa: 2, examina: [1, 2.5], compara: 1.6, poe: .6, devolve: .9, pega: 1.1, pegaCesta: .8,
  chega: { vel: 1, cheia: 8, espia: .9 }, entraZ: .45,
  procura: { dura: 14, custa: 1 }, passeio: [3.5, 6.5], passeioTeto: 20,
  espera: { olha: 1.6, custa: .5 }, inscreve: 1.15, impulsoEm: 4, trocaEm: 3, trocaDiferenca: 2,
  larga: 1.2, desiste: 1.6, some: 1, ajuda: { cada: 10, perdida: 12, pressa: -4, conversa: -2 },
  humor: { vazio: -10, chateado: -5, encantado: 3, passagem: -3, passagemEm: 2, passagemCada: 10, encara: 5, encaraCusta: 1, perto: 1.8 },
  gustavo: { alcance: 1.2, volta: 3.2, pega: .6, fornoVel: 1.9 },
  meninas: { fica: [40, 60], vel: 2.4, cada: 12, pinga: .4, sobe: 4, abraco: 30, abracoHumor: 15, abracoDura: 2, raio: 3, aponta: .35, apontaDura: 1.5 },
  kethelyn: { celular: [10, 16], espana: 8, danca: 6, neutra: [5, 9], espanador: { x: 2.45, z: 5.36, rumo: 0 }, corrente: { x: 1.75, z: .72, rumo: Math.PI } },
};
