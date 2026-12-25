"""Rua e fachada (rua.glb) e a festa do cofrinho (festa.glb). A luz da rua vem do atlas 'rua' (camadas A e B próprias)."""
import math
import numpy as np
from malha import Obra, A, uni
from texturas import mistura
from loja import papel, inox, tinta as tinta_, planta, engradado, papelao, VER, OURO, CREME, INOX, PI

# código de aceso: 40 letreiro, 41 poste, 42 vitrines dos vizinhos, 24 a 28 lampadinhas da festa
LETREIRO, POSTE, VIZINHO, FESTA = 40, 41, 42, 24
CASAS = '#C98F72', '#D9B98A', '#8FA69A'
def tinta(p, cor, rug=.8, metal=0, reg='branco', **k): return p.pinta(**{**dict(mat='rua', cor=cor, rug=rug, metal=metal, reg=reg, aceso=0, dens=1., esc=None), **k})
def cartaz(p, f, d, a0, a1, b0, b1, reg, rug=.75, **k): papel(p, f, d, a0, a1, b0, b1, reg, rug, **{**dict(mat='rua'), **k})
def reboco(p, cor, **k): return tinta(p, cor, .9, 0, 'reboco', **{**dict(esc=(3., 3.)), **k})

def janela_viz(p, x, y, w, h, z, cor='#f2ead8', acesa=True, vidro='#8fb4c4', f='Z'):
    """janela de casa, de frente para a loja (olha para +z)"""
    s = 1 if f == 'Z' else -1; k = lambda a, b: (min(z + s * a, z + s * b), max(z + s * a, z + s * b))
    tinta(p, cor, .6); p.caixa(x - w / 2 - .06, x + w / 2 + .06, y - .06, y, *k(0, .09), ch=.008, faces='xXYyzZ'); p.caixa(x - w / 2 - .05, x + w / 2 + .05, y + h, y + h + .05, *k(0, .05), ch=.006, faces='xXYyzZ'); [p.caixa(*q, y, y + h, *k(0, .04), ch=.006, faces='xXzZ') for q in ((x - w / 2 - .05, x - w / 2), (x + w / 2, x + w / 2 + .05), (x - .015, x + .015))]
    p.face(f, z + s * .012, x - w / 2, x + w / 2, y, y + h, cor=vidro, rug=.12, aceso=VIZINHO if acesa else 0, dens=.7)

def telhado(p, x0, x1, z0, z1, y, sobe=.9):
    tinta(p, '#ffffff', .85, 0, 'telha', dens=.6); P = np.array([(x0, y, z1), (x1, y, z1), (x1, y + sobe, z0), (x0, y + sobe, z0)]); n = uni(A(0, z1 - z0, sobe)); r = max(1, round((x1 - x0) / 3))
    for i in range(r): a, b = x0 + (x1 - x0) * i / r, x0 + (x1 - x0) * (i + 1) / r; Q = P.copy(); Q[[0, 3], 0] = a; Q[[1, 2], 0] = b; p.bruta(Q, [n] * 4, [(0, 1), (1, 1), (1, 0), (0, 0)], Q[:, [0, 2]], [(0, 1, 2), (0, 2, 3)])
    tinta(p, '#8a4a30', .8); p.caixa(x0, x1, y - .08, y + .02, z1 - .02, z1 + .05, ch=.01, faces='xXYyZ', dens=.5)

def rua(o):
    c = o.no('es_calcada'); c.pinta(mat='calcada', rug=.8, dens=1.4); c.face('Y', -.005, -8, 17, -1.42, 0, nu=8); c.pinta(dens=.35); c.face('Y', .10, -12, 21, -9, -7.55, nu=6)
    r = o.no('es_asfalto'); r.pinta(mat='asfalto', rug=.9, dens=.45); r.face('Y', -.13, -14, 23, -7.4, -1.55, nu=6, nv=2)
    q = o.no('es_rua'); reboco(q, '#b9b7ae'); q.caixa(-8, 17, -.14, -.005, -1.56, -1.42, ch=.02, faces='zY', dens=.8); q.caixa(-12, 21, -.14, .10, -7.56, -7.40, ch=.02, faces='ZYz', dens=.4)
    tinta(q, '#e8e4d6', .8, 0, 'faixa', dens=.3); [q.face('Y', -.128, x, x + 1.5, -4.55, -4.42) for x in np.arange(-10, 20, 3.4)]; [q.face('Y', -.127, 9.6 + i * .62, 9.98 + i * .62, -7.2, -1.75) for i in range(6)]
    tinta(q, '#6d6f70', .6); tampa_bueiro(q)
    predio(o); vizinhos(o); fachada(o); calcada(o)

def tampa_bueiro(q):
    with q.em(1.2, -.125, -3.2): q.torno([(.34, -.004), (.32, .002), (0, .002)], 20, cor='#6d6f70'); [q.caixa(-.24, .24, .002, .006, -.2 + i * .1 - .02, -.2 + i * .1 + .02, ch=0, faces='xXYzZ', cor='#585a5c') for i in range(5)]

