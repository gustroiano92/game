"""Corpo vestido como distancia com sinal: tronco, pernas, mangas, maos, tenis, avental. Medidas em metros, pessoa olhando para -Y.
Corpo(p) guarda as juntas (comum/esqueleto.py) e o campo de pesos: o peso e funcao do lugar, entao manga, braco, alca e avental dobram juntos."""
import math

import atlas
import esqueleto
from base import *

D38 = np.array([math.sin(esqueleto.BRACO), 0, -math.cos(esqueleto.BRACO)])
PALMA = np.array([-math.cos(esqueleto.BRACO), 0, -math.sin(esqueleto.BRACO)])


class Corpo:
    def __init__(s, p):
        s.p = p
        s.M = {n: (np.array(a), np.array(b)) for n, (a, b, _) in esqueleto.medidas(p).items()}
        J = lambda n: s.M[n][0]
        s.H, s.hc = p['altura'], p['cab']
        s.s = s.H / 1.66
        s.ch = s.H - s.hc
        s.kid = p.get('crianca', False)
        s.hq, s.y0 = J('quadril')[2], J('quadril')[1]
        k = s.hq / .92
        s.cr = (.80 if not s.kid else .775) * k                     # gancho
        s.ci = s.hq + (s.ch - s.hq) * .26                           # cintura
        s.oz, s.ox = J('braco_L')[2], J('braco_L')[0]
        s.L1 = np.linalg.norm(J('antebraco_L') - J('braco_L'))
        s.L2 = np.linalg.norm(J('mao_L') - J('antebraco_L'))
        s.px, s.zj, s.zt = J('coxa_L')[0], J('perna_L')[2], J('pe_L')[2]
        s.zq = J('coxa_L')[2]
        s.km = p['mao']

    # ---------- formas ----------
    def tronco(s, P, g=0., baixo=None, alto=None):
        """tronco do quadril a base do pescoco; g engorda por igual"""
        p, h = s.p, s.ch - s.hq
        z = P[..., 2]
        om, ci, qu, a = p['omb'], p['cin'], p['qua'], s.s
        zz = np.clip(z, s.cr - .12, s.ch)
        rx, yf, yb, yc = curva(zz, [
            (s.cr - .12, qu * .99, qu * .70, qu * .80, 0),
            (s.cr + .02 * a, qu * 1.02, qu * .74, qu * .86, 0),
            (s.hq, qu * .99, qu * .74, qu * .82, 0),
            (s.ci, ci, ci * .78, ci * .76, 0),
            (s.hq + .52 * h, om * .80, om * .60, om * .60, .002),
            (s.oz - .055 * a, om * .86, om * .60, om * .62, .004),
            (s.oz - .005 * a, om * .80, om * .47, om * .56, .010),
            (s.oz + .030 * a, om * .56, om * .33, om * .44, .014),
            (s.oz + .052 * a, s.hc * .26, s.hc * .235, s.hc * .25, .016),
            (s.ch, s.hc * .17, s.hc * .17, s.hc * .17, .02)])
        if p.get('bar'):
            b = p['bar']
            q = G(zz - (s.hq + .20 * h), .24 * h)
            yf = yf + b * q
            rx = rx + b * .42 * q
        z0 = s.cr - .015 if baixo is None else baixo
        z1 = s.oz + .055 * a if alto is None else alto
        d = torno(P[..., 0], P[..., 1] - s.y0 - yc, z, z0, z1, rx + g, yf + g, yb + g, 2.25)
        if p.get('busto'):
            b = p['busto']
            for l in (-1, 1):
                c = (l * om * .40, s.y0 - om * .60 + b * .50, s.hq + .56 * h)
                d = umin(d, esfera(P, c, (b * 1.42, b * 1.12, b * 1.36)) - g, .045 * a)
        return d

    def perna(s, P, l, g=0., z0=None, z1=None, largo=1., reto=0.):
        """coxa, joelho, batata. largo: folga em proporcao; reto 0..1: pano cai reto do joelho para baixo"""
        r, z = s.p['coxa'], P[..., 2]
        zz = np.clip(z, 0, s.zq + .05)
        t = [(0, .50, .50, .50, 0), (s.zt, .47, .47, .52, .004), (s.zj * .72, .70, .62, .80, .012), (s.zj - .03 * s.s, .72, .70, .72, .002), (s.zj + .03 * s.s, .77, .78, .72, -.002),
             (s.zj + .55 * (s.cr - s.zj), .93, .96, .92, 0), (s.cr, 1.05, 1.02, 1.05, .002), (s.zq + .05, 1.02, .98, 1.08, .002)]
        rx, yf, yb, yc = curva(zz, t)
        if reto:
            f = ss(s.zj + .10 * s.s, s.zj - .06 * s.s, zz) * reto
            rx, yf, yb = [v * (1 - f) + .80 * f for v in (rx, yf, yb)]
        cx = l * (s.px + (s.p.get('pe_x', 1.) - 1) * s.px * ss(s.zq, s.zt, zz))
        return torno(P[..., 0] - cx, P[..., 1] - s.y0 - yc * s.s, z, s.zt if z0 is None else z0, s.zq + .04 if z1 is None else z1, rx * r * largo + g, yf * r * largo + g, yb * r * largo + g, 2.1)

    def local(s, P, l):
        """coordenadas do braco: u ao longo, v para a frente, w para a palma; origem no ombro"""
        q = P - s.M['braco_L' if l > 0 else 'braco_R'][0]
        d = D38 * [l, 1, 1]
        w = PALMA * [l, 1, 1]
        return q @ d, -q[..., 1], q @ w

    def do_local(s, u, v, w, l):
        return s.M['braco_L' if l > 0 else 'braco_R'][0] + np.multiply.outer(u, D38 * [l, 1, 1]) + np.multiply.outer(v, [0, -1., 0]) + np.multiply.outer(w, PALMA * [l, 1, 1])

    def manga(s, P, l, ate, g=0., boca=1.3, folga=1.):
        """ate: comprimento em metros; boca: abertura em raios de braco. A manga nasce caida: o ombro e um elipsoide dentro do tronco"""
        r, a = s.p['braco'] * folga, s.s
        u, v, w = s.local(P, l)
        uu = np.clip(u, -.05 * a, ate)
        rr, = curva(uu, [(-.05 * a, r * .95), (0, r * 1.28), (.05 * a, r * 1.34), (s.L1 * .75, r * 1.18), (s.L1 * 1.05, r * 1.10), (s.L1 + s.L2 * .5, r * 1.05), (s.L1 + s.L2 + .02, r * .84)] if ate > s.L1 * 1.1 else
                    [(-.05 * a, r * .95), (0, r * 1.28), (.05 * a, r * 1.36), (ate, r * boca)])
        return torno(v, w + .004 * a, u, -.05 * a, ate, rr * 1.06 + g, rr + g, None, 2., .005)

    def pele_braco(s, P, l):
        """braco, antebraco e mao numa forma so: punho sem degrau"""
        p, r, m, Lw = s.p, s.p['braco'], s.km, s.L1 + s.L2
        u, v, w = s.local(P, l)
        uu = np.clip(u, 0, Lw + .03 * m)
        rv, rw = curva(uu, [(0, r * 1.06, r * 1.0), (s.L1 * .55, r * .98, r * .96), (s.L1, r * .90, r * .84), (s.L1 + s.L2 * .25, r * .95, r * .88), (s.L1 + s.L2 * .62, r * .76, r * .68), (Lw, max(r * .66, .0205 * m), max(r * .52, .0165 * m)), (Lw + .03 * m, .026 * m, .0150 * m)])
        d = torno(v, w, u, .04 * s.s, Lw + .03 * m, rv, rw, None, 2., .01)
        q = np.stack([u - Lw, v, w], -1) / m
        return umin(d, s.mao(q) * m, .022 * m)

    def mao(s, q):
        """mao no referencial do punho, em metros de adulto: u dedos, v polegar, w palma"""
        u, v, w = q[..., 0], q[..., 1], q[..., 2]
        uu = np.clip(u, 0, .095)
        rv, rw = curva(uu, [(0, .0230, .0165), (.030, .0335, .0170), (.062, .0400, .0150), (.088, .0385, .0125), (.095, .0370, .0115)])
        d = torno(v + .001, w - .001, u, .002, .092, rv, rw, None, 2.6, .012)
        d = umin(d, capsula(q, (.016, .020, .004), (.040, .028, .008), .0145, .0130), .012)                  # base do polegar
        d = umin(d, esfera(q, (.030, -.022, .006), (.026, .012, .010)), .010)
        for v0, v1, L, r in ((.0285, .0345, .076, .0104), (.0095, .0110, .084, .0107), (-.0095, -.0120, .078, .0103), (-.0270, -.0340, .062, .0092)):
            a, b, c = np.array([.080, v0, 0]), np.array([.080 + L * .52, (v0 + v1) / 2, .0012]), np.array([.080 + L - r, v1, .0055])
            e = np.minimum(capsula(q, a, b, r, r * .97), capsula(q, b, c, r * .97, r * .80))
            d = umin(d, e, .006)
        a, b, c = np.array([.024, .024, .005]), np.array([.0535, .0535, .006]), np.array([.0755, .0725, .007])
        return umin(d, np.minimum(capsula(q, a, b, .0135, .0120), capsula(q, b, c, .0120, .0092)), .010)

    # ---------- pesos ----------
    def pesos(s, P, saia=0., lr=.018, bracos=True):
        """{osso: peso} em qualquer ponto do espaco. saia 0..1: quanto o pano abaixo do quadril cai do quadril em vez de seguir a coxa; lr: largura da troca entre as pernas"""
        J = lambda n: s.M[n][0]
        a = s.s
        x, z = P[:, 0], P[:, 2]
        W = {n: np.zeros(len(P)) for n in esqueleto.DEFORMAM}
        resto = np.ones(len(P))
        for l, q in ((1, '_L'), (-1, '_R')) if bracos else ():          # bracos=.8: roupa sem manga comprida; o que passa perto da mao nao e dela
            u, v, w = s.local(P, l)
            rho = np.hypot(v, w)
            r = s.p['braco']
            lado = l * (x - l * s.ox) * .97 - (z - s.oz) * -.10
            m = ss(-.030 * a, .042 * a, lado) * ss(r * 2.6 + .02 * a, r * 1.45, rho)
            m = np.maximum(m, ss(.05 * a, .10 * a, u) * ss(r * 2.3 + .012, r * 1.6 + .01, rho) * (l * x > s.ox * .8))
            m = np.maximum(m, (u > s.L1 + s.L2 - .03 * a) & (l * x > s.ox) & (rho < .11 * s.km))
            if bracos is not True:
                m = m * ss(s.L1 * bracos * 1.25, s.L1 * bracos, u)
            e1 = ss(s.L1 - .040 * a, s.L1 + .040 * a, u)
            e2 = ss(s.L1 + s.L2 - .028 * a, s.L1 + s.L2 + .018 * a, u)
            W['braco' + q] += m * (1 - e1)
            W['antebraco' + q] += m * e1 * (1 - e2)
            h = m * e2
            k = s.km
            uu, vv = (u - s.L1 - s.L2) / k, v / k
            pol = ss(.0, .010, vv - .0235 - np.clip(uu - .080, 0, 1) * 2.2 - np.clip(.018 - uu, 0, 1) * 3) * ss(.014, .034, uu + vv * .55) * (uu < .092)
            p2 = ss(.066, .078, (uu + vv) * .72)
            W['polegar1' + q] += h * pol * (1 - p2)
            W['polegar2' + q] += h * pol * p2
            h = h * (1 - pol)
            f1, f2 = ss(.076, .094, uu), ss(.113, .128, uu)
            ind = ss(.0170, .0210, vv - (uu - .08) * .04)
            for n, i in (('indicador', ind), ('dedos', 1 - ind)):
                W[n + '1' + q] += h * i * f1 * (1 - f2)
                W[n + '2' + q] += h * i * f2
            W['mao' + q] += h * (1 - f1)
            resto = resto * (1 - m)
            c = ss(.02 * a, s.ox, l * x) * ss(s.oz - .10 * a, s.oz - .005 * a, z) * .75 * resto
            W['clavicula' + q] += c
            resto = resto - c
        # tronco
        cad = ['quadril', 'coluna1', 'coluna2', 'peito', 'pescoco', 'cabeca']
        lim = [ss(J(n)[2] - f * a, J(n)[2] + f * a, z) for n, f in zip(cad[1:], (.045, .045, .045, .020, .014))]
        sobe = np.ones(len(P))
        for i, n in enumerate(cad):
            prox = lim[i] if i < 5 else 0
            W[n] += resto * sobe * (1 - prox)
            sobe = sobe * prox
        # pernas tiram do quadril
        ze = z - np.clip(np.abs(x) / s.p['qua'], 0, 1.1) * .055 * a
        g = ss(s.zq + .035 * a, s.cr - .045 * a, ze)
        if saia:
            desce = ss(s.zq + .06 * a, s.cr - .16 * a, z)
            g = g * (1 - saia) + saia * .62 * desce
            lr = lr * (1 - saia) + saia * s.p['qua'] * .85
        g = g * W['quadril']
        W['quadril'] = W['quadril'] - g
        for l, q in ((1, '_L'), (-1, '_R')):
            m = g * ss(-lr, lr, l * x)
            j = ss(s.zj + .05 * a, s.zj - .05 * a, z) * (1 - .55 * saia)
            t = ss(s.zt + .020 * a, s.zt - .018 * a, z)
            yp = J('ponta_L')[1]
            f = ss(yp + .022 * a, yp - .018 * a, P[:, 1]) * t
            W['coxa' + q] += m * (1 - j)
            W['perna' + q] += m * j * (1 - t)
            W['pe' + q] += m * j * (t - f)
            W['ponta' + q] += m * j * f
        return {n: w for n, w in W.items() if w.max() > .01}

    def aspecto(s, P, cima=False):
        return P


