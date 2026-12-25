"""Faz a loja inteira.  /opt/estudio/bl/bin/python tools/blender/loja/faz.py <etapa>...
  texturas   desenha os atlas em /opt/estudio/obra/loja
  malhas     monta loja, rua, festa e produtos, arruma a UV da luz -> malhas.pkl
  luz [n]    assa no Cycles com n amostras (padrão 32; final 160) -> cru.npz
  sai        tira o ruído, codifica a luz e escreve recursos/cena/
Sem etapa: todas. A pasta do bruto fica fora do repositório."""
import json, math, os, pickle, subprocess, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
RAIZ = os.path.abspath(AQUI + '/../../..'); OBRA = '/opt/estudio/obra/loja/'; SAI = RAIZ + '/recursos/cena/'
LADO = dict(estrutura=1024, moveis=1024, rua=1024)
SONDA_FAIXA = 4.

def gira(q, x, y, z, g):
    c, s = math.cos(g), math.sin(g); R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]); Z = np.diag([1, 1, -1.]); R = Z @ R @ Z; return {**q, 'P': (q['P'] @ R.T + (x, y, -z)).astype('f4'), 'N': (q['N'] @ R.T).astype('f4')}

def malhas():
    import loja, rua, produtos
    from malha import REPETE, arruma_luz
    reg = json.load(open(OBRA + 'atlas.json')); L, pecas = loja.tudo(reg); U, F = rua.tudo(reg); P = produtos.tudo(reg)
    for o in (L, U, F, P): o.fecha()
    grupos = {}
    for o, nome in ((L, 'loja'), (U, 'rua')):
        for n in o.nos.values():
            if n.luz:
                for m, q in n.partes.items(): q['atlas'] = 'rua' if nome == 'rua' else 'estrutura' if m in REPETE else 'moveis'; grupos.setdefault(q['atlas'], []).append(q)
    for a, l in grupos.items(): print(f'luz {a}: {arruma_luz(l, LADO[a]):.0f} px/m, {sum(len(q["cartas"]) for q in l)} cartas', flush=True)
    lista = lambda o: [dict(nome=n.nome, partes=n.partes, origem=n.origem, luz=n.luz) for n in o.nos.values()]
    # cada produto de prateleira: onde fica a frente e o topo, para receber a própria luz
    cheia, fr, nf, to = [], [], [], []
    for m, x, y, z, g, mv, cam in pecas:
        q = P.nos[m].partes['rotulos']; hi, lo = q['P'].max(0), q['P'].min(0); c, s = math.cos(g), math.sin(g); f = np.array([-s, 0, c]); cheia.append(gira(q, x, y, z, g)); d = hi[2] + .006; h = hi[1]; ctr = np.array([x, y, -z]); fr.append(ctr + f * d + (0, h * .62, 0)); nf.append(f); to.append(ctr + (0, h + .006, 0))
    rep = []; e = L.nos['pm_engradado_0'].partes['moveis']; cx = L.nos['pm_caixa_0'].partes['moveis']
    rep += [gira(e, *p) for p in ENGRADADOS]; rep += [gira(cx, *p) for p in CAIXAS]
    pickle.dump(dict(loja=lista(L), rua=lista(U), festa=lista(F), produtos=lista(P), pecas=pecas, cheia=cheia, repetidas=rep, instancias=dict(frente=np.array(fr), nfrente=np.array(nf), topo=np.array(to)), lado=LADO), open(OBRA + 'malhas.pkl', 'wb')); print('malhas prontas', len(pecas), 'produtos')

# onde ficam as peças repetidas que o jogo conta: (x, y, z, giro); a cena lê de luz.json
ENGRADADOS = [(.30, 2.15, 5.42 + i * .72, -math.pi / 2 + (.03, -.05, .02, .06, -.03, .04, -.02, .05, -.04, .02)[i]) for i in range(10)]
CAIXAS = [(2.50 + (.02, -.03, .01, -.02, .03, 0)[i], 1.488, 6.58 + i * .80, (.03, -.05, .04, -.02, .06, -.03)[i]) for i in range(6)]

