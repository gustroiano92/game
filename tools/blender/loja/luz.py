"""Assa a luz da loja no Cycles (só processador), em duas camadas que a hora do dia tinge: A = lâmpadas, B = sol e céu pelo vão da porta.
Saem três atlas (estrutura, móveis, rua), as sondas 9 x 18 x 3 com 6 faces e a luz de cada produto de prateleira (frente e topo).
  python luz.py <amostras>     lê malhas.pkl, grava cru.npz"""
import bpy, math, pickle, sys, time
import numpy as np
OBRA = '/opt/estudio/obra/loja/'; AM = int(sys.argv[1]) if len(sys.argv) > 1 else 32; T0 = time.time()
FORA_DO_FORNO = ('pm_presente', 'pm_portaAco', 'pm_alca', 'pt_vidro', 'pt_porta', 'pt_bandeja', 'pt_assadeira', 'pt_monitor', 'pt_ponteiro', 'pm_corrente', 'es_forno_dentro', 'pt_banco_equipe', 'pm_engradado', 'pm_caixa')

d = pickle.load(open(OBRA + 'malhas.pkl', 'rb')); LADO = d['lado']
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.threads_mode = 'FIXED'; s.render.threads = 3; s.cycles.max_bounces = 8; s.cycles.diffuse_bounces = 6; s.cycles.use_denoising = False
s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; W = s.world.node_tree.nodes['Background'].inputs
MATS = {}
def mat(n):
    if n in MATS: return MATS[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); out = t.nodes.new('ShaderNodeOutputMaterial'); b = t.nodes.new('ShaderNodeBsdfDiffuse'); t.links.new(b.outputs[0], out.inputs[0])
    im = t.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(OBRA + f'tx_{n}.png'); uv = t.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'cor'; t.links.new(uv.outputs[0], im.inputs[0]); a = t.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'tinta'; x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; t.links.new(im.outputs[0], x.inputs[6]); t.links.new(a.outputs[0], x.inputs[7]); t.links.new(x.outputs[2], b.inputs[0])
    alvo = t.nodes.new('ShaderNodeTexImage'); t.nodes.active = alvo; MATS[n] = (m, alvo); return MATS[n]
def malha(nome, partes, luz=False):
    """partes: [(material, P, N, U, C, T, UV1|None)] já no espaço do Three -> objeto do Blender (x, -z, y)"""
    P = np.concatenate([q[1] for q in partes]); N = np.concatenate([q[2] for q in partes]); U = np.concatenate([q[3] for q in partes]); C = np.concatenate([q[4] for q in partes]); de = np.cumsum([0] + [len(q[1]) for q in partes]); T = np.concatenate([q[5] + de[i] for i, q in enumerate(partes)]).astype('i4'); mi = np.concatenate([np.full(len(q[5]), i) for i, q in enumerate(partes)]).astype('i4')
    m = bpy.data.meshes.new(nome); m.vertices.add(len(P)); m.vertices.foreach_set('co', np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).astype('f4').ravel()); m.loops.add(T.size); m.loops.foreach_set('vertex_index', T.ravel()); m.polygons.add(len(T)); m.polygons.foreach_set('loop_start', np.arange(0, T.size, 3, dtype='i4')); m.polygons.foreach_set('material_index', mi)
    u = m.uv_layers.new(name='cor'); q = U[T.ravel()].copy(); q[:, 1] = 1 - q[:, 1]; u.data.foreach_set('uv', q.astype('f4').ravel())
    if luz: V = np.concatenate([q[6] for q in partes]); u = m.uv_layers.new(name='luz'); q = V[T.ravel()].copy(); q[:, 1] = 1 - q[:, 1]; u.data.foreach_set('uv', q.astype('f4').ravel()); m.uv_layers.active = u
    c = m.attributes.new('tinta', 'FLOAT_COLOR', 'POINT'); k = np.ones((len(P), 4), 'f4'); k[:, :3] = (C[:, :3] / 255.) ** 2.2; c.data.foreach_set('color', k.ravel())
    for q in partes: m.materials.append(mat(q[0])[0])
    m.update(); m.validate(); n = np.stack([N[:, 0], -N[:, 2], N[:, 1]], 1); m.normals_split_custom_set_from_vertices(n.tolist()); o = bpy.data.objects.new(nome, m); s.collection.objects.link(o); return o
