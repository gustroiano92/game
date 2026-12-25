"""Objetos dos postos (ARQUITETURA 21, GDD 6): nice -n 10 /opt/estudio/bl/bin/python tools/blender/postos/faz.py [--publica]
Cada nó tem a origem onde o objeto gira ou se pega. Rótulos, números e mostradores são pintados pelo jogo por cima do UV."""
import math
import os
import sys

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [AQUI, os.path.join(AQUI, '../comum')]
import exporta  # noqa: E402
from oficina import Peca, lin, ruido, ss  # noqa: E402

exporta.limpa()
OBJ = []
VERMELHO, INOX, ESCURO, CREME, OURO = '#d8182b', '#c9ced0', '#34363d', '#fff8ec', '#ffc21a'
guarda = lambda o: OBJ.append(o) or o


# ───────── padaria ─────────
def pao(nome, semente, nu=30, nv=22):
    """Fuso de pão francês deitado no X, base reta, pestana aberta em cima. Origem no meio, para rolar."""
    g = np.random.default_rng(semente)
    C, La, Al, curva = .088, .040, .031, g.uniform(-.1, .1)
    V, F, cor = [], [], []
    for i in range(nu + 1):
        u = i / nu * 2 - 1
        t = np.sign(u) * abs(u) ** .86                      # mais anéis nas pontas
        r = max(0., 1 - abs(t) ** 2.7) ** .52
        for j in range(nv):
            a = 2 * math.pi * j / nv
            s, c = math.sin(a), math.cos(a)
            y, z = c * La * r, s * Al * r * (1.12 if s > 0 else .86)
            z = max(z, -.62 * Al * (.35 + .65 * r))                                              # base assentada
            # pestana: um corte torto, com o lábio de um lado levantado
            eixo = math.pi / 2 + .24 * math.sin(t * 2.4 + semente) - .12
            d, dentro = a - eixo, ss(.86, .55, abs(t))
            vale = math.exp(-(d / .30) ** 2) * dentro
            labio = math.exp(-((d - .46) / .17) ** 2) * dentro
            k = 1 - .16 * vale + .17 * labio
            V.append((t * C, (y + curva * .02 * (1 - t * t)) * k, z * k))
            miolo = ss(.35, .85, vale)
            tosta = np.clip(.5 + .55 * s + .25 * abs(t) ** 3 + .35 * labio, 0, 1)
            cor.append((miolo, tosta))
    for i in range(nu):
        for j in range(nv):
            q = (j + 1) % nv
            F.append((i * nv + j, i * nv + q, (i + 1) * nv + q, (i + 1) * nv + j))
    V, cor = np.array(V), np.array(cor)

    def pinta(P):
        # o bmesh solda as pontas: acha a cor do vértice original mais perto
        i = ((P[:, None] - V[None]) ** 2).sum(-1).argmin(1)
        m, t = cor[i].T
        n = ruido(P, 90, semente) * .6 + ruido(P, 260, semente) * .4
        t = np.clip(t + (n - .5) * .5, 0, 1)[:, None]
        crosta = lin('#e6a24a') * (1 - t) + lin('#a65314') * t
        crosta = np.where(P[:, 2:3] < -.016, crosta * .55 + lin('#c98a45') * .45, crosta)
        far = ss(.66, .8, ruido(P, 140, semente + 5))[:, None] * .35 * (P[:, 2:3] > 0)
        c = crosta * (1 - m[:, None]) + lin('#f7dfab') * (.86 + .2 * n[:, None]) * m[:, None]
        return c * (1 - far) + lin('#fff3dc') * far
    return guarda(Peca(nome).poe(V, F, mat='pao', cor=pinta).fecha(ao=.45, alcance=.03))


for i, q in enumerate((3, 8, 14)):
    pao(f'es_pao_{i}', q)
pao('es_pao_longe', 5, 10, 9)

# assadeira: origem no beiço da frente (+Y), por onde ela vira. Fundo rebaixado, borda enrolada, marcas de forno
LX, LY = .46, .53
p = Peca('es_assadeira')


