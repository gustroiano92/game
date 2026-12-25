"""Esqueleto unico do jogo (ARQUITETURA 11.1): 47 ossos, 40 deformam, bracos a 38 graus.
Repouso lido de src/contratos/esqueleto.json. Em outro corpo mudam posicao e comprimento; direcao e giro, nunca.

  import sys; sys.path.insert(0, '<repo>/tools/blender/comum')
  import esqueleto, exporta
  arm = esqueleto.cria()                       corpo de referencia dos clipes: 1,70 m, quadril a 0,92
  arm = esqueleto.cria(esqueleto.ELENCO['livia'])

Proporcoes (todas opcionais): altura, cab (altura da cabeca, do queixo ao topo), quadril (altura do osso), ombro (x da junta do braco),
ombroZ, perna (x da junta da coxa), mao (fator), olho (x, y, z em alturas de cabeca), cabelo ((x, y, z) da raiz, comprimento total em m),
soquetes {nome: (x, y, z)}. Metros, pessoa olhando para -Y, pes em z = 0."""
import json
import math
import os

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
_J = json.load(open(os.path.join(REPO, 'src/contratos/esqueleto.json')))
REF = _J['ossos']
ALTURA, QUADRIL, QUEIXO = _J['altura'], _J['quadril'], REF['cabeca']['cabeca'][2]
OSSOS = list(REF)
SOQUETES = [n for n in OSSOS if n.startswith('soq_')]
DEFORMAM = [n for n in OSSOS if not n.startswith('soq_')]
BRACO = math.radians(38)
CENTRO_CABECA = .455            # do queixo ao centro da cabeca, em alturas de cabeca (cabeca.py)
OLHO = (.150, -.214, .030)      # centro do globo em alturas de cabeca, a partir do centro

# medidas de ARTE 4. As mesmas que corpo.py usa: quem anima pode criar o esqueleto de cada pessoa sem carregar malha.
ELENCO = {
    'gustavo':  dict(altura=1.80, cab=.337, ombro=.196, perna=.092, mao=1.12),
    'rachel':   dict(altura=1.66, cab=.321, ombro=.146, perna=.082, mao=.98),
    'tatiane':  dict(altura=1.64, cab=.319, ombro=.148, perna=.084, mao=.98),
    'vitoria':  dict(altura=1.68, cab=.319, ombro=.152, perna=.085, mao=1.0),
    'kethelyn': dict(altura=1.67, cab=.312, ombro=.132, perna=.066, mao=.94),
    'livia':    dict(altura=1.04, cab=.289, ombro=.087, perna=.050, mao=.68, crianca=True),
    'cecilia':  dict(altura=.86,  cab=.270, ombro=.079, perna=.049, mao=.60, crianca=True),
}


def _soma(a, b, k=1.):
    return tuple(x + y * k for x, y in zip(a, b))


def _dif(a, b):
    return tuple(x - y for x, y in zip(a, b))


