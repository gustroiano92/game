# Base dos clipes: esqueleto de repouso, giros, cinematica direta e inversa, curvas e gravacao do .glb.
# Tudo em numpy, em eixos do Three no espaco da pessoa: x = esquerda dela, y = cima, z = frente. Metros, segundos, 30 qps.
import json, math, os, struct
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.spatial.transform import Rotation as Rot

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '../../..'))
QPS = 30
_J = json.load(open(os.path.join(RAIZ, 'src/contratos/esqueleto.json')))
NOMES = list(_J['ossos'])
IDX = {n: i for i, n in enumerate(NOMES)}
PAI = [IDX[_J['ossos'][n]['pai']] if _J['ossos'][n]['pai'] else -1 for n in NOMES]
_C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)      # Blender -> Three


def un(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def _repouso():
    P, M = [], []
    for n in NOMES:
        o = _J['ossos'][n]
        c, t, r = (np.array(o[k], float) for k in ('cabeca', 'cauda', 'z'))
        y = un(t - c)
        z = un(r - y * (r @ y))
        P.append(_C @ c)
        M.append(_C @ np.stack([np.cross(y, z), y, z], 1))
    return np.array(P), np.array(M)


P0, M0 = _repouso()                                            # posicao e base de cada osso em repouso, no mundo
LOCAL_P = np.array([P0[i] if p < 0 else M0[p].T @ (P0[i] - P0[p]) for i, p in enumerate(PAI)])
LOCAL_R = np.array([M0[i] if p < 0 else M0[p].T @ M0[i] for i, p in enumerate(PAI)])
DESVIO = np.array([P0[i] - (P0[p] if p >= 0 else 0) for i, p in enumerate(PAI)])   # no mundo de repouso
CAUDA = {n: _C @ np.array(_J['ossos'][n]['cauda'], float) for n in NOMES}


# ─────────── giros (sempre matrizes [F,3,3]; giro "de mundo" D leva o repouso para a pose: M = D @ M0) ───────────
def eixo(v, graus):
    """Giro em torno de v. graus pode ser vetor de quadros."""
    g = np.atleast_1d(np.asarray(graus, float))
    v = un(np.broadcast_to(np.asarray(v, float), (len(g), 3)))
    return Rot.from_rotvec(v * np.radians(g)[:, None]).as_matrix()


def tronco(curva=0, lado=0, giro=0):
    """Tronco e cabeca, em graus. curva + = para a frente; lado + = inclina para a esquerda da pessoa; giro + = vira para a esquerda."""
    return eixo([0, 1, 0], giro) @ eixo([1, 0, 0], curva) @ eixo([0, 0, 1], -np.asarray(lado, float))


def quadro(a, b):
    """Base ortonormal com primeiro eixo a e segundo perto de b. [F,3,3], colunas."""
    a = un(a)
    b = np.asarray(b, float)
    b = un(b - a * np.sum(a * b, -1, keepdims=True))
    return np.stack([a, b, np.cross(a, b)], -1)


def mistura(A, B, k):
    """Interpola giros de A para B por k (F,)."""
    k = np.broadcast_to(np.asarray(k, float), (len(A),))
    d = Rot.from_matrix(np.swapaxes(A, -1, -2) @ B).as_rotvec()
    return A @ Rot.from_rotvec(d * k[:, None]).as_matrix()


def ap(M, v):
    """M [F,3,3] em v [3] ou [F,3]."""
    return np.einsum('...ij,...j->...i', M, np.asarray(v, float))


def suave(k):
    k = np.clip(k, 0, 1)
    return k * k * (3 - 2 * k)


# ─────────── a pose: D [F,47,3,3] e a posicao do quadril ───────────
class Pose:
    def __init__(s, F):
        s.F = F
        s.D = np.tile(np.eye(3), (F, len(NOMES), 1, 1))
        s.quadril = np.tile(P0[IDX['quadril']], (F, 1))
        s.fixos = set()

    def copia(s):
        c = Pose(s.F); c.D = s.D.copy(); c.quadril = s.quadril.copy(); c.fixos = set(s.fixos)
        return c

    def __getitem__(s, n):
        return s.D[:, IDX[n]]

    def poe(s, n, D):
        s.D[:, IDX[n]] = D

    def herda(s, de, *nomes):
        """Estes ossos acompanham rigidos o osso `de`."""
        for n in nomes:
            s.D[:, IDX[n]] = s.D[:, IDX[de]]

    def pos(s, n, ate=None):
        """Posicao da junta n [F,3]; com `ate` = ponto do repouso preso ao osso n."""
        cadeia, i = [], IDX[n]
        while PAI[i] >= 0:
            cadeia.append(i); i = PAI[i]
        p = np.zeros((s.F, 3))
        for i in reversed(cadeia):
            if NOMES[i] == 'quadril':
                p = s.quadril.copy()
            else:
                p = p + ap(s.D[:, PAI[i]], DESVIO[i])
        if ate is not None:
            p = p + ap(s[n], np.asarray(ate) - P0[IDX[n]])
        return p

    def locais(s):
        """Quaternions locais xyzw [F,47,4], com sinal continuo."""
        D = s.D.copy()
        D[:, 0] = np.eye(3)                                    # a raiz nao gira; soquete, cabelo e olho seguem o pai
        for i, n in enumerate(NOMES):
            if n.startswith(('soq_', 'cabelo', 'olho')):
                D[:, i] = D[:, PAI[i]]
        M = D @ M0[None]
        L = np.empty_like(M)
        for i, p in enumerate(PAI):
            L[:, i] = M[:, i] if p < 0 else np.swapaxes(M[:, p], -1, -2) @ M[:, i]
        q = Rot.from_matrix(L.reshape(-1, 3, 3)).as_quat().reshape(s.F, len(NOMES), 4)
        ref = Rot.from_matrix(LOCAL_R).as_quat()
        q[0] *= np.where(np.sum(q[0] * ref, -1, keepdims=True) < 0, -1, 1)
        for f in range(1, s.F):
            q[f] *= np.where(np.sum(q[f] * q[f - 1], -1, keepdims=True) < 0, -1, 1)
        return q


def de_locais(q, quadril):
    """Volta de quaternions locais para Pose."""
    F = len(q)
    p = Pose(F)
    L = Rot.from_quat(q.reshape(-1, 4)).as_matrix().reshape(F, len(NOMES), 3, 3)
    M = np.empty_like(L)
    for i, pa in enumerate(PAI):
        M[:, i] = L[:, i] if pa < 0 else M[:, pa] @ L[:, i]
    p.D = M @ np.swapaxes(M0, -1, -2)[None]
    p.quadril = np.array(quadril, float)
    return p


# ─────────── bracos e pernas por alvo ───────────
LADO = {'L': 1, 'R': -1}
U0 = {l: un(CAUDA['braco_' + l] - P0[IDX['braco_' + l]]) for l in 'LR'}                  # direcao do braco (e dos dedos) em repouso
PALMA0 = {l: un(CAUDA['soq_mao_' + l] - P0[IDX['soq_mao_' + l]]) for l in 'LR'}
FRENTE = np.array([0, 0, 1.0])
# eixo da dobradica do cotovelo: dobrar leva o antebraco para a frente
N0 = {l: un(np.cross(U0[l], FRENTE)) for l in 'LR'}
BRACO, ANTE = (float(np.linalg.norm(P0[IDX[b]] - P0[IDX[a]])) for a, b in (('braco_L', 'antebraco_L'), ('antebraco_L', 'mao_L')))
COXA, PERNA = (float(np.linalg.norm(P0[IDX[b]] - P0[IDX[a]])) for a, b in (('coxa_L', 'perna_L'), ('perna_L', 'pe_L')))
PEGADA = {l: P0[IDX['soq_mao_' + l]] - P0[IDX['mao_' + l]] for l in 'LR'}                 # pulso -> meio da palma


def dois_ossos(S, T, a, b, polo, livre=.94):
    """Junta do meio (cotovelo, joelho) para S -> T, dobrando para o lado de `polo`. Devolve E e T alcancavel."""
    d = T - S
    n = np.linalg.norm(d, axis=-1, keepdims=True)
    # estica macio perto do limite, sem estalo de junta
    m = (a + b) * .998
    r = np.where(n > m * livre, m * (livre + (1 - livre) * (1 - np.exp(-(n / m - livre) / (1 - livre)))), n)
    r = np.maximum(r, abs(a - b) + .02)
    u = un(d)
    polo = np.broadcast_to(np.asarray(polo, float), S.shape)
    p = un(polo - u * np.sum(u * polo, -1, keepdims=True))
    c = np.clip((a * a + r * r - b * b) / (2 * a * r), -1, 1)
    return S + u * (a * c) + p * (a * np.sqrt(1 - c * c)), S + u * r


def braco(p, l, alvo, dedos, palma, polo, naPalma=True, torce=.55):
    """Poe a mao `l`. alvo [F,3] no espaco da pessoa: meio da palma (ou o pulso). dedos, palma: direcoes. polo: para onde aponta o cotovelo."""
    F = p.F
    alvo, dedos, palma, polo = (np.broadcast_to(np.asarray(v, float), (F, 3)) for v in (alvo, dedos, palma, polo))
    S = p.pos('braco_' + l)
    # punho de gente dobra ate uns 65 graus: o que passar, os dedos cedem na direcao do antebraco
    for volta in range(4):
        Dm = quadro(dedos, palma) @ quadro(U0[l][None], PALMA0[l][None])[0].T
        T = alvo - ap(Dm, PEGADA[l]) if naPalma else alvo
        E, T = dois_ossos(S, T, BRACO, ANTE, polo)
        u, f = un(E - S), un(T - E)
        if volta == 3:
            break
        ang = np.arccos(np.clip(np.sum(un(dedos) * f, -1), -1, 1))
        passa = np.maximum(0, ang - np.radians(55)); passa = passa * passa / (passa + np.radians(12))
        eixo_ = np.cross(un(dedos), f)
        gir = Rot.from_rotvec(eixo_ / np.maximum(np.linalg.norm(eixo_, axis=-1, keepdims=True), 1e-6) * passa[:, None]).as_matrix()
        dedos, palma = ap(gir, un(dedos)), ap(gir, palma)
    n = np.cross(u, f)
    reserva = np.cross(polo, u)                                    # braco esticado: usa o polo
    k = np.clip(np.linalg.norm(n, axis=-1, keepdims=True) / .12, 0, 1)
    n = un(un(n) * k + un(reserva) * (1 - k))
    base = quadro(U0[l][None], N0[l][None])[0].T
    p.poe('braco_' + l, quadro(u, n) @ base)
    Da = quadro(f, n) @ base
    # parte do giro da mao vai no antebraco, em torno dele mesmo
    rel = Rot.from_matrix(np.swapaxes(Da, -1, -2) @ Dm).as_quat()
    ax = U0[l]
    comp = rel[:, :3] @ ax
    ang = 2 * np.arctan2(comp, rel[:, 3])
    meio = LADO[l] * np.radians(5)                               # a faixa que o antebraco gira nao e simetrica
    ang = (ang - meio + np.pi) % (2 * np.pi) - np.pi + meio
    p.poe('antebraco_' + l, Da @ eixo(ax, np.degrees(ang * torce)))
    p.poe('mao_' + l, Dm)


# dedos: dobra leva a ponta para a palma
_ED = {l: un(np.cross(U0[l], PALMA0[l])) for l in 'LR'}
_DP = {l: un(CAUDA['polegar1_' + l] - P0[IDX['polegar1_' + l]]) for l in 'LR'}
_EP = {l: un(np.cross(_DP[l], PALMA0[l] * .9 - U0[l] * .1 - FRENTE * .5)) for l in 'LR'}


def dedos(p, l, fecha, indicador=None, polegar=None, abre=0):
    """0 = esticado, 1 = punho. polegar: 0 = aberto, 1 = sobre os dedos. abre: polegar para longe da palma."""
    F = p.F
    v = lambda x: np.broadcast_to(np.asarray(x, float), (F,))
    fecha = v(fecha); indicador = fecha if indicador is None else v(indicador); polegar = fecha if polegar is None else v(polegar)
    Dm = p['mao_' + l]
    for n, k in (('dedos', fecha), ('indicador', indicador)):
        a = Dm @ eixo(_ED[l], 8 + 74 * k)
        p.poe(n + '1_' + l, a)
        p.poe(n + '2_' + l, a @ eixo(_ED[l], 10 + 88 * k))
    a = Dm @ eixo(U0[l], -v(abre) * 30 * LADO[l]) @ eixo(_EP[l], 4 + 46 * polegar)
    p.poe('polegar1_' + l, a)
    p.poe('polegar2_' + l, a @ eixo(_EP[l], 6 + 52 * polegar))


_NP = np.array([-1.0, 0, 0])                                       # dobradica do joelho: a canela vai para tras
_CX = un(P0[IDX['perna_L']] - P0[IDX['coxa_L']])


def perna(p, l, tornozelo, pe=None, ponta=0, polo=(0, 0, 1)):
    """tornozelo [F,3]; pe: giro de mundo do pe [F,3,3] (None = reto); ponta: graus que a ponta dobra para cima."""
    F = p.F
    H = p.pos('coxa_' + l)
    T = np.broadcast_to(np.asarray(tornozelo, float), (F, 3))
    polo = np.broadcast_to(np.asarray(polo, float), (F, 3))
    J, T = dois_ossos(H, T, COXA, PERNA, polo, .985)
    u, f = un(J - H), un(T - J)
    n = np.cross(f, u)                                             # aponta para -x quando a canela vai para tras
    k = np.clip(np.linalg.norm(n, axis=-1, keepdims=True) / .08, 0, 1)
    n = un(un(n) * k + un(np.cross(u, polo)) * (1 - k))
    base = quadro(_CX[None], _NP[None])[0].T
    p.poe('coxa_' + l, quadro(u, n) @ base)
    p.poe('perna_' + l, quadro(f, n) @ base)
    Dp = np.tile(np.eye(3), (F, 1, 1)) if pe is None else pe
    p.poe('pe_' + l, Dp)
    p.poe('ponta_' + l, Dp @ eixo([1, 0, 0], -np.broadcast_to(np.asarray(ponta, float), (F,))))


# ─────────── curvas ───────────
def curva(t, chaves):
    """chaves: [(tempo, valor), ...], valor numero ou lista. Passa por todas sem passar do ponto; antes e depois, fica parado."""
    T = np.array([c[0] for c in chaves], float)
    V = np.array([np.atleast_1d(c[1]) for c in chaves], float)
    if len(T) == 1:
        r = np.tile(V[0], (len(t), 1))
    else:
        r = PchipInterpolator(T, V, axis=0)(np.clip(t, T[0], T[-1]))
    return r[:, 0] if np.ndim(chaves[0][1]) == 0 else r


def ciclo(t, dur, chaves):
    """Como curva, mas emenda o fim no comeco."""
    k = [(a, v) for a, v in chaves if a < dur - 1e-6]
    todas = [(a - dur, v) for a, v in k] + k + [(a + dur, v) for a, v in k]
    return curva(np.asarray(t) % dur if False else t, todas)


def onda(t, dur, vezes=1, fase=0):
    """Seno que fecha em dur."""
    return np.sin(2 * np.pi * (np.asarray(t) / dur * vezes + fase))


def macio(x, sigma, laco=False):
    """Passa-baixa gaussiano no tempo (sigma em quadros)."""
    from scipy.ndimage import gaussian_filter1d
    return gaussian_filter1d(np.asarray(x, float), sigma, axis=0, mode='wrap' if laco else 'nearest')


# ─────────── gravacao ───────────
TOLERANCIA = dict(quadril=.12, coluna1=.2, coluna2=.2, peito=.2, pescoco=.3, cabeca=.25, clavicula=.3, braco=.25, antebraco=.3, mao=.5, coxa=.12, perna=.12, pe=.2, ponta=1, polegar1=1.5, polegar2=2, indicador1=1.5, indicador2=2, dedos1=1.5, dedos2=2)


def _reduz(q, tol):
    """Quadros que bastam para reconstruir q [F,B,4] por interpolacao reta com erro abaixo de tol graus por osso [B]."""
    F = len(q)
    fica = {0, F - 1}
    pilha = [(0, F - 1)]
    while pilha:
        a, b = pilha.pop()
        if b - a < 2:
            continue
        k = (np.arange(a + 1, b) - a) / (b - a)
        r = q[a][None] * (1 - k)[:, None, None] + q[b][None] * k[:, None, None]
        r /= np.linalg.norm(r, axis=-1, keepdims=True)
        e = 2 * np.degrees(np.arccos(np.clip(np.abs(np.sum(r * q[a + 1:b], -1)), 0, 1))) / tol[None]
        pior = e.max(1)
        i = int(pior.argmax())
        if pior[i] > 1:
            m = a + 1 + i
            fica.add(m); pilha += [(a, m), (m, b)]
    return sorted(fica)


def grava_glb(caminho, clipes):
    """clipes: {nome: (Pose, ossos ou None)}. A segunda dobra dos dedos nao vai: e funcao da primeira (`dedos` acima) e clipes.js a refaz. Um esqueleto, sem malha; tempos partilhados por grupo de ossos dentro do clipe."""
    bina, vistas, acessos = bytearray(), [], []

    def acesso(dado, tipo, minmax=False):
        dado = np.ascontiguousarray(dado, np.float32)
        while len(bina) % 4:
            bina.append(0)
        vistas.append(dict(buffer=0, byteOffset=len(bina), byteLength=dado.nbytes))
        bina.extend(dado.tobytes())
        a = dict(bufferView=len(vistas) - 1, componentType=5126, count=len(dado), type=tipo)
        if minmax:
            a.update(min=[float(dado.min())], max=[float(dado.max())])
        acessos.append(a)
        return len(acessos) - 1

    nos = []
    qr = Rot.from_matrix(LOCAL_R).as_quat()
    for i, n in enumerate(NOMES):
        no = dict(name=n, translation=[round(float(x), 6) for x in LOCAL_P[i]], rotation=[float(x) for x in qr[i]])
        filhos = [j for j, p in enumerate(PAI) if p == i]
        if filhos:
            no['children'] = filhos
        nos.append(no)
    nos.append(dict(name='esqueleto', children=[0]))
    ref = qr
    anims = []
    conta = 0
    for nome, (pose, ossos) in clipes.items():
        q = pose.locais()
        canais, amostras = [], []
        quais = []
        for i, n in enumerate(NOMES):
            if n.startswith('soq_') or n == 'raiz' or n.startswith('cabelo') or n.startswith('olho') or n.split('_')[0] in ('polegar2', 'indicador2', 'dedos2') or (ossos is not None and n not in ossos):
                continue
            desvio = 2 * np.degrees(np.arccos(np.clip(np.abs(np.sum(q[:, i] * ref[i], -1)), 0, 1))).max()
            if desvio < .3:
                continue
            quais.append(i)
        # dois ritmos de chave: corpo e dedos
        for grupo in (True, False):
            sel = [i for i in quais if (any(k in NOMES[i] for k in ('polegar', 'indicador', 'dedos'))) != grupo]
            if not sel:
                continue
            tol = np.array([TOLERANCIA[NOMES[i].split('_')[0]] for i in sel])
            ks = _reduz(q[:, sel], tol)
            if grupo and (ossos is None or 'quadril' in ossos):
                extra = _reduz_pos(pose.quadril, .0012)
                ks = sorted(set(ks) | set(extra))
            conta += len(ks)
            tempo = acesso(np.array(ks) / QPS, 'SCALAR', True)
            for i in sel:
                amostras.append(dict(input=tempo, output=acesso(q[ks, i], 'VEC4')))
                canais.append(dict(sampler=len(amostras) - 1, target=dict(node=i, path='rotation')))
            if grupo and (ossos is None or 'quadril' in ossos):
                # o no do quadril e filho da raiz: a posicao local e no eixo da raiz
                r0 = M0[0]
                amostras.append(dict(input=tempo, output=acesso((pose.quadril[ks] - P0[0]) @ r0, 'VEC3')))
                canais.append(dict(sampler=len(amostras) - 1, target=dict(node=IDX['quadril'], path='translation')))
        anims.append(dict(name=nome, channels=canais, samplers=amostras))
    while len(bina) % 4:
        bina.append(0)
    j = dict(asset=dict(version='2.0', generator='clipes do Mix'), scene=0, scenes=[dict(nodes=[len(nos) - 1])], nodes=nos,
             animations=anims, accessors=acessos, bufferViews=vistas, buffers=[dict(byteLength=len(bina))])
    texto = json.dumps(j, separators=(',', ':')).encode()
    texto += b' ' * (-len(texto) % 4)
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    with open(caminho, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(texto) + 8 + len(bina)))
        f.write(struct.pack('<II', len(texto), 0x4E4F534A) + texto)
        f.write(struct.pack('<II', len(bina), 0x004E4942) + bytes(bina))
    return conta