def queimado(P):
    n = ruido(P, 14, 2) * .6 + ruido(P, 46, 3) * .4
    k = (ss(.45, .8, n) * .75 + ss(.12, .24, np.abs(P[:, 0])) * .35).clip(0, 1)[:, None]
    return lin('#cfd4d6') * (1 - k) + lin('#8a6a4c') * k


n = 26
r = np.linspace(0, 1, n + 1)
gx, gy = np.meshgrid(r, r)
gx, gy = gx.ravel(), gy.ravel()
V = np.stack([(gx - .5) * LX, (gy - 1) * LY, .006 + .0012 * np.sin(gx * 21) * np.sin(gy * 17)], 1)
F = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
p.poe(V, F, mat='inox', cor=queimado)
p.poe(V * [1, 1, 0], [f[::-1] for f in F[::n * 5]], mat='inox', cor='#9a9fa2')
p.caixa((0, -LY / 2, .002), (LX, LY, .006), mat='inox', cor='#a9adb0', bisel=.002)
for x in (-LX / 2, LX / 2):
    p.poe([(x - .003, -LY, .0), (x + .003, -LY, 0), (x + .003, -.045, 0), (x - .003, -.045, 0), (x - .003, -LY, .032), (x + .003, -LY, .032), (x + .003, -.075, .032), (x - .003, -.075, .032)],
          [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (0, 4, 7, 3)], mat='inox', cor=queimado)
p.caixa((0, -LY, .016), (LX, .006, .032), mat='inox', cor=queimado, bisel=.002)
arame = [(-LX / 2, -.075, .032), (-LX / 2, -LY + .02, .033), (-LX / 2 + .02, -LY, .033), (LX / 2 - .02, -LY, .033), (LX / 2, -LY + .02, .033), (LX / 2, -.075, .032)]
p.tubo(arame, .0055, 8, mat='inox', cor='#e2e6e8')
p.tubo([(-LX / 2, 0, .004), (LX / 2, 0, .004)], .0055, 8, mat='inox', cor='#eef1f2')
guarda(p.fecha(ao=.4))

# apoio da assadeira: dois braços de ferro com a dobradiça à frente
p = Peca('es_apoio')
for x in (-.17, .17):
    p.caixa((x, -.26, .012), (.026, .46, .024), mat='fosco', cor=ESCURO)
    p.torno([(.017, -.018), (.02, -.014), (.02, .014), (.017, .018)], 16, mat='inox', cor=INOX, em=(x, -.03, .036), gira=(0, math.pi / 2, 0))
p.tubo([(-.2, -.03, .036), (.2, -.03, .036)], .008, 10, mat='inox', cor=INOX)
guarda(p.fecha())

# saquinho de papel: boca aberta em cima, sanfona dos lados, dentes de serra na boca. Origem no fundo
SX, SY, SH = .25, .15, .30


def forma_saco(u, v, cheio=0., fecha=0., dentro=0.):
    """u em volta (0 = meio da frente, +Y), v de baixo para cima"""
    a = u * 2 * math.pi
    c, s = np.cos(a), np.sin(a)
    e = .34                                                  # superelipse: caixa de cantos moles
    x = np.sign(s) * np.abs(s) ** e * SX / 2
    y = np.sign(c) * np.abs(c) ** e * SY / 2
    lado = np.abs(s) ** 6
    x = x * (1 - .10 * lado * np.exp(-((y / (SY * .22)) ** 2)) * ss(0, .25, v))           # sanfona
    y = y * (1 + .05 * np.sin(v * 9 + u * 12)) + .004 * np.sin(v * 23 + x * 60)
    z = v * SH + .0035 * np.sign(np.sin(u * 2 * math.pi * 26)) * (v > .985)
    abre = 1 + .06 * ss(.75, 1, v)
    x, y = x * abre, y * abre
    if cheio:
        b = np.sin(np.clip(v * 1.15, 0, 1) * math.pi) ** .8
        x, y = x * (1 + .13 * b), y * (1 + .42 * b)
        z = z - .012 * ss(.5, 1, v)
    if fecha:
        k = ss(.52, .80, v)
        gira = k * 2.4
        q = 1 - .80 * k + .42 * ss(.86, 1, v)
        x2, y2 = x * q, y * (1 + (.0 if cheio else .1)) * q
        x, y = x2 * np.cos(gira) - y2 * np.sin(gira), x2 * np.sin(gira) + y2 * np.cos(gira)
        z = z - .012 * k
    d = 1 - .018 * dentro
    return x * d, y * d, z + .003 * dentro * (v < .02)


