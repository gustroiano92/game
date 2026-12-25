"""Cabeca estilizada: malha = f(forma, expressao). Eixos: +X = esquerda da pessoa, -Y = frente, +Z = cima. Unidade: do queixo ao topo = 1; centro na origem.
Expressao e a mesma malha avaliada com outros numeros: os 12 morphs saem da diferenca (ARTE 5)."""
import atlas
from base import *

FORMA = dict(cr=(.392, .43, .395), cc=(0, .05, .105), jr=(.300, .30, .275), jc=(0, -.085, -.155), k=.12, nariz=.094, nlarg=.038, nz=-.090, ponte=.022, asa=.62,
             bochecha=.034, queixo=.026, olho=.120, ox=.150, oz=.030, oy=.214, ah=.090, al=.070, aw=.113, canto=.012, mz=-.240, ml=.096, labS=.016, labI=.022, pesc=.120, sobz=.182, sobe=.020,
             sobl=.108, sobi=0., pap=0., cova=0., olheira=0., queixoL=.06)
EXPR = dict(pisca_L=0, pisca_R=0, pal=0, arreg=0, sorri=0, abre=0, bico=0, sob=0, brava=0, triste=0, palinf=0, torto=0)
MORPHS = {k: {k: 1.} for k in EXPR}
CRIANCA = dict(cr=(.412, .435, .400), jr=(.330, .315, .255), jc=(0, -.085, -.140), bochecha=.058, nariz=.050, nlarg=.030, ponte=.004, olho=.138, ox=.163, oz=-.025, oy=.212, ah=.110, al=.086, aw=.128,
               mz=-.262, ml=.084, labS=.015, labI=.019, pesc=.105, sobz=.158, sobe=.014, nz=-.142, queixo=.014, asa=.5, sobl=.090)


def elips(d, c, r):
    c, r = np.array(c), np.array(r)
    D, C = d / r, -c / r
    a, b, q = (D * D).sum(-1), (D * C).sum(-1), (C * C).sum(-1) - 1
    return (-b + np.sqrt(np.maximum(b * b - a * q, 0))) / a


def raio(d, F):
    a, b, k = elips(d, F['cc'], F['cr']), elips(d, F['jc'], F['jr']), F['k']
    return np.maximum(a, b) + np.maximum(k - np.abs(a - b), 0) ** 2 / (4 * k)


def cra(d, F):
    return d * raio(d, F)[:, None]


def pele(d, F, E):
    """direcao unitaria -> ponto na pele: maca, queixo, orbita, nariz com asas e ponte, filtro"""
    p = d * raio(d, F)[:, None]
    x, y, z = p.T
    fr, ax, s = ss(0, -.2, y), np.abs(x), E['sorri']
    sp = max(s, 0)
    dz = z - F['nz']
    out = F['bochecha'] * (1 + .95 * sp) * G((ax - .205) ** 2 + (z + .125 - .045 * sp) ** 2, .080)
    out += .010 * G((ax - .155) ** 2 * .5 + (z - F['oz'] + .130) ** 2, .045)
    out += F['queixo'] * G(x * x * (.036 / F['queixoL']) + (z + .405) ** 2, .055)
    out -= .010 * G(x * x * .5 + (z + .335) ** 2, .024)                                   # covinha entre labio e queixo
    out -= .008 * G((ax - F['ox']) ** 2 + (z - F['oz']) ** 2, .10)
    out += .014 * G((ax - .13) ** 2 * .35 + (z - F['oz'] - .15) ** 2, .036)               # arcada
    out -= .013 * G(x * x + (z - F['mz'] - .07) ** 2, .018) * (1 - .5 * max(E['abre'], 0))  # filtro
    out -= .010 * sp * G((ax - .165) ** 2 * 1.4 + (z - F['mz'] - .035) ** 2, .020)        # prega do sorriso
    if F['cova']:                                                                         # idade: sulco do nariz a boca, papada e bochecha caida
        l = np.abs((ax - .105) - (F['nz'] - .02 - z) * .42)
        out -= F['cova'] * .016 * np.exp(-(l / .012) ** 2) * ss(F['mz'] - .06, F['mz'] + .02, z) * ss(F['nz'] + .02, F['nz'] - .03, z)
        out += F['cova'] * .020 * G((ax - .215) ** 2 + (z + .265) ** 2, .055)
    if F['pap']:
        out += F['pap'] * G(x * x * .3 + (z + .47) ** 2, .07)
    p = p + d * (out * fr)[:, None]
    return p