def predio(o):
    """o prédio dos 16 fregueses, de frente para a porta da loja"""
    p = o.no('es_predio'); X0, X1, z = 1.55, 7.45, -9.0; reboco(p, CASAS[0], dens=.9); colW, h = 5 / 8, 2.1 / 2
    # parede em volta das janelas: faixas horizontais e pilares, para cada janela ter vão de verdade
    p.face('Z', z, X0, X1, 2.9 - .10, 4.0); p.face('Z', z, X0, X1, .10, .8 + .14); p.face('Z', z, X0, X1, 1.85 - .11, 1.85 + .13)
    xs = [2 + i * colW for i in range(9)]; bor = [X0] + [v for i in range(8) for v in (xs[i] + .085, xs[i + 1] - .085)] + [X1]
    for y0, y1 in ((.94, 1.74), (1.98, 2.80)):
        for i in range(0, len(bor), 2): p.face('Z', z, bor[i], bor[i + 1], y0, y1)
        tinta(p, '#f3e9d6', .7)
        for i in range(8):
            a, b = xs[i] + .085, xs[i + 1] - .085; n = (i + 1) + (8 if y0 < 1 else 0)
            p.face('X', a, y0, y1, z - .10, z, dens=.6); p.face('x', b, y0, y1, z - .10, z, dens=.6); p.face('y', y1, a, b, z - .10, z, dens=.6); p.caixa(a - .045, b + .045, y0 - .035, y0 + .008, z - .10, z + .06, ch=.008, faces='xXYyZ'); p.caixa(a - .03, b + .03, y1, y1 + .03, z, z + .025, ch=.005, faces='xXYyZ'); [p.caixa(*u, y0, y1, z, z + .02, ch=.004, faces='xXZ') for u in ((a - .03, a), (b, b + .03))]
            jn = o.no(f'jn_{n}', luz=False); jn.pinta(mat='rua', cor='#ffffff', rug=.4, aceso=7 + n, reg=f'jn{n}'); jn.face('Z', z - .095, a, b, y0, y1)
            # cortininhas de verdade, uma de cada lado, e a floreira
            tinta(p, ('#fff3dc', '#ffd9d9', '#d9ecff', '#e6f3d6')[(i * 3 + n) % 4], .9, 0, 'cortina', dens=.5); w = (b - a) * .17; p.face('Z', z - .05, a, a + w, y0 + .02, y1); p.face('Z', z - .05, b - w, b, y0 + .02, y1)
            tinta(p, '#f3e9d6', .7)
            if (i * 5 + n) % 3 == 0: floreira(p, (a + b) / 2, y0 + .008, z + .055, .34, n)
        reboco(p, CASAS[0], dens=.9)
    tinta(p, '#f3e9d6', .7); p.caixa(X0 - .05, X1 + .05, 1.835, 1.865, z, z + .03, ch=.008, faces='xXYyZ') ; p.caixa(X0 - .08, X1 + .08, 3.92, 4.06, z - .1, z + .10, ch=.02, faces='xXYyZ'); p.caixa(X0 - .04, X1 + .04, .10, .42, z, z + .04, ch=.01, faces='xXYZ', cor='#9b5f49')
    p.caixa(X0 - .02, X0 + .16, .42, 3.92, z, z + .035, ch=.01, faces='xXZ'); p.caixa(X1 - .16, X1 + .02, .42, 3.92, z, z + .035, ch=.01, faces='xXZ'); tinta(p, '#8f979c', .5, .5); p.tubo([(X1 + .10, .1, z + .05), (X1 + .10, 3.95, z + .05)], .04, 6, dens=.5)
    with p.em(4.5, 3.36, z + .012, PI): p.texto('VILA AURORA', .24, .03, 2, .006, cor='#fff3dc', cor2='#b98a6c', rug=.6, mat='rua', reg='branco', dens=.5)
    # caixa d'água azul, antena, varal no telhado e o gato do muro
    tinta(p, '#2f7fd0', .4); 
    with p.em(6.3, 4.06, z - .9): p.torno([(.52, 0), (.60, .62), (.63, .64), (.60, .70), (.2, .82), (0, .84)], 18, dens=.6)
    tinta(p, '#8f979c', .4, .6); p.tubo([(2.5, 4.0, z - .4), (2.5, 5.3, z - .4)], .015, 5, dens=.4); [p.tubo([(2.5 - w, y, z - .4), (2.5 + w, y, z - .4)], .008, 4, dens=.4) for y, w in ((5.25, .30), (5.12, .36), (4.99, .42))]
    tinta(p, '#f0ece2', .8); p.tubo([(3.2, 4.85, z - .5), (4.4, 4.80, z - .5), (5.5, 4.86, z - .5)], .006, 4, dens=.3); [p.tubo([(x, 4.0, z - .5), (x, 4.9, z - .5)], .018, 5, dens=.4, cor='#7a5a3a') for x in (3.2, 5.5)]
    for x, w, h_, c in ((3.45, .30, .42, '#ff7a5a'), (3.85, .34, .30, '#ffffff'), (4.3, .22, .46, '#3f8fd0'), (4.62, .30, .40, '#ffd23a'), (5.05, .36, .34, '#f58ac0')): p.caixa(x, x + w, 4.83 - h_, 4.83, z - .505, z - .495, ch=.002, faces='zZxXy', cor=c, dens=.5)

