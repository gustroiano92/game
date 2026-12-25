# Boneco de prova: esqueleto final (47 ossos, pose A, contratos/esqueleto.json), corpo de peso macio e rosto com os 12 morphs.
#   nice -n 10 /opt/estudio/bl/bin/python src/substitutos/boneco.py /tmp/mix-A8/boneco-bruto.glb
#   node tools/otimiza.mjs /tmp/mix-A8/boneco-bruto.glb src/substitutos/boneco.glb
import json, math, os, sys
import bpy
from mathutils import Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
OSSOS = json.load(open(os.path.join(AQUI, '../contratos/esqueleto.json')))['ossos']
SAIDA = sys.argv[1]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.render.fps = 30

# ---------- esqueleto ----------
dados = bpy.data.armatures.new('esqueleto')
arm = bpy.data.objects.new('esqueleto', dados)
bpy.context.scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
for nome, o in OSSOS.items():
    b = dados.edit_bones.new(nome)
    b.head, b.tail = o['cabeca'], o['cauda']
    b.align_roll(Vector(o['z']))
    if o['pai']:
        b.parent = dados.edit_bones[o['pai']]
    b.use_deform = not nome.startswith('soq_')
bpy.ops.object.mode_set(mode='OBJECT')


# ---------- malha ----------
class Malha:
    def __init__(self):
        self.v, self.f, self.m, self.p = [], [], [], []   # vertices, faces, material de cada face, pesos de cada vertice

    def tubo(self, pontos, raios, mat, lados=14, achata=1.0, mistura=.035):
        """pontos: [(osso, posicao inicial)] em cadeia e (None, fim). raios: um por ponto. O peso troca de osso em +-mistura m da junta."""
        P = [Vector(p) for _, p in pontos]
        comp = [0]
        for a, b in zip(P, P[1:]):
            comp.append(comp[-1] + (b - a).length)
        total, n = comp[-1], max(6, int(comp[-1] / .018))
        base = len(self.v)
        aneis = [-1] + list(range(n + 1)) + [n + 1]            # as pontas fecham em calota
        ref = None
        for k, i in enumerate(aneis):
            s = min(max(i, 0), n) / n * total
            j = max(0, min(len(P) - 2, sum(1 for c in comp[1:-1] if s >= c)))
            u = (s - comp[j]) / (comp[j + 1] - comp[j])
            d = (P[j + 1] - P[j]).normalized()
            c = P[j].lerp(P[j + 1], u)
            r = raios[j] + (raios[j + 1] - raios[j]) * u
            if i < 0:
                c, r = c - d * r * .55, r * .55
            if i > n:
                c, r = c + d * r * .55, r * .55
            if ref is None:
                ref = d.orthogonal() if abs(d.y) > .9 else (Vector((0, 1, 0)) - d * d.y)
                ref.normalize()
            eixo = (ref - d * ref.dot(d)).normalized()
            lado = d.cross(eixo)
            pesos = {}
            for q in range(len(P) - 1):
                antes = 1 if q == 0 else min(1, max(0, (s - comp[q]) / (2 * mistura) + .5))
                depois = 1 if q == len(P) - 2 else 1 - min(1, max(0, (s - comp[q + 1]) / (2 * mistura) + .5))
                w = min(antes, depois)
                if w > 0:
                    pesos[pontos[q][0]] = w
            soma = sum(pesos.values())
            for a in range(lados):
                t = a / lados * math.tau
                self.v.append(c + eixo * math.cos(t) * r * achata + lado * math.sin(t) * r)
                self.p.append({o: w / soma for o, w in pesos.items()})
        for i in range(len(aneis) - 1):
            for a in range(lados):
                b = (a + 1) % lados
                self.face([base + i * lados + a, base + i * lados + b, base + (i + 1) * lados + b, base + (i + 1) * lados + a], mat)
        self.face([base + a for a in reversed(range(lados))], mat)
        self.face([base + (len(aneis) - 1) * lados + a for a in range(lados)], mat)

    def bola(self, centro, raios, mat, osso, colunas=20, linhas=14):
        base, c = len(self.v), Vector(centro)
        for i in range(linhas + 1):
            f = i / linhas * math.pi
            for a in range(colunas):
                t = a / colunas * math.tau
                self.v.append(c + Vector((math.sin(f) * math.cos(t) * raios[0], math.sin(f) * math.sin(t) * raios[1], math.cos(f) * raios[2])))
                self.p.append({osso: 1})
        for i in range(linhas):
            for a in range(colunas):
                b = (a + 1) % colunas
                self.face([base + i * colunas + a, base + (i + 1) * colunas + a, base + (i + 1) * colunas + b, base + i * colunas + b], mat)
        return range(base, len(self.v))

    def grade(self, fn, nu, nv, mat, osso):
        """Retalho aberto: fn(u, v) com u e v de 0 a 1."""
        base = len(self.v)
        for j in range(nv + 1):
            for i in range(nu + 1):
                self.v.append(Vector(fn(i / nu, j / nv)))
                self.p.append({osso: 1})
        for j in range(nv):
            for i in range(nu):
                a = base + j * (nu + 1) + i
                self.face([a, a + 1, a + nu + 2, a + nu + 1], mat)
        return range(base, len(self.v))

    def face(self, f, mat):
        self.f.append(f)
        self.m.append(mat)

    def objeto(self, nome):
        me = bpy.data.meshes.new(nome)
        me.from_pydata(self.v, [], self.f)
        me.materials.append(MAT)
        cor = me.color_attributes.new('Cor', 'FLOAT_COLOR', 'POINT')       # cor no vertice, um material so (ARTE 19.1)
        for i, p in enumerate(me.polygons):
            p.use_smooth = True
            for v in p.vertices:
                cor.data[v].color = CORES[self.m[i]]
        me.color_attributes.active_color = cor
        o = bpy.data.objects.new(nome, me)
        bpy.context.scene.collection.objects.link(o)
        for i, pesos in enumerate(self.p):
            for osso, w in pesos.items():
                (o.vertex_groups.get(osso) or o.vertex_groups.new(name=osso)).add([i], w, 'REPLACE')
        o.parent = arm
        o.modifiers.new('esqueleto', 'ARMATURE').object = arm
        return o