def papel(P):
    n = ruido(P, 55, 9) * .5 + ruido(P, 210, 4) * .5
    return lin('#cf9f68') * (.90 + .2 * n[:, None])


p, nu, nv = Peca('es_saco'), 52, 14
fv = lambda v: v ** .9
p.folha(lambda u, v: forma_saco(u - .5, fv(v)), nu, nv, mat='papel', cor=papel)
nf = (nu + 1) * (nv + 1)
p.folha(lambda u, v: forma_saco(.5 - u, fv(v), dentro=1.), nu, nv, mat='papel', cor=lambda P: papel(P) * .62)
base = 2 * nf
p.poe([(x * .98, y * .98, .002) for x, y in ((-SX / 2, -SY / 2), (SX / 2, -SY / 2), (SX / 2, SY / 2), (-SX / 2, SY / 2))], [(0, 3, 2, 1)], mat='papel', cor=lambda P: papel(P) * .6, uv=[(0, 0)] * 4)
u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1))
u, v = u.ravel(), v.ravel()


def morfa(**k):
    def f(P):
        Q = P.copy()
        Q[:nf] = np.stack(forma_saco(u - .5, fv(v), **k), 1)
        Q[nf:2 * nf] = np.stack(forma_saco(.5 - u, fv(v), dentro=1., **k), 1)
        return Q
    return f


guarda(p.fecha(ao=.35, alcance=.12, morphs={'cheio': morfa(cheio=1.), 'fecha': morfa(fecha=1.)}))
# saquinho pronto, já torcido e barrigudo (instanciado no apoio)
p = Peca('es_saco_pronto')
p.folha(lambda u, v: forma_saco(u - .5, fv(v), 1., 1.), 30, 11, mat='papel', cor=papel)
guarda(p.fecha(ao=.35, alcance=.12))

# tábua do avesso com farinha, e a prateleira das assadeiras de reserva
madeira = lambda c1, c2: lambda P: (lambda k: lin(c1) * (1 - k) + lin(c2) * k)((ruido(P * [3, 38, 38], 1, 3) * .65 + ruido(P * [9, 160, 160], 1, 1) * .35)[:, None])
p = Peca('es_tabua')
p.caixa((0, 0, -.012), (1.12, .30, .024), mat='madeira', cor=madeira('#d9a86a', '#a8703a'), bisel=.006, seg=3)
for x in (-.5, .5):
    p.caixa((x, -.02, -.33), (.03, .22, .62), mat='fosco', cor=ESCURO, bisel=.004)
for z in (-.36, -.60):
    p.caixa((0, -.02, z), (.99, .20, .016), mat='inox', cor=INOX, bisel=.003)


def farinha(P, N, C):
    k = (ss(.42, .75, ruido(P, 13, 6) * .55 + ruido(P, 70, 2) * .45) * (N[:, 2] > .7) * (P[:, 2] > -.03) * ss(.5, .2, np.abs(P[:, 0] + .05)))[:, None] * .8
    return C * (1 - k) + lin('#fff6e6') * k


# grade fina no tampo, para a farinha ter onde aparecer
p.folha(lambda u, v: ((u - .5) * 1.08, (v - .5) * .27, .0006 + 0 * u), 60, 16, mat='madeira', cor=madeira('#d9a86a', '#a8703a'))
guarda(p.fecha(extra=farinha))
# rolo de massa e pegador, pendurados no gesto da Rachel: enchem a tábua
p = Peca('es_rolo')
p.torno([(.0, -.13), (.021, -.13), (.026, -.124), (.027, .124), (.021, .13), (0, .13)], 20, mat='madeira', cor=madeira('#e0b276', '#b07a42'), gira=(0, math.pi / 2, 0))
for q in (-1, 1):
    p.torno([(0, 0), (.009, .001), (.0125, .02), (.012, .05), (.008, .062), (0, .064)], 14, mat='madeira', cor='#b9382f', em=(q * .134, 0, 0), gira=(0, q * math.pi / 2, 0))
