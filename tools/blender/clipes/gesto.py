# Animacao por codigo: o gesto e descrito por curvas de poucos canais (quadril, tronco, cabeca, mao, dedos, pe) e vira pose por cinematica inversa.
# Medidas do corpo de referencia (1,70 m): ombro a 1,32, cintura a 1,02, quadril a 0,92. Tempo em fracao do clipe.
# Nas maos, o primeiro numero e "para fora" (+ = para o lado da propria mao, - = cruza o corpo): o mesmo desenho serve as duas.
import numpy as np
import base as B
from base import ap, curva, eixo, tronco, un

SOLTA = dict(p=(.245, .795, .035), d=(.06, -1, .10), m=(-1, -.05, .12), c=.32)      # braco caido, palma para a coxa


def M(p, d=None, m=None, c=None, i=None, o=None, e=None, a=None):
    """Uma chave de mao. p: meio da palma; d: para onde vao os dedos; m: para onde olha a palma; c: 0 aberta .. 1 punho; i: indicador;
    o: polegar; a: polegar aberto; e: para onde aponta o cotovelo. None = vale a chave anterior."""
    return dict(p=p, d=d, m=m, c=c, i=i, o=o, e=e, a=a)


PADRAO = dict(d=SOLTA['d'], m=SOLTA['m'], c=SOLTA['c'], i=None, o=None, e=(.45, -.25, -1), a=0)
PE = (.105, 0, 0, 9)                                                                # fora, altura, frente, graus para fora


def _canal(t, dur, v, laco, n):
    """v: numero/tupla fixa, ou lista de (fracao, valor)."""
    if v is None:
        v = 0 if n == 1 else (0,) * n
    if not isinstance(v, list):
        v = [(0, v)]
    ch = [(f * dur, x) for f, x in v]
    r = B.ciclo(t, dur, ch) if laco and len(ch) > 1 else curva(t, ch)
    return np.asarray(r, float)


def _mao(t, dur, chaves, laco):
    if chaves is None:
        chaves = [(0, M(SOLTA['p']))]
    if isinstance(chaves, dict):
        chaves = [(0, chaves)]
    cheias, atual = [], dict(PADRAO)
    for f, k in chaves:
        if k is None:
            k = M(SOLTA['p'], SOLTA['d'], SOLTA['m'], SOLTA['c'], e=PADRAO['e'], a=0)
            atual = dict(PADRAO)
        atual = {**atual, **{q: v for q, v in k.items() if v is not None}}
        cheias.append((f, dict(atual)))
    # mao que inverte (de dedos para cima a dedos para baixo) passa pela frente, como passa de verdade, e nao por um lado qualquer
    fim = cheias + ([(cheias[0][0] + 1, cheias[0][1])] if laco else [])
    meios = [((a + b) / 2, j) for (a, j), (b, k) in zip(fim, fim[1:]) if np.dot(un(np.array(j['d'], float)), un(np.array(k['d'], float))) < -.2 and b - a > .02]
    rumos = {'d': [(f % 1, (-.2, .05, 1)) for f, _ in meios], 'm': [(f % 1, (-1, 0, .05)) for f, _ in meios]}
    r = {}
    for q, n in (('p', 3), ('d', 3), ('m', 3), ('e', 3), ('c', 1), ('a', 1)):
        r[q] = _canal(t, dur, sorted([(f, tuple(k[q]) if n == 3 else float(k[q])) for f, k in cheias] + rumos.get(q, [])), laco, n)
    r['i'] = _canal(t, dur, [(f, float(k['c'] if k['i'] is None else k['i'])) for f, k in cheias], laco, 1)
    r['o'] = _canal(t, dur, [(f, float(k['c'] if k['o'] is None else k['o'])) for f, k in cheias], laco, 1)
    return r


