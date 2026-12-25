# Captura de movimento da CMU (livre), convertida em BVH por B. Hahne: baixa uma vez, le, reaponta para o nosso esqueleto e limpa.
import os, urllib.request
import numpy as np
from scipy.spatial.transform import Rotation as Rot
import base as B
from base import IDX, P0, ap, un, eixo, macio

FONTE = 'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/'
PASTA = '/opt/estudio/obra/clipes/cmu'
METRO = .0254 / .45                                             # unidade do arquivo -> m
OSSO_DE = dict(quadril='Hips', coluna1='LowerBack', coluna2='Spine', peito='Spine1', cabeca='Head',
               **{f'{o}_{l}': f'{n}{c}' for l, n in (('L', 'Left'), ('R', 'Right'))
                  for o, c in (('clavicula', 'Shoulder'), ('braco', 'Arm'), ('antebraco', 'ForeArm'), ('mao', 'Hand'), ('coxa', 'UpLeg'), ('perna', 'Leg'), ('pe', 'Foot'))})
_guarda = {}


def _le(nome):
    if nome in _guarda:
        return _guarda[nome]
    arq = os.path.join(PASTA, nome + '.bvh')
    if not os.path.exists(arq):
        os.makedirs(PASTA, exist_ok=True)
        urllib.request.urlretrieve(f"{FONTE}{int(nome.split('_')[0]):03d}/{nome}.bvh", arq)
    juntas, pai, desvio, pilha = [], [], [], []
    linhas = open(arq).read().split('\n')
    k = 0
    while not linhas[k].startswith('MOTION'):
        p = linhas[k].split()
        if p and p[0] in ('ROOT', 'JOINT', 'End'):
            juntas.append(p[1] if p[0] != 'End' else 'fim%d' % len(juntas))
            pai.append(pilha[-1] if pilha else -1); desvio.append(None)
        elif p and p[0] == 'OFFSET':
            desvio[-1 if desvio[-1] is None else 0] = [float(x) for x in p[1:4]]
        elif p and p[0] == '{':
            pilha.append(len(juntas) - 1)
        elif p and p[0] == '}':
            pilha.pop()
        k += 1
    dt = float(linhas[k + 2].split()[2])
    dado = np.array([l.split() for l in linhas[k + 3:] if l.strip()], float)
    F, W, P, c = len(dado), {}, {}, 3
    for i, j in enumerate(juntas):
        if j.startswith('fim'):
            R = np.tile(np.eye(3), (F, 1, 1))
        else:
            R = Rot.from_euler('ZYX', dado[:, c:c + 3], degrees=True).as_matrix(); c += 3
        o = np.array(desvio[i])
        if pai[i] < 0:
            W[j], P[j] = R, dado[:, :3].copy()
        else:
            q = juntas[pai[i]]
            W[j], P[j] = W[q] @ R, P[q] + ap(W[q], o)
    _guarda[nome] = (W, P, dt)
    return _guarda[nome]


