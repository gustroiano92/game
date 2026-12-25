"""Texturas da loja, desenhadas em PIL: atlas dos móveis, atlas da rua e janelas, rótulos e pisos que repetem.
Cada atlas devolve {nome: (u0, v0, u1, v1)} com v para baixo, como o glTF. Semente fixa: sai sempre igual."""
import json, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from functools import lru_cache

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
OBRA = '/opt/estudio/obra/loja/'
FONTE = RAIZ + '/fontes/baloo2.woff2'

@lru_cache(None)
def fonte(t, w=800):
    f = ImageFont.truetype(FONTE, max(4, int(t))); f.set_variation_by_axes([w]); return f

def rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def mistura(a, b, k): a, b = rgb(a) if isinstance(a, str) else a, rgb(b) if isinstance(b, str) else b; return tuple(int(x + (y - x) * k) for x, y in zip(a, b))

def ruido(h, w, escala, semente=0, oitavas=4, repete=True):
    """ruído de valor em -1..1, que fecha nas bordas"""
    r = np.random.default_rng(semente); s = np.zeros((h, w)); amp = 1; tot = 0
    for _ in range(oitavas):
        gy, gx = max(1, round(h / escala)), max(1, round(w / escala)); g = r.uniform(-1, 1, (gy, gx))
        y = np.arange(h) * gy / h; x = np.arange(w) * gx / w; i = y.astype(int); j = x.astype(int); fy = y - i; fx = x - j
        fy = (fy * fy * (3 - 2 * fy))[:, None]; fx = (fx * fx * (3 - 2 * fx))[None]
        a = g[i % gy][:, j % gx]; b = g[i % gy][:, (j + 1) % gx]; c = g[(i + 1) % gy][:, j % gx]; d = g[(i + 1) % gy][:, (j + 1) % gx]
        s += amp * ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy); tot += amp; amp *= .5; escala = max(1.01, escala / 2)
    return s / tot

def de_np(a): return Image.fromarray(np.clip(a, 0, 255).astype('u1'))
def chapado(w, h, cor, forca=5, escala=24, semente=1): return de_np(np.array(rgb(cor), float)[None, None] + ruido(h, w, escala, semente)[..., None] * forca)

def texto(d, cx, cy, t, tam, cor, larg=None, peso=800, borda=None, eb=0, ancora='mm', giro=0, im=None):
    f = fonte(tam, peso)
    if larg:
        while d.textlength(t, font=f) > larg and tam > 6: tam *= .96; f = fonte(tam, peso)
    if giro and im is not None:
        c = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(c).text((cx, cy), t, font=f, fill=cor, anchor=ancora, stroke_width=int(eb), stroke_fill=borda)
        c = c.rotate(giro, Image.BICUBIC, center=(cx, cy)); im.paste(c, (0, 0), c)
    else: d.text((cx, cy), t, font=f, fill=cor, anchor=ancora, stroke_width=int(eb), stroke_fill=borda)
    return tam

def encaixa(tams, W, H):
    """empacota retângulos por linha do horizonte, do mais alto ao mais baixo; devolve [(x, y)] ou None se não couber"""
    alto = np.zeros(W, int); lugar = [None] * len(tams)
    for i in sorted(range(len(tams)), key=lambda i: (-tams[i][1], -tams[i][0])):
        w, h = tams[i]
        if w > W: return None
        topo = np.lib.stride_tricks.sliding_window_view(alto, w).max(1); x = int(np.argmin(topo)); y = int(topo[x])
        if y + h > H: return None
        alto[x:x + w] = y + h; lugar[i] = (x, y)
    return lugar

class Atlas:
    """Encaixa pedaços em prateleiras, com 3 px de borda repetida para o mipmap não sangrar."""
    def __init__(s, w, h, fundo='#808080'): s.im = Image.new('RGB', (w, h), fundo); s.w, s.h = w, h; s.x = s.y = s.alto = 0; s.r = {}
    def poe(s, nome, im, em=None, b=3):
        im = im.convert('RGB'); w, h = im.size
        if em is None:
            if s.x + w + 2 * b > s.w: s.x = 0; s.y += s.alto; s.alto = 0
            em = (s.x, s.y); s.x += w + 2 * b; s.alto = max(s.alto, h + 2 * b)
        assert em[1] + h + 2 * b <= s.h and em[0] + w + 2 * b <= s.w, f'atlas cheio em {nome}: {em}'
        a = np.pad(np.asarray(im), ((b, b), (b, b), (0, 0)), 'edge'); s.im.paste(Image.fromarray(a), em)
        x, y = em[0] + b, em[1] + b; s.r[nome] = ((x + .5) / s.w, (y + .5) / s.h, (x + w - .5) / s.w, (y + h - .5) / s.h); return s.r[nome]

def tela(w, h, cor, k=3): im = Image.new('RGB', (w * k, h * k), cor); return im, ImageDraw.Draw(im)
def fecha(im, w, h): return im.resize((w, h), Image.LANCZOS)

# ───────────────────────── superfícies que repetem ─────────────────────────
def piso(n=1024):
    """uma placa de cimento polido de 3 x 3,2 m: manchas de desempenadeira, junta serrada, remendo e gotas"""
    a = np.array(rgb('#b7bab8'), float) + (ruido(n, n, 420, 3, 3) * 11 + ruido(n, n, 90, 4, 4) * 6 + ruido(n, n, 5, 5, 2) * 3.2)[..., None]
    # arcos da desempenadeira
    r = np.random.default_rng(8); y, x = np.mgrid[0:n, 0:n]; arco = np.zeros((n, n))
    for _ in range(26):
        cx, cy, q = r.uniform(-200, n + 200), r.uniform(-200, n + 200), r.uniform(120, 420); d = np.hypot(x - cx, y - cy); arco += np.exp(-((d - q) / r.uniform(10, 40)) ** 2) * r.uniform(-1, 1) * (np.arctan2(y - cy, x - cx) > r.uniform(-3, 1))
    a += arco[..., None] * 3.4; a += (ruido(n, n, 260, 12, 2) > .28)[..., None] * np.array([-4, -3, -1.])
    im = de_np(a).filter(ImageFilter.GaussianBlur(.6)); d = ImageDraw.Draw(im, 'RGBA')
    for _ in range(60): cx, cy, q = r.uniform(0, n), r.uniform(0, n), r.uniform(1, 4.5); d.ellipse((cx - q, cy - q, cx + q, cy + q), fill=(70, 74, 76, int(r.uniform(16, 54))))
    # trinca fininha
    px, py = 0, 610
    while px < n * .62: qx, qy = px + r.uniform(8, 26), py + r.uniform(-13, 11); d.line((px, py, qx, qy), fill=(96, 100, 102, 90), width=1); px, py = qx, qy
    j = 3
    for q in ((0, 0, n, j), (0, n - j, n, n), (0, 0, j, n), (n - j, 0, n, n)): d.rectangle(q, fill=(112, 118, 120, 255))
    for q in ((0, j, n, j + 3), (j, 0, j + 3, n)): d.rectangle(q, fill=(214, 216, 214, 90))
    return im

def bloco(n=512):
    """parede de bloco pintado: 1,2 x 1,2 m, blocos de 40 x 20 cm amarrados, com luz e sombra na junta"""
    im = chapado(n, n, '#e9e6de', 5, 60, 21); a = np.asarray(im).astype(float) + ruido(n, n, 4, 22, 2)[..., None] * 4; r = np.random.default_rng(3); bw, bh = n / 3, n / 6
    for l in range(6):
        for c in range(4):
            x0 = (c - (l % 2) * .5) * bw; y0 = l * bh; v = r.uniform(-4.5, 4.5) if c else -1
            for off in (0, n): a[int(y0):int(y0 + bh), max(0, int(x0 + off)):max(0, int(x0 + off + bw))] += v if c < 3 else 0
    im = de_np(a); d = ImageDraw.Draw(im, 'RGBA')
    for l in range(6):
        y = l * bh; d.rectangle((0, y - 2, n, y + 1), fill=(196, 191, 180, 255)); d.rectangle((0, y + 2, n, y + 3), fill=(255, 254, 250, 150)); d.rectangle((0, y - 4, n, y - 3), fill=(160, 154, 142, 80))
        for c in range(4): x = ((c - (l % 2) * .5) * bw) % n; d.rectangle((x - 2, y, x + 1, y + bh), fill=(200, 195, 184, 255)); d.rectangle((x + 2, y + 3, x + 3, y + bh - 3), fill=(255, 254, 250, 130))
    d.rectangle((0, n - 4, n, n - 3), fill=(160, 154, 142, 80)); d.rectangle((0, n - 2, n, n), fill=(196, 191, 180, 255)); return im

def queimado(n=512):
    """cimento queimado: chapa de 3 m com nuvens e passadas de espátula"""
    a = np.array(rgb('#70777b'), float) + (ruido(n, n, 200, 31, 4) * 20 + ruido(n, n, 26, 32, 3) * 7)[..., None]; im = de_np(a); d = ImageDraw.Draw(im, 'RGBA'); r = np.random.default_rng(6)
    for _ in range(90):
        x, y, w, h = r.uniform(0, n), r.uniform(0, n), r.uniform(26, 110), r.uniform(5, 22); c = (150, 160, 166, 26) if r.random() < .5 else (58, 64, 70, 28)
        for ox in (0, -n): d.rounded_rectangle((x + ox, y, x + ox + w, y + h), h / 3, fill=c)
    return im.filter(ImageFilter.GaussianBlur(1.1))

def reboco(n=256):
    a = np.array(rgb('#ffffff'), float) * .955 + (ruido(n, n, 70, 41, 3) * 6 + ruido(n, n, 5, 42, 2) * 5)[..., None]; return de_np(a)