par = lambda m, q: (m, q['P'], q['N'], q['U'], q['C'], q['T'], q.get('UV1'))
alvos = {}; soltos = []
for obra in ('loja', 'rua'):
    grupos = {}
    for n in d[obra]:
        for m, q in n['partes'].items():
            if 'UV1' in q: grupos.setdefault(q['atlas'], []).append(par(m, q))
            elif not n['nome'].startswith(FORA_DO_FORNO) and not n['nome'].startswith('jn_'): soltos.append(par(m, q))
            elif n['nome'].startswith('jn_'): soltos.append(par(m, q))
    for a, l in grupos.items(): alvos[a] = malha('assa_' + a, l, True)
malha('soltos', soltos); malha('produtos', [par('rotulos', q) for q in d['cheia']] + [par('moveis', q) for q in d['repetidas']])
print('malhas', round(time.time() - T0, 1), flush=True)

def lampada(x0, x1, y0, y1, z, en, cor=(1, 1, 1), giro=None, abre=None):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size = max(.05, x1 - x0); l.size_y = max(.05, y1 - y0); l.energy = en; l.color = cor; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = ((x0 + x1) / 2, (y0 + y1) / 2, z)
    if giro: o.rotation_euler = giro
    if abre: l.spread = abre
    return o
QUENTE, FRIO = (1, .76, .42), (.80, .92, 1)
A = [lampada(.5, 8.5, 13.18, 13.23, 3.20, 105), lampada(.5, 8.5, 2.98, 3.03, 3.20, 120), lampada(.48, .53, 3, 13.2, 3.20, 105), lampada(8.47, 8.52, 3, 13.2, 3.20, 105)]
A += [lampada(.8, 8.4, 14.95, 15.0, 3.27, 46, (1, .93, .82)), lampada(3.6, 6.9, 8.6, 8.65, 3.27, 40), lampada(3.6, 6.9, 5.9, 5.95, 3.27, 34)]   # de apoio: tira o breu do avesso dos balcões e do miolo
A += [lampada(.645, .66, 5.05 + i * .945, 5.05 + i * .945 + .02, 1.02, 4.2, FRIO, (0, math.pi / 2 * .9, 0)) for i in range(8)]
for o in A[-8:]: o.data.size = 1.6; o.data.size_y = .86
A += [lampada(3.4, 7.0, 14.26, 14.30, 1.135, 9, QUENTE), lampada(7.25, 8.9, 14.26, 14.30, .925, 4, (1, .88, .7)), lampada(3.4, 7.0, 14.18, 14.19, .72, 7, QUENTE, (-math.pi / 2, 0, 0)), lampada(7.25, 8.9, 14.18, 14.19, .70, 2.6, (1, .9, .74), (-math.pi / 2, 0, 0)), lampada(4.2, 6.3, 12.7, 13.25, .885, 5, FRIO), lampada(4.85, 5.35, 1.05, 2.7, .925, 4, FRIO), lampada(.7, 1.6, 16.55, 16.57, 1.1, 14, (1, .55, .2), (-math.pi / 2, 0, 0)), lampada(.7, 1.6, 16.3, 16.9, 2.36, 9, (1, .8, .55))]
for i in (-6, -5): A[i].data.size_y = .5
Ar = [lampada(-1.2, -1.0, -2.9, -2.5, 4.95, 90, (1, .82, .55)), lampada(.5, 8.5, -.42, -.36, 4.42, 60, (1, .86, .66), (-.35, 0, 0)), lampada(-.8, .7, -8.5, -8.45, 2.2, 22, (1, .78, .5)), lampada(9.2, 10.6, -8.5, -8.45, 2.2, 16, (1, .75, .75))]
sol = bpy.data.lights.new('sol', 'SUN'); sol.energy = 4; sol.angle = .03; B = bpy.data.objects.new('sol', sol); s.collection.objects.link(B); B.rotation_euler = (math.radians(58), 0, math.radians(-18))
CEU = .9; W[0].default_value = (.80, .90, 1, 1)
def acende(*l, ceu=0):
    W[1].default_value = ceu
    for o in A + Ar + [B]: o.hide_render = o not in l
