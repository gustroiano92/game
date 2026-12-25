"""A loja: estrutura (es_), móveis (mv_), peças que se mexem (pm_, pt_) e a lista de produtos nas prateleiras.
Medidas da planta (src/contratos/planta.js). tudo(regioes) -> (Obra, pecas), onde pecas = [(modelo, x, y, z, giro, movel, camada)]."""
import math
import numpy as np
from malha import Obra, A, hexa, uni
from texturas import mistura
import produtos as PR

MOVEL = {n: i + 1 for i, n in enumerate('geladeiras gondolaA gondolaB gondolaC paredeDir vitrine frios ilha mesa carrinho papelao engradados caixa2 caixa1 bracos2 bracos1 banco freezer poste pilha postesCorrente corrente cestinhas'.split())}
PRETO, PRETO2, INOX, MADEIRA, OURO, VER, CREME, BLOCO, JUNTA = '#2f3138', '#202126', '#c9ced0', '#b57a45', '#FFC21A', '#D8182B', '#FFF8EC', '#e9e6de', '#cfcbc0'
VITRINE_, GELADEIRA_, SEMPRE_, FORNO_, MONITOR_ = 2, 3, 4, 5, 6
PI = math.pi
def tinta(p, cor=PRETO, rug=.5, metal=0, reg='branco', **k): return p.pinta(mat='moveis', cor=cor, rug=rug, metal=metal, reg=reg, aceso=0, dens=1., esc=None, **k)
def inox(p, rug=.3, **k): return tinta(p, INOX, rug, 1, 'inox', **{**k}).pinta(esc=(1.2, 1.2))
def pau(p, cor=MADEIRA, rug=.6): return tinta(p, cor, rug, 0, 'madeira')
def papel(p, f, d, a0, a1, b0, b1, reg, rug=.75, **k): p.face(f, *((d, b0, b1, a0, a1) if f in 'xX' else (d, a0, a1, b0, b1)), **{**dict(mat='moveis', reg=reg, cor='#ffffff', rug=rug, metal=0, esc=None), **k})

class Enche:
    """põe produtos em fila numa prateleira. sentido: letra da face para onde o rótulo olha"""
    GIRO = dict(z=0, x=PI / 2, Z=PI, X=-PI / 2)
    def __init__(s): s.l = []; s.r = np.random.default_rng(11); s.livre = []
    def um(s, modelo, x, y, z, giro, movel, camada=0): s.l.append((modelo, x, y, z, giro, movel, camada))
    def fila(s, id, movel, f, d, a0, a1, y, var=0, folga=.012, fileiras=2, alto=1, falta=.02, prof=None, camada0=0):
        """id de a0 a a1 ao longo do móvel; d = plano da frente; pilhas de `alto`"""
        w, h, p = PR.TAM[id]; p = prof or p; n = max(1, int((a1 - a0 + folga) / (w + folga))); passo = (a1 - a0 - w) / max(1, n - 1) if n > 1 else 0; passo = min(passo, (w + folga) * 1.12); ini = (a0 + a1) / 2 - passo * (n - 1) / 2; sg = 1 if f in 'xz' else -1
        nv = len(PR.VAR.get(id, [0])); m = f'pt_{id}_m' + (f'_{var % nv}' if var % nv else '')
        for i in range(n):
            a = ini + i * passo
            if any(q[0] == movel and q[1] == f and q[2] < a < q[3] and abs(q[4] - y) < .1 for q in s.livre): continue
            for j in range(alto):
                for k in range(fileiras):
                    if s.r.random() < falta * (1 + 2 * (j == alto - 1)) and k == 0: continue
                    if j < alto - 1 and k > 0: continue
                    e = d + sg * (.02 + p / 2 + k * (p + .01)) + s.r.uniform(-.004, .004); g = s.GIRO[f] + s.r.normal(0, .035); q = a + s.r.uniform(-.003, .003); s.um(m, *((e, y + j * h, q) if f in 'xX' else (q, y + j * h, e)), g, movel, camada0 + k)

def etiqueta_trilho(p, f, d, a0, a1, y, i=0):
    """testeira da prateleira: trilho preto com etiquetas amarelas"""
    n = max(1, round((a1 - a0) / .86)); L = (a1 - a0) / n
    for k in range(n): u0 = .5 * ((i + k) % 2); r = p.obra.regioes['moveis'][f'etq{(i + k // 2) % 4}']; w = r[2] - r[0]; f_ = min(.5, L / 1.72); rr = (r[0] + w * u0, r[1], r[0] + w * (u0 + f_), r[3]); b0, b1 = a0 + k * L, a0 + (k + 1) * L; papel(p, f, d, b0, b1, y - .036, y + .004, rr, .5, dens=.7)

def estrutura(o):
    p = o.no('es_piso'); p.pinta(mat='piso', rug=.5, dens=1.35); p.face('Y', 0, 0, 9, 0, 16, nu=6, nv=10)
    p = o.no('es_paredes'); p.pinta(mat='bloco', rug=.85, dens=.8)
    p.face('X', 0, 0, 3.4, 0, 16, nu=2, nv=8); p.face('x', 9, 0, 3.4, 0, 16, nu=2, nv=8)
    q = o.no('es_fundo'); q.pinta(mat='reboco', cor='#e3cfc2', rug=.8, dens=.95); x0, x1, h = .63, 1.67, 2.03
    q.face('z', 16, 0, x0, 0, 2.15); q.face('z', 16, x1, 9, 0, 2.15, nu=4); q.face('z', 16, x0, x1, h, 2.15); q.pinta(mat='queimado', cor='#ffffff', rug=.7); q.face('z', 16, 0, 9, 2.15, 3.4, nu=4)
    # recuo do forno, atrás da porta do estoque
    q.pinta(mat='reboco', cor='#f0dcc2', rug=.8, dens=.7); q.face('X', x0 - .35, 0, 2.4, 16.12, 17.7); q.face('x', x1 + .5, 0, 2.4, 16.12, 17.7); q.face('z', 17.7, x0 - .35, x1 + .5, 0, 2.4); q.face('y', 2.4, x0 - .35, x1 + .5, 16, 17.7); q.pinta(mat='piso', cor='#ffffff', rug=.6); q.face('Y', 0, x0 - .35, x1 + .5, 16, 17.7)
    q.pinta(mat='reboco', cor='#dcc7b8', dens=1); q.face('X', x0, 0, h, 16, 16.12); q.face('x', x1, 0, h, 16, 16.12); q.face('y', h, x0, x1, 16, 16.12)
    # topos de parede: é o que se vê de cima, na visão de maquete
    c = o.no('es_topo_paredes'); c.pinta(mat='reboco', cor='#d6d1c4', rug=.8, dens=.35); c.face('Y', 3.41, -.16, 0, -.0, 16.16); c.face('Y', 3.41, 0, 9.16, 16, 16.16); c.face('Y', 3.41, 9, 9.16, 0, 16); c.pinta(cor='#cfc9ba'); c.face('x', -.16, -.1, 3.41, 0, 16.16); c.face('z', 0, -.16, 0, 0, 3.41); c.face('Z', 16.16, -.16, 9.16, -.1, 3.41); c.face('X', 9.16, -.1, 3.41, 0, 16.16); c.face('z', 0, 9, 9.16, 0, 3.41)
    # rodapés e cantos
    m = o.no('es_miudos'); tinta(m, '#8f979a', .7); m.pinta(dens=.6); m.caixa(0, .02, 0, .10, 0, 16, ch=.004, faces='XY'); m.caixa(8.98, 9, 0, .10, 0, 16, ch=.004, faces='xY'); m.caixa(x1, 9, 0, .10, 15.98, 16, ch=.004, faces='zY'); m.caixa(0, x0, 0, .10, 15.98, 16, ch=.004, faces='zY')
    pau(m, '#8a5a32'); m.caixa(0, 9, 2.10, 2.17, 15.965, 16, ch=.006, faces='zYy')
    # batente e porta de vaivém do estoque, aberta para dentro
    tinta(m, '#8d979c', .45); m.caixa(x0 - .06, x0, 0, h + .06, 15.96, 16.1, ch=.005, faces='xXz'); m.caixa(x1, x1 + .06, 0, h + .06, 15.96, 16.1, ch=.005, faces='xXz'); m.caixa(x0 - .06, x1 + .06, h, h + .06, 15.96, 16.1, ch=.005, faces='xXzYy')
    with m.em(x0 + .02, 0, 16.08, -1.42):  # a folha gira para o fundo e mostra o visor redondo
        tinta(m, '#f4f6f5', .45); m.caixa(0, .96, .02, 2.0, -.02, .02, ch=.006, faces='xXYzZ'); inox(m); m.caixa(.03, .93, .06, .34, -.025, -.02, ch=.002, faces='z'); m.caixa(.03, .93, .06, .34, .02, .025, ch=.002, faces='Z')
        for z, g in ((-.021, 0), (.021, PI)):
            with m.em(.48, 1.45, z, g): tinta(m, '#9aa3a7', .35); m.torno([(.17, 0), (.2, .0), (.2, .014), (.165, .014)][::-1], 20, eixo='z'); m.poli('z', -.004, [(math.sin(a) * .17, math.cos(a) * .17) for a in np.linspace(0, 2 * PI, 19)[:-1]], cor='#ffd9a0', rug=.1, aceso=VITRINE_)
    # prateleira de sacos de farinha dentro do recuo
    pau(m); m.caixa(1.72, 2.12, 1.05, 1.08, 16.3, 17.6, ch=.004); 
    for i in range(3): tinta(m, ('#efe4cb', '#e6d6b6', '#efe4cb')[i], .85); m.caixa(1.76, 2.08, 1.08, 1.42, 16.36 + i * .4, 16.70 + i * .4, ch=.06, faces='xYzZ'); m.caixa(1.76, 2.08, 0, .42, 16.36 + i * .4, 16.72 + i * .4, ch=.06, faces='xYzZ')
    # forno: corpo de inox e lastro aceso
    f = o.no('es_forno'); inox(f, .32); f.caixa(.42, 1.62, 0, 1.95, 16.62, 17.6, ch=.012, faces='xXzY'); tinta(f, '#23242a', .5); f.caixa(.5, 1.54, 1.72, 1.86, 16.60, 16.63, ch=.004, faces='xXYyz')
    for i in range(3): botao(f, 1.18 + i * .12, 1.79, 16.60, .03, (VER, '#ececec', '#ececec')[i])
    papel(f, 'z', 16.598, .56, .80, 1.745, 1.835, 'monitor', .2, aceso=MONITOR_)
    tinta(f, '#1b1c20', .7); f.caixa(.55, 1.49, .55, 1.62, 16.605, 16.63, ch=.004, faces='xXYyz'); 
    p = o.no('es_forno_dentro', luz=False); tinta(p, '#ffffff', .8); p.pinta(aceso=FORNO_); p.face('z', 16.602, .63, 1.41, .63, 1.54, cor='#ff8a2a')
    for i in range(3):
        y = .72 + i * .28; p.pinta(aceso=FORNO_); p.caixa(.65, 1.39, y, y + .02, 16.585, 16.60, ch=0, faces='zY', cor='#6b3210')
        for j in range(6): 
            with p.em(.71 + j * .125, y + .02, 16.597): p.bola(.052, (1, .62, .2), 8, 5, cor='#ffb45a')
    # porta do forno em duas folhas de vidro: a peça que brilha e que se toca
    d = o.no('pm_forno', origem=(1.02, 0, 16.60), luz=False); inox(d, .28); d.caixa(.57, 1.47, .57, .63, 16.555, 16.585, ch=.005, faces='xXYyz'); d.caixa(.57, 1.47, 1.54, 1.60, 16.555, 16.585, ch=.005, faces='xXYyz'); d.caixa(.57, .63, .63, 1.54, 16.555, 16.585, ch=.005, faces='xXz'); d.caixa(1.41, 1.47, .63, 1.54, 16.555, 16.585, ch=.005, faces='xXz'); d.tubo([(.68, 1.05, 16.55), (.68, 1.05, 16.51), (.68, .7, 16.51), (.68, .7, 16.55)], .012, 6)
    # trilhos de LED: o retângulo que todo mundo reconhece
    t = o.no('es_trilhos', luz=False)
    for a, b in (((.5, 3), (8.5, 3)), ((8.5, 3), (8.5, 13.2)), ((8.5, 13.2), (.5, 13.2)), ((.5, 13.2), (.5, 3))):
        z0, z1, a0, a1 = min(a[1], b[1]), max(a[1], b[1]), min(a[0], b[0]), max(a[0], b[0]); e = .032; tinta(t, PRETO2, .5); t.caixa(a0 - e, a1 + e, 3.232, 3.285, z0 - e, z1 + e, ch=.006, faces='xXYzZ'); t.caixa(a0 - .017, a1 + .017, 3.214, 3.235, z0 - .017, z1 + .017, ch=.006, faces='xXyzZ', cor='#ffffff', aceso=1)
    # o que só se vê de dentro: laje, vigas, eletrocalha, cabos
    q = o.no('es_teto', luz=True); q.pinta(mat='reboco', cor='#dcd8ce', rug=.85, dens=.5); q.face('y', 3.38, -.1, 9.1, -.1, 16.1, nu=4, nv=6)
    q = o.no('es_teto_coisas'); tinta(q, '#c4bfb2', .85); q.pinta(dens=.4)
    for z in (4.1, 8.2, 12.2): q.caixa(-.02, 9.02, 3.29, 3.40, z - .11, z + .11, ch=.01, faces='yzZ')
    tinta(q, '#3a3c43', .5); q.pinta(dens=.3); q.caixa(5.02, 5.18, 3.30, 3.36, .1, 15.9, ch=.006, faces='xXy'); 
    for x in (.5, 8.5):
        for z in (4.6, 6.6, 9, 11.2, 13): q.tubo([(x, 3.28, z), (x, 3.39, z)], .004, 4)
    r = np.random.default_rng(2)
    for i, (x, z, c) in enumerate(((.5, 3, '#222328'), (5.1, 3, '#222328'), (8.3, 14.6, '#e6e2d8'))):  # rolinho de fio que alguém prometeu arrumar
        for j in range(3): a = np.linspace(0, 2 * PI, 15); R = .07 + j * .02; q.tubo(np.stack([x + .1 + np.cos(a) * R, 3.33 - j * .02 + np.sin(a * 2 + j) * .012, z + .12 + np.sin(a) * R * .8], 1), .006, 4, cor=c)
    # ventilador de teto parado, com a cordinha
    inox(q, .4); q.pinta(dens=.5)
    # parede da esquerda: placa de saída, quadro de luz, aviso, extintor
    m = o.no('es_miudos'); tinta(m, '#d9d2b8', .7); m.caixa(0, .018, 1.33, 2.17, 1.33, 2.17, ch=.003, faces='XYyzZ'); papel(m, 'X', .0185, 1.35, 2.15, 1.35, 2.15, 'saida'); tinta(m, '#6d757a', .45); m.caixa(0, .055, 1.22, 1.78, .71, 1.13, ch=.006, faces='XYyzZ')
    for i in range(8):  # disjuntores
        z = .775 + i * .041; m.caixa(.055, .064, 1.44, 1.52, z, z + .032, ch=.002, faces='XYyzZ', cor='#e9e9e4'); m.caixa(.064, .076, 1.475 + .02 * (i != 3), 1.495 + .02 * (i != 3), z + .009, z + .023, ch=.002, faces='XYyzZ', cor=VER if i == 3 else '#33353c')
    for f, x, z in (('X', .16, .5), ('x', 8.84, 5.05)):  # extintores
        tinta(m, VER, .32); 
        with m.em(x, .36, z, PI / 2 if f == 'X' else -PI / 2):
            m.torno([(.0, 0), (.06, .0), (.072, .02), (.072, .40), (.05, .46), (.025, .49), (.025, .52)], 16); tinta(m, '#1d1e23', .5); m.caixa(-.014, .014, .52, .56, -.05, .07, ch=.004); m.tubo([(0, .53, -.04), (.06, .5, -.05), (.095, .34, -.03), (.092, .2, 0)], .01, 6); m.face('z', -.0735, -.03, .03, .16, .30, cor='#f4f0e2'); m.face('z', -.0742, -.022, .022, .24, .28, cor=VER)
    papel(m, 'X', .012, .37, .63, 1.05, 1.16, 'sorria')
    # parede do fundo: relógio, calendário, quadro da funcionária, avisos, espelho convexo
    pau(m, '#5a3a22')
    with m.em(3.05, 2.72, 15.99): tinta(m, '#2a2b31', .4); m.torno([(.225, .045), (.25, .035), (.25, .0)], 28, eixo='z'); m.poli('z', -.03, [(math.sin(a) * .23, math.cos(a) * .23) for a in np.linspace(0, 2 * PI, 25)[:-1]], reg='relogio', cor='#ffffff', rug=.5)
    pt = o.no('pt_ponteiro_hora', origem=(3.05, 2.72, 15.952), luz=False); tinta(pt, '#2A1C16', .5); pt.caixa(3.041, 3.059, 2.70, 2.84, 15.950, 15.954, ch=0, faces='z'); pt = o.no('pt_ponteiro_minuto', origem=(3.05, 2.72, 15.948), luz=False); tinta(pt, '#D8182B', .5); pt.caixa(3.044, 3.056, 2.69, 2.905, 15.946, 15.95, ch=0, faces='z')
    papel(m, 'z', 15.985, 1.92, 2.22, 1.36, 1.77, 'mes'); papel(m, 'z', 15.985, 2.40, 2.98, 1.42, 1.81, 'avisos'); papel(m, 'z', 15.985, .16, .46, 1.35, 1.76, 'calend')
    with m.em(8.72, 2.86, 15.7, .62, .42): tinta(m, '#2a2b31', .4); m.torno([(.0, -.0), (.29, .0), (.30, .02), (.30, .04)], 28, eixo='z', arco=(0, 1)) ; inox(m, .04); m.torno([(.29, .035), (.27, .07), (.2, .11), (.1, .132), (0, .137)][::-1], 24, eixo='z', liso=180, cor='#ffffff', reg='branco')
    m.tubo([(8.85, 2.95, 15.99), (8.8, 2.9, 15.82)], .014, 6, reg='branco', cor='#2a2b31', metal=0)
    # placas da padaria e dos frios, na faixa de cimento
    for reg, x, w, h_ in (('padaria', 5.2, 1.7, .40), ('frios', 8.07, 1.0, .33)):
        y = 2.74; tinta(m, '#5b3317' if reg == 'padaria' else '#22232a', .6); m.caixa(x - w / 2, x + w / 2, y - h_ / 2, y + h_ / 2, 15.93, 15.965, ch=.008, faces='xXYyzZ', regs=dict(z=reg), por=dict(z=dict(cor='#ffffff'))); tinta(m, '#1d1e23', .5); [m.tubo([(x + s * w * .4, y + h_ / 2, 15.95), (x + s * w * .4, 3.3, 15.95)], .005, 4) for s in (-1, 1)]
    # prateleira de pão atrás da Rachel
    pau(m, '#c08850')
    for y in (1.42, 1.78): m.caixa(3.6, 6.7, y - .03, y, 15.72, 15.99, ch=.005, faces='xXYyz'); [m.caixa(x, x + .03, y - .19, y - .03, 15.86, 15.99, ch=.004, faces='xXzy') for x in (3.75, 5.13, 6.5)]
    # cartaz do fiado
    papel(m, 'z', 15.985, 6.86, 7.12, 1.40, 1.75, 'fiado')
    # câmera e tomada da coluna: mv_poste. Piso tátil de borracha na entrada
    tinta(m, '#3a3c42', .85); tapete(m)

