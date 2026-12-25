"""Massa de modelar: distancia com sinal (numpy) -> malha; pecas com cor, UV por canto, pesos e morphs; ida ao Blender. Nada aqui sabe de pessoa.
Uma Peca e so tabela: V pontos, F triangulos, N normais, C cor (sRGB em 0..1), K canal de cada ponto, U uv por canto, W pesos (dict), S morphs {nome: deslocamento}."""
import os
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../comum'))

# canal: o que a cor do ponto quer dizer. Vai no alfa da cor como K/15 e o montador (src/gente/corpos) le de volta.
PANO, PELE, CIMA, BAIXO, SAPATO, CABELO, OLHO, LISO, ACESS, SOBR = range(10)
BRANCO = (.004, .996)           # texel branco do atlas (atlas.py)

ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a + 1e-12), 0, 1))
G = lambda d2, s: np.exp(-d2 / (2 * s * s))
def hexa(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def lin(c):
    c = np.asarray(c, float)
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def srgb(c):
    c = np.clip(np.asarray(c, float), 0, 1)
    return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def norma(v):
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def curva(z, pts):
    """interpolacao monotona: pts = [(z, a, b...)]"""
    from scipy.interpolate import PchipInterpolator
    p = np.array(sorted(pts), float)
    z = np.clip(z, p[0, 0], p[-1, 0])
    return [PchipInterpolator(p[:, 0], p[:, i])(z) for i in range(1, p.shape[1])]


# ---------- distancias ----------
def umin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * .25
def umax(a, b, k):
    return -umin(-a, -b, k)
def esfera(P, c, r):
    """elipsoide: distancia de primeira ordem"""
    r = np.broadcast_to(np.asarray(r, float), (3,))
    q = (P - np.asarray(c)) / r
    n = np.linalg.norm(q, axis=-1) + 1e-9
    g = np.linalg.norm(q / r, axis=-1) / n + 1e-9
    return (n - 1) / g
def capsula(P, a, b, ra, rb):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((P - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
def torno(x, y, z, z0, z1, rx, ryf, ryb=None, n=2., borda=.008):
    """secao superelipse que varia com z; x, y ja centrados; y < 0 usa ryf, y > 0 usa ryb. rx, ryf, ryb: por ponto"""
    ryb = ryf if ryb is None else ryb
    ry = np.where(y < 0, ryf, ryb)
    X, Y = np.abs(x) / rx, np.abs(y) / ry
    q = (X ** n + Y ** n + 1e-12) ** (1 / n)
    gx, gy = X ** (n - 1) / rx, Y ** (n - 1) / ry
    g = np.hypot(gx, gy) / q ** (n - 1) + 1e-9
    d = (q - 1) / g
    d = np.where(q < .25, -np.minimum(rx, ry) * .75, d)
    return umax(umax(d, z - z1, borda), z0 - z, borda)


def grad(f, P, e=.0015):
    g = np.empty_like(P)
    for i in range(3):
        d = np.zeros(3)
        d[i] = e
        g[:, i] = (f(P + d) - f(P - d)) / (2 * e)
    return g


def superficie(f, a, b, h, passos=3):
    """malha de quadrados por redes de superficie, colada na distancia por Newton"""
    a, b = np.asarray(a, float), np.asarray(b, float)
    n = np.ceil((b - a) / h).astype(int) + 1
    g = np.stack(np.meshgrid(*[a[i] + h * np.arange(n[i]) for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
    D = np.concatenate([f(g[i:i + 400000]) for i in range(0, len(g), 400000)]).reshape(n)
    s = D < 0
    soma = np.zeros(n - 1)
    pos = np.zeros((*(n - 1), 3))
    I = [slice(None, -1), slice(1, None)]
    for ax in range(3):
        o = [i for i in range(3) if i != ax]
        for u in (0, 1):
            for v in (0, 1):
                s0, s1 = [None] * 3, [None] * 3
                s0[ax], s1[ax] = I[0], I[1]
                s0[o[0]] = s1[o[0]] = I[u]
                s0[o[1]] = s1[o[1]] = I[v]
                d0, d1 = D[tuple(s0)], D[tuple(s1)]
                c = (d0 < 0) != (d1 < 0)
                t = np.where(c, d0 / np.where(c, d0 - d1, 1), 0)
                soma += c
                pos[..., ax] += t * c
                pos[..., o[0]] += u * c
                pos[..., o[1]] += v * c
    ok = soma > 0
    idx = -np.ones(n - 1, int)
    idx[ok] = np.arange(ok.sum())
    base = np.stack(np.nonzero(ok), -1)
    V = a + h * (base + pos[ok] / soma[ok][:, None])
    F = []
    for ax in range(3):
        o = [i for i in range(3) if i != ax]
        s0, s1 = [slice(1, -1)] * 3, [slice(1, -1)] * 3
        s0[ax], s1[ax] = slice(None, -1), slice(1, None)
        x, y = s[tuple(s0)], s[tuple(s1)]
        c = np.stack(np.nonzero(x != y), -1)
        off = np.ones(3, int)
        off[ax] = 0
        c0 = c + off
        dentro = x[tuple(c.T)]
        q = []
        for u, v in ((0, 0), (1, 0), (1, 1), (0, 1)):
            k = c0.copy()
            k[:, o[0]] -= 1 - u
            k[:, o[1]] -= 1 - v
            q.append(idx[tuple(k.T)])
        q = np.stack(q, -1)
        inv = dentro if ax != 1 else ~dentro
        q[~inv] = q[~inv][:, ::-1]
        F.append(q)
    F = np.concatenate(F)
    V = cola(f, V, passos)
    return V, np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])


def cola(f, V, passos=2, lim=.004):
    for _ in range(passos):
        g = grad(f, V)
        q = (g * g).sum(1) + 1e-9
        V = V - np.clip(f(V) / q, -lim / np.sqrt(q), lim / np.sqrt(q))[:, None] * g
    return V


# ---------- pecas ----------
class Peca:
    def __init__(s, V, F, N=None, C=None, K=PANO, U=None, W=None, S=None):
        s.V = np.asarray(V, float)
        s.F = np.asarray(F, int).reshape(-1, 3)
        s.N = normais(s.V, s.F) if N is None else np.asarray(N, float)
        s.C = np.ones((len(s.V), 3)) if C is None else np.broadcast_to(np.asarray(C, float), (len(s.V), 3)).copy()
        s.K = np.full(len(s.V), K) if np.isscalar(K) else np.asarray(K, int)
        s.U = np.broadcast_to(np.array(BRANCO), (len(s.F), 3, 2)).copy() if U is None else np.asarray(U, float)
        s.W, s.S = W or {}, S or {}

    def copia(s):
        return Peca(s.V.copy(), s.F.copy(), s.N.copy(), s.C.copy(), s.K.copy(), s.U.copy(), {k: v.copy() for k, v in s.W.items()}, {k: v.copy() for k, v in s.S.items()})

    def move(s, f):
        """f: pontos -> pontos (afim ou nao); morphs acompanham"""
        v = f(s.V)
        s.S = {k: f(s.V + d) - v for k, d in s.S.items()}
        e = 1e-4
        s.N = norma((f(s.V + s.N * e) - v) / e)
        s.V = v
        return s

    def filtra(s, faces):
        F, U = s.F[faces], s.U[faces]
        us, inv = np.unique(F, return_inverse=True)
        return Peca(s.V[us], inv.reshape(-1, 3), s.N[us], s.C[us], s.K[us], U, {k: w[us] for k, w in s.W.items()}, {k: d[us] for k, d in s.S.items()})

    @property
    def tri(s):
        return len(s.F)


def normais(V, F):
    n = np.zeros_like(V)
    c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for i in range(3):
        np.add.at(n, F[:, i], c)
    return norma(n)


def tris(F):
    """lista de poligonos -> triangulos"""
    return np.array([(q[0], q[i], q[i + 1]) for q in F for i in range(1, len(q) - 1)], int)


def junta(L):
    L = [p for p in L if p is not None and len(p.F)]
    o = np.cumsum([0] + [len(p.V) for p in L])
    nv = o[-1]
    P = Peca(np.concatenate([p.V for p in L]), np.concatenate([p.F + o[i] for i, p in enumerate(L)]), np.concatenate([p.N for p in L]), np.concatenate([p.C for p in L]),
             np.concatenate([p.K for p in L]), np.concatenate([p.U for p in L]))
    for q in ('W', 'S'):
        d = {}
        for i, p in enumerate(L):
            for k, v in getattr(p, q).items():
                if k not in d:
                    d[k] = np.zeros((nv, *v.shape[1:]))
                d[k][o[i]:o[i + 1]] = v
        setattr(P, q, d)
    return P


def fitas(eixo, Nn, L, H, perfil, uv=None, tampa=True, **k):
    """perfil (m,2) varrido pelo eixo (n,3) com normais Nn, larguras L, alturas H. uv: (u0, u1, v0, v1) no atlas"""
    eixo = np.asarray(eixo, float)
    n, m = len(eixo), len(perfil)
    T = norma(np.gradient(eixo, axis=0))
    Nn = np.broadcast_to(np.asarray(Nn, float), eixo.shape)
    Nn = norma(Nn - (Nn * T).sum(1)[:, None] * T)
    B = np.cross(T, Nn)
    pf = np.asarray(perfil, float)
    L, H = np.broadcast_to(L, (n,)), np.broadcast_to(H, (n,))
    V = (eixo[:, None] + B[:, None] * pf[None, :, :1] * L[:, None, None] + Nn[:, None] * pf[None, :, 1:] * H[:, None, None]).reshape(-1, 3)
    F, U = [], []
    u0, u1, v0, v1 = uv or (BRANCO[0], BRANCO[0], BRANCO[1], BRANCO[1])
    comp = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pf, axis=0), axis=1))]
    lado = np.r_[comp, comp[-1] + np.linalg.norm(pf[0] - pf[-1])]
    lado = lado / lado[-1]
    for i in range(n - 1):
        for j in range(m):
            a, b, c, d = i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j
            ua, ub = u0 + (u1 - u0) * i / (n - 1), u0 + (u1 - u0) * (i + 1) / (n - 1)
            va, vb = v0 + (v1 - v0) * lado[j], v0 + (v1 - v0) * lado[j + 1]
            F += [(a, b, c), (a, c, d)]
            U += [((ua, va), (ua, vb), (ub, vb)), ((ua, va), (ub, vb), (ub, va))]
    if tampa:
        for q, u in ((list(range(m - 1, -1, -1)), u0), ([(n - 1) * m + j for j in range(m)], u1)):
            for i in range(1, m - 1):
                F.append((q[0], q[i], q[i + 1]))
                U.append(((u, v0),) * 3)
    return Peca(V, F, None, U=U, **k)


