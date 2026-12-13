"""Ekranın en önündeki çim ve çiçek katmanı (on.webp). İki sıra alt alta: üst yarı arkadaki, alt yarı en öndeki sıra.
Kökler her sıranın alt kenarındadır; salınım gölgelendiricide yükseklikle artar."""
import numpy as np, math, random
from PIL import Image, ImageDraw, ImageFilter
W, H, K = 1600, 440, 3
rnd = random.Random(19)
def karis(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
def bez(p0, p1, p2, t): return ((1-t)**2*p0[0]+2*t*(1-t)*p1[0]+t*t*p2[0], (1-t)**2*p0[1]+2*t*(1-t)*p1[1]+t*t*p2[1])
def serit(d, p0, p1, p2, g0, g1, c0, c1, n=26, isik=None):
    on = None
    for i in range(n + 1):
        t = i / n; x, y = bez(p0, p1, p2, t); x2, y2 = bez(p0, p1, p2, min(1, t + .02)); x1, y1 = bez(p0, p1, p2, max(0, t - .02))
        u = math.hypot(x2 - x1, y2 - y1) or 1; nx, ny = -(y2 - y1) / u, (x2 - x1) / u
        g = (g0 + (g1 - g0) * t) * (1 if g1 else (1 - t ** 2.2)) / 2 + .3
        q = ((x + nx * g) * K, (y + ny * g) * K), ((x - nx * g) * K, (y - ny * g) * K), (x * K, y * K)
        if on:
            d.polygon([on[0], q[0], q[1], on[1]], fill=karis(c0, c1, t))
            if isik: d.polygon([on[0], q[0], q[2], on[2]], fill=karis(karis(c0, c1, t), isik, .35 * t + .1))   # ışık alan yan
        on = q
    return bez(p0, p1, p2, 1)
def yaprak(d, cx, cy, a, u, g, c):
    ps = [];  
    for i in range(17):
        t = i / 16 * 2 * math.pi; x, y = (math.cos(t) + 1) / 2 * u, math.sin(t) * g * (.55 + .45 * math.sin(math.pi * (math.cos(t) + 1) / 2 * .8 + .4))
        ps.append(((cx + x * math.cos(a) - y * math.sin(a)) * K, (cy + x * math.sin(a) + y * math.cos(a)) * K))
    d.polygon(ps, fill=c)
def papatya(d, x, y, r):
    bas = rnd.random()
    for kat in (0, 1):
        for i in range(13):
            a = (i + bas + kat * .5) / 13 * 2 * math.pi; u = r * rnd.uniform(.9, 1.08) * (1 if math.sin(a) < .3 else .86)
            yaprak(d, x, y, a, u, r * .17, karis((176, 192, 204), (240, 242, 236), rnd.uniform(.45, 1) if kat else rnd.uniform(0, .4)))
    for i, c in enumerate(((150, 100, 28), (196, 144, 40), (222, 178, 70))):
        q = r * (.33 - .09 * i); d.ellipse([(x-q-i)*K, (y-q*.86-i*1.2)*K, (x+q-i)*K, (y+q*.86-i*1.2)*K], fill=c)
def gelincik(d, x, y, r):
    for a, u, c in ((-2.5, 1.1, (176, 74, 56)), (-.62, 1.1, (186, 80, 60)), (-1.57, 1.16, (204, 98, 72)), (2.75, .95, (218, 116, 84)), (.4, .95, (226, 128, 94)), (1.57, .72, (236, 150, 112))):
        yaprak(d, x, y, a, r * u, r * .62, c)
    q = r * .2; d.ellipse([(x-q)*K, (y-q)*K, (x+q)*K, (y+q)*K], fill=(48, 30, 36))
def basak(d, x, y, r, renk):
    """aralıklı küçük çiçeklerden ince başak; tepesi tomurcuk"""
    for i in range(13):
        t = i / 12; g = r * (.42 - .30 * t); yy = y + (1 - t) * r * 4.6 - r * 1.6
        for yon in rnd.sample((-1, 0, 1), 3 if t < .75 else 1):
            px, py = x + yon * g + rnd.uniform(-1, 1), yy + abs(yon) * 2.5 + rnd.uniform(-1.5, 1.5); q = (3.6 - 2.0 * t) * rnd.uniform(.85, 1.15) * r / 13
            c = karis(renk, (250, 222, 226) if yon < 1 else (130, 70, 120), rnd.uniform(.05, .42))
            yaprak(d, px - q, py, rnd.uniform(-.5, .5), q * 2.3, q * .9, c)
def dugun(d, x, y, r):
    for i in range(5): a = i / 5 * 6.283 + .4; yaprak(d, x, y, a, r, r * .42, karis((206, 146, 44), (238, 198, 96), rnd.random()))
    q = r * .24; d.ellipse([(x-q)*K, (y-q)*K, (x+q)*K, (y+q)*K], fill=(190, 116, 26))

def profil(x, on):
    """kenarlarda yüksek, ortada alçak: cami ve patika hep açık kalır"""
    u = x / W; sol = math.exp(-(u / .17) ** 2); sag = math.exp(-((1 - u) / .20) ** 2)
    return (.20 + .72 * sol + .64 * sag) if on else (.26 + .60 * sol + .66 * sag)
def sira(on):
    im = Image.new('RGBA', (W * K, H * K), (60, 100, 45, 0)); d = ImageDraw.Draw(im)
    koyu, acik = ((24, 62, 34), (112, 168, 62)) if on else ((34, 82, 42), (140, 190, 78))
    bitki = []
    for _ in range(430 if on else 520):
        x = rnd.uniform(-30, W + 30); bitki.append((rnd.random(), 'ot', x, H * profil(min(W, max(0, x)), on) * rnd.uniform(.35, .86)))
    turler = ['papatya', 'basak', 'dugun', 'basak', 'papatya', 'gelincik', 'dugun']
    for i in range(26 if on else 44):
        u = rnd.random(); x = W * (u ** .8 * .30 if i % 5 < 2 else 1 - u ** .8 * .32 if i % 5 < 4 else rnd.random())
        bitki.append((rnd.uniform(.1, 1), turler[i % 7], x, H * min(.9, profil(x, on) * rnd.uniform(.5, 1.12))))
    for _, tur, x, b in sorted(bitki):
        egim = rnd.gauss(0, .16); tepe = (x + egim * b, H - b); orta = (x + egim * b * .25 + rnd.uniform(-6, 6), H - b * .55)
        t = rnd.random(); c0 = karis(koyu, (18, 46, 30), t * .6); c1 = karis(acik, (84, 140, 66) if t < .5 else (170, 200, 88), rnd.uniform(0, .7))
        if tur == 'ot': serit(d, (x, H + 4), orta, (tepe[0] + egim * b * .5, tepe[1]), rnd.uniform(6, 11) * (1.15 if on else .9), 0, c0, c1, isik=(206, 226, 132)); continue
        serit(d, (x, H + 4), orta, tepe, 4.6, 2.8, c0, karis(c1, koyu, .35), isik=(190, 214, 120))
        for _ in range(2):
            tt = rnd.uniform(.25, .6); px, py = bez((x, H), orta, tepe, tt); yon = rnd.choice((-1, 1)); serit(d, (px, py), (px + yon * 16, py - 20), (px + yon * rnd.uniform(26, 44), py - rnd.uniform(14, 40)), 7, 0, karis(c0, c1, .5), c1, 12)
        r = rnd.uniform(.85, 1.15) * (1.12 if on else .88)
        if tur == 'papatya': papatya(d, *tepe, 18 * r)
        elif tur == 'gelincik': gelincik(d, *tepe, 16 * r)
        elif tur == 'dugun': dugun(d, *tepe, 11 * r)
        else: basak(d, *tepe, 14 * r, rnd.choice(((196, 112, 150), (164, 118, 178), (208, 134, 150))))
    a = np.array(im).astype(np.float32)
    al = np.array(im.getchannel('A').filter(ImageFilter.GaussianBlur(1.1 * K if on else .45 * K))).astype(np.float32) / 255     # en öndeki sıra hafif odak dışı
    pm = a[..., :3] * a[..., 3:] / 255; pm = np.dstack([np.array(Image.fromarray(pm[..., i].astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.1 * K if on else .45 * K))) for i in range(3)]).astype(np.float32)
    yuk = np.linspace(1, 0, H * K)[:, None, None]                                                          # köklere doğru koyulaşır
    # köklerin arası dolu: altta boşluktan açık renkli zemin sızmaz
    dolgu = np.clip((np.arange(H * K) / K - (H - 95)) / 60, 0, 1)[:, None]; kalan = dolgu * (1 - al)
    pm = pm + kalan[..., None] * np.array([40, 80, 40], np.float32); al = al + kalan
    renk = np.clip(pm / np.maximum(al[..., None], .004), 0, 255) * (.52 + .48 * np.clip(yuk * 3.0, 0, 1))
    return Image.fromarray(np.dstack([renk, al * 255]).clip(0, 255).astype(np.uint8), 'RGBA').resize((W, H), Image.LANCZOS)
hepsi = Image.new('RGBA', (W, H * 2)); hepsi.paste(sira(False), (0, 0)); hepsi.paste(sira(True), (0, H))
hepsi.save('assets/sahne/on.webp', quality=86, method=6, exact=False)