def limpa(a):
    """OIDN pelo compositor do Blender: tira o ruído de uma imagem linear"""
    import bpy
    h, w, _ = a.shape; b = np.ones((h, w, 4), 'f'); b[..., :3] = a[::-1]; im = bpy.data.images.new('x', w, h, float_buffer=True); im.colorspace_settings.name = 'Linear Rec.709'; im.pixels.foreach_set(b.ravel()); im.filepath_raw = OBRA + 'x.exr'; im.file_format = 'OPEN_EXR'; im.save(); im = bpy.data.images.load(OBRA + 'x.exr', check_existing=False); im.colorspace_settings.name = 'Linear Rec.709'
    s = bpy.context.scene; s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100; s.render.use_compositing = True; s.render.compositor_device = 'CPU'; s.render.threads_mode = 'FIXED'; s.render.threads = 3
    g = bpy.data.node_groups.new('c', 'CompositorNodeTree'); s.compositing_node_group = g; g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); i = g.nodes.new('CompositorNodeImage'); i.image = im; d = g.nodes.new('CompositorNodeDenoise'); o = g.nodes.new('NodeGroupOutput'); g.links.new(i.outputs[0], d.inputs[0]); g.links.new(d.outputs[0], o.inputs[0])
    if not s.camera: c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera = c
    s.render.engine = 'CYCLES'; s.cycles.samples = 1; s.render.image_settings.file_format = 'OPEN_EXR'; s.view_settings.view_transform = 'Raw'; s.render.filepath = OBRA + 'y.exr'; bpy.ops.render.render(write_still=True); y = bpy.data.images.load(OBRA + 'y.exr', check_existing=False); z = np.empty(w * h * 4, 'f'); y.pixels.foreach_get(z); return np.maximum(z.reshape(h, w, 4)[::-1, :, :3], 0)

def otimiza(*a): subprocess.run(['node', RAIZ + '/tools/otimiza.mjs', *a], check=True, cwd=RAIZ)