guarda(p.fecha())


# ───────── frios ─────────
# fatiador vermelho. Origem no tampo, debaixo do eixo do disco
p = Peca('es_maquina')
p.caixa((-.01, -.04, .045), (.46, .36, .07), mat='laca', cor=VERMELHO, bisel=.024, seg=4)
for x in (-.18, .17):
    for y in (-.17, .10):
        p.torno([(.02, 0), (.024, .003), (.02, .016), (.014, .018)], 14, mat='fosco', cor='#202228', em=(x, y, 0))
# torre do motor atrás do disco
p.caixa((-.12, -.12, .095), (.19, .17, .10), mat='laca', cor=VERMELHO, bisel=.03, seg=4)
p.torno([(.152, 0), (.158, .004), (.158, .03), (.148, .045), (.05, .05), (0, .05)], 48, mat='laca', cor=VERMELHO, em=(0, -.075, .19), gira=(-math.pi / 2, 0, 0))
# trilho do carro
for y in (-.13, -.19):
    p.tubo([(-.25, y, .095), (.25, y, .095)], .007, 10, mat='inox', cor=INOX)
# proteção do disco: meia-lua de inox por baixo e à direita
arco = [(math.cos(a) * .162, .012, .19 + math.sin(a) * .162) for a in np.linspace(math.radians(195), math.radians(345), 26)]
p.tubo(arco, .010, 10, mat='inox', cor='#e4e8ea')
# calha por onde a fatia desce
p.folha(lambda u, v: ((u - .5) * .26 + .02, .02 + v * .115, .085 - .048 * v + .010 * np.cos((u - .5) * 5) - .012), 12, 6, mat='inox', cor='#d6dbdd')
p.folha(lambda u, v: ((.5 - u) * .26 + .02, .02 + v * .115, .083 - .048 * v + .010 * np.cos((u - .5) * 5) - .012), 12, 6, mat='inox', cor='#8a8f92')
# botão de espessura, botão verde e plaquinha
p.torno([(.030, 0), (.033, .003), (.033, .018), (.028, .024), (.0, .025)], 28, mat='fosco', cor='#22242a', em=(-.175, .138, .055), gira=(-math.pi / 2, 0, 0))
p.caixa((-.175, .164, .068), (.004, .004, .018), mat='fosco', cor=CREME, bisel=.001)
p.torno([(.012, 0), (.013, .002), (.012, .009), (0, .011)], 18, mat='laca', cor='#1fae6a', em=(-.115, .138, .05), gira=(-math.pi / 2, 0, 0))
p.caixa((.095, .139, .05), (.13, .004, .032), mat='inox', cor=OURO, bisel=.0015)
guarda(p.fecha())

# disco: origem no centro, eixo Y (de frente para a câmera)
p = Peca('es_lamina')
aneis = [(.0, .010), (.03, .010), (.034, .006), (.085, .005), (.088, .0035), (.128, .0025), (.132, .0008), (.140, .0)]


V, F, N_ = [], [], 72
for q, z in aneis:
    for j in range(N_):
        a = 2 * math.pi * j / N_
        V.append((q * math.cos(a), z, q * math.sin(a)))
for i in range(len(aneis) - 1):
    for j in range(N_):
        k = (j + 1) % N_
        F.append((i * N_ + j, (i + 1) * N_ + j, (i + 1) * N_ + k, i * N_ + k))


def aco(P):
    r_, a = np.hypot(P[:, 0], P[:, 2]), np.arctan2(P[:, 2], P[:, 0])
    risca = np.cos(a) ** 10 + .6 * np.cos(a + 1.1) ** 24
    return lin('#c7ced2') * (.62 + .75 * np.clip(risca, 0, 1) + .05 * np.sin(r_ * 2600))[:, None]


p.poe(V, F, mat='lamina', cor=aco)
for k in range(3):
    a = k * 2.094
    p.torno([(.006, 0), (.007, .002), (0, .003)], 10, mat='inox', cor='#7c8387', em=(math.cos(a) * .058, .0055, math.sin(a) * .058), gira=(-math.pi / 2, 0, 0))