def botao(p, x, y, z, r, cor): 
    with p.em(x, y, z): p.torno([(0, .022), (r * .8, .022), (r, .012), (r, 0)][::-1][::-1], 12, eixo='z', cor=cor, metal=0, reg='branco')

def tapete(m):
    tinta(m, '#43464d', .9, reg='borracha'); m.caixa(5.9, 7.9, 0, .014, .28, 1.12, ch=.006, faces='xXYzZ'); tinta(m, '#c23a30', .9, reg='borracha'); m.face('Y', .0146, 5.96, 7.84, .34, 1.06)
    with m.em(6.9, .0152, .70, 0, PI / 2): m.texto('OI, VIZINHO!', .17, .0, 2, .006, cor='#fff3d6', rug=.9)

def gondola(o, E, nome, x0, x1, linhas, lados, ponta, ponta_fundo=None, L0=5.7, L1=11.6):
    p = o.no('mv_' + nome, movel=MOVEL[nome]); k = MOVEL[nome]; xm = (x0 + x1) / 2; ys = (.15, .49, .83, 1.17); topo = 1.5; z0, z1 = L0 + .02, L1 - .02; zp = z0 + .30; zf = z1 - (.28 if ponta_fundo else 0)
    tinta(p, PRETO2, .6); p.pinta(dens=.8); p.caixa(x0 + .03, x1 - .03, 0, .13, z0 + .03, z1 - .03, ch=.006, faces='xXzZ')
    tinta(p, '#3b3d45', .55, reg='perf'); p.pinta(esc=(1.0, 1.0)); p.caixa(xm - .02, xm + .02, .15, 1.44, zp, zf, ch=0, faces='xX')
    tinta(p, PRETO, .45)
    for i, y in enumerate(ys):
        d = 0 if i == 0 else .035 + .01 * i
        for f, a, b in (('x', x0 + d, xm - .02), ('X', xm + .02, x1 - d)):
            tinta(p, PRETO, .45); p.caixa(a, b, y - .022, y, zp, zf, ch=.003, faces='Yy' + f, por=dict(y=dict(dens=.35), Y=dict(dens=.8))); etiqueta_trilho(p, f, a - .003 if f == 'x' else b + .003, zp + .01, zf - .01, y, i + (f == 'X') * 2)
        # ponta virada para a rua
        tinta(p, PRETO, .45); p.caixa(x0 + .02, x1 - .02, y - .022, y, z0 + d, zp, ch=.003, faces='Yyz', por=dict(y=dict(dens=.35))); etiqueta_trilho(p, 'z', z0 + d - .003, x0 + .03, x1 - .03, y, i)
        if ponta_fundo: tinta(p, PRETO, .45); p.caixa(x0 + .02, x1 - .02, y - .022, y, zf, z1 - d, ch=.003, faces='YyZ', por=dict(y=dict(dens=.35)))
    tinta(p, '#3b3d45', .55, reg='perf'); p.pinta(esc=(1., 1.)); p.face('z', zp - .001, x0 + .03, x1 - .03, .15, 1.44)
    if ponta_fundo: p.face('Z', zf + .001, x0 + .03, x1 - .03, .15, 1.44)
    else: tinta(p, PRETO, .5); p.face('Z', z1, x0 + .02, x1 - .02, .13, 1.44)
    tinta(p, '#3a3c44', .42)  # montantes
    n = 5
    for i in range(n + 1): z = zp + (zf - zp) * i / n; [p.caixa(*(a, b), .13, 1.46, z - .014, z + .014, ch=.003, faces='xXzZ', dens=.5) for a, b in ((x0 + .005, x0 + .035), (x1 - .035, x1 - .005))]
    # tampo com aba: não é laje preta, tem rebaixo, friso e testeira
    tinta(p, '#4a4d56', .5); p.pinta(dens=1.1); p.caixa(x0, x1, topo - .05, topo - .012, z0, z1, ch=.004, faces='xXyYzZ', por=dict(y=dict(dens=.3)))
    tinta(p, '#5a5e69', .45)
    for a, b in ((x0, x0 + .022), (x1 - .022, x1)): p.caixa(a, b, topo - .012, topo + .012, z0, z1, ch=.004, faces='xXYzZ', dens=.7)
    for a, b in ((z0, z0 + .022), (z1 - .022, z1)): p.caixa(x0 + .022, x1 - .022, topo - .012, topo + .012, a, b, ch=.004, faces='zZY', dens=.7)
    # produtos
    for f, faixas in lados.items():
        for i, y in enumerate(ys):
            d = 0 if i == 0 else .035 + .01 * i; plano = x0 + d if f == 'x' else x1 - d; a = zp + .03
            for id, var, larg, alto in faixas[i]:
                b = min(a + larg, zf - .02)
                if b - a < .1: break
                E.fila(id, k, f, plano, a, b - .03, y, var, alto=alto); a = b
    for i, y in enumerate(ys): id, var, alto = ponta[i]; E.fila(id, k, 'z', z0 + (0 if i == 0 else .035 + .01 * i), x0 + .05, x1 - .05, y, var, alto=alto)
    if ponta_fundo:
        for i, y in enumerate(ys): id, var, alto = ponta_fundo[i]; E.fila(id, k, 'Z', z1 - (0 if i == 0 else .035 + .01 * i), x0 + .05, x1 - .05, y, var, alto=alto)
    return p

def papelao(p, x, y, z, w, h, d, giro=0, abre=False, cor='#ffffff', rot=('cx_a', 'cx_b'), semente=0):
    """caixa de papelão com rótulo e fita, fechada ou de aba aberta"""
    tinta(p, cor, .85)
    with p.em(x, y, z, giro):
        if not abre: p.caixa(-w / 2, w / 2, 0, h, -d / 2, d / 2, ch=.006, faces='xXYzZ', regs=dict(z=rot[0], Z=rot[1], x='cx_c', X='cx_liso', Y='cx_topo')); return
        p.caixa(-w / 2, w / 2, 0, h, -d / 2, d / 2, ch=.004, faces='xXzZ', regs=dict(z=rot[0], Z=rot[1], x='cx_c', X='cx_liso')); p.pinta(reg='cx_liso', cor='#b98452')
        for f, d_ in (('X', -w / 2 + .006), ('x', w / 2 - .006)): p.face(f, d_, .02, h, -d / 2, d / 2)
        for f, d_ in (('Z', -d / 2 + .006), ('z', d / 2 - .006)): p.face(f, d_, -w / 2, w / 2, .02, h)
        p.face('Y', h * .35, -w / 2, w / 2, -d / 2, d / 2); p.pinta(cor=cor)
        for g, X, Z, L in ((0, 0, -d / 2, w), (PI, 0, d / 2, w), (PI / 2, -w / 2, 0, d), (-PI / 2, w / 2, 0, d)):
            with p.em(X, h, Z, g, -.9 - .25 * ((semente + int(g * 3)) % 3)): p.caixa(-L / 2 + .004, L / 2 - .004, 0, w * .32, -.004, .004, ch=0, faces='zZxXY')