# ---------- dobras: so onde ha causa ----------
def dobra(P, c, eixo, amp, passo, raio, giro=1.7, fase=0.):
    c = np.asarray(c, float)
    e = norma(np.asarray(eixo, float))
    d = P - c
    h = d @ e
    lateral = np.linalg.norm(d - np.multiply.outer(h, e), axis=-1)
    return amp * np.sin(h / passo * 6.283 + np.sin(np.arctan2(d[..., 1], d[..., 0]) + fase) * giro + fase) * G((h * h + (lateral * .55) ** 2), raio)


def dobras_pano(s, P, axila=1., cintura=1.):
    a, r = s.s, 0
    for l in (-1, 1):
        r = r + dobra(P, (l * s.p['omb'] * .80, s.y0 - .05 * a, s.oz - .085 * a), (l * .55, .15, .85), .0042 * a * axila, .036 * a, .055 * a, 1.2, l)
        r = r + dobra(P, (l * s.p['omb'] * .80, s.y0 + .06 * a, s.oz - .075 * a), (l * .5, -.15, .9), .0042 * a * axila, .038 * a, .055 * a, 1.2, l + 1)
        r = r + dobra(P, (l * s.p['cin'], s.y0, s.ci - .01 * a), (l * .25, 0, 1), .0040 * a * cintura, .040 * a, .055 * a, 2.0, 2 * l)
    return r


