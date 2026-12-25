"""Cabelo = casco (a pele inflada por um campo de altura com sulcos) + mechas varridas por guias que andam no cranio e caem com a gravidade.
O casco fecha tudo e some na linha do cabelo; as mechas dao silhueta. Unidade: altura da cabeca, centro na origem.
Cor: cada ponto tem claridade 0..1; o elenco troca por duas cores, o cliente multiplica a cor sorteada."""
import atlas
from base import *
from cabeca import EXPR, FORMA, cra, dirs, leves, malha, pele, raio, sup

LENTE = np.array([(-1, -.05), (-.48, .88), (.48, .88), (1, -.05)])


class Tinta:
    """sombra e luz em hexadecimal; sem cores, devolve multiplicador no canal CABELO"""
    def __init__(s, sombra=None, luz=None):
        s.a, s.b = (lin(hexa(sombra)), lin(hexa(luz))) if sombra else (None, None)

    def __call__(s, t):
        t = np.clip(t, 0, 1)[:, None]
        if s.a is None:
            return np.repeat(.50 + .50 * t, 3, 1)
        return srgb(s.a * (1 - t) + s.b * t)

    @property
    def K(s):
        return CABELO


def guias(p0, d0, L, F, off=.03, grav=.25, n=9, janela=None, corpo=None, ombro=.35, alvo=None, fora=0., lisa=3):
    """todas as guias de uma vez: p0, d0 (m, 3). corpo: distancia do corpo em alturas de cabeca (nao entra no ombro). -> (m, n, 3)"""
    m = len(p0)
    off, L = np.broadcast_to(off, (m,)), np.broadcast_to(L, (m,))
    sub = 3
    ds = (L / (n - 1) / sub)[:, None]
    lado = np.where(d0[:, 0] >= 0, 1, -1)
    def empurra(p):
        r = np.linalg.norm(p, axis=1)
        d = p / r[:, None]
        R = raio(d, F) + off
        q = (r < R) & (p[:, 2] > -.42)
        p = np.where(q[:, None], d * R[:, None], p)
        if corpo is not None:
            f = corpo(p) - off * .8
            q = (f < 0) & (p[:, 2] < -.2)
            if q.any():
                g = norma(grad(corpo, p[q], .004))
                g = norma(g + [0, .15, .0])
                p = p.copy()
                p[q] = p[q] - g * f[q][:, None]
        return p
    p, d = empurra(np.array(p0, float)), norma(np.array(d0, float))
    C = [p]
    for i in range((n - 1) * sub):
        r = norma(p)
        if alvo is not None:
            d = d + .5 * norma(alvo - p)
        d = d + np.array([0, 0, -1.]) * grav / sub * 2
        alto = p[:, 2] > -.3
        d = d - np.minimum(0, (d * r).sum(1))[:, None] * r * alto[:, None]
        if ombro:
            d[:, 0] -= np.where(p[:, 2] < .05, p[:, 0] * ombro / sub, 0)
        d = norma(d)
        p = empurra(p + d * ds)
        if janela:                                                    # nada de cabelo sobre o rosto
            w = janela[0] * ss(janela[1], janela[1] - .14, p[:, 2]) + fora
            q = (p[:, 1] < .02) & (p[:, 2] < janela[1]) & (np.abs(p[:, 0]) < w)
            p[q, 0] = (w * lado)[q]
        if (i + 1) % sub == 0:
            C.append(p)
    C = np.stack(C, 1)
    for _ in range(lisa):
        C[:, 1:-1] = .5 * C[:, 1:-1] + .25 * (C[:, 2:] + C[:, :-2])
    return C


def mecha(C, larg, alto, tinta, rng, raiz=.55, ponta=.12, girar=0., perfil=LENTE, claro=(.12, .80), cel='cabelo', onde=.50, normal=None):
    n = len(C)
    t = np.linspace(0, 1, n)
    w = larg * (raiz + (1 - raiz) * ss(0, .30, t)) * (1 - (1 - ponta) * ss(onde, 1, t) ** 1.5)
    h = alto * (.35 + .65 * ss(0, .22, t)) * np.sqrt(np.maximum(w / larg, .05)) + .0008
    if normal is None:
        N = C - np.array([0, .05, 0])
        N[:, 2] *= np.where(C[:, 2] > 0, 1, .1)
        N = norma(N)
    else:
        N = norma(np.broadcast_to(normal, C.shape) + 0.)
    if girar:
        T = norma(np.gradient(C, axis=0))
        a = (girar * t)[:, None]
        N = N * np.cos(a) + np.cross(T, N) * np.sin(a)
    v = rng.uniform(0, .62)
    P = fitas(C, N, w, h, perfil, uv=cel_uv(cel, v, v + .36))
    tt = np.repeat(t, len(perfil))
    alto_p = np.tile(np.clip(np.asarray(perfil)[:, 1], 0, 1), n)
    var = rng.uniform(-.10, .10)
    c = claro[0] + (claro[1] - claro[0]) * ss(.0, .75, tt) + var - .16 * (1 - alto_p) + .14 * G((tt - .32) ** 2, .10)
    P.C, P.K[:] = tinta(c), tinta.K
    return P


