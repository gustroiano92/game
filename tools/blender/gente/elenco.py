"""Os sete do Mix. python elenco.py rachel,vitoria [--sem-publicar]  -> recursos/gente/<nome>.glb
Cada pessoa: medidas do corpo + rosto + cabelo + adereços, em tres niveis (m_corpo m_rosto m_cabelo m_oculos | m_lod1 | m_lod2)."""
import os
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../comum'))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import exporta
from monta import *

E_ = esqueleto.ELENCO
JEANS = '#4A7099'
GENTE = dict(
    gustavo=dict(m=dict(omb=.212, cin=.180, qua=.178, bar=.050, braco=.050, coxa=.088, pesc=.150), pele='#DFA27A', blusa='#1B1C20', calca='#3F6187', tenis='#F3F1EC', sola='#EE2F8A', rubor=.45),
    rachel=dict(m=dict(omb=.160, cin=.117, qua=.160, braco=.0355, coxa=.075, busto=.044), pele='#F4BD98', blusa='#F0509A', calca=JEANS, tenis='#F3F1EC', sola='#FFFFFF', avental=1),
    tatiane=dict(m=dict(omb=.162, cin=.122, qua=.166, braco=.0365, coxa=.078, busto=.046), pele='#F0B792', blusa='#282A31', calca=JEANS, tenis='#F7B90A', sola='#FFFFFF', avental=1, unha='#C01230', vies='#4A4C56'),
    vitoria=dict(m=dict(omb=.166, cin=.125, qua=.168, braco=.0375, coxa=.079, busto=.043), pele='#9A6142', blusa='#17B596', calca=JEANS, tenis='#F7B90A', sola='#FFFFFF', avental=1, rubor=.18),
    kethelyn=dict(m=dict(omb=.142, cin=.094, qua=.126, braco=.0270, coxa=.056, busto=.026, pesc=.106), pele='#F2BD9A', blusa='#8A4BE0', calca=JEANS, tenis='#FF3E93', sola='#FFFFFF', avental=1),
    livia=dict(m=dict(omb=.098, cin=.090, qua=.098, bar=.012, braco=.0265, coxa=.050, pesc=.108), pele='#F3BD97', blusa='#A5E3A6', calca='#1E1F25', tenis='#FF3E93', sola='#FFFFFF', rubor=.50),
    cecilia=dict(m=dict(omb=.090, cin=.093, qua=.096, bar=.022, braco=.0275, coxa=.050, pesc=.110), pele='#F7C8A6', blusa='#FF82BD', calca='#E0282E', tenis='#FF3E93', sola='#FFFFFF', rubor=.55),
)
CABELO_OSSO = dict(rachel=((0, .15, -.02), .95), tatiane=((0, .22, .0), .55), vitoria=((.33, .16, .36), .95), kethelyn=((0, .40, .40), .95), livia=((0, .30, .10), .75), cecilia=((0, .3, .1), .35), gustavo=((0, .3, .1), .3))