def faz(dur, laco=False, quad=None, quadR=None, tr=None, cab=None, R=None, L=None, peR=None, peL=None, ombro=None, segue=.25, vida=1.0, semente=0, calcanhar=None, depois=None):
    """quad: deslocamento do quadril (x, y, z). quadR, tr, cab: (curva, lado, giro) em graus; tr soma ao quadril; cab e em relacao a pessoa.
    segue: quanto da curva do peito a cabeca herda. ombro: graus somados (R, L) de ombro erguido. peR/peL: (fora, altura, frente, graus)."""
    F = int(round(dur * B.QPS)) + 1
    t = np.arange(F) / B.QPS
    dur = t[-1]
    p = B.Pose(F)
    q = _canal(t, dur, quad, laco, 3)
    qr = _canal(t, dur, quadR, laco, 3)
    tr = _canal(t, dur, tr, laco, 3)
    cb = _canal(t, dur, cab, laco, 3)
    # um corpo nunca fica parado de verdade: balanco pequeno e lento, que fecha no laco
    s = semente * .37
    if vida:
        w = lambda v, f: B.onda(t, dur, v, f + s) if laco else np.sin(2 * np.pi * (t * v * .4 + f + s))
        tr = tr + vida * np.stack([w(1, 0) * .5, w(1, .3) * .5, w(2, .1) * .5], 1)
        cb = cb + vida * np.stack([w(2, .2) * .7, w(1, .6) * .8, w(1, .8) * 1.1], 1)
    p.quadril = p.quadril + q
    T = lambda a: tronco(a[:, 0], a[:, 1], a[:, 2])
    Dq = T(qr); p.poe('quadril', Dq)
    a = Dq @ T(tr * .25); p.poe('coluna1', a)
    a = a @ T(tr * .35); p.poe('coluna2', a)
    a = a @ T(tr * .40); p.poe('peito', a)
    Dc = B.mistura(np.tile(np.eye(3), (F, 1, 1)), a, segue) @ T(cb)
    p.poe('cabeca', Dc); p.poe('pescoco', B.mistura(a, Dc, .5))
    om = _canal(t, dur, ombro, laco, 2)
    for k, (l, ch) in enumerate((('R', R), ('L', L))):
        s = B.LADO[l]
        m = _mao(t, dur, ch, laco)
        fora = np.array([s, 1, 1])
        P, d, pa, e = (m[x] * fora for x in ('p', 'd', 'm', 'e'))
        # o ombro acompanha a mao que sobe ou vai longe
        S = p.pos('braco_' + l)
        longe = np.linalg.norm(P - S, axis=1)
        sobe = 26 * B.suave((P[:, 1] - S[:, 1] + .12) / .5) + 10 * B.suave((longe - .5) / .1) + om[:, k]
        vai = 20 * B.suave((P[:, 2] - .3) / .35) - 14 * B.suave((-P[:, 2] - .02) / .2)
        p.poe('clavicula_' + l, a @ eixo([0, 1, 0], -s * vai) @ eixo([0, 0, 1], s * sobe))
        # curvas de direcao podem passar perto de zero: normaliza com seguranca
        B.braco(p, l, P, un(d), un(pa - un(d) * np.sum(un(d) * pa, -1, keepdims=True)), e)
        B.dedos(p, l, np.clip(m['c'], 0, 1.1), np.clip(m['i'], 0, 1.1), np.clip(m['o'], 0, 1.1), m['a'])
    cal = _canal(t, dur, calcanhar, laco, 2)                                          # graus que o calcanhar (R, L) levanta sobre a ponta
    for k, (l, ch) in enumerate((('R', peR), ('L', peL))):
        s = B.LADO[l]
        c = _canal(t, dur, PE if ch is None else ch, laco, 4)
        g = eixo([0, 1, 0], c[:, 3] * s)
        inc = np.maximum(cal[:, k], 0)
        bola = np.stack([c[:, 0] * s, c[:, 1] + .085, c[:, 2] - .01], 1)
        Rp = g @ eixo([1, 0, 0], inc)
        fr = np.array([0, -.085, .1298])
        alvo = bola + ap(g, fr) - ap(Rp, fr)
        polo = ap(g, [0, 0, 1]) + np.array([.0, 0, .0])
        B.perna(p, l, alvo, Rp, inc, polo)
    if depois:
        depois(p, t)
    return p


TRONCO = {n for n in B.NOMES if n.split('_')[0] in ('coluna1', 'coluna2', 'peito', 'pescoco', 'cabeca', 'clavicula', 'braco', 'antebraco', 'mao', 'polegar1', 'polegar2', 'indicador1', 'indicador2', 'dedos1', 'dedos2')}
BRACO_R = {n for n in TRONCO if n.endswith('_R')}
CAMADA = {'corpo': None, 'tronco': TRONCO, 'braco_R': BRACO_R}
