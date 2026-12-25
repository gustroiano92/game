"""Produtos, pertences, cestinha e etiqueta. Origem no centro da base, frente para a rua (-z). Tudo pinta no atlas dos rótulos.
pr_X: a peça da mão, do vão e do caixa. pt_X_m: a de encher prateleira. Variantes: pt_X_1... e pt_X_m_1..."""
import math
import numpy as np
from malha import Obra, A, uni

TAM = dict(lata=(.066, .122, .066), garrafa=(.1, .33, .1), suco=(.08, .24, .08), arroz=(.2, .28, .1), leite=(.074, .2, .07), biscoito=(.16, .07, .05), salgadinho=(.17, .23, .075), chocolate=(.15, .055, .016), cafe=(.078, .15, .055), sabao=(.16, .21, .06), xampu=(.06, .19, .04), congelado=(.21, .15, .04), ovos=(.25, .07, .2), picole=(.06, .15, .02), pao=(.15, .046, .068), frios=(.16, .04, .12), feijao=(.15, .21, .07), macarrao=(.12, .26, .04), acucar=(.13, .19, .07), racao=(.19, .28, .09), molho=(.075, .11, .075), papel=(.24, .21, .20))
VAR = dict(lata=['lata', 'lata2', 'lata3'], garrafa=['garrafa', 'garrafa2'], suco=['suco'], arroz=['arroz'], leite=['leite'], biscoito=['biscoito', 'bisc2'], salgadinho=['salgadinho', 'salg2'], chocolate=['chocolate', 'choc2'], cafe=['cafe'], sabao=['sabao'], xampu=['xampu', 'xampu2'], congelado=['congelado'], ovos=['ovos'], picole=['picole0', 'picole1', 'picole2', 'picole3'], feijao=['feijao'], macarrao=['macarrao'], acucar=['acucar'], racao=['racao'], molho=['molho'], papel=['papel'])
RUG = dict(lata=.30, garrafa=.22, suco=.28, arroz=.42, leite=.5, biscoito=.34, salgadinho=.26, chocolate=.36, cafe=.34, sabao=.55, xampu=.25, congelado=.4, ovos=.85, picole=.35, pao=.55, frios=.6, feijao=.4, macarrao=.3, acucar=.6, racao=.4, molho=.4, papel=.4)
liquido = {'garrafa': 'cola', 'garrafa2': 'guarana'}; tampa = {'garrafa': 'tampinha', 'garrafa2': 'tampinha2'}

def almofada(p, w, h, d, reg, hi, solda=.05, franz=.0, chapado=None):
    """pacote de filme: frente e costas estufadas, com solda em cima e embaixo; a frente e as costas levam o rótulo inteiro"""
    nx, ny = (8, 9) if hi else (3, 4); xs = np.linspace(-1, 1, nx + 1); ys = np.linspace(0, 1, ny + 1)
    for sg in (-1, 1):
        P, U = [], []
        for y in ys:
            for x in xs:
                t = np.clip(min(y, 1 - y) / (solda * 2.2), 0, 1); g = (1 - abs(x) ** 3.2) ** .5 * (math.sin(np.clip(t, 0, 1) * math.pi / 2)) * (.72 + .28 * math.sin(y * math.pi)); lar = 1 - .07 * math.sin(y * math.pi) * (hi or 1)
                rug_ = franz * math.sin(x * 19 + y * 7) * (1 - t * .7) + franz * .6 * math.sin(y * 23 + x * 9) * t
                P.append((x * w / 2 * lar, y * h, sg * (d / 2 * g + rug_ * d))); U.append(((x + 1) / 2 if sg < 0 else (1 - x) / 2, 1 - y))
        P = np.array(P); T = []; w_ = nx + 1
        for j in range(ny):
            for i in range(nx): o = j * w_ + i; T += [(o, o + 1, o + w_ + 1), (o, o + w_ + 1, o + w_)]
        T = np.array(T); n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); n *= np.sign(n[:, 2:3] * sg + 1e-12); N = np.zeros_like(P); [np.add.at(N, T[:, i], n) for i in range(3)]; N = uni(N)
        b = np.abs(P[:, 0]) > w / 2 * .85; N[b] = uni(N[b] + np.stack([np.sign(P[b, 0]) * .9, 0 * P[b, 0], 0 * P[b, 0]], 1)); p.bruta(P, N, U, P[:, :2], T, reg=reg)