def sai():
    import bpy
    from PIL import Image
    from malha import escreve_glb
    from produtos import RUG, TAM
    bpy.ops.wm.read_factory_settings(use_empty=True); os.makedirs(SAI, exist_ok=True); d = pickle.load(open(OBRA + 'malhas.pkl', 'rb')); z = np.load(OBRA + 'cru.npz'); J = dict(faixas={}, engradados=ENGRADADOS, caixas=CAIXAS)
    for a in LADO:
        for c in 'ab':
            im = limpa(z[f'{a}_{c}']); f = float(max(1., min(8., np.percentile(im.max(-1), 99.7) * 1.05))); J['faixas'][f'{a}_{c}'] = round(f, 3); Image.fromarray((np.sqrt(np.clip(im / f, 0, 1)) * 255 + .5).astype('u1')).save(OBRA + f'luz-{a}-{c}.png'); otimiza(OBRA + f'luz-{a}-{c}.png', SAI + f'luz-{a}-{c}.webp', f'--q={"90" if a != "rua" else "84"}')
    cod = lambda x: (np.sqrt(np.clip(x / SONDA_FAIXA, 0, 1)) * 255 + .5).astype('u1')
    # sondas.bin: sondas A e B (camada, face, altura, z, x, rgb), depois as peças
    S = np.stack([z['sonda_a'], z['sonda_b']]); S = S.transpose(0, 4, 1, 2, 3, 5); B = [cod(S).tobytes()]; pe = d['pecas']; n = len(pe); mod = sorted({p[0] for p in pe}); J['modelos'] = mod; J['pecas'] = n; J['rug'] = [RUG.get(m[3:].split('_')[0], .5) for m in mod]
    pos = np.array([(p[1], p[2], p[3]) for p in pe]); q = np.round(pos * [6000, 6000, 3500]).astype('u2'); B += [q.astype('<u2').tobytes(), np.round((np.array([p[4] for p in pe]) % (2 * math.pi)) / (2 * math.pi) * 65535).astype('<u2').tobytes(), np.array([(mod.index(p[0]), p[5], p[6], 0) for p in pe], 'u1').tobytes()]
    B += [cod(z['peca_a'].transpose(1, 0, 2)).tobytes(), cod(z['peca_b'].transpose(1, 0, 2)).tobytes()]; open(SAI + 'sondas.bin', 'wb').write(b''.join(B)); json.dump(J, open(SAI + 'luz.json', 'w'), separators=(',', ':'))
    tx = lambda n: OBRA + f'tx_{n}.png'
    def nos(l, so=None): return [dict(nome=n['nome'], origem=n['origem'] if np.any(n['origem']) else None, malha=[(m, {**q, 'P': (q['P'] - 0).astype('f4')}) for m, q in n['partes'].items()]) for n in l if n['partes']]
    for nome, mats, corte in (('loja', ['moveis', 'piso', 'bloco', 'queimado', 'reboco', 'rotulos'], 1024), ('rua', ['rua', 'asfalto', 'calcada'], 1024), ('festa', ['rua'], 1024)):
        escreve_glb(OBRA + nome + '.glb', nos(d[nome]), {m: tx(m) if m != 'rotulos' and nome != 'festa' else None for m in mats}); otimiza(OBRA + nome + '.glb', SAI + nome + '.glb', f'--max={corte}')
    for n in d['produtos']:
        for q in n['partes'].values(): q.pop('C', None); q.pop('F', None)
    escreve_glb(OBRA + 'produtos.glb', nos(d['produtos']), {'rotulos': None}); otimiza(OBRA + 'produtos.glb', SAI + 'produtos.glb'); otimiza(tx('rotulos'), SAI + 'rotulos.webp', '--max=1024', '--q=84'); otimiza(tx('rotulos'), SAI + 'rotulos-2k.webp', '--q=80')
    icones(d)
    print({f: os.path.getsize(SAI + f) // 1024 for f in sorted(os.listdir(SAI))})

def icones(d):
    """icones-produtos.webp: 6 x 4 casas de 128 px, fundo transparente, na ordem de luz.json -> icones"""
    import bpy
    from PIL import Image
    from produtos import TAM
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 48; s.cycles.use_denoising = True; s.render.threads_mode = 'FIXED'; s.render.threads = 3; s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = 192; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'Standard'
    w = s.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = .9; m = bpy.data.materials.new('r'); m.use_nodes = True; t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(OBRA + 'tx_rotulos.png'); t.links.new(i.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .38
    sol = bpy.data.lights.new('s', 'SUN'); sol.energy = 2.6; sol.angle = .5; o = bpy.data.objects.new('s', sol); s.collection.objects.link(o); o.rotation_euler = (.75, .1, -.6); c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; cam = bpy.data.objects.new('c', c); s.collection.objects.link(cam); s.camera = cam
    ordem = [n for n in TAM if any(p['nome'] == 'pr_' + n for p in d['produtos'])] + ['celular', 'carteira', 'garrafinha', 'chaveiro', 'sacola', 'cestinha']; folha = Image.new('RGBA', (6 * 128, 4 * 128))
    for k, id in enumerate(ordem):
        q = next(p for p in d['produtos'] if p['nome'] == 'pr_' + id)['partes']['rotulos']; me = bpy.data.meshes.new(id); me.from_pydata(np.stack([q['P'][:, 0], -q['P'][:, 2], q['P'][:, 1]], 1).tolist(), [], q['T'].tolist()); u = q['U'][q['T'].ravel()].copy(); u[:, 1] = 1 - u[:, 1]; me.uv_layers.new(name='u').data.foreach_set('uv', u.astype('f4').ravel()); me.materials.append(m); me.update(); me.normals_split_custom_set_from_vertices(np.stack([q['N'][:, 0], -q['N'][:, 2], q['N'][:, 1]], 1).tolist()); o = bpy.data.objects.new(id, me); s.collection.objects.link(o)
        lo, hi = q['P'].min(0), q['P'].max(0); ctr = (lo + hi) / 2; import mathutils; dr = mathutils.Vector((-.42, -1, .42)).normalized(); cam.location = mathutils.Vector((ctr[0], -ctr[2], ctr[1])) + dr * 3; cam.rotation_euler = (-dr).to_track_quat('-Z', 'Y').to_euler(); r = cam.rotation_euler.to_matrix().transposed(); v = np.array([r @ (mathutils.Vector((p[0], -p[2], p[1])) - cam.location) for p in q['P']]); c.ortho_scale = max(np.ptp(v[:, 0]), np.ptp(v[:, 1])) * 1.06; cc = (v.min(0) + v.max(0)) / 2; cam.location += r.transposed() @ mathutils.Vector((cc[0], cc[1], 0)); s.render.filepath = OBRA + 'ic.png'; bpy.ops.render.render(write_still=True); folha.paste(Image.open(OBRA + 'ic.png').resize((128, 128), Image.LANCZOS), ((k % 6) * 128, (k // 6) * 128)); bpy.data.objects.remove(o)
    J = json.load(open(SAI + 'luz.json')); J['icones'] = dict(colunas=6, linhas=4, ordem=ordem); json.dump(J, open(SAI + 'luz.json', 'w'), separators=(',', ':')); folha.save(OBRA + 'icones.png'); otimiza(OBRA + 'icones.png', SAI + 'icones-produtos.webp')

if __name__ == '__main__':
    a = sys.argv[1:] or ['texturas', 'malhas', 'luz', '160', 'sai']
    if 'texturas' in a: import texturas; texturas.tudo(); print('texturas prontas')
    if 'malhas' in a: malhas()
    if 'luz' in a: k = a.index('luz') + 1; subprocess.run(['nice', '-n', '10', sys.executable, AQUI + '/luz.py', a[k] if len(a) > k and a[k].isdigit() else '32'], check=True)
    if 'sai' in a: sai()