def cel_uv(cel, v0, v1):
    a, b = atlas.em(cel, 0, v0), atlas.em(cel, 1, v1)
    return (a[0], b[0], a[1], b[1])


def casco(F, masc, altura, tinta, S=2, fluxo=None, sulco=.0, freq=9., cel='cabelo', E=None, claro=.42, fim=.0, funda=.012):
    """masc(P) -> distancia acima da linha (positivo = cabelo); altura(P) -> quanto infla; fluxo(P) -> coordenada atravessada aos fios"""
    P, Q, _ = malha(F, {**EXPR, **(E or {})}, S)
    m = masc(P)
    ok = m > 0
    Fc = [q for q in (Q if S > 1 else leves(S).tolist()) if sum(ok[i] for i in q) >= (2 if len(q) == 4 else 1)]
    viz = {}
    for q in Fc:
        for i in q:
            if not ok[i]:
                viz.setdefault(i, []).extend(j for j in q if ok[j])
    P0, P = P, P.copy()
    I = np.array(sorted(viz))
    if len(I):                                                        # a borda escorrega ate a linha: sem dente de serra
        a = np.array([P0[viz[i]].mean(0) for i in I])
        b = P0[I]
        for _ in range(10):
            c = (a + b) / 2
            q = (masc(c) > 0)[:, None]
            a, b = np.where(q, c, a), np.where(q, b, c)
        P[I] = a
    m = np.maximum(masc(P), 0)
    d = norma(P)
    h = altura(P)
    x = None
    if fluxo is not None:
        x = fluxo(P)
        h = h + sulco * np.sin(x * freq * 2 * np.pi) * np.clip(h / .04, 0, 1)
    V = P + d * (h * ss(0, .085, m) ** .75 - (1 - ss(0, .02, m)) * funda)[:, None]
    us = np.unique([i for q in Fc for i in q])
    k = -np.ones(len(P), int)
    k[us] = np.arange(len(us))
    T = tris([[k[i] for i in q] for q in Fc])
    V, D, X = V[us], d[us], None if x is None else x[us]
    N = normais(V, T)
    if ((V[T[:, 0]] * np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])).sum()) < 0:
        T, N = T[:, ::-1], -N
    P = Peca(V, T, N)
    ao_longo = .35 - .5 * V[:, 2] if x is None else .5 - .55 * V[:, 2] + .2 * V[:, 1]
    atrav = np.arctan2(V[:, 0], -V[:, 1]) * .16 + .5 if x is None else X * .8
    vv = np.abs(((atrav[T] - np.floor(atrav[T].mean(1, keepdims=True)) + 2) % 2) - 1)
    P.U = atlas.em(cel, np.clip(ao_longo[T], .05, .98), np.clip(vv, 0, 1))
    c = claro + .22 * (0 if x is None else np.sin(X * freq * 2 * np.pi)) + .22 * ss(.1, .45, V[:, 2]) * ss(.05, .25, m[us]) - .25 * (1 - ss(0, .10, m[us])) * 0
    P.C, P.K[:] = tinta(np.broadcast_to(c, (len(V),))), tinta.K
    return P


def escurece(L, F, tinta, fundo=.55, dist=.085):
    """oclusao calculada: mais escuro perto do cranio (a assada por ponto mancha)"""
    for P in L:
        r = np.linalg.norm(P.V, axis=1)
        p = np.clip((r - raio(norma(P.V), F)) / dist, 0, 1)
        q = np.where(P.V[:, 2] < -.38, np.clip(.55 + np.abs(P.V[:, 1] + .02) * 1.2 + np.abs(P.V[:, 0]) * .9, 0, 1), p)
        P.C = srgb(lin(P.C) * (fundo + (1 - fundo) * q)[:, None])
    return L