def caixinha(p, w, h, d, reg, hi, lado=None, topo=None, ch=.003):
    """caixa de papel cartão: rótulo na frente e nas costas; lados na cor da borda do rótulo"""
    l = lado or _borda(p, reg); p.caixa(-w / 2, w / 2, 0, h, -d / 2, d / 2, ch=ch if hi else 0, faces='xXYzZ' + ('y' if hi else ''), regs=dict(z=reg, Z=reg, x=l, X=l, Y=topo or l, y=l))

def _borda(p, reg, x=.03, y=.55): r = p.obra.regioes['rotulos'][reg]; a, b = r[0] + (r[2] - r[0]) * x, r[1] + (r[3] - r[1]) * y; e = 2e-3; return (a, b, a + e, b + e)

def produto(p, id, reg, hi):
    w, h, d = TAM[id]; L = 18 if hi else 8; p.pinta(mat='rotulos', rug=RUG[id], cor='#ffffff')
    if id == 'lata':
        r = w / 2
        p.torno([(r, .006), (r, h - .014)], L, reg=reg, reg_v=(.0, h))
        p.torno([(r * .82, h - .001), (r * .84, h - .001), (r * .84, h - .004), (r, h - .014)][::-1] if hi else [(r, h - .014), (r * .82, h - .001)], L, reg='aluminio'); p.torno([(r * .82, h - .001), (r * .78, h - .006), (0, h - .006)] if hi else [(r * .82, h - .001), (0, h - .001)], L, reg='aluminio')
        if hi: p.torno([(r * .72, 0), (r, .006)], L, reg='aluminio'); p.caixa(-.006, .006, h - .006, h - .0045, -.016, .004, ch=.001, reg='cinza')
    elif id == 'garrafa':
        r = w / 2; a = h - .115; liq, tp = liquido[reg], tampa[reg]
        if hi: p.torno([(r * .5, 0), (r * .82, .002), (r, .02), (r, .075)], L, reg=liq); p.torno([(r * 1.008, .075), (r * 1.008, .175)], L, reg=reg); p.torno([(r, .175), (r, a), (r * .9, a + .03), (r * .55, a + .072), (r * .3, h - .026)], L, reg=liq); p.torno([(r * .36, h - .026), (r * .36, h - .003), (r * .3, h), (0, h)], L, reg=tp)
        else: p.torno([(r, 0), (r, .075)], L, reg=liq); p.torno([(r, .075), (r, .185)], L, reg=reg); p.torno([(r, .185), (r * .92, a + .02), (r * .3, h - .026)], L, reg=liq); p.torno([(r * .36, h - .026), (r * .33, h), (0, h)], 6, reg=tp)
    elif id == 'suco':
        r = w / 2
        if hi: p.torno([(r * .7, 0), (r, .012), (r, .05)], L, reg='laranja'); p.torno([(r * 1.01, .05), (r * 1.01, .15)], L, reg=reg); p.torno([(r, .15), (r, .17), (r * .55, .205), (r * .42, .212)], L, reg='laranja'); p.torno([(r * .5, .212), (r * .5, h - .003), (r * .42, h), (0, h)], L, reg='verde')
        else: p.torno([(r, 0), (r, .05)], L, reg='laranja'); p.torno([(r, .05), (r, .155)], L, reg=reg); p.torno([(r, .155), (r * .5, .21)], L, reg='laranja'); p.torno([(r * .5, .21), (r * .45, h), (0, h)], 6, reg='verde')
    elif id == 'molho': r = w / 2; p.torno([(r, .004), (r, h - .008)], L, reg=reg); p.torno([(r, h - .008), (r * .9, h), (0, h - .002)], L, reg='aluminio')
    elif id in ('arroz', 'feijao', 'acucar', 'racao', 'macarrao'): almofada(p, w, h, d, reg, hi, .04, .012)
    elif id == 'salgadinho': almofada(p, w, h, d, reg, hi, .07, .03)
    elif id == 'cafe':
        if hi: almofada(p, w, h, d, reg, hi, .03, .008); p.caixa(-w * .46, w * .46, h - .03, h - .012, -d * .28, d * .28, ch=.002, reg='vermelho')
        else: caixinha(p, w * .96, h, d * .9, reg, hi)
    elif id == 'papel':
        for x in (-.25, .25):
            for y in (0, 1): 
                with p.em(x * w * .98, y * h * .5, 0): p.caixa(-w * .245, w * .245, .002, h * .5, -d / 2, d / 2, ch=.018, faces='xXYz', regs=dict(z=reg), reg='branco')
    elif id == 'leite':
        caixinha(p, w, h - .022, d, reg, hi, 'branco', 'branco'); 
        with p.em(0, h - .022, 0): p.torno([(.013, 0), (.013, .018), (0, .02)], 12 if hi else 5, reg='azul')
    elif id == 'xampu':
        if hi:
            _oval(p, w / 2, d / 2, [(.86, 0), (1, .006), (1, .03)], 18, 'roxo' if reg == 'xampu' else 'verde'); _oval(p, w / 2, d / 2, [(1.0, .03), (1.0, .13)], 18, reg); _oval(p, w / 2, d / 2, [(1, .13), (.82, .15), (.42, .156)], 18, 'roxo' if reg == 'xampu' else 'verde'); _oval(p, w / 2, d / 2, [(.46, .156), (.46, h - .004), (.36, h), (0, h)], 14, 'branco')
        else: _oval(p, w / 2, d / 2, [(1, 0), (1, .14)], 8, reg); _oval(p, w / 2, d / 2, [(1, .14), (.42, .156), (.42, h), (0, h)], 6, 'branco')
    elif id == 'biscoito':
        _rolo(p, w, h, d, reg, 14 if hi else 6)
    elif id == 'chocolate': caixinha(p, w, h, d, reg, hi, None, None, .004)
    elif id in ('sabao', 'congelado'): caixinha(p, w, h, d, reg, hi, None, None, .004)
    elif id == 'ovos':
        for y0, y1 in ((0, h * .5), (h * .5, h)): p.caixa(-w / 2 + .004 * (y0 == 0), w / 2 - .004 * (y0 == 0), y0, y1, -d / 2, d / 2, ch=.012 if hi else 0, faces='xXYzZ', reg='papelovo')
        p.face('Y', h + .0012, -w * .40, w * .40, -d * .40, d * .40, reg=reg)
    elif id == 'picole':
        p.caixa(-w / 2, w / 2, .035, h, -d / 2, d / 2, ch=.007 if hi else 0, faces='xXYzZ' + ('y' if hi else ''), regs=dict(z=reg, Z=reg), reg=_borda(p, reg, .5, .5)); p.caixa(-.006, .006, 0, .04, -.002, .002, ch=0, faces='xXyzZ', reg='madeira')
    elif id == 'pao': pao(p, w, h, d, hi)
    elif id == 'frios':
        p.caixa(-w / 2, w / 2, 0, h * .55, -d / 2, d / 2, ch=.012, reg='branco'); p.caixa(-w * .36, w * .36, h * .5, h * .8, -d * .3, d * .3, ch=.01, reg='rosa'); p.caixa(-w * .5, w * .1, h * .52, h, -d * .5, d * .5, ch=.008, faces='xXYzZ', reg='branco')