def asfalto(n=512):
    r = np.random.default_rng(2); a = np.array(rgb('#53565c'), float) + (ruido(n, n, 160, 51, 3) * 7)[..., None] + r.normal(0, 7, (n, n))[..., None]; im = de_np(a).filter(ImageFilter.GaussianBlur(.7)); d = ImageDraw.Draw(im, 'RGBA')
    d.polygon([(120, 300), (260, 290), (274, 400), (130, 414)], fill=(52, 54, 58, 120)); return im

def calcada(n=512):
    """placas de 60 cm (512 px = 1,8 m) com rejunte irregular e um pouco de musgo"""
    a = np.array(rgb('#a7a69f'), float) + (ruido(n, n, 120, 61, 4) * 10 + ruido(n, n, 4, 62, 2) * 6)[..., None]; r = np.random.default_rng(4); p = n / 3
    for i in range(3):
        for j in range(3): a[int(i * p):int((i + 1) * p), int(j * p):int((j + 1) * p)] += r.uniform(-9, 9) + np.array([1, .6, -1]) * r.uniform(-2, 3)
    im = de_np(a); d = ImageDraw.Draw(im, 'RGBA')
    for i in range(3):
        for k in range(0, n, 16):
            v = i * p + r.uniform(-1, 1); w = r.uniform(2, 3.4); c = (92, 98, 78, 255) if r.random() < .22 else (108, 106, 99, 255)
            d.rectangle((k, v - w, k + 16, v + w), fill=c); d.rectangle((v - w, k, v + w, k + 16), fill=c)
    d.rectangle((0, n - 3, n, n), fill=(108, 106, 99, 255)); d.rectangle((n - 3, 0, n, n), fill=(108, 106, 99, 255)); return im

# ───────────────────────── atlas dos móveis ─────────────────────────
VER, OURO, CREME, CAFE, NEGRO = '#D8182B', '#FFC21A', '#FFF8EC', '#2A1C16', '#17171D'

def placa(w, h, t, fundo=NEGRO, cor=CREME, sub=None, madeira=False, k=3):
    im, d = tela(w, h, fundo, k)
    if madeira: im.paste(veio(w * k, h * k, '#b57a45')); d = ImageDraw.Draw(im)
    b = h * k * .05; d.rounded_rectangle((b, b, w * k - b, h * k - b), h * k * .12, outline=mistura(fundo, cor, .45) if not madeira else '#6b4120', width=int(h * k * .028))
    H = h * k; cy = H * (.46 if not sub else .40); tam = H * (.74 if not sub else .6)
    texto(d, w * k / 2 + H * .02, cy + H * .03, t, tam, mistura(fundo, '#000000', .6), w * k * .86); texto(d, w * k / 2, cy, t, tam, cor, w * k * .86)
    if sub: texto(d, w * k / 2, H * .78, sub, H * .24, cor, w * k * .8, 600)
    return fecha(im, w, h)

def veio(w, h, cor, semente=5):
    y, x = np.mgrid[0:h, 0:w]; e = h / 100; t = ruido(h, w, max(40, w / 3), semente, 2); a = np.array(rgb(cor), float) + (np.sin((y / e * .9 + t * 16)) * 5 + ruido(h, w, 6, semente + 1, 2) * 5 + ruido(max(h, 2), w, 60, semente + 2) * 9)[..., None] * np.array([1, .85, .7]); return de_np(a)

def inox(w, h, semente=9):
    r = np.random.default_rng(semente); l = r.normal(0, 1, (h, w)); k = np.ones(61) / 61; l = np.apply_along_axis(lambda v: np.convolve(np.concatenate([v[-30:], v, v[:30]]), k, 'valid'), 1, l)
    return de_np(np.array([238, 241, 243.])[None, None] + (l * 42 + ruido(h, w, 90, semente) * 7)[..., None])

def caixa_papelao(w, h, k=2, lado=0, semente=0):
    a = np.array(rgb('#cf9152'), float) + (ruido(h * k, w * k, 60, semente + 70, 3) * 8)[..., None]; a[:, ::4] -= 4; im = de_np(a); d = ImageDraw.Draw(im); W, H = w * k, h * k
    if lado == 'topo': d.rectangle((0, H * .485, W, H * .515), fill='#8d5c2c'); d.rectangle((0, H * .38, W, H * .62), fill='#e9d3a4'); d.rectangle((0, H * .495, W, H * .505), fill='#c9ae78'); d.line((W * .1, H * .38, W * .1, H * .62), fill='#d9c08c', width=2)
    elif lado == 'a':
        d.rectangle((W * .42, 0, W * .58, H * .3), fill='#e9d3a4'); texto(d, W * .27, H * .62, 'MIX', H * .34, '#8a4a22', W * .34); d.line((W * .1, H * .82, W * .44, H * .82), fill='#8a4a22', width=int(H * .03))
        for x in (.74, .87): d.polygon([(W * x, H * .4), (W * (x + .045), H * .55), (W * (x + .018), H * .55), (W * (x + .018), H * .78), (W * (x - .018), H * .78), (W * (x - .018), H * .55), (W * (x - .045), H * .55)], fill='#8a4a22')
    elif lado == 'b': texto(d, W * .5, H * .5, 'FRÁGIL', H * .42, '#b5342a', W * .7, giro=3, im=im); d = ImageDraw.Draw(im); d.rounded_rectangle((W * .12, H * .2, W * .88, H * .8), 8, outline='#b5342a', width=int(H * .035))
    elif lado == 'c': d.rounded_rectangle((W * .58, H * .22, W * .9, H * .7), 3, fill='#f3efe4'); [d.rectangle((W * (.61 + i * .02), H * .28, W * (.61 + i * .02 + .004 + .008 * ((i * 7) % 3 == 0)), H * .52), fill='#222') for i in range(13)]; texto(d, W * .3, H * .5, 'ESTE LADO P/ CIMA', H * .16, '#8a4a22', W * .42)
    e = np.asarray(im).astype(float); m = np.ones((H, W)); q = int(H * .06); m[:q] *= np.linspace(1.12, 1, q)[:, None]; m[-q:] *= np.linspace(1, .86, q)[:, None]; return fecha(de_np(e * m[..., None]), w, h)

def etiquetas(w, h, semente, k=3):
    """trilho preto com etiquetas amarelas de preço, uma a cada 21 cm mais ou menos"""
    im, d = tela(w, h, '#1c1d22', k); W, H = w * k, h * k; d.rectangle((0, 0, W, H * .08), fill='#4a4d56'); r = np.random.default_rng(semente); x = W * .012
    while x < W * .93:
        l = H * 1.62; y = H * .13 + r.uniform(-.02, .02) * H; d.rounded_rectangle((x, y, x + l, H * .93), H * .05, fill='#ffd92e'); t = f"{r.integers(2, 25)},{['00','50','90','99'][r.integers(0, 4)]}"
        d.rectangle((x + H * .12, y + H * .10, x + l * .62, y + H * .15), fill='#6b5a10'); texto(d, x + l * .56, y + H * .5, t, H * .56, NEGRO, l * .76); x += l + W * r.choice([.02, .03, .045, .06])
    return fecha(im, w, h)

def cartaz_fiado(w, h, k=4):
    im, d = tela(w, h, '#f4ead2', k); W, H = w * k, h * k; d.rectangle((W * .04, H * .04, W * .96, H * .96), outline='#1F3FA8', width=int(W * .02)); texto(d, W / 2, H * .24, 'FIADO', H * .32, '#c0182a', W * .8); texto(d, W / 2, H * .50, 'só', H * .16, '#1F3FA8'); texto(d, W / 2, H * .74, 'AMANHÃ', H * .32, '#c0182a', W * .84); return fecha(im, w, h)

def cartaz_saida(w, h, k=4):
    im, d = tela(w, h, '#efe7cd', k); W, H = w * k, h * k; d.rectangle((W * .04, H * .04, W * .96, H * .96), outline='#b9b08c', width=int(W * .02)); r = VER; d.polygon([(W * .40, H * .12), (W * .60, H * .12), (W * .60, H * .48), (W * .78, H * .48), (W * .5, H * .78), (W * .22, H * .48), (W * .40, H * .48)], fill=r); texto(d, W / 2, H * .87, 'SAÍDA', H * .15, '#3a3428', W * .7); return fecha(im, w, h)

def cara(d, x, y, R, pele, cabelo, humor=0, oculos=None, franja=True, comprido=False, barba=None):
    """carinha 3x4: só o bastante para reconhecer"""
    if comprido: d.rounded_rectangle((x - R * 1.12, y - R * .5, x + R * 1.12, y + R * 1.7), R * .4, fill=cabelo)
    d.ellipse((x - R * 1.1, y - R * 1.18, x + R * 1.1, y + R * .7), fill=cabelo); d.ellipse((x - R * .88, y - R * .92, x + R * .88, y + R), fill=pele)
    if barba: d.pieslice((x - R * .88, y - R * .72, x + R * .88, y + R * 1.12), 8, 172, fill=barba)
    if franja: d.pieslice((x - R * .95, y - R * 1.1, x + R * .95, y + R * .35), 180, 360, fill=cabelo); d.ellipse((x - R * .82, y - R * .52, x + R * .82, y + R * .5), fill=pele)
    for s in (-1, 1):
        d.ellipse((x + s * R * .36 - R * .13, y - R * .06, x + s * R * .36 + R * .13, y + R * .2), fill='#241510')
        if humor < 0: d.line((x + s * R * .58, y - R * .38, x + s * R * .16, y - R * .16), fill='#241510', width=max(1, int(R * .12)))
        if oculos: d.ellipse((x + s * R * .38 - R * .34, y - R * .26, x + s * R * .38 + R * .34, y + R * .42), outline=oculos, width=max(1, int(R * .1)))
    b = (x - R * .34, y + R * .28, x + R * .34, y + R * .72)
    if humor > 0: d.chord((b[0], y + R * .1, b[2], y + R * .74), 0, 180, fill='#8c2630')
    elif humor < 0: d.arc((b[0], y + R * .46, b[2], y + R * .9), 200, 340, fill='#5a1f1c', width=max(1, int(R * .11)))
    else: d.line((x - R * .28, y + R * .52, x + R * .28, y + R * .52), fill='#5a1f1c', width=max(1, int(R * .1)))