REDONDO = lambda m: np.array([(np.cos(a), np.sin(a)) for a in np.arange(m) * 2 * np.pi / m])
RETO = np.array([(-1, -1), (-1, 1), (1, 1), (1, -1)])


def fechada(eixo, Nn, L, H, perfil, uv=None, **k):
    """a mesma varredura com a curva em anel"""
    eixo = np.asarray(eixo, float)
    n, m = len(eixo), len(perfil)
    T = norma(np.roll(eixo, -1, 0) - np.roll(eixo, 1, 0))
    Nn = norma(np.asarray(Nn, float) - (np.asarray(Nn, float) * T).sum(1)[:, None] * T)
    B = np.cross(T, Nn)
    pf = np.asarray(perfil, float)
    L, H = np.broadcast_to(L, (n,)), np.broadcast_to(H, (n,))
    V = (eixo[:, None] + B[:, None] * pf[None, :, :1] * L[:, None, None] + Nn[:, None] * pf[None, :, 1:] * H[:, None, None]).reshape(-1, 3)
    F = tris([(i * m + j, i * m + (j + 1) % m, (i + 1) % n * m + (j + 1) % m, (i + 1) % n * m + j) for i in range(n) for j in range(m)])
    return Peca(V, F, **k)


def bola(c, r, n=16, k=10, **o):
    r = np.broadcast_to(np.asarray(r, float), (3,))
    t, f = np.meshgrid(np.linspace(0, np.pi, k + 1), np.arange(n) * 2 * np.pi / n, indexing='ij')
    d = np.stack([np.sin(t) * np.cos(f), np.sin(t) * np.sin(f), np.cos(t)], -1).reshape(-1, 3)
    F = tris([(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(k) for j in range(n)])
    return Peca(d * r + np.asarray(c), F, norma(d / r), **o)


# ---------- ida e volta ao Blender ----------
def _obj(V, F, nome='tmp'):
    me = bpy.data.meshes.new(nome)
    me.vertices.add(len(V))
    me.vertices.foreach_set('co', np.asarray(V, 'f').ravel())
    nf = len(F)
    me.loops.add(nf * 3)
    me.polygons.add(nf)
    me.loops.foreach_set('vertex_index', np.asarray(F, 'i').ravel())
    me.polygons.foreach_set('loop_start', np.arange(0, nf * 3, 3, dtype='i'))
    me.update(calc_edges=True)
    o = bpy.data.objects.new(nome, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def _le(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    me.calc_loop_triangles()
    V = np.empty(len(me.vertices) * 3, 'f')
    me.vertices.foreach_get('co', V)
    F = np.empty(len(me.loop_triangles) * 3, 'i')
    me.loop_triangles.foreach_get('vertices', F)
    bpy.data.meshes.remove(me)
    return V.reshape(-1, 3).astype(float), F.reshape(-1, 3)


def _some(o):
    me = o.data
    bpy.data.objects.remove(o)
    bpy.data.meshes.remove(me)


def reduz(V, F, alvo, peso=None):
    """colapsa arestas ate o alvo de triangulos; peso 0..1 por ponto guarda detalhe (1 = guarda)"""
    if len(F) <= alvo:
        return V, F
    o = _obj(V, F)
    m = o.modifiers.new('d', 'DECIMATE')
    m.ratio = alvo / len(F)
    if peso is not None:
        g = o.vertex_groups.new(name='p')
        q = np.clip(np.round((1 - np.asarray(peso)) * 10) / 10, 0, 1)
        for x in np.unique(q):
            g.add(np.nonzero(q == x)[0].tolist(), float(x), 'REPLACE')
        m.vertex_group, m.vertex_group_factor = 'p', 4.
    r = _le(o)
    _some(o)
    return r


def esculpe(f, a, b, h, alvo, peso=None, **k):
    """distancia -> Peca leve com a normal da forma cheia (e o que segura a aparencia com poucos triangulos)"""
    V, F = superficie(f, a, b, h)
    V, F = reduz(V, F, alvo, peso(V) if peso else None)
    V = cola(f, V, 2, .002)
    N = norma(grad(f, V, h * .5))
    return Peca(V, F, N, **k)


def arvore(L):
    P = junta(L) if isinstance(L, (list, tuple)) else L
    return BVHTree.FromPolygons(P.V.tolist(), P.F.tolist())


_r = np.random.default_rng(5)
_i = np.arange(40) + .5
_ph = np.pi * (1 + 5 ** .5) * _i
_z = np.sqrt(1 - _i / 40)                                   # distribuicao em cosseno
RAIOS = np.stack([np.cos(_ph) * np.sqrt(1 - _z ** 2), np.sin(_ph) * np.sqrt(1 - _z ** 2), _z], -1)


def oclusao(P, bvh, dist=.22, min_=.0, ceu=.35):
    """0 (tampado) a 1 (aberto) por ponto, com queda pela distancia; ceu: quanto a luz de cima pesa"""
    r = np.empty(len(P.V))
    ref = np.where(np.abs(P.N[:, 2:3]) < .9, [[0, 0, 1.]], [[1., 0, 0]])
    X = norma(np.cross(ref, P.N))
    Y = np.cross(P.N, X)
    for i in range(len(P.V)):
        D = RAIOS @ np.stack([X[i], Y[i], P.N[i]])
        w = 1 - ceu + ceu * (D[:, 2] * .5 + .5)
        o = Vector(P.V[i] + P.N[i] * .0025)
        s = 0.
        for j in range(40):
            h = bvh.ray_cast(o, D[j], dist)
            if h[0] is not None:
                s += w[j] * (1 - (h[3] / dist) ** .7)
        r[i] = 1 - s / w.sum()
    return np.maximum(r, min_)


def sombra(P, ao, forca=.62, quente=True):
    """multiplica a cor pela oclusao, em linear; pele puxa para o vermelho na sombra, de leve"""
    a = 1 - forca * (1 - np.clip(ao, 0, 1))
    e = np.where((P.K == PELE)[:, None] & quente, [[.82, 1.04, 1.08]], [[1., 1., 1.]])
    f = a[:, None] ** e
    f[P.K == OLHO] = 1
    P.C = srgb(lin(P.C) * f)
    return P


def objeto(P, nome, arm, ossos, mat):
    """Peca -> objeto com cor (alfa = canal/15), UV, normais, 4 pesos normalizados e shape keys"""
    o = _obj(P.V, P.F, nome)
    o.name = nome
    me = o.data
    me.materials.append(mat)
    me.shade_smooth()
    u = me.uv_layers.new(name='UVMap')
    uv = P.U.reshape(-1, 2).copy()
    uv[:, 1] = 1 - uv[:, 1]                                 # no atlas v desce como na imagem; no Blender sobe
    u.data.foreach_set('uv', uv.astype('f').ravel())
    a = me.color_attributes.new('Cor', 'FLOAT_COLOR', 'POINT')
    c = np.concatenate([np.clip(P.C, 0, 1), (P.K / 15)[:, None]], 1)
    a.data.foreach_set('color', c.astype('f').ravel())
    me.color_attributes.active_color = a
    me.normals_split_custom_set_from_vertices(P.N.astype('f').tolist())
    nomes = [n for n in ossos if n in P.W]
    M = np.stack([P.W[n] for n in nomes], 1)
    quarto = -np.sort(-M, axis=1)[:, min(3, M.shape[1] - 1)][:, None]
    M = np.where((M >= quarto) & (M > .012), M, 0)
    M /= M.sum(1)[:, None]
    for i, n in enumerate(nomes):
        g = o.vertex_groups.new(name=n)
        for j in np.nonzero(M[:, i])[0]:
            g.add([int(j)], float(M[j, i]), 'REPLACE')
    if P.S:
        o.shape_key_add(name='Basis')
        for n, d in P.S.items():
            s = o.shape_key_add(name=n)
            s.value = 0
            s.data.foreach_set('co', (P.V + d).astype('f').ravel())
    o.parent = arm
    o.modifiers.new('esqueleto', 'ARMATURE').object = arm
    return o