s.render.bake.use_clear = True; s.render.bake.margin_type = 'EXTEND'
def assa(o, w, h, am, margem=3):
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; im = bpy.data.images.new('b', w, h, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Linear Rec.709'; s.render.bake.margin = margem
    for m in o.data.materials: n = next(q for q in m.node_tree.nodes if q.type == 'TEX_IMAGE' and not q.inputs[0].is_linked); n.image = im; m.node_tree.nodes.active = n
    s.cycles.samples = am; t = time.time(); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}); a = np.empty(w * h * 4, 'f'); im.pixels.foreach_get(a); bpy.data.images.remove(im); print('assado', o.name, w, h, round(time.time() - t, 1), 's  max', a.max().round(2), flush=True); return a.reshape(h, w, 4)[::-1, :, :3].copy()

R = {}
# sondas: um cubinho por ponto, um pixel por face. Faces na ordem do Three: +x -x +y -y +z -z
xs = np.arange(.5, 9, 1.); zs = np.arange(-1.5, 16, 1.); hs = np.array([.35, 1.1, 1.75]); G = np.array([(x, z, h) for h in hs for z in zs for x in xs]); D3 = np.array([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], float)
DB = np.stack([D3[:, 0], -D3[:, 2], D3[:, 1]], 1)
def quadros(cen, dir_, meio, col):
    """um quadrado de lado 2*meio por amostra, cada um com seu pixel numa folha de `col` colunas"""
    n = len(cen); u = np.roll(dir_, 1, axis=1); v = np.cross(dir_, u); V = np.stack([cen - (u + v) * meio, cen + (u - v) * meio, cen + (u + v) * meio, cen + (v - u) * meio], 1).reshape(-1, 3); m = bpy.data.meshes.new('q'); m.from_pydata(V.tolist(), [], np.arange(n * 4).reshape(-1, 4).tolist()); lin = math.ceil(n / col); i = np.arange(n); q = np.array([(.1, .1), (.9, .1), (.9, .9), (.1, .9)]); U = np.stack([(i % col)[:, None] + q[None, :, 0], (i // col)[:, None] + q[None, :, 1]], -1) / (col, lin); m.uv_layers.new(name='luz').data.foreach_set('uv', U.astype('f4').ravel())
    mt = bpy.data.materials.new('q'); mt.use_nodes = True; t = mt.node_tree; t.nodes.clear(); o_ = t.nodes.new('ShaderNodeOutputMaterial'); b = t.nodes.new('ShaderNodeBsdfDiffuse'); t.links.new(b.outputs[0], o_.inputs[0]); t.nodes.new('ShaderNodeTexImage'); m.materials.append(mt); o = bpy.data.objects.new('q', m); s.collection.objects.link(o); o.visible_diffuse = o.visible_shadow = o.visible_glossy = False; return o, lin
def le(a, n): return a[::-1].reshape(-1, 3)[:n]
gb = np.repeat(np.stack([G[:, 0], G[:, 1], G[:, 2]], 1), 6, 0); db = np.tile(DB, (len(G), 1)); sondas, ls = quadros(gb + db * .02, db, .02, 54)
I = d['instancias']; fr = np.stack([I['frente'][:, 0], -I['frente'][:, 2], I['frente'][:, 1]], 1); nf = np.stack([I['nfrente'][:, 0], -I['nfrente'][:, 2], I['nfrente'][:, 1]], 1); to = np.stack([I['topo'][:, 0], -I['topo'][:, 2], I['topo'][:, 1]], 1); n = len(fr)
pecas, lp = quadros(np.concatenate([fr, to]), np.concatenate([nf, np.tile((0., 0, 1), (n, 1))]), .018, 128)
sondas.hide_render = pecas.hide_render = True
for cam, li, ceu in (('a', A, 0), ('b', [B], CEU)):
    acende(*li, *(Ar if cam == 'a' else []), ceu=ceu)
    sondas.hide_render = False; R['sonda_' + cam] = le(assa(sondas, 54, ls, AM * 6, 0), len(gb)).reshape(3, 18, 9, 6, 3); sondas.hide_render = True
    pecas.hide_render = False; R['peca_' + cam] = le(assa(pecas, 128, lp, AM * 2, 0), 2 * n).reshape(2, n, 3); pecas.hide_render = True
    for a, o in alvos.items(): R[f'{a}_{cam}'] = assa(o, LADO[a], LADO[a], AM if a != 'rua' else max(16, AM))
    np.savez(OBRA + 'cru.npz', **R)
print('total', round(time.time() - T0, 1), 's', flush=True)