def _reduz_pos(p, tol):
    F = len(p)
    fica, pilha = {0, F - 1}, [(0, F - 1)]
    while pilha:
        a, b = pilha.pop()
        if b - a < 2:
            continue
        k = ((np.arange(a + 1, b) - a) / (b - a))[:, None]
        e = np.linalg.norm(p[a] * (1 - k) + p[b] * k - p[a + 1:b], axis=1)
        i = int(e.argmax())
        if e[i] > tol:
            fica.add(a + 1 + i); pilha += [(a, a + 1 + i), (a + 1 + i, b)]
    return fica


if __name__ == '__main__':
    # confere o repouso com o do boneco exportado pelo Blender
    f = open(os.path.join(RAIZ, 'src/substitutos/boneco.glb'), 'rb').read()
    n = struct.unpack('<I', f[12:16])[0]
    nos = {x['name']: x for x in json.loads(f[20:20 + n])['nodes']}
    pior = 0
    for i, nome in enumerate(NOMES):
        a = Rot.from_quat(nos[nome].get('rotation', [0, 0, 0, 1])) * Rot.from_matrix(LOCAL_R[i]).inv()
        d = np.abs(np.array(nos[nome].get('translation', [0, 0, 0])) - LOCAL_P[i]).max()
        pior = max(pior, np.degrees(a.magnitude()), d * 1000)
    print('pior diferenca (graus ou mm):', round(float(pior), 4))