def _oval(p, a, b, perfil, lados, reg):
    p.M.append(p.M[-1] @ np.diag([1, 1, b / a, 1.]))
    try: p.torno([(r * a, y) for r, y in perfil], lados, reg=reg)
    finally: p.M.pop()
def _rolo(p, w, h, d, reg, L):
    """pacote cilíndrico deitado, com as pontas torcidas"""
    r = h / 2; P, N, U, Q, T = [], [], [], [], []; xs = (-.5, -.40, .40, .5); rs = (.62, 1, 1, .62)
    for x, k in zip(xs, rs):
        for j in range(L + 1): a = (j / L - .5) * 2 * math.pi; c, s = math.cos(a), math.sin(a); P.append((x * w, r + r * k * s, -d / 2 * k * c)); N.append((.7 * np.sign(x) * (k < 1), s, -c)); U.append((x + .5, .5 - a / math.pi * .62)); Q.append((x * w, a * r))
    w_ = L + 1
    for i in range(3):
        for j in range(L): o = i * w_ + j; T += [(o, o + 1, o + w_ + 1), (o, o + w_ + 1, o + w_)]
    p.bruta(P, N, np.clip(U, .01, .99), Q, T, reg=reg)
    for sg in (-1, 1): p.poli('X' if sg > 0 else 'x', sg * w / 2, [(math.sin(a) * d / 2 * .62, r + math.cos(a) * r * .62) for a in np.linspace(0, 2 * math.pi, 7)[:-1]], reg='couro')

