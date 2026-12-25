# O que vem de gente de verdade (captura CMU): andar, correr, esperar, rir, bocejar, dancar.
import numpy as np
import base as B
import cmu
from base import eixo

FEITO = {}                                                       # nome -> passada em metros (perna de referencia)


def anda(nome, dur, arq, trecho=(None, None), mistura=None, **k):
    c, passada, ct = cmu.ciclo_de_passo(arq, dur, *trecho, **k)
    if mistura:
        arq2, trecho2, peso, k2 = mistura
        d, pd, _ = cmu.ciclo_de_passo(arq2, dur, *trecho2, **k2)
        c = cmu.media(c, d, peso); passada = passada * (1 - peso) + pd * peso
        cmu.limpa_pes(c, (0, 0, passada / dur), ct, True)
    FEITO[nome] = passada
    return c


def laco(arq, de, ate, dur, minimo=None, maximo=None, frente=None, bracos=5, fecha_mao=.3, prende=True, simetria=False, centro=True, exato=False, lento=.35):
    """Trecho que se repete: acha o corte mais parecido, vira para a frente, fecha e prende os pes."""
    p = cmu.reaponta(arq, de, ate)
    m0, m1 = int((minimo or dur * .8) * 30), int((maximo or dur * 1.25) * 30)
    a, b = (0, p.F - 1) if exato else cmu.melhor_laco(p, m0, min(m1, p.F - 2))[1:]
    c = cmu.recorta(p, a, b + 1)
    r = cmu.rumo(c)
    c = cmu.gira(c, -(r.mean() if frente is None else r[0] + frente), c.quadril[0])
    c = cmu.reamostra(c, int(round(dur * 30)) + 1)
    cmu.fecha(c)
    if centro:
        c.quadril[:, [0, 2]] -= c.quadril[:-1, [0, 2]].mean(0)
    for o in range(c.D.shape[1]):
        c.D[:-1, o] = cmu.suaviza_giro(c.D[:-1, o], .8, True); c.D[-1, o] = c.D[0, o]
    c.quadril[:-1] = B.macio(c.quadril[:-1], .8, True); c.quadril[-1] = c.quadril[0]
    if prende:
        cmu.limpa_pes(c, laco=True, lento=lento)
        c.D[-1], c.quadril[-1] = c.D[0], c.quadril[0]
    cmu.afasta_bracos(c, bracos); cmu.maos_soltas(c, fecha_mao)
    return c


def trecho(arq, de, ate, dur, bracos=5, fecha_mao=.3):
    p = cmu.reaponta(arq, de, ate)
    c = cmu.gira(p, -cmu.rumo(p).mean(), p.quadril[0])
    c = cmu.reamostra(c, int(round(dur * 30)) + 1)
    c.quadril[:, [0, 2]] -= c.quadril[0, [0, 2]]
    cmu.afasta_bracos(c, bracos); cmu.maos_soltas(c, fecha_mao)
    return c


def planta(c, afasta=.108, frente=(.0, .0), graus=9):
    """Quem espera em pe nao mexe o pe: o tronco e o quadril sao do ator, os pes ficam cravados num apoio nosso."""
    c.quadril[:, 0] = np.clip((c.quadril[:, 0] - c.quadril[:, 0].mean()) * .8, -.05, .05)
    c.quadril[:, 2] = np.clip((c.quadril[:, 2] - c.quadril[:, 2].mean()) * .8, -.03, .03)
    c.quadril[:, 1] = np.minimum(c.quadril[:, 1] - c.quadril[:, 1].max() + .914, .914)
    for l, z in zip('RL', frente):
        s = B.LADO[l]
        R = np.tile(eixo([0, 1, 0], s * graus), (c.F, 1, 1))
        a = np.tile([s * afasta, .085, z], (c.F, 1))
        B.perna(c, l, a, R, np.zeros(c.F), B.ap(R, [0, 0, 1]))
    return c


