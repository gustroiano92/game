"""Oficina de malhas da loja: cada peça já nasce com normal, UV da textura, UV da luz assada (em metros, por carta) e pintura por vértice.
Escreve-se em coordenadas da planta (x, y para cima, z da rua para o fundo). A saída vira Three: (x, y, -z).

  o = Obra(regioes)            regioes: {'moveis': {nome: (u0, v0, u1, v1)}, ...}
  p = o.no('mv_caixa1', movel=11)
  p.pinta(cor='#c9ced0', rug=.3, metal=1); p.caixa(x0, x1, y0, y1, z0, z1, ch=.006, faces='xXYzZ', reg='inox')
  with p.em(x, y, z, giro): ...   desenha em coordenadas locais; giro em radianos, + leva +z para +x
"""
import contextlib, json, math, struct
import numpy as np

REPETE = {'piso': (3., 3.2), 'bloco': (1.2, 1.2), 'queimado': (3., 3.), 'reboco': (2., 2.), 'asfalto': (4., 4.), 'calcada': (1.8, 1.8)}
NORMAL = dict(x=(-1, 0, 0), X=(1, 0, 0), y=(0, -1, 0), Y=(0, 1, 0), z=(0, 0, -1), Z=(0, 0, 1))
# de frente para a face: para onde fica a direita e o alto da textura
DIREITA = dict(x=(0, 0, -1), X=(0, 0, 1), y=(1, 0, 0), Y=(1, 0, 0), z=(1, 0, 0), Z=(-1, 0, 0))
CIMA = dict(x=(0, 1, 0), X=(0, 1, 0), y=(0, 0, -1), Y=(0, 0, 1), z=(0, 1, 0), Z=(0, 1, 0))
A = lambda *v: np.array(v, float)
uni = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def hexa(c): c = c.lstrip('#'); return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))

class Parte:
    def __init__(s): s.P = []; s.N = []; s.U = []; s.L = []; s.C = []; s.F = []; s.K = []; s.T = []; s.n = 0; s.cartas = []