def pao(p, w, h, d, hi):
    """pão francês: gordinho, com a pestana aberta"""
    nx, ny = (12, 10) if hi else (4, 5); P, N, U, T = [], [], [], []
    for i in range(nx + 1):
        t = i / nx * 2 - 1; k = max(.02, (1 - abs(t) ** 2.6)) ** .5; 
        for j in range(ny + 1):
            a = j / ny * 2 * math.pi; y, z = -math.cos(a), math.sin(a); g = 1.0
            if hi and y > .55 and abs(t) < .72: g -= .12 * math.exp(-((z - .12) / .16) ** 2)
            P.append((t * w / 2, h * .44 + max(-h * .44, y * h * .56 * k * g), z * d / 2 * k)); U.append(((t + 1) / 2, .5 - y * .48))
    w_ = ny + 1
    for i in range(nx):
        for j in range(ny): o = i * w_ + j; T += [(o, o + 1, o + w_ + 1), (o, o + w_ + 1, o + w_)]
    P = np.array(P); N = uni((P - A(0, h * .44, 0)) / A(w * .9, h, d) ** 2 * w); p.bruta(P, N, U, P[:, [0, 2]], T, reg='casca')
    if hi:
        q = []; 
        for i in range(9): t = i / 8 * 2 - 1; q.append((t * w * .34, .017 * (1 - t * t) ** .5))
        V = [(x, h * .985 - abs(x / w) ** 2 * h * 1.05, .006 + s * z) for x, z in q for s in (-1, 1)]; p.bruta(V, [(0, 1, 0)] * 18, [((x / w + .5), .5 + z * 20) for x, _, z in V], [(x, z) for x, _, z in V], [t for i in range(8) for t in ((i * 2, i * 2 + 1, i * 2 + 3), (i * 2, i * 2 + 3, i * 2 + 2))], reg='miolo')

def pertence(p, id):
    p.pinta(mat='rotulos', rug=.4)
    if id == 'celular': p.caixa(-.0375, .0375, 0, .155, -.005, .005, ch=.003, faces='xXYyzZ', reg='branco'); p.face('z', -.0053, -.033, .033, .008, .147, reg='negro'); p.caixa(-.03, -.008, .115, .148, .005, .007, ch=.001, reg='grafite')
    elif id == 'carteira': p.caixa(-.055, .055, 0, .09, -.0125, -.001, ch=.004, faces='xXYyzZ', reg='couro'); p.caixa(-.055, .055, 0, .09, .001, .0125, ch=.004, faces='xXYyzZ', reg='couro'); p.caixa(-.05, .05, .004, .092, -.002, .002, ch=0, reg='branco')
    elif id == 'garrafinha': r = .0325; p.torno([(r * .8, 0), (r, .008), (r, .14), (r * .62, .165)], 16, reg='branco'); p.torno([(r * .7, .165), (r * .7, .2), (r * .5, .21), (0, .21)], 14, reg='grafite'); p.torno([(r * 1.01, .05), (r * 1.01, .058)], 16, reg='gelo')
    elif id == 'chaveiro':
        p.tubo([(math.cos(a) * .014, .105 + math.sin(a) * .014, 0) for a in np.linspace(0, 2 * math.pi, 15)], .0018, 5, reg='cinza')
        for x, g, c in ((-.008, .16, 'oleo'), (.008, -.16, 'cinza')):
            with p.em(x, .094, 0, rola=g): p.caixa(-.009, .009, -.026, 0, -.0015, .0015, ch=.001, faces='xXYyzZ', reg=c); p.caixa(-.003, .003, -.07, -.024, -.0012, .0012, ch=0, faces='xXyzZ', reg=c); p.caixa(.003, .008, -.066, -.052, -.0012, .0012, ch=0, faces='xXyYzZ', reg=c)
        with p.em(0, .013, .002): p.bola(.013, lados=10, aneis=6, reg='coral')
    elif id == 'sacola':
        almofada(p, .14, .14, .035, 'pano', True, .03, .02)
        for z in (-.012, .012): p.tubo([(-.03, .13, z), (-.028, .16, z), (0, .175, z), (.028, .16, z), (.03, .13, z)], .003, 5, reg='pano')

