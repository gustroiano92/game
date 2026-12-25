"""Junta cabeca, cabelo, corpo e adereços de uma pessoa, calcula sombra, pesos e os tres niveis de detalhe."""
import math

import atlas
import cabelo as H
import esqueleto
from base import *
from cabeca import *
from corpo import *

MORPHS1 = {'pisca': dict(pisca_L=1., pisca_R=1.), **{k: {k: 1.} for k in ('sorri', 'abre', 'brava', 'sob')}}


class Pessoa:
    """espaco da cabeca (altura 1) <-> metros, e o corpo como obstaculo do cabelo"""
    def __init__(s, medidas):
        s.c = Corpo(medidas)
        s.hc = s.c.hc
        s.o = np.array([0, s.c.y0, s.c.ch + .455 * s.hc])
        s.veste = None

    def mundo(s, P):
        return P.move(lambda V: V * s.hc + s.o)

    def obstaculo(s, folga=.010):
        f = s.veste or (lambda P: s.c.tronco(P, .008))
        return lambda P: (f(P * s.hc + s.o) - folga) / s.hc

    def pesa_cabeca(s, P, solto=0., z0=-.05, z1=-.95, olhos=False):
        """P ja em metros. solto: quanto as pontas seguem a cadeia cabelo1..3"""
        q = (P.V - s.o) / s.hc
        n = len(q)
        W = {'cabeca': np.ones(n)}
        if solto:
            k = ss(z0, z0 + (z1 - z0) * .45, q[:, 2]) * solto
            u = np.clip((z0 - q[:, 2]) / (z0 - z1), 0, 1) * 3
            w1, w3 = ss(1.6, .8, u), ss(1.6, 2.4, u)
            W = {'cabeca': 1 - k, 'cabelo1': k * w1, 'cabelo2': k * np.clip(1 - w1 - w3, 0, 1), 'cabelo3': k * w3}
        P.W = W
        return P

    def pesa_pele(s, P):
        q = (P.V - s.o) / s.hc
        pe = s.c.p.get('pesc', .125)
        k = ss(-.400, -.450, q[:, 2]) * (np.hypot(q[:, 0], q[:, 1] - .075) < pe * 1.30)
        B = s.c.pesos(P.V, bracos=False)
        P.W = {n: w * k for n, w in B.items()}
        P.W['cabeca'] = P.W.get('cabeca', 0) + (1 - k)
        return P


def abre_bracos(s, P, graus=12):
    """copia so para a conta da sombra: com o braco a 38 graus a barriga escurece o antebraco"""
    V = P.V.copy()
    for l, q in ((1, '_L'), (-1, '_R')):
        w = sum((P.W[n] for n in P.W if n.endswith(q) and n.split('_')[0] in ('braco', 'antebraco', 'mao', 'polegar1', 'polegar2', 'indicador1', 'indicador2', 'dedos1', 'dedos2')), np.zeros(len(V)))
        o = s.M['braco' + q][0]
        a = math.radians(graus) * -l
        d = V - o
        r = np.stack([d[:, 0] * math.cos(a) + d[:, 2] * math.sin(a), d[:, 1], -d[:, 0] * math.sin(a) + d[:, 2] * math.cos(a)], -1) + o
        V = V + w[:, None] * (r - V)
    return Peca(V, P.F, normais(V, P.F), K=P.K)


def sombreia(s, grupos, ignora=()):
    """oclusao de tudo contra tudo; ignora: nomes que nao fazem sombra (oculos)"""
    pos = {k: abre_bracos(s, junta(L)) for k, L in grupos.items() if L}
    b = arvore([p for k, p in pos.items() if k not in ignora])
    for k, L in grupos.items():
        if not L:
            continue
        P = pos[k]
        a = oclusao(P, b)
        o = 0
        for p in L:
            n = len(p.V)
            sombra(p, a[o:o + n], .30 if p.K[0] == LISO else .55 if p.K[0] == CABELO else .62)
            o += n


def suja_sombra(P, alvo, arv):
    return P


def bonecao(P, alvo, h, cores, s, mexe=None):
    """LOD 2: funde tudo num volume so, reduz e busca a cor no ponto mais perto do LOD de cima"""
    from scipy.spatial import cKDTree
    o = _vox(P, h)
    V, F = reduz(*o, alvo)
    # cor: media da area mais perto, para nao pegar o avesso
    a = cores
    tri = a.V[a.F]
    area = np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1)
    g = np.random.default_rng(2)
    i = g.choice(len(a.F), 60000, p=area / area.sum())
    b = g.dirichlet((1, 1, 1), 60000)
    p = (tri[i] * b[..., None]).sum(1)
    n = norma((a.N[a.F[i]] * b[..., None]).sum(1))
    c = (lin(a.C)[a.F[i]] * b[..., None]).sum(1)
    q = Peca(V, F)
    t = cKDTree(np.concatenate([p, n * .03], 1))
    _, j = t.query(np.concatenate([V, q.N * .03], 1), 24)
    K = a.K[a.F[i, 0]]
    q.K = np.array([np.bincount(K[x], minlength=16).argmax() for x in j])
    q.C = srgb(np.stack([c[x][K[x] == k].mean(0) for x, k in zip(j, q.K)]))
    q.N = norma(n[j].mean(1) + q.N * .4)
    return q


def _vox(P, h):
    import bpy
    from base import _le, _obj, _some
    o = _obj(P.V, P.F)
    m = o.modifiers.new('v', 'REMESH')
    m.mode, m.voxel_size = 'VOXEL', h
    r = _le(o)
    _some(o)
    return r


def pesos_perto(P, Q, k=6):
    """pesos de Q (pontos) para P"""
    from scipy.spatial import cKDTree
    d, i = cKDTree(Q.V).query(P.V, k)
    w = 1 / (d + .003) ** 2
    w /= w.sum(1)[:, None]
    P.W = {n: (v[i] * w).sum(1) for n, v in Q.W.items()}
    return P