def cesto(p, x, y, z, w, h, d, giro=0, cor='#c08a4e'):
    """cesto de vime: gomos trançados na normal e na cor"""
    with p.em(x, y, z, giro):
        tinta(p, cor, .8); n = 5
        for i in range(n):
            y0, y1 = h * i / n, h * (i + 1) / n; k = .86 + .14 * (i + .5) / n; c = mistura(cor, '#5a3414', .0 if i % 2 else .16); c = '#%02x%02x%02x' % c; p.caixa(-w / 2 * k, w / 2 * k, y0, y1, -d / 2 * k, d / 2 * k, ch=h / n * .42, faces='xXzZ' + ('Y' if i == n - 1 else 'Yy'), cor=c, reg='madeira', dens=.8)
        p.face('Y', h + .001, -w * .42, w * .42, -d * .42, d * .42, cor='#5a3a20')

def moveis(o, E):
    # ───── geladeiras ─────
    p = o.no('mv_geladeiras', movel=1); E.livre += [(1, 'X', z - .36, z + .36, .84) for z in (6.4, 8.3, 10.2)]
    tinta(p, PRETO, .45); p.caixa(0, .70, 0, .13, 5, 12.6, ch=.006, faces='XzZ'); p.caixa(0, .735, 1.90, 2.15, 5, 12.6, ch=.012, faces='XYzZ', dens=1.0); p.face('z', 5, 0, .70, .13, 1.9); p.face('Z', 12.6, 0, .70, .13, 1.9)
    tinta(p, '#dfeaf0', .5, reg='gelo'); p.pinta(aceso=GELADEIRA_, dens=.5); p.face('X', .10, .13, 1.90, 5.04, 12.56, nv=8)
    tinta(p, '#eef4f6', .5); p.pinta(dens=.5); p.face('Y', .131, .1, .70, 5.04, 12.56); p.face('y', 1.90, .1, .70, 5.04, 12.56)
    ysg = (.14, .49, .84, 1.19, 1.54)
    for i in range(9):
        z = 5.02 + i * .945 if i < 8 else 12.58; tinta(p, PRETO2, .5); p.caixa(.1, .70, .13, 1.9, z - .02, z + .02, ch=.003, faces='XzZ', dens=.5)
        if i < 8: tinta(p, '#ffffff', .4); p.caixa(.655, .675, .16, 1.88, z + .025, z + .04, ch=.002, faces='XxZ', cor='#ffffff', aceso=GELADEIRA_, dens=.4)
    for y in ysg[1:]: tinta(p, '#e8eef0', .4); p.caixa(.1, .645, y - .016, y - .004, 5.04, 12.56, ch=.002, faces='XYy', dens=.55); etiqueta_trilho(p, 'X', .648, 5.05, 12.55, y - .004, int(y * 10))
    tinta(p, '#1d1e23', .6); [p.caixa(.705, .712, .035 + j * .03, .05 + j * .03, 5.1, 12.5, ch=0, faces='XYy', dens=.3) for j in range(3)]
    with p.em(.736, 2.03, 8.8, -PI / 2): p.texto('BEBIDAS', .15, .022, 3, .006, cor2='#9fb3bf', cor='#f2fbff', rug=.4, aceso=SEMPRE_, dens=.5)
    prods = [[('garrafa', 0, 1), ('lata', 0, 2), ('lata', 1, 2), ('lata', 0, 2), ('garrafa', 1, 1)], [('garrafa', 0, 1), ('lata', 1, 2), ('lata', 0, 2), ('lata', 2, 2), ('garrafa', 0, 1)], [('garrafa', 1, 1), ('suco', 0, 1), ('garrafa', 0, 1), ('lata', 2, 2), ('garrafa', 1, 1)], [('garrafa', 0, 1), ('garrafa', 1, 1), ('garrafa', 0, 1), ('lata', 0, 2), ('lata', 1, 2)], [('garrafa', 1, 1), ('lata', 0, 2), ('suco', 0, 1), ('suco', 0, 1), ('garrafa', 1, 1)], [('suco', 0, 1), ('garrafa', 0, 1), ('suco', 0, 1), ('leite', 0, 1), ('suco', 0, 1)], [('leite', 0, 1), ('leite', 0, 1), ('leite', 0, 1), ('suco', 0, 1), ('leite', 0, 1)], [('lata', 2, 2), ('lata', 1, 2), ('garrafa', 1, 1), ('lata', 0, 2), ('garrafa', 0, 1)]]
    for i, col in enumerate(prods):
        a = 5.075 + i * .945
        for y, (id, var, alto) in zip(ysg, col): E.fila(id, 1, 'X', .64, a, a + .84, y, var, alto=alto, folga=.014, falta=.012)
    # uma porta por instância: moldura num nó, vidro no outro. Dobradiça na origem
    d = o.no('pt_porta_geladeira', movel=1, luz=False); tinta(d, '#25262c', .4)
    for q in ((0, .028, .14, 1.89, -.0, -.045), (0, .028, .14, 1.89, -.875, -.92), (0, .028, .14, .185, -.045, -.875), (0, .028, 1.845, 1.89, -.045, -.875)): d.caixa(q[0], q[1], q[2], q[3], q[5], q[4], ch=.004, faces='xXYyzZ')
    inox(d, .25); d.tubo([(.03, .78, -.85), (.062, .80, -.85), (.062, 1.28, -.85), (.03, 1.30, -.85)], .009, 6)
    # ───── gôndolas ─────
    E.livre += [(2, 'x', 7.2 - .46, 7.2 + .46, .83), (2, 'X', 7.2 - .27, 7.2 + .27, .83), (3, 'x', 9.4 - .40, 9.4 + .40, .83), (3, 'X', 7.2 - .43, 7.2 + .43, .83), (4, 'x', 9.4 - .38, 9.4 + .38, .83), (4, 'X', 10.9 - .27, 10.9 + .27, .83)]
    a = gondola(o, E, 'gondolaA', 1.95, 3.05, 0, dict(
        x=[[('arroz', 0, 3.0, 1), ('racao', 0, 2.8, 1)], [('feijao', 0, 1.6, 1), ('arroz', 0, 1.8, 1), ('acucar', 0, 2.4, 1)], [('acucar', 0, .75, 1), ('arroz', 0, 2.2, 1), ('feijao', 0, 2.8, 1)], [('macarrao', 0, 2.3, 1), ('molho', 0, 1.9, 2), ('macarrao', 0, 1.6, 1)]],
        X=[[('leite', 0, 2.6, 1), ('acucar', 0, 3.0, 1)], [('leite', 0, 2.2, 1), ('biscoito', 0, 1.8, 3), ('leite', 0, 1.8, 1)], [('biscoito', 1, .8, 3), ('leite', 0, 2.0, 1), ('macarrao', 0, 2.9, 1)], [('cafe', 0, 2.0, 1), ('molho', 0, 1.6, 2), ('biscoito', 0, 2.2, 3)]]),
        [('acucar', 0, 1), ('molho', 0, 2), ('suco', 0, 1), ('macarrao', 0, 1)], [('racao', 0, 1), ('feijao', 0, 1), ('arroz', 0, 1), ('cafe', 0, 1)])
    b = gondola(o, E, 'gondolaB', 4.3, 5.25, 0, dict(
        x=[[('papel', 0, 2.9, 1), ('papel', 0, 2.8, 1)], [('biscoito', 0, 2.2, 3), ('biscoito', 1, 1.6, 3), ('cafe', 0, 1.8, 1)], [('biscoito', 1, 2.8, 3), ('biscoito', 0, 1.4, 3), ('chocolate', 0, 1.5, 4)], [('chocolate', 1, 1.4, 4), ('biscoito', 0, 2.2, 3), ('salgadinho', 1, 2, 1)]],
        X=[[('salgadinho', 1, 2.8, 1), ('racao', 0, 2.8, 1)], [('salgadinho', 0, 3.0, 1), ('salgadinho', 1, 2.6, 1)], [('salgadinho', 1, .8, 1), ('salgadinho', 0, 1.6, 1), ('salgadinho', 1, 3.2, 1)], [('salgadinho', 0, 2.6, 1), ('biscoito', 1, 1.4, 3), ('salgadinho', 0, 1.6, 1)]]),
        [('papel', 0, 1), ('biscoito', 0, 3), ('chocolate', 0, 4), ('salgadinho', 0, 1)], [('papel', 0, 1), ('biscoito', 1, 3), ('biscoito', 0, 3), ('salgadinho', 1, 1)])
    c = gondola(o, E, 'gondolaC', 6.5, 7.3, 0, dict(
        x=[[('sabao', 0, 2.6, 1), ('racao', 0, 3.0, 1)], [('chocolate', 0, 2.0, 4), ('biscoito', 1, 1.8, 3), ('chocolate', 1, 1.8, 4)], [('chocolate', 1, 1.6, 4), ('chocolate', 0, 2.6, 4), ('chocolate', 1, 1.6, 4)], [('salgadinho', 0, 2.0, 1), ('chocolate', 0, 1.8, 4), ('cafe', 0, 2.0, 1)]],
        X=[[('sabao', 0, 2.8, 1), ('acucar', 0, 2.8, 1)], [('sabao', 0, 2.0, 1), ('leite', 0, 1.6, 1), ('cafe', 0, 2.0, 1)], [('xampu', 0, 1.4, 1), ('xampu', 1, 1.4, 1), ('cafe', 0, 2.8, 1)], [('molho', 0, 2.2, 2), ('macarrao', 0, 1.4, 1), ('cafe', 0, 2.2, 1)]]),
        [('sabao', 0, 1), ('salgadinho', 0, 1), ('chocolate', 0, 4), ('biscoito', 0, 3)], [('acucar', 0, 1), ('cafe', 0, 1), ('cafe', 0, 1), ('cafe', 0, 1)])
    # placas de corredor, pintadas à mão, de pé no tampo
    t = o.no('es_topos')
    for reg, x, z, mv, w in (('mercearia', 2.5, 5.76, 2, .9), ('biscoitos', 4.775, 5.76, 3, .82), ('doces', 6.9, 5.76, 4, .7), ('cafe', 6.9, 11.50, 4, .7)):
        pau(t, '#6b4426'); t.pinta(movel=mv); f = reg == 'cafe'; [t.caixa(x + s * w * .42 - .012, x + s * w * .42 + .012, 1.5, 1.74, z - .01, z + .01, ch=.003, faces='xXzZ') for s in (-1, 1)]; t.caixa(x - w / 2, x + w / 2, 1.62, 1.84, z - .012, z + .012, ch=.004, faces='xXYyzZ', regs=dict(z=reg, Z=reg), por={k: dict(cor='#ffffff', metal=0) for k in 'zZ'})
    topos(t, E)
    # ───── parede da direita ─────
    p = o.no('mv_paredeDir', movel=5); k = 5; E.livre += [(5, 'x', 7 - .40, 7 + .40, .78), (5, 'x', 9 - .30, 9 + .30, .78)]; x0 = 8.57; tinta(p, PRETO2, .6); p.caixa(x0 + .03, 9, 0, .12, 5.72, 12.38, ch=.004, faces='xzZ'); tinta(p, '#3b3d45', .55, reg='perf'); p.pinta(esc=(1, 1)); p.face('x', 8.96, .12, 1.30, 5.72, 12.38, nv=4)
    ysd = (.13, .46, .78, 1.08)
    for i, y in enumerate(ysd): d_ = .012 * i; tinta(p, PRETO, .45); p.caixa(x0 + d_, 8.97, y - .02, y, 5.72, 12.38, ch=.003, faces='xYy', por=dict(y=dict(dens=.35))); etiqueta_trilho(p, 'x', x0 + d_ - .003, 5.74, 12.36, y, i)
    tinta(p, '#3a3c44', .42)
    for i in range(7): z = 5.735 + i * 1.105; p.caixa(x0 + .02, 8.97, .12, 1.10, z - .013, z + .013, ch=.003, faces='xzZ', dens=.6)
    tinta(p, '#4a4d56', .5); p.caixa(x0 + .02, 9, 1.32, 1.345, 5.72, 12.38, ch=.004, faces='xYyzZ')
    for i, fx in enumerate([[('sabao', 0, 2.6, 1), ('papel', 0, 2.4, 1), ('sabao', 0, 1.6, 1)], [('papel', 0, 1.8, 1), ('sabao', 0, 2.2, 1), ('xampu', 1, 1.2, 1), ('sabao', 0, 1.5, 1)], [('sabao', 0, 2.5, 1), ('xampu', 0, 1.9, 1), ('xampu', 1, 1.3, 1), ('sabao', 0, 1, 1)], [('xampu', 1, 1.6, 1), ('molho', 0, 1.0, 1), ('xampu', 0, 1.7, 1), ('sabao', 0, 2.2, 1)]]):
        a = 5.76
        for id, var, L, alto in fx: b_ = min(a + L, 12.36); E.fila(id, k, 'x', x0 + .012 * i, a, b_ - .03, ysd[i], var, alto=alto); a = b_
    a = 5.78; seq = [('papel', 0, .8), ('sabao', 0, .7), ('racao', 0, .85), ('papel', 0, .55), ('sabao', 0, .55), ('salgadinho', 0, .75), ('papel', 0, .8), ('racao', 0, .45), ('salgadinho', 1, .7), ('sabao', 0, .5)]
    for id, var, L in seq: E.fila(id, k, 'x', 8.60, a, min(12.34, a + L), 1.345, var, falta=0); a += L
    ilha(o, E); mesa(o, E); padaria(o, E); frios(o, E); caixas(o, E); frente(o, E); fundo(o, E)