def oculos(F, cor, r, esp, haste=True, lados=6, n=22, oval=.97, quadrado=2.):
    L, c, y = [], hexa(cor), -.405
    a_ = np.arange(24) * 2 * np.pi / 24                                              # o aro fica a frente da maca do rosto
    y = min(y, float((sup(F['ox'] + r * np.cos(a_), F['oz'] + r * oval * np.sin(a_), F, EXPR)[:, 1] - (np.abs(F['ox'] + r * np.cos(a_)) - F['ox']) * .22).min()) - .040 - esp)
    t = np.arange(n) * 2 * np.pi / n
    sup_ = lambda x, p: np.sign(x) * np.abs(x) ** (2 / p)
    for l in (-1, 1):
        x, z = l * (F['ox'] + .004) + r * sup_(np.cos(t), quadrado), F['oz'] - .002 + r * oval * sup_(np.sin(t), quadrado)
        yy = y + .010 + (np.abs(x) - F['ox']) * .22 + .10 * np.clip(np.abs(x) - F['ox'], 0, 1) ** 1.5
        L.append(fechada(np.stack([x, yy, z], -1), [0, -1., 0], esp, esp, REDONDO(lados), K=LISO, C=c))
        if haste:
            k = np.linspace(0, 1, 7)
            a = curva(k, [(0, l * (F['ox'] + r * .99), y + .060, F['oz'] + .020), (.18, l * .362, -.300, .036), (.80, l * .400, .010, .040), (1, l * .392, .085, .008)])
            L.append(fitas(np.stack(a, -1), [0, 0, 1.], esp * .55, esp * 1.05, RETO, K=LISO, C=c))
    x = np.linspace(-1, 1, 5) * (F['ox'] - r + .010)
    L.append(fitas(np.stack([x, np.full(5, y - .006), F['oz'] + .030 + .010 * (1 - (x / x[-1]) ** 2)], -1), [0, 0, 1.], esp * .85, esp * .85, REDONDO(5), K=LISO, C=c))
    return L