# ---------- cortes ----------
def liso(F, tinta, rng, comp=1.0, parte=.05, masc=None, franja=0, janela=(.315, .30), off=.022, n=9, camadas=2, pt=.34, corpo=None, k=1., larg=.10, reto=.02, volume=.05, S=1, cor2=None, onda=.012, nuca=7, abre=0., vira=0.):
    """comprido ou chanel, repartido em `parte`. vira: as pontas entram para o pescoco. cor2: (tinta, a cada quantas mechas)"""
    L = [casco(F, masc, lambda P: volume * .6 + volume * .4 * ss(.0, .4, P[:, 2]), tinta, S)]
    pega = lambda i: cor2[0] if cor2 and i % cor2[1] == 1 else tinta
    ini, dd, cc, oo, ll, gg = [], [], [], [], [], []
    a_frente = max(4, int(round(8 * k)))
    for cam in range(camadas):
        o = off + cam * .022 + volume * .75
        for lado in (-1, 1):
            for i in range(a_frente):
                u = (i + .5 * cam) / (a_frente - .5)
                el = np.radians(47 + 55 * u)
                d = norma(np.array([parte * 1.5 * (1 - .5 * u), -np.cos(el), np.sin(el)]))
                ini.append(cra(d[None], F)[0] * (1 + o * 1.1) - np.array([lado * .012, 0, 0]))
                dd.append([lado * 1., -.10 + .80 * u, .16 * (1 - u)])
                cc.append(comp * (1 + rng.uniform(-reto, reto) + .02 * cam))
                oo.append(o + rng.uniform(0, .010)); ll.append(larg / k ** .8 * rng.uniform(.85, 1.15)); gg.append(rng.uniform(-.15, .15))
        atras = max(4, int(round(nuca * k)))
        for i in range(atras):
            a = np.radians(-74 + 148 * (i + .5 * (cam % 2)) / (atras - .5))
            d = norma(np.array([.35 * np.sin(a) + parte * .5, .35 * np.cos(a) + .22, .9]))
            ini.append(cra(d[None], F)[0] * (1 + o)); dd.append([np.sin(a), np.cos(a), -.1])
            cc.append(comp * (.99 + rng.uniform(-reto, reto))); oo.append(o + .004); ll.append(larg * 1.25 / k ** .8); gg.append(0)
    C = guias(np.array(ini), np.array(dd), np.array(cc), F, np.array(oo), .24, n, janela, corpo, fora=abre)
    t = np.linspace(0, 1, n)
    for i in range(len(C)):
        c = C[i]
        f = c[0, 0] * 3 + rng.uniform(-.5, .5)                                      # vizinhas ondulam quase juntas: massa, nao fios soltos
        c[:, 0] += onda * np.sin(t * 6.5 + f) * t - vira * np.sign(c[-1, 0]) * min(1, abs(c[-1, 0]) * 3) * ss(.62, 1, t) ** 1.5
        c[:, 1] += onda * np.cos(t * 5 + f) * t - vira * .5 * np.sign(c[-1, 1]) * ss(.62, 1, t) ** 1.5
        L.append(mecha(c, ll[i], .030, pega(i), rng, raiz=.40, ponta=pt, girar=gg[i], onde=.70))
    if franja:
        m = max(4, int(round(franja * k)))
        x = np.linspace(-.25, .25, m)
        for cam in range(2 if k > .7 else 1):
            xs = x + (cam * .5 * (x[1] - x[0]))
            d = norma(np.stack([xs * .50, np.full(m, -.40), np.full(m, .90)], -1))
            p = cra(d, F) * (1.045 + .014 * cam)
            C = guias(p, np.stack([xs * 1.5, -np.ones(m), np.full(m, .05)], -1), (.335 + .014 * cam) * rng.uniform(.96, 1.04, m), F, .036 + .014 * cam, .20, max(6, n - 2), None, None, ombro=0)
            for c in C:
                L.append(mecha(c, .058 / k ** .7, .022, tinta, rng, raiz=.7, ponta=.50, onde=.72))
    return L