class No:
    def __init__(s, obra, nome, movel=0, origem=(0, 0, 0), pai=None, luz=True):
        s.obra, s.nome, s.movel, s.origem, s.pai, s.luz = obra, nome, movel, A(*origem), pai, luz
        s.partes = {}; s.M = [np.eye(4)]; s.e = dict(mat='moveis', cor='#ffffff', rug=.5, metal=0, aceso=0, reg='branco', dens=1., livre=0, esc=None, foge=None)
    def pinta(s, **k): s.e.update(k); return s
    @contextlib.contextmanager
    def em(s, x=0, y=0, z=0, giro=0, tomba=0, rola=0, esc=1.):
        c, q = math.cos(giro), math.sin(giro); R = np.array([[c, 0, q], [0, 1, 0], [-q, 0, c]])
        c, q = math.cos(tomba), math.sin(tomba); R = R @ np.array([[1, 0, 0], [0, c, -q], [0, q, c]])
        c, q = math.cos(rola), math.sin(rola); R = R @ np.array([[c, -q, 0], [q, c, 0], [0, 0, 1]])
        m = np.eye(4); m[:3, :3] = R * esc; m[:3, 3] = (x, y, z); s.M.append(s.M[-1] @ m)
        try: yield s
        finally: s.M.pop()

    def bruta(s, P, N, U, L, T, **k):
        """P n×3 e N n×3 locais; U n×2 em fração da região (0..1, v para baixo) ou já em repetições; L n×2 em metros; T m×3. Uma carta."""
        e = {**s.e, **k}; P, N, U, L = (np.asarray(a, float) for a in (P, N, U, L)); T = np.asarray(T, int); M = s.M[-1]; k_ = np.linalg.norm(M[:3, 0])
        P = P @ M[:3, :3].T + M[:3, 3]; N = uni(N @ M[:3, :3].T); q = s.partes.setdefault(e['mat'], Parte())
        if e['mat'] not in REPETE:
            r = e['reg']; r = r if isinstance(r, tuple) else s.obra.regioes[e['mat']][r]; U = np.stack([r[0] + (r[2] - r[0]) * U[:, 0], r[1] + (r[3] - r[1]) * U[:, 1]], 1)
        g = np.einsum('ij,ij->i', np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), N[T].sum(1)); T = np.where(g[:, None] < 0, T[:, ::-1], T)  # aqui ainda no espaço da planta
        area = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); T = T[area > 1e-12]
        n = len(P); q.P.append(P - s.origem); q.N.append(N); q.U.append(U); q.T.append(T + q.n)
        L = (L - L.min(0)) * k_; q.L.append(L); q.K.append(np.full(n, len(q.cartas))); q.cartas.append((*np.maximum(L.max(0), 1e-4), e['dens'])); q.n += n
        cor = e['cor']; cor = np.array([hexa(c) for c in cor]) if isinstance(cor, list) else np.tile(hexa(cor), (n, 1)); rug = np.broadcast_to(np.asarray(e['rug'], float), n)
        q.C.append(np.concatenate([cor, np.round(rug * 255)[:, None]], 1).clip(0, 255).astype('u1'))
        q.F.append(np.tile([round(e['metal'] * 255), e['aceso'], e.get('movel', s.movel), e['livre']], (n, 1)).astype('u1')); return s

    def _uv(s, P, f, k):
        """UV de uma face plana de letra f para os pontos P, segundo a região (inteira, ou esc=(m, m) por região) ou o ladrilho do mundo"""
        r, c = A(*DIREITA[f]), A(*CIMA[f]); a, b = P @ r, -(P @ c); e = {**s.e, **k}
        if e['mat'] in REPETE: su, sv = e['esc'] or REPETE[e['mat']]; return np.stack([a / su, b / sv], 1), np.stack([a, b], 1)
        w, h = np.ptp(a) or 1, np.ptp(b) or 1; u, v = (a - a.min()) / w, (b - b.min()) / h
        if e['esc']:
            su, sv = min(1, w / e['esc'][0]), min(1, h / e['esc'][1]); t = s.obra.acaso; u = u * su + t.uniform(0, 1 - su); v = v * sv + t.uniform(0, 1 - sv)
        return np.stack([u, v], 1), np.stack([a, b], 1)

    def face(s, f, *lim, nu=1, nv=1, **k):
        """retângulo reto. f = letra da face. lim: para x/X: x, y0, y1, z0, z1; para y/Y: y, x0, x1, z0, z1; para z/Z: z, x0, x1, y0, y1"""
        d, a0, a1, b0, b1 = lim; a, b = np.meshgrid(np.linspace(a0, a1, nu + 1), np.linspace(b0, b1, nv + 1)); a, b = a.ravel(), b.ravel(); q = np.full(len(a), float(d))
        P = np.stack({'x': (q, a, b), 'y': (a, q, b), 'z': (a, b, q)}[f.lower()], 1); T = []
        for j in range(nv):
            for i in range(nu): o = j * (nu + 1) + i; T += [(o, o + 1, o + nu + 2), (o, o + nu + 2, o + nu + 1)]
        U, L = s._uv(P, f, k); k.pop('esc', None); return s.bruta(P, np.tile(NORMAL[f], (len(P), 1)), U, L, T, **k)

    def caixa(s, x0, x1, y0, y1, z0, z1, ch=.006, faces='xXYzZ', regs=None, por=None, **k):
        """caixa chanfrada. Cada chanfro mora na carta de uma das faces vizinhas, então recebe luz de verdade. regs: {letra: região}; por: {letra: {ajustes}}"""
        lo, hi = A(min(x0, x1), min(y0, y1), min(z0, z1)), A(max(x0, x1), max(y0, y1), max(z0, z1)); ch = min(ch, (hi - lo).min() * .45); dono = {}
        ordem = [f for f in 'YzZxXy' if f in faces]
        for f in ordem:
            ax = 'xyz'.index(f.lower()); sg = 1 if f.isupper() else -1; r, c = A(*DIREITA[f]), A(*CIMA[f]); ir, ic = np.abs(r).argmax(), np.abs(c).argmax(); n = A(*NORMAL[f])
            P, N, T = [], [], []; cen = (lo + hi) / 2; mei = (hi - lo) / 2; e_ = {**(por or {}).get(f, {})}
            if regs and f in regs: e_['reg'] = regs[f]
            def canto(a, b, da=0, db=0):  # a, b = ±1 no plano; da/db: 1 = na aresta de fora do chanfro
                q = cen.copy(); q[ax] += sg * (mei[ax] - (ch if da or db else 0)); q[ir] += a * (mei[ir] - ch * (0 if da else 1)); q[ic] += b * (mei[ic] - ch * (0 if db else 1)); return q
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): P.append(canto(a, b)); N.append(n)
            T += [(0, 1, 2), (0, 2, 3)]; borda = {}
            if ch > 0:
                for lado, (i, j, ei, es) in dict(b=(0, 1, ic, -1), d=(1, 2, ir, 1), t=(3, 2, ic, 1), e=(0, 3, ir, -1)).items():
                    viz = 'xyz'[ei]; viz = viz.upper() if es > 0 else viz; ch_ = frozenset((f, viz))
                    if viz not in faces or ch_ in dono: continue
                    dono[ch_] = f; o = len(P); m = A(*NORMAL[viz]); s2 = dict(b=((-1, -1), (1, -1)), d=((1, -1), (1, 1)), t=((-1, 1), (1, 1)), e=((-1, -1), (-1, 1)))[lado]
                    for a, b in s2: P.append(canto(a, b, lado in 'de', lado in 'bt')); N.append(m)
                    T += [(i, j, o + 1), (i, o + 1, o)]; borda[(i, viz)] = o; borda[(j, viz)] = o + 1
                for i in range(4):
                    v = [x for (q, _), x in borda.items() if q == i]
                    if len(v) == 2: T.append((i, v[0], v[1]))
            P = np.array(P); U, L = s._uv(P, f, {**k, **e_}); kk = {**k, **e_}; kk.pop('esc', None); s.bruta(P, np.array(N), U, L, T, **kk)
        return s

    def torno(s, perfil, lados=16, eixo='y', arco=(0, 1), tampa=True, liso=50, reg_v=None, **k):
        """gira [(raio, altura)] em volta de um eixo local. O ângulo 0 fica de frente para -z (rua). u dá a volta, v desce."""
        pr = np.array(perfil, float); seg = np.diff(pr, axis=0); nn = uni(np.stack([seg[:, 1], -seg[:, 0]], 1)); com = np.concatenate([[0], np.cumsum(np.hypot(*seg.T))])
        aneis = []  # (raio, altura, normal, distância)
        for i in range(len(seg)):
            for j, q in ((i, i - 1), (i + 1, i + 1)):
                n = nn[i]
                if 0 <= q < len(seg) and nn[i] @ nn[q] > math.cos(math.radians(liso)): n = uni(nn[i] + nn[q])
                aneis.append((pr[j, 0], pr[j, 1], n, com[j]))
        t = np.linspace(arco[0], arco[1], lados + 1); an = (t - .5) * 2 * math.pi; w = len(t); tot = com[-1] or 1; R = max(pr[:, 0].max(), 1e-4)
        sx, sz = np.sin(an), -np.cos(an); P, N, U, L = [], [], [], []
        for r, y, n, d in aneis: P.append(np.stack([sx * r, np.full(w, y), sz * r], 1)); N.append(np.stack([sx * n[0], np.full(w, n[1]), sz * n[0]], 1)); U.append(np.stack([t, np.full(w, 1 - (d / tot if reg_v is None else (y - reg_v[0]) / (reg_v[1] - reg_v[0])))], 1)); L.append(np.stack([t * 2 * math.pi * R, np.full(w, d)], 1))
        T = []
        for a in range(0, len(aneis), 2):
            for i in range(lados): o = a * w + i; T += [(o, o + 1, o + w + 1), (o, o + w + 1, o + w)]
        P, N, U, L = map(np.concatenate, (P, N, U, L)); giro = {'y': np.eye(3), 'x': np.array([[0, 1, 0], [-1, 0, 0], [0, 0, 1.]]), 'z': np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0.]])}[eixo]
        return s.bruta(P @ giro.T, N @ giro.T, np.clip(U, 0, 1) if s.e['mat'] not in REPETE else U, L, T, **k)

    def tubo(s, pts, r=.012, lados=6, fecha=False, **k):
        """tubo por uma linha de pontos; r pode ser lista"""
        p = np.array(pts, float); n = len(p); r = np.broadcast_to(np.asarray(r, float), n); d = np.gradient(p, axis=0) if n > 2 else np.tile(p[1] - p[0], (2, 1)); d = uni(d)
        if fecha: d[0] = d[-1] = uni(p[1] - p[-2])
        a = np.cross(d[0], (0, 1, 0)) if abs(d[0][1]) < .9 else np.cross(d[0], (1, 0, 0)); a = uni(a); P, N, U, L = [], [], [], []; t = np.linspace(0, 1, lados + 1); com = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        for i in range(n):
            a = uni(a - d[i] * (a @ d[i])); b = np.cross(d[i], a); q = np.outer(np.cos(t * 2 * math.pi), a) + np.outer(np.sin(t * 2 * math.pi), b)
            P.append(p[i] + q * r[i]); N.append(q); U.append(np.stack([np.full(lados + 1, com[i] / max(com[-1], 1e-6)), t], 1)); L.append(np.stack([np.full(lados + 1, com[i]), t * 2 * math.pi * r.max()], 1))
        T = []; w = lados + 1
        for i in range(n - 1):
            for j in range(lados): o = i * w + j; T += [(o, o + 1, o + w + 1), (o, o + w + 1, o + w)]
        return s.bruta(*map(np.concatenate, (P, N, U, L)), T, **k)

    def poli(s, f, d, pts, **k):
        """polígono convexo (ou estrela vista do primeiro ponto) no plano da face f, à distância d. pts em (direita/x ou z, alto)"""
        q = np.array(pts, float); ax = 'xyz'.index(f.lower()); P = np.zeros((len(q), 3)); o = [i for i in range(3) if i != ax]; P[:, ax] = d
        if f.lower() == 'x': P[:, 2], P[:, 1] = q[:, 0], q[:, 1]
        elif f.lower() == 'y': P[:, 0], P[:, 2] = q[:, 0], q[:, 1]
        else: P[:, 0], P[:, 1] = q[:, 0], q[:, 1]
        U, L = s._uv(P, f, k); k.pop('esc', None); return s.bruta(P, np.tile(NORMAL[f], (len(P), 1)), U, L, [(0, i, i + 1) for i in range(1, len(P) - 1)], **k)

    def prisma(s, pts, z0, z1, lisos=False, atras=True, **k):
        """extrusão de um contorno convexo do plano XY local entre z0 e z1, com lados"""
        q = np.array(pts, float); s.poli('z', z0, q, **k)
        if atras: s.poli('Z', z1, q, **k)
        n = len(q); cen = q.mean(0); r = np.roll(q, -1, 0); com = 0; P, N, U, L, T = [], [], [], [], []
        nor = uni(np.stack([(r - q)[:, 1], -(r - q)[:, 0]], 1)); nor *= np.sign(np.einsum('ij,ij->i', nor, (q + r) / 2 - cen))[:, None] + 0.
        for i in range(n):
            l = np.linalg.norm(r[i] - q[i]); na, nb = (uni(nor[i] + nor[i - 1]), uni(nor[i] + nor[(i + 1) % n])) if lisos else (nor[i], nor[i]); o = len(P)
            P += [(*q[i], z0), (*r[i], z0), (*r[i], z1), (*q[i], z1)]; N += [(*na, 0), (*nb, 0), (*nb, 0), (*na, 0)]; U += [(0, 0), (1, 0), (1, 1), (0, 1)]; L += [(com, 0), (com + l, 0), (com + l, z1 - z0), (com, z1 - z0)]; com += l; T += [(o, o + 1, o + 2), (o, o + 2, o + 3)]
        k.pop('esc', None); return s.bruta(P, N, U, L, T, **k)

    def bola(s, r, esc=(1, 1, 1), lados=10, aneis=6, **k):
        a = np.linspace(-math.pi / 2, math.pi / 2, aneis + 1); pr = [(math.cos(q) * r, math.sin(q) * r) for q in a]; s.M.append(s.M[-1] @ np.diag([*esc, 1.]))
        try: return s.torno(pr, lados, liso=180, **k)
        finally: s.M.pop()

    def texto(s, t, alto, prof=.03, res=2, gordo=.004, cor2=None, **k):
        """letra 3D da Baloo, centrada na origem local, de frente para -z"""
        P, N, T, F = _texto3d(t, alto, prof, res, gordo)
        for frente in (True, False):
            m = F == frente; 
            if not m.any(): continue
            us, inv = np.unique(T[m], return_inverse=True); q = P[us]; L = q[:, :2] if frente else np.stack([q[:, 0] + q[:, 1] * .35, q[:, 2] - q[:, 1]], 1); U = np.full((len(q), 2), .5)
            s.bruta(q, N[us], U, L, inv.reshape(-1, 3), **{**k, **({'cor': cor2} if cor2 and not frente else {})})
        return s