def cabeca_de(nome, p, S, k):
    """-> rosto (com morphs), cabelo, adereços, tudo em alturas de cabeca. k: 1 no LOD 0, ~.5 no LOD 1"""
    g = GENTE[nome]
    r = np.random.default_rng(sum(map(ord, nome)))
    alta = S == 2
    seg = 9 if alta else 5
    mo = MORPHS if alta else MORPHS1
    corpo = p.obstaculo(.012)
    pele_, rub = g['pele'], g.get('rubor', .35)
    T = H.Tinta
    fund = lambda m, a=.0, b=.050: (lambda P: ss(-b, a, m(P)))                       # raiz pintada na pele antes da linha
    esconde = lambda m: (lambda P: (m(P) > .040))
    if nome == 'rachel':
        F = dict(bochecha=.040, jr=(.308, .30, .272), queixo=.024, ah=.094, labS=.018, labI=.024)
        F = {**FORMA, **F}
        m = lambda P: linha(P, .345, -.02, -.36)
        t = T('#DD962C', '#FFE28C')
        cab = H.liso(F, t, r, 1.46, .13, m, janela=(.312, .30), n=seg + (1 if alta else 0), k=k, corpo=corpo, camadas=2 if alta else 1, pt=.26, larg=.100, reto=.05, volume=.040, onda=.034, vira=.10)
        ro = rosto(F, pele_, '#C9455A', 'olho1', '#A8742A', 3, S, rub, (fund(m), hexa('#C68F45')), some=esconde(m), morphs=mo)
        ad = oculos(F, '#D8152C', .131, .0115, lados=6 if alta else 4, n=22 if alta else 12)
        if alta:
            ad += [fitas(np.array([(-.395, -.13, .075), (-.405, .0, .078), (-.41, .12, .082)]), [0, 0, 1.], .012, .012, REDONDO(6), K=LISO, C=hexa('#2F66C9')),
                   fitas(np.array([(-.392, -.17, .074), (-.395, -.13, .075)]), [0, 0, 1.], [.004, .012], [.004, .012], REDONDO(6), K=LISO, C=hexa('#F3F1EC'))]
    elif nome == 'tatiane':
        F = {**FORMA, 'labS': .021, 'labI': .027, 'jr': (.292, .30, .278), 'bochecha': .036, 'sobe': .018, 'sobi': .006, 'ah': .092}
        m = lambda P: linha(P, .345, -.02, -.36)
        t = T('#1C0E0A', '#6B4030')
        cab = H.liso(F, t, r, 1.02, 0, m, franja=9, janela=(.312, .30), n=seg, k=k, corpo=corpo, camadas=2 if alta else 1, pt=.60, larg=.100, reto=.010, volume=.046, onda=.006, vira=.16)
        ro = rosto(F, pele_, '#C01230', 'olho0', '#24130D', 4, S, rub, (fund(m), hexa('#3A2219')), some=esconde(m), morphs=mo, grosso=1.35, sombra_olho='#8A5A58')
        q = sup(np.array([.172]), np.array([-.165]), F, EXPR)[0]
        ro.append(H.segue(bola(q, (.0125, .006, .0125), 6, 4, K=LISO, C=hexa('#3A1C12')), ro[0].V, ro[0].S))
        ad = []
    elif nome == 'vitoria':
        F = {**FORMA, 'labS': .023, 'labI': .030, 'nlarg': .040, 'nariz': .072, 'asa': .72, 'bochecha': .036, 'ah': .088, 'sobe': .021}
        m = lambda P: linha(P, .320, .015, -.30, .012)
        t, no = T('#150C09', '#5A3A28'), (.285, .15, .385)
        cab = H.puxado(F, t, r, no, m, seg, int(38 * k), S=S, larg=.052 / k ** .8) + H.rabo(F, t, r, (.315, .165, .415), (.80, .12, .34), .92, 10 if alta else 5, .052 / k ** .4, .055, seg, None, cheio=1.05)
        ro = rosto(F, pele_, '#8C3A35', 'olho2', '#1A0F0B', 3, S, rub, (fund(m, .012, .045), hexa('#2C1A12')), some=esconde(m), morphs=mo, grosso=1.1)
        ouro = hexa('#F7B90A')
        q = norma(np.array([.80, .28, .55]))
        c = np.array([.318, .168, .418])
        ad = [fechada(c + .062 * (np.cos(a)[:, None] * norma(np.cross(q, [0, 0, 1.])) + np.sin(a)[:, None] * np.cross(norma(np.cross(q, [0, 0, 1.])), q)), np.cos(a)[:, None] * norma(np.cross(q, [0, 0, 1.])) + np.sin(a)[:, None] * np.cross(norma(np.cross(q, [0, 0, 1.])), q), .030, .020, np.array([(-1, 0), (-.8, .8), (.8, .8), (1, 0)]), K=LISO, C=ouro)
              for a in [np.arange(14 if alta else 8) * 2 * np.pi / (14 if alta else 8)]]
    elif nome == 'kethelyn':
        F = {**FORMA, 'cr': (.376, .43, .395), 'jr': (.268, .29, .275), 'bochecha': .020, 'queixo': .028, 'pesc': .106, 'nlarg': .033, 'nariz': .070}
        m = lambda P: linha(P, .320, .0, -.30)
        t, lo, no = T('#24140D', '#6B4630'), T('#B07C34', '#FFDC92'), (.10, .24, .43)
        cab = H.puxado(F, t, r, no, m, seg, int(42 * k), S=S, larg=.050 / k ** .8, volume=.040, off=.024, cor2=(lo, lambda i, a: i % 3 == 1))
        no2 = np.array([.125, .30, .505])
        cab += H.rabo(F, t, r, no2, (.42, .55, .62), .98, 11 if alta else 6, .054 / k ** .4, .060, seg + 1, corpo, cheio=1.0, cor2=(lo, lambda i, a: i % 3 == 1))
        ro = rosto(F, pele_, '#C4606A', 'olho0', '#2B1810', 3, S, rub, (fund(m, .012, .045), hexa('#4A3020')), some=esconde(m), morphs=mo)
        q = norma(np.array([.36, .56, .66]))
        x = norma(np.cross(q, [0, 0, 1.]))
        y = np.cross(x, q)
        a = np.arange(14 if alta else 8) * 2 * np.pi / (14 if alta else 8)
        d = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y
        onda = 1 + .10 * np.cos(a * 7)
        ad = oculos(F, '#17171D', .144, .0135, lados=6 if alta else 4, n=22 if alta else 12) + [fechada(no2 + d * .068 * onda[:, None] * (1 + dk) + q * dq, d, .026, .026, REDONDO(5), K=PANO, C=hexa('#FF3E93')) for dk, dq in ((0, -.012), (.02, .026))]
    elif nome in ('livia', 'cecilia'):
        liv = nome == 'livia'
        F = {**FORMA, **CRIANCA, **({} if liv else dict(jr=(.340, .325, .250), bochecha=.068, olho=.140, oz=-.045, sobz=.138, ah=.112))}
        m = (lambda P: linha(P, .285, -.04, -.36)) if liv else (lambda P: linha(P, .265, .0, -.30))
        t = T('#3A1C0E', '#A8653A') if liv else T('#4A2815', '#C08048')
        if liv:
            cab = H.cachos(F, t, r, m, int(92 * k ** .9), .66, .088 / k ** .35, 2.7, vol=.12, n=10 if alta else 6, lados=5 if alta else 4, S=S, corpo=corpo, borda=.50, casco_h=.17, topo=.5)
        else:
            cab = H.cachos(F, t, r, m, int(78 * k ** .9), .24, .066 / k ** .35, 1.5, vol=.02, n=7 if alta else 5, lados=5 if alta else 4, S=S, corpo=corpo, borda=.75, casco_h=.09, topo=.3)
        ro = rosto(F, pele_, '#C9545C' if liv else '#D0626A', 'olho3' if liv else 'olho4', '#4A2A18' if liv else '#6B4228', 3 if liv else 2, S, rub, (fund(m), hexa('#6B3E22' if liv else '#8A5A34')), some=esconde(m), morphs=mo, um_dente=not liv, grosso=1.0 if liv else .8)
        ad = []
        for l in ((-1, 1) if liv else (1,)):
            if liv:
                ad += laco_pano((l * .37, -.40, .47), .165, hexa('#F7B90A'), pontas=alta, giro=l * -.42, frente=(l * .42, -1, .30), miolo=hexa('#FF3E93'))
            else:
                ad += laco_pano((.24, -.42, .43), .135, hexa('#FF4F9E'), pontas=alta, giro=-.30, frente=(.35, -1, .45), miolo=hexa('#F7B90A'))
    else:
        F = {**FORMA, 'cr': (.385, .43, .39), 'jr': (.325, .31, .285), 'nariz': .098, 'nlarg': .046, 'ponte': .034, 'asa': .66, 'olho': .108, 'ah': .076, 'al': .060, 'aw': .100, 'pesc': .150, 'sobe': .027, 'sobz': .160, 'sobl': .112, 'bochecha': .024,
             'labS': .013, 'labI': .023, 'mz': -.232}
        m = lambda P: linha(P, .315, -.10, -.27, -.012)
        t = T('#2C170D', '#8A5834')
        flux = lambda P: P[:, 1] * .55 + P[:, 2] * .35 - P[:, 0] * .10
        cab = [H.casco(F, m, lambda P: .030 + .070 * ss(.10, .42, P[:, 2]) + .020 * ss(.0, -.35, P[:, 1]) * ss(.2, .4, P[:, 2]), t, S, flux, .0085, 7.5, claro=.36)]
        a = np.linspace(-1, 1, int(13 * k) + 1)
        for cam in range(2 if alta else 1):                                          # topete penteado para o lado
            n_ = len(a)
            d = norma(np.stack([-.30 + .42 * (a + 1) / 2 + .02 * cam, -.62 + .30 * cam + .05 * np.cos(a * 9), np.full(n_, .74 + .12 * cam)], -1))
            C = H.guias(cra(d, F) * (1.045 + .02 * cam), np.stack([.85 + .1 * a, -.55 + .45 * cam + .25 * np.cos(a * 7), np.full(n_, .75)], -1), .40 * r.uniform(.85, 1.15, n_), F, .075 + .018 * cam + .014 * np.cos(a * 11), .30, seg - 1, ombro=0)
            cab += [H.mecha(c, .058 / k ** .6, .030, t, r, ponta=.10, claro=(.25, .85)) for c in C]
        bm = lambda P: np.where(P[:, 1] < .12, H.barba_curta(P, F), -1)
        ro = rosto(F, pele_, '#B4605A', 'olho0', '#2E1A10', 0, S, rub, (fund(m), hexa('#5A3A26')), (lambda P: ss(-.035, .02, bm(P)), hexa('#5A3826')), some=esconde(m), morphs=mo)
        tb = T('#26130B', '#7A4A2A')
        flux = lambda P: np.arctan2(P[:, 0], -P[:, 1] + .02) * .5
        bz = lambda P: .030 + .055 * ss(-.24, -.42, P[:, 2]) * ss(.30, .05, np.abs(P[:, 0]))
        B = [H.casco(F, bm, bz, tb, S, flux, .0070, 11., claro=.32)]
        for j, (z0, mm, co, xm) in enumerate([(-.40, 9, .17, .17), (-.33, 9, .19, .235), (-.255, 8, .18, .285)][:3 if alta else 2]):
            mm = max(5, int(mm * k ** .5))
            for i in range(mm):
                u = -1 + 2 * (i + .5) / mm
                if abs(u) * xm < .06 and j == 2:
                    continue
                x = u * xm
                q = sup(np.array([x]), np.array([z0 + .09 * u * u]), F, EXPR)[0]
                d, c, cc = np.array([-x * .85, -.10, -1.]), [q * 1.03], co * r.uniform(.85, 1.12)
                for _ in range(seg - 3):
                    w = c[-1] + norma(d) * cc / (seg - 3)
                    R = raio(norma(w)[None], F)[0] + .052 + .012 * (i % 2)
                    w = w * max(1, R / np.linalg.norm(w)) if w[2] > -.44 else w
                    d = d + np.array([-w[0] * .6, .06, -.05])
                    c.append(w)
                c = np.array(c)
                B.append(H.mecha(c, .050 / k ** .5, .024, tb, r, raiz=.5, ponta=.12, claro=(.10, .62), normal=c - np.array([0, .02, -.12])))
        for l in (-1, 1):                                                            # bigode
            for i in range(4 if alta else 2):
                tt = np.linspace(0, 1, seg - 2)
                x = l * (.004 + .012 * i + (.150 - .012 * i) * tt)
                z = F['mz'] + .050 + .010 * (i % 2) - .010 * tt - .095 * tt ** 2.2 + .005 * i
                q = sup(x, z, F, EXPR)
                q[:, 1] -= .018 + .008 * (i % 2)
                B.append(H.mecha(q, .025 / k ** .4, .017, tb, r, raiz=.8, ponta=.2, claro=(.25, .60), normal=np.array([0, -1., .3])))
        base = ro[0]
        ro += [H.segue(b, base.V, base.S) for b in B]
        ad = []
    # orelhas: de quem o cabelo nao cobre
    ore = []
    if nome not in ('rachel', 'tatiane', 'livia'):
        for l in (-1, 1):
            o = orelha(F, l, 1.05 if nome == 'gustavo' else .92, 11 if alta else 7)
            o.K[:] = PELE
            o.C = hexa(pele_) * (np.array([1, .97, .97]) - .16 * G(((o.V - o.V.mean(0)) ** 2).sum(1), .030)[:, None] * [.6, 1.1, 1.1])
            ore.append(o)
    if nome == 'gustavo':
        H.escurece(cab, F, t, .62)
    else:
        H.escurece(cab, F, t, .55, .085 if nome not in ('livia', 'cecilia') else .20)
    return F, ro, cab, ad, ore