guarda(p.fecha(ao=0))

# carro com pino e punho; a mortadela encosta nele. Origem no eixo da peça
p = Peca('es_carro')
p.caixa((0, -.10, -.165), (.20, .10, .03), mat='inox', cor=INOX, bisel=.008)
p.caixa((.0, -.10, -.108), (.17, .30, .008), mat='inox', cor='#dfe4e6', bisel=.003)
p.caixa((.112, -.13, -.05), (.012, .10, .13), mat='inox', cor=INOX, bisel=.004)
p.tubo([(.112, -.10, .01), (.125, -.095, .03), (.135, -.08, .035)], .008, 10, mat='inox', cor=INOX)
p.torno([(0, 0), (.014, .002), (.019, .02), (.017, .06), (.020, .078), (.012, .09), (0, .092)], 18, mat='laca', cor='#1b1c20', em=(.128, -.082, .035), gira=(0, math.pi / 2, .12))
guarda(p.fecha())

# mortadela: eixo Y, face do corte em y = 0 (para a câmera), comprimento 1 para escalar. O corte é pintado pelo jogo (mat_corte)
MR = .098
p = Peca('es_mortadela')


def casca(P):
    a = np.arctan2(P[:, 2], P[:, 0])
    n = ruido(P * [1, .4, 1], 30, 4)[:, None]
    return (lin('#b3243a') * (1 - n * .35) + lin('#7d1426') * n * .35)


V, F, nv_, na = [], [], 14, 44
for i in range(nv_ + 1):
    y = -i / nv_
    r_ = MR * (1 if i < nv_ - 1 else .80 if i == nv_ - 1 else .3)
    for j in range(na):
        a = 2 * math.pi * j / na
        malha = 1 + .012 * abs(math.sin(a * 11 / 2 + i * .9)) if i < nv_ else 1
        V.append((r_ * malha * math.cos(a), y, r_ * malha * math.sin(a)))
for i in range(nv_):
    for j in range(na):
        k = (j + 1) % na
        F.append((i * na + j, i * na + k, (i + 1) * na + k, (i + 1) * na + j))
F.append(tuple(nv_ * na + j for j in range(na)))
p.poe(V, F, mat='laca', cor=casca)
rr = np.linspace(0, 1, 5)
V, U, F = [], [], []
for q in rr:
    for j in range(na):
        a = 2 * math.pi * j / na
        V.append((q * MR * math.cos(a), .0005, q * MR * math.sin(a)))
        U.append((.5 + .5 * q * math.cos(a), .5 + .5 * q * math.sin(a)))
for i in range(4):
    for j in range(na):
        k = (j + 1) % na
        F.append((i * na + j, (i + 1) * na + j, (i + 1) * na + k, i * na + k))
p.poe(V, F, mat='corte', cor='#ffffff', uv=U)
guarda(p.fecha(ao=0))
# corda da mortadela pendurada
p = Peca('es_barbante')
p.tubo([(0, 0, .0), (.004, 0, .03), (-.004, 0, .06), (0, 0, .09)], .0035, 6, mat='fosco', cor='#e8dcc0')
guarda(p.fecha(ao=0))

# fatia: origem no centro, deitada, com ondas de pano
p = Peca('es_fatia')
V, U, F = [], [], []
na = 30
for q in (0, .45, .8, 1):
    for j in range(na):
        a = 2 * math.pi * j / na
        onda = .0045 * q * q * math.sin(a * 3 + .6) + .0025 * q * math.sin(a * 5)
        V.append((q * MR * .94 * math.cos(a), q * MR * .94 * math.sin(a), onda))
        U.append((.5 + .5 * q * math.cos(a), .5 + .5 * q * math.sin(a)))
for i in range(3):
    for j in range(na):
        k = (j + 1) % na
        F.append((i * na + j, (i + 1) * na + j, (i + 1) * na + k, i * na + k))
p.poe(V, F, mat='corte', cor='#ffffff', uv=U)
guarda(p.fecha(ao=0))