def puxado(F, tinta, rng, no, masc, n=8, m=34, off=.018, volume=.030, S=2, cor2=None, borda=None, larg=.050):
    """penteado para tras ate o no; mechas finas que nascem espalhadas atras da linha, casco com sulcos no rumo do penteado"""
    no = np.array(no, float)
    nd = norma(no)
    ref = norma(np.cross(nd, [0, -1., .3]))
    ref2 = np.cross(nd, ref)
    def fluxo(P):
        d = norma(P)
        return np.arctan2(d @ ref, d @ ref2) / (2 * np.pi)
    L = [casco(F, masc, lambda P: volume + .035 * ss(.55, .95, norma(P) @ nd), tinta, S, fluxo, .0050, 30., claro=.36)]
    a = 2 * np.pi * (np.arange(m) + rng.uniform(-.25, .25, m)) / m
    # raiz: anda do no para fora ate a linha do cabelo
    d1 = np.cos(a)[:, None] * ref2 + np.sin(a)[:, None] * ref
    lo, hi = np.zeros(m), np.full(m, np.pi * .92)
    dir_ = lambda th: nd * np.cos(th)[:, None] + d1 * np.sin(th)[:, None]
    th = np.linspace(.2, np.pi * .92, 60)
    fim = np.full(m, .2)
    vivo = np.ones(m, bool)
    for x in th:
        ok = masc(cra(dir_(np.full(m, x)), F)) > .012
        vivo &= ok
        fim = np.where(vivo, x, fim)
    fim = fim * (1 - np.abs(rng.normal(0, .035, m)))
    for i in range(m):
        t = np.linspace(1, 0, n)
        x = .10 + (fim[i] - .10) * t
        d = dir_(x)[:, :] if False else nd * np.cos(x)[:, None] + d1[i] * np.sin(x)[:, None]
        r = volume + off * (.25 + .75 * ss(0, .25, 1 - t)) + .010 * (i % 2) + .030 * ss(.35, 0., x)
        c = cra(d, F) + d * r[:, None]
        tt = 1 - t
        w = larg * (.45 + .55 * ss(0, .3, tt)) * (.36 + .64 * np.clip(np.sin(x) / np.sin(min(1.3, fim[i])), 0, 1))
        ti = cor2[0] if cor2 and cor2[1](i, a[i]) else tinta
        v = rng.uniform(0, .6)
        P = fitas(c, d, w, .013 * (.15 + .85 * ss(0, .3, tt)), LENTE, uv=cel_uv('cabelo', v, v + .34))
        q = np.repeat(tt, len(LENTE))
        P.C, P.K[:] = ti(.22 + .42 * ss(0, .5, q) * 1 + .20 * G((q - .45) ** 2, .16) + rng.uniform(-.1, .1) - .12 * np.tile(LENTE[:, 1] < .3, n)), tinta.K
        L.append(P)
    return L


def rabo(F, tinta, rng, no, rumo, comp=.8, m=9, esp=.055, abre=.05, n=9, corpo=None, cor2=None, grav=.33, cheio=1., ponta=.06):
    """rabo de cavalo: miolo gordo + mechas em volta"""
    a = 2 * np.pi * np.arange(m) / max(m - 1, 1)
    r = norma(np.array(rumo, float))
    x = norma(np.cross(r, [0, 0, 1.]))
    y = np.cross(x, r)
    o = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y
    o[0] = 0
    p0 = np.array(no) + o * abre * .55
    d0 = r + o * .55
    L_ = comp * rng.uniform(.88, 1.04, m)
    C = guias(p0, d0, L_, F, .035, grav, n, None, corpo, ombro=0)
    L = []
    t = np.linspace(0, 1, n)
    for i in range(m):
        c = C[i]
        c = c + (o[i] * (abre * 1.0 * np.sin(np.pi * np.clip(t * 1.05, 0, 1)) ** .8)[:, None])
        ti = cor2[0] if cor2 and cor2[1](i, a[i]) else tinta
        nn = None if i else None
        L.append(mecha(c, esp * (1.35 if i == 0 else 1.05) * cheio, esp * (1.1 if i == 0 else .62), ti, rng, raiz=.55, ponta=ponta, girar=rng.uniform(-.5, .5) if i else 0, normal=o[i] + r * .01 if i else None, claro=(.18, .72)))
    return L