def reaponta(nome, de=None, ate=None, passo=None):
    """Pose no mundo do ator, em 30 qps. de, ate em segundos do arquivo (o quadro 0 e a pose em T, fora)."""
    W, P, dt = _le(nome)
    F = len(P['Hips'])
    a = 1 if de is None else max(1, int(round(de / dt)))
    b = F - 1 if ate is None else min(F - 1, int(round(ate / dt)))
    n = int(round(1 / B.QPS / dt))
    sel = np.arange(a, b + 1)
    p = B.Pose(len(sel))
    # em parte dos atores a pose em T do quadro 0 olha para o lado
    e = (P['LeftUpLeg'] - P['RightUpLeg'])[0]
    T0 = eixo([0, 1, 0], np.degrees(np.arctan2(-e[2], e[0])))[0]
    for l in 'LR':
        s = B.LADO[l]
        ang = np.degrees(np.arccos(B.U0[l][0] * s))
        sobe = eixo([0, 0, 1], ang * s)[0]                      # do repouso em A para o T do ator
        for o in ('braco', 'antebraco', 'mao'):
            j = OSSO_DE[f'{o}_{l}']
            p.poe(f'{o}_{l}', W[j][sel] @ W[j][0].T @ T0 @ sobe)
    for o, j in OSSO_DE.items():
        if o.split('_')[0] not in ('braco', 'antebraco', 'mao'):
            p.poe(o, W[j][sel] @ W[j][0].T @ T0)
    p.poe('pescoco', B.mistura(p['peito'], p['cabeca'], .5))
    for l in 'LR':
        p.herda('pe_' + l, 'ponta_' + l)
        for q in ('polegar1', 'polegar2', 'indicador1', 'indicador2', 'dedos1', 'dedos2'):
            p.herda('mao_' + l, f'{q}_{l}')
    perna = sum(np.linalg.norm(P['Left' + x][0] - P['Left' + y][0]) for x, y in (('UpLeg', 'Leg'), ('Leg', 'Foot')))
    esc = (B.COXA + B.PERNA) / perna
    meio = (P['LeftUpLeg'] + P['RightUpLeg'])[sel] / 2 * esc
    ombro = (P0[IDX['coxa_L']] + P0[IDX['coxa_R']]) / 2 - P0[IDX['quadril']]
    p.quadril = meio - ap(p['quadril'], ombro)
    # 120 -> 30 qps com passa-baixa
    for i in range(p.D.shape[1]):
        p.D[:, i] = suaviza_giro(p.D[:, i], n * .45)
    p.quadril = macio(p.quadril, n * .45)
    q = B.Pose(len(range(0, p.F, n)))
    q.D, q.quadril = p.D[::n], p.quadril[::n]
    # chao: o tornozelo parado mais baixo fica a 8,5 cm
    y = np.concatenate([q.pos('pe_' + l)[:, 1] for l in 'LR'])
    q.quadril[:, 1] += .085 - np.percentile(y, 12)
    return q


def suaviza_giro(M, sigma, laco=False):
    m = macio(M.reshape(len(M), 9), sigma, laco).reshape(-1, 3, 3)
    u, _, v = np.linalg.svd(m)
    return u @ v


def rumo(p, sigma=0):
    """Para onde o quadril aponta (graus, em torno de y), continuo."""
    f = ap(p['quadril'], [0, 0, 1])
    g = np.degrees(np.unwrap(np.arctan2(f[:, 0], f[:, 2])))
    return macio(g, sigma) if sigma else g


def gira(p, graus, em=None):
    """Gira a pessoa toda em torno de y; graus numero ou por quadro."""
    g = np.broadcast_to(np.asarray(graus, float), (p.F,))
    R = eixo([0, 1, 0], g)
    q = p.copia()
    q.D = R[:, None] @ p.D
    c = np.zeros(3) if em is None else np.asarray(em, float)
    q.quadril = ap(R, p.quadril - c) + c
    return q


def recorta(p, a, b):
    q = B.Pose(b - a)
    q.D, q.quadril = p.D[a:b].copy(), p.quadril[a:b].copy()
    return q


def reamostra(p, F):
    """Estica ou encolhe para F quadros."""
    x = np.linspace(0, p.F - 1, F)
    i = np.minimum(x.astype(int), p.F - 2); k = x - i
    q = B.Pose(F)
    for o in range(p.D.shape[1]):
        q.D[:, o] = B.mistura(p.D[i, o], p.D[i + 1, o], k)
    q.quadril = p.quadril[i] * (1 - k[:, None]) + p.quadril[i + 1] * k[:, None]
    return q


def fecha(p, miolo=None):
    """Faz o ultimo quadro igual ao primeiro: espalha a diferenca pelo trecho todo (ou so pelos `miolo` quadros do fim)."""
    F = p.F
    k = np.linspace(0, 1, F) if miolo is None else B.suave((np.arange(F) - (F - 1 - miolo)) / miolo)
    # metade da correcao no fim, metade no comeco: a pose fica no meio das duas
    s = k - .5 if miolo is None else k
    for o in range(p.D.shape[1]):
        a, b = p.D[0, o], p.D[-1, o]
        d = Rot.from_matrix(a @ b.T).as_rotvec()
        p.D[:, o] = Rot.from_rotvec(d[None] * s[:, None]).as_matrix() @ p.D[:, o]
    p.quadril += (p.quadril[0] - p.quadril[-1])[None] * s[:, None]
    return p