def floreira(p, x, y, z, w, s):
    r = np.random.default_rng(s); tinta(p, '#b5532e', .8); p.caixa(x - w / 2, x + w / 2, y, y + .09, z - .05, z + .05, ch=.008, faces='xXYZ', dens=.6)
    for i in range(9): c = ('#ff5f7a', '#ffd23a', '#ff9fc4', '#ffffff')[(i + s) % 4]; p.M.append(p.M[-1] @ np.array([[1, 0, 0, x + r.uniform(-w * .42, w * .42)], [0, 1, 0, y + .12 + r.uniform(-.01, .05)], [0, 0, 1, z + r.uniform(-.03, .05)], [0, 0, 0, 1.]])); p.bola(.028, lados=5, aneis=3, cor=c if i % 2 else '#4f9a4a', reg='branco', dens=.4); p.M.pop()

def vizinhos(o):
    p = o.no('es_vizinhos'); z = -9.0
    def casa(x0, x1, h, cor, barra): reboco(p, cor, dens=.55); p.face('Z', z, x0, x1, .1, h); p.face('X', x1, .1, h, z - 4, z); p.face('x', x0, .1, h, z - 4, z); tinta(p, barra, .8, dens=.5); p.caixa(x0, x1, .1, .55, z, z + .03, ch=.008, faces='xXYZ')
    casa(-4.9, 1.35, 3.0, CASAS[1], '#a87a44'); telhado(p, -5.2, 1.5, z - 3, z + .35, 3.0, 1.1); casa(7.65, 13.6, 3.3, CASAS[2], '#5f776b'); tinta(p, '#f0ece2', .7, dens=.5); p.caixa(7.6, 13.7, 3.3, 3.45, z - .2, z + .08, ch=.02, faces='xXYyZ')
    # bar do Zeca
    tinta(p, '#2b2d33', .6, dens=.6); p.face('Z', z + .004, -.9, .75, .1, 2.35, aceso=0, cor='#3a2a20'); p.face('Z', z + .006, -.8, .65, .95, 2.2, cor='#ffcf8a', aceso=VIZINHO); [p.caixa(a, a + .05, .1, 2.35, z, z + .06, ch=.006, faces='xXZ', cor='#0E7A5F') for a in (-.95, -.12, .72)]; p.caixa(-.95, .77, 2.35, 2.42, z, z + .07, ch=.006, faces='xXYyZ', cor='#0E7A5F'); tinta(p, '#ffffff', .8); p.caixa(-1.05, .87, 2.50, 2.92, z, z + .07, ch=.01, faces='xXYyZ', regs=dict(Z='bar'), dens=.6)
    for x in (-.55, .35): mesinha(p, x, .10, z + .75, '#ffd23a')
    janela_viz(p, -3.7, 1.25, .85, 1.0, z); janela_viz(p, -2.3, 1.25, .85, 1.0, z); cartaz(p, 'Z', z + .02, -1.62, -1.10, .10, 1.95, 'porta_a', .6, dens=.6)
    # salão da Dalva
    tinta(p, '#ffffff', .8); p.caixa(9.1, 11.4, 2.42, 2.90, z, z + .07, ch=.01, faces='xXYyZ', regs=dict(Z='salao'), dens=.6); tinta(p, '#c8507a', .6, dens=.6); p.caixa(9.0, 11.5, .55, .68, z, z + .10, ch=.01, faces='xXYZ'); p.face('Z', z + .006, 9.2, 10.55, .68, 2.2, cor='#ffd9e6', aceso=VIZINHO); [p.caixa(a, a + .05, .68, 2.25, z, z + .05, ch=.006, faces='xXZ') for a in (9.15, 9.85, 10.55)]; cartaz(p, 'Z', z + .02, 10.7, 11.35, .10, 2.1, 'porta_b', .6, dens=.6); janela_viz(p, 12.6, 1.25, .85, 1.05, z); janela_viz(p, 8.35, 1.25, .8, 1.05, z)
    for i in range(12): a = 9.0 + i * .21; Q = np.array([(a, 2.40, z + .02), (a + .21, 2.40, z + .02), (a + .21, 2.18, z + .62), (a, 2.18, z + .62)]); tinta(p, '#ff9fc0' if i % 2 else '#ffffff', .85, dens=.5); n = uni(A(0, 1, .4)); p.bruta(Q, [n] * 4, [(0, 0), (1, 0), (1, 1), (0, 1)], Q[:, [0, 2]], [(0, 1, 2), (0, 2, 3)]); p.bruta(Q, [-n] * 4, [(0, 0), (1, 0), (1, 1), (0, 1)], Q[:, [0, 2]], [(0, 1, 2), (0, 2, 3)])
    # muros das pontas e fundo de quarteirão, para nunca aparecer o fim do mundo
    casa(-12, -5.1, 3.4, '#b7a7c4', '#7f7090'); telhado(p, -12.2, -5.0, z - 3, z + .3, 3.4, 1.0); [janela_viz(p, x, 1.3, .9, 1.05, z) for x in (-10.6, -8.8, -6.6)]; casa(13.8, 21, 2.7, '#d8a24c', '#a06c22'); telhado(p, 13.6, 21.2, z - 3, z + .35, 2.7, 1.0); [janela_viz(p, x, 1.2, .9, 1.0, z) for x in (15.2, 17.4, 19.5)]
    for x, w, h, c in ((-9.5, 6, 6.5, '#9fb0bb'), (-2.6, 4.4, 7.6, '#b9a79a'), (9.7, 5, 8.6, '#a9b8b0'), (16.5, 6, 6.8, '#b6a6b4')):
        reboco(p, c, dens=.2); p.face('Z', -16, x - w / 2, x + w / 2, 2, h); tinta(p, '#ffe9b8', .5, dens=.25)
        for i in range(int(w / .9)):
            for j in range(int((h - 3.6) / 1.1)): X = x - w / 2 + .55 + i * .9; Y = 3.7 + j * 1.1; p.face('Z', -15.98, X - .2, X + .2, Y, Y + .55, cor='#ffd98a' if (i * 7 + j * 5 + int(x)) % 4 == 0 else '#6f8593', aceso=VIZINHO if (i * 7 + j * 5 + int(x)) % 4 == 0 else 0)
    # árvores, poste, fios
    t = o.no('es_arvores')
    for x, zz, s in ((-2.9, -7.95, 1.), (8.35, -7.95, 1.12), (14.4, -7.95, .9)): arvore(t, x, .1, zz, s)
    f = o.no('es_poste'); tinta(f, '#a9a69c', .8, dens=.5); f.tubo([(-1.35, -.13, -1.25), (-1.35, 6.2, -1.25)], [.13, .09], 9); f.caixa(-2.0, -.7, 5.6, 5.7, -1.30, -1.20, ch=.01, dens=.3, cor='#6b4a30'); tinta(f, '#5a5f66', .5, dens=.4); f.tubo([(-1.35, 4.7, -1.25), (-1.2, 5.0, -1.9), (-1.1, 5.05, -2.5)], .035, 6); f.caixa(-1.24, -.96, 4.98, 5.08, -2.95, -2.45, ch=.02); f.face('y', 4.975, -1.2, -1.0, -2.9, -2.5, aceso=POSTE, cor='#fff0c8')
    for k, (x, y) in enumerate(((-1.9, 5.75), (-1.35, 5.75), (-.8, 5.75), (-1.35, 5.2))): xs = np.linspace(0, 1, 9); f.tubo([(x + (18 + k) * t_, y - .9 * 4 * t_ * (1 - t_) * .55, -1.25 - .2 * k * t_) for t_ in xs], .010, 3, cor='#25262b', dens=.15); f.tubo([(x - 12 * t_, y - .7 * 4 * t_ * (1 - t_) * .5, -1.25) for t_ in xs], .010, 3, cor='#25262b', dens=.15)
    for j in range(4): a = np.linspace(0, 2 * PI, 11); f.tubo(np.stack([-1.35 + np.cos(a) * (.2 + .03 * j), 5.05 + j * .05 + np.sin(a * 2 + j) * .06, -1.25 + np.sin(a) * .2], 1), .009, 3, cor='#25262b', dens=.2)  # o ninho de fio que todo poste tem