def cachos(F, tinta, rng, masc, m=60, comp=.42, r=.060, voltas=3., off=.04, vol=.0, n=11, lados=6, S=2, corpo=None, borda=.5, casco_h=.09, topo=.35, grav=.30, cresce=.35):
    """cachos gordos: tubo com faixa em espiral (textura) que engorda e afina no compasso das voltas. Casco alto por baixo: nenhum buraco"""
    L = [casco(F, masc, lambda P: casco_h * (.55 + .45 * ss(-.2, .3, P[:, 2])) + .022 * np.sin(P[:, 0] * 31 + 2) * np.sin(P[:, 1] * 29 + 1) * np.sin(P[:, 2] * 33), tinta, S, cel='cacho', claro=.22)]
    g = np.pi * (3 - 5 ** .5)
    i = np.arange(6000) + .5
    z = 1 - 1.5 * (i / 6000)
    h = np.sqrt(np.maximum(0, 1 - z * z))
    D = np.stack([h * np.sin(g * i), -h * np.cos(g * i), z], -1)
    P = cra(D, F)
    M = masc(P)
    q = M > .015
    D, P, M = D[q], P[q], M[q]
    # espalha: escolhe pontos o mais longe possivel uns dos outros, com mais no alto
    k = [int(np.argmax(P[:, 2]))]
    dist = np.linalg.norm(P - P[k[0]], axis=1)
    peso = 1 + topo * ss(0, .4, P[:, 2]) + .35 * (M < .08) * (P[:, 1] < 0)
    for _ in range(m - 1):
        j = int(np.argmax(dist * peso))
        k.append(j)
        dist = np.minimum(dist, np.linalg.norm(P - P[j], axis=1))
    D, P, M = D[k], P[k], M[k]
    frente = (P[:, 1] < -.12) & (M < .16)
    Lc = comp * rng.uniform(.85, 1.12, m) * np.where(frente, borda, 1.) * (1 - cresce * ss(.15, .45, P[:, 2]) * (P[:, 1] < .1))
    d0 = D * 1.3 + rng.normal(0, .30, (m, 3))
    d0[frente] += np.stack([np.sign(D[frente][:, 0]) * .9 + D[frente][:, 0] * 2, np.full(frente.sum(), -.25), np.full(frente.sum(), .35)], -1)
    o = off + casco_h * .75 + vol * (~frente) + rng.uniform(0, .03, m)
    C = guias(P * (1 + o * .5)[:, None], d0, Lc, F, o, grav, n, (.335, .22), corpo, ombro=.15, lisa=1)
    # quem cai sobre a testa para na sobrancelha
    t = np.linspace(0, 1, n)
    for j in range(m):
        c = C[j]
        T = norma(np.gradient(c, axis=0))
        N = norma(np.cross(T, [.3, .9, .2]))
        B = np.cross(T, N)
        vv = voltas * max(.55, Lc[j] / comp)
        s = 1 if j % 2 else -1
        th = s * 2 * np.pi * vv * t + rng.uniform(0, 6)
        rr = r * rng.uniform(.85, 1.15) * (.72 if frente[j] else 1)
        env = (.55 + .45 * ss(0, .22, t)) * (1 - .62 * ss(.68, 1, t))
        c = c + (N * np.cos(th)[:, None] + B * np.sin(th)[:, None]) * (rr * .42 * env)[:, None]
        w = rr * env * (1 + .10 * np.sin(2 * np.pi * vv * 2 * t))
        u0, u1, v0, v1 = cel_uv('cacho', 0, 1)
        p = fitas(c, N, w, w, REDONDO(lados), uv=(u0, u1, v0, v1))
        # a faixa anda junto com as voltas: u repete na celula
        F_ = p.F // lados
        frac = t[F_] * vv
        frac = (frac - np.floor(frac.min(1, keepdims=True)))
        frac = np.where(frac.max(1, keepdims=True) > 1, frac / np.maximum(frac.max(1, keepdims=True), 1), frac)
        p.U[..., 0] = u0 + (u1 - u0) * (frac if s > 0 else 1 - frac)
        lum = .30 + .30 * np.repeat(ss(0, .6, t), lados) + rng.uniform(-.12, .16) + .16 * p.N[:, 2]
        p.C, p.K[:] = tinta(lum), tinta.K
        L.append(p)
    return L


def barba_curta(P, F):
    """mascara de barba no rosto: distancia dentro da area"""
    x, y, z = P.T
    a = np.abs(x)
    alto = np.interp(a, [0, .10, .20, .30, .36], [F['mz'] - .055, F['mz'] - .045, F['mz'] + .045, F['mz'] + .17, F['mz'] + .30])
    d = alto - z
    d = np.minimum(d, .10 - y)
    big = np.minimum(.030 - np.abs(z - F['mz'] - .058 + .10 * a + a * a * 1.2), .135 - a)              # bigode
    return np.maximum(d, big) if True else d


def segue(P, base, desloc, k=6):
    """cola uma peca no rosto: cada ponto anda com a media dos pontos de pele mais perto da raiz dela"""
    from scipy.spatial import cKDTree
    t = cKDTree(base)
    d, i = t.query(P.V, k)
    w = 1 / (d + .01)
    w /= w.sum(1)[:, None]
    for n, D in desloc.items():
        P.S[n] = (D[i] * w[..., None]).sum(1)
    return P