def melhor_laco(p, minimo, maximo, de=0, ate=None, peso_quadril=4):
    """Par (a, b) de quadros mais parecidos, com b - a entre minimo e maximo. Compara juntas e velocidade."""
    ate = ate or p.F
    juntas = ['pe_L', 'pe_R', 'perna_L', 'perna_R', 'mao_L', 'mao_R', 'antebraco_L', 'antebraco_R', 'cabeca']
    X = np.concatenate([p.pos(j) - p.quadril for j in juntas] + [p.quadril * peso_quadril], 1)
    V = np.gradient(X, axis=0) * 6
    X = np.concatenate([X, V], 1)
    m = (1e9, 0, 0)
    for a in range(de, ate - minimo):
        bs = np.arange(a + minimo, min(ate, a + maximo + 1))
        if len(bs):
            e = np.linalg.norm(X[bs] - X[a], axis=1)
            i = int(e.argmin())
            if e[i] < m[0]:
                m = (float(e[i]), a, int(bs[i]))
    return m


# ─────────── pes ───────────
SOLA_TRAS, SOLA_FRENTE = np.array([0, -.085, -.052]), np.array([0, -.085, .1298])      # do tornozelo ao calcanhar e a bola do pe, no chao


def _trechos(c, laco):
    """Intervalos [a, b) verdadeiros; em laco, b pode passar de F."""
    F = len(c)
    if c.all():
        return [(0, F)]
    r, i = [], 0
    comeco = int(np.argmin(c)) if laco else 0                    # comeca num falso
    while i < F:
        if c[(comeco + i) % F]:
            j = i
            while j < F and c[(comeco + j) % F]:
                j += 1
            r.append((comeco + i, comeco + j)); i = j
        else:
            i += 1
    return r