def mesinha(p, x, y, z, cor):
    with p.em(x, y, z): tinta(p, cor, .4, dens=.5); p.caixa(-.3, .3, .68, .71, -.3, .3, ch=.012, faces='xXYyzZ'); [p.tubo([(sx * .25, 0, sz * .25), (-sx * .2, .68, sz * .25)], .014, 4, cor='#8f979c') for sx in (-1, 1) for sz in (-1, 1)]; [assento(p, s * .55, cor) for s in (-1, 1)]
def assento(p, x, cor):
    p.caixa(x - .17, x + .17, .40, .425, -.17, .17, ch=.01, cor=cor); s = 1 if x > 0 else -1; p.caixa(x + s * .15, x + s * .175, .60, .82, -.17, .17, ch=.008, cor=cor, faces='xXYyzZ'); [p.tubo([(x + a * .15, 0, b * .15), (x + a * .15, .40 if a != s else .80, b * .15)], .011, 4, cor='#8f979c') for a in (-1, 1) for b in (-1, 1)]

def arvore(t, x, y, z, s):
    r = np.random.default_rng(int(abs(x) * 10))
    with t.em(x, y, z, x, esc=s):
        tinta(t, '#8a5f3c', .9, 0, 'madeira', dens=.5); t.tubo([(0, 0, 0), (.04, .8, .02), (-.03, 1.7, 0), (.02, 2.3, 0)], [.13, .10, .085, .06], 8); t.tubo([(-.02, 1.6, 0), (.45, 2.2, .1)], [.05, .03], 5); t.tubo([(-.02, 1.7, 0), (-.42, 2.3, -.05)], [.05, .03], 5); tinta(t, '#8d8b80', .9, dens=.4); t.torno([(.42, 0), (.42, .06), (.34, .06), (.34, .02)], 14)
        for i in range(8):
            a = i * 2.4; d = .62 if i else 0; tinta(t, ('#ffffff', '#e8ffd0', '#d6f0c4')[i % 3], .9, 0, 'folha', dens=.35); t.M.append(t.M[-1] @ np.array([[1, 0, 0, math.cos(a) * d], [0, 1, 0, 2.65 + .30 * ((i * 5) % 4 - 1)], [0, 0, 1, math.sin(a) * d], [0, 0, 0, 1.]])); t.bola(r.uniform(.46, .64), (1, .82, 1), 11, 7); t.M.pop()