def ergue(c, graus):
    """O ator olhava o chao; a nossa gente olha a loja."""
    c.poe('cabeca', c['cabeca'] @ eixo([1, 0, 0], -graus)); c.poe('pescoco', c['pescoco'] @ eixo([1, 0, 0], -graus * .5))
    return c


def pesado(c, passada, dur, ct):
    """Corpo grande: o peso rola de um lado para o outro, base larga, tronco para tras, braco longe do corpo."""
    t = np.arange(c.F) / (c.F - 1) * 2 * np.pi                    # quadro 0: pe esquerdo toca; o peso vai para a esquerda logo depois
    lado = np.sin(t)
    c.quadril[:, 0] += .035 * lado
    c.quadril[:, 1] += -.018 - .008 * np.cos(2 * t)
    rola = eixo([0, 0, 1], -5.5 * lado)
    tras = eixo([1, 0, 0], -5.0)
    for o in ('coluna1', 'coluna2', 'peito', 'pescoco', *[f'{x}_{l}' for l in 'LR' for x in ('clavicula', 'braco', 'antebraco', 'mao', 'polegar1', 'polegar2', 'indicador1', 'indicador2', 'dedos1', 'dedos2')]):
        c.poe(o, rola @ tras @ c[o])
    c.poe('cabeca', eixo([0, 0, 1], -2 * lado) @ c['cabeca'])
    cmu.afasta_bracos(c, 9)
    cmu.limpa_pes(c, (0, 0, passada / dur), ct, True)
    for l in 'LR':                                                # base larga
        a = c.pos('pe_' + l); a[:, 0] += B.LADO[l] * .035
        k = c.pos('perna_' + l) - (c.pos('coxa_' + l) + c.pos('pe_' + l)) / 2
        cmu.perna_com(c, l, a, c['pe_' + l].copy(), giro_ponta(c, l), k + B.ap(c['quadril'], [0, 0, 1]) * .08)
    return c


def giro_ponta(c, l):
    r = np.swapaxes(c['pe_' + l], -1, -2) @ c['ponta_' + l]
    return -np.degrees(np.arctan2(r[:, 2, 1], r[:, 1, 1]))


def anda_pesado():
    c, passada, ct = cmu.ciclo_de_passo('35_01', 1.1, simetria=.6, amplia=.86)
    FEITO['andarPesado'] = passada
    return pesado(c, passada, 1.1, ct)


COMPASSO = 60 / 104 * 4
CLIPES = dict(
    parado=lambda: planta(laco('111_28', 0, 6, 4, 2.6, 4.6), frente=(-.015, .02)),
    parado2=lambda: ergue(planta(laco('77_02', 3.5, 9, 5, 3, 5), .12, (.05, -.03),  13), 13),
    andar=lambda: anda('andar', 1, '35_01', simetria=.6),
    andarLeve=lambda: anda('andarLeve', .9, '142_08', simetria=.4),
    andarPesado=anda_pesado,
    andarIdoso=lambda: anda('andarIdoso', 1.3, '142_07', simetria=.3, mistura=('35_01', (None, None), .45, dict(simetria=.6))),
    correr=lambda: anda('correr', .7, '09_01', simetria=.6, vmin=1.5, minimo=.5, maximo=.95),
    correM=lambda: anda('correM', .55, '35_17', simetria=.5, vmin=1.5, minimo=.5, maximo=.95),
    danca2=lambda: laco('141_12', 1, 5, COMPASSO, 1.4, 3.2),
    dancaK1=lambda: laco('20_01', 1, 9, COMPASSO, 1.6, 3.2),
    dancaK2=lambda: laco('143_35', 1, 9, COMPASSO, 1.6, 3.2),
    ri=lambda: trecho('80_44', 1.2, 4, 1.6),
    boceja=lambda: trecho('141_13', .7, 2.9, 2),
)