def topos(t, E):
    """em cima das gôndolas: a reserva de verdade de uma loja pequena. As seis caixas da A são peças (pm_caixa)"""
    y = 1.49
    # A: entre as caixas, fardos de papel e um cesto
    t.pinta(movel=2); 
    for z in (6.02, 11.15): E.um('pt_papel_m', 2.32, y, z, .1, 2); E.um('pt_papel_m', 2.60, y, z + .03, -.06, 2); E.um('pt_papel_m', 2.45, y + .21, z, .2, 2)
    # B: caixa aberta de salgadinho, cestos com pacotes, vaso, engradado virado e o gato
    t.pinta(movel=3); papelao(t, 4.62, y, 6.30, .42, .24, .36, .12, True, rot=('cx_a', 'cx_c'))
    for i in range(3): E.um('pt_salgadinho_m', 4.52 + i * .10, y + .085, 6.30 + .05 * (i % 2), 1.45 + .1 * i, 3, 1)
    E.um('pt_papel_m', 5.03, y, 6.22, PI / 2 + .05, 3); E.um('pt_papel_m', 5.03, y, 6.50, PI / 2 - .04, 3); E.um('pt_papel_m', 5.03, y + .21, 6.35, PI / 2 + .1, 3)
    cesto(t, 4.58, y, 7.12, .40, .20, .54, .06); [E.um('pt_biscoito_m' + ('_1' if i % 2 else ''), 4.50 + (i % 3) * .075, y + .20 + .02 * (i % 2), 6.98 + (i // 3) * .17, 1.2 + i * .25, 3) for i in range(6)]
    papelao(t, 5.0, y, 7.16, .36, .26, .52, -.05, rot=('cx_b', 'cx_a')); papelao(t, 4.99, y + .26, 7.12, .30, .18, .42, .16, cor='#f3e4cf', rot=('cx_c', 'cx_liso'))
    gato(t, 4.75, y, 8.12)
    papelao(t, 4.60, y, 9.02, .46, .30, .50, -.08, rot=('cx_a', 'cx_b')); cesto(t, 5.02, y, 9.0, .34, .18, .46, -.05, '#b57a42'); [E.um('pt_molho_m', 4.94 + (i % 2) * .11, y + .16, 8.86 + (i // 2) * .13, i, 3) for i in range(6)]
    planta(t, 4.52, y, 9.72); papelao(t, 4.94, y, 9.82, .44, .22, .40, .2, True, cor='#f0dcc0', rot=('cx_c', 'cx_a')); [E.um('pt_biscoito_m_1', 4.84 + i * .07, y + .10, 9.80, 1.7, 3, 1) for i in range(4)]
    E.um('pt_papel_m', 4.60, y, 10.62, PI / 2, 3); E.um('pt_papel_m', 4.60, y, 10.88, PI / 2, 3); E.um('pt_papel_m', 4.86, y, 10.70, PI / 2 + .1, 3); E.um('pt_papel_m', 4.62, y + .21, 10.74, PI / 2 + .06, 3); papelao(t, 5.05, y, 11.14, .26, .30, .44, .03, rot=('cx_b', 'cx_c'))
    # C: as quatro caixas em pé (duas azuis, duas vermelhas), garrafões, rádio
    t.pinta(movel=4)
    for i in range(4):
        with t.em(6.615 + i * .19, y, 6.15, (.03, -.04, .05, -.02)[i]): tinta(t, ('#2f6fd0', '#2f6fd0', '#d63a42', '#d63a42')[i], .45); t.caixa(-.088, .088, 0, .34, -.11, .11, ch=.006, faces='xXYzZ'); t.face('z', -.1108, -.066, .066, .07, .25, cor='#fff3d6'); t.face('z', -.1114, -.05, .05, .12, .20, cor=('#ffc21a', '#ffc21a', '#2a1c16', '#2a1c16')[i])
    radio(t, 6.70, y, 7.0); cesto(t, 7.08, y, 7.02, .32, .18, .42, .1); [E.um('pt_chocolate_m' + ('_1' if i % 2 else ''), 7.03 + (i % 2) * .08, y + .18 + (i // 4) * .018, 6.92 + (i % 4) * .065, 1.5 + .2 * i, 4) for i in range(8)]
    papelao(t, 6.74, y, 7.80, .36, .28, .50, .1, rot=('cx_a', 'cx_c')); papelao(t, 7.09, y, 7.86, .28, .20, .44, -.12, cor='#f3e4cf', rot=('cx_c', 'cx_a')); papelao(t, 6.76, y + .28, 7.82, .30, .18, .36, -.15, cor='#f0dcc0', rot=('cx_liso', 'cx_a'))
    [E.um('pt_racao_m', 6.68 + (i % 2) * .22, y, 8.62 + (i // 2) * .11, .04 * i, 4) for i in range(6)]; papelao(t, 7.10, y, 8.75, .28, .26, .40, 0, True, rot=('cx_b', 'cx_c')); [E.um('pt_macarrao_m', 7.04 + i * .06, y + .09, 8.75, 1.6, 4, 1) for i in range(3)]
    cesto(t, 6.90, y, 9.55, .52, .20, .42, .04); [E.um('pt_molho_m', 6.74 + (i % 4) * .105, y + .18, 9.47 + (i // 4) * .15, i, 4) for i in range(8)]
    papelao(t, 6.72, y, 10.36, .34, .24, .44, -.06, rot=('cx_a', 'cx_b')); papelao(t, 7.08, y, 10.34, .30, .32, .40, .05, cor='#f3e4cf', rot=('cx_c', 'cx_liso')); [E.um('pt_cafe_m', 6.64 + (i % 6) * .10, y + (.15 if i > 8 else 0), 11.02 + ((i // 6) if i < 12 else 0) * .07, .03 * (i % 3), 4) for i in range(12)]

def gato(p, x, y, z):
    """o gato da loja, dormindo em rosca numa caixa rasa"""
    tinta(p, '#b98452', .85, reg='cx_liso')
    with p.em(x, y, z, .18):
        p.caixa(-.30, .30, 0, .10, -.235, .235, ch=.004, faces='xXzZ'); 
        for f, d, a0, a1 in (('X', -.292, -.23, .23), ('x', .292, -.23, .23)): p.face(f, d, .02, .10, a0, a1)
        for f, d in (('Z', -.227), ('z', .227)): p.face(f, d, -.29, .29, .02, .10)
        p.face('Y', .03, -.29, .29, -.23, .23, cor='#c24a50', reg='borracha'); L = '#e39a44'; E_ = '#b8661f'; tinta(p, L, .9)
        a = np.linspace(.15, 1.62 * PI, 12); R = np.interp(np.linspace(0, 1, 12), [0, .15, .5, .85, 1], [.055, .078, .098, .085, .05]); p.tubo(np.stack([np.cos(a) * .125, .035 + R * .95, np.sin(a) * .095], 1), R, 10, cor=[L if (i // 11) % 3 else E_ for i in range(12 * 11)])
        with p.em(.145, .115, -.015, .5): p.bola(.062, (1, .85, .95), 12, 8); [orelha(p, s) for s in (-1, 1)]; p.pinta(cor='#fbe9cf'); p.M.append(p.M[-1] @ np.array([[1, 0, 0, 0], [0, 1, 0, -.016], [0, 0, 1, -.05], [0, 0, 0, 1.]])); p.bola(.026, (1.1, .7, .8), 8, 5); p.M.pop(); p.pinta(cor='#4a2a18'); [p.tubo([(s * .036, .006, -.055), (s * .026, .000, -.059), (s * .014, .005, -.0595)], .0022, 4) for s in (-1, 1)]; p.pinta(cor='#e58a86'); p.M.append(p.M[-1] @ np.array([[1, 0, 0, 0], [0, 1, 0, -.006], [0, 0, 1, -.071], [0, 0, 0, 1.]])); p.bola(.006, lados=5, aneis=3); p.M.pop()
        a = np.linspace(-.2, -1.9, 9); p.tubo(np.stack([.05 + np.cos(a) * .17, np.linspace(.06, .05, 9), -.02 + np.sin(a) * .15], 1), np.linspace(.03, .018, 9), 7, cor=[L if (i // 8) % 2 else E_ for i in range(9 * 8)])
def orelha(p, s):
    V = [(s * .052, .028, .0), (s * .012, .05, .0), (s * .046, .095, .0), (s * .034, .036, .026)]; n = [uni(A(s * .4, .2, -1)), uni(A(-s * .3, .3, -1)), uni(A(0, 1, -.3)), A(0, .2, 1.)]; p.bruta(V, n, [(.5, .5)] * 4, [(v[0], v[1]) for v in V], [(0, 1, 2), (0, 2, 3), (1, 3, 2)], cor='#d07f30')
def planta(p, x, y, z):
    r = np.random.default_rng(4); tinta(p, '#c4623a', .8)
    with p.em(x, y, z):
        p.torno([(.07, 0), (.095, .15), (.105, .15), (.105, .18), (.09, .18)], 12); p.poli('Y', .17, [(math.sin(a) * .09, math.cos(a) * .09) for a in np.linspace(0, 2 * PI, 9)[:-1]], cor='#3a2618')
        for i in range(15):
            g = i * 2.4; L = r.uniform(.17, .27); q = r.uniform(.5, 1.05); c = ('#3f8f4a', '#4fa055', '#2f7a40')[i % 3]
            with p.em(0, .17, 0, g, q): 
                V, N = [], []
                for t in (0, .35, .7, 1): w = .038 * math.sin(max(.05, t) * PI * .93); b = -.35 * t * t * L; V += [(-w, t * L, b), (0, t * L, b + w * .35), (w, t * L, b)]; N += [(-.3, .3, -1), (0, .3, -1), (.3, .3, -1)]
                T = [t for j in range(3) for t in ((j * 3, j * 3 + 1, j * 3 + 4), (j * 3, j * 3 + 4, j * 3 + 3), (j * 3 + 1, j * 3 + 2, j * 3 + 5), (j * 3 + 1, j * 3 + 5, j * 3 + 4))]; V = np.array(V); p.bruta(V, N, [(.5, .5)] * 12, V[:, :2], T, cor=c, rug=.5); p.bruta(V, -np.array(N, float), [(.5, .5)] * 12, V[:, :2], T, cor=c, rug=.5)
def radio(p, x, y, z):
    with p.em(x, y, z, .15):
        tinta(p, '#e8e0cc', .5); p.caixa(-.15, .15, 0, .17, -.045, .045, ch=.014); p.caixa(-.135, .135, .015, .12, -.047, -.044, ch=.002, cor='#b5342a', faces='xXYyz'); 
        for s in (-.075, .075):
            with p.em(s, .067, -.047): p.torno([(0, .004), (.03, .004), (.042, .010), (.044, 0)], 14, eixo='z', cor='#2a2b30')
        p.face('z', -.0455, -.10, .10, .13, .155, cor='#ffe9b0', aceso=SEMPRE_); p.tubo([(.12, .17, .02), (.22, .42, .02)], .003, 4, cor='#c9ced0', metal=1); p.tubo([(-.11, .165, 0), (-.10, .21, 0), (.10, .21, 0), (.11, .165, 0)], .007, 5, cor='#3a3c42')

def ilha(o, E):
    p = o.no('mv_ilha', movel=8); x0, x1, z0, z1 = 4.05, 6.4, 12.58, 13.35; tinta(p, PRETO2, .5); p.caixa(x0, x1, .04, .80, z0, z1, ch=.02, faces='xXzZ'); tinta(p, PRETO, .5)
    for i in range(38): x = x0 + .06 + i * .0595; p.caixa(x, x + .03, .10, .30, z0 - .005, z0 + .001, ch=0, faces='xXz', dens=.4)
    inox(p, .3); p.caixa(x0 - .005, x1 + .005, .80, .92, z0 - .005, z0 + .05, ch=.01, faces='xXYzZ'); p.caixa(x0 - .005, x1 + .005, .80, .92, z1 - .05, z1 + .005, ch=.01, faces='xXYzZ'); p.caixa(x0 - .005, x0 + .05, .80, .92, z0 + .05, z1 - .05, ch=.01, faces='xXY'); p.caixa(x1 - .05, x1 + .005, .80, .92, z0 + .05, z1 - .05, ch=.01, faces='xXY')
    tinta(p, '#eef6fa', .4); xm = (x0 + x1) / 2
    for f, d in (('X', x0 + .05), ('x', x1 - .05)): p.face(f, d, .5, .82, z0 + .05, z1 - .05, aceso=GELADEIRA_, cor='#9fc0cc')
    for f, d in (('Z', z0 + .05), ('z', z1 - .05)): p.face(f, d, x0 + .05, x1 - .05, .5, .82, aceso=GELADEIRA_, cor='#9fc0cc')
    p.face('Y', .5, x0 + .05, x1 - .05, z0 + .05, z1 - .05, cor='#d6eef8'); tinta(p, '#dfe8ec', .4); p.caixa(xm - .02, xm + .02, .5, .90, z0 + .05, z1 - .05, ch=.004, faces='xXY')
    with p.em(5.225, .53, z0 - .006): p.texto('CONGELADOS', .17, .018, 3, .006, cor2='#6f93a8', cor='#eef8ff', rug=.4, dens=.5)
    tinta(p, '#2b77c8', .5); p.caixa(x0 + .02, x1 - .02, .70, .735, z0 - .008, z0, ch=.002, faces='z')
    # flocos de gelo e caixas de lasanha em pé, deitadas e em pilha; o vão de venda fica no meio da frente
    r = np.random.default_rng(6)
    for i in range(9):
        for j in range(2):
            x = x0 + .20 + i * .245; z = z0 + .20 + j * .30
            if abs(x - 5.2) < .5 and j == 0: continue
            if abs(x - xm) < .12: x += .13
            y = .5 + .04 * r.integers(0, 3); E.um('pt_congelado_m', x, y + .10, z + r.uniform(-.02, .02), r.normal(0, .08), 8, 0); E.um('pt_congelado_m', x + .01, y + .07, z + .07, r.normal(0, .08), 8, 0); E.um('pt_congelado_m', x, y + .10, z + .13, r.normal(0, .06), 8, 1)
    # tampas de correr
    v = o.no('pt_vidro_ilha', movel=8, luz=False); tinta(v, '#ffffff', .05); v.face('Y', .905, x0 + .03, xm - .30, z0 + .04, z1 - .04, cor='#dff3ff'); v.face('Y', .895, xm + .32, x1 - .03, z0 + .04, z1 - .04, cor='#dff3ff'); inox(p, .25); p.caixa(xm - .32, xm - .295, .895, .915, z0 + .03, z1 - .03, ch=.003); p.caixa(xm + .315, xm + .34, .885, .905, z0 + .03, z1 - .03, ch=.003)

def mesa(o, E):
    p = o.no('mv_mesa', movel=9); x0, x1, z0, z1 = 3.18, 4.03, 12.76, 13.35; pau(p, '#e9e2d4', .5); p.caixa(x0, x1, .76, .80, z0, z1, ch=.008)
    pau(p, '#c9bfa8'); [p.caixa(x - .025, x + .025, 0, .76, z - .025, z + .025, ch=.005, faces='xXzZ', dens=.6) for x in (x0 + .06, x1 - .06) for z in (z0 + .06, z1 - .06)]; p.caixa(x0 + .06, x1 - .06, .16, .185, z0 + .05, z1 - .05, ch=.005, faces='xXYyzZ', dens=.7)
    n = 9  # toalha xadrez caída na frente
    for i in range(n):
        for j in range(3): w = (x1 - x0 - .04) / n; p.face('z', z0 - .006, x0 + .02 + i * w, x0 + .02 + (i + 1) * w, .80 - (j + 1) * .07 + .004, .80 - j * .07 + .004, cor='#ffffff' if (i + j) % 2 else '#d8434a', reg='borracha', mat='moveis', rug=.9, dens=.6)
    cesto(p, 3.42, .185, 13.05, .34, .20, .42, 0); cesto(p, 3.80, .185, 13.05, .30, .16, .40, 0, '#b57a42'); [E.um('pt_ovos_m', 3.42, .37 + i * .07, 13.05, PI / 2, 9, 1) for i in range(1)]
    pau(p, '#6b4426'); p.caixa(3.94, 3.955, .80, 1.12, 13.24, 13.255, ch=.002, faces='xXzZ'); p.caixa(3.80, 3.80 + .2, 1.02, 1.12, 13.232, 13.245, ch=.003, faces='xXYyzZ', regs=dict(z='ovos'), por=dict(z=dict(cor='#ffffff')))
    galinha(p, 3.30, .80, 13.22)
def galinha(p, x, y, z):
    """galinha de louça que guarda a mesa dos ovos"""
    with p.em(x, y, z, .5):
        tinta(p, '#fbf6ea', .18); p.M.append(p.M[-1] @ np.array([[1, 0, 0, 0], [0, 1, 0, .06], [0, 0, 1, 0], [0, 0, 0, 1.]])); p.bola(.075, (.85, .8, 1.15), 12, 7); p.M.pop(); p.tubo([(0, .08, -.045), (0, .13, -.065), (0, .16, -.07)], [.04, .03, .028], 9); p.M.append(p.M[-1] @ np.array([[1, 0, 0, 0], [0, 1, 0, .165], [0, 0, 1, -.072], [0, 0, 0, 1.]])); p.bola(.03, lados=9, aneis=6); p.M.pop(); p.pinta(cor=VER); p.caixa(-.006, .006, .185, .212, -.095, -.05, ch=.005); p.pinta(cor='#f0a020'); p.tubo([(0, .165, -.10), (0, .162, -.125)], [.009, .001], 5); p.pinta(cor='#2a1c16'); [p.caixa(s * .026 - .003, s * .026 + .003, .168, .176, -.088, -.08, ch=0) for s in (-1, 1)]; p.pinta(cor='#fbf6ea'); p.tubo([(0, .08, .06), (0, .14, .10)], [.035, .012], 7)

def padaria(o, E):
    p = o.no('mv_vitrine', movel=6); x0, x1, z0, z1, T = 3.3, 7.1, 14.2, 14.9, 1.22; inox(p); p.caixa(x0, x1, 0, .16, z0 + .03, z1 - .03, ch=.004, faces='xXzZ'); p.caixa(x0, x1, .16, .30, z0, z0 + .04, ch=.008, faces='xXYz'); p.caixa(x0, x0 + .035, .16, 1.17, z0, z1 - .02, ch=.006, faces='xXzZ'); p.caixa(x1 - .035, x1, .16, 1.17, z0, z1 - .02, ch=.006, faces='xXzZ')
    p.caixa(x0 - .02, x1 + .01, T - .045, T, z0 - .025, z1 + .02, ch=.008, faces='xXYyzZ', reg='tampo', por=dict(Y=dict(dens=1.5), y=dict(dens=.3)))
    zf = 14.62; tinta(p, '#fff0cf', .7, reg='vitrine'); p.pinta(aceso=VITRINE_, dens=.6); p.face('z', zf, x0 + .035, x1 - .035, .16, 1.17, nu=4, cor='#ffd9a0'); p.face('Y', .301, x0 + .035, x1 - .035, z0 + .04, zf, cor='#ffcf8c'); tinta(p, '#ffffff', .4); p.caixa(x0 + .05, x1 - .05, 1.145, 1.165, z0 + .03, z0 + .06, ch=.003, faces='yzZ', aceso=VITRINE_)
    for i in range(1, 4): x = x0 + i * .95; inox(p); p.caixa(x - .014, x + .014, .30, 1.17, z0 + .002, z0 + .03, ch=.004, faces='xXz')
    for y in (.60, .88): pau(p, '#d9a05e'); p.caixa(x0 + .035, x1 - .035, y - .018, y, z0 + .06, zf, ch=.003, faces='zYy', aceso=0, dens=.7)
    r = np.random.default_rng(9); linhas = [('pt_pao_m', .160, 0), ('pt_sonho_m', .108, 0), ('pt_rosca_m', .125, 0), ('pt_bolo_m', .185, 0), ('pt_pao_m', .16, 0)]
    for j, y in enumerate((.303, .60, .88)):
        for i in range(4):
            a, b = x0 + .06 + i * .95, x0 + .90 + i * .95; m, passo, _ = linhas[(i * 2 + j) % 5]; n = int((b - a) / passo)
            for q in range(n):
                for w in range(2): E.um(m, a + (q + .5) * (b - a) / n + r.uniform(-.006, .006), y, z0 + .14 + w * (.13 if m != 'pt_bolo_m' else .2), r.uniform(-.25, .25) if m != 'pt_pao_m' else PI / 2 * 0 + r.uniform(-.15, .15), 6, w)
    v = o.no('pt_vidro_vitrine', movel=6, luz=False); tinta(v, '#ffffff', .05); [v.face('z', z0 + .006, x0 + .04 + i * .95, x0 + .92 + i * .95, .30, 1.17, cor='#fff6e4') for i in range(4)]
    # letreirinhos de preço na frente do vidro e o prato de prova no tampo
    papel(p, 'z', z0 - .001, 4.63, 4.77, .19, .27, 'oferta', .6, dens=.5)
    with p.em(3.62, T, 14.42): tinta(p, '#ffffff', .2); p.torno([(.05, 0), (.06, .06), (.13, .075), (.135, .083), (0, .083)], 18); [E.um('pt_sonho_m', 3.62 + math.cos(a) * .065, T + .083, 14.42 + math.sin(a) * .065, a, 6) for a in (0, 2.1, 4.2)]
    pote(p, 6.86, T, 14.40, '#c98a4a')
    # ───── o avesso: quem trabalha aqui vê isto o dia inteiro ─────
    inox(p, .34); p.face('Z', z1 - .02, x0 + .035, x1 - .035, 1.02, 1.175); zb = z1 - .02
    for x in (x0 + .035, 4.70, 6.02, x1 - .06): p.caixa(x, x + .025, .16, 1.02, zf + .01, zb, ch=.004, faces='xXZ')
    tinta(p, '#c9ccc9', .5); p.face('Z', zf + .002, x0 + .04, x1 - .04, .16, 1.02); inox(p, .34)
    for y in (.17, .50, .78):
        for a, b in ((x0 + .06, 4.70), (6.045, x1 - .06)): p.caixa(a, b, y, y + .015, zf + .01, zb - .01, ch=.003, faces='ZYy', dens=.7)
    p.caixa(4.725, 6.02, .17, .185, zf + .01, zb - .01, ch=.003, faces='ZYy', dens=.7)
    # sacos de papel em pilha, rolo, pegador, pano, tábua
    for i, (x, h_) in enumerate(((3.55, .20), (3.86, .15))): tinta(p, ('#d9b27c', '#efe6d2')[i], .85); [p.caixa(x - .12, x + .12, .515 + q * .03, .515 + q * .03 + .026, zf + .03 + .004 * (q % 2), zb - .03 - .005 * ((q * 7) % 3), ch=.004, faces='xXYZ', dens=.6) for q in range(int(h_ / .03))]
    tinta(p, '#f6efe0', .85); 
    with p.em(4.28, .58, zb - .10): p.torno([(.055, -.16), (.055, .16)], 14, eixo='x'); [p.torno([(0, s * .16), (.055, s * .16)][::s], 14, eixo='x', cor='#c9a06a') for s in (1, -1)]
    pau(p, '#c98f54'); p.caixa(4.44, 4.67, .515, .75, zb - .05, zb - .03, ch=.006, faces='xXYZ')
    tinta(p, '#e9f0f2', .9, reg='borracha'); p.caixa(3.36, 3.62, 1.04, 1.06, zb, zb + .03, ch=.004, faces='xXYZ', dens=.7); 
    for i in range(4): p.caixa(3.37 + i * .062, 3.37 + (i + 1) * .062, .80 + .012 * (i % 2), 1.05, zb + .004 + .006 * (i % 2), zb + .018 + .006 * (i % 2), ch=.004, faces='xXyZ', cor='#ffffff' if i % 2 else '#d8434a')
    for i, (x, c) in enumerate(((3.50, '#f2e8d2'), (3.80, '#e2caa0'), (4.10, '#f2e8d2'), (4.42, '#c98a4a'))): pote2(p, x, .795, zf + .15, c)
    for i, x in enumerate((6.20, 6.48, 6.78)):  # baldes de farinha, açúcar, fermento
        tinta(p, ('#f4f6f5', '#ffd27a', '#f4f6f5')[i], .4); 
        with p.em(x, .185, zf + .14): p.torno([(.10, 0), (.115, .22), (.12, .22), (.12, .25), (0, .255)], 16)
    tinta(p, '#b9862f', .9); [p.caixa(6.12 + i * .20, 6.29 + i * .20, .515, .515 + (.14, .20, .16, .12)[i], zf + .04, zb - .04, ch=.02, faces='xXYZ', cor=('#d9b27c', '#efe6d2', '#c99a5c', '#e8d6b0')[i], dens=.7) for i in range(4)]
    for i in range(3): inox(p, .28); p.caixa(6.12, 6.98, .80 + i * .035, .81 + i * .035, zf + .03, zb - .02, ch=.004, faces='xXYZ', dens=.7)
    # ímãs: bilhetes e a foto da equipe na faixa de inox
    for reg, a, w, h_, c in (('foto', 6.40, .20, .149, VER), ('b1', 4.02, .11, .087, OURO), ('b5', 6.66, .11, .087, '#2f6fb8'), ('b4', 4.30, .11, .087, VER)): papel(p, 'Z', zb + .003, a, a + w, 1.095 - h_ / 2, 1.095 + h_ / 2, reg, .75); tinta(p, c, .35); m = a + w / 2; p.caixa(m - .012, m + .012, 1.09 + h_ / 2 - .024, 1.09 + h_ / 2, zb + .003, zb + .012, ch=.004, faces='xXYyZ')
    farinha(p, 4.62, T, 14.60); farinha(p, 6.42, T, 14.72, 5)

def farinha(p, x, y, z, s=3):
    r = np.random.default_rng(s)
    for i in range(16): a, d = r.uniform(0, 6.28), abs(r.normal(0, .11)); q = r.uniform(.004, .022) * (1.3 - d * 3); q = max(.003, q); p.poli('Y', y + .0012 + i * 2e-5, [(x + math.cos(a) * d + math.cos(t) * q * 1.5, z + math.sin(a) * d * .7 + math.sin(t) * q) for t in np.linspace(0, 2 * PI, 7)[:-1]], mat='moveis', cor='#f7f3ea', rug=.9, metal=0, reg='branco', dens=.4)
def pote(p, x, y, z, cor):
    with p.em(x, y, z): tinta(p, cor, .6); p.torno([(.05, 0), (.055, .01), (.055, .12), (.045, .14)], 14); tinta(p, VER, .4); p.torno([(.05, .14), (.05, .165), (0, .17)], 14)
def pote2(p, x, y, z, cor):
    with p.em(x, y, z): tinta(p, cor, .35); p.torno([(.06, 0), (.065, .008), (.065, .13), (.055, .145)], 12); pau(p, '#8a5a32'); p.torno([(.058, .145), (.058, .17), (0, .172)], 12); p.face('Z', .0655, -.035, .035, .04, .09, mat='moveis', reg='branco', cor='#fff8e8')

def frios(o, E):
    p = o.no('mv_frios', movel=7); x0, x1, z0, z1, T = 7.15, 8.99, 14.2, 14.9, 1.0; inox(p); p.caixa(x0, x1, 0, .34, z0 + .02, z1 - .03, ch=.004, faces='xXzZ'); p.caixa(x0, x0 + .035, .34, .96, z0, z1 - .02, ch=.006, faces='xXzZ'); p.caixa(x1 - .035, x1, .34, .96, z0, z1 - .02, ch=.006, faces='xXzZ'); p.caixa(x0 - .01, x1, .955, T, z0 - .025, z1 + .02, ch=.008, faces='xXYyzZ', reg='tampo', por=dict(Y=dict(dens=1.5), y=dict(dens=.3)))
    p.caixa(x0, x1, .30, .40, z0, z0 + .03, ch=.006, faces='xXYz'); zf = 14.60; tinta(p, '#ffffff', .6, reg='vitrine'); p.pinta(aceso=VITRINE_); p.face('z', zf, x0 + .035, x1 - .035, .34, .955, cor='#ffe9c8'); p.face('Y', .401, x0 + .035, x1 - .035, z0 + .03, zf, cor='#ffe2b4'); tinta(p, '#ffffff', .4); p.caixa(x0 + .05, x1 - .05, .93, .95, z0 + .03, z0 + .055, ch=.003, faces='yzZ', aceso=VITRINE_)
    tinta(p, '#eef3f4', .3); p.caixa(x0 + .035, x1 - .035, .66, .675, z0 + .12, zf, ch=.002, faces='zYy', dens=.7)
    tinta(p, '#f2f5f5', .25); [p.caixa(x0 + .08 + i * .345, x0 + .40 + i * .345, y, y + .02, z0 + .07 + .08 * (y > .6), zf - .03, ch=.006, dens=.6) for i in range(5) for y in (.402, .676)]
    r = np.random.default_rng(3); seq = [('pt_queijo_m', 'pt_presunto_m', 'pt_salame_m', 'pt_queijo_m', 'pt_presunto_m'), ('pt_salame_m', 'pt_queijo_m', 'pt_presunto_m', 'pt_salame_m', 'pt_queijo_m')]
    for j, y in enumerate((.423, .697)):
        for i in range(5):
            x = x0 + .24 + i * .345; m = seq[j][i]
            if m == 'pt_salame_m': [E.um(m, x - .09 + q * .062, y + .03, z0 + .25 + .04 * j, .04 * q, 7) for q in range(4)]
            elif m == 'pt_presunto_m': E.um(m, x - .06, y, z0 + .24 + .04 * j, .1, 7); E.um(m, x + .08, y, z0 + .25 + .04 * j, -.12, 7)
            else: E.um(m, x - .07, y, z0 + .20 + .04 * j, 0, 7); E.um(m, x + .085, y, z0 + .25 + .02 * j, 0, 7); E.um(m, x - .06, y + .066, z0 + .21 + .04 * j, .5, 7) if j == 0 else None
    v = o.no('pt_vidro_frios', movel=7, luz=False); tinta(v, '#ffffff', .05); v.face('z', z0 + .006, x0 + .04, x1 - .04, .40, .955, cor='#f4fbff')
    with p.em(8.07, .175, z0 + .018): p.texto('FRIOS', .15, .012, 3, .006, cor='#2f3138', cor2='#17181c', rug=.5, dens=.5)
    # avesso: gavetas, ganchos com pano, tábua de corte, papel manteiga, bilhete
    zb = z1 - .02; inox(p, .34); p.face('Z', zb, x0 + .035, x1 - .035, .80, .957)
    for i in range(3):
        a = x0 + .05 + i * .60
        for j in range(2): y = .36 + j * .22; p.caixa(a, a + .57, y, y + .20, zb - .02, zb, ch=.006, faces='xXYyZ'); p.tubo([(a + .18, y + .13, zb), (a + .18, y + .13, zb + .025), (a + .39, y + .13, zb + .025), (a + .39, y + .13, zb)], .007, 5)
    tinta(p, '#ffffff', .8); papel(p, 'Z', zb + .003, 8.50, 8.62, .84, .93, 'b4'); papel(p, 'Z', zb + .003, 7.30, 7.42, .84, .93, 'hojenao')
    # varal: a barra que segura as mortadelas
    m = o.no('es_varal'); inox(m, .3); m.tubo([(7.12, 2.62, 15.3), (8.995, 2.62, 15.3)], .013, 8); [m.tubo([(x, 2.62, 15.3), (x, 3.36, 15.3)], .007, 5) for x in (7.2, 8.05, 8.9)]
    for i in range(6): x = 7.4 + i * .27; m.tubo([(x + math.sin(a) * .018 * (a < 4.2), 2.612 - (a - 1.2) * .012, 15.3) for a in np.linspace(0, 4.6, 7)], .003, 4)
    for i in range(6):
        q = o.no(f'pm_mortadela_{i}', origem=(7.4 + i * .27, 2.57, 15.3), luz=False)
        with q.em(7.4 + i * .27, 2.57, 15.3): peca_varal(q, i)

def peca_varal(q, i):
    """0..5: mortadelas e dois salames, amarradas com barbante. A origem é o gancho"""
    c, r, h = (('#b8323f', .075, .40), ('#a82a3a', .085, .36), ('#7a2230', .042, .43), ('#c23d48', .080, .39), ('#b8323f', .078, .42), ('#7a2230', .045, .40))[i]; tinta(q, c, .38)
    q.torno([(0, -h), (r * .55, -h + .012), (r * .92, -h + .06), (r, -h + .12), (r, -.13), (r * .9, -.075), (r * .45, -.045), (r * .22, -.03), (.01, -.015)], 14, liso=180); tinta(q, '#efe3c4', .9)
    for k in (.30, .55, .80): y = -h * k; q.torno([(r * 1.02, y - .004), (r * 1.045, y), (r * 1.02, y + .004)], 12)
    for g in (0, PI / 2): q.tubo([(math.cos(g) * r * 1.03, -.12, math.sin(g) * r * 1.03), (math.cos(g) * r * 1.03, -h + .11, math.sin(g) * r * 1.03)], .0035, 4)
    q.tubo([(0, -.03, 0), (0, .02, 0)], .005, 5)
    if r > .06: q.torno([(r * 1.012, -h * .72), (r * 1.012, -h * .48)], 14, arco=(.33, .67), cor='#fff3d6', rug=.6); q.torno([(r * 1.018, -h * .66), (r * 1.018, -h * .54)], 10, arco=(.38, .62), cor=VER, rug=.6)

def caixas(o, E):
    for n, x0, nome, bx0 in ((2, 1.0, 'caixa2', .45), (1, 3.0, 'caixa1', 2.4)):
        p = o.no('mv_' + nome, movel=MOVEL[nome]); x1, z0, z1, T = x0 + .55, .95, 3.15, .88; tinta(p, PRETO2, .5); p.caixa(x0 + .04, x1 - .03, 0, .10, z0 + .03, z1 - .03, ch=.004, faces='xXzZ'); tinta(p, PRETO, .42); p.caixa(x1 - .03, x1, .10, .83, z0, z1, ch=.008, faces='xXzZ', por=dict(X=dict(dens=1.1))); p.caixa(x0, x1 - .03, .10, .83, z0, z0 + .03, ch=.004, faces='zZ'); p.caixa(x0, x1 - .03, .10, .83, z1 - .03, z1, ch=.004, faces='zZ')
        inox(p, .3); p.caixa(x0 - .02, x1 + .025, .835, T, z0 - .02, z1 + .02, ch=.008, faces='xXYyzZ', reg='tampo', por=dict(Y=dict(dens=1.5), y=dict(dens=.3))); p.caixa(x1 - .001, x1 + .012, .10, .22, z0 + .01, z1 - .01, ch=.004, faces='XYyzZ'); tinta(p, '#1b1c21', .7, reg='esteira'); p.face('Y', T + .0015, x0 + .06, x1 - .05, 1.98, 3.08, cor='#ffffff', dens=1.2)
        with p.em(x1 + .003, .50, 2.05, -PI / 2): p.texto(f'CAIXA {n}', .20, .016, 3, .007, cor=OURO, cor2='#a87a06', rug=.45, dens=.6)
        tinta(p, OURO, .5); p.caixa(x1, x1 + .006, .70, .715, z0 + .02, z1 - .02, ch=0, faces='XYy', dens=.5)
        # nicho do lado de quem trabalha: sacolas, bobinas, lixeira
        pau(p, '#8d8f96', .6); p.caixa(x0 + .02, x1 - .04, .46, .48, z0 + .04, z1 - .04, ch=.003, faces='xYy', dens=.7); tinta(p, '#3a3c44', .6); p.face('x', x1 - .031, .10, .83, z0 + .03, z1 - .03, dens=.6)
        for i in range(5): tinta(p, ('#f4f1e6', '#f4f1e6', VER, '#f4f1e6', '#e9e2cf')[i], .7); p.caixa(x0 + .06, x0 + .36, .48 + (i % 3) * .045 * (i < 3), .52 + (i % 3) * .045 * (i < 3), 1.05 + .42 * (i // 3), 1.40 + .42 * (i // 3), ch=.012, faces='xYzZ', dens=.6)
        with p.em(x0 + .20, .48, 2.35): tinta(p, '#fbfbf7', .7); p.torno([(0, 0), (.04, 0), (.04, .08), (.012, .08)], 12)
        with p.em(x0 + .20, .10, 2.65): tinta(p, '#4a4e57', .5); p.torno([(.10, 0), (.13, .28), (.135, .28), (.12, .27), (.10, .03)], 14)
        # braços do U
        nb = 'bracos' + str(n); b = o.no('mv_' + nb, movel=MOVEL[nb])
        for a0, a1 in ((.95, 1.45), (2.65, 3.15)):
            tinta(b, PRETO2, .5); b.caixa(bx0 + .03, bx0 + .57, 0, .10, a0 + .03, a1 - .03, ch=.004, faces='xzZ'); tinta(b, PRETO, .42); b.caixa(bx0, bx0 + .575, .10, .84, a0, a1, ch=.008, faces='xzZ'); inox(b, .3); b.caixa(bx0 - .02, bx0 + .578, .835, T, a0 - .02, a1 + .02, ch=.008, faces='xYyzZ', reg='tampo', por=dict(Y=dict(dens=1.4), y=dict(dens=.3)))
            tinta(b, '#4a4d56', .4); b.caixa(bx0 - .006, bx0, .56, .80, a0 + .05, a1 - .05, ch=.004, faces='xYyzZ'); inox(b, .25); b.caixa(bx0 - .02, bx0 - .006, .69, .705, a0 + .16, a1 - .16, ch=.003, faces='xYyzZ')
        inox(b, .3); b.caixa(bx0 + .575, bx0 + .60, T - .02, T, .95, 1.45, ch=0, faces='Y')
        # coluna do monitor: aparece de longe
        m = o.no('es_miudos'); tinta(m, PRETO2, .45); mv = MOVEL[nome]; m.pinta(movel=mv); m.tubo([(x1 - .05, T, 3.06), (x1 - .05, 1.56, 3.06)], .016, 8); m.caixa(x1 - .12, x1 + .02, T, T + .012, 2.99, 3.13, ch=.004)
        with m.em(x1 - .05, 1.52, 3.03, -.62, .12): m.caixa(-.19, .19, -.125, .125, -.018, .012, ch=.008, faces='xXYyzZ')
        t = o.no(f'pt_monitor{n}', origem=(x1 - .05, 1.52, 3.03), luz=False)
        with t.em(x1 - .05, 1.52, 3.03, -.62, .12): t.pinta(mat='moveis', movel=mv); papel(t, 'z', -.0195, -.176, .176, -.112, .112, 'monitor', .12, aceso=MONITOR_)
        # o que a A6 desenha de perto também existe de longe, em nós soltos
        l = o.no(f'es_leitor_{n}', movel=mv, luz=False); lz = 1.9; lx = x0 + .28; tinta(l, '#26272d', .3); l.caixa(lx - .13, lx + .13, T, T + .012, lz - .10, lz + .06, ch=.004); l.caixa(lx - .11, lx + .11, T + .012, T + .014, lz - .08, lz + .04, ch=0, faces='Y', cor='#3a0a10', rug=.08); l.caixa(lx - .08, lx + .08, T + .013, T + .015, lz - .022, lz - .016, ch=0, faces='Y', cor='#ff3040', aceso=SEMPRE_)
        l = o.no(f'es_visor_{n}', movel=mv, luz=False); tinta(l, '#1d1e23', .4); 
        with l.em(x0 + .12, T, 1.48, 2.2): l.caixa(-.13, .13, 0, .03, -.09, .09, ch=.008); l.M.append(l.M[-1] @ np.array([[1, 0, 0, 0], [0, math.cos(.5), -math.sin(.5), .03], [0, math.sin(.5), math.cos(.5), .03], [0, 0, 0, 1]])); l.caixa(-.13, .13, 0, .17, -.012, .012, ch=.006); l.face('z', -.0125, -.11, .11, .02, .15, cor='#7CFF4A', aceso=SEMPRE_); l.M.pop()
        l = o.no(f'es_gaveta_{n}', movel=mv, luz=False); tinta(l, '#2a2b31', .4); l.caixa(x0 - .035, x0 + .30, .70, .815, 1.02, 1.42, ch=.006); inox(l, .25); l.caixa(x0 - .042, x0 - .034, .75, .765, 1.12, 1.32, ch=.002)
        l = o.no(f'es_pote_{n}', movel=mv, luz=False)
        with l.em(x0 + .42, T, 1.18): tinta(l, '#ffffff', .15); l.torno([(.05, 0), (.055, .005), (.055, .10)], 14, cor='#e8f4f4'); [ (l.M.append(l.M[-1] @ np.array([[1, 0, 0, math.cos(q * 2.4) * .026], [0, 1, 0, .022 + .020 * (q % 4)], [0, 0, 1, math.sin(q * 2.4) * .026], [0, 0, 0, 1.]])), l.bola(.017, lados=6, aneis=4, cor=('#ff5f9a', '#ffc21a', '#4fb8e8', '#7ad12c')[q % 4]), l.M.pop()) for q in range(11)]; tinta(l, VER, .4); l.torno([(.058, .10), (.058, .115), (0, .12)], 14)
    # as coisas delas
    m = o.no('es_miudos'); T = .88; m.pinta(movel=14)
    with m.em(2.62, T, 1.22, .3): tinta(m, '#a8e6cf', .5); m.caixa(-.09, .09, 0, .05, -.06, .06, ch=.008); m.caixa(-.075, .075, .05, .075, -.05, .05, ch=.02, faces='xXYzZ', cor='#ffffff', rug=.9)  # lencinhos
    with m.em(2.80, T, 1.36, .9): tinta(m, '#ff9fc4', .7); m.caixa(-.075, .075, 0, .004, -.009, .009, ch=.001); 
    with m.em(2.52, T, 2.92, -.2): tinta(m, '#17B596', .4); m.torno([(.036, 0), (.04, .09), (.034, .09), (.032, .02)], 14); [m.tubo([(math.cos(a) * .012, .02, math.sin(a) * .012), (math.cos(a) * .03, .16, math.sin(a) * .03)], .0035, 4, cor=c) for a, c in ((0, '#2f6fb8'), (2, VER), (4, '#1d1e23'))]
    m.pinta(movel=14); 
    with m.em(3.485, .955, 1.30, -1.05): papel(m, 'z', 0, -.06, .06, -.045, .045, 'b2', .8); papel(m, 'Z', .001, -.06, .06, -.045, .045, 'b3', .8); m.tubo([(0, -.075, .0005), (0, -.045, .0005)], .002, 4, reg='branco', cor='#9aa0a6'); m.caixa(-.02, .02, -.075, -.068, -.012, .012, ch=.002, reg='branco', cor='#33353c')
    m.pinta(movel=13)
    with m.em(.66, T, 2.86, -.5): tinta(m, '#8A4BE0', .35); m.caixa(-.04, .04, 0, .010, -.08, .08, ch=.004); m.face('Y', .0102, -.034, .034, -.072, .072, cor='#ffd9f0', aceso=SEMPRE_)
    with m.em(.62, T, 1.16, .2): tinta(m, '#ffffff', .25); m.torno([(.034, 0), (.036, .005), (.036, .08), (.030, .08), (.030, .02)], 14); m.torno([(.0365, .03), (.0365, .055)], 14, cor='#ff5fa2'); m.tubo([(.034, .062, 0), (.058, .058, 0), (.056, .026, 0), (.034, .02, 0)], .005, 5)
    with m.em(.86, T, 3.04, .4): ursinho(m)
    # a latinha da Vitoria, sozinha na beirada
    l = o.no('pm_latinha', origem=(2.91, .88, 1.23), luz=False); l.pinta(mat='rotulos', cor='#ffffff', rug=.28)
    with l.em(2.91, .88, 1.23, .5): PR.produto(l, 'lata', 'tranco', True)
    # banquinho da Vitoria
    p = o.no('mv_banco', movel=17); cx, cz = 2.52, 2.025; tinta(p, '#c23a44', .5)
    with p.em(cx, 0, cz): p.torno([(.17, .60), (.185, .62), (.185, .66), (.16, .685), (0, .69)], 18, liso=70); inox(p, .25); p.tubo([(0, .05, 0), (0, .60, 0)], .025, 8); p.torno([(.17, 0), (.17, .015), (.04, .05)], 18); p.torno([(.128, .262), (.136, .27), (.128, .278), (.12, .27)], 16) ; [p.tubo([(0, .27, 0), (math.cos(a) * .125, .27, math.sin(a) * .125)], .007, 5) for a in (0, 2.09, 4.19)]
    with p.em(cx, 0, cz, -1.9): tinta(p, '#c23a44', .5); [p.tubo([(s * .10, .66, .13), (s * .10, .86, .165)], .010, 6, cor='#2a2b31') for s in (-1, 1)]; p.caixa(-.15, .15, .82, .985, .155, .185, ch=.014)

def ursinho(m):
    tinta(m, '#c98a52', .9)
    def b(x, y, z, r, c='#c98a52', e=(1, 1, 1)): m.M.append(m.M[-1] @ np.array([[1, 0, 0, x], [0, 1, 0, y], [0, 0, 1, z], [0, 0, 0, 1.]])); m.bola(r, e, 8, 5, cor=c); m.M.pop()
    b(0, .035, 0, .032, e=(1, 1.1, .9)); b(0, .085, -.004, .027); [b(s * .02, .108, 0, .010) for s in (-1, 1)]; [b(s * .032, .045, -.012, .011, e=(1, 1.4, 1)) for s in (-1, 1)]; [b(s * .020, .010, -.03, .013) for s in (-1, 1)]; b(0, .078, -.026, .011, '#f3dcb8'); [b(s * .010, .092, -.027, .0032, '#1d1410') for s in (-1, 1)]

def frente(o, E):
    # freezer de sorvete
    p = o.no('mv_freezer', movel=18); x0, x1, z0, z1, T = 4.75, 5.45, .95, 2.8, .95; tinta(p, '#1a74d6', .3); p.pinta(dens=1.1)
    p.caixa(x0, x1, .07, .84, z0, z1, ch=.03, faces='xXzZ', regs=dict(X='sorvete', x='sorvete'), por=dict(X=dict(cor='#ffffff'), x=dict(cor='#ffffff'))); 
    for z in (z0, z1): f = 'z' if z == z0 else 'Z'; d = z - .001 if f == 'z' else z + .001; p.face(f, d, x0 + .03, x1 - .03, .10, .24, cor=OURO)
    tinta(p, '#22242a', .6); p.caixa(x0 + .04, x1 - .04, 0, .07, z0 + .04, z1 - .04, ch=.004, faces='xXzZ'); tinta(p, '#f3f7f9', .3)
    for q in ((x0 - .01, x1 + .01, z0 - .01, z0 + .06), (x0 - .01, x1 + .01, z1 - .06, z1 + .01), (x0 - .01, x0 + .06, z0 + .06, z1 - .06), (x1 - .06, x1 + .01, z0 + .06, z1 - .06)): p.caixa(q[0], q[1], .84, T, q[2], q[3], ch=.012, faces='xXYzZ')
    tinta(p, '#dff0fa', .4); p.face('Y', .55, x0 + .06, x1 - .06, z0 + .06, z1 - .06, aceso=GELADEIRA_, cor='#a8c8d8')
    for f, d in (('X', x0 + .06), ('x', x1 - .06)): p.face(f, d, .55, .90, z0 + .06, z1 - .06, aceso=GELADEIRA_, cor='#a8c8d8')
    for f, d in (('Z', z0 + .06), ('z', z1 - .06)): p.face(f, d, x0 + .06, x1 - .06, .55, .90, aceso=GELADEIRA_, cor='#a8c8d8')
    tinta(p, '#cfe3ee', .4); [p.caixa(x0 + .06, x1 - .06, .55, .80, z - .008, z + .008, ch=.002, faces='zZY', dens=.6) for z in (1.42, 1.875, 2.33)]; p.caixa(5.092, 5.108, .55, .78, z0 + .06, z1 - .06, ch=.002, faces='xXY', dens=.6)
    r = np.random.default_rng(5)
    for i in range(4):
        for j in range(2):
            v = (i * 2 + j * 3) % 4
            for k in range(7): x = 4.90 + j * .33 + (k % 2) * .13; z = 1.09 + i * .455 + (k // 2) * .085; E.um('pt_picole_m' + (f'_{v}' if v else ''), x, .60 + .012 * (k % 3), z, r.normal(0, .25), 18, 0)
    v = o.no('pt_vidro_freezer', movel=18, luz=False); tinta(v, '#ffffff', .05); v.face('Y', .945, x0 + .05, x1 - .05, z0 + .05, 1.90, cor='#dff3ff'); v.face('Y', .935, x0 + .05, x1 - .05, 1.86, z1 - .05, cor='#dff3ff'); inox(p, .25); p.caixa(x0 + .05, x1 - .05, .935, .957, 1.86, 1.90, ch=.004); tinta(p, '#22242a', .5); p.caixa(5.02, 5.18, .957, .972, 1.865, 1.895, ch=.004)
    # coluna com câmera e tomada
    p = o.no('mv_poste', movel=19); tinta(p, '#24252b', .45); p.caixa(5.055, 5.145, 0, 3.25, 2.955, 3.045, ch=.01, faces='xXzZ', dens=.8); p.caixa(5.04, 5.16, 0, .012, 2.94, 3.06, ch=.003, faces='xXYzZ'); tinta(p, '#f1f2ef', .5); p.caixa(5.06, 5.14, 1.08, 1.20, 2.935, 2.956, ch=.006, faces='xXYyz'); [p.caixa(5.077 + i * .030, 5.090 + i * .030, y, y + .005, 2.934, 2.936, ch=0, faces='z', cor='#22242a') for i in range(2) for y in (1.115, 1.165)]
    c = o.no('es_camera'); tinta(c, '#f1f2ef', .4); c.pinta(movel=19); c.tubo([(5.10, 2.28, 2.95), (5.10, 2.32, 2.86)], .012, 6)
    with c.em(5.10, 2.27, 2.80, -.7, .32): c.caixa(-.04, .04, -.035, .035, -.10, .09, ch=.012); botao(c, 0, 0, -.10, .03, '#1b1c21'); c.caixa(-.046, .046, .035, .043, -.13, .08, ch=.004); c.caixa(.018, .026, -.024, -.016, -.1035, -.10, ch=0, faces='z', cor='#ff3030', aceso=SEMPRE_)
    papelada = o.no('es_miudos'); papelada.pinta(movel=19); papel(papelada, 'z', 2.953, 5.058, 5.142, 1.48, 1.53, 'sorria')
    # postes e corrente do caixa 2
    p = o.no('mv_postesCorrente', movel=21)
    for x in (1.0, 2.5):
        with p.em(x, 0, .35):
            tinta(p, '#1f2025', .6); p.torno([(.105, 0), (.105, .02), (.09, .035), (.03, .045)], 18)
            for i in range(7): tinta(p, OURO if i % 2 else '#202126', .45); y = .04 + i * .125; p.torno([(.024, y), (.024, y + .125)], 10)
            tinta(p, '#202126', .4); p.torno([(.024, .915), (.036, .925), (.036, .945), (.0, .957)], 12)
    p = o.no('pm_corrente', origem=(1.0, .90, .35), movel=22, luz=False); n = 24; xs = np.linspace(1.03, 2.47, n + 1); ys = .90 - .20 * (1 - ((xs - 1.75) / .72) ** 2)
    for i in range(n):  # elos alternados
        dx, dy = xs[i + 1] - xs[i], ys[i + 1] - ys[i]; L = math.hypot(dx, dy) * .72; tinta(p, OURO if i % 2 else '#26272d', .45)
        with p.em((xs[i] + xs[i + 1]) / 2, (ys[i] + ys[i + 1]) / 2, .35, 0, 0, math.atan2(dy, dx)):
            w = .017; pts = [(-L, 0), (-L * .6, w), (L * .6, w), (L, 0), (L * .6, -w), (-L * .6, -w), (-L, 0)]; p.tubo([(a, b, 0) if i % 2 else (a, 0, b) for a, b in pts], .0052, 4, fecha=True)
    # pilha de caixas em cima de um estrado
    p = o.no('mv_pilha', movel=20); pau(p, '#c69a63'); [p.caixa(8.37, 8.89, .07, .09, 1.28 + i * .215, 1.44 + i * .215, ch=.003, faces='xXYzZ', dens=.6) for i in range(8)]; [p.caixa(x, x + .06, 0, .07, 1.28, 2.98, ch=.003, faces='xXzZ', dens=.5) for x in (8.38, 8.60, 8.82)]
    for i in range(6):
        q = o.no(f'pm_pilha_{i}', origem=(8.63, .09 + (i // 3) * .37, 1.56 + (i % 3) * .565), movel=20, luz=False); papelao(q, 8.63, .09 + (i // 3) * .37, 1.56 + (i % 3) * .565, .50, .36, .54, (.03, -.04, .02, -.05, .06, -.02)[i], rot=(('cx_a', 'cx_b'), ('cx_b', 'cx_c'))[i % 2])
    p = o.no('mv_cestinhas', movel=23); tinta(p, '#22242a', .5); p.caixa(6.15, 6.55, 0, .03, .96, 1.24, ch=.006, faces='xXYzZ'); [p.tubo([(x, .03, z), (x, .16, z)], .008, 5) for x in (6.17, 6.53) for z in (.98, 1.22)]
    q = o.no('pm_quadro', origem=(.055, 1.25, 1.10), luz=False); tinta(q, '#7f888d', .4); q.caixa(.055, .068, 1.25, 1.75, .74, 1.10, ch=.004, faces='xXYyzZ'); papel(q, 'X', .0685, .82, 1.02, 1.42, 1.60, 'quadro', .4); inox(q, .25); q.caixa(.068, .08, 1.47, 1.53, .755, .775, ch=.003)

def fundo(o, E):
    p = o.no('mv_carrinho', movel=10); 
    p = o.no('pm_carrinho', movel=10, origem=(2.70, 0, 14.25), luz=False); del o.nos['mv_carrinho']; x0, x1, z0, z1 = 2.36, 3.04, 14.02, 14.48; inox(p, .3)
    for x in (x0, x1):
        for z in (z0, z1): p.tubo([(x, .09, z), (x, 1.88, z)], .014, 6)
    for y in (1.88, .10): p.tubo([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1), (x0, y, z0)], .013, 5)
    for x in (x0, x1):
        for z in (z0, z1): tinta(p, '#2a2b30', .6); roda(p, x, z)
    for i in range(6): y = .30 + i * .28; inox(p, .3); [p.caixa(x0 + (.0 if s < 0 else .66), x0 + (.02 if s < 0 else .68), y - .01, y, z0, z1, ch=0, faces='xXYzZ') for s in (-1, 1)]
    # bandejas: aparecem conforme o que o carrinho tem (0 a 60 pães, 12 por bandeja)
    b = o.no('pt_bandeja', movel=10, origem=(0, 0, 0), luz=False); tinta(b, '#9aa1a5', .35, .8); b.caixa(-.33, .33, 0, .012, -.215, .215, ch=.003); 
    q = o.no('pt_bandeja_paes', movel=10, origem=(0, 0, 0), luz=False); q.pinta(mat='rotulos', rug=.55, cor='#ffffff')
    r = np.random.default_rng(1)
    for i in range(4):
        for j in range(3):
            with q.em(-.235 + i * .157, .012, -.14 + j * .14, r.normal(0, .12)): PR.pao(q, .148, .052, .075, False)
    p = o.no('mv_papelao', movel=11)
    for i in range(3): papelao(p, 2.05, i * .225, 15.40, .38 - .01 * i, .225, .36, (.02, -.05, .06)[i], cor=('#ffffff', '#f3e4cf', '#ffffff')[i], rot=(('cx_a', 'cx_c'), ('cx_b', 'cx_a'), ('cx_c', 'cx_b'))[i])
    # peças soltas que o jogo conta: um engradado e uma caixa de papelão servem para todas
    q = o.no('mv_engradados', movel=12)
    with q.em(.25, 0, 15.35): engradado(q, .33, .28, .48)
    with q.em(.25, .285, 15.35, .04): engradado(q, .33, .28, .48)
    q = o.no('pm_engradado_0', movel=1, luz=False); engradado(q, .40, .24, .50, True)
    q = o.no('pm_caixa_0', movel=2, luz=False); papelao(q, 0, 0, 0, .74, .26, .50, 0, rot=('cx_a', 'cx_b'))
    # assadeira, máquina, balança: versões de longe
    a = o.no('pm_assadeira', origem=(5.55, 1.22, 14.65), movel=6, luz=False); tinta(a, '#b9c0c4', .3, .9)
    with a.em(5.55, 1.22, 14.65): a.caixa(-.22, .22, .004, .010, -.20, .20, ch=.002); [a.caixa(*c, ch=.003) for c in ((-.225, -.212, .004, .035, -.205, .205), (.212, .225, .004, .035, -.205, .205), (-.212, .212, .004, .035, -.205, -.192), (-.212, .212, .004, .035, .192, .205))]
    q = o.no('pt_assadeira_pao', movel=6, luz=False); q.pinta(mat='rotulos', rug=.55, cor='#ffffff'); PR.pao(q, .15, .05, .07, False)
    m = o.no('es_maquina', movel=7, origem=(8.05, 1.0, 14.6), luz=False)
    with m.em(8.05, 1.0, 14.6, PI):
        tinta(m, VER, .22); m.caixa(-.20, .20, .02, .09, -.15, .15, ch=.03); m.caixa(.04, .18, .09, .30, -.02, .13, ch=.03); [m.caixa(x - .015, x + .015, 0, .02, z - .015, z + .015, ch=.004, cor='#26272c') for x in (-.17, .17) for z in (-.12, .12)]; inox(m, .15)
        with m.em(-.02, .22, -.03): m.torno([(0, .012), (.10, .010), (.125, 0), (.10, -.004), (0, -.006)][::-1], 24, eixo='z')
        inox(m, .3); m.caixa(-.19, .02, .10, .115, -.15, .02, ch=.004); m.caixa(-.19, -.18, .115, .22, -.15, .02, ch=.003); tinta(m, '#e79a9c', .5); m.caixa(-.17, -.02, .115, .21, -.13, .0, ch=.025); tinta(m, '#26272c', .4)
        with m.em(.11, .33, .05): m.torno([(.022, 0), (.028, .015), (.022, .04), (0, .045)], 10, liso=180)
    b = o.no('es_balanca', movel=7, origem=(7.6, 1.0, 14.6), luz=False)
    with b.em(7.6, 1.0, 14.6, PI + .15):
        tinta(b, '#f4efe0', .35); b.caixa(-.12, .12, 0, .07, -.12, .12, ch=.02); b.tubo([(0, .07, .06), (0, .17, .06)], .035, 10); inox(b, .2); b.caixa(-.13, .13, .085, .097, -.14, .10, ch=.004); tinta(b, '#f4efe0', .35)
        with b.em(0, .27, .07): disco(b)
    presentes(o)

def disco(b):
    tinta(b, VER, .3); b.torno([(.0, -.03), (.10, -.03), (.118, -.015), (.118, .03), (.105, .04)], 24, eixo='z')
    for f, d in (('z', -.040), ('Z', .031)): b.poli(f, d, [(math.sin(a) * .107, math.cos(a) * .107) for a in np.linspace(0, 2 * PI, 21)[:-1]], reg='mostrador', cor='#ffffff', rug=.3)
    b.caixa(-.003, .003, 0, .075, -.043, -.041, ch=0, faces='z', cor='#d8182b')
def roda(p, x, z):
    with p.em(x, .045, z): tinta(p, '#2a2b30', .6); p.torno([(0, -.012), (.04, -.012), (.045, -.006), (.045, .006), (.04, .012), (0, .012)], 10, eixo='x')
def engradado(p, w, h, d, garrafas=False):
    """engradado de refrigerante; a frente (-z) e as costas levam o nome. Origem no centro da base"""
    tinta(p, '#ffffff', .4); e = .02; p.caixa(-w / 2, w / 2, 0, h, -d / 2, d / 2, ch=.012, faces='xXzZ' + ('' if garrafas else 'Y'), reg='engradado', por=dict(Y=dict(reg='branco', cor='#b51424')))
    if garrafas:
        tinta(p, '#8e0f1c', .5); p.face('X', -w / 2 + e, h * .5, h, -d / 2 + e, d / 2 - e); p.face('x', w / 2 - e, h * .5, h, -d / 2 + e, d / 2 - e); p.face('Z', -d / 2 + e, -w / 2 + e, w / 2 - e, h * .5, h); p.face('z', d / 2 - e, -w / 2 + e, w / 2 - e, h * .5, h); p.face('Y', h * .55, -w / 2 + e, w / 2 - e, -d / 2 + e, d / 2 - e, cor='#4a0810'); p.pinta(cor='#d8182b')
        for q in ((-w / 2, w / 2, -d / 2, -d / 2 + e), (-w / 2, w / 2, d / 2 - e, d / 2), (-w / 2, -w / 2 + e, -d / 2 + e, d / 2 - e), (w / 2 - e, w / 2, -d / 2 + e, d / 2 - e)): p.face('Y', h, *q)
        for i in range(3):
            for j in range(4):
                with p.em(-w / 2 + .075 + i * .125, h * .55, -d / 2 + .07 + j * .12): c = ('#3a120c', '#3a120c', '#0d6a3c')[(i + j) % 3]; p.torno([(.045, 0), (.045, .06), (.018, .105)], 7, cor=c, rug=.2); p.torno([(.019, .105), (.019, .122), (0, .124)], 6, cor='#f0c23a' if (i + j) % 3 else '#e8e8e8', rug=.35)

def presentes(o):
    """os oito presentes dos fregueses, escondidos até o dia deles"""
    q = lambda i, org: o.no(f'pm_presente_{i}', origem=org, luz=False)
    p = q(1, (3.0, 0, 14.95)); pau(p, '#c98f54')
    with p.em(3.12, 1.225, 14.5): p.caixa(-.10, .10, 0, .02, -.17, .17, ch=.005); [p.caixa(-.10, .10, .02, .07, z - .008, z + .008, ch=.003) for z in (-.1, 0, .1)]
    p = q(2, (4.5, 2.7, -.05)); n = 18  # toldo listrado na fachada
    for i in range(n): x = .1 + i * 8.8 / n; w = 8.8 / n; tinta(p, VER if i % 2 else '#fff6e6', .8); P = np.array([(x, 3.05, -.02), (x + w, 3.05, -.02), (x + w, 2.72, -.95), (x, 2.72, -.95)]); nn = uni(A(0, 1, -.35)); p.bruta(P, [nn] * 4, [(0, 0), (1, 0), (1, 1), (0, 1)], P[:, [0, 2]], [(0, 1, 2), (0, 2, 3)]); p.bruta(P, [-nn] * 4, [(0, 0), (1, 0), (1, 1), (0, 1)], P[:, [0, 2]], [(0, 1, 2), (0, 2, 3)]); p.prisma([(x, 2.72), (x + w, 2.72), (x + w, 2.60), (x + w * .5, 2.55), (x, 2.60)], -.952, -.948)
    p = q(3, (2.2, 1.9, 15.98)); pau(p, '#8a5a32'); p.caixa(2.36, 3.02, 1.86, 2.08, 15.965, 15.985, ch=.006); papel(p, 'z', 15.964, 2.38, 3.0, 1.875, 2.065, 'foto')
    p = q(4, (4.05, 1.22, 14.7))
    with p.em(4.05, 1.22, 14.72, PI): tinta(p, '#ff7a5a', .3); p.torno([(.045, 0), (.06, .02), (.06, .05), (.035, .09), (0, .095)], 16, liso=180); p.caixa(-.003, .003, .05, .09, -.062, -.03, ch=0, cor='#ffffff')
    p = q(5, (.3, 2.9, 12.9))
    with p.em(.32, 2.72, 12.95, -2.2, .35): tinta(p, '#2a2b31', .4); p.torno([(0, 0), (.24, 0), (.25, .03)], 24, eixo='z'); inox(p, .04); p.torno([(0, .11), (.1, .104), (.18, .075), (.24, .03)], 20, eixo='z', liso=180, reg='branco', cor='#ffffff')
    p = q(6, (8.75, 2.5, 13.4))
    with p.em(8.80, 2.45, 13.45, 1.2, .2): tinta(p, '#7a4b26', .5); p.caixa(-.11, .11, -.16, .16, -.08, .08, ch=.012); [disco_som(p, 0, y, r) for y, r in ((-.05, .075), (.085, .04))]
    p = q(7, (.85, 0, 14.85)); 
    with p.em(.95, 0, 14.95, .3): tinta(p, '#2f6fb8', .4); p.caixa(-.25, .25, .12, .15, -.38, .38, ch=.01); [p.tubo([(s * .22, .15, .36), (s * .22, .95, .42)], .014, 6, cor='#2a2b31') for s in (-1, 1)]; p.tubo([(-.22, .95, .42), (.22, .95, .42)], .014, 6, cor='#2a2b31'); [roda2(p, x, z) for x in (-.2, .2) for z in (-.3, .3)]
    p = q(8, (4.5, 2.6, 5.7))
    for reg, x, w in (('mercearia', 2.5, .95), ('biscoitos', 4.775, .95), ('limpeza', 7.9, .95)): pau(p, '#8a5a32'); p.caixa(x - w / 2, x + w / 2, 2.52, 2.74, 5.62, 5.645, ch=.005, regs=dict(z=reg, Z=reg), por={k: dict(cor='#ffffff', metal=0) for k in 'zZ'}); tinta(p, '#1d1e23', .5); [p.tubo([(x + s * w * .4, 2.74, 5.63), (x + s * w * .4, 3.36, 5.63)], .004, 4) for s in (-1, 1)]
def disco_som(p, x, y, r):
    with p.em(x, y, -.08): p.torno([(0, .006), (r * .3, .008), (r * .85, -.0), (r, .010), (r, 0)], 16, eixo='z', cor='#222328', rug=.6)
def roda2(p, x, z):
    with p.em(x, .06, z): p.torno([(0, -.018), (.055, -.018), (.06, -.008), (.06, .008), (.055, .018), (0, .018)], 12, eixo='x', cor='#2a2b30', rug=.7)

def tudo(regioes):
    o = Obra(regioes); E = Enche(); estrutura(o); moveis(o, E); return o, E.l