def fachada(o):
    """a frente do Mix vista da calçada: pilares, verga vermelha, letras de verdade, caixa da porta de aço"""
    p = o.no('es_fachada'); reboco(p, '#e9e2d2', dens=.9); p.caixa(-.42, 0, 0, 4.5, -.10, .14, ch=.012, faces='xXzY'); p.caixa(9, 9.42, 0, 4.5, -.10, .14, ch=.012, faces='xXzY'); tinta(p, '#a6202c', .6); p.caixa(-.43, .0, 0, .75, -.115, -.10, ch=.006, faces='xXzY'); p.caixa(9, 9.43, 0, .75, -.115, -.10, ch=.006, faces='xXzY')
    a = o.no('es_verga'); reboco(a, '#e9e2d2', dens=.8); a.face('z', -.02, 0, 9, 3.28, 4.5, nu=2); a.face('y', 3.28, 0, 9, -.02, .14); a.face('Z', .14, 0, 9, 3.28, 4.5, cor='#d9d3c6'); tinta(a, '#c81a2c', .38, dens=1.1); a.caixa(.12, 8.88, 3.36, 4.20, -.14, -.02, ch=.02, faces='xXYyz'); tinta(a, OURO, .35); [a.caixa(.12, 8.88, y, y + .035, -.155, -.14, ch=.004, faces='Yyz', dens=.4) for y in (3.385, 4.14)]; tinta(a, '#f0ece2', .7); a.caixa(-.5, 9.5, 4.5, 4.62, -.18, .16, ch=.02, faces='xXYyzZ', dens=.5)
    l = o.no('es_letreiro')
    with l.em(4.5, 3.785, -.14): l.pinta(mat='rua', reg='branco'); l.texto('MIX DA VILA', .54, .075, 4, .012, cor=CREME, cor2='#e0a010', rug=.4, aceso=LETREIRO, metal=0, dens=.7)
    [estrela(l, x) for x in (1.25, 7.75)]
    # caixa de enrolar e guias
    inox_(a); a.caixa(0, 9, 3.29, 3.36, -.12, -.02, ch=.01, faces='yz', dens=.4); [a.caixa(x, x + .05, 0, 3.3, -.075, 0, ch=.004, faces='xXzZ', dens=.6) for x in (-.02, 8.97)]; a.caixa(0, 9, -.004, .006, -.07, -.01, ch=.002, faces='Yz', dens=.5)
    # casas coladas dos dois lados
    v = o.no('es_lados'); reboco(v, '#8fb3a6', dens=.4); v.caixa(-8, -.42, -.005, 3.6, -.04, .12, ch=.01, faces='zY'); reboco(v, '#e0b48a', dens=.4); v.caixa(9.42, 17, -.005, 3.9, -.04, .12, ch=.01, faces='zY'); tinta(v, '#4f7466', .8, dens=.4); v.caixa(-8, -.42, -.005, .6, -.07, -.04, ch=.008, faces='zY'); tinta(v, '#a8703c', .8, dens=.4); v.caixa(9.42, 17, -.005, .6, -.07, -.04, ch=.008, faces='zY')
    for x in (-2.6, -5.4, 12.2, 14.8): janela_viz(v, x, 1.15, 1.0, 1.1, -.04, f='z')
    cartaz(v, 'z', -.05, 10.1, 10.95, 0, 2.05, 'porta_a', .6, dens=.6); cartaz(v, 'z', -.05, -1.55, -.75, 0, 2.05, 'porta_b', .6, dens=.6); floreira(v, 12.2, 1.12, -.12, .9, 3); floreira(v, -2.6, 1.12, -.12, .9, 5)