def relevo_nariz(x, z, F):
    """quanto o nariz sai do rosto em (x, z): ponta redonda, asas, ponte; zero na borda do remendo"""
    ax, dz, L = np.abs(x), z - F['nz'], F['nlarg']
    n = F['nariz'] * np.exp(-((x * x * 1.0 + dz ** 2 * np.where(dz > 0, .62, 1.35)) / (2 * L * L)) ** 1.25)
    a = F['nariz'] * F['asa'] * np.exp(-(((ax - L * 1.22) ** 2 * 1.1 + (dz + .010) ** 2 * np.where(dz > -.010, .8, 1.3)) / (2 * .0195 ** 2)) ** 1.05)
    n = np.maximum(n, a) + .25 * np.minimum(n, a)
    n += F['ponte'] * G(x * x, .026) * ss(-.02, .04, dz) * ss(.24, .07, dz)
    w = 1 - .48 * ss(.045, .100, dz)
    return n * ss(.108 * w, .080 * w, ax) * ss(.21, .15, dz) * ss(-.088, -.060, dz)


def remendo_nariz(F, base, S):
    """malha fina so para o nariz, assentada no triangulo do rosto que esta embaixo: a borda coincide, sem emenda"""
    nx, nz = ((17, 17) if S > 1 else (9, 9))
    u = np.linspace(-1, 1, nx)
    X, Z = np.meshgrid(np.sign(u) * np.abs(u) ** 1.25 * .108, F['nz'] + np.sort(np.r_[np.linspace(-.088, .06, nz * 2 // 3, endpoint=False), np.linspace(.06, .21, nz - nz * 2 // 3)]))
    x, z = (X * (1 - .48 * ss(F['nz'] + .045, F['nz'] + .100, Z))).ravel(), Z.ravel()
    t = arvore([base])
    V, N = np.zeros((len(x), 3)), np.zeros((len(x), 3))
    for i in range(len(x)):
        h = t.ray_cast(Vector((x[i], -2, z[i])), Vector((0, 1, 0)))
        p = np.array(h[0])
        f = base.F[h[2]]
        A = np.stack([base.V[f[1]] - base.V[f[0]], base.V[f[2]] - base.V[f[0]]], 1)
        w = np.linalg.lstsq(A, p - base.V[f[0]], rcond=None)[0]
        V[i], N[i] = p, base.N[f[0]] * (1 - w.sum()) + base.N[f[1]] * w[0] + base.N[f[2]] * w[1]
    e = .001
    n = relevo_nariz(x, z, F)
    gx, gz = (relevo_nariz(x + e, z, F) - n) / e, (relevo_nariz(x, z + e, F) - n) / e
    N = norma(N / np.maximum(-N[:, 1:2], .2) + np.stack([-gx, 0 * gx, -gz], -1))
    V[:, 1] -= n + .0006
    V[:, 2] += n * .13
    Fc = tris([(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(nz - 1) for i in range(nx - 1)])
    return Peca(V, Fc, N, K=PELE)


def dirs(az, el):
    return np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], -1)


def sup(x, z, F, E, it=9):
    """ponto da pele com esse x, z (frente)"""
    x, z = np.asarray(x, float), np.asarray(z, float)
    az, el = np.arctan2(x, .4), np.arctan2(z, .4)
    for _ in range(it):
        p = pele(dirs(az, el), F, E)
        az = az + np.clip((x - p[:, 0]) / .42, -.3, .3)
        el = el + np.clip((z - p[:, 2]) / .42, -.3, .3)
    return pele(dirs(az, el), F, E)


def topo(S):
    """cubo-esfera; olhos e boca sao blocos trocados por aneis; pescoco sao aneis no fundo"""
    N, P, chave, Q, tag = 16 * S, [], {}, [], []
    def v(k, d):
        if k not in chave:
            chave[k] = len(P)
            P.append(d)
        return chave[k]
    t = np.tan(np.linspace(-1, 1, N + 1) * np.pi / 4)
    faces = {'f': lambda a, b: (a, -1, b), 't': lambda a, b: (-a, 1, b), 'd': lambda a, b: (1, a, b), 'e': lambda a, b: (-1, -a, b), 'c': lambda a, b: (a, b, 1), 'b': lambda a, b: (a, -b, -1)}
    esc = lambda L: [(int(a * S), int(b * S), int(c * S), int(d * S), q) for a, b, c, d, q in L]
    fora = {'f': [(1, 7, 6, 12, 'oe'), (9, 15, 6, 12, 'od'), (4, 12, 1, 5, 'bo')], 'b': [(4, 12, 3, 11, 'pe')]}
    blocos = {}
    for nome, f in faces.items():
        def id_(i, j):
            c = np.array(f(t[i], t[j]), float)
            return v(tuple(np.round(c, 5)), c / np.linalg.norm(c))
        B = esc(fora.get(nome, []))
        for i in range(N):
            for j in range(N):
                if not any(a <= i < b and c <= j < d for a, b, c, d, _ in B):
                    Q.append((id_(i, j), id_(i + 1, j), id_(i + 1, j + 1), id_(i, j + 1)))
        for a, b, c, d, q in B:
            bor = [(i, c) for i in range(a, b)] + [(b, j) for j in range(c, d)] + [(i, d) for i in range(b, a, -1)] + [(a, j) for j in range(d, c, -1)]
            blocos[q] = [id_(*k) for k in bor]
    aneis = {}
    for q, n in dict(oe=8, od=8, bo=9, pe=5).items():
        ant = blocos[q]
        m = len(ant)
        aneis[q] = []
        for r in range(n):
            at = [v((q, r, i), np.zeros(3)) for i in range(m)]
            for i in range(m):
                k = (i + 1) % m
                Q.append((ant[i], ant[k], at[k], at[i]))
            aneis[q].append(at)
            ant = at
        if q == 'bo':
            Q.append(tuple(at))
    P = np.array(P)
    # atras da orelha e no pescoco basta metade dos pontos: cada par vira um so, sem abrir emenda
    junto = np.arange(len(P))
    if True:
        lim = t[5] if S > 1 else t[3]
        par = lambda x: x if abs(abs(x) - 1) < 1e-6 else t[2 * (int(np.argmin(np.abs(t - x))) // 2)]
        ct = {tuple(np.round(k, 5)): i for k, i in chave.items() if not isinstance(k[0], str)}
        for k, i in ct.items():
            if k[1] > lim:
                junto[i] = ct.get(tuple(np.round([par(x) for x in k], 5)), i)
        for an in aneis['pe']:
            junto[an] = np.array(an)[np.arange(len(an)) // 2 * 2]
    import scipy.sparse as sp
    a = np.array([(q[i], q[(i + 1) % len(q)]) for q in Q if len(q) == 4 for i in range(4)])
    A = sp.coo_matrix((np.ones(len(a) * 2), (np.r_[a[:, 0], a[:, 1]], np.r_[a[:, 1], a[:, 0]])), shape=(len(P),) * 2).tocsr()
    A.data[:] = 1
    return P, Q, blocos, aneis, sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A, junto


TOPO = {S: topo(S) for S in (1, 2)}


def leves(S):
    """triangulos com a parte de tras ja reduzida"""
    T = TOPO[S][5][tris(TOPO[S][1])]
    return T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]


def boca(F, E, t):
    s = E['sorri']
    w = F['ml'] * (1 + .32 * max(s, 0) - .05 * min(s, 0) - .40 * E['bico'])
    c, sn = np.cos(t), np.sin(t)
    x = w * np.sign(c) * np.abs(c) ** .85
    z = F['mz'] + s * .052 * (np.abs(c) ** 1.8 - .35) + E['torto'] * .032 * -c * (np.abs(c) ** .6)
    return x, z, sn, w


def olhoc(F, lado):
    return np.array([lado * F['ox'], -F['oy'], F['oz']])


def palpebra(F, E, lado, t):
    """angulos (az, el) da borda da abertura sobre o globo"""
    R, c, s = F['olho'], np.cos(t), np.sin(t)
    x = F['aw'] * np.sign(c) * np.abs(c) ** .9
    hu = F['ah'] * (1 + .20 * E['arreg']) * (1 - .64 * E['pal'])
    hl = F['al'] * (1 + .10 * E['arreg'] - .30 * max(E['sorri'], 0) - .5 * E['palinf'])
    cu = np.abs(s) ** .8
    assim = 1 + .10 * c * -lado                                              # ponto mais alto da palpebra um pouco para dentro
    cant = F['canto'] * c * lado
    baixo = -hl * cu * .95 + cant
    cima = hu * cu * assim + cant - E['brava'] * .038 * cu * np.clip(1 - c * lado, 0, 2) * .5 - E['triste'] * .030 * cu * np.clip(1 + c * lado, 0, 2) * .5
    fecha = -.55 * F['al'] * (1 - c * c) + cant
    b = E['pisca_L' if lado > 0 else 'pisca_R']
    z = np.where(s >= 0, cima * (1 - b) + fecha * b, baixo * (1 - b) + (fecha - .004) * b)
    return x / R, z / R


def malha(F, E, S=2):
    """-> pontos, poligonos, tipo (0 pele, 1 labio, 2 dentro da boca, 3 palpebra)"""
    P0, Q, bl, an, VIZ, _ = TOPO[S]
    P = pele(np.where(P0.any(1)[:, None], P0, [0, -1, 0]), F, E)
    R = F['olho']
    cor = np.zeros(len(P))
    neutra = {**E, 'pisca_L': 0, 'pisca_R': 0, 'pal': 0, 'arreg': 0, 'brava': 0, 'triste': 0}
    for q, l in (('oe', -1), ('od', 1)):
        B = np.array(bl[q])
        bp, C = P[B], olhoc(F, l)
        v = bp - C
        ta = np.unwrap(np.arctan2(v[:, 2], v[:, 0]))
        ta = .5 * ta + .5 * np.linspace(ta[0], ta[0] + 2 * np.pi, len(ta), endpoint=False)
        a, e = palpebra(F, E, l, ta)
        a0, e0 = palpebra(F, neutra, l, ta)
        bx = .035 * np.clip(-np.sin(ta), 0, 1)
        def casca(a, e, r):
            return C + R * (r - bx * (r > 1.01))[:, None] * np.stack([np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e)], -1)
        #      expansao da abertura, raio, quanto segue a palpebra, peso da casca
        esp = [(1.85, 1.05, 0, .30), (1.58, 1.05, 0, .70), (1.40, 1.045, .25, .93), (1.27, 1.065, .50, 1), (1.15, 1.085, .75, 1), (1.05, 1.095, 1, 1), (1.0, 1.060, 1, 1), (.98, .97, 1, 1)]
        for r, (ex, ra, seg, w) in enumerate(esp):
            A = a0 * ex * (1 - seg) + a * (ex if seg else 1) * seg
            Z = e0 * ex * (1 - seg) + (e + (ex - 1) * e0) * seg
            c = casca(A, Z, ra)
            if w < 1:
                c = c * w + sup(c[:, 0], c[:, 2], F, E) * (1 - w)
            P[an[q][r]] = c
            cor[an[q][r]] = 3 if r >= 3 else 0
        for r in (0, 1, 2):
            i = an[q][r]
            d = P[i] - C
            n = np.linalg.norm(d, axis=1)
            P[i] = C + d * (np.maximum(n, R * 1.045) / n)[:, None]
        i = an[q][0]
        P[i] = sup(*(.5 * (P[i] + .5 * (bp + P[an[q][1]])))[:, [0, 2]].T, F, E) * .5 + P[i] * .5
    presos = np.zeros(len(P))
    for q in ('oe', 'od'):
        for i in an[q][3:]:
            presos[i] = 1
    for l in (-1, 1):                                                        # a pele em volta sobe sobre a palpebra com uniao macia
        d = P - olhoc(F, l)
        n, k = np.linalg.norm(d, axis=1), .05
        alvo = np.maximum(n, R * 1.04) + np.maximum(k - np.abs(n - R * 1.04), 0) ** 2 / (4 * k)
        f = (presos == 0) & (P[:, 1] < -.1)
        P[f] = (olhoc(F, l) + d * (alvo / n)[:, None])[f]
    # boca
    B = np.array(bl['bo'])
    bp = P[B]
    t = np.unwrap(np.arctan2((bp[:, 2] - F['mz']) * 1.5, bp[:, 0]))
    x, z, s, w = boca(F, E, t)
    Sg = np.sign(s) * np.abs(s) ** .75
    lab = np.where(s > 0, F['labS'], F['labI']) * (1 + .5 * E['bico'])
    arco = np.where(s > 0, 1 - .28 * G(x * x, .014) + .12 * G((np.abs(x) - .030) ** 2, .014), 1.)
    ab = E['abre']
    ha = np.where(s > 0, .016 * ab + .030 * ab * max(E['sorri'], 0), 0)
    esp = [(2.5, 1.42, 0, .0), (1.55, 1.17, 0, .001), (1.0, 1.04, 1, .0035), (.62, 1.0, 1, .0115), (.18, .985, 1, .0070), (0, .97, 1, -.012)]
    bic = E['bico'] * .034
    for r, (k, kx, c, y) in enumerate(esp):
        xx = x * kx
        zz = z + Sg * lab * k * arco + ha * np.abs(Sg) * max(0, 1.2 - k * .4)
        if r == 0:
            z1 = z + Sg * lab * 1.55 * arco + ha * np.abs(Sg) * .6
            xx, zz = .5 * (x * 1.17 + bp[:, 0]), .5 * (z1 + bp[:, 2])
        p = sup(xx, zz, F, E)
        cx = np.clip(np.abs(s) * 1.6, .0, 1) ** .6
        p[:, 1] -= (y * cx if y > 0 else y) + bic * max(0, 1 - k * .35) * cx
        P[an['bo'][r]] = p
        cor[an['bo'][r]] = c
    for r, (k, y) in enumerate([(1.0, .05), (1.0, .11), (.6, .17)]):
        p = P[an['bo'][5]].copy()
        p[:, 0] *= k
        p[:, 2] = F['mz'] + (p[:, 2] - F['mz']) * k + Sg * .028 * [1, 1.1, .7][r] * np.clip(ab * 1.5, 0, 1)
        p[:, 1] += y
        P[an['bo'][6 + r]] = p
        cor[an['bo'][6 + r]] = 2
    # relaxa a pele em volta de olhos e boca, prendendo palpebras e labios
    peso, fr = np.zeros(len(P)), P[:, 1] < -.12
    peso[fr] = np.maximum(.55 * G((np.abs(P[fr, 0]) - F['ox']) ** 2 + (P[fr, 2] - F['oz']) ** 2, .12), .6 * G(P[fr, 0] ** 2 * .6 + (P[fr, 2] - F['mz']) ** 2, .09))
    for q in ('oe', 'od'):
        for r, i in enumerate(an[q]):
            peso[i] = [.6, .5, .3, .1, 0, 0, 0, 0][r]
    for r, i in enumerate(an['bo']):
        peso[i] = [.6, .4, 0, 0, 0, 0, 0, 0, 0][r]
    for _ in range(int(6 * S * S // 2 + 3)):
        P = P + peso[:, None] * (VIZ @ P - P)
    if ab:                                                                   # mandibula gira no condilo
        W = ss(F['mz'] + .05, F['mz'] - .05, P[:, 2]) * ss(.16, -.02, P[:, 1])
        for r in range(9):
            W[an['bo'][r]] = (.5 - .5 * np.sign(s) * np.abs(s) ** 1.25) * (1 if r < 6 else .85)
        W[an['bo'][0]] = .5 * W[an['bo'][0]] + .5 * ss(F['mz'] + .05, F['mz'] - .05, P[an['bo'][0], 2])
        P = gira(P, W * ab * .30)
    a = np.arctan2(P[bl['pe']][:, 1] - .05, P[bl['pe']][:, 0])
    for r, (zz, k) in enumerate([(-.37, 1.16), (-.41, 1.02), (-.46, .97), (-.51, .97), (-.56, .97)]):
        P[an['pe'][r]] = np.stack([np.cos(a) * F['pesc'] * k, .070 + .035 * (-zz - .42) + np.sin(a) * F['pesc'] * k * .97, np.full(len(a), zz)], -1)
    return P, Q, cor


def gira(P, ang):
    c = np.array([0, .06, -.12])
    p = P - c
    return np.stack([p[:, 0], p[:, 1] * np.cos(ang) - p[:, 2] * np.sin(ang), p[:, 1] * np.sin(ang) + p[:, 2] * np.cos(ang)], -1) + c


FOLHA = np.array([(-1, 0), (-.5, .8), (.5, .8), (1, 0), (0, -.8)])


def sobrancelha(F, E, lado, n=9):
    t = np.linspace(-1, 1, n)                                                # -1 dentro, 1 fora
    x = lado * (F['ox'] * .97 + t * F['sobl'])
    z = F['sobz'] + .034 * (1 - t * t) - (.010 - F['sobi']) * t + .055 * E['sob'] + E['brava'] * (.050 * (t - .35)) + E['triste'] * (-.055 * (t - .1))
    p = sup(x, z, F, E)
    p[:, 1] -= .004 + .010 * E['brava'] * ss(.2, -1, t)
    larg = F['sobe'] * curva(t, [(-1, .55), (-.72, 1.02), (-.2, 1.05), (.45, .72), (1, .14)])[0]
    return fitas(p, [0, -1., .25], larg, .010, FOLHA)


def cilios(F, E, lado, n=3, tam=.034, grosso=1., fino=True):
    """a linha da palpebra engrossa para fora e termina numa ponta so; alguns tufos curtos e deitados na metade de fora"""
    C, R = olhoc(F, lado), F['olho']
    def borda(t, k):
        tt = t if lado > 0 else np.pi - t
        a, e = palpebra(F, E, lado, tt)
        return C + np.stack([np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e)], -1) * R * k
    m = 12 if fino else 7
    t = np.linspace(.03, .95, m) * np.pi                                     # 0 = canto de fora
    c = borda(t, 1.100)
    u = 1 - t / np.pi
    larg = (.0055 + .0095 * ss(.35, 1., u)) * grosso * np.sin(np.clip(t + .25, 0, np.pi - .02)) ** .35
    ponta = np.array([[lado * .030, .012, .018]]) * tam / .034
    c2 = np.concatenate([c[:1] + ponta, c[:1] + ponta * .45, c])
    larg = np.r_[.0008, larg[0] * .75, larg]
    d = norma(np.r_[c2[:1] - C, c2[1:2] - C, c - C])
    L = [fitas(c2[::-1], d[::-1], larg[::-1], .0045, np.array([(-1, 0), (0, 1), (1, 0), (0, -.6)]))]
    for i in range(n):
        tt = np.array([np.pi * (.13 + .13 * i)])
        p = borda(tt, 1.10)[0]
        f = norma(np.array([lado * (.85 - .20 * i), -.45, .55 - .9 * E['pisca_L' if lado > 0 else 'pisca_R']]))
        s = np.linspace(0, 1, 4)[:, None]
        q = p + f * s * tam * (1 - .16 * i) + np.array([0, 0, 1.]) * s * s * tam * .40
        L.append(fitas(q, [0, 0, 1.], .0062 * grosso * (1 - s[:, 0] * .93), .0035 * (1 - s[:, 0] * .9), np.array([(-1, 0), (0, 1), (1, 0)])))
    return junta(L)


def orelha(F, lado, tam=1., m=11):
    """concha + borda enrolada; um terco dos triangulos do teste"""
    t = np.linspace(-.38, 1.32, m) * np.pi + .2
    c = np.stack([.020 + .016 * np.sin(t), .040 * np.cos(t), .068 * np.sin(t) * (1 + .12 * np.sin(t))], -1)
    w = .0165 * np.r_[.6, np.ones(m - 2), .5]
    ab = fitas(c, [1., 0, 0], w, w * .85, REDONDO(5))
    n = 10
    V, Fc = [], []
    for r in range(4):
        for i in range(n):
            a = i * 2 * np.pi / n
            V.append([.020 * [0, .55, .55, .15][r], .043 * [1.0, .82, .45, .0][r] * np.cos(a), .068 * [1.0, .82, .45, .0][r] * np.sin(a)])
    for r in range(3):
        for i in range(n):
            k = (i + 1) % n
            Fc.append((r * n + i, r * n + k, (r + 1) * n + k, (r + 1) * n + i))
    lob = bola((.016, -.012, -.062), (.014, .017, .020), 7, 5)
    P = junta([ab, Peca(np.array(V), tris(Fc)), lob])
    an = .42
    b = pele(dirs(np.array([1.60]), np.array([.0])), F, EXPR)[0]
    def f(V):
        V = V * tam
        x, y = V[:, 0] * np.cos(an) + V[:, 1] * np.sin(an), -V[:, 0] * np.sin(an) + V[:, 1] * np.cos(an)
        return (np.stack([x, y, V[:, 2]], -1) + [b[0] - .012, b[1], F['oz'] - .045]) * [lado, 1, 1]
    P.move(f)
    if lado < 0:
        P.F, P.U = P.F[:, ::-1], P.U[:, ::-1]
    P.N = normais(P.V, P.F)
    return P


def dentes(F, E, baixo=False, um=False):
    """arcada inteira, um so volume. A de cima fica na altura do labio: aparece mesmo com a boca pouco aberta"""
    n = 11
    t = np.linspace(-1, 1, n)
    w = F['ml'] * (1.02 + .22 * max(E['sorri'], 0)) * (.90 if not baixo else .78)
    x = t * w * .95
    y0 = sup(np.array([0.]), np.array([F['mz']]), F, EXPR)[0, 1]
    if um:
        x = t * .017
        y = np.full(n, y0 + .030)
        zc, h = F['mz'] - .010 - (.075 if baixo else 0) * E['abre'], .020
    else:
        y = y0 + .014 + .085 * t ** 2 + (.010 if baixo else 0)
        zc = F['mz'] + (.004 + .018 * E['abre'] + .016 * max(E['sorri'], 0) * E['abre'] if not baixo else -.012 - .098 * E['abre'])
        zc = zc + max(E['sorri'], 0) * .052 * (np.abs(t) ** 1.8 - .35) * (1 if not baixo else .6)
        h = .046 if not baixo else .024
    p = np.stack([x, y, zc * np.ones(n)], -1)
    P = fitas(p, np.stack([t * .6, -np.ones(n), 0 * t], -1), h * .5, .011, np.array([(-1, 0), (-.8, .85), (.8, .85), (1, 0), (0, -.6)]), K=LISO, C=hexa('#FFFBF2'))
    return P


def lingua(F, E):
    y0 = sup(np.array([0.]), np.array([F['mz']]), F, EXPR)[0, 1]
    P = bola((0, 0, 0), (.058, .070, .022), 10, 6, K=LISO, C=hexa('#D8666A'))
    return P.move(lambda V: V + [0, y0 + .095, F['mz'] - .022 - .078 * E['abre']])


def globo(F, lado, cel, n=16, k=6):
    """meia esfera virada para a frente, UV na celula do olho"""
    R = F['olho']
    th, a = np.meshgrid(np.linspace(0, .56 * np.pi, k + 1), np.arange(n + 1) * 2 * np.pi / n, indexing='ij')
    d = np.stack([np.sin(th) * np.cos(a), -np.cos(th), np.sin(th) * np.sin(a)], -1).reshape(-1, 3)
    m = n + 1
    Fc = tris([(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1) for i in range(k) for j in range(n)])
    r = np.minimum(np.sin(th) / .84, 1).ravel() * .5
    # o brilho pintado fica do mesmo lado nos dois olhos: nada de espelhar
    u = np.stack([.5 + r * np.cos(a.ravel()), .5 - r * np.sin(a.ravel())], -1)
    c = np.abs(np.cross(d[Fc[:, 1]] - d[Fc[:, 0]], d[Fc[:, 2]] - d[Fc[:, 0]])).sum(1) > 1e-6
    Fc = Fc[c]
    P = Peca(d * R, Fc, d, U=atlas.em(cel, u[Fc][..., 0], u[Fc][..., 1]), K=OLHO)
    if (np.cross(P.V[Fc[:, 1]] - P.V[Fc[:, 0]], P.V[Fc[:, 2]] - P.V[Fc[:, 0]]) * d[Fc[:, 0]]).sum() < 0:
        P.F, P.U = P.F[:, ::-1], P.U[:, ::-1]
    return P.move(lambda V: V + olhoc(F, lado))


def pintapele(P, tipo, F, base, labio, rubor='#E2574C', forca=.35, linha=None, barba=None, sardas=0, sombra_olho=None, nariz=False):
    """cor da pele no ponto. base None = multiplicador (cliente: a pele entra na montagem)"""
    x, y, z = P.T
    b = np.ones(3) if base is None else hexa(base)
    c = np.tile(b, (len(P), 1))
    ax = np.abs(x)
    w = (G((ax - .225) ** 2 + (z + .110) ** 2, .066) * forca + G(x * x + (z - F['nz'] + .01) ** 2, .036) * forca * .70) * (y < -.1)
    r = b * .42 + hexa(rubor) * .58 if base is not None else np.array([.985, .70, .67])
    w = np.clip(w, 0, 1)[:, None]
    c = c * (1 - w) + r * w
    if nariz:                                                                                         # narinas so na malha fina
        zz = z - F['nz'] - relevo_nariz(x, z, F) * .13
        q = np.exp(-(((ax - F['nlarg'] * .58) / .013) ** 2 + ((zz + F['nlarg'] * 1.16) / .0085) ** 2) ** 1.5)
        c *= 1 - q[:, None] * np.array([.55, .75, .78])
    if F['olheira']:
        q = G(((ax - F['ox']) * .7) ** 2 + (z - F['oz'] + .118) ** 2, .022) * F['olheira'] * (y < -.1)
        c *= 1 - q[:, None] * np.array([.22, .30, .22])
    if F['cova']:                                                                                     # rugas pintadas de leve: testa e canto do olho
        t = sum(np.exp(-((z - h - .012 * np.cos(x * 9)) / .006) ** 2) for h in (F['sobz'] + .095, F['sobz'] + .135)) * (ax < .20)
        l = np.exp(-(((ax - .105) - (F['nz'] - .02 - z) * .42) / .010) ** 2) * ss(F['mz'] - .06, F['mz'] + .02, z) * ss(F['nz'] + .02, F['nz'] - .03, z)
        c *= 1 - (np.clip(t * .10 + l * .22, 0, 1) * F['cova'] * (y < -.1))[:, None] * np.array([.7, 1., 1.])
    if sardas:
        g = np.random.default_rng(4)
        for _ in range(sardas):
            a, e = g.normal(0, .15), g.normal(-.055, .045)
            c *= 1 - .34 * (G((x - a) ** 2 + (z - e) ** 2, .0062) * (y < -.1))[:, None] * np.array([.5, .9, 1.])
    if sombra_olho is not None:
        m = tipo == 3
        q = (m * ss(F['oz'] - .01, F['oz'] + .03, z) * .55)[:, None]
        c = c * (1 - q) + hexa(sombra_olho) * q
    if linha is not None:                                                                             # raiz do cabelo entra na pele aos poucos
        m, cor = linha
        q = np.clip(m, 0, 1)[:, None]
        c = c * (1 - q) + cor * q
    if barba is not None:
        m, cor = barba
        q = np.clip(m, 0, 1)[:, None] * .8
        c = c * (1 - q) + cor * q
    c[tipo == 1] = (hexa(labio) if base is not None else np.asarray(labio))
    c[tipo == 2] = hexa('#5A1218') if base is not None else np.array([.40, .12, .13])
    return c


def rosto(F, base, labio, iris, sobr, cil=3, S=2, rubor=.35, linha=None, barba=None, some=None, um_dente=False, sardas=0, grosso=1., cor_cil='#160D0B', sombra_olho=None, morphs=MORPHS, padrao=None):
    """todas as pecas que mexem com a expressao, com os morphs. some(pontos) -> True no que o cabelo esconde e pode sair"""
    F = {**FORMA, **F}
    Tq = leves(S)
    def faz(E):
        E = {**EXPR, **(padrao or {}), **E}
        V, Q, tipo = malha(F, E, S)
        p = Peca(V, Tq, K=PELE)
        L = [('pele', p, tipo), ('nar', remendo_nariz(F, p, S), None)]
        for l in (-1, 1):
            L.append(('sob', sobrancelha(F, E, l, 9 if S > 1 else 6), None))
            if cil:
                L.append(('cil', cilios(F, E, l, cil if S > 1 else 0, grosso=grosso, fino=S > 1), None))
        L.append(('den', dentes(F, E, um=um_dente, baixo=um_dente), None))
        if S > 1:
            L.append(('lin', lingua(F, E), None))
        return L
    L = faz({})
    V, tipo = L[0][1].V, L[0][2]
    li = None if linha is None else (linha[0](V), linha[1])
    ba = None if barba is None else (barba[0](V), barba[1])
    L[0][1].C = pintapele(V, tipo, F, base, labio, forca=rubor, linha=li, barba=ba, sardas=sardas, sombra_olho=sombra_olho)
    n_ = L[1][1].V
    L[1][1].C = pintapele(n_, np.zeros(len(n_)), F, base, labio, forca=rubor, linha=None if linha is None else (linha[0](n_), linha[1]), barba=None if barba is None else (barba[0](n_), barba[1]), sardas=sardas, nariz=True)
    for n, p, _ in L[1:]:
        if n == 'sob':
            p.K[:], p.C[:] = (SOBR, 1.) if sobr is None else (PANO, hexa(sobr))
        if n == 'cil':
            p.K[:], p.C[:] = LISO, hexa(cor_cil)
    for k, e in morphs.items():
        M = faz(e)
        for (n, p, _), (_, q, _) in zip(L, M):
            d = q.V - p.V
            d[np.abs(d).max(1) < (9e-4 if S > 1 else 2e-3)] = 0
            p.S[k] = d
    # o fundo da boca e as faces escondidas
    p = L[0][1]
    if some is not None:
        k = ~some(p.V)[p.F].all(1)
        L[0] = ('pele', p.filtra(k), None)
    return [p for _, p, _ in L] + ([globo(F, l, iris, *((16, 6) if S > 1.6 else (12, 4) if S > 1 else (9, 3))) for l in (-1, 1)] if iris else [])


def linha(P, alto=.31, lat=-.05, nuca=-.30, bico=.0):
    """distancia (em z) acima da linha do cabelo; > 0 tem cabelo"""
    x, y, z = P.T
    a = np.abs(np.degrees(np.arctan2(x, -y)))
    return z - np.interp(a, [0, 14, 40, 62, 80, 110, 180], [alto - bico, alto, alto - .03, lat + .12, lat, nuca, nuca])