def medidas(p=None):
    """{osso: (cabeca, cauda, z)} para as proporcoes dadas; sem proporcoes, o repouso de referencia exato."""
    if not p:
        return {n: (tuple(o['cabeca']), tuple(o['cauda']), tuple(o['z'])) for n, o in REF.items()}
    H = p.get('altura', ALTURA)
    s = H / ALTURA
    hc = p.get('cab', H * .315 / ALTURA)
    ch = H - hc
    hq = p.get('quadril', ch * (.600 if p.get('crianca') else QUADRIL / QUEIXO))
    kp = hq / QUADRIL                                   # pernas: a mesma escala que o clipe usa na posicao do quadril
    kt = (ch - hq) / (QUEIXO - QUADRIL)                 # tronco
    zt = lambda z: hq + (z - QUADRIL) * kt
    ox = p.get('ombro', REF['braco_L']['cabeca'][0] * s)
    oz = p.get('ombroZ', zt(1.298))                     # 2 cm abaixo da referencia: o pescoco aparece com a cabeca grande
    px = p.get('perna', REF['coxa_L']['cabeca'][0] * s)
    km = p.get('mao', 1.) if 'mao' in p else s
    y0 = REF['quadril']['cabeca'][1] * s
    zc = ch + CENTRO_CABECA * hc
    olho = p.get('olho', OLHO)
    M = {}
    alvo = {}
    for n, o in REF.items():
        a, b = tuple(o['cabeca']), tuple(o['cauda'])
        l = -1 if n.endswith('_R') else 1
        d, base = _dif(b, a), n[:-2] if n[-2:] in ('_L', '_R') else n
        if n == 'raiz':
            A, k = (0, 0, 0), s
        elif base in ('quadril', 'coluna1', 'coluna2', 'peito', 'pescoco'):
            A, k = (0, y0, zt(a[2])), kt
        elif base == 'cabeca':
            A, k = (0, y0, ch), hc / d[2]
        elif base == 'olho':
            A, k = (l * olho[0] * hc, y0 + olho[1] * hc, zc + olho[2] * hc), hc / .315
        elif base == 'soq_cabeca':
            A, k = (0, y0, H), s
        elif base.startswith('cabelo'):
            raiz, comp = p.get('cabelo', ((0, y0 + .38 * hc, zc + .16 * hc), 1.143 * hc))
            f, t = {'cabelo1': (0, .3056), 'cabelo2': (.3056, .3333), 'cabelo3': (.6389, .3611)}[base]
            A, k = _soma(raiz, (0, 0, -comp * f)), comp * t / -d[2]
        elif base == 'clavicula':
            A, k = (l * .03 * s, y0, oz), (ox - .03 * s) / abs(d[0])
        elif base == 'braco':
            A, k = (l * ox, y0, oz), s
        elif base in ('antebraco', 'mao'):
            A, k = alvo[{'antebraco': 'braco', 'mao': 'antebraco'}[base] + n[-2:]], s if base == 'antebraco' else km
        elif base[:-1] in ('polegar', 'indicador', 'dedos') or base == 'soq_mao':
            m = REF['mao' + n[-2:]]['cabeca']
            A, k = _soma(M['mao' + n[-2:]][0], _dif(a, m), km), km
        elif base == 'coxa':
            A, k = (l * px, y0, a[2] * kp), kp
        elif base == 'perna':
            A, k = alvo['coxa' + n[-2:]], kp
        elif base == 'pe':
            A, k = alvo['perna' + n[-2:]], kp
        elif base == 'ponta':
            A, k = alvo['pe' + n[-2:]], kp
        else:                                           # soquetes de cintura, bolso e bolsa
            A, k = (a[0] * s, a[1] * s, a[2] * kp), s
        A = p.get('soquetes', {}).get(n, A)
        M[n] = (tuple(float(v) for v in A), tuple(float(v) for v in _soma(A, d, k)), tuple(o['z']))
        alvo[n] = M[n][1]
    return M


def cria(p=None, nome='esqueleto'):
    """Cria a armadura na cena e devolve o objeto. Um por arquivo."""
    import bpy
    from mathutils import Vector
    bpy.context.scene.render.fps = 30                   # arquivo vazio vem a 24 e estraga a duracao dos clipes
    dados = bpy.data.armatures.new(nome)
    arm = bpy.data.objects.new(nome, dados)
    bpy.context.scene.collection.objects.link(arm)
    for o in bpy.context.selected_objects:
        o.select_set(False)
    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for n, (a, b, z) in medidas(p).items():
        e = dados.edit_bones.new(n)
        e.head, e.tail = a, b
        e.align_roll(Vector(z))
        if REF[n]['pai']:
            e.parent = dados.edit_bones[REF[n]['pai']]
        e.use_connect = False
        e.use_deform = not n.startswith('soq_')
    bpy.ops.object.mode_set(mode='OBJECT')
    for b in arm.pose.bones:
        b.rotation_mode = 'QUATERNION'
    return arm


def confere(p=None):
    """Erro se alguma direcao de repouso sair da referencia."""
    ruins = []
    for n, (a, b, _) in medidas(p).items():
        d, r = _dif(b, a), _dif(REF[n]['cauda'], REF[n]['cabeca'])
        c = sum(x * y for x, y in zip(d, r)) / (math.hypot(*d) * math.hypot(*r))
        if c < .99999:
            ruins.append(n)
    assert not ruins, 'direcao de repouso diferente da referencia: ' + ' '.join(ruins)


if __name__ == '__main__':
    confere()
    for q, v in ELENCO.items():
        confere(v)
        M = medidas(v)
        print(q, 'quadril %.3f  joelho %.3f  ombro %.3f  punho %.3f' % (M['quadril'][0][2], M['perna_L'][0][2], M['braco_L'][0][2], M['mao_L'][0][2]))