def dobras_calca(s, P, joelho=1., barra=1.):
    a, r = s.s, 0
    for l in (-1, 1):
        r = r + dobra(P, (l * s.px, s.y0 + .02 * a, s.zj - .005 * a), (l * .15, .2, 1), .0050 * a * joelho, .036 * a, .050 * a, 1.9, l)
        r = r + dobra(P, (l * s.px, s.y0, s.zt + .050 * a), (0, .12, 1), .0062 * a * barra, .029 * a, .034 * a, 1.2, l * 2)
        r = r + dobra(P, (l * s.px * .75, s.y0 - .05 * a, s.cr + .03 * a), (l * .85, 0, .6), .0040 * a, .034 * a, .045 * a, 1.0, l)
    return r


# ---------- UV de tubo: um giro inteiro cabe na celula, com a emenda atras (ou dentro) ----------
def uv_tubo(P, cel, ang, alt, z0, z1, dentro=True):
    """ang: angulo por ponto (0 = frente), alt: altura por ponto; cel: retangulo do atlas"""
    A = ang[P.F] / (2 * np.pi)
    A = A - np.round(A - A[:, :1])                       # emenda resolvida por triangulo
    A = A - np.round(A.mean(1, keepdims=True))
    v = 1 - np.clip((alt[P.F] - z0) / (z1 - z0), 0, 1)
    P.U = atlas.em(cel, np.clip(A + .5, 0, 1), v)
    return P