_fonte = [None]
def _texto3d(t, alto, prof, res, gordo):
    import bpy
    if _fonte[0] is None or not _fonte[0].name in bpy.data.fonts: _fonte[0] = bpy.data.fonts.load(__file__.rsplit('/tools/', 1)[0] + '/fontes/baloo2.woff2')
    c = bpy.data.curves.new('t', 'FONT'); c.font = _fonte[0]; c.body = t; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.resolution_u = res; c.extrude = 1e-3; c.offset = gordo / alto * .62; o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o)
    m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); m.calc_loop_triangles(); V = np.array([v.co for v in m.vertices]); T = np.array([l.vertices[:] for l in m.loop_triangles]); nt = np.array([l.normal[:] for l in m.loop_triangles])
    bpy.data.objects.remove(o); cap = V[:, 1]; e = alto / max(1e-6, np.ptp(cap)); V[:, :2] = (V[:, :2] - (V[:, :2].min(0) + V[:, :2].max(0)) / 2) * e
    fr = nt[:, 2] > .5; la = np.abs(nt[:, 2]) < .5; P, N, I, F = [], [], [], []
    def poe(tr, nn, z):
        o = len(P); P.extend([(V[i, 0], V[i, 1], z(V[i, 2])) for i in tr]); N.extend([nn] * 3); I.append((o, o + 1, o + 2))
    for tr, n in zip(T, nt):
        if n[2] > .5: poe(tr, (0, 0, -1), lambda z: -prof); F.append(True)
        elif abs(n[2]) < .5: poe(tr, (n[0], n[1], 0), lambda z: -prof if z > 0 else 0); F.append(False)
    P, N = np.array(P), np.array(N, float); ch = np.round(np.concatenate([P, N], 1), 5); _, a, b = np.unique(ch, axis=0, return_index=True, return_inverse=True)
    return P[a], N[a], b.reshape(-1)[np.array(I)], np.array(F)

