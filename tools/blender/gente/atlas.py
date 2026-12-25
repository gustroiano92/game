"""Atlas unico de gente, 1024 x 1024, pintado por codigo: python atlas.py -> /opt/estudio/obra/gente/atlas.png.
As celulas multiplicam a cor do ponto; so olho e bordado trazem cor propria. O mesmo mapa vale para elenco e clientes."""
import os
import sys

import numpy as np

T = 1024
CEL = {                                                      # x0, y0, x1, y1 em pixels
    'branco': (0, 0, 16, 16), 'cabelo': (0, 32, 256, 288), 'cacho': (0, 288, 128, 416), 'tranca': (128, 288, 256, 416), 'jeans_perna': (0, 416, 256, 928),
    'jeans_quadril': (256, 0, 512, 256), 'malha': (256, 256, 512, 512), 'avental': (256, 512, 512, 768), 'logo': (256, 768, 512, 896), 'social': (256, 896, 512, 1024),
    'listra': (512, 256, 768, 512), 'xadrez': (768, 256, 1024, 512), 'floral': (512, 512, 768, 768), 'croche': (768, 512, 896, 640), 'boina': (896, 512, 1024, 640),
    'tinta': (768, 640, 1024, 896), 'macacao': (512, 768, 768, 1024), 'cracha': (768, 896, 896, 1024), 'folha': (896, 896, 1024, 1024), 'crespo': (128, 0, 256, 32),
}
OLHOS = ['#4A2C18', '#5C4A2C', '#3A1D10', '#5A3116', '#24140C', '#6E4A22', '#4C6A4A', '#4E6E86']
for _i in range(8):
    CEL['olho%d' % _i] = (512 + 128 * (_i % 4), 128 * (_i // 4), 640 + 128 * (_i % 4), 128 + 128 * (_i // 4))


def em(cel, u, v, folga=2.5):
    """u, v em 0..1 dentro da celula (v desce) -> uv do atlas"""
    x0, y0, x1, y1 = CEL[cel]
    return np.stack([(x0 + folga + np.asarray(u) * (x1 - x0 - 2 * folga)) / T, (y0 + folga + np.asarray(v) * (y1 - y0 - 2 * folga)) / T], -1)


def pinta():
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    r = np.random.default_rng(11)
    im = np.ones((T, T, 3), 'f')
    ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
    hx = lambda h: np.array([int(h.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)])
    def poe(c, a):
        x0, y0, x1, y1 = CEL[c]
        im[y0:y1, x0:x1] = a if a.ndim == 3 else a[..., None]
    def grade(c):
        x0, y0, x1, y1 = CEL[c]
        v, u = np.mgrid[0:y1 - y0, 0:x1 - x0]
        return (u + .5) / (x1 - x0), (v + .5) / (y1 - y0)
    def ruido(h, w, *oit):
        a = np.zeros((h, w))
        for k, p in oit:
            g = r.random((k[1], k[0])) if isinstance(k, tuple) else r.random((k, k))
            a += p * np.asarray(Image.fromarray((g * 255).astype('uint8')).resize((w, h), Image.BICUBIC), 'f') / 255
        return a / sum(p for _, p in oit)
    # cabelo: u ao longo (raiz a ponta), v atravessado; contraste baixo
    u, v = grade('cabelo')
    f = sum(np.interp(v[:, 0], np.linspace(0, 1, k), r.random(k)) * p for k, p in ((9, .30), (34, .40), (110, .30)))
    f = (f - f.min()) / np.ptp(f)
    onda = ruido(256, 256, ((5, 60), 1.))
    a = .74 + .22 * f[:, None] + .10 * (onda - .5)
    a *= .86 + .14 * ss(0, .22, u)
    poe('cabelo', np.clip(a, 0, 1))
    # cacho: faixas em diagonal, sulco escuro e lombo claro com fios
    u, v = grade('cacho')
    q = (v + u * 1.0) % 1
    lombo = .5 - .5 * np.cos(2 * np.pi * q)
    fio = .5 + .5 * np.sin(2 * np.pi * (v + u) * 9 + 2 * np.sin(u * 20))
    poe('cacho', np.clip(.50 + .42 * lombo ** .8 + .08 * fio, 0, 1))
    # tranca: gomos em espinha
    u, v = grade('tranca')
    q = (u * 4 + np.abs(v * 2 % 1 - .5) * 1.1) % 1
    poe('tranca', np.clip(.46 + .50 * np.sin(np.pi * q) ** .7 + .05 * np.sin(q * 60), 0, 1))
    u, v = grade('crespo')
    poe('crespo', np.clip(.6 + .4 * ruido(32, 128, ((64, 16), 1), ((24, 6), 1)), 0, 1))
    # jeans: sarja, desbotado na coxa e no joelho, costura lateral e barra
    def sarja(h, w):
        y, x = np.mgrid[0:h, 0:w]
        return .955 + .045 * np.sin((x + y * 1.0) * 2 * np.pi / 5.) + .10 * (ruido(h, w, ((60, 90), 1), ((9, 14), 1.2)) - .5)
    ponto = hx('#D9A25C')
    def costura(b, mask):
        b[:] = b * (1 - mask[..., None]) + mask[..., None] * ponto / np.maximum(hx('#7f98b8'), .3) * .95
    u, v = grade('jeans_perna')
    h, w = u.shape
    b = sarja(h, w)
    ang = (u - .5) * 2 * np.pi
    b = b * (1 + .17 * np.exp(-(ang / .8) ** 2) * (np.exp(-((v - .22) / .24) ** 2) + .8 * np.exp(-((v - .47) / .09) ** 2)))
    b = b * (1 - .10 * ss(.90, 1., v))
    for k, y in enumerate((.445, .475, .505, .54)):                         # bigodes do joelho
        b *= 1 - .07 * np.exp(-((v - y - .02 * np.cos(ang * 1.3 + k)) / .005) ** 2) * np.exp(-(ang / 1.1) ** 2)
    b = np.repeat(b[..., None], 3, 2)
    for lado in (.25, .75):
        b *= (1 - .30 * np.exp(-((u - lado) / .006) ** 2))[..., None]
        costura(b, .75 * np.exp(-((u - lado - .018) / .004) ** 2) * (np.sin(v * h * .55) > -.4))
    b *= (1 - .28 * np.exp(-((v - .945) / .0035) ** 2))[..., None]
    costura(b, .85 * np.exp(-((v - .952) / .003) ** 2) * (np.sin(u * w * .7) > -.4))
    poe('jeans_perna', np.clip(b, 0, 1))
    u, v = grade('jeans_quadril')
    h, w = u.shape
    b = sarja(h, w)
    ang = (u - .5) * 2 * np.pi
    b = np.repeat(b[..., None], 3, 2)
    b *= (1 - .32 * np.exp(-((v - .175) / .010) ** 2))[..., None]
    costura(b, .8 * np.exp(-((v - .155) / .006) ** 2) * (np.sin(u * w * .8) > -.4) + .8 * np.exp(-((v - .03) / .006) ** 2))
    for lado in (-1, 1):
        d = v - .19 - .42 * np.clip((lado * ang - .55) / .9, 0, 1) ** 1.6            # boca do bolso da frente
        m = (lado * ang > .55) & (lado * ang < 1.45)
        b *= (1 - .42 * np.exp(-(d / .012) ** 2) * m)[..., None]
        costura(b, .75 * np.exp(-((d - .035) / .008) ** 2) * m * (np.sin(u * w * .8) > -.4))
        a2 = np.pi - np.abs(ang)                                                     # bolso de tras
        m = (lado * ang > 0) & (a2 > .22) & (a2 < 1.12) & (v > .36) & (v < .90 - .10 * np.abs(a2 - .67))
        bx = np.zeros_like(u)
        bx[m] = 1
        bi = np.asarray(Image.fromarray((bx * 255).astype('uint8')).filter(ImageFilter.MinFilter(5)), 'f') / 255
        costura(b, .75 * (bx - bi))
        b *= (1 + .05 * bx)[..., None]
    b *= (1 - .35 * np.exp(-(ang / .035) ** 2) * (v > .18) * (v < .72))[..., None]
    costura(b, .7 * np.exp(-((ang - .22 * np.sqrt(np.clip(1 - ((v - .18) / .5) ** 2, 0, 1))) / .035) ** 2) * (v > .18) * (v < .70))
    for c0 in (-2.4, -1.5, -.75, .75, 1.5, 2.4):                                      # passadores
        b *= (1 + .12 * np.exp(-((ang - c0) / .05) ** 4) * (v < .19))[..., None]
    q = np.hypot(ang / .11, (v - .09) / .055) < 1
    b[q] = hx('#C9A35A') * 1.1
    poe('jeans_quadril', np.clip(b, 0, 1))
    # malha de algodao: quase lisa, com nuvem, barra pespontada
    u, v = grade('malha')
    b = .965 + .07 * (ruido(256, 256, (12, 1), (40, .6)) - .5) + .012 * np.sin(u * 256 * 1.6)
    b *= 1 - .16 * np.exp(-((v - .952) / .005) ** 2) - .10 * np.exp(-((v - .964) / .004) ** 2)
    poe('malha', np.clip(b, 0, 1))
    # brim do avental: pesponto creme rente a borda
    u, v = grade('avental')
    y, x = np.mgrid[0:256, 0:256]
    b = np.repeat((.90 + .05 * np.sin((x + y) * 2 * np.pi / 4) + .12 * (ruido(256, 256, (10, 1), (50, .7)) - .5))[..., None], 3, 2)
    poe('avental', np.clip(b, 0, 1))
    # camisa social: vista de botoes na frente (u = .5), pala e bolso
    u, v = grade('social')
    h, w = u.shape
    ang = (u - .5) * 2 * np.pi
    b = .97 + .05 * (ruido(h, w, ((12, 8), 1), ((50, 30), .5)) - .5)
    b = b * (1 - .30 * np.exp(-((ang - .13) / .016) ** 2)) * (1 - .10 * np.exp(-((ang + .13) / .016) ** 2))
    b = b * (1 - .22 * np.exp(-((v - .965) / .010) ** 2))
    m = (ang > .42) & (ang < .98) & (v > .30) & (v < .52)
    bx = Image.fromarray((m * 255).astype('uint8'))
    bd = (np.asarray(bx, 'f') - np.asarray(bx.filter(ImageFilter.MinFilter(3)), 'f')) / 255
    b = b * (1 - .30 * bd) * (1 - .18 * np.exp(-((v - .335) / .008) ** 2) * m)
    for k in range(6):
        q = np.hypot(ang / .040, (v - .10 - .155 * k) / .022)
        b = np.where(q < 1, .80 - .35 * (q < .35), b)
    poe('social', np.clip(b, 0, 1))
    # estampas: tambem multiplicam (a cor da blusa entra branca quando a estampa manda)
    u, v = grade('listra')
    k = (v * 9) % 1
    s = ss(.47, .50, k) * ss(1., .97, k)
    nuv = (.965 + .06 * (ruido(256, 256, (12, 1), (40, .5)) - .5))[..., None]
    poe('listra', np.clip((hx('#F3F1EA') * (1 - s[..., None]) + hx('#2E8B57') * s[..., None]) * nuv, 0, 1))
    u, v = grade('xadrez')
    def faixa(t, n, l):
        k = (t * n) % 1
        return ss(0, .04, k) * ss(l + .04, l, k)
    A, B = faixa(u, 12, .5), faixa(v, 9, .5)
    c = hx('#D2453C') * (1 - .45 * (A + B)[..., None] * .8) + 0
    fino = np.maximum(faixa(u + .062, 12, .05), faixa(v + .083, 9, .05))[..., None]
    c = c * (1 - .5 * fino) + .5 * fino * hx('#F2DDBE')
    poe('xadrez', np.clip(c * nuv, 0, 1))
    S = 4
    def desenho(cel, fundo, faz):
        x0, y0, x1, y1 = CEL[cel]
        i = Image.new('RGB', ((x1 - x0) * S, (y1 - y0) * S), fundo)
        faz(ImageDraw.Draw(i), i.width, i.height)
        poe(cel, np.asarray(i.resize((x1 - x0, y1 - y0), Image.LANCZOS), 'f') / 255)
    def flores(d, w, h):
        q = np.random.default_rng(3)
        for i in range(150):
            x, y, g = q.uniform(0, w), q.uniform(0, h), q.uniform(14, 34)
            for dx in (-w, 0, w):
                if q.random() < .5 and dx == 0:
                    d.ellipse((x - g * .3, y - g * .9, x + g * .3, y + g * .9), fill='#2f7a55')
                    continue
                c = ['#F6E9E0', '#EE8FA6', '#F4B8A0'][i % 3]
                for a in range(5):
                    t = a * 2 * np.pi / 5 + i
                    px, py, z = x + dx + np.cos(t) * g * .62, y + np.sin(t) * g * .62, g * .46
                    d.ellipse((px - z, py - z, px + z, py + z), fill=c)
                d.ellipse((x + dx - g * .27, y - g * .27, x + dx + g * .27, y + g * .27), fill='#B5532E')
    desenho('floral', '#4E9C74', flores)
    def croche(d, w, h):
        for i in range(6):
            for j in range(6):
                x, y, g = (i + .5) * w / 6, (j + .5) * h / 6, w / 14
                for k, c in ((1.15, '#F3E8DA'), (.85, ['#B77BC9', '#6FA8B8', '#E08A6A'][(i + j) % 3]), (.55, '#F3E8DA'), (.25, '#8A5BA0')):
                    d.rounded_rectangle((x - g * k, y - g * k, x + g * k, y + g * k), radius=g * .3, fill=c)
    desenho('croche', '#7A5A74', croche)
    u, v = grade('boina')
    c = hx('#8A8578') * (1 - .42 * faixa(u, 7, .5) - .32 * faixa(v, 7, .5))[..., None]
    f2 = np.maximum(faixa(u + .05, 7, .07), faixa(v + .05, 7, .07))[..., None]
    poe('boina', np.clip(c * (1 - .5 * f2) + .5 * f2 * hx('#A8483A'), 0, 1))
    def respingo(d, w, h):
        q = np.random.default_rng(8)
        for i in range(70):
            x, y, g = q.uniform(0, w), q.uniform(0, h), q.uniform(3, 20) * (1.6 if i % 9 == 0 else 1)
            c = ['#E8604C', '#2BA6A0', '#F3F1EA', '#E9A0B4', '#6C5BB5'][i % 5]
            d.ellipse((x - g, y - g * .8, x + g, y + g * .8), fill=c)
            if i % 4 == 0:
                d.rounded_rectangle((x - g * .3, y, x + g * .3, y + g * 3.5), radius=g * .3, fill=c)
    desenho('tinta', '#FFFFFF', respingo)
    u, v = grade('macacao')
    ang = (u - .5) * 2 * np.pi
    b = sarja(256, 256)
    b = b * (1 - .30 * np.exp(-(ang / .03) ** 2)) * (1 - .22 * np.exp(-((v - .60) / .006) ** 2) - .22 * np.exp(-((v - .66) / .006) ** 2))
    for lado in (-1, 1):
        m = (lado * ang > .35) & (lado * ang < 1.05) & (v > .24) & (v < .46)
        bx = Image.fromarray((m * 255).astype('uint8'))
        b = b * (1 - .38 * (np.asarray(bx, 'f') - np.asarray(bx.filter(ImageFilter.MinFilter(5)), 'f')) / 255) * (1 - .25 * np.exp(-((v - .29) / .008) ** 2) * m)
    poe('macacao', np.clip(b, 0, 1))
    # olhos: esclera, iris clareando embaixo, anel, pupila, dois brilhos pintados
    y, x = np.mgrid[0:512, 0:512] / 511 * 2 - 1
    rr, an = np.hypot(x, y), np.arctan2(y, x)
    for i, cor in enumerate(OLHOS):
        e = np.ones((512, 512, 3)) * hx('#F8F2EC')
        e *= (1 - .10 * ss(.60, 1., rr))[..., None] * np.array([1, .985, .975])
        ri = .60
        ir = hx(cor)
        fio = .90 + .13 * np.sin(an * 31 + np.sin(an * 7) * 2) + .07 * np.sin(an * 67)
        baixo = np.clip(y / ri, -1, 1)
        lum = (.74 + .62 * ss(-.35, .9, baixo) * (rr / ri) ** 1.2) * fio
        c = np.clip(ir * lum[..., None] * 1.55 + np.array([.10, .055, .015]) * (ss(.1, .9, baixo) * ss(.4, .8, rr / ri))[..., None], 0, 1)
        anel = ss(.80, 1.0, rr / ri)[..., None]
        c = c * (1 - anel) + hx('#1B0E09') * anel
        m = ss(ri + .012, ri - .012, rr)[..., None]
        e = e * (1 - m) + c * m
        pu = ss(.315, .285, rr)[..., None]
        e = e * (1 - pu) + hx('#0A0605') * pu
        e *= (1 - .30 * ss(-.05, -.95, y))[..., None]                               # sombra da palpebra
        for cx, cy, g in ((-.17, -.22, .125), (.19, .20, .055)):
            q = ss(g + .02, g - .02, np.hypot(x - cx, y - cy))[..., None]
            e = e * (1 - q) + q
        poe('olho%d' % i, np.asarray(Image.fromarray((np.clip(e, 0, 1) * 255).astype('uint8')).resize((128, 128), Image.LANCZOS), 'f') / 255)
    def letra(n, k):
        for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
            if os.path.exists(f):
                return ImageFont.truetype(f, k)
        return ImageFont.load_default(k)
    fundo = tuple(int(v * 255) for v in hx('#1d1d22') * .92)
    def logo(d, w, h):
        creme = '#F4E7CF'
        f1, f2 = letra(0, int(h * .46)), letra(0, int(h * .22))
        d.text((w * .5, h * .34), 'MIX', font=f1, fill=creme, anchor='mm', stroke_width=5, stroke_fill=creme)
        d.text((w * .5, h * .74), 'da Vila', font=f2, fill='#E8495A', anchor='mm', stroke_width=2, stroke_fill='#E8495A')
        d.arc((w * .14, h * .60, w * .86, h * 1.06), 200, 340, fill=creme, width=7)
    desenho('logo', fundo, logo)
    def cracha(d, w, h):
        d.rectangle((0, 0, w, h), fill='#F6F4EE')
        d.rectangle((0, 0, w, h * .26), fill='#2BA6A0')
        d.rectangle((w * .12, h * .36, w * .42, h * .76), fill='#C7D6D4')
        d.ellipse((w * .20, h * .41, w * .34, h * .56), fill='#A9704B')
        d.pieslice((w * .15, h * .56, w * .39, h * .95), 180, 360, fill='#9CCBB0')
        for i, l in enumerate((.85, .75, .82)):
            d.rectangle((w * .50, h * (.42 + .13 * i), w * l, h * (.47 + .13 * i)), fill='#8D9A9C')
    desenho('cracha', '#FFFFFF', cracha)
    u, v = grade('folha')                                                           # palha trancada
    k = np.sin(u * 128 * np.pi / 5) * np.sin(v * 128 * np.pi / 5)
    poe('folha', np.clip(.84 + .14 * np.sign(k) * np.abs(k) ** .5 + .05 * (ruido(128, 128, (30, 1)) - .5), 0, 1))
    im[:16, :16] = 1
    return Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype('uint8'))


if __name__ == '__main__':
    s = '/opt/estudio/obra/gente/atlas.png'
    os.makedirs(os.path.dirname(s), exist_ok=True)
    pinta().save(s)
    print(s)