def corpo_de(nome, p, nivel):
    """roupa e pele em metros, ja com pesos"""
    g, s = GENTE[nome], p.c
    k = [.72, .22][nivel]
    pele_ = hexa(g['pele'])
    L = []
    if s.kid:
        barra = s.cr - .030
        vest = camiseta(s, int(2300 * k), .006, .58, hexa(g['blusa']), barra, cel='malha', folga=1.08, solta=.016, gola=22 if nivel == 0 else 12)
        cal = calca(s, int(1500 * k), .004, barra=s.cr * .60, cel='avental', short=True, cor=hexa(g['calca']))
        L += pernas_nuas(s, int(760 * k), pele_, z1=s.cr * .72)
        for l in (-1, 1):                                                            # meia branca caida
            z = np.linspace(s.zt * .75, s.zt + (.050 if l > 0 else .036) * (1.2 if nome == 'livia' else .8), 6 if nivel == 0 else 3)
            r = s.p['coxa'] * (.60 + .05 * np.sin(np.arange(len(z)) * 2.4))
            c = np.stack([np.full(len(z), l * s.px), np.full(len(z), s.y0 + .003), z], -1)
            m = fitas(c, [0, -1., 0], r, r * 1.04, REDONDO(12 if nivel == 0 else 7), K=PANO, C=hexa('#F6F4EF'))
            m.W = s.pesos(m.V, bracos=False)
            L.append(m)
    else:
        vest = camiseta(s, int((2500 if not g.get('avental') else 1900) * k), .007, .60 if nome == 'gustavo' else .54, hexa(g['blusa']), boca=1.36 if nome == 'gustavo' else 1.30, gola=22 if nivel == 0 else 12)
        cal = calca(s, int(2100 * k), cor=hexa(g['calca']))
    for q in vest[1:]:
        q.C *= .94
    L += vest + [cal]
    L += bracos(s, int(1700 * k), g.get('unha'), pele_, .0032 if nivel == 0 else .0042)
    L.append(pescoco(s, int(300 * k) + 60, pele_))
    L += tenis(s, g['tenis'], g['sola'], int([1200, 480][nivel]), laco=nivel == 0)
    if g.get('avental'):
        L += avental(s, p.veste, vies=g.get('vies', '#3A3B44'), nx=19 if nivel == 0 else 9, nz=18 if nivel == 0 else 11, fino=nivel == 0, bolso=True, logo=True)
    return L