class Obra:
    def __init__(s, regioes, semente=7): s.regioes = regioes; s.nos = {}; s.acaso = np.random.default_rng(semente)
    def no(s, nome, **k):
        if nome not in s.nos: s.nos[nome] = No(s, nome, **k)
        return s.nos[nome]
    def fecha(s):
        """junta os pedaços e passa para o espaço do Three"""
        for n in s.nos.values():
            for m, q in n.partes.items():
                if isinstance(q, dict): continue
                P = np.concatenate(q.P); N = np.concatenate(q.N); P[:, 2] *= -1; N[:, 2] *= -1; T = np.concatenate(q.T)[:, ::-1]
                n.partes[m] = dict(P=P.astype('f4'), N=N.astype('f4'), U=np.concatenate(q.U).astype('f4'), L=np.concatenate(q.L), K=np.concatenate(q.K), C=np.concatenate(q.C), F=np.concatenate(q.F), T=T.astype('u4'), cartas=np.array(q.cartas))
        return s

def arruma_luz(partes, lado, borda=2, dmax=400):
    """encaixa as cartas de várias partes num quadrado de `lado` px, com a maior densidade que couber. Grava L em 0..1 (v para baixo, como no glTF)."""
    from texturas import encaixa
    c = np.concatenate([q['cartas'] for q in partes]); de = np.cumsum([0] + [len(q['cartas']) for q in partes])
    def tenta(d):
        w = np.ceil(c[:, 0] * c[:, 2] * d).astype(int) + 1; h = np.ceil(c[:, 1] * c[:, 2] * d).astype(int) + 1; gira = h > w; a, b = np.where(gira, h, w), np.where(gira, w, h)
        if a.max() + 2 * borda > lado: return None
        on = encaixa(list(zip(a + 2 * borda, b + 2 * borda)), lado, lado); return on and (np.array(on), w, h, gira)
    lo, hi = 1., dmax; bom = None
    for _ in range(14):
        m = (lo + hi) / 2; r = tenta(m)
        if r: bom, lo, dens = r, m, m
        else: hi = m
    on, w, h, gira = bom
    for i, q in enumerate(partes):
        k = q['K'] + de[i]; e = np.stack([(w[k] - 1) / np.maximum(c[k, 0], 1e-6), (h[k] - 1) / np.maximum(c[k, 1], 1e-6)], 1); p = q['L'] * e + .5; p = np.where(gira[k, None], p[:, ::-1], p); q['UV1'] = ((on[k] + borda + p) / lado).astype('f4')
    return dens