def cestinha(p):
    """a cestinha vermelha: 38 x 26 cm, vazada de mentira, com alça"""
    p.pinta(mat='rotulos', rug=.4, reg='vermelho'); a, b, h, e = .19, .13, .19, .82
    for f, sg in (('z', -1), ('Z', 1)):
        for d, inv in ((0, 1), (.005, -1)):
            Q = np.array([(-a * e, 0, sg * (b * e - d)), (a * e, 0, sg * (b * e - d)), (a, h, sg * (b - d)), (-a, h, sg * (b - d))]); n = uni(A(0, -.12, sg)) * inv; p.bruta(Q, [n] * 4, [(0, 1), (1, 1), (1, 0), (0, 0)], Q[:, :2], [(0, 1, 2), (0, 2, 3)])
            Q = np.array([(sg * (a * e - d), 0, -b * e), (sg * (a * e - d), 0, b * e), (sg * (a - d), h, b), (sg * (a - d), h, -b)]); n = uni(A(sg, -.12, 0)) * inv; p.bruta(Q, [n] * 4, [(0, 1), (1, 1), (1, 0), (0, 0)], Q[:, [2, 1]], [(0, 1, 2), (0, 2, 3)])
    p.face('Y', .006, -a * e, a * e, -b * e, b * e); p.face('y', 0, -a * e, a * e, -b * e, b * e)
    for i in range(3):  # frisos escuros que fingem os vazados
        y = .05 + i * .045; k = e + (1 - e) * y / h
        for sg in (-1, 1): p.caixa(-a * k * .9, a * k * .9, y, y + .018, sg * b * k - .001 * sg, sg * (b * k + .0015), ch=0, faces='zZ', reg='negro')
    for q in ((-a - .006, a + .006, -b - .006, -b + .004), (-a - .006, a + .006, b - .004, b + .006), (-a - .006, -a + .004, -b, b), (a - .004, a + .006, -b, b)): p.caixa(q[0], q[1], h - .008, h + .006, q[2], q[3], ch=.003, faces='xXYzZy')
    t = np.linspace(0, math.pi, 11); p.tubo([(math.cos(q) * a * .98, h + math.sin(q) * .17, 0) for q in t], .008, 6, reg='negro')

PRECOS = dict(lata=5, garrafa=9, suco=6, arroz=24, leite=5, biscoito=4, salgadinho=7, chocolate=8, cafe=18, sabao=9, xampu=14, congelado=15, ovos=12, picole=4)
def tudo(regioes):
    o = Obra(regioes); N = dict(luz=False)
    for id, vs in VAR.items():
        for i, reg in enumerate(vs):
            if id in PRECOS or id in ('pao', 'frios'): produto(o.no(f'pr_{id}' if i == 0 else f'pt_{id}_{i}', **N), id, reg, True)
            produto(o.no(f'pt_{id}_m' + (f'_{i}' if i else ''), **N), id, reg, False)
    for id in ('pao', 'frios'): produto(o.no('pr_' + id, **N), id, None, True)
    produto(o.no('pt_pao_m', **N), 'pao', None, False)
    for id in ('celular', 'carteira', 'garrafinha', 'chaveiro', 'sacola'): pertence(o.no('pr_' + id, **N), id)
    cestinha(o.no('pr_cestinha', **N)); p = o.no('pr_etiqueta', **N); p.pinta(mat='rotulos', rug=.6); p.face('z', -.0008, -.035, .035, -.0225, .0225, reg='preco5'); p.face('Z', .0008, -.035, .035, -.0225, .0225, reg='branco')
    p = o.no('pr_saquinho', **N); p.pinta(mat='rotulos', rug=.8); almofada(p, .2, .3, .11, 'pardo', True, .05, .02)
    # doces da vitrine e frios da câmara fria, para encher
    p = o.no('pt_sonho_m', **N); p.pinta(mat='rotulos', rug=.6); p.M.append(np.diag([1, .62, 1, 1.])); p.torno([(.02, 0), (.045, .02), (.047, .045), (.03, .075), (0, .082)], 9, liso=180, reg='casca'); p.M.pop(); p.torno([(.048, .024), (.048, .031)], 9, reg='oleo')
    p = o.no('pt_rosca_m', **N); p.pinta(mat='rotulos', rug=.6); p.torno([(.018, .02), (.03, .036), (.048, .032), (.056, .014), (.05, 0)][::-1], 9, liso=180, reg='rosa'); 
    p = o.no('pt_bolo_m', **N); p.pinta(mat='rotulos', rug=.7); p.torno([(.075, 0), (.08, .05)], 12, reg='casca'); p.torno([(.082, .045), (.08, .062), (0, .068)], 12, reg='couro'); 
    with p.em(0, .072, 0): p.bola(.014, lados=6, aneis=4, reg='vermelho')
    p = o.no('pt_queijo_m', **N); p.pinta(mat='rotulos', rug=.5); p.torno([(.075, 0), (.08, .01), (.08, .055), (.074, .065), (0, .065)], 12, reg='oleo')
    p = o.no('pt_presunto_m', **N); p.pinta(mat='rotulos', rug=.4); p.caixa(-.06, .06, 0, .09, -.11, .11, ch=.02, faces='xXYzZ', reg='rosa'); 
    p = o.no('pt_salame_m', **N); p.pinta(mat='rotulos', rug=.5); p.torno([(0, -.12), (.026, -.11), (.03, 0), (.026, .11), (0, .12)], 7, eixo='z', liso=180, reg='vermelho')
    return o