# balança de ponteiro: prato na frente, mostrador atrás. Origem no tampo
p = Peca('es_balanca')
p.caixa((0, 0, .035), (.27, .24, .06), mat='laca', cor=VERMELHO, bisel=.018, seg=4)
p.torno([(.03, 0), (.026, .03), (.03, .05)], 20, mat='inox', cor=INOX, em=(0, .02, .06))
p.torno([(.0, 0), (.125, .0), (.140, .012), (.143, .013), (.140, .015), (.124, .004), (0, .004)], 48, mat='inox', cor='#dfe4e6', em=(0, .02, .108))
p.caixa((0, -.09, .13), (.09, .05, .16), mat='laca', cor=VERMELHO, bisel=.02, seg=4)
p.torno([(.150, 0), (.156, .006), (.156, .05), (.150, .058), (.138, .060), (.138, .052)], 56, mat='laca', cor=VERMELHO, em=(0, -.115, .325), gira=(-math.pi / 2, 0, 0))
p.torno([(.142, 0), (.147, .004), (.142, .008), (.138, .004)], 56, mat='inox', cor='#eef1f2', em=(0, -.059, .325), gira=(-math.pi / 2, 0, 0))
guarda(p.fecha())
p = Peca('es_mostrador')                                                         # disco com UV para o jogo pintar
p.folha(lambda u, v: (.139 * v * np.sin(-u * 2 * math.pi), 0 * u, .139 * v * np.cos(u * 2 * math.pi)), 40, 2, mat='mostrador', cor='#ffffff')
me = p.pedacos[0][0]
co = np.array([w.co for w in me.vertices])
i = np.zeros(len(me.loops), int)
me.loops.foreach_get('vertex_index', i)
me.uv_layers[0].data.foreach_set('uv', np.stack([.5 - co[i, 0] / .278, .5 + co[i, 2] / .278], 1).astype('f').ravel())   # de costas para a rua: a direita da câmera é o X pequeno
guarda(p.fecha(ao=0))
p = Peca('es_ponteiro')
p.poe([(-.005, 0, -.03), (.005, 0, -.03), (.0016, 0, .112), (-.0016, 0, .112), (-.005, .003, -.03), (.005, .003, -.03), (.0016, .003, .112), (-.0016, .003, .112)],
      [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], mat='fosco', cor='#17171d', liso=False)
p.torno([(.013, 0), (.014, .002), (.012, .007), (0, .009)], 20, mat='inox', cor=OURO, gira=(-math.pi / 2, 0, 0))
guarda(p.fecha(ao=0))


# papel dos frios: folha com dobra em envelope
def folha_papel(u, v, dobra=0.):
    x, y = (u - .5) * .27, (v - .5) * .22
    z = .003 + .010 * (np.abs(u - .5) * 2) ** 4 + .006 * (np.abs(v - .5) * 2) ** 6 + .002 * np.sin(u * 9 + v * 5)
    if dobra:
        xx, yy = np.clip(np.abs(x), 0, None), np.abs(y)
        dx, dy = np.maximum(0, xx - .078), np.maximum(0, yy - .062)
        x2 = np.sign(x) * np.where(xx > .078, .080 - dx * 1.05, xx)
        y2 = np.sign(y) * np.where(yy > .062, .064 - dy * 1.0, yy)
        z = .003 + np.where(xx > .078, .042 + .004 * (y > 0), 0) + np.where(yy > .062, .046 + .003 * (x > 0), 0) + .004 * np.sin(u * 14) * (dx + dy > 0)
        z = np.minimum(z, .058)
        x, y = x2, y2
    return x, y, z


p = Peca('es_papel')
nu, nv = 26, 24
p.folha(lambda u, v: folha_papel(u, v), nu, nv, mat='papel', cor=lambda P: lin('#f4ead6') * (.92 + .12 * ruido(P, 60, 2)[:, None]))
u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1))
u, v = u.ravel(), v.ravel()
guarda(p.fecha(ao=0, morphs={'dobra': lambda P: np.stack(folha_papel(u, v, 1.), 1)}))


# ───────── caixas ─────────  frente = -Y (rua); a câmera olha do lado da rua para dentro
p = Peca('es_esteira')                                                          # moldura; a borracha anda por textura
LE, CE = .46, 1.30
for x in (-LE / 2, LE / 2):
    p.caixa((x, 0, .022), (.026, CE, .05), mat='inox', cor=INOX, bisel=.007)