PESSOAL = dict(rachel=('#F4BD98', '#E8B04A', 1, '#D8152C', '#F0509A'), tatiane=('#F0B792', '#2a1610', 1, None, '#26272e'), vitoria=('#9A6142', '#1c100b', -1, None, '#17B596'), kethelyn=('#F2BD9A', '#5a3820', 0, '#17171D', '#8A4BE0'), gustavo=('#DFA27A', '#5a3520', 1, None, '#1B1C20'))

def quadro_mes(w, h, k=4):
    """funcionária do mês: doze meses de Vitoria emburrada"""
    im, d = tela(w, h, '#7a4b26', k); W, H = w * k, h * k; d.rectangle((W * .05, H * .05, W * .95, H * .95), fill='#fbf3dd'); texto(d, W / 2, H * .15, 'FUNCIONÁRIA DO MÊS', H * .13, VER, W * .82); p = PESSOAL['vitoria']
    d.rectangle((W * .22, H * .25, W * .78, H * .76), fill='#bfe6df'); d.rounded_rectangle((W * .3, H * .63, W * .7, H * .9), 20, fill=p[4]); d.rectangle((W * .22, H * .76, W * .78, H * .92), fill='#fbf3dd'); cara(d, W * .5, H * .49, W * .145, p[0], p[1], -1); d.ellipse((W * .66, H * .33, W * .73, H * .39), fill='#F7B90A'); texto(d, W / 2, H * .85, '12 vezes seguidas', H * .095, CAFE, W * .7, 700); return fecha(im, w, h)

def foto_equipe(w, h, k=4):
    im, d = tela(w, h, '#fffdf6', k); W, H = w * k, h * k; d.rectangle((W * .05, H * .07, W * .95, H * .8), fill='#f3c34a')
    for i, n in enumerate(('kethelyn', 'rachel', 'gustavo', 'tatiane', 'vitoria')):
        p = PESSOAL[n]; x = W * (.17 + i * .165); y = H * (.44 - .05 * (n == 'gustavo') + .02 * (i % 2)); d.rounded_rectangle((x - W * .085, y + H * .1, x + W * .085, H * .8), 12, fill=p[4]); cara(d, x, y, W * .066, p[0], p[1], p[2], p[3], comprido=n in ('rachel', 'tatiane'), barba='#4a2c18' if n == 'gustavo' else None)
    texto(d, W / 2, H * .89, 'família mix', H * .13, '#1F3FA8', W * .8, 700); return fecha(im, w, h)

def bilhete(w, h, linhas, fundo='#fff3a8', cor='#1F3FA8', k=4):
    im, d = tela(w, h, fundo, k); W, H = w * k, h * k; n = len(linhas)
    for i, t in enumerate(linhas): texto(d, W * .5, H * (.5 + (i - (n - 1) / 2) * .8 / n), t, H * .72 / n, cor, W * .88, 700, giro=2, im=im); d = ImageDraw.Draw(im)
    return fecha(im, w, h)