# ───────────────────────── .glb direto, sem o exportador do Blender ─────────────────────────
def escreve_glb(arq, nos, materiais, extra=None):
    """nos: [{nome, malha: [(material, {P,N,U,T,...})], origem, pai}]. materiais: {nome: {'png': caminho|None, ...glTF}}"""
    B = bytearray(); g = dict(asset=dict(version='2.0', generator='mix da vila'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], materials=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], buffers=[])
    def visao(b, alvo=None):
        while len(B) % 4: B.append(0)
        o = len(B); B.extend(b); v = dict(buffer=0, byteOffset=o, byteLength=len(b)); alvo and v.update(target=alvo); g['bufferViews'].append(v); return len(g['bufferViews']) - 1
    def acesso(a, tipo, norm=False, alvo=34962, lim=False):
        ct = {'f4': 5126, 'u1': 5121, 'u2': 5123, 'u4': 5125}[a.dtype.str[1:]]; d = dict(bufferView=visao(a.tobytes(), alvo), componentType=ct, count=len(a), type=tipo)
        if norm: d['normalized'] = True
        if lim: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        g['accessors'].append(d); return len(g['accessors']) - 1
    im = {}
    for i, (n, m) in enumerate(materiais.items()):
        d = dict(name='mat_' + n, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.6))
        if m:
            if m not in im: g['images'].append(dict(name='tx_' + n, mimeType='image/png', bufferView=visao(open(m, 'rb').read()))); g['textures'].append(dict(source=len(g['images']) - 1, sampler=0)); im[m] = len(g['textures']) - 1
            d['pbrMetallicRoughness']['baseColorTexture'] = dict(index=im[m])
        g['materials'].append(d)
    ordem = list(materiais); indice = {}
    for n in nos:
        d = dict(name=n['nome']); indice[n['nome']] = len(g['nodes'])
        if n.get('origem') is not None: x, y, z = n['origem']; d['translation'] = [float(x), float(y), float(-z)]
        if n.get('extras'): d['extras'] = n['extras']
        if n.get('malha'):
            pr = []
            for m, q in n['malha']:
                at = dict(POSITION=acesso(q['P'].astype('f4'), 'VEC3', lim=True), NORMAL=acesso(q['N'].astype('f4'), 'VEC3'), TEXCOORD_0=acesso(q['U'].astype('f4'), 'VEC2'))
                if 'UV1' in q: at['TEXCOORD_1'] = acesso(q['UV1'], 'VEC2')
                if 'C' in q: at['_COR'] = acesso(q['C'], 'VEC4', True); at['_FX'] = acesso(q['F'], 'VEC4', True)
                pr.append(dict(attributes=at, indices=acesso(q['T'].ravel().astype('u4'), 'SCALAR', alvo=34963), material=ordem.index(m)))
            g['meshes'].append(dict(name=n['nome'], primitives=pr)); d['mesh'] = len(g['meshes']) - 1
        g['nodes'].append(d)
    for i, n in enumerate(nos):
        if n.get('pai'): g['nodes'][indice[n['pai']]].setdefault('children', []).append(i)
        else: g['scenes'][0]['nodes'].append(i)
    if extra: g['scenes'][0]['extras'] = extra
    g = {k: v for k, v in g.items() if v or k in ('scene',)}; g['buffers'] = [dict(byteLength=len(B))]
    while len(B) % 4: B.append(0)
    j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(arq, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(j) + 8 + len(B))); f.write(struct.pack('<II', len(j), 0x4E4F534A) + j); f.write(struct.pack('<II', len(B), 0x004E4942) + B)