def adereco_corpo(nome, p, nivel):
    s = p.c
    L = []
    if nome == 'gustavo' and nivel == 0:                                             # pano de prato no ombro
        f = lambda P: p.veste(P) - .006
        n = 13
        t = np.linspace(0, 1, n)
        x = -s.p['omb'] * .62
        o = np.stack([np.full(n, x * 1.0), s.y0 + np.cos(np.pi * t) * -.32, s.oz - .10 + .30 * np.sin(np.pi * t)], -1)
        al = np.stack([np.full(n, x), np.full(n, s.y0 + .01), np.full(n, s.oz - .05) - .11 * np.abs(np.cos(np.pi * t))], -1)
        m = 6
        G_ = []
        for j in range(m):
            dx = (j / (m - 1) - .5) * .105
            q = lancar(f, o + [dx, 0, 0], norma(al - o))
            G_.append(q + norma(o - al) * (.003 * np.sin(j * 2.4 + t * 3)[:, None] + .001))
        G_ = np.stack(G_, 1)
        for _ in range(3):
            G_[1:-1] = .5 * G_[1:-1] + .25 * (G_[2:] + G_[:-2])
        V = G_.reshape(-1, 3)
        Fc = tris([(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(n - 1) for j in range(m - 1)])
        N = normais(V, Fc)
        if (N * (V - [x, s.y0, s.oz - .06])).sum() < 0:
            Fc, N = Fc[:, ::-1], -N
        tt = np.repeat(t, m)
        c = np.where((np.abs(tt - .09) < .035)[:, None] | (np.abs(tt - .91) < .035)[:, None], hexa('#D8182B'), hexa('#F2EDE2'))
        L += [Peca(V + N * .002, Fc, N, C=c), Peca(V - N * .002, Fc[:, ::-1], -N, C=c * .8)]
    if nome == 'vitoria' and nivel == 0:                                             # lixa de unha saindo do bolso do avental
        z = s.cr + .055 * s.s + .0625 * s.s
        c = lancar(lambda P: p.veste(P) - .013, np.array([[.050, -.5, z]]), np.array([[0, 1., 0]]))[0]
        L.append(fitas(np.array([c + [-.006, .004, -.05], c + [.001, 0, 0], c + [.012, -.002, .062]]), [0, -1., 0], .0075, .0016, RETO, K=LISO, C=hexa('#E8A08C')))
    for q in L:
        q.W = s.pesos(q.V, saia=1. if nome == 'vitoria' else 0., bracos=.8)
    return L


def faz(nome, publica=True):
    t0 = time.time()
    exporta.limpa()
    med = {**E_[nome], **GENTE[nome]['m']}
    r, comp = CABELO_OSSO[nome]
    hc = med['cab']
    zc = med['altura'] - hc + .455 * hc
    med['cabelo'] = ((r[0] * hc, r[1] * hc + .01 * med['altura'] / 1.7, zc + r[2] * hc), comp * hc)
    F0 = {**FORMA, **(CRIANCA if med.get('crianca') else {})}
    med['olho'] = (F0['ox'], -F0['oy'], F0['oz'])
    p = Pessoa(med)
    s, g = p.c, GENTE[nome]
    folga = .012 if g.get('avental') or nome == 'gustavo' else .010
    p.veste = lambda P: umin(np.minimum(s.tronco(P, .010 + .013 * s.s * ss(s.ci + .12 * s.s, s.cr, P[..., 2]), s.cr - .012 * s.s, s.ch), np.minimum(s.perna(P, 1, .004), s.perna(P, -1, .004))),
                             np.minimum(s.manga(P, 1, s.L1 * .5, .006), s.manga(P, -1, s.L1 * .5, .006)), .04 * s.s)
    # o osso do olho precisa bater com o rosto de verdade
    niv = {}
    for nivel, (S, k) in enumerate(((2, 1.), (1, .5))):
        F, ro, cab, ad, ore = cabeca_de(nome, p, S, k)
        ol = {}
        for l, q in ((-1, '_R'), (1, '_L')):
            c = olhoc(F, l) * hc + p.o
            ol['olho' + q] = c
        for q in ro:
            p.mundo(q)
        for q in ro:
            if q.K[0] == OLHO:
                q.W = {'olho_L' if q.V[:, 0].mean() > 0 else 'olho_R': np.ones(len(q.V))}
            else:
                p.pesa_pele(q) if q.K[0] == PELE else p.pesa_cabeca(q)
        solto = dict(rachel=.9, tatiane=.55, vitoria=.95, kethelyn=.95, livia=.55, cecilia=.2, gustavo=0.)[nome]
        for q in cab:
            p.mundo(q)
            z0 = r[2]
            if nome in ('vitoria', 'kethelyn'):                                      # so o rabo balanca
                longe = np.linalg.norm(((q.V - p.o) / hc)[-1]) > np.linalg.norm(((q.V - p.o) / hc)[0]) + .05
                p.pesa_cabeca(q, 0)
                if longe:
                    d = np.linalg.norm((q.V - p.o) / hc - np.array(r), axis=1)
                    w = ss(.06, .30, d)
                    u = np.clip(d / comp, 0, 1) * 3
                    w1, w3 = ss(1.6, .8, u), ss(1.6, 2.4, u)
                    q.W = {'cabeca': 1 - w, 'cabelo1': w * w1, 'cabelo2': w * np.clip(1 - w1 - w3, 0, 1), 'cabelo3': w * w3}
            else:
                p.pesa_cabeca(q, solto, z0, z0 - comp)
        for q in ad + ore:
            p.mundo(q)
            p.pesa_cabeca(q)
        co = corpo_de(nome, p, nivel) + ore + adereco_corpo(nome, p, nivel)
        gr = dict(corpo=co, rosto=ro, cabelo=cab, oculos=ad)
        sombreia(s, gr, ('oculos',))
        niv[nivel] = gr
        if '--conta' in sys.argv:
            print([(q.tri, int(q.K[0])) for q in ro], [(q.tri, int(q.K[0])) for q in co], len(cab))
        print(nome, 'nivel', nivel, {k_: sum(q.tri for q in L) for k_, L in gr.items()}, round(time.time() - t0, 1), 's', flush=True)
    med['olho'] = tuple((np.array(ol['olho_L']) - p.o) / hc)
    med['soquetes'] = soquetes(p)
    arm = esqueleto.cria(med)
    mat = bpy.data.materials.new('mat_gente')
    ob = [objeto(junta(L), 'm_' + k_, arm, esqueleto.DEFORMAM, mat) for k_, L in niv[0].items() if L]
    um = junta([q for L in niv[1].values() for q in L])
    for n in MORPHS1:
        um.S.setdefault(n, np.zeros_like(um.V))
    ob.append(objeto(um, 'm_lod1', arm, esqueleto.DEFORMAM, mat))
    ob.append(objeto(lod2(um, s, 1380), 'm_lod2', arm, esqueleto.DEFORMAM, mat))
    bruto = exporta.malhas('gente', nome + '.glb', ob)
    print(nome, 'bruto', os.path.getsize(bruto) // 1024, 'KB', round(time.time() - t0, 1), 's', flush=True)
    return exporta.publica(bruto, 'gente/%s.glb' % nome) if publica else True


def lod2(um, s, alvo):
    e = s.H / 1.7
    sem = Peca(um.V, um.F, um.N, um.C, um.K, um.U, um.W)
    olho = sem.filtra(sem.K[sem.F[:, 0]] == OLHO)
    corpo = sem.filtra(sem.K[sem.F[:, 0]] != OLHO)
    q = bonecao(corpo, alvo - 40, .0105 * e ** .5, corpo, s)
    pesos_perto(q, corpo)
    L = [q]
    for l, n in ((1, 'olho_L'), (-1, 'olho_R')):                                     # olhos: um disco escuro com branco, legivel a 20 px
        o = olho.filtra((olho.V[olho.F[:, 0], 0] * l) > 0)
        c, r = o.V.mean(0), .115 * s.hc
        y = o.V[:, 1].min() - .003
        for rr, cor, dy in ((.92, '#F2EBE4', 0), (.60, '#1A0F0B', .0012)):
            a = np.arange(7) * 2 * np.pi / 7
            V = np.stack([c[0] + np.cos(a) * r * rr, np.full(7, y - dy) + (np.abs(c[0] + np.cos(a) * r * rr) - abs(c[0])) * .25, c[2] + np.sin(a) * r * rr * .85], -1)
            d = Peca(V, tris([list(range(7))]), np.tile([0, -1., 0], (7, 1)), C=hexa(cor), K=LISO)
            d.W = {'cabeca': np.ones(7)}
            L.append(d)
    return junta(L)


def soquetes(p):
    """na superficie da roupa de verdade: cintura na frente e atras, bolso direito, lado esquerdo"""
    s, e = p.c, p.c.s
    z = s.ci - .02 * e
    f = p.veste
    q = lambda o, d: lancar(lambda P: f(P) - .004, np.array([o], float), norma(np.array([d], float)))[0]
    return {'soq_cinturaF': tuple(q((0, -.6, z), (0, 1, 0))), 'soq_cinturaT': tuple(q((0, .6, z), (0, -1, 0))),
            'soq_bolso': tuple(q((-s.p['qua'] * .9, -.5, s.zq + .01), (.35, 1, 0))), 'soq_bolsa': tuple(q((.6, .02, s.zq), (-1, 0, 0)))}


if __name__ == '__main__':
    nomes = [a for a in sys.argv[1:] if not a.startswith('--')]
    nomes = nomes[0].split(',') if nomes else list(GENTE)
    ok = [faz(n, '--sem-publicar' not in sys.argv) for n in nomes]
    sys.exit(0 if all(ok) else 1)