def inox_(p): tinta(p, '#b9c0c4', .35, .9)
def estrela(l, x):
    q = [(math.sin(i * PI / 5) * (.19 if i % 2 == 0 else .085), math.cos(i * PI / 5) * (.19 if i % 2 == 0 else .085)) for i in range(10)]
    with l.em(x, 3.785, -.14): l.pinta(mat='rua', reg='branco', cor=OURO, rug=.4, aceso=LETREIRO, metal=0); V = [(0, 0, -.06)] + [(a, b, -.035) for a, b in q]; l.bruta(V, [(0, 0, -1)] + [uni(A(a, b, -.12)) for a, b in q], [(.5, .5)] * 11, [(a, b) for a, b, _ in V], [(0, i + 1, (i + 1) % 10 + 1) for i in range(10)]); W = [(a, b, c) for a, b in q for c in (-.035, 0)]; l.bruta(W, [uni(A(a, b, 0)) for a, b, _ in W], [(.5, .5)] * 20, [(i // 2 * .1, i % 2 * .04) for i in range(20)], [t for i in range(10) for t in ((i * 2, i * 2 + 1, (i * 2 + 3) % 20), (i * 2, (i * 2 + 3) % 20, (i * 2 + 2) % 20))], aceso=0, cor='#c98a06')

def calcada(o):
    """o que mora na calçada: lousa, vasos, bancos-engradado, caderneta, placa da rua"""
    c = o.no('es_calcada_coisas'); tinta(c, '#ffffff', .8)
    with c.em(8.35, 0, -.55, -.12):
        pau_(c, '#8a5a32')
        for f in (-1, 1):
            c.M.append(c.M[-1] @ np.array([[1, 0, 0, 0], [0, 1, 0, 0], [0, -f * .22, 1, f * .20], [0, 0, 0, 1.]])); c.caixa(-.28, .28, .06, .86, -.012, .012, ch=.006, faces='xXYyzZ', regs=dict(z='lousa') if f < 0 else {}, por=dict(z=dict(cor='#ffffff')) if f < 0 else {}); [c.caixa(x - .02, x + .02, 0, .08, -.012, .012, ch=.004, faces='xXzZ') for x in (-.24, .24)]; c.M.pop()
    for x, z, h in ((-.22, -.38, .34), (9.22, -.38, .34), (7.75, -.30, .24)):
        with c.em(x, 0, z): tinta(c, '#c4623a', .8); c.torno([(h * .36, 0), (h * .5, h * .9), (h * .56, h * .9), (h * .56, h), (h * .46, h)], 14); c.poli('Y', h * .94, [(math.sin(a) * h * .47, math.cos(a) * h * .47) for a in np.linspace(0, 2 * PI, 11)[:-1]], cor='#3a2618'); folhas(c, h * .92, h * 1.6, int(x * 7) & 7)
    # bancos da equipe: engradados virados e um caixote; e o da Lívia
    d = o.no('pm_caderneta', origem=(3.4, 0, -.5), luz=False)
    with d.em(3.4, 0, -.5, .18):
        pau_(d, '#a8743a'); d.caixa(-.17, .17, 0, .40, -.14, .14, ch=.012, faces='xXYzZ'); d.pinta(aceso=0)
        d.M.append(d.M[-1] @ np.array([[1, 0, 0, 0], [0, math.cos(.95), -math.sin(.95), .415], [0, math.sin(.95), math.cos(.95), -.06], [0, 0, 0, 1.]])); d.caixa(-.115, .115, 0, .30, -.018, .018, ch=.006, faces='xXYyzZ', regs=dict(z='caderneta', Z='branco'), reg='branco', cor='#a00f1f', por=dict(z=dict(cor='#ffffff'), Y=dict(cor='#f6ecd2'), X=dict(cor='#f6ecd2'), y=dict(cor='#f6ecd2'))); d.M.pop()
    q = o.no('pt_banco_livia', origem=(6.3, 0, -.45), luz=False)
    with q.em(6.3, 0, -.45, .06): engr(q, .38, .30, .32)
    q = o.no('pt_banco_equipe', luz=False); engr(q, .36, .40, .36)
    # o caramelo, dormindo encostado no pilar
    caramelo(c, 9.0, -.62)

def pau_(p, cor): return tinta(p, cor, .7, 0, 'madeira')
def engr(p, w, h, d):
    """engradado virado, de sentar"""
    tinta(p, '#ffffff', .45, 0, 'engradado'); p.caixa(-w / 2, w / 2, 0, h, -d / 2, d / 2, ch=.012, faces='xXYzZ', por=dict(Y=dict(reg='branco', cor='#c4162a')))
def folhas(c, y, L, s):
    r = np.random.default_rng(s + 1)
    for i in range(13):
        g = i * 2.4; l = L * r.uniform(.6, 1); q = r.uniform(.25, .95); cor = ('#3f8f4a', '#5aa857', '#2f7a40')[i % 3]
        with c.em(0, y, 0, g, q):
            V, N = [], []
            for t in (0, .35, .7, 1): w = l * .15 * math.sin(max(.05, t) * PI * .93); b = -.3 * t * t * l; V += [(-w, t * l, b), (0, t * l, b + w * .35), (w, t * l, b)]; N += [(-.3, .3, -1), (0, .3, -1), (.3, .3, -1)]
            V = np.array(V); T = [t for j in range(3) for t in ((j * 3, j * 3 + 1, j * 3 + 4), (j * 3, j * 3 + 4, j * 3 + 3), (j * 3 + 1, j * 3 + 2, j * 3 + 5), (j * 3 + 1, j * 3 + 5, j * 3 + 4))]; [c.bruta(V, np.array(N, float) * k, [(.5, .5)] * 12, V[:, :2], T, cor=cor, rug=.5, reg='branco', dens=.4) for k in (1, -1)]

def caramelo(c, x, z):
    """vira-lata caramelo enroscado. Todo mercadinho tem um"""
    L, B = '#d08a45', '#f0d2a4'
    with c.em(x, 0, z, .7, esc=1.15):
        tinta(c, L, .9); a = np.linspace(.3, 1.45 * PI, 13); R = np.interp(np.linspace(0, 1, 13), [0, .12, .4, .8, 1], [.06, .085, .10, .115, .07]); c.tubo(np.stack([np.cos(a) * .17, R * .92, np.sin(a) * .13], 1), R, 10, dens=.6)
        with c.em(.205, .085, -.02, .85): c.bola(.075, (1, .9, 1), 12, 8); bola(c, 0, -.018, -.07, .040, B, (.95, .8, 1.25)); bola(c, 0, -.008, -.118, .013, '#2a1c16'); [bola(c, s * .062, .012, .008, .034, '#a8622a', (.45, 1.25, .9)) for s in (-1, 1)]; [c.tubo([(s * .044, .018, -.060), (s * .032, .010, -.0655), (s * .018, .016, -.0675)], .0028, 4, cor='#4a2a14') for s in (-1, 1)]
        c.tubo([(-.10, .05, .11), (.02, .035, .17), (.13, .03, .13), (.17, .03, .06)], [.035, .028, .024, .014], 7, cor=L); [c.tubo([(-.02 + i * .07, .035, -.10), (.10 + i * .05, .028, -.155 + i * .02)], [.032, .026], 7, cor=L if i else B) for i in range(2)]
def bola(c, x, y, z, r, cor, e=(1, 1, 1)): c.M.append(c.M[-1] @ np.array([[1, 0, 0, x], [0, 1, 0, y], [0, 0, 1, z], [0, 0, 0, 1.]])); c.bola(r, e, 9, 6, cor=cor); c.M.pop()

# ───────────────────────── porta de aço ─────────────────────────
def porta(o):
    """uma folha de 9 x 3,3 m em ripas; a cena sobe a peça inteira e corta o que passa da verga. Origem: borda de baixo"""
    p = o.no('pm_portaAco', luz=False); n = 33; h = 3.3 / n
    for i in range(n):  # ripa em S raso, com rebite nas pontas e grafite apagado
        y = i * h; k = .93 + .07 * ((i * 7) % 5) / 4; tinta(p, '#%02x%02x%02x' % tuple(int(v * k) for v in (0xaa, 0xb3, 0xb8)), .42, .35)
        y0, y1 = y, y + h; P, N, U, L = [], [], [], []
        for j, (yy, zz, nn) in enumerate(((y0, -.012, (0, -.75, -1)), (y0 + h * .22, -.030, (0, -.25, -1)), (y0 + h * .72, -.030, (0, .25, -1)), (y1, -.012, (0, .75, -1)))): P += [(0, yy, zz), (9, yy, zz)]; N += [nn, nn]; U += [(0, 0), (1, 0)]; L += [(0, yy), (9, yy)]
        T = [t for j in range(3) for t in ((j * 2, j * 2 + 1, j * 2 + 3), (j * 2, j * 2 + 3, j * 2 + 2))]; p.bruta(P, uni(np.array(N, float)), U, L, T); p.bruta([(0, y0, -.008), (9, y0, -.008), (9, y1, -.008), (0, y1, -.008)], [(0, 0, 1)] * 4, [(0, 0), (1, 0), (1, 1), (0, 1)], [(0, 0), (9, 0), (9, h), (0, h)], [(0, 1, 2), (0, 2, 3)], cor='#7f888d')
    tinta(p, '#4a4f55', .5, .4); p.caixa(0, 9, 0, .075, -.045, .0, ch=.006, faces='yzZY')
    a = o.no('pm_alca', luz=False); tinta(a, OURO, .35); a.tubo([(-.24, .06, -.04), (-.24, .06, -.095), (.24, .06, -.095), (.24, .06, -.04)], .02, 8); [a.caixa(s * .24 - .045, s * .24 + .045, .025, .105, -.05, -.038, ch=.005, cor='#4a4f55') for s in (-1, 1)]

# ───────────────────────── festa ─────────────────────────
def festa(o):
    """níveis 1 a 4 do cofrinho, na calçada e na rua. Cada nível é um nó"""
    p = o.no('es_festa_1', luz=False); r = np.random.default_rng(2); CORES = ('#ff5f7a', '#ffc21a', '#4fc3f7', '#7ad12c', '#ff9f2a')
    def varal(a, b, n, cai=.35, bandeira=None):
        a, b = A(*a), A(*b); t = np.linspace(0, 1, 13); q = a + (b - a) * t[:, None]; q[:, 1] -= cai * 4 * t * (1 - t); tinta(p, '#25262b', .7); p.tubo(q, .006, 3)
        for i in range(n):
            u = (i + .5) / n; v = a + (b - a) * u; v = v - A(0, cai * 4 * u * (1 - u), 0); c = CORES[i % 5]; tinta(p, c, .5); p.tubo([v, v - A(0, .03, 0)], .012, 4, cor='#25262b'); bola(p, v[0], v[1] - .058, v[2], .032, c); p.partes['rua'].F[-1][:, 1] = FESTA + i % 5
    varal((.0, 4.45, -.2), (1.9, 4.0, -8.9), 14); varal((4.5, 4.45, -.2), (4.5, 4.1, -8.9), 14); varal((9.0, 4.45, -.2), (7.2, 4.0, -8.9), 14); varal((-.2, 3.25, -.18), (9.2, 3.25, -.18), 20, .18); varal((-1.35, 4.4, -1.25), (1.9, 4.0, -8.9), 10)
    p = o.no('es_festa_2', luz=False)
    for x, z, reg, c in ((1.1, -5.9, 'pastel', VER), (8.0, -5.7, 'milho', '#0E7A5F')): barraca(p, x, z, reg, c)
    p = o.no('es_festa_3', luz=False)  # palco e caixas de som
    pau_(p, '#a8743a'); p.caixa(3.0, 6.0, -.13, .30, -7.2, -5.9, ch=.02, faces='xXYzZ'); tinta(p, '#ffffff', .9, 0, 'chita'); [p.face('Z', -5.895, 3.0 + i, 4.0 + i, -.10, .28) for i in range(3)]; tinta(p, '#ffffff', .8); p.caixa(3.55, 5.45, 2.35, 2.85, -7.15, -7.05, ch=.01, faces='xXYyZz', regs=dict(Z='festa')); [p.tubo([(x, .3, -7.1), (x, 2.9, -7.1)], .03, 6, cor='#8f979c') for x in (3.1, 5.9)]
    for x in (3.3, 5.7):
        tinta(p, '#24252b', .6); p.caixa(x - .24, x + .24, .30, 1.35, -6.6, -6.2, ch=.015)
        for y, q in ((.62, .17), (1.05, .12)):
            with p.em(x, y, -6.198, PI): p.torno([(0, .02), (q * .3, .0), (q * .85, .025), (q, -.006), (q, 0)], 16, eixo='z', cor='#4a4d55')
    with p.em(4.5, .30, -6.35): tinta(p, '#8f979c', .3, .8); p.torno([(.14, 0), (.14, .02), (.02, .03)], 12); p.tubo([(0, .02, 0), (0, 1.15, 0), (0, 1.22, .06)], .010, 5); bola(p, 0, 1.24, .09, .034, '#24252b')
    p = o.no('es_festa_4', luz=False)  # bandeirinhas e balões
    for a, b in (((.2, 4.3, -.3), (3.2, 3.9, -8.8)), ((8.8, 4.3, -.3), (5.8, 3.9, -8.8)), ((-.1, 3.05, -.16), (9.1, 3.05, -.16)), ((2.4, 4.2, -3.6), (6.6, 4.2, -3.6))):
        a, b = A(*a), A(*b); n = 22; d = uni(b - a)
        for i in range(n):
            u = (i + .5) / n; v = a + (b - a) * u - A(0, .4 * 4 * u * (1 - u), 0); w = d * .11; Q = np.array([v - w, v + w, v + w - A(0, .26, 0), v - A(0, .17, 0), v - w - A(0, .26, 0)]); nn = uni(np.cross(w, (0, 1, 0))); tinta(p, CORES[i % 5], .8); [p.bruta(Q, [nn * s] * 5, [(.5, .5)] * 5, Q[:, :2], [(0, 1, 3), (1, 2, 3), (0, 3, 4)]) for s in (1, -1)]
    for x, z in ((.35, -.45), (8.6, -.85), (2.6, -6.4), (6.4, -6.4)):
        for i in range(7): a = i * 2.4; tinta(p, CORES[(i + int(x)) % 5], .22); y = 1.75 + (i % 3) * .24; dx, dz = math.cos(a) * .17, math.sin(a) * .17; bola(p, x + dx, y, z + dz, .125, CORES[(i + int(x)) % 5], (1, 1.22, 1)); p.tubo([(x + dx, y - .15, z + dz), (x, 1.0, z), (x, .02, z)], .0025, 3, cor='#f0ece2')

def barraca(p, x, z, reg, c):
    with p.em(x, -.13, z):
        pau_(p, '#b57a45'); [p.tubo([(a, 0, b), (a, 2.1, b)], .03, 6) for a in (-.9, .9) for b in (-.5, .5)]; p.caixa(-.95, .95, 0, .95, .32, .55, ch=.01, faces='xXYzZ'); tinta(p, '#ffffff', .9, 0, 'chita'); [p.face('Z', .556, a, a + .95, .30, .95) for a in (-.95, 0)]; tinta(p, '#ffffff', .7); p.caixa(-.7, .7, 2.02, 2.42, .60, .64, ch=.008, regs=dict(Z=reg, z=reg))
        for i in range(8):
            a, b = -1.1 + i * .275, -1.1 + (i + 1) * .275; tinta(p, c if i % 2 else '#fff6e6', .85)
            for s in (-1, 1): Q = np.array([(a, 2.45, 0), (b, 2.45, 0), (b, 2.05, s * .72), (a, 2.05, s * .72)]); n = uni(A(0, 1, s * .55)); [p.bruta(Q, [n * k] * 4, [(0, 0), (1, 0), (1, 1), (0, 1)], Q[:, [0, 2]], [(0, 1, 2), (0, 2, 3)]) for k in (1, -1)]
        p.tubo([(0, 2.02, .1), (0, 1.75, .1)], .006, 4, cor='#25262b'); bola(p, 0, 1.70, .1, .06, '#ffe9a8'); p.partes['rua'].F[-1][:, 1] = FESTA
        for i in range(5):
            if reg == 'pastel': pau_(p, '#e0a04a'); p.caixa(-.6 + i * .28, -.40 + i * .28, .955, .985, .36, .50, ch=.012)
            else: p.tubo([(-.6 + i * .28, .98, .36), (-.6 + i * .28, .98, .52)], [.028, .018], 7, cor='#f0c23a', reg='branco')

def tudo(regioes):
    o = Obra(regioes); rua(o); porta(o); f = Obra(regioes, 9); festa(f); return o, f