def limpa_pes(p, vel=(0, 0, 0), contato=None, laco=False, altura=.055, lento=.35, minimo=3, chata=None):
    """Prende no chao cada pe em apoio, sem patinar, e refaz a perna por alvo. vel: velocidade da pessoa no chao (m/s), para
    clipe no lugar. contato: {'L': bool[F], 'R': ...}; None = acha sozinho por altura e velocidade. Devolve {'L': apoio, 'R': apoio}."""
    F, vel = p.F, np.asarray(vel, float)
    n = F - 1 if laco else F                                      # em laco o ultimo quadro repete o primeiro
    t = np.arange(F) / B.QPS
    saida = {}
    for l in 'LR':
        Dp = p['pe_' + l].copy()
        A = p.pos('pe_' + l)
        f = ap(Dp, [0, 0, 1])
        guinada = np.degrees(np.unwrap(np.arctan2(f[:, 0], f[:, 2])))
        inclina = np.degrees(np.arcsin(np.clip(f[:, 1], -1, 1)))   # + = ponta para cima
        mundo = A + vel * t[:, None]
        calc, bola = mundo + ap(Dp, SOLA_TRAS), mundo + ap(Dp, SOLA_FRENTE)
        if contato is None:
            def vv(x):
                d = np.linalg.norm(np.gradient(x, axis=0)[:, [0, 2]], axis=1) * B.QPS
                if laco:
                    y = np.concatenate([x[-4:-1] - (x[-1] - x[0]), x, x[1:4] + (x[-1] - x[0])])
                    d = (np.linalg.norm(np.gradient(y, axis=0)[:, [0, 2]], axis=1) * B.QPS)[3:-3]
                return d
            c = ((bola[:, 1] < altura) & (vv(bola) < lento)) | ((calc[:, 1] < altura) & (vv(calc) < lento))
        else:
            c = np.asarray(contato[l], bool)
        c = c[:n].copy()
        for a, b in _trechos(~c, laco):                          # buraco de 1 ou 2 quadros nao e passo
            if b - a <= 2:
                c[np.arange(a, b) % n] = True
        for a, b in _trechos(c, laco):
            if b - a < minimo:
                c[np.arange(a, b) % n] = False
        nova, Rn, dado = A.copy(), Dp.copy(), np.zeros(n, bool)
        P = np.zeros(F)
        trechos = _trechos(c, laco)
        periodo = np.array(mundo[-1] - mundo[0]) if laco else np.zeros(3)
        des = np.zeros((n, 3)); pes_r = np.zeros(n)
        G = guinada.copy(); I = inclina.copy()
        for a, b in trechos:
            ks = np.arange(a, b)
            i = ks % n
            volta = (ks // n)[:, None] * (vel * n / B.QPS)
            inc = inclina[i].copy()
            # miolo do apoio chapado: some com o tremor de poucos graus
            morto = 6.0 if chata is None else chata
            inc = np.sign(inc) * np.maximum(0, np.abs(inc) - morto)
            if b - a == n:
                inc[:] = 0
            g = np.median(guinada[i])
            R = eixo([0, 1, 0], np.full(len(i), g)) @ eixo([1, 0, 0], -inc)
            R0 = eixo([0, 1, 0], g)[0]
            # onde o pe chapado ficaria: media do meio da sola nos quadros mais chapados
            meio = mundo[i] + volta + ap(Dp[i], (SOLA_TRAS + SOLA_FRENTE) / 2)
            peso = np.exp(-(inclina[i] / 12) ** 2) + 1e-3
            c0 = (meio * peso[:, None]).sum(0) / peso.sum()
            c0[1] = 0
            chato = c0 - R0 @ ((SOLA_TRAS + SOLA_FRENTE) / 2)      # tornozelo com o pe chapado
            ancora = np.where(inc[:, None] > 0, chato + R0 @ SOLA_TRAS, chato + R0 @ SOLA_FRENTE)
            ponto = np.where(inc[:, None] > 0, SOLA_TRAS, SOLA_FRENTE)
            alvo = ancora - ap(R, ponto) - volta - (vel * t[i][:, None])
            des[i] = alvo - A[i]; nova[i] = alvo; Rn[i] = R; dado[i] = True
            P[i] = np.where(inc < 0, -inc, 0)
        if trechos:
            # no ar: a correcao passa macia de um apoio ao outro
            livres = _trechos(~c, laco) if not c.all() else []
            for a, b in livres:
                ks = np.arange(a, b); i = ks % n
                tem_a, tem_b = laco or a > 0, laco or b < n
                da = des[(a - 1) % n] if tem_a else des[b % n]
                db = des[b % n] if tem_b else da
                k = B.suave((ks - a + 1) / (b - a + 1))[:, None]
                nova[i] = A[i] + da * (1 - k) + db * k
                Ra = Rn[(a - 1) % n] if tem_a else Rn[b % n]
                Rb = Rn[b % n] if tem_b else Ra
                # gira do apoio para o movimento do ator e volta, em 3 quadros
                m = max(2, min(4, (b - a) // 3))
                ka = B.suave((ks - a + 1) / (m + 1)); kb = B.suave((b - ks) / (m + 1))
                da_ = Ra @ Dp[(a - 1) % n].T if tem_a else np.eye(3)
                db_ = Rb @ Dp[b % n].T if tem_b else np.eye(3)
                X = Dp[i]
                X = B.mistura(np.tile(da_, (len(i), 1, 1)) @ X, X, ka)
                X = B.mistura(np.tile(db_, (len(i), 1, 1)) @ X, X, kb)
                Rn[i] = X
                Pa = P[(a - 1) % n] if tem_a else 0
                P[i] = Pa * (1 - B.suave((ks - a + 1) / 4))
                # sola nunca fura o chao
                for s in (SOLA_TRAS, SOLA_FRENTE):
                    y = (nova[i] + ap(Rn[i], s))[:, 1]
                    nova[i, 1] += np.maximum(0, .004 - y)
        if laco:
            nova[-1], Rn[-1], P[-1] = nova[0], Rn[0], P[0]
        saida[l] = (nova, Rn, P, np.append(c, c[0]) if laco else c)
    # quadril: baixa o que for preciso para as duas pernas alcancarem sem esticar
    falta = np.zeros(F)
    for l in 'LR':
        H = p.pos('coxa_' + l); d = nova_d = saida[l][0] - H
        alcance = (B.COXA + B.PERNA) * .985
        h = np.sqrt(np.maximum(.01, alcance ** 2 - d[:, 0] ** 2 - d[:, 2] ** 2))
        falta = np.maximum(falta, -d[:, 1] - h)
    if falta.max() > 0:
        s = np.maximum(macio(falta, 2.5, laco), 0)
        p.quadril[:, 1] -= s * 1.05
    for l in 'LR':
        joelho = p.pos('perna_' + l) - (p.pos('coxa_' + l) + p.pos('pe_' + l)) / 2
        frente = ap(p['quadril'], [0, 0, 1]) * .10 + ap(saida[l][1], [0, 0, 1]) * .06
        nova, R, P, c = saida[l]
        perna_com(p, l, nova, R, P, joelho + frente)
    return {l: saida[l][3] for l in 'LR'}


def perna_com(p, l, alvo, R, P, polo):
    B.perna(p, l, alvo, R, 0, polo)
    p.poe('ponta_' + l, R @ eixo([1, 0, 0], -P))


def afasta_bracos(p, graus, punho=0):
    """Abre os bracos do corpo (o nosso boneco tem quadril mais largo que o ator)."""
    for l in 'LR':
        s = B.LADO[l]
        R = p['peito'] @ np.tile(eixo([0, 0, 1], graus * s), (p.F, 1, 1)) @ np.swapaxes(p['peito'], -1, -2)
        for o in ('braco', 'antebraco', 'mao', 'polegar1', 'polegar2', 'indicador1', 'indicador2', 'dedos1', 'dedos2'):
            p.poe(f'{o}_{l}', R @ p[f'{o}_{l}'])


def maos_soltas(p, fecha=.3, tremor=None):
    """Mao relaxada: a do ator nao tem dedo. Fica no alinhamento do antebraco, com a palma para dentro."""
    for l in 'LR':
        p.poe('mao_' + l, B.mistura(p['antebraco_' + l], p['mao_' + l], .45))
        B.dedos(p, l, fecha, fecha * .75, fecha * .6)


# ─────────── espelho, ciclo ───────────
_TROCA = [B.IDX[n[:-1] + ('R' if n.endswith('L') else 'L')] if n.endswith(('_L', '_R')) else i for i, n in enumerate(B.NOMES)]
_S = np.diag([-1.0, 1, 1])


def espelha(p):
    q = B.Pose(p.F)
    q.D = _S @ p.D[:, _TROCA] @ _S
    q.quadril = p.quadril * [-1, 1, 1]
    return q


def media(p, q, k=.5):
    r = B.Pose(p.F)
    for o in range(p.D.shape[1]):
        r.D[:, o] = B.mistura(p.D[:, o], q.D[:, o], k)
    r.quadril = p.quadril * (1 - k) + q.quadril * k
    return r


def rola(p, n):
    """Ciclo fechado (ultimo = primeiro) comecando n quadros depois."""
    i = np.r_[(np.arange(p.F - 1) + n) % (p.F - 1), n % (p.F - 1)]
    q = B.Pose(p.F)
    q.D, q.quadril = p.D[i], p.quadril[i]
    return q


def ciclo_de_passo(nome, dur, de=None, ate=None, minimo=.7, maximo=1.5, vmin=.5, simetria=0, bracos=4, fecha_mao=.3, amplia=1, para=None, tira_guinada=.75, vel_alvo=None):
    """Acha o melhor ciclo (dois passos) numa caminhada, alinha com +z, fecha, prende os pes. O quadro 0 e o toque do pe esquerdo.
    Devolve (Pose no lugar, passada em m, contatos)."""
    p = reaponta(nome, de, ate)
    v = np.gradient(macio(p.quadril, 6), axis=0) * B.QPS
    v[:, 1] = 0
    anda = np.linalg.norm(v, axis=1)
    dir_ = np.degrees(np.unwrap(np.arctan2(v[:, 0], v[:, 2])))
    melhor = (1e9,)
    juntas = ['pe_L', 'pe_R', 'perna_L', 'perna_R', 'mao_L', 'mao_R', 'antebraco_L', 'antebraco_R', 'cabeca']
    # tudo em relacao ao rumo do proprio quadril
    r = rumo(p, 5)
    X = np.concatenate([ap(eixo([0, 1, 0], -r), p.pos(j) - p.quadril) for j in juntas] + [p.quadril[:, 1:2] * 4], 1)
    X = np.concatenate([X, np.gradient(X, axis=0) * 5], 1)
    for a in range(6, p.F - 8):
        for b in range(a + int(minimo * 30), min(p.F - 6, a + int(maximo * 30) + 1)):
            if anda[a:b].min() < vmin:
                continue
            desvio = dir_[a:b].max() - dir_[a:b].min()
            if desvio > 14:
                continue
            e = np.linalg.norm(X[a] - X[b]) + desvio * .02 + anda[a:b].std() * .8
            if e < melhor[0]:
                melhor = (e, a, b)
    e, a, b = melhor
    c = recorta(p, a, b + 1)
    d = c.quadril[-1] - c.quadril[0]
    c = gira(c, -np.degrees(np.arctan2(d[0], d[2])) + (para or 0), c.quadril[0])
    if para is None:
        # anda reto para onde olha: tira a media da guinada do quadril
        c = _endireita(c)
    c.quadril[:, [0, 2]] -= c.quadril[0, [0, 2]]
    dist = float(np.hypot(*(c.quadril[-1] - c.quadril[0])[[0, 2]]))
    F = int(round(dur * B.QPS)) + 1
    c = reamostra(c, F)
    rumo_andar = np.array([0, 0, 1.0]) if para is None else np.array([np.sin(np.radians(para)), 0, np.cos(np.radians(para))])
    dist *= amplia
    c.quadril -= rumo_andar * (np.linspace(0, dist / amplia, F))[:, None]
    fecha(c)
    c.quadril[:, [0, 2]] -= c.quadril[:-1, [0, 2]].mean(0)
    if simetria:
        c = media(c, rola(espelha(c), int(round((F - 1) / 2))), .5 * simetria)
    for o in range(c.D.shape[1]):
        c.D[:-1, o] = suaviza_giro(c.D[:-1, o], .7, True); c.D[-1, o] = c.D[0, o]
    afasta_bracos(c, bracos)
    maos_soltas(c, fecha_mao)
    vel = rumo_andar * dist / ((F - 1) / B.QPS)
    ap_ = limpa_pes(c, vel, laco=True)
    # quadro 0 = pe esquerdo toca
    s = ap_['L'][:-1]
    toque = [i for i in range(F - 1) if s[i] and not s[i - 1]]
    if toque:
        c = rola(c, toque[0]); ap_ = {l: np.r_[np.roll(x[:-1], -toque[0]), x[toque[0]]] for l, x in ap_.items()}
    print(f'  {nome} {a}-{b} erro {e:.2f} ciclo {(b - a) / 30:.2f}s -> {dur}s passada {dist:.3f} m vel {dist / dur:.2f} apoio L {ap_["L"][:-1].mean():.2f} R {ap_["R"][:-1].mean():.2f}')
    return c, dist, ap_


def _endireita(c):
    m = rumo(c).mean()
    q = c.copia()
    R = eixo([0, 1, 0], -m)
    q.D = R[:, None] @ c.D
    return q