for y in (-CE / 2, CE / 2):
    p.torno([(.018, -LE / 2 + .01), (.02, -LE / 2 + .014), (.02, LE / 2 - .014), (.018, LE / 2 - .01)], 18, mat='inox', cor='#8d9396', em=(0, y, .018), gira=(0, math.pi / 2, 0))
guarda(p.fecha())
p = Peca('es_borracha')
p.folha(lambda u, v: ((u - .5) * (LE - .03), (v - .5) * CE, .034 + 0 * u), 4, 12, mat='borracha', cor='#ffffff')
guarda(p.fecha(ao=0))

# leitor: chapa de inox com vidro e cruz de luz (a luz é do jogo)
p = Peca('es_leitor')
p.caixa((0, 0, .010), (.46, .34, .022), mat='inox', cor='#d9dee0', bisel=.006, seg=3)
p.caixa((0, 0, .0215), (.23, .19, .004), mat='vidro_leitor', cor='#241015', bisel=.0015)
guarda(p.fecha())

# visor do caixa: painel inclinado preso na ponta do balcão, de frente para a rua. Origem no meio do painel
p, a = Peca('es_visor'), -.42
p.caixa((0, 0, 0), (.44, .035, .165), mat='fosco', cor='#24262c', bisel=.014, seg=4, gira=(a, 0, 0))
p.caixa((0, .045, -.02), (.16, .07, .05), mat='inox', cor=INOX, bisel=.006)
guarda(p.fecha())
p = Peca('es_visor_tela')
p.folha(lambda u, v: ((u - .5) * .405, -.0185 * math.cos(a) - (v - .5) * .132 * math.sin(a), -.0185 * math.sin(a) + (v - .5) * .132 * math.cos(a)), 1, 1, mat='tela', cor='#ffffff')
guarda(p.fecha(ao=0))

# gaveta do troco: três vãos de nota ao fundo e três cubas de moeda à frente. Origem no meio do fundo
GX, GY = .50, .36
p = Peca('es_gaveta')
p.caixa((0, 0, .006), (GX, GY, .012), mat='fosco', cor='#2b2d34', bisel=.003)
p.caixa((0, -GY / 2, .035), (GX + .02, .022, .078), mat='inox', cor='#dfe4e6', bisel=.006)
p.caixa((0, GY / 2, .03), (GX, .012, .06), mat='fosco', cor=ESCURO, bisel=.003)
for x in (-GX / 2, GX / 2):
    p.caixa((x, 0, .03), (.014, GY, .06), mat='fosco', cor=ESCURO, bisel=.003)
for x in (-GX / 6, GX / 6):
    p.caixa((x, 0, .027), (.010, GY - .02, .045), mat='fosco', cor='#4a4d57', bisel=.003)
p.caixa((0, -.022, .027), (GX - .02, .010, .045), mat='fosco', cor='#4a4d57', bisel=.003)
for k in (-1, 0, 1):
    p.folha(lambda u, v, k=k: (k * GX / 3 + (u - .5) * .146, -.103 + (v - .5) * .135, .046 - .032 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 4)), 10, 8, mat='fosco', cor='#3a3d46')
p.torno([(.013, 0), (.014, .003), (.010, .006), (0, .006)], 18, mat='inox', cor=OURO, em=(0, -GY / 2 - .012, .04), gira=(math.pi / 2, 0, 0))
guarda(p.fecha())


# moeda de raio 1 e altura .16 (o jogo escala e pinta); nota de 1 x .46
p = Peca('es_moeda')
n = 40
prof = [(0, .06), (.76, .06), (.80, .08), (.94, .08), (1, .05), (1, -.05), (.94, -.08), (0, -.08)]
V, F, U = [], [], []
for q, z in prof:
    for j in range(n):
        a = 2 * math.pi * j / n
        V.append((q * math.cos(a), q * math.sin(a), z))
        U.append((.5 + .5 * q * math.cos(a), .5 + .5 * q * math.sin(a)))