def linear(cor):
    return (*[((int(cor[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)], 1)


PELE, BLUSA, CALCA, TENIS, CABELO, BRANCO, IRIS, BOCA = range(8)
CORES = [linear(c) for c in ('#E8B08A', '#3F8F5A', '#4A7099', '#F3F1EC', '#5A3A28', '#FFFFFF', '#2B1408', '#8C2F35')]
MAT = bpy.data.materials.new('mat_gente')
cab, cau = (lambda n: OSSOS[n]['cabeca']), (lambda n: OSSOS[n]['cauda'])

# ---------- corpo ----------
c = Malha()
c.tubo([('quadril', (0, .01, .86)), ('coluna1', cab('coluna1')), ('coluna2', cab('coluna2')), ('peito', cab('peito')), (None, (0, .01, 1.31))], [.15, .135, .13, .15, .115], BLUSA, 22, .72, .04)
c.tubo([('quadril', (0, .01, .83)), (None, (0, .01, .95))], [.145, .15], CALCA, 22, .74)
c.tubo([('peito', (0, .01, 1.29)), ('pescoco', cab('pescoco')), (None, (0, .01, 1.43))], [.05, .045, .045], PELE, 12)
for l in 'LR':
    c.tubo([('clavicula_' + l, cab('clavicula_' + l)), ('braco_' + l, cab('braco_' + l)), (None, Vector(cab('braco_' + l)).lerp(Vector(cau('braco_' + l)), .55))], [.055, .058, .05], BLUSA, 14, 1, .03)
    c.tubo([('braco_' + l, Vector(cab('braco_' + l)).lerp(Vector(cau('braco_' + l)), .3)), ('antebraco_' + l, cab('antebraco_' + l)), ('mao_' + l, cab('mao_' + l)), (None, cau('mao_' + l))], [.042, .038, .028, .034], PELE, 12)
    for d, r in (('polegar', .013), ('indicador', .012), ('dedos', .021)):
        c.tubo([(d + '1_' + l, cab(d + '1_' + l)), (d + '2_' + l, cab(d + '2_' + l)), (None, cau(d + '2_' + l))], [r, r * .95, r * .8], PELE, 10, 1, .008)
    c.tubo([('coxa_' + l, cab('coxa_' + l)), ('perna_' + l, cab('perna_' + l)), (None, (cab('pe_' + l)[0], .01, .1))], [.085, .062, .046], CALCA, 16, 1, .05)
    p = cab('pe_' + l)
    c.tubo([('pe_' + l, (p[0], .045, .045)), ('ponta_' + l, (p[0], cab('ponta_' + l)[1], .035)), (None, (p[0], cau('ponta_' + l)[1] + .02, .03))], [.045, .042, .034], TENIS, 14, 1, .02)
c.bola((0, .035, 1.575), (.128, .148, .15), CABELO, 'cabeca')
c.tubo([('cabelo1', cab('cabelo1')), ('cabelo2', cab('cabelo2')), ('cabelo3', cab('cabelo3')), (None, cau('cabelo3'))], [.03, .036, .03, .01], CABELO, 10)
corpo = c.objeto('m_corpo')

# ---------- rosto ----------
CC, CR = Vector((0, .012, 1.55)), Vector((.118, .142, .15))


def pele_em(x, z, fora=.002):
    """Ponto da frente da cabeca em (x, z)."""
    k = max(0, 1 - (x / CR.x) ** 2 - ((z - CC.z) / CR.z) ** 2)
    return Vector((x, CC.y - CR.y * math.sqrt(k) - fora, z))


r = Malha()
r.bola(CC, CR, PELE, 'cabeca', 28, 20)
r.bola((0, CC.y - CR.y - .004, 1.51), (.013, .02, .014), PELE, 'cabeca', 10, 8)
morphs = {n: {} for n in ('pisca_L', 'pisca_R', 'sorri', 'abre', 'bico', 'brava', 'sob', 'arreg', 'triste', 'pal', 'palinf', 'torto')}


def soma(nome, i, d):
    morphs[nome][i] = morphs[nome].get(i, Vector((0, 0, 0))) + Vector(d)


for l, s in (('L', 1), ('R', -1)):
    o = Vector(cab('olho_' + l))
    for i in list(r.bola(o, (.025, .02, .027), BRANCO, 'olho_' + l, 16, 10)) + list(r.bola(o + Vector((0, -.012, 0)), (.014, .0105, .016), IRIS, 'olho_' + l, 14, 8)):
        soma('arreg', i, (r.v[i] - o) * .16)
    # palpebra: aberta, uma tira recolhida na borda; fechada, cobre o olho pela frente
    def casca(u, v, o=o):
        a, b = (u - .5) * math.pi * .98, (v - .5) * math.pi * .98
        return o + Vector((math.sin(a) * math.cos(b) * .029, -math.cos(a) * math.cos(b) * .0265, math.sin(b) * .031))
    for cima in (True, False):
        borda = 1 if cima else 0
        idx = list(r.grade(lambda u, v: casca(u, .93 + .07 * v if cima else .07 * v), 12, 6, PELE, 'cabeca'))
        for k, i in enumerate(idx):
            u, v = (k % 13) / 12, (k // 13) / 6
            meio = casca(u, .36 + .64 * v if cima else .4 * v) - r.v[i]
            if cima:
                soma('pisca_' + l, i, meio)
                soma('pal', i, casca(u, .5 + .5 * v) - r.v[i])
            else:
                soma('palinf', i, meio)
    # sobrancelha
    idx = list(r.grade(lambda u, v: pele_em(s * (.022 + .056 * u), 1.588 + .012 * math.sin(u * math.pi) + .011 * (v - .5) * (1 - .5 * u), .004), 8, 2, CABELO, 'cabeca'))
    for k, i in enumerate(idx):
        u, p = (k % 9) / 8, r.v[i]
        for nome, dz, dx in (('sob', .022, 0), ('brava', -.024 * (1 - u) + .008 * u, -.006 * (1 - u)), ('triste', .02 * (1 - u) - .012 * u, 0)):
            soma(nome, i, pele_em(p.x + s * dx, p.z + dz, .004) - p)
# boca: tira escura que sobe os cantos, abre, junta
idx = list(r.grade(lambda u, v: pele_em((u - .5) * .076, 1.468 + (v - .5) * .0085 * (1 - .7 * (2 * u - 1) ** 2), .003), 16, 4, BOCA, 'cabeca'))
for k, i in enumerate(idx):
    u, v, p = (k % 17) / 16, (k // 17) / 4, r.v[i]
    t = 2 * u - 1
    for nome, dx, dz in (('sorri', t * .012, .022 * t * t - .006), ('abre', -t * .004, -.036 * (1 - v) * (1 - t * t)), ('bico', -t * .022, (v - .5) * .01), ('torto', 0, .016 * max(0, -t) - .006 * max(0, t))):
        soma(nome, i, pele_em(p.x + dx, p.z + dz, .003) - p)
rosto = r.objeto('m_rosto')
rosto.shape_key_add(name='Basis')
for nome, d in morphs.items():
    k = rosto.shape_key_add(name=nome)
    k.value = 0
    for i, v in d.items():
        k.data[i].co = r.v[i] + v

# ---------- sai ----------
bpy.ops.export_scene.gltf(filepath=SAIDA, export_format='GLB', export_yup=True, export_apply=False, export_def_bones=False, export_animations=False, export_morph=True, export_morph_normal=False, export_skins=True, export_texcoords=False, export_vertex_color='ACTIVE', export_all_influences=False)
print('triangulos', sum(len(p.vertices) - 2 for o in (corpo, rosto) for p in o.data.polygons), 'ossos', len(dados.bones))