# ---------- pecas ----------
def bracos(s, alvo=1500, unha=None, cor=None, h=.0030, ate=None, desde=.09):
    """os dois bracos com maos. desde: onde a manga ja cobre (fracao do braco)"""
    L = []
    for l in (1,):
        f = lambda P: np.maximum(s.pele_braco(P, l), desde * s.s - s.local(P, l)[0])
        o, m = s.M['braco_L'][0], s.M['mao_L'][0] + D38 * .175 * s.km
        a, b = np.minimum(o, m) - .098 * s.km - .01, np.maximum(o, m) + .098 * s.km + .01
        P = esculpe(f, a, b, h * max(.62, s.km), alvo // 2, lambda V: ss(.0, .07, s.local(V, l)[0] - s.L1 - s.L2) * .55 + .1)
        P.K[:] = PELE
        if cor is not None:
            P.C[:] = cor
        u, v, w = s.local(P.V, l)
        k = s.km
        uu, vv, ww = (u - s.L1 - s.L2) / k, v / k, w / k
        nos = G((uu - .083) ** 2 + np.minimum.reduce([(vv - c) ** 2 for c in (.0285, .0095, -.0095, -.027)]), .0065) * (ww < 0) + G((u - s.L1) ** 2 + (w + s.p['braco']) ** 2, .022) * .8
        P.C *= 1 - np.clip(nos, 0, 1)[:, None] * np.array([.03, .11, .11])
        entre = (uu > .07) & (uu < .15)
        P.C[entre] *= 1 - .10 * np.clip(np.abs(P.N[entre, 1:2]), 0, 1) * [.5, 1, 1]
        pol = (vv > .055) & (uu < .10)
        fim = [(.080 + a, c) for a, c in ((.076, .0335), (.084, .011), (.078, -.012), (.062, -.034))]
        un = np.zeros(len(P.V))
        for e, c in fim:
            un = np.maximum(un, ss(.0145, .0115, np.abs(uu - e + .009)) * ss(.0085, .0065, np.abs(vv - c)))
        un = un * (ss(-.0005, -.003, ww)) * ~pol
        q = np.stack([uu, vv, ww], -1) - [.071, .069, .005]
        un = np.maximum(un, ss(.0115, .008, np.linalg.norm(q, axis=1)) * ss(-.2, -.6, P.N @ PALMA) * pol)
        P.C = P.C * (1 - un[:, None]) + un[:, None] * (hexa(unha) if unha else np.clip(P.C * [1.06, .96, .96] + .03, 0, 1))
        L += [P, P.copia().move(lambda V: V * [-1, 1, 1])]
        L[1].F = L[1].F[:, ::-1]
        L[1].U = L[1].U[:, ::-1]
    for p in L:
        p.W = s.pesos(p.V)
    return L


def pernas_nuas(s, alvo=700, cor=None, z1=None, z0=None):
    L = []
    top = z1 or s.cr - .02 * s.s
    for l in (-1, 1):
        f = lambda P: s.perna(P, l, z0=z0 if z0 is not None else s.zt * .9, z1=top)
        c = s.M['coxa_L'][0] * [l, 1, 1]
        r = s.p['coxa'] * 1.35
        P = esculpe(f, (c[0] - r, c[1] - r, .02), (c[0] + r, c[1] + r, top + .02), .007 * s.s ** .5, alvo // 2, K=PELE, C=cor)
        x = P.V - [l * s.px, s.y0, s.zj]
        P.C *= 1 - (G((x * [1, .7, 1.2]) @ np.eye(3) @ np.array([0, 0, 1]), .028 * s.s) * ss(0, -.03, x[:, 1]))[:, None] * np.array([.02, .10, .10])
        P.W = s.pesos(P.V, bracos=False)
        L.append(P)
    return L


def calca(s, alvo=2400, g=.004, reto=.0, barra=None, largo=1.06, cos=True, cel='jeans', short=False, cor=None, K=BAIXO, dobras=1.):
    """calca comprida ou curta (barra: altura em metros)"""
    a = s.s
    fim = barra if barra is not None else s.zt - .012 * a
    top = s.ci - .012 * a if cos else s.hq + .02 * a
    def f(P):
        q = s.tronco(P, g - .004 * a, s.cr - .005 * a, top)
        for l in (-1, 1):
            lg = 1.20 if short else largo
            q = umin(q, s.perna(P, l, g, fim, None, lg, reto), .030 * a)
        q = q + (dobras_calca(s, P, dobras * (not short), dobras * (not short)) if dobras else 0)
        return q
    r = s.p['qua'] * 1.35 + s.p.get('bar', 0)
    P = esculpe(f, (-r - .02, -r, fim - .02), (r + .02, r, top + .02), .0075 * a ** .5, alvo, K=K, C=cor)
    x, y, z = P.V.T
    perna = z < s.cr + .01 * a
    lado = np.where(x > 0, 1, -1)
    ang_p = np.arctan2((x - lado * s.px) * lado, -(y - s.y0))
    ang_q = np.arctan2(x, -(y - s.y0))
    fq = perna[P.F].mean(1) > .5
    U1 = uv_tubo(P, cel + '_perna', ang_p, z, fim, s.cr).U if cel else None
    if cel:
        U2 = uv_tubo(P, cel + '_quadril', ang_q, z, s.cr, top).U
        P.U = np.where(fq[:, None, None], U1, U2)
    P.W = s.pesos(P.V, lr=.022 * a, bracos=False)
    return P


def camiseta(s, alvo=2600, g=.007, manga=.56, cor=None, barra=None, gola=22, cel='malha', corGola=None, folga=1.0, solta=.012, K=CIMA, boca=1.34, dobras=1., decote=0.):
    a = s.s
    fim = s.cr - .012 * a if barra is None else barra
    ate = s.L1 * manga
    zg = s.oz + .043 * a                                                   # gola: plano inclinado para a frente
    corte = lambda P: P[..., 2] - zg - (P[..., 1] - s.y0) * (.34 + decote)
    def f(P):
        z = P[..., 2]
        solto = g + solta * a * ss(s.ci + .12 * a, fim, z)
        q = s.tronco(P, solto, fim, s.ch)
        for l in (-1, 1):
            q = umin(q, s.manga(P, l, ate, g * .6, boca, folga), .040 * a)
        q = q + dobras_pano(s, P, dobras, dobras)
        return umax(q, corte(P), .006 * a)
    r = s.p['qua'] * 1.35 + s.p.get('bar', 0) * 1.2 + .03
    x = s.ox + (ate + .06 * a) * .62 + .09 * a
    P = esculpe(f, (-x, -r, fim - .02), (x, r, s.ch), .0080 * a ** .5, alvo, lambda V: .15 + .35 * ss(s.ci, s.oz, V[:, 2]), K=K, C=cor)
    P.W = s.pesos(P.V, lr=.05 * a, bracos=max(1., manga) if manga > .9 else .9)
    m = P.W.get('braco_L', 0) + P.W.get('braco_R', 0)
    if cel:
        x, y, z = P.V.T
        U1 = uv_tubo(P, cel, np.arctan2(x, -(y - s.y0)), z, fim, zg).U
        P.U = U1
    L = [P]
    if gola:
        L.append(anel_gola(s, lambda Q: s.tronco(Q, g, s.cr, s.ch) + dobras_pano(s, Q, dobras, dobras), corte, .0085 * a, .0050 * a, cor=corGola if corGola is not None else cor, K=K, n=gola))
    return L


def anel_gola(s, f, corte, larg, esp, cor=None, K=CIMA, n=22, sobe=.0):
    """gola colada no contorno real da borda: para cada angulo, o ponto onde o tronco cruza o plano da gola"""
    t = np.arange(n) * 2 * np.pi / n
    d = np.stack([np.sin(t), -np.cos(t), 0 * t], -1)
    lo, hi = np.full(n, .02 * s.s), np.full(n, .30 * s.s)
    c = np.array([0, s.y0 + .006, 0])
    def ponto(r):
        p = c + d * r[:, None]
        p[:, 2] = 0
        p[:, 2] = -corte(p)
        return p
    for _ in range(22):
        m = (lo + hi) / 2
        dentro = f(ponto(m)) < 0
        lo, hi = np.where(dentro, m, lo), np.where(dentro, hi, m)
    C = ponto(lo) + [0, 0, sobe - larg * .15]
    nn = norma(d + [0, 0, .75])
    P = fechada(C, nn, larg, esp, np.array([(-1, -.6), (-.75, .7), (0, 1), (.75, .7), (1, -.6)]), K=K, C=cor)
    P.W = s.pesos(P.V, bracos=False)
    return P


def pescoco(s, alvo=360, cor=None, desce=.075):
    """pescoco e o comeco do peito, por baixo da gola; o topo entra na cabeca"""
    a, r = s.s, s.p.get('pesc', .125) * s.hc
    y1 = s.y0 + .012 * a
    def f(P):
        z = P[..., 2]
        rx, = curva(np.clip(z, s.oz - .05, s.ch + .05), [(s.oz - .05, r * 1.9), (s.oz + .020 * a, r * 1.42), (s.oz + .05 * a, r * 1.10), (s.ch - .02 * a, r), (s.ch + .05, r * 1.02)])
        yc = y1 + .10 * np.clip(s.ch - z, 0, 1)*.3
        q = torno(P[..., 0], P[..., 1] - yc, z, s.oz - .03 * a, s.ch + .030 * a, rx, rx * .97)
        return umin(q, s.tronco(P, -.004 * a, s.oz - desce * a, s.oz + .055 * a), .03 * a)
    b = s.p['omb']
    P = esculpe(f, (-b, -b, s.oz - desce * a - .02), (b, b, s.ch + .05), .006 * a ** .5, alvo, K=PELE, C=cor)
    P = P.filtra(P.V[P.F].mean(1)[:, 2] > s.oz - (desce - .008) * a)
    P.W = s.pesos(P.V, bracos=False)
    return P


def tenis(s, cor='#f3f1ec', sola='#ffffff', alvo=1000, laco=True, tipo='tenis', K=None):
    """cabedal, sola, cadarco e biqueira. tipo: tenis, sapato, chinelo, sandalia"""
    c = (.158 if not s.kid else .172) * s.H
    y0 = s.M['pe_L'][0][1]
    w0 = .0435 * s.s * (.92 if s.p['coxa'] < .058 else 1.) * (1.12 if s.kid else 1)
    def contorno(y, l):
        t = np.clip((y - y0 + c * .74) / c, 0, 1)                          # 0 bico, 1 calcanhar
        w, m = curva(t, [(0, .30, .10), (.04, .62, .09), (.14, .92, .06), (.32, 1.06, 0), (.55, .90, -.06), (.80, .80, -.02), (.94, .68, 0), (1, .36, 0)])
        return t, w * w0, m * w0 * -l * .9
    L = []
    hs = .021 * c / .262
    for l in (1, -1):
        x0 = l * s.px * s.p.get('pe_x', 1.)
        giro = l * .10
        R = lambda P: np.stack([(P[..., 0] - x0) * math.cos(giro) + (P[..., 1] - y0) * math.sin(giro), -(P[..., 0] - x0) * math.sin(giro) + (P[..., 1] - y0) * math.cos(giro) + y0, P[..., 2]], -1)
        def cabedal(Q, g=0.):
            P = R(Q)
            y, z = P[..., 1], P[..., 2]
            t, w, m = contorno(y, l)
            hh, = curva(t, [(0, .030), (.08, .046), (.25, .058), (.42, .074), (.60, .098), (.78, .106), (.92, .108), (1, .096)])
            hh = hh * c / .262
            x = P[..., 0] - m
            zz = np.clip((z - hs * .6) / (hh - hs * .6), 0, 1)
            aperta = 1 - .52 * zz ** 1.7 * ss(.10, .55, t) - .22 * zz ** 2
            d = np.abs(x) - (w * aperta + g)
            d = umax(d, z - hh - g, .030 * c / .262)
            d = umax(d, np.abs(y - y0 + c * .24) - c * .488 - g, .020)
            return umax(d, hs * .5 - z, .004)
        def pele_pe(Q):
            return cabedal(Q, -.004)
        def solado(Q):
            P = R(Q)
            t, w, m = contorno(P[..., 1], l)
            alto = hs * (1.25 - .35 * ss(.1, .4, t) + .35 * ss(.5, .9, t)) if tipo == 'tenis' else hs * .62
            d = umax(np.abs(P[..., 0] - m) - w - .0035, np.abs(P[..., 1] - y0 + c * .24) - c * .5 - .001, .022)
            return umax(umax(d, P[..., 2] - alto, .005), -P[..., 2], .003)
        a, b = (x0 - .075 * s.s - .02, y0 - c * .80, -.01), (x0 + .075 * s.s + .02, y0 + c * .34, .14 * s.s)
        h = .0052 * max(.7, s.s)
        cc = hexa(cor)
        if tipo in ('tenis', 'sapato'):
            q = esculpe(cabedal, a, b, h, int(alvo * .24), K=SAPATO if K is None else K, C=cc)
            if tipo == 'tenis':
                t, _, _ = contorno(R(q.V)[:, 1], l)
                q.C *= (1 - .10 * ss(.215, .200, t) * (q.V[:, 2] < .05 * s.s))[:, None]
        else:
            q = esculpe(pele_pe, a, b, h, int(alvo * .26), K=PELE)
        S = [q, esculpe(solado, a, b, h, int(alvo * .17), K=SAPATO if tipo != 'tenis' else LISO, C=hexa(sola))]
        if laco and tipo == 'tenis':
            for i in range(3):
                yy = y0 - c * (.33 - .085 * i)
                xx = np.linspace(-.021, .021, 5) * c / .262
                p = np.stack([xx, np.full(5, yy + .004 * (i % 2)), np.full(5, .1)], -1)
                p = np.stack([p[:, 0] * math.cos(giro) - (p[:, 1] - y0) * math.sin(giro) + x0, p[:, 0] * math.sin(giro) + (p[:, 1] - y0) * math.cos(giro) + y0, p[:, 2]], -1)
                for _ in range(40):
                    p[:, 2] -= np.clip(cabedal(p) - .0015, -.01, .01) * .9
                S.append(fitas(p, [0, -.4, 1.], .0042 * c / .262, .0030, np.array([(-1, -.5), (0, 1), (1, -.5)]), K=LISO, C=hexa(sola) * .97))
        if tipo == 'chinelo' or tipo == 'sandalia':
            for q0, q1 in (((0, .60), (-1, .26)), ((0, .60), (1, .26))) if tipo == 'chinelo' else (((-1.02, .52), (1.02, .52)), ((-1.02, .30), (1.02, .30)), ((-1.0, .02), (1.0, .02))):
                tt = np.linspace(0, 1, 7)
                y = y0 - c * .74 + c * (1 - (q0[1] + (q1[1] - q0[1]) * tt)) * 1. if False else y0 + c * .26 - c * (q0[1] + (q1[1] - q0[1]) * tt)
                _, w, m = contorno(y, l)
                p = np.stack([m + (q0[0] + (q1[0] - q0[0]) * tt) * w, y, np.full(7, .14 * s.s)], -1)
                p = np.stack([p[:, 0] * math.cos(giro) - (p[:, 1] - y0) * math.sin(giro) + x0, p[:, 0] * math.sin(giro) + (p[:, 1] - y0) * math.cos(giro) + y0, p[:, 2]], -1)
                for _ in range(60):
                    p[:, 2] = np.maximum(p[:, 2] - np.clip(cabedal(p, -.001), -.006, .006) * .8, hs * .5)
                n = norma(grad(lambda P: cabedal(P, 0), p) + [0, 0, .2])
                S.append(fitas(p, n, .0085 if tipo == 'sandalia' else .0060, .0030, RETO, K=SAPATO, C=cc))
        for q in S:
            q.W = s.pesos(q.V, bracos=False)
        L += S
    return L


def lancar(f, o, d, longe=.6, n=70):
    """anda de fora para dentro ate encostar em f; devolve pontos"""
    p = o.copy()
    for _ in range(n):
        p = p + d * np.clip(f(p) * .8, -.03, .06)[:, None]
    return p


def avental(s, veste, cor='#1d1d22', vies='#3a3b44', nx=19, nz=19, bolso=True, logo=True, laco=True, fino=True):
    """peitilho e saia numa folha so, colados no corpo ate o quadril e caindo reto dali; alcas em X e laco nas costas. veste: distancia do corpo vestido"""
    a, p, L = s.s, s.p, []
    zt, zb, zc = s.hq + .60 * (s.ch - s.hq), s.cr - .115 * a, s.ci - .012 * a
    preto, cv = hexa(cor), hexa(vies)
    ang = lambda z: curva(z, [(zb, 1.62), (s.cr, 1.62), (zc - .045 * a, 1.60), (zc, 1.42), (zc + .030 * a, .92), (zc + .075 * a, .66), (zt - .01, .56), (zt, .55)])[0]
    zz = np.r_[np.linspace(zt, zc + .035 * a, nz // 2 - 2, endpoint=False), np.linspace(zc + .035 * a, zc - .03 * a, 4, endpoint=False), np.linspace(zc - .03 * a, zb, nz - nz // 2 - 2)]
    nz = len(zz)
    u = np.linspace(-1, 1, nx)
    gap = .0060 * a
    R = np.zeros((nz, nx, 3))
    ant = None
    c = np.array([0, s.y0, 0])
    for k, z in enumerate(zz):
        th = u * ang(z)
        d = np.stack([np.sin(th), -np.cos(th), 0 * th], -1)
        r = np.full(nx, .5)
        for _ in range(60):                                         # de fora para o eixo, sem nunca atravessar para o outro lado
            r = np.maximum(r - np.clip((veste(c + d * r[:, None] + [0, 0, z]) - gap) * .8, -.02, .05), 0)
        q = c + d * r[:, None] + [0, 0, z]
        if ant is not None and z < s.hq + .02 * a:                  # do quadril para baixo o pano cai: o raio nao volta, e abre um pouco
            r = np.maximum(r, ant + .0010 * a)
            onda = .0075 * a * np.sin(u * 8.5) * ss(s.hq, zb, z)
            q = c + d * (r + onda)[:, None] + [0, 0, z]
        ant = r
        R[k] = q
    # alisa por dentro da folha, sem encolher a borda
    for _ in range(3):
        R[1:-1, 1:-1] = .5 * R[1:-1, 1:-1] + .125 * (R[2:, 1:-1] + R[:-2, 1:-1] + R[1:-1, 2:] + R[1:-1, :-2])
    V = R.reshape(-1, 3)
    F = tris([(k * nx + i, (k + 1) * nx + i, (k + 1) * nx + i + 1, k * nx + i + 1) for k in range(nz - 1) for i in range(nx - 1)])
    N = normais(V, F)
    fora = Peca(V, F, N)
    U = np.stack(np.meshgrid(np.linspace(0, 1, nx), (zt - zz) / (zt - zb)), -1).reshape(-1, 2)
    fora.U = atlas.em('avental', U[F][..., 0], U[F][..., 1])
    dentro = Peca(V - N * .0045 * a, F[:, ::-1], -N, C=np.full(3, .72))
    borda = [k * nx for k in range(nz)] + [(nz - 1) * nx + i for i in range(1, nx)] + [k * nx + nx - 1 for k in range(nz - 2, -1, -1)] + [i for i in range(nx - 2, 0, -1)]
    B = V[borda]
    bn = N[borda]
    fio = fechada(B - bn * .0018 * a, bn, .0042 * a, .0042 * a, REDONDO(4), C=cv)
    for q in (fora, dentro):
        q.C = q.C * preto
    L += [fora, dentro, fio]
    fs = lambda P: np.minimum(veste(P) - gap, 9)
    def sobre(P, n0, g):
        """assenta pontos sobre a folha do avental, na direcao -n0"""
        t = arvore([Peca(V, F)])
        r = P.copy()
        for i in range(len(P)):
            h = t.ray_cast(Vector(P[i] + n0 * .3), Vector(-n0))
            if h[0] is not None:
                r[i] = np.array(h[0]) + n0 * g
        return r
    frente = np.array([0, -1., 0])
    if bolso:
        wp, hp, zp = p['qua'] * .60, .125 * a, s.cr + .055 * a
        nn, mm = (9, 6) if fino else (5, 4)
        X, Z = np.meshgrid(np.linspace(-wp, wp, nn), np.linspace(zp + hp / 2, zp - hp / 2, mm))
        Z = Z - .010 * a * (1 - (X / wp) ** 2) * (np.arange(mm)[:, None] == 0) + .012 * a * (np.abs(X / wp) ** 6) * (np.arange(mm)[:, None] == mm - 1)
        g = np.where((np.abs(X) > wp * .98) | (Z < zp - hp * .47), .0012, .0070) * a
        Q = sobre(np.stack([X.ravel(), np.zeros(X.size), Z.ravel()], -1), frente, 0) + frente * g.reshape(-1, 1)
        FF = tris([(k * nn + i, (k + 1) * nn + i, (k + 1) * nn + i + 1, k * nn + i + 1) for k in range(mm - 1) for i in range(nn - 1)])
        b = Peca(Q, FF, C=preto * 1.06)
        L += [b, fitas(Q[:nn], frente, .0052 * a, .0026 * a, np.array([(-1, 0), (0, 1), (1, 0)]), C=cv)]
        if fino:
            lado = np.r_[Q[np.arange(mm) * nn], Q[(mm - 1) * nn + 1:mm * nn], Q[(np.arange(mm - 2, -1, -1)) * nn + nn - 1]]
            L.append(fitas(lado + frente * .0008, frente, .0016 * a, .0012 * a, np.array([(-1, 0), (0, 1), (1, 0)]), C=hexa('#6a675f')))
    if logo:
        wl, hl, zl = .046 * a, .023 * a, zt - .062 * a
        X, Z = np.meshgrid(np.linspace(-wl, wl, 5), np.linspace(zl + hl, zl - hl, 3))
        Q = sobre(np.stack([X.ravel(), np.zeros(X.size), Z.ravel()], -1), frente, .0016)
        FF = tris([(k * 5 + i, (k + 1) * 5 + i, (k + 1) * 5 + i + 1, k * 5 + i + 1) for k in range(2) for i in range(4)])
        uv = np.stack([X.ravel() / wl * .5 + .5, .5 - (Z.ravel() - zl) / hl * .5], -1)
        L.append(Peca(Q, FF, U=atlas.em('logo', uv[FF][..., 0], uv[FF][..., 1])))
    # alcas: do peitilho, por cima do ombro, cruzam nas costas e chegam na cintura do outro lado
    fa = lambda P: veste(P) - .0010 * a
    for l in (-1, 1):
        n = 21 if fino else 11
        t = np.linspace(0, 1, n)
        x0 = l * math.sin(.55) * np.linalg.norm(R[0, 0, :2] - c[:2]) * .84
        xs, = curva(t, [(0, x0), (.25, l * p['omb'] * .47), (.42, l * p['omb'] * .50), (.60, l * p['omb'] * .34), (.80, -l * p['cin'] * .18), (1, -l * p['cin'] * .62)])
        zs, = curva(t, [(0, zt - .012), (.22, s.oz - .005), (.40, s.oz + .08 * a), (.55, s.oz + .0), (1, zc + .010 * a)])
        ys, = curva(t, [(0, -1), (.22, -.8), (.40, .06), (.55, .8), (1, 1)])
        o = np.stack([xs, s.y0 + ys * .30, zs], -1)
        alvo = np.stack([xs * .8, np.full(n, s.y0 + .012), np.minimum(zs, s.oz - .02 * a)], -1)
        q = lancar(fa, o, norma(alvo - o))
        for _ in range(9):
            q[1:-1] = .5 * q[1:-1] + .25 * (q[2:] + q[:-2])
        nn_ = norma(grad(fa, q, .006))
        for _ in range(3):
            nn_[1:-1] = norma(nn_[1:-1] * 2 + nn_[2:] + nn_[:-2])
        q = q - nn_ * np.minimum(fa(q), .002)[:, None]
        L.append(fitas(q, nn_, .0115 * a, .0020 * a, RETO, C=preto * 1.12))
    if laco:
        th = np.linspace(ang(np.array([zc]))[0] - .05, 2 * np.pi - ang(np.array([zc]))[0] + .05, 23 if fino else 11)
        d = np.stack([np.sin(th), -np.cos(th), 0 * th], -1)
        z = zc - .006 * a * np.sin((th - th[0]) / (th[-1] - th[0]) * np.pi)
        q = lancar(fa, c + d * .5 + np.stack([0 * z, 0 * z, z], -1), -d)
        L.append(fitas(q, d, .0115 * a, .0022 * a, RETO, C=preto * 1.12))
        m = q[len(q) // 2]
        L += laco_pano(m + [0, .010 * a, 0], .062 * a, preto * 1.22, pontas=True, giro=0., n=11 if fino else 7)
    for q in L:
        q.W = s.pesos(q.V, saia=1., bracos=.6)
    return L


def laco_pano(c, t, cor, pontas=False, giro=0., frente=(0, 1., 0), K=PANO, miolo=None, n=13):
    """laco de duas voltas cheias com no; olha para `frente`"""
    L = []
    u = np.linspace(0, 1, n)
    for l in (-1, 1):
        w = 2 * np.pi * u
        C = np.stack([l * t * (.10 + .92 * (1 - np.cos(w)) / 2), .17 * t * np.sin(w), t * (.13 * (1 - np.cos(w)) - .02)], -1)
        larg = t * (.13 + .30 * ((1 - np.cos(w)) / 2) ** .8)
        # a fita da volta: largura na vertical, espessura fina
        n0 = np.stack([-l * np.sin(w) * .2, np.cos(w), 0 * w], -1)
        L.append(fitas(C, n0, larg, t * .045, np.array([(-1, 0), (-.5, .9), (.5, .9), (1, 0), (.5, -.9), (-.5, -.9)]), C=cor, K=K))
        if pontas:
            q = np.linspace(0, 1, n // 2 + 1)
            C = np.stack([l * t * (.06 + .42 * q ** .9), .10 * t + .10 * t * np.sin(q * 3), -t * (1.55 * q)], -1)
            L.append(fitas(C, [0, 1., .1], t * (.13 + .07 * q), t * .035, RETO, C=cor * .96, K=K))
    L.append(bola((0, .06 * t, 0), (t * .17, t * .15, t * .19), 8, 6, C=cor if miolo is None else miolo, K=K))
    f = norma(np.array(frente, float))
    x = norma(np.cross(f, [0, 0, 1.]))
    z = np.cross(x, f)
    x, z = x * math.cos(giro) + z * math.sin(giro), z * math.cos(giro) - x * math.sin(giro)
    M = np.stack([x, f, z])
    for q in L:
        q.move(lambda V: V @ M + np.asarray(c))
    return L