def calendario(w, h, k=4):
    im, d = tela(w, h, '#fffaf0', k); W, H = w * k, h * k; d.rectangle((0, 0, W, H * .46), fill='#3b8f86'); d.pieslice((W * .28, H * .12, W * .72, H * .66), 180, 360, fill='#ffc21a'); d.polygon([(0, H * .46), (W * .3, H * .25), (W * .55, H * .46)], fill='#2b6b52'); d.polygon([(W * .4, H * .46), (W * .75, H * .2), (W, H * .46)], fill='#235a45'); texto(d, W / 2, H * .53, 'DEZEMBRO', H * .09, VER, W * .7)
    for i in range(35): x, y = W * (.11 + (i % 7) * .13), H * (.63 + (i // 7) * .075); texto(d, x, y, str(i % 31 + 1), H * .055, VER if i % 7 == 0 else CAFE, None, 600)
    for i in range(9): x, y = W * (.11 + (i % 7) * .13), H * (.63 + (i // 7) * .075); d.line((x - 9, y - 9, x + 9, y + 9), fill='#1F3FA8', width=4)
    return fecha(im, w, h)

def relogio(n, k=4):
    im, d = tela(n, n, '#f6efdf', k); N = n * k; c = N / 2
    for i in range(60):
        a = i * math.pi / 30; r0 = .40 if i % 5 else .36; d.line((c + math.sin(a) * N * r0, c - math.cos(a) * N * r0, c + math.sin(a) * N * .43, c - math.cos(a) * N * .43), fill=CAFE, width=3 if i % 5 else 9)
    for i in range(1, 13): a = i * math.pi / 6; texto(d, c + math.sin(a) * N * .285, c - math.cos(a) * N * .285, str(i), N * .105, CAFE)
    texto(d, c, N * .68, 'MIX', N * .07, VER); return fecha(im, n, n)

def mostrador(n, k=4):
    im, d = tela(n, n, '#f6efdf', k); N = n * k; c = N / 2; d.ellipse((4, 4, N - 4, N - 4), outline='#c9bfa6', width=8)
    for i in range(41): a = math.radians(-140 + i * 7); g = i % 5 == 0; d.line((c + math.sin(a) * N * (.36 if g else .39), c - math.cos(a) * N * (.36 if g else .39), c + math.sin(a) * N * .435, c - math.cos(a) * N * .435), fill=CAFE, width=8 if g else 4)
    for i in range(5): a = math.radians(-140 + i * 70); texto(d, c + math.sin(a) * N * .27, c - math.cos(a) * N * .27, str(i * 100), N * .085, CAFE)
    texto(d, c, N * .70, 'gramas', N * .07, '#6B5548', None, 600); return fecha(im, n, n)

def monitor(w, h, k=4):
    im, d = tela(w, h, '#123a5e', k); W, H = w * k, h * k; d.rectangle((0, 0, W, H * .24), fill=VER); texto(d, W / 2, H * .12, 'MIX DA VILA', H * .19, CREME, W * .8); d.rounded_rectangle((W * .06, H * .32, W * .94, H * .92), 16, fill='#0c2740'); return fecha(im, w, h)

def sorvetes(w, h, k=3):
    im, d = tela(w, h, '#1a74d6', k); W, H = w * k, h * k; d.polygon([(0, H), (0, H * .80)] + [(W * t, H * (.78 - .16 * math.sin(t * 5.2 + .4))) for t in np.linspace(0, 1, 40)] + [(W, H)], fill=OURO); d.polygon([(0, 0), (W, 0), (W, H * .12)] + [(W * t, H * (.13 + .05 * abs(math.sin(t * 15)))) for t in np.linspace(1, 0, 60)], fill='#f6fbff')
    texto(d, W * .43 + 6, H * .44 + 6, 'SORVETES', H * .36, '#0b3f7c', W * .70); texto(d, W * .43, H * .44, 'SORVETES', H * .36, '#ffffff', W * .70)
    x, y, s = W * .89, H * .43, H * .24
    for (dx, dy, c) in ((-.42, -.2, '#ff7eb2'), (.42, -.2, '#fff1c9'), (0, -.75, '#7a4a2a')): d.ellipse((x + (dx - .52) * s, y + (dy - .52) * s, x + (dx + .52) * s, y + (dy + .52) * s), fill=c)
    d.polygon([(x - s * .78, y + s * .1), (x + s * .78, y + s * .1), (x, y + s * 1.55)], fill='#d99a4e'); return fecha(im, w, h)

def lambe(w, h, k=4):
    im, d = tela(w, h, '#ff5f9a', k); W, H = w * k, h * k; texto(d, W * .5, H * .26, 'Lambe-', H * .3, '#fff', W * .8, giro=6, im=im); d = ImageDraw.Draw(im); texto(d, W * .52, H * .5, 'Lambe', H * .3, '#fff', W * .8, giro=6, im=im); d = ImageDraw.Draw(im); d.rounded_rectangle((W * .36, H * .66, W * .64, H * 1.0), 30, fill='#e02848'); d.line((W * .5, H * .7, W * .5, H), fill='#b01834', width=6)
    a = np.asarray(im).astype(float); n = ruido(H, W, 40, 90, 3); y, x = np.mgrid[0:H, 0:W]; g = np.clip((n - .1 + ((x / W - .85) * 2.2 + (y / H - .8))) * 3, 0, 1)[..., None]; return fecha(de_np(a * (1 - g) + np.array([233, 236, 240.]) * g), w, h)

def grade_engradado(w, h, k=3):
    im, d = tela(w, h, '#d8182b', k); W, H = w * k, h * k; d.rectangle((0, 0, W, H * .12), fill='#ee3345'); d.rectangle((0, H * .92, W, H), fill='#a50f1e')
    for i in range(7):
        for j in range(2):
            if j == 0 and 2 <= i <= 4: continue
            x = W * (.045 + i * .133); y = H * (.24 + j * .34); d.rounded_rectangle((x, y, x + W * .10, y + H * .25), 6, fill='#5e0711'); d.rectangle((x + 6, y + H * .22, x + W * .10 - 6, y + H * .25), fill='#f0475a')
    texto(d, W * .5, H * .37, 'BOLHINHA', H * .24, '#ffe9d0', W * .36); return fecha(im, w, h)

def perfurada(w, h, k=3):
    im, d = tela(w, h, '#3b3d45', k); p = 8 * k
    for y in range(p // 2, h * k, p):
        for x in range(p // 2, w * k, p): d.ellipse((x - 5, y - 5, x + 5, y + 5), fill='#1b1c21'); d.arc((x - 6, y - 6, x + 6, y + 6), 20, 160, fill='#5a5d67', width=2)
    return fecha(im, w, h)

def esteira(w, h):
    a = np.array(rgb('#2b2c31'), float) + (ruido(h, w, 3, 95, 2) * 7)[..., None] * np.ones(3); a[::8] -= 9; a[1::8] += 8; return de_np(a)

def vitrine_fundo(w, h):
    y = np.linspace(0, 1, h)[:, None]; a = np.array([255, 226, 160.]) * (1.0 - .16 * y[..., None]) * np.ones((h, w, 1)); return de_np(a)
def frio_fundo(w, h):
    y, x = np.mgrid[0:h, 0:w]; b = np.exp(-((x / w - .06) / .05) ** 2) + np.exp(-((x / w - .94) / .05) ** 2); a = np.array([196, 222, 236.])[None, None] + (b[..., None] * 60); return de_np(a)

def adesivo_porta(w, h, k=4):
    im, d = tela(w, h, '#fdfdfd', k); W, H = w * k, h * k; d.rectangle((0, 0, W, H * .26), fill='#1a74d6'); texto(d, W / 2, H * .13, 'FECHE', H * .24, '#fff', W * .8); texto(d, W / 2, H * .42, 'A PORTA', H * .2, '#1a74d6', W * .86); texto(d, W / 2, H * .64, 'a latinha', H * .14, CAFE, W * .8, 700); texto(d, W / 2, H * .80, 'sente calor', H * .14, CAFE, W * .8, 700); return fecha(im, w, h)

def quadro_avisos(w, h, k=3):
    im, d = tela(w, h, '#b98a55', k); W, H = w * k, h * k; im.paste(chapado(W, H, '#c0935c', 12, 5, 77)); d = ImageDraw.Draw(im); d.rectangle((0, 0, W - 1, H - 1), outline='#6b4120', width=int(H * .05))
    def papel(x, y, w_, h_, g, cor, ls, ct):
        q = Image.new('RGBA', (int(w_ * W), int(h_ * H)), cor); e = ImageDraw.Draw(q)
        for i, t in enumerate(ls): texto(e, q.width / 2, q.height * (.5 + (i - (len(ls) - 1) / 2) * .8 / len(ls)), t, q.height * .72 / len(ls), ct, q.width * .86, 700)
        q = q.rotate(g, Image.BICUBIC, expand=True); s = Image.new('RGBA', q.size, (0, 0, 0, 0)); s.paste((40, 20, 10, 90), (0, 0), q.split()[3]); im.paste(s, (int(x * W) + 5, int(y * H) + 6), s); im.paste(q, (int(x * W), int(y * H)), q); d.ellipse((x * W + q.width / 2 - 7, y * H + 6, x * W + q.width / 2 + 9, y * H + 22), fill=VER)
    papel(.05, .09, .27, .38, 4, '#fff7d8', ('PERDEU-SE', 'um guarda-', 'chuva azul'), '#1F3FA8'); papel(.36, .08, .28, .36, -3, '#d8f0e6', ('Aula de', 'violão', 'c/ Rafa'), '#0E7A5F'); papel(.69, .1, .26, .4, 5, '#ffd9e6', ('Vende-se', 'berço'), '#a01850'); papel(.06, .53, .3, .36, -4, '#ffffff', ('Bolo da', 'Zuleica', '$ encomende'), CAFE); papel(.41, .5, .24, .42, 3, '#ffe9b8', ('GATO', 'some não,', 'ele mora aqui'), '#7a2a10'); papel(.70, .56, .25, .33, -5, '#e3e9ff', ('Futebol', 'domingo'), '#1F3FA8'); return fecha(im, w, h)

def atlas_moveis(n=1024):
    A = Atlas(n, n); p = A.poe
    p('inox', inox(250, 250)); p('tampo', inox(250, 120, 14)); p('madeira', veio(250, 122, '#ffffff')); p('perf', perfurada(122, 122)); p('esteira', esteira(58, 250), None)
    # a primeira prateleira tem 256 de altura; aproveita embaixo dos baixinhos
    x0, y0 = 512, 128
    p('sorvete', sorvetes(250, 118), (256, y0)); p('cx_topo', caixa_papelao(122, 118, lado='topo'), (x0, y0)); p('cx_a', caixa_papelao(122, 58, lado='a'), (640, y0)); p('cx_b', caixa_papelao(122, 58, lado='b', semente=4), (640, y0 + 64)); 
    p('cx_c', caixa_papelao(122, 58, lado='c', semente=8), (832, 0)); p('engradado', grade_engradado(122, 74), (832, 64)); p('lambe', lambe(56, 74), (960, 64)); p('cx_liso', caixa_papelao(122, 50, semente=11), (832, 144)); p('branco', Image.new('RGB', (10, 10), '#ffffff'), (960, 144)); p('borracha', chapado(40, 40, '#ffffff', 14, 4, 3), (978, 144)); p('vitrine', vitrine_fundo(58, 50), (960, 194)); p('gelo', frio_fundo(122, 50), (832, 200))
    A.x, A.y, A.alto = 0, 256, 0
    for i in range(4): p(f'etq{i}', etiquetas(506, 26, 30 + i))
    A.x, A.y, A.alto = 0, A.y + A.alto, 0
    p('caixa1', placa(186, 58, 'CAIXA 1', '#22232a', OURO)); p('caixa2', placa(186, 58, 'CAIXA 2', '#22232a', OURO)); p('padaria', placa(250, 58, 'PADARIA', madeira=True, cor='#fff3d6', fundo='#5b3317')); p('frios', placa(186, 58, 'FRIOS', '#22232a', CREME)); p('cafe', placa(186, 58, 'CAFÉ', madeira=True, cor='#fff3d6', fundo='#5b3317'))
    p('bebidas', placa(314, 58, 'BEBIDAS', '#1c1d22', '#eaf6ff')); p('congelados', placa(314, 58, 'CONGELADOS', '#1c1d22', '#eaf6ff')); p('mercearia', placa(186, 44, 'MERCEARIA', '#22232a', CREME)); p('limpeza', placa(186, 44, 'LIMPEZA', '#22232a', CREME))
    p('biscoitos', placa(186, 44, 'BISCOITOS', '#22232a', CREME)); p('ovos', placa(122, 44, 'OVOS', madeira=True, cor='#fff3d6', fundo='#5b3317')); p('oferta', placa(186, 44, 'OFERTA', '#0E7A5F', '#ffffff')); p('doces', placa(186, 44, 'DOCES', '#22232a', CREME))
    A.x, A.y, A.alto = 0, A.y + A.alto, 0
    p('fiado', cartaz_fiado(90, 122)); p('saida', cartaz_saida(122, 122)); p('mes', quadro_mes(108, 134)); p('foto', foto_equipe(140, 104)); p('calend', calendario(98, 134)); p('relogio', relogio(124)); p('mostrador', mostrador(124)); p('avisos', quadro_avisos(200, 134))
    A.x, A.y, A.alto = 0, A.y + A.alto, 0
    p('monitor', monitor(118, 80)); p('feche', adesivo_porta(66, 88)); p('b1', bilhete(76, 60, ('Farinha', 'chega 5ª'))); p('b2', bilhete(76, 60, ('sorri,', 'Vitoria!'), '#ffc9dc', '#a01850')); p('b3', bilhete(76, 60, ('NÃO!', '— V.'), '#fff3a8', '#c0182a')); p('b4', bilhete(76, 60, ('200 g', 'da Cida'), '#d8f0e6', '#0E7A5F')); p('b5', bilhete(76, 60, ('lavar', 'assadeira'), '#dbe6ff')); p('sorria', bilhete(120, 60, ('SORRIA!', 'o dono está olhando'), '#ffffff', '#c0182a'))
    p('quadro', placa(66, 60, '!', '#6d757a', OURO)); p('hojenao', bilhete(90, 46, ('hoje não',), '#fff3a8', '#1F3FA8'))
    return A

# ───────────────────────── rótulos ─────────────────────────
def rotulo(w, h, fundo, nome, cor, sub='', faixa=None, borda=None, ang=0, arte=None, ty=.22, k=3, larg=.86, corsub=None, hmax=.34):
    im = Image.new('RGB', (w * k, h * k), fundo); d = ImageDraw.Draw(im); W, H = w * k, h * k
    if arte: arte(d, W, H)
    L = nome.split('|'); t = H * hmax
    while max(d.textlength(l, font=fonte(t)) for l in L) > W * larg or t * len(L) * .8 > H * .5: t *= .97
    f = fonte(t); tx = Image.new('RGBA', im.size, (0, 0, 0, 0)); dt = ImageDraw.Draw(tx); yy = H * ty
    for l in L:
        if borda: dt.text((W / 2 + t * .04, yy + t * .07), l, font=f, fill=borda, anchor='mt', stroke_width=int(t * .10), stroke_fill=borda)
        dt.text((W / 2, yy), l, font=f, fill=cor, anchor='mt', stroke_width=int(t * .08) if borda else 0, stroke_fill=borda); yy += t * .80
    if ang: tx = tx.rotate(ang, Image.BICUBIC, center=(W / 2, H * .38))
    im.paste(tx, (0, 0), tx); d = ImageDraw.Draw(im)
    if sub:
        ts = H * .085; fs = fonte(ts, 700)
        while d.textlength(sub, font=fs) > W * .8: ts *= .96; fs = fonte(ts, 700)
        lw = d.textlength(sub, font=fs); ys = H * .90; d.rounded_rectangle((W / 2 - lw / 2 - ts * .6, ys - ts * .72, W / 2 + lw / 2 + ts * .6, ys + ts * .72), ts * .7, fill=faixa or cor); d.text((W / 2, ys), sub, font=fs, fill=corsub or fundo, anchor='mm')
    return fecha(im, w, h)

def bolhas(c, n=26, semente=2, de=.45):
    def f(d, w, h):
        r = np.random.default_rng(semente)
        for _ in range(n): q = r.uniform(.02, .09) * h; x, y = r.uniform(0, w), r.uniform(de * h, h); d.ellipse((x - q, y - q, x + q, y + q), outline=c, width=max(2, int(h * .012))); d.arc((x - q * .6, y - q * .6, x + q * .6, y + q * .6), 200, 260, fill=c, width=max(2, int(h * .01)))
    return f
def onda(c, y0=.55, a=.06, extra=None):
    def f(d, w, h):
        d.polygon([(x, h * (y0 + a * math.sin(x / w * 7))) for x in range(0, w + 8, 8)] + [(w, h), (0, h)], fill=c)
        if extra: extra(d, w, h)
    return f
def raios(c, cy=.62, extra=None, n=12):
    def f(d, w, h):
        R = max(w, h) * 1.5
        for a in range(n): d.pieslice((w * .5 - R, h * cy - R, w * .5 + R, h * cy + R), a * 360 / n, a * 360 / n + 180 / n, fill=c)
        if extra: extra(d, w, h)
    return f
def el(d, x, y, rx, ry, c, **k): d.ellipse((x - rx, y - ry, x + rx, y + ry), fill=c, **k)

def a_sol(d, w, h): el(d, w * .5, h * .70, h * .13, h * .13, '#ffb21a'); el(d, w * .46, h * .69, h * .012, h * .018, '#7a1220'); el(d, w * .54, h * .69, h * .012, h * .018, '#7a1220'); d.arc((w * .43, h * .68, w * .57, h * .77), 20, 160, fill='#7a1220', width=int(h * .012))
def a_jacare(d, w, h):
    x, y, s = w * .5, h * .60, h * .15; g = '#6fd13f'; d.rounded_rectangle((x - s * 1.15, y - s * .1, x + s * 1.15, y + s * .75), s * .4, fill=g); d.rounded_rectangle((x - s * .8, y - s * .75, x + s * .8, y + s * .5), s * .5, fill=g)
    for q in (-1, 1): el(d, x + q * s * .42, y - s * .5, s * .34, s * .34, '#17171d'); el(d, x + q * s * .42, y - s * .5, s * .27, s * .27, '#8fe6ff'); d.line((x + q * s * .5, y - s * .66, x + q * s * .32, y - s * .34), fill='#ffffff', width=int(s * .07))
    d.line((x - s * .15, y - s * .5, x + s * .15, y - s * .5), fill='#17171d', width=int(s * .1)); d.line((x - s * .95, y + s * .3, x + s * .95, y + s * .3), fill='#2f7a1c', width=int(s * .09))
    for i in range(7): q = x - s * .82 + i * s * .27; d.polygon([(q, y + s * .3), (q + s * .17, y + s * .3), (q + s * .085, y + s * .52)], fill='#ffffff')
    for i in range(3): d.polygon([(x + s * (1.2 + i * .28), y - s * .2), (x + s * (1.55 + i * .28), y - s * .35), (x + s * (1.4 + i * .28), y + s * .15)], fill='#ffcf3a')
def a_vaca(d, w, h):
    x, y, s = w * .5, h * .62, h * .10; [el(d, x + q * s * 1.15, y - s * .55, s * .42, s * .24, '#ffffff') for q in (-1, 1)]; el(d, x, y, s * .95, s * 1.05, '#ffffff'); el(d, x - s * .5, y - s * .35, s * .45, s * .5, '#3a2a22'); el(d, x, y + s * .55, s * .8, s * .5, '#ffb7c4'); [el(d, x + q * s * .4, y - s * .2, s * .12, s * .16, '#17171d' if q > 0 else '#ffffff') for q in (-1, 1)]; [el(d, x + q * s * .28, y + s * .5, s * .09, s * .13, '#c46a7c') for q in (-1, 1)]
def a_laranja(d, w, h):
    x, y, s = w * .5, h * .66, h * .12; el(d, x, y, s, s, '#ff9f2a'); el(d, x, y, s * .84, s * .84, '#ffd479'); [d.pieslice((x - s * .76, y - s * .76, x + s * .76, y + s * .76), a, a + 34, fill='#ff9f2a') for a in range(0, 360, 45)]; d.polygon([(x - s * .5, y + s * .2), (x + s * .5, y + s * .2), (x + s * .7, y + s * 1.05), (x - s * .7, y + s * 1.05)], fill='#ffffff'); d.line((x - s * .5, y + s * .2, x + s * .5, y + s * .2), fill='#3f8f5a', width=int(s * .14)); el(d, x + s * .35, y - s * 1.1, s * .34, s * .16, '#3f8f5a')
def a_panela(d, w, h):
    x, y, s = w * .5, h * .70, h * .10; el(d, x, y - s * .45, s * 1.05, s * .5, '#fffdf3'); [el(d, x + i * s * .3, y - s * (.62 + .1 * (i % 2)), s * .14, s * .09, '#e8dcb8') for i in range(-3, 4)]; d.rounded_rectangle((x - s * 1.2, y - s * .4, x + s * 1.2, y + s * .7), s * .35, fill='#d8232a'); d.rectangle((x - s * 1.55, y - s * .22, x + s * 1.55, y), fill='#a5151b')
def a_mordida(d, w, h): el(d, w * .97, h * .06, h * .30, h * .30, '#fff3d0'); [el(d, w * .97 - h * .30 * math.cos(a), h * .06 + h * .30 * math.sin(a), h * .09, h * .09, '#fff3d0') for a in np.linspace(0, 1.6, 5)]; el(d, w * .12, h * .72, h * .2, h * .2, '#8a4a1c'); [el(d, w * .12 + h * .11 * math.cos(a), h * .72 + h * .11 * math.sin(a), h * .022, h * .022, '#5b2412') for a in np.linspace(0, 5.5, 6)]
def a_cacau(d, w, h): x, y, s = w * .90, h * .5, h * .26; el(d, x, y, s * .62, s, '#d97a2a'); [d.arc((x - s * q, y - s, x + s * q, y + s), -90, 90, fill='#a8541a', width=5) for q in (.2, .45)]; [el(d, x + q * s * .22, y - s * .2, s * .15, s * .2, '#fff') for q in (-1, 1)]; el(d, x - s * .18, y - s * .14, s * .07, s * .09, '#111'); el(d, x + s * .28, y - s * .28, s * .07, s * .09, '#111'); d.chord((x - s * .25, y + s * .1, x + s * .3, y + s * .5), 0, 180, fill='#5b1a10')
def a_bolha(d, w, h): x, y, s = w * .5, h * .66, h * .13; el(d, x, y, s, s, '#d9f6ff'); el(d, x - s * .4, y - s * .42, s * .22, s * .16, '#ffffff'); [el(d, x + q * s * .3, y - s * .05, s * .09, s * .13, '#0b3f66') for q in (-1, 1)]; d.chord((x - s * .35, y + s * .05, x + s * .35, y + s * .6), 0, 180, fill='#0b3f66'); [el(d, x + a * s, y + b * s, c * s, c * s, '#bfeeff') for a, b, c in ((1.3, -.5, .3), (-1.35, .35, .36), (1.2, .7, .2), (-1.0, -.8, .18))]
def a_cacho(d, w, h):
    x, y, s = w * .5, h * .66, h * .12
    for a in range(0, 360, 30): el(d, x + math.cos(math.radians(a)) * s * .85, y - s * .15 + math.sin(math.radians(a)) * s * .85, s * .42, s * .42, '#4a1e5c')
    el(d, x, y, s * .72, s * .85, '#f0c3a0'); [d.arc((x + q * s * .32 - s * .16, y - s * .1, x + q * s * .32 + s * .16, y + s * .16), 200, 340, fill='#4a1e5c', width=6) for q in (-1, 1)]; d.chord((x - s * .25, y + s * .15, x + s * .25, y + s * .5), 0, 180, fill='#c0304a')
def a_lasanha(d, w, h):
    x, y, s = w * .5, h * .63, h * .15; [d.polygon([(x - s * 1.3, y + i * s * .3), (x + s * 1.1, y + i * s * .3), (x + s * 1.35, y + i * s * .3 - s * .3), (x - s * 1.0, y + i * s * .3 - s * .3)], fill=c) for i, c in ((2, '#ffd27a'), (1, '#d8452a'), (0, '#ffe2a0'))]; d.rectangle((x - s * 1.3, y + s * .05, x + s * 1.1, y + s * .3), fill='#d8452a'); d.rounded_rectangle((x - s * 1.4, y - s * .1, x + s * 1.3, y + s * .14), s * .1, fill='#ff5a5f'); d.rectangle((x + s * .5, y, x + s * .85, y + s * .8), fill='#ff5a5f'); [el(d, x + q * s * .4, y + s * .42, s * .07, s * .1, '#17171d') for q in (-1, 1)]
def a_floco(d, w, h):
    for x, y, s in ((.12, .2, .07), (.88, .75, .09), (.1, .8, .05), (.9, .22, .05)):
        for a in range(0, 180, 60): c, q = math.cos(math.radians(a)) * s * h, math.sin(math.radians(a)) * s * h; d.line((w * x - c, h * y - q, w * x + c, h * y + q), fill='#bfe4ff', width=6)
def a_raio(d, w, h): x, y, s = w * .5, h * .5, h * .34; d.polygon([(x + s * .25, y - s), (x - s * .5, y + s * .15), (x - s * .02, y + s * .15), (x - s * .25, y + s), (x + s * .5, y - s * .2), (x + s * .05, y - s * .2)], fill='#5FE03A')
def a_cao(d, w, h): x, y, s = w * .5, h * .60, h * .13; [d.polygon([(x + q * s * .95, y - s * .9), (x + q * s * .2, y - s * .75), (x + q * s * .85, y + s * .1)], fill='#a8622a') for q in (-1, 1)]; el(d, x, y, s * .9, s * .92, '#d9954a'); el(d, x, y + s * .42, s * .5, s * .4, '#f6e2c0'); el(d, x, y + s * .25, s * .18, s * .13, '#2a1c16'); [el(d, x + q * s * .38, y - s * .12, s * .1, s * .13, '#2a1c16') for q in (-1, 1)]; d.chord((x - s * .2, y + s * .4, x + s * .2, y + s * .85), 0, 180, fill='#e0506a')
def a_trigo(d, w, h):
    for q in (-1, 1):
        for i in range(6): el(d, w * .5 + q * h * (.05 + .012 * i), h * (.86 - i * .055), h * .02, h * .035, '#e0a63a')
def a_feijao(d, w, h): r = np.random.default_rng(5); [el(d, w * r.uniform(.12, .88), h * r.uniform(.60, .82), h * .045, h * .03, ('#7a3b1e', '#8f4a26', '#63301a')[i % 3]) for i in range(40)]
def a_tomate(d, w, h): el(d, w * .5, h * .68, h * .15, h * .13, '#ff5a3a'); [d.polygon([(w * .5, h * .56), (w * .5 + math.cos(a) * h * .1, h * .56 + math.sin(a) * h * .04 - 4), (w * .5 + math.cos(a + .5) * h * .04, h * .56 + math.sin(a + .5) * h * .03)], fill='#3f8f3a') for a in np.linspace(0, 6.28, 7)]
def a_macarrao(d, w, h): [d.arc((w * (.1 + i * .035), h * .5, w * (.55 + i * .035), h * (.8 + .02 * (i % 3))), 0, 200 + 10 * i, fill='#ffe08a', width=7) for i in range(9)]
def a_nuvem(d, w, h): [el(d, w * .5 + a * h, h * .68 + b * h, c * h, c * h, '#ffffff') for a, b, c in ((-.12, .02, .09), (0, -.04, .12), (.13, .02, .09), (.03, .05, .1))]; [d.arc((w * .5 + q * h * .06 - 12, h * .64, w * .5 + q * h * .06 + 12, h * .68), 200, 340, fill='#5a7ab0', width=6) for q in (-1, 1)]

def rotulos(n=2048):
    """24 marcas inventadas. Cada uma em seu lugar; o de 1024 é a metade deste."""
    A = Atlas(n, n, '#c9ced0'); fila = []; p = lambda k, im: fila.append((k, im))
    def R(w, h, *a, **o): return rotulo(int(w * .86), int(h * .86), *a, **o)
    p('lata', R(500, 330, '#c9152b', 'Bolhinha', '#fff6d8', 'COLA DA VILA', OURO, '#6d0716', 8, bolhas('#ff7d6a'), ty=.26, larg=.44, corsub='#6d0716'))
    p('lata2', R(500, 330, '#0d8a4c', 'Bolhinha', '#ffffff', 'GUARANÁ', OURO, '#044226', 8, bolhas('#7fe0a0'), ty=.26, larg=.44, corsub='#044226'))
    p('lata3', R(500, 330, '#6b2fa8', 'Bolhinha', '#ffe6ff', 'UVA', OURO, '#300a5c', 8, bolhas('#b98af0'), ty=.26, larg=.44, corsub='#300a5c'))
    p('tranco', R(500, 330, '#17171D', 'TRANCO', '#5FE03A', '', None, None, -6, a_raio, ty=.36, larg=.40, hmax=.3))
    p('garrafa', R(500, 210, '#c9152b', 'Bolhona', '#fff6d8', 'COLA 2 L', OURO, '#6d0716', 6, bolhas('#ff7d6a'), ty=.18, larg=.42, corsub='#6d0716', hmax=.5)); p('garrafa2', R(500, 210, '#0d8a4c', 'Bolhona', '#ffffff', 'GUARANÁ 2 L', OURO, '#044226', 6, bolhas('#7fe0a0'), ty=.18, larg=.42, corsub='#044226', hmax=.5))
    p('suco', R(420, 330, '#F58A1F', 'Pomar|da Vó', '#ffffff', 'LARANJA', '#3f8f5a', '#9a4a08', 0, lambda d, w, h: a_laranja(d, w, h), ty=.08, larg=.44, corsub='#ffffff'))
    p('molho', R(420, 330, '#b3202a', 'Tomatá', '#fff3d0', 'MOLHO', '#fff3d0', '#5c0a10', 5, raios('#c23038', .68, a_tomate), ty=.16, larg=.44, corsub='#b3202a'))
    p('cafe', R(330, 480, '#7A1220', 'Acorda|Zé', '#FFD98A', 'TORRADO', None, '#2c0509', -6, raios('#8d1b2b', .70, a_sol), ty=.10)); p('leite', R(300, 480, '#F4F8FB', 'Bom|Bezerro', '#1A6FC4', 'INTEGRAL', '#1A6FC4', None, 0, onda('#8fcaf2', .66, .04, a_vaca), ty=.12)); p('acucar', R(330, 480, '#fdfdfb', 'Doce|Vila', '#e0508a', 'AÇÚCAR', '#e0508a', None, 0, onda('#ffd3e2', .62, .05), ty=.14)); p('feijao', R(330, 480, '#f2e6cd', 'Caldo|Bom', '#7a2a10', 'FEIJÃO', '#7a2a10', None, 0, a_feijao, ty=.12)); p('macarrao', R(330, 480, '#1f5fae', 'Nonna|Tonta', '#ffe08a', 'ESPAGUETE', '#e0282e', '#0b2f5c', -4, a_macarrao, ty=.10, corsub='#fff')); p('racao', R(330, 480, '#e8b04a', 'Caramelo', '#ffffff', 'RAÇÃO', '#7a3a10', '#7a3a10', -5, raios('#f0c063', .6, a_cao), ty=.14, corsub='#fff'))
    p('arroz', R(380, 500, '#F7F2E4', 'Panela|Cheia', '#D8232A', 'ARROZ TIPO 1', '#1d6b3a', None, 0, onda('#e7d9a8', .64, .05, a_panela), ty=.13)); p('salgadinho', R(370, 500, '#6A2FC9', 'Crocodito', '#D8FF3E', 'SABOR QUEIJO', '#ffb400', '#2a0d5e', 9, raios('#7c45d8', .6, a_jacare), ty=.15, corsub='#2a0d5e')); p('salg2', R(370, 500, '#e0452a', 'Crocodito', '#fff3a0', 'SABOR CHURRASCO', '#ffb400', '#5c1408', 9, raios('#ec5a3c', .6, a_jacare), ty=.15, corsub='#5c1408')); p('sabao', R(360, 480, '#1FA6D9', 'Espumoso', '#ffffff', 'SABÃO EM PÓ', '#ffffff', '#0b5f88', -5, raios('#33b6e6', .66, a_bolha), ty=.14)); p('papel', R(400, 330, '#9cc4f0', 'Fofura', '#ffffff', 'PAPEL MACIO', '#3a5fa8', '#3a5fa8', 0, a_nuvem, ty=.10, corsub='#fff'))
    p('biscoito', R(500, 220, '#FFB400', 'Nhac Nhac', '#ffffff', 'RECHEADO', '#5b2412', '#5b2412', 4, onda('#ff8a00', .58, .07, a_mordida), ty=.16, larg=.62, hmax=.46, corsub='#fff')); p('bisc2', R(500, 220, '#ff6fa0', 'Nhac Nhac', '#ffffff', 'MORANGO', '#7a1038', '#7a1038', 4, onda('#ff4f86', .58, .07, a_mordida), ty=.16, larg=.62, hmax=.46, corsub='#fff')); p('chocolate', R(500, 186, '#4A1F12', 'Cacau Lelé', '#FFCF6B', 'AO LEITE', '#e5483a', None, 3, a_cacau, ty=.18, larg=.64, hmax=.46, corsub='#fff')); p('choc2', R(500, 186, '#f3e6cf', 'Cacau Lelé', '#6b2411', 'BRANCO', '#c98a3a', None, 3, a_cacau, ty=.18, larg=.64, hmax=.46, corsub='#fff'))
    p('congelado', R(460, 330, '#0B4F8A', 'Gelou!', '#ffffff', 'LASANHA', '#e0282e', '#052a4c', -4, lambda d, w, h: (a_floco(d, w, h), a_lasanha(d, w, h)), ty=.08, corsub='#fff')); p('xampu', R(300, 330, '#B24BC9', 'Cabeleira', '#ffffff', 'CACHOS', '#ffd0f4', '#5c1a6c', 0, a_cacho, ty=.12, corsub='#5c1a6c')); p('xampu2', R(300, 330, '#2aa88a', 'Cabeleira', '#ffffff', 'LISOS', '#d8fff0', '#0b5a48', 0, a_cacho, ty=.12, corsub='#0b5a48')); p('ovos', R(330, 330, '#e8d8b8', 'Titia|Cocó', '#a8481c', '12 OVOS', '#a8481c', None, 0, None, ty=.2))
    for i, (c, c2) in enumerate((('#ff5f9a', '#ffd0e0'), ('#ffb21a', '#fff0c0'), ('#6b3a1e', '#e8c49a'), ('#7ad12c', '#e8ffd0'))): p(f'picole{i}', R(110, 250, c, 'Lambe-|Lambe', '#ffffff', '', None, mistura(c, '#000000', .45), 0, onda(c2, .74, .03), ty=.16))
    # chapados e superfícies pequenas
    def sw(nome, cor, w=36, h=36): p(nome, chapado(w, h, cor, 3, 12, 9))
    for nome, cor in dict(aluminio='#d5dade', tampinha='#d8182b', tampinha2='#0d8a4c', cola='#2a0f0a', guarana='#7a4a12', laranja='#f7a12c', branco='#fdfdfb', cinza='#9aa0a6', preto='#24252b', papelovo='#b9a58c', madeira='#d9b483', roxo='#8a3aa0', verde='#2E8B62', couro='#6B4226', pano='#E4D8BE', azul='#2F6FB8', grafite='#4A4E57', coral='#E86A5A', vermelho='#D8182B', pardo='#c99a63', oleo='#f0c23a', negro='#17171d', gelo='#e6f4ff', rosa='#ff9fb0').items(): sw(nome, cor)
    # etiqueta de preço: um número por produto, em pé e deitada
    for v in (4, 5, 6, 7, 8, 9, 12, 14, 15, 18, 24):
        im, d = tela(196, 126, '#ffd92e', 2); d.rectangle((0, 0, 391, 251), outline=NEGRO, width=9); texto(d, 52, 150, 'R$', 60, NEGRO, None); texto(d, 236, 128, str(v), 210, NEGRO, 260); p(f'preco{v}', fecha(im, 196, 126))
    # casca do pão: v = altura (0 em cima), u = comprimento
    h, w = 120, 240; y, x = np.mgrid[0:h, 0:w]; t = y / h; q = np.clip(t * 1.1 + ruido(h, w, 40, 7, 3) * .22, 0, 1)[..., None]; cor = np.array(rgb('#b8651f'), float) * (1 - q) + np.array(rgb('#e3a04c'), float) * q; cor += (ruido(h, w, 8, 8, 2) * 9)[..., None]; p('casca', de_np(cor)); q = np.clip(.5 + ruido(60, 160, 14, 9, 3) * .8, 0, 1)[..., None]; p('miolo', de_np(np.array(rgb('#f7e2b4'), float) * (1 - q) + np.array(rgb('#e2b468'), float) * q))
    onde = encaixa([(im.width + 12, im.height + 12) for _, im in fila], n, n); assert onde, 'rótulos não couberam'
    for (k, im), xy in zip(fila, onde): A.poe(k, im, xy, 6)
    return A

# ───────────────────────── rua: janelas dos fregueses ─────────────────────────
G = [  # pele, cabelo, tipo de cabelo, roupa, parede, objeto
    ('#F0B792', '#c3cad6', 'boina', '#5B8FC7', '#e9c98a', 'gaiola'), ('#DFA27A', '#7A2E1E', 'curto', '#3F8F5A', '#bfe0c8', 'radio'), ('#6B3F29', '#6B3F29', 'careca', '#8A9097', '#cfd8e2', 'lampada'), ('#8A5638', '#150C09', 'black', '#E27A3A', '#f0b9a0', 'violeta'),
    ('#A9704B', '#150C09', 'curto', '#3F8F5A', '#c9e0f0', 'bola'), ('#F7CDB0', '#8D8A86', 'coque', '#B79AD6', '#e6d3ee', 'croche'), ('#6B3F29', '#8D8A86', 'palha', '#C23B3B', '#e8c79c', 'milho'), ('#8A5638', '#150C09', 'longo', '#2F5E8E', '#ffd9c0', 'cavalete'),
    ('#F7CDB0', '#e6e6e6', 'calvo', '#F2EEE6', '#d8d2b8', 'relogio'), ('#C68A62', '#2C170D', 'coque', '#9CCBB0', '#d2ecec', 'cacto'), ('#A9704B', '#150C09', 'black', '#7A4FC0', '#c8c4ec', 'violao'), ('#F0B792', '#C3CAD6', 'curto', '#7A2038', '#f0c8cc', 'gato'),
    ('#A9704B', '#2C170D', 'bone', '#2F5E8E', '#cfe0cc', 'capacete'), ('#F7CDB0', '#B5602C', 'curto', '#B5532E', '#e6dcc0', 'livros'), ('#DFA27A', '#5A3A28', 'calvo', '#F2EEE6', '#cad4dc', 'gravata'), ('#F7CDB0', '#B9791F', 'rabo', '#F07F6E', '#d9efd2', 'trofeu')]

def objeto(d, o, x, y, s):
    """em pé no parapeito: base em (x, y), altura por volta de s"""
    E = lambda a, b, r, t, c: el(d, x + a * s, y - b * s, r * s, t * s, c); Q = lambda a, b, c_, e, c, r=.05: d.rounded_rectangle((x + a * s, y - e * s, x + c_ * s, y - b * s), r * s, fill=c)
    if o == 'gaiola': [d.line((x + i * s * .13, y - s * .08, x + i * s * .13, y - s * .75), fill='#8a7440', width=5) for i in range(-3, 4)]; d.arc((x - s * .39, y - s * 1.1, x + s * .39, y - s * .4), 180, 360, fill='#8a7440', width=7); Q(-.42, 0, .42, .1, '#a8853a'); E(0, .32, .2, .2, '#3f8f3a'); E(-.12, .42, .1, .13, '#57ad4a'); E(.14, .44, .1, .13, '#57ad4a')
    elif o == 'radio': Q(-.5, 0, .5, .55, '#a8412a', .1); E(-.2, .27, .17, .17, '#3a1c14'); Q(.08, .3, .42, .44, '#f3dfae'); E(.25, .16, .07, .07, '#f3dfae'); d.line((x + s * .35, y - s * .55, x + s * .6, y - s * 1.0), fill='#c9ced0', width=6)
    elif o == 'lampada': E(0, .6, .26, .28, '#ffe28a'); Q(-.11, .2, .11, .38, '#9aa0a6'); Q(-.25, 0, .25, .2, '#5a5f68')
    elif o == 'violeta': Q(-.25, 0, .25, .3, '#b5532e'); [E(a, b, .13, .13, c) for a, b, c in ((-.22, .45, '#3f8f3a'), (.22, .45, '#3f8f3a'), (0, .5, '#57ad4a'), (-.12, .62, '#9a5ad6'), (.12, .64, '#b884ea'), (0, .74, '#9a5ad6'))]
    elif o == 'bola': E(0, .3, .3, .3, '#ffffff'); [E(a, b, .09, .09, '#2b2d33') for a, b in ((0, .32), (-.2, .45), (.2, .45), (-.14, .12), (.14, .12))]
    elif o == 'croche': [Q(-.35, i * .16, .35, i * .16 + .17, c, .02) for i, c in enumerate(('#e0508a', '#ffd27a', '#5ab0a0', '#e0508a'))]; d.arc((x - s * .25, y - s * .95, x + s * .25, y - s * .4), 180, 360, fill='#e0508a', width=9)
    elif o == 'milho': [(E(a, .4, .12, .34, '#f0c23a'), d.polygon([(x + (a - .16) * s, y), (x + (a + .16) * s, y), (x + (a - .1) * s, y - s * .55)], fill='#5a9a3a')) for a in (-.25, .05, .32)]
    elif o == 'cavalete': d.line((x - s * .4, y, x, y - s), fill='#a8743a', width=9); d.line((x + s * .4, y, x, y - s), fill='#a8743a', width=9); Q(-.33, .25, .33, .8, '#fdf6e6', .02); E(-.1, .52, .13, .13, '#ff6fa0'); E(.12, .45, .11, .11, '#2ab0c0'); E(.02, .65, .09, .09, '#f0b020')
    elif o == 'relogio': Q(-.3, 0, .3, .8, '#7a4b26', .12); E(0, .5, .2, .2, '#fdf6e6'); d.line((x, y - s * .5, x, y - s * .64), fill='#222', width=5); d.line((x, y - s * .5, x + s * .1, y - s * .5), fill='#222', width=5)
    elif o == 'cacto': Q(-.2, 0, .2, .26, '#c9653a'); Q(-.11, .22, .11, .85, '#3f8f5a', .1); Q(-.32, .45, -.18, .68, '#3f8f5a', .07); Q(-.3, .42, -.05, .52, '#3f8f5a', .05); E(0, .88, .08, .06, '#ff6fa0')
    elif o == 'violao': E(0, .25, .28, .26, '#c98a4a'); E(0, .55, .2, .18, '#c98a4a'); E(0, .38, .09, .09, '#3a2010'); Q(-.05, .5, .05, 1.15, '#5a3520', .01)
    elif o == 'gato': E(0, .28, .27, .3, '#e8923a'); E(0, .68, .2, .18, '#e8923a'); [d.polygon([(x + q * s * .18, y - s * .98), (x + q * s * .02, y - s * .82), (x + q * s * .2, y - s * .72)], fill='#e8923a') for q in (-1, 1)]; [E(q * .08, .7, .03, .04, '#1c1410') for q in (-1, 1)]; d.arc((x + s * .1, y - s * .4, x + s * .5, y + s * .02), -80, 100, fill='#e8923a', width=10); [d.line((x - s * .2, y - s * k, x + s * .2, y - s * k), fill='#c46a1c', width=5) for k in (.2, .34)]
    elif o == 'capacete': d.pieslice((x - s * .4, y - s * .75, x + s * .4, y + s * .1), 180, 360, fill='#2f6fb8'); Q(-.48, .28, .48, .38, '#24578f'); Q(-.12, .4, .12, .6, '#ffffff')
    elif o == 'livros': [Q(-.38 + (i % 2) * .05, i * .14, .36 - (i % 3) * .04, i * .14 + .14, c, .02) for i, c in enumerate(('#b5532e', '#2f6fb8', '#f0c23a', '#3f8f5a'))]; E(0, .7, .13, .13, '#e0282e')
    elif o == 'gravata': Q(-.35, 0, .35, .5, '#8b5a2b', .06); Q(-.12, .5, .12, .6, '#6b4120'); Q(-.06, .22, .06, .32, '#f0c23a')
    elif o == 'trofeu': d.pieslice((x - s * .28, y - s * 1.05, x + s * .28, y - s * .35), 0, 180, fill='#f0b020'); Q(-.05, .15, .05, .45, '#d9930a'); Q(-.22, 0, .22, .16, '#5a3520'); [d.arc((x + q * s * .32 - s * .14, y - s * .78, x + q * s * .32 + s * .14, y - s * .5), 0, 360, fill='#f0b020', width=7) for q in (-1, 1)]

def interior(i, gente, w, h, k=4):
    pele, cab, tipo, roupa, par, ob = G[i]; im, d = tela(w, h, par, k); W, H = w * k, h * k; r = np.random.default_rng(i)
    y, x = np.mgrid[0:H, 0:W]; luz = np.exp(-(((x / W - .5) / .55) ** 2 + ((y / H - .18) / .55) ** 2))[..., None]; a = np.asarray(im).astype(float); im = de_np(a * (.70 + .42 * luz)); d = ImageDraw.Draw(im)
    if i % 3 == 0: [d.line((W * q, 0, W * q, H * .75), fill=mistura(par, '#ffffff', .22), width=6) for q in np.linspace(.08, .95, 8)]
    d.rectangle((0, H * .74, W, H), fill=mistura(par, '#5a3a20', .45)); d.rounded_rectangle((W * .10, H * .26, W * .34, H * .44), 5, fill=mistura(par, '#ffffff', .6), outline='#7a5a3a', width=7); d.line((W * .5, 0, W * .5, H * .1), fill='#3a2a1a', width=5); d.pieslice((W * .36, H * .04, W * .64, H * .22), 180, 360, fill='#ffe9a8'); el(d, W * .5, H * .135, W * .05, W * .05, '#fffbe0'); d.rounded_rectangle((W * .66, H * .48, W * .96, H * .76), 10, fill=mistura(roupa, '#5a3a20', .4))
    if gente:
        cx, cy, R = W * .43, H * .53, W * .165; d.rounded_rectangle((cx - R * 1.5, cy + R * 1.0, cx + R * 1.5, H * .97), int(R * .7), fill=roupa); d.rectangle((cx - R * .32, cy + R * .7, cx + R * .32, cy + R * 1.2), fill=mistura(pele, '#000000', .12))
        if tipo == 'black': el(d, cx, cy - R * .35, R * 1.55, R * 1.4, cab)
        if tipo == 'longo': d.rounded_rectangle((cx - R * 1.15, cy - R * .6, cx + R * 1.15, cy + R * 1.9), int(R * .4), fill=cab); [d.rectangle((cx + q * R * 1.0 - R * .15, cy + R * 1.5, cx + q * R * 1.0 + R * .15, cy + R * 1.9), fill='#2ab0b0') for q in (-1, 1)]
        if tipo == 'coque': el(d, cx, cy - R * 1.3, R * .5, R * .45, cab)
        if tipo == 'rabo': el(d, cx + R * 1.0, cy + R * .4, R * .32, R * .9, cab)
        cara(d, cx, cy, R, pele, cab if tipo not in ('careca', 'calvo') else pele, 1, None, tipo not in ('careca', 'calvo'))
        if tipo == 'calvo': [el(d, cx + q * R * .92, cy - R * .05, R * .22, R * .38, cab) for q in (-1, 1)]
        if tipo == 'boina': el(d, cx, cy - R * .85, R * 1.15, R * .42, '#6b7a5a'); d.rounded_rectangle((cx - R * .5, cy + R * .3, cx + R * .5, cy + R * .46), 8, fill='#f2f2f2')
        if tipo == 'palha': el(d, cx, cy - R * .72, R * 1.7, R * .26, '#e0b860'); el(d, cx, cy - R * 1.0, R * .85, R * .5, '#eac878')
        if tipo == 'bone': d.pieslice((cx - R * 1.02, cy - R * 1.25, cx + R * 1.02, cy + R * .55), 180, 360, fill='#24578f')
        objeto(d, ob, W * .80, H * .975, W * .28)
    else: objeto(d, ob, W * .56, H * .975, W * .42)
    return fecha(im, w, h)

def porta_predio(w, h, cor, k=3):
    im, d = tela(w, h, cor, k); W, H = w * k, h * k; e = mistura(cor, '#000000', .3); [d.rounded_rectangle((W * x, H * y, W * (x + .34), H * (y + q)), 8, outline=e, width=8) for x in (.12, .54) for y, q in ((.40, .22), (.68, .24))]; d.rectangle((W * .12, H * .08, W * .88, H * .33), fill='#ffe2a0'); [d.line((W * x, H * .08, W * x, H * .33), fill=e, width=8) for x in (.31, .5, .69)]; el(d, W * .85, H * .56, W * .045, W * .045, '#e0b040'); return fecha(im, w, h)

def telhas(w, h):
    y, x = np.mgrid[0:h, 0:w]; a = np.array(rgb('#b4552f'), float) + (np.sin(x * 2 * math.pi / 16) * 26 - ((y % 20) < 3) * 34 + ruido(h, w, 14, 3, 3) * 22)[..., None]; return de_np(a)
def tijolo(w, h):
    a = np.array(rgb('#b96a48'), float) + (ruido(h, w, 6, 13, 3) * 16)[..., None] * np.ones((h, w, 3)); r = np.random.default_rng(1)
    for l in range(h // 12 + 1):
        for c in range(w // 28 + 2): x0 = c * 28 - (l % 2) * 14; a[l * 12:l * 12 + 12, max(0, x0):max(0, x0 + 28)] += r.uniform(-16, 16)
        a[l * 12:l * 12 + 2] = (176, 160, 142)
        for c in range(w // 28 + 2): x0 = c * 28 - (l % 2) * 14; a[l * 12:l * 12 + 12, max(0, x0):max(0, x0 + 2)] = (176, 160, 142)
    return de_np(a)

def lousa(w, h, k=4):
    im, d = tela(w, h, '#24332c', k); W, H = w * k, h * k; d.rectangle((0, 0, W - 1, H - 1), outline='#a8743a', width=int(W * .05)); texto(d, W / 2, H * .18, 'HOJE TEM', H * .13, '#fdf6e6', W * .72, 700); texto(d, W / 2, H * .36, 'PÃO QUENTE', H * .16, '#ffd27a', W * .8); [el(d, W * (.32 + .18 * i), H * .56, W * .10, H * .05, '#e8a24a') for i in range(3)]; texto(d, W / 2, H * .73, 'e abraço', H * .11, '#ffb7cf', W * .7, 600); texto(d, W / 2, H * .86, '(da Rachel)', H * .09, '#fdf6e6', W * .7, 600); return fecha(im, w, h)

def atlas_rua(n=1024):
    A = Atlas(n, n, '#a08a78'); w, h = 90, 150
    for i in range(16): A.poe(f'jn{i + 1}', interior(i, False, w, h), ((i % 8) * 96, (i // 8) * 156))
    for i in range(16): A.poe(f'jp{i + 1}', interior(i, True, w, h), ((i % 8) * 96, 312 + (i // 8) * 156))
    # faixa da direita
    x = 768; A.poe('cortina', de_np(np.array([240, 232, 214.])[None, None] * (.86 + .14 * np.sin(np.arange(84) * 2 * math.pi / 14))[None, :, None] * np.ones((150, 1, 1))), (x, 0)); A.poe('reboco', reboco(154), (x + 92, 0)); A.poe('telha', telhas(246, 120), (x, 162)); A.poe('tijolo', tijolo(246, 120), (x, 290)); A.poe('porta_a', porta_predio(76, 170, '#2f6f62'), (x, 420)); A.poe('porta_b', porta_predio(76, 170, '#8a3a2a'), (x + 84, 420)); A.poe('branco', Image.new('RGB', (16, 16), '#fff'), (x + 170, 420)); A.poe('madeira', veio(70, 140, '#ffffff'), (x + 170, 446))
    A.x, A.y, A.alto = 0, 630, 0; p = A.poe
    p('lousa', lousa(110, 150)); p('caderneta', placa(90, 120, 'Freguesia', '#a00f1f', '#ffe9b8')); p('plaq', placa(150, 100, '', '#fff3d6', '#8a5a2a')); p('bar', placa(246, 60, 'BAR DO ZECA', '#f3e6c8', '#0E7A5F')); p('salao', placa(246, 60, 'SALÃO DA DALVA', '#ffd3e2', '#a01850')); p('ruaplaca', placa(150, 44, 'RUA DA VILA', '#24578f', '#ffffff')); p('festa', placa(250, 58, 'FESTA DA VILA', '#c23b8a', '#fff3a0')); p('pastel', placa(180, 52, 'PASTEL', '#fff3d6', '#d8182b')); p('milho', placa(180, 52, 'MILHO', '#fff3d6', '#0E7A5F')); p('chita', chita(180, 90)); p('engradado', grade_engradado(122, 74)); p('grade', chapado(40, 40, '#ffffff', 8, 10, 2)); p('folha', folhagem(120, 120)); p('faixa', chapado(60, 60, '#ffffff', 20, 6, 2)); p('muro', chapado(120, 120, '#ffffff', 14, 40, 6))
    return A
def chita(w, h):
    im, d = tela(w, h, '#d8284a', 3); r = np.random.default_rng(3)
    for _ in range(26):
        x, y, s = r.uniform(0, w * 3), r.uniform(0, h * 3), r.uniform(14, 34); c = ('#ffd23a', '#ff9fc4', '#ffffff', '#3ab0c8')[r.integers(0, 4)]; el(d, x + s, y + s * .6, s * .8, s * .35, '#2f8f4a'); [el(d, x + math.cos(a) * s * .6, y + math.sin(a) * s * .6, s * .42, s * .42, c) for a in np.linspace(0, 6.28, 7)[:6]]; el(d, x, y, s * .35, s * .35, '#ff8a1a')
    return fecha(im, w, h)
def folhagem(w, h):
    im, d = tela(w, h, '#35682f', 3); r = np.random.default_rng(3)
    for i in range(260): x, y, s = r.uniform(0, w * 3), r.uniform(0, h * 3), r.uniform(9, 20); el(d, x, y, s, s * .55, ('#4d8f3c', '#62a84a', '#3c7834', '#7fbf58')[i % 4])
    return fecha(im, w, h)

def tudo():
    os.makedirs(OBRA, exist_ok=True); R = {}
    for nome, im in dict(piso=piso(), bloco=bloco(), queimado=queimado(), reboco=reboco(), asfalto=asfalto(), calcada=calcada()).items(): im.save(f'{OBRA}tx_{nome}.png')
    for nome, A in dict(moveis=atlas_moveis(), rotulos=rotulos(), rua=atlas_rua()).items(): A.im.save(f'{OBRA}tx_{nome}.png'); R[nome] = A.r
    json.dump(R, open(OBRA + 'atlas.json', 'w')); return R

if __name__ == '__main__': tudo(); print('texturas prontas')
