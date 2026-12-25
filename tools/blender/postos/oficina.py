"""Oficina dos objetos do primeiro plano. Tudo em metros na planta: X direita, Z (aqui o Y do Blender) da rua para o fundo, altura no Z do Blender.
A câmera dos fundos olha para -Y: a frente dos objetos da padaria e dos frios é +Y. Nos caixas a frente é -Y."""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

L = {}


def lin(h):
    h = h.lstrip('#')
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def material(nome):
    m = bpy.data.materials.get('mat_' + nome)
    if not m:
        m = bpy.data.materials.new('mat_' + nome)
        m.use_nodes = True
    return m


def ruido(P, esc, semente=0):
    """ruído de valor suave em 3D, 0..1"""
    P = np.asarray(P, float) * esc + semente * 17.3
    i = np.floor(P).astype(int)
    f = P - i
    f = f * f * (3 - 2 * f)

    def h(a):
        s = np.sin(a[:, 0] * 127.1 + a[:, 1] * 311.7 + a[:, 2] * 74.7) * 43758.5453
        return s - np.floor(s)
    t = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2])
                t = t + w * h(i + [dx, dy, dz])
    return t


class Peca:
    """Junta pedaços do mesmo nó. Cada pedaço tem material, cor (#hex ou função P->n×3) e UV opcional."""

    def __init__(s, nome):
        s.nome, s.pedacos = nome, []

    def poe(s, V, F, mat='fosco', cor='#ffffff', uv=None, liso=True, bisel=0., seg=2, em=(0, 0, 0), gira=(0, 0, 0), escala=(1, 1, 1), angulo=35):
        me = bpy.data.meshes.new('p')
        me.from_pydata([tuple(v) for v in np.asarray(V, float)], [], [tuple(map(int, f)) for f in F])
        me.validate()
        if uv is not None:
            u = me.uv_layers.new(name='UVMap')
            i = np.zeros(len(me.loops), int)
            me.loops.foreach_get('vertex_index', i)
            u.data.foreach_set('uv', np.asarray(uv, 'f')[i].ravel())
        bm = bmesh.new()
        bm.from_mesh(me)
        if uv is None:
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bisel:
            q = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(angulo)]
            bmesh.ops.bevel(bm, geom=q, offset=bisel, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
        M = Matrix.Translation(em) @ Matrix.Rotation(gira[2], 4, 'Z') @ Matrix.Rotation(gira[1], 4, 'Y') @ Matrix.Rotation(gira[0], 4, 'X') @ Matrix.Diagonal((*escala, 1))
        bm.transform(M)
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = liso
        me.materials.append(material(mat))
        s.pedacos.append((me, cor))
        return s

    # formas
    def caixa(s, c, t, **k):
        x, y, z = np.asarray(t, float) / 2
        V = [(a * x, b * y, d * z) for d in (-1, 1) for b in (-1, 1) for a in (-1, 1)]
        k.setdefault('bisel', min(t) * .18)
        return s.poe(V, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], em=c, **k)

    def torno(s, perfil, n=32, **k):
        """perfil: (raio, altura) de baixo para cima, eixo Z"""
        V, F = [], []
        p = np.asarray(perfil, float)
        for r, z in p:
            for j in range(n):
                a = 2 * math.pi * j / n
                V.append((r * math.cos(a), r * math.sin(a), z))
        for i in range(len(p) - 1):
            for j in range(n):
                q = (j + 1) % n
                F.append((i * n + j, i * n + q, (i + 1) * n + q, (i + 1) * n + j))
        F.append(tuple(range(n - 1, -1, -1)))
        F.append(tuple((len(p) - 1) * n + j for j in range(n)))
        return s.poe(V, F, **k)

    def tubo(s, pontos, r, n=8, fecha=False, **k):
        P = np.asarray(pontos, float)
        V, F, m = [], [], len(P)
        cima = Vector((0, 0, 1))
        for i in range(m):
            a = P[(i - 1) % m] if fecha or i else P[0]
            b = P[(i + 1) % m] if fecha or i < m - 1 else P[-1]
            t = Vector(b - a).normalized()
            u = t.cross(cima)
            if u.length < .05:
                u = t.cross(Vector((0, 1, 0)))
            u.normalize()
            w = u.cross(t)
            for j in range(n):
                q = 2 * math.pi * j / n
                V.append(tuple(P[i] + np.array(u) * r * math.cos(q) + np.array(w) * r * math.sin(q)))
        for i in range(m if fecha else m - 1):
            for j in range(n):
                q, o = (j + 1) % n, ((i + 1) % m)
                F.append((i * n + j, i * n + q, o * n + q, o * n + j))
        if not fecha:
            F += [tuple(range(n - 1, -1, -1)), tuple((m - 1) * n + j for j in range(n))]
        return s.poe(V, F, **k)

    def folha(s, f, nu, nv, **k):
        """superfície f(u, v) -> (x, y, z), com UV"""
        u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1))
        u, v = u.ravel(), v.ravel()
        V = np.stack(f(u, v), 1)
        F = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
        return s.poe(V, F, uv=np.stack([u, v], 1), **k)

    def fecha(s, ao=.62, raios=40, alcance=.25, extra=None, morphs=None):
        """Une, assa a oclusão no vértice e devolve o objeto. extra(P, N, cor) ajusta a cor final."""
        bm = bmesh.new()
        cores, mats = [], []
        camada = None
        for me, cor in s.pedacos:
            m = me.materials[0]
            if m not in mats:
                mats.append(m)
            n0, f0 = len(bm.verts), len(bm.faces)
            bm.from_mesh(me)
            bm.verts.ensure_lookup_table()
            bm.faces.ensure_lookup_table()
            for f in bm.faces[f0:]:
                f.material_index = mats.index(m)
            P = np.array([v.co for v in bm.verts[n0:]])
            c = cor(P) if callable(cor) else np.tile(lin(cor), (len(P), 1))
            cores.append(c)
        bm.normal_update()
        C = np.concatenate(cores)
        P = np.array([v.co for v in bm.verts])
        N = np.array([v.normal for v in bm.verts])
        if ao:
            arv = BVHTree.FromBMesh(bm, epsilon=0.)
            g = np.random.default_rng(3)
            d = g.normal(size=(raios, 3))
            d /= np.linalg.norm(d, axis=1, keepdims=True)
            luz = np.zeros(len(P))
            for i in range(len(P)):
                dirs = d + N[i] * 1.05
                o = Vector(P[i] + N[i] * 4e-4)
                bate = 0.
                for q in dirs:
                    h = arv.ray_cast(o, Vector(q).normalized(), alcance)
                    if h[0] is not None:
                        bate += 1 - h[3] / alcance
                luz[i] = 1 - bate / raios
            C = C * (1 - ao + ao * np.clip(luz, 0, 1) ** 1.3)[:, None]
        if extra:
            C = extra(P, N, C)
        me = bpy.data.meshes.new(s.nome)
        bm.to_mesh(me)
        bm.free()
        for m in mats:
            me.materials.append(m)
        a = me.color_attributes.new('Cor', 'FLOAT_COLOR', 'POINT')
        a.data.foreach_set('color', np.concatenate([np.clip(C, 0, 1), np.ones((len(C), 1))], 1).astype('f').ravel())
        me.color_attributes.active_color = a
        o = bpy.data.objects.new(s.nome, me)
        bpy.context.scene.collection.objects.link(o)
        if morphs:
            o.shape_key_add(name='Base', from_mix=False)
            for nome, fn in morphs.items():
                k = o.shape_key_add(name=nome, from_mix=False)
                k.data.foreach_set('co', np.asarray(fn(P), 'f').ravel())
                k.value = 0
        return o


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