for i in range(len(prof) - 1):
    for j in range(n):
        k = (j + 1) % n
        F.append((i * n + j, (i + 1) * n + j, (i + 1) * n + k, i * n + k))
p.poe(V, F, mat='moeda', cor='#ffffff', uv=U)
guarda(p.fecha(ao=0))
p = Peca('es_nota')
p.folha(lambda u, v: (u - .5, (v - .5) * .46, .035 * np.sin((u + .12) * 5.2) * .6 + .02 * v * u), 12, 3, mat='nota', cor='#ffffff')
guarda(p.fecha(ao=0))

# pote de balas: corpo de vidro à parte, balas soltas para instanciar
p = Peca('es_pote_vidro')
p.torno([(.052, 0), (.062, .004), (.066, .02), (.066, .105), (.056, .122), (.054, .13)], 32, mat='vidro', cor='#ffffff')
guarda(p.fecha(ao=0))
p = Peca('es_pote_tampa')
p.torno([(.058, 0), (.060, .003), (.060, .020), (.054, .028), (.016, .031), (.012, .036), (.018, .044), (.014, .055), (0, .057)], 32, mat='laca', cor=VERMELHO, em=(0, 0, .128))
guarda(p.fecha())
p = Peca('es_bala')
p.torno([(0, -.011), (.008, -.009), (.0125, 0), (.008, .009), (0, .011)], 12, mat='laca', cor='#ffffff', gira=(0, math.pi / 2, 0))
for q in (-1, 1):
    V = [(q * .010, 0, 0)] + [(q * .024, .011 * math.cos(a), .011 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 9)[:-1]]
    p.poe(V, [(0, 1 + j, 1 + (j + 1) % 8) for j in range(8)] + [tuple(range(8, 0, -1))], mat='laca', cor='#ffffff')
guarda(p.fecha(ao=0))

# sacola da loja, de pé e aberta, com alças. Origem no fundo
AX, AY, AH = .30, .17, .30


def sacola(u, v, d=0.):
    a = u * 2 * math.pi
    c, s = np.cos(a), np.sin(a)
    x, y = np.sign(s) * np.abs(s) ** .45 * AX / 2, np.sign(c) * np.abs(c) ** .45 * AY / 2
    k = 1 + .07 * np.sin(v * math.pi) + .012 * np.sin(u * 40 + v * 6) - .05 * v
    return x * k * (1 - .015 * d), y * k * (1 - .015 * d), v * AH + .006 * np.sin(u * 25) * v


p = Peca('es_sacola')
p.folha(lambda u, v: sacola(u - .5, v), 40, 8, mat='sacola', cor=lambda P: lin('#fff3d6') * (.93 + .1 * ruido(P, 30, 7)[:, None]))
p.folha(lambda u, v: sacola(.5 - u, v, 1.), 40, 8, mat='sacola', cor='#cdbd97')
for y in (-AY / 2 * .92, AY / 2 * .92):
    alca = [(math.cos(a) * .062, y * (1 - .25 * math.sin(a)), AH - .005 + math.sin(a) * .10) for a in np.linspace(math.pi, 0, 15)]
    p.tubo(alca, .0065, 8, mat='fosco', cor=VERMELHO)
guarda(p.fecha(ao=.3, alcance=.1))

# impressora do cupom; a fita de papel é do jogo
p = Peca('es_impressora')
p.caixa((0, 0, .055), (.15, .16, .11), mat='fosco', cor='#2b2d34', bisel=.018, seg=4)
p.caixa((0, -.02, .111), (.10, .010, .004), mat='fosco', cor='#0f1013', bisel=.001)
p.torno([(.006, 0), (.007, .002), (0, .003)], 12, mat='laca', cor='#1fae6a', em=(.05, -.079, .075), gira=(math.pi / 2, 0, 0))
guarda(p.fecha())

bruto = exporta.malhas('postos', 'postos.glb', OBJ)
tri = {o.name: sum(len(f.vertices) - 2 for f in o.data.polygons) for o in OBJ}
print('triângulos', sum(tri.values()), tri)
if '--publica' in sys.argv:
    sys.exit(0 if exporta.publica(bruto, 'postos/postos.glb') else 1)
