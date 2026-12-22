"""Mahalle'nin halkını çizer: her karakterin yürüyüş kareleri, namaz duruşları, oturuşları; araba, hayvanlar ve eşyalar.
Çıktı: assets/manzara/kasaba/halk.webp (atlas) ve src/sahne/halk.json (ad → [x, y, en, boy, tutunma x, tutunma y, varsa çizim büyüklüğü]).
Biçim resmin kendi biçimidir: koyu mürekkep kenar, sulu boya yüzey, soldan ışık. Yetişkin boyu BOY pikseldir."""
import cv2, numpy as np, json, sys, os
from concurrent.futures import ProcessPoolExecutor
NET = 1.                                        # öne yakın duran esnaf daha büyük çizilir ki bulanmasın
BOY, K = 92, 6                                  # son boy, çizim büyütmesi
MUR = np.array([44, 36, 42], np.float32)        # BGR
TEN = [(150, 188, 232), (138, 174, 220), (120, 156, 205)]
def egri(p, n=8):
    """noktalardan geçen kapalı yumuşak eğri"""
    p = np.array(p, float); m = len(p); t = np.linspace(0, 1, n, endpoint=False)[:, None]; y = []
    for i in range(m):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % m], p[(i + 2) % m]
        y.append(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (-a + 3 * b - 3 * c + d) * t ** 3))
    return np.concatenate(y)
class Tuval:
    def __init__(s, w=120, h=120, ox=60, oy=108):
        s.w, s.h, s.o = w, h, (ox, oy); s.im = np.zeros((h * K, w * K, 4), np.float32); s.r = np.random.default_rng(7)
        n = cv2.resize(s.r.normal(0, 1, (h // 4, w // 4)).astype(np.float32), (w * K, h * K), interpolation=cv2.INTER_CUBIC); s.doku = 1 + n * .035
    def p(s, q): return np.int32(np.round((np.array(q, float) + s.o) * K * 8))
    def koy(s, m, renk, kenar=1.05, golge=.80):
        x, y, w, h = cv2.boundingRect(m); u = 3 * K; x0, y0, x1, y1 = max(0, x - u), max(0, y - u), min(m.shape[1], x + w + u), min(m.shape[0], y + h + u); z = np.s_[y0:y1, x0:x1]; m = m[z]
        if kenar:
            q = int(kenar * K) | 1; d = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (q, q))); s._ust(d, MUR, z)
        a = m.astype(np.float32) / 255; f = np.ones(m.shape, np.float32)
        if golge < 1:                             # sağ ve alt kenar gölgede
            k = int(2.6 * K); ic = np.zeros_like(a)
            if a.shape[0] > k and a.shape[1] > k: ic[:-k, :-k] = a[k:, k:]
            f = 1 - (1 - golge) * cv2.GaussianBlur(np.clip(a - ic, 0, 1), (0, 0), K * .55)
        s._ust(m, np.array(renk, np.float32) * (f * s.doku[z])[..., None], z)
    def _ust(s, m, c, z=np.s_[:, :]):
        a = (m.astype(np.float32) / 255)[..., None]; q = s.im[z]; q[..., :3] = q[..., :3] * (1 - a) + c * a; q[..., 3:] = q[..., 3:] * (1 - a) + 255 * a
    def bos(s): return np.zeros((s.h * K, s.w * K), np.uint8)
    def leke(s, q, renk, yumusak=True, **k): m = s.bos(); cv2.fillPoly(m, [s.p(egri(q) if yumusak else q)], 255, cv2.LINE_AA, 3); s.koy(m, renk, **k)
    def elips(s, x, y, rx, ry, renk, aci=0, **k):
        t = np.linspace(0, 2 * np.pi, 40, endpoint=False); c, n = np.cos(aci), np.sin(aci); u, v = rx * np.cos(t), ry * np.sin(t); s.leke(np.stack([x + u * c - v * n, y + u * n + v * c], 1), renk, False, **k)
    def uzuv(s, noktalar, w0, w1, renk, **k):
        """incelen kol ya da bacak: eklem yerleri yuvarlak"""
        m = s.bos(); q = np.array(noktalar, float); n = len(q)
        for i in range(n - 1):
            for t in np.linspace(0, 1, 14):
                r = (w0 + (w1 - w0) * (i + t) / (n - 1)) / 2; x = q[i] * (1 - t) + q[i + 1] * t; cv2.circle(m, tuple(int(v) for v in s.p(x)), int(r * K * 8), 255, -1, cv2.LINE_AA, 3)
        s.koy(m, renk, **k)
    def cizgi(s, noktalar, kal=.9, renk=None, op=1.):
        m = s.bos(); cv2.polylines(m, [s.p(noktalar)], False, int(255 * op), max(1, int(kal * K)), cv2.LINE_AA, 3); s._ust(m, np.array(MUR if renk is None else renk, np.float32))
    def bitir(s, golge=None, olcek=1.):
        """küçültür, yere düşen gölgeyi altına ekler, boş kenarı kırpar → (resim, tutunma noktası)"""
        olcek *= NET; im = s.im.copy(); im[..., :3] *= im[..., 3:] / 255; w, h = max(1, round(s.w * olcek)), max(1, round(s.h * olcek)); im = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA); a = im[..., 3:]
        if golge:
            g = np.zeros((s.h * 2, s.w * 2), np.float32); x, y, rx, ry = golge; cv2.ellipse(g, (int((x + s.o[0]) * 2), int((y + s.o[1]) * 2)), (int(rx * 2), int(ry * 2)), 8, 0, 360, 1., -1, cv2.LINE_AA)
            g = cv2.resize(cv2.GaussianBlur(g, (0, 0), 2.4), (w, h), interpolation=cv2.INTER_AREA)[..., None] * 82; yer = np.array([92, 66, 78], np.float32); b = 1 - a / 255; im[..., :3] += yer * g / 255 * b; im[..., 3:] = a + g * b; a = im[..., 3:]
        im[..., :3] = np.where(a > 0, im[..., :3] / np.maximum(a, 1e-3) * 255, 0); im = im.clip(0, 255).astype(np.uint8); ys, xs = np.nonzero(im[..., 3] > 3); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        return im[y0:y1, x0:x1], (s.o[0] * olcek - x0, s.o[1] * olcek - y0)
B = lambda r, g, b: (b, g, r)
# —— karakterler: tur e(rkek) k(adın) c(ocuk); u: üst, a: alt, sac, takke/ortu, ek: elde ya da sırtta taşınan
HALK = {
    'e1': dict(tur='e', u=B(112, 86, 66), a=B(74, 70, 74), sac=B(58, 44, 40), takke=B(236, 230, 218)), 'e2': dict(tur='e', u=B(88, 110, 142), a=B(92, 78, 66), sac=B(48, 38, 38), takke=B(238, 234, 224), sakal=B(70, 56, 50)),
    'e3': dict(tur='e', u=B(118, 128, 92), a=B(78, 74, 70), sac=B(120, 112, 108), takke=B(96, 118, 96), sakal=B(196, 190, 182)), 'e4': dict(tur='e', u=B(190, 198, 206), a=B(70, 74, 88), sac=B(52, 40, 38)),
    'e5': dict(tur='e', u=B(176, 102, 62), a=B(82, 76, 78), sac=B(74, 52, 42), takke=B(228, 220, 206)), 'e6': dict(tur='e', u=B(94, 138, 134), a=B(66, 78, 104), sac=B(50, 38, 36)),
    'e7': dict(tur='e', u=B(134, 106, 84), a=B(96, 90, 84), sac=B(204, 200, 196), takke=B(240, 236, 228), sakal=B(222, 218, 212)), 'e8': dict(tur='e', u=B(140, 168, 196), a=B(84, 80, 86), sac=B(46, 36, 34), takke=B(232, 226, 214)),
    'e9': dict(tur='e', u=B(198, 156, 78), a=B(76, 84, 106), sac=B(60, 44, 38)), 'e10': dict(tur='e', u=B(92, 92, 104), a=B(64, 62, 68), sac=B(88, 78, 74), takke=B(236, 230, 220), sakal=B(110, 98, 92)),
    'imam': dict(tur='e', u=B(108, 84, 66), a=B(108, 84, 66), sac=B(180, 176, 172), takke=B(246, 242, 234), sakal=B(214, 210, 204), cubbe=1),
    'k1': dict(tur='k', u=B(112, 80, 92), a=B(94, 66, 80), ortu=B(192, 128, 136)), 'k2': dict(tur='k', u=B(96, 122, 150), a=B(88, 108, 132), ortu=B(170, 200, 214)), 'k3': dict(tur='k', u=B(150, 116, 88), a=B(128, 100, 80), ortu=B(222, 178, 150)),
    'k4': dict(tur='k', u=B(108, 132, 104), a=B(94, 112, 92), ortu=B(214, 206, 186)), 'k5': dict(tur='k', u=B(76, 74, 98), a=B(70, 68, 90), ortu=B(120, 116, 168)), 'k6': dict(tur='k', u=B(168, 116, 128), a=B(96, 84, 92), ortu=B(238, 232, 226)),
    'nine': dict(tur='k', u=B(132, 92, 110), a=B(98, 82, 76), ortu=B(236, 230, 222), egik=1, baston=1),
    'c1': dict(tur='c', u=B(222, 138, 64), a=B(82, 104, 142), sac=B(86, 56, 42), kisa=1), 'c2': dict(tur='c', u=B(214, 180, 82), a=B(90, 122, 168), sac=B(74, 48, 38), kisa=1), 'c3': dict(tur='c', u=B(200, 82, 68), a=B(80, 88, 112), sac=B(56, 40, 36), takke=B(236, 230, 220)),
    'c4': dict(tur='c', u=B(226, 150, 150), a=B(170, 92, 104), sac=B(96, 60, 44), etek=1), 'c5': dict(tur='c', u=B(110, 156, 170), a=B(84, 82, 96), sac=B(62, 44, 40), canta=B(196, 92, 66)),
    'simitci': dict(tur='e', u=B(214, 206, 190), a=B(84, 92, 116), sac=B(70, 52, 46), takke=B(170, 76, 62), tepsi=1), 'bekci': dict(tur='e', u=B(62, 72, 104), a=B(52, 58, 82), sac=B(60, 50, 48), takke=B(48, 56, 84), kasket=1),
    'copcu': dict(tur='e', u=B(232, 134, 62), a=B(72, 124, 108), sac=B(60, 46, 42), takke=B(84, 142, 104), kasket=1, yelek=1), 'satici': dict(tur='k', u=B(222, 206, 176), a=B(92, 86, 88), ortu=B(188, 176, 168), onluk=B(116, 142, 160)),
    'manav': dict(tur='e', u=B(150, 74, 66), a=B(78, 78, 90), sac=B(66, 56, 54), onluk=B(214, 204, 182), sakal=B(96, 82, 76)), 'hattat': dict(tur='e', u=B(226, 222, 212), a=B(90, 82, 80), sac=B(120, 114, 112), takke=B(112, 122, 124), sakal=B(86, 78, 76), yelek=2),
    'baston': dict(tur='k', u=B(150, 190, 216), a=B(140, 98, 88), sac=B(74, 48, 42), pantolon=1, beyaz=1),
}
R = lambda x, y, a: (x * np.cos(a) - y * np.sin(a), x * np.sin(a) + y * np.cos(a))
kis = lambda c, f: tuple(v * f for v in c)
def bas(t, k, x, y, on, s=1., egim=0.):
    """on: yüzü bize dönük (sağa bakar); değilse ensesi görünür"""
    ten = TEN[k.get('ten', 0)]; sac = k.get('sac', B(70, 50, 44)); e = lambda a, b: (x + R(a * s, b * s, egim)[0], y + R(a * s, b * s, egim)[1])
    if 'ortu' in k:
        o = k['ortu']
        if on:
            t.leke([e(-7.5, 3), e(-7.8, -5), e(-3, -10.4), e(4, -9.8), e(7.6, -4), e(7, 4), e(3, 9.5), e(-4, 9.5)], o); q = e(2.4, -.6); t.elips(*q, 4.7 * s, 5.6 * s, ten, golge=.9, kenar=.7)
            for a in (1.2, 4.4): t.elips(*e(a, -.7), .62 * s, .85 * s, MUR, kenar=0, golge=1)
            t.cizgi([e(2.2, 2.4), e(3.2, 2.8), e(4.2, 2.3)], .5, op=.8)
        else: t.leke([e(-7.8, 6), e(-7.8, -4), e(-3, -10.2), e(4, -9.8), e(7.4, -4), e(6.8, 3), e(4, 11), e(-3, 14), e(-7, 11)], o); t.cizgi([e(-3, -4), e(-3.6, 4), e(-1.5, 11)], .5, op=.45)
        return
    if on:
        t.elips(*e(-3.5, 1), 1.9 * s, 2.4 * s, ten, kenar=.8); t.elips(*e(0, 0), 7.1 * s, 8 * s, ten, golge=.88); q = k.get('sakal')
        if q: t.leke([e(-5.4, 1.5), e(-1, 2.6), e(3, 2.2), e(6.6, 1.2), e(5.6, 7), e(1.8, 10), e(-3, 7.6)], q, kenar=.6); t.cizgi([e(1.6, 4), e(3.6, 3.8)], .5, op=.7)
        for a in (1.1, 4.7): t.elips(*e(a, -.4), .68 * s, .95 * s, MUR, kenar=0, golge=1)
        if k.get('beyaz'): t.elips(*e(1, -.4), 2 * s, 1.7 * s, B(40, 40, 50), kenar=.4); t.elips(*e(5, -.4), 1.8 * s, 1.7 * s, B(40, 40, 50), kenar=.4)
        if not q: t.cizgi([e(1.8, 3.8), e(3, 4.3), e(4.4, 3.7)], .55, op=.8)
        t.leke([e(-7.6, 1.5), e(-7.8, -5), e(-3, -9.6), e(3.5, -9.2), e(7.4, -4.6), e(5.5, -4.6), e(1, -5.4), e(-3.4, -4), e(-5, 1)], sac)
    else:
        t.elips(*e(5.4, 1), 1.7 * s, 2.3 * s, ten, kenar=.8); t.elips(*e(0, 0), 7.1 * s, 8 * s, ten); t.leke([e(-7.4, 2.5), e(-7.6, -5), e(-3, -9.4), e(3.5, -9.2), e(6.9, -4.4), e(5.4, 1.5), e(3, 5.4), e(-3, 5.6)], sac)
    if k.get('etek') or k.get('beyaz'): t.leke([e(-6.5, -4), e(-9.8, 0), e(-9.4, 8), e(-6.4, 9), e(-5, 2)], sac)
    if 'takke' in k:
        c = k['takke']
        if k.get('kasket'): t.leke([e(-7.8, -3.4), e(-6.4, -9.4), e(0, -11.4), e(6, -9.6), e(7.6, -4.6), e(0, -4)], c, False); t.leke([e(1, -4.6), e(7, -5.2), e(11.2, -3), e(6, -2.6)] if on else [e(6, -5), e(9.4, -3.8), e(6.6, -3)], kis(c, .8), False)
        else: t.leke([e(-7.5, -3.8), e(-6.4, -9), e(-1, -11.2), e(4.8, -9.8), e(7.3, -4.8), e(0, -5)], c)
def govde(t, k, x, y, on, s, egim=0., boy=33., gen=1.):
    """omuzdan kalçaya gövde; (x, y) kalça ortası → omuz ortası"""
    e = lambda a, b: (x + R(a * s * gen, b * s, egim)[0], y + R(a * s * gen, b * s, egim)[1]); u = k['u']
    if k.get('cubbe'): t.leke([e(-8, -boy + 1), e(-3, -boy - 2.4), e(4, -boy - 2.4), e(8.6, -boy + 1), e(9.4, -12), e(11.4, 30), e(-10.4, 30), e(-9.4, -12)], u)
    else: t.leke([e(-8.4, -boy + 2), e(-3.4, -boy - 2.2), e(4, -boy - 2.2), e(8.8, -boy + 2), e(8.8, -14), e(9, 3.2), e(-8.4, 3.2), e(-8.8, -14)], u)
    if on and k['tur'] == 'e' and not k.get('onluk'): t.cizgi([e(2.6, -boy - 1), e(3.2, 2.6)], .55, op=.6)
    if on and k.get('cubbe'): t.leke([e(1, -boy - 1), e(4.6, -boy - 1), e(4.6, 0), e(2, 0)], B(236, 232, 222), False, kenar=.6)
    if k.get('yelek') == 1: t.leke([e(-8.6, -14), e(8.8, -14), e(8.8, -10), e(-8.6, -10)], B(240, 232, 170), False, kenar=.4)
    if k.get('yelek') == 2: t.leke([e(-7, -boy + 1), e(-1, -boy - 1), e(1, 2), e(-8, 2)], B(134, 102, 76), False, kenar=.7); t.leke([e(4, -boy - 1), e(8, -boy + 2), e(8.6, 2), e(4.6, 2)], B(134, 102, 76), False, kenar=.7)
    if k.get('onluk') and on: t.leke([e(-3.4, -boy + 7), e(7, -boy + 7), e(8.6, -8), e(9.4, 20), e(-6, 20), e(-5.6, -8)], k['onluk'], False)
    return e(-6.6, -boy + 4.4), e(7.2, -boy + 4.4), e(.6, -boy - 9.6)
def ayakta(ad, on, faz=None, poz='yuru'):
    """yürüyen (faz 0..1) ya da duran kişi. poz: yuru, kiyam, el (elini uzatır), supur"""
    k = HALK[ad]; t = Tuval(); c = k['tur'] == 'c'; s = 1.; bacak = 38. if not c else 31.; y = lambda v: v; f = 0 if faz is None else faz * 2 * np.pi; yur = faz is not None; g = .34 if yur else 0.
    kalca = -bacak - 1.6 + (abs(np.sin(f)) * 1.5 if yur else 0); yon = 1 if on else -1; esneme = k.get('egik', 0) * .30 + (.03 if yur else 0); ten = TEN[0]
    def bacak_(p, kx):
        a = g * np.sin(p); bk = max(0, np.cos(p)) * .62 if yur else 0           # öne atarken diz kırılır
        l1 = bacak * .5; dx, dy = kx + np.sin(a + bk * .55) * l1, kalca + np.cos(a + bk * .55) * l1; ax, ay = dx + np.sin(a - bk * .55) * l1, dy + np.cos(a - bk * .55) * l1; ay = min(ay, -1.4) + np.sin(a) * bacak * .13 * yon; return (kx, kalca), (dx, dy), (ax, ay)
    uzun = k['tur'] == 'k' and not k.get('pantolon'); ren = k['a']; ayk = B(74, 56, 50)
    for p, kx in ((f + np.pi, 1.2 if yur else 2.9), (f, -1.2 if yur else -2.9)):
        h, d, a = bacak_(p, kx)
        t.leke([(a[0] - 3, a[1] - 1.4), (a[0] + 1, a[1] - 2.6), (a[0] + 6, a[1] + .4 * yon), (a[0] + 6, a[1] + 1.9), (a[0] - 3, a[1] + 1.8)], ayk)
        if uzun: continue
        if k.get('kisa') or k.get('etek'): t.uzuv([d, a], 5, 4, ten); t.uzuv([h, ((h[0] + d[0]) / 2, (h[1] + d[1]) / 2 + 2)], 8, 7, ren) if k.get('kisa') else None
        elif not k.get('cubbe'): t.uzuv([h, d, a], 8.4 if not c else 7.6, 6.2, ren)
    if k.get('etek'): q = np.sin(f) * 1.6; t.leke([(-6, kalca - 6), (6.6, kalca - 6), (9.4 + q, kalca + 12), (-9 + q, kalca + 12)], ren, False)
    if uzun: q = np.sin(f) * 2.; t.leke([(-7.4, kalca - 8), (7.6, kalca - 8), (9.6, kalca + 14), (10.6 + abs(q) + q * .4, -4.6), (0 + q, -3.2), (-10 - abs(q) + q * .4, -4.6), (-9.2, kalca + 14)], ren)
    sal = np.sin(f) * .52 if yur else 0.; en = .92 if k['tur'] != 'e' else 1.
    omuz_boy = 31. if not c else 23.; uk = k['u']
    def kol(om, aci, dirsek, w=6.2):
        a, b = (11.5, 11) if not c else (8.6, 8.4); dx, dy = om[0] + np.sin(aci) * a, om[1] + np.cos(aci) * a; ex, ey = dx + np.sin(aci + dirsek) * b, dy + np.cos(aci + dirsek) * b; t.uzuv([om, (dx, dy), (ex, ey)], w, w * .78, uk); t.elips(ex + np.sin(aci + dirsek) * 1.8, ey + np.cos(aci + dirsek) * 1.8, 2.3, 2.5, ten, kenar=.8); return ex, ey
    e = lambda a, b: (R(a, b, esneme)[0], kalca + R(a, b, esneme)[1]); arka, onu = e(6.6 * en, -omuz_boy + 4.6), e(-6.6 * en, -omuz_boy + 4.6)
    if k.get('canta') and on: t.leke([e(-12, -omuz_boy + 4), e(-5, -omuz_boy + 3), e(-5, -4), e(-12, -4)], k['canta'])
    if poz == 'kiyam': pass
    elif poz in ('el', 'el2'): kol(arka, .75 if poz == 'el' else 1., .75)
    elif poz == 'supur': kol(arka, 1.0, .1)
    else: q = kol(arka, -sal + esneme, .30)
    if k.get('baston') or k.get('beyaz'):
        q = kol(arka, .55, .5); beyaz = k.get('beyaz'); ux = q[0] + (17 if beyaz else 2.5) + np.sin(f) * 2.2; t.cizgi([(q[0] + 1, q[1] - 2), (ux, 0)], 1.9, op=1.); t.cizgi([(q[0] + 1, q[1] - 2), (ux, 0)], .9, B(240, 240, 238) if beyaz else B(120, 84, 60))
    omz = govde(t, k, 0, kalca, on, 1., esneme, omuz_boy, en)
    if k.get('canta') and not on: t.leke([e(-6.4, -omuz_boy + 3), e(5.4, -omuz_boy + 3), e(6, -5), e(-6.8, -5)], k['canta']); t.cizgi([e(-5.4, -12), e(5, -12)], .6, op=.6)
    bs = 1. if not c else 1.02; q = e(.8, -omuz_boy - (9.4 if not c else 9.8)); bas(t, k, q[0] + (1.2 if poz == 'kiyam' else 0) , q[1], on, bs, .16 if poz == 'kiyam' else esneme * .4)
    if poz == 'kiyam': t.uzuv([onu, (onu[0] - 1.6, onu[1] + 11), (onu[0] + 7.6, onu[1] + 12.4)], 6.4, 4.8, uk)                 # eller önde bağlı: arkadan yalnız dirsek görünür
    elif poz in ('el', 'el2'): kol(onu, .55 if poz == 'el' else .3, 1.0)
    elif poz == 'supur': kol(onu, .75, .9)
    elif not k.get('tepsi'): kol(onu, sal * (.6 if uzun else 1) + esneme * .5, .34)
    if k.get('tepsi'):
        kol(onu, -2.6, -.3); t.elips(1, q[1] - 13, 17, 4.6, B(150, 112, 78)); r = np.random.default_rng(3)
        for i in range(9): t.elips(-10 + i * 2.7, q[1] - 15.6 - (i % 3) * 1.6, 3.4, 2, B(206, 142, 74), kenar=.7)
    if poz == 'supur': a = -.25 + .5 * (faz or 0); u = (22 + np.sin(a) * 16, 2); t.cizgi([(3, -52), u], 2.4); t.cizgi([(3, -52), u], 1.3, B(158, 118, 80)); t.leke([(u[0] - 2, u[1] - 13), (u[0] + 3, u[1] - 12), (u[0] + 9, u[1] + 2), (u[0] - 4, u[1] + 3)], B(206, 170, 104), False)
    return t.bitir((4, 0, 12 if not c else 10, 3.6))
def namaz(ad, poz):
    """arkadan, sağa dönük: ruku, secde, kade"""
    k = HALK[ad]; t = Tuval(130, 110, 50, 98); kad = k['tur'] == 'k'; u, a, ten = k['u'], k['a'], TEN[0]; ruk = kis(a, .92); basi = {'ortu': k['ortu']} if kad else {q: k[q] for q in ('sac', 'takke', 'sakal', 'kasket') if q in k}
    if poz == 'ruku':
        if kad or k.get('cubbe'): t.leke([(-9, -43), (6, -44), (9, -24), (10, -3), (-11, -3), (-10, -24)], a)
        else:
            for x in (2.8, -3): t.leke([(x - 2, -3), (x + 5, -1), (x + 5, 1.6), (x - 3.4, 1.6)], B(74, 56, 50)); t.uzuv([(x, -39), (x + .6, -20), (x, -3)], 8.6, 6.4, a)
        t.uzuv([(22, -46), (14, -34), (5, -25)], 6, 4.6, u); bas(t, basi, 33, -45, False, .95, 1.15); t.leke([(-9, -38), (-8.6, -47), (0, -52), (16, -54), (26, -51), (27, -44), (22, -39), (8, -37), (0, -34)], u); t.uzuv([(19, -45), (9, -34), (1, -25)], 6.2, 4.6, u); return t.bitir((2, 0, 13, 3.6))
    if poz == 'secde':
        t.leke([(-17, -2), (-13, -5), (-6, -4), (-6, 1.6), (-15, 1.6)], B(214, 206, 196) if not kad else a); t.uzuv([(20, -9), (27, -3), (33, -1.6)], 5.6, 4.4, u); bas(t, basi, 31, -7, False, .9, 1.75)
        t.leke([(-14, -2), (-14.6, -14), (-8, -23), (2, -22), (8, -10), (9, 1), (-10, 1.6)], a); t.leke([(-9, -13), (-7, -23), (2, -26), (16, -20), (26, -11), (24, -4), (14, -5), (4, -10)], u); t.uzuv([(17, -11), (21, -3), (28, -.6)], 5.8, 4.4, u); t.elips(30, -.6, 2.8, 1.8, ten, kenar=.8); return t.bitir((8, 1, 24, 4))
    if poz == 'kade':
        t.leke([(-15, 0), (-14, -8), (-6, -13), (8, -12), (17, -7), (18, 0), (6, 2.4), (-9, 2.4)], a); t.uzuv([(7, -32), (12, -21), (14, -11)], 5.8, 4.4, u); bas(t, basi, 1.6, -46, False, 1., .1); t.leke([(-9, -9), (-9.6, -26), (-7, -35), (-2, -38), (4, -38), (9, -34), (9.4, -20), (8.4, -9)], u)
        t.uzuv([(-6, -32), (-3, -20), (7, -12)], 6, 4.6, u); t.elips(9, -11, 2.4, 2, ten, kenar=.8); bas(t, basi, 1.6, -46, False, 1., .1); return t.bitir((2, 1, 17, 4))
def otur(ad, on, kare=0):
    """yerde bağdaş ya da diz üstü; önünde rahle, elinde kitap olabilir. kare 1: el hareketi"""
    k = HALK[ad]; t = Tuval(110, 100, 50, 88); c = k['tur'] == 'c'; s = .82 if c else 1.; u, a, ten = k['u'], k['a'], TEN[0]; q = lambda *l: [(x * s, y * s) for x, y in l]
    if not on:
        t.leke(q((-15, 0), (-14, -8), (-6, -13), (8, -12), (17, -7), (18, 0), (6, 2.4), (-9, 2.4)), a); t.uzuv(q((8, -31), (13, -22), (17, -17 - 3 * kare)), 5.6 * s, 4.4 * s, u); t.leke(q((-9, -9), (-9.6, -26), (-7, -35), (-2, -38), (4, -38), (9, -34), (9.4, -20), (8.4, -9)), u); bas(t, k, 1.8 * s, -46 * s - (2 if c else 0), False, 1. if not c else .98, .12); t.uzuv(q((-6, -31), (-4, -20), (6, -16)), 6 * s, 4.6 * s, u); return t.bitir((2, 1, 17 * s, 4))
    t.leke(q((-17, -1), (-13, -9), (-4, -12), (8, -12), (17, -8), (20, -1), (12, 3), (-8, 3)), a); t.leke(q((-9, -9), (-9.6, -26), (-7, -35), (-2, -38), (4, -38), (9, -34), (9.6, -20), (9, -9)), u)
    if k.get('cubbe') or k['tur'] == 'e': t.leke(q((0, -38), (4, -38), (5, -10), (1, -10)), B(236, 232, 222), False, kenar=.6)
    t.uzuv(q((7.6, -31), (13, -23), (15, -16)) if not kare else q((7.6, -31), (16, -27), (23, -33)), 5.8 * s, 4.4 * s, u); el = (15, -15) if not kare else (24, -34); t.elips(el[0] * s, el[1] * s, 2.4, 2.2, ten, kenar=.8)
    bas(t, k, 2.4 * s, -46 * s - (2 if c else 0), True, 1. if not c else .98, .14 if not kare else .02); t.uzuv(q((-7, -31), (-6, -21), (3, -15)), 6 * s, 4.6 * s, u); t.elips(4.6 * s, -14.6 * s, 2.4, 2.1, ten, kenar=.8); return t.bitir((2, 1, 18 * s, 4.4))
def comel(ad, kare):
    """çeşme başında çömelen çocuk"""
    k = HALK[ad]; t = Tuval(90, 90, 40, 78); u, a, ten = k['u'], k['a'], TEN[0]
    t.leke([(-9, -2), (-3, -4), (4, -1), (4, 1.8), (-9, 1.8)], B(74, 56, 50)); t.leke([(-12, -4), (-12, -14), (-4, -18), (9, -17), (12, -10), (4, -3)], a); t.uzuv([(5, -30), (14, -26 + kare * 3), (22, -25 + kare * 5)], 5, 3.8, u); t.leke([(-9, -12), (-9, -26), (-3, -34), (5, -34), (9, -27), (7, -14)], u); bas(t, k, 3, -42, True, .96, .1); t.uzuv([(-3, -29), (8, -23 + kare * 3), (18, -22 + kare * 5)], 5.2, 3.8, u); t.elips(20, -22 + kare * 5, 2.2, 2.2, ten, kenar=.8); return t.bitir((0, 1, 13, 3.6))
# —— hayvanlar ve eşyalar
def dortayak(renk, renk2, faz, s=1., kopek=False):
    t = Tuval(90, 60, 42, 50); f = faz * 2 * np.pi; g = lambda x, p, c: t.uzuv([(x, -13), (x + np.sin(f + p) * 3.4, -6), (x + np.sin(f + p) * 5.4, -max(0, np.cos(f + p)) * 1.8 - .8)], 4, 2.6, c)
    for x, p in ((-9, 2.2), (9, 5.4)): g(x, p, kis(renk, .82))
    kv = np.sin(f) * 2; t.uzuv([(-12, -17), (-18, -22), (-20 + kv, -30)] if not kopek else [(-12, -18), (-18, -23), (-19 + kv, -28)], 3.6, 2.4, renk); t.leke([(-13, -13), (-13, -20), (-4, -22), (8, -21), (13, -17), (11, -11), (0, -10)], renk); t.elips(-1, -13, 7, 2.6, renk2, kenar=0)
    for x, p in ((-9, 5.4), (9, 2.2)): g(x, p, renk)
    for dx in (-3, 3.4): t.leke([(15 + dx - 2.2, -27), (15 + dx, -33 if not kopek else -31), (15 + dx + 2.2, -27)], renk, False)
    t.elips(15, -24, 6.2, 5.4, renk); t.elips(18, -22, 3.2 if not kopek else 4.4, 2.6, renk2, kenar=0 if not kopek else .7); t.elips(15, -25, .8, 1, MUR, kenar=0); t.elips(19.4, -25, .7, 1, MUR, kenar=0); t.elips(20.6, -22.8, .9, .7, MUR, kenar=0)
    return t.bitir((0, 0, 14, 2.8), s)
def guvercin(kare):
    t = Tuval(60, 40, 28, 32); c = B(150, 158, 178)
    for x in (-1, 3): t.cizgi([(x, -5), (x + .6, 0)], 1.2, B(196, 110, 96))
    t.leke([(-16, -10), (-6, -14), (6, -13), (9, -8), (4, -4), (-5, -4)], c); t.leke([(-12, -9), (-4, -12), (3, -10), (-3, -6)], kis(c, .82), kenar=.6); x, y = ((9, -17), (12, -4))[kare]
    t.uzuv([(6, -10), (x, y)], 5.4, 4.4, B(116, 132, 142), kenar=.9); t.elips(x + 1, y - .6, 3.2, 3, B(128, 138, 158)); t.leke([(x + 3.4, y - 1), (x + 6.4, y + .6), (x + 3.2, y + 1)], B(90, 84, 84), False, kenar=.3); t.elips(x + 1.8, y - 1.2, .6, .6, MUR, kenar=0); return t.bitir((0, 0, 9, 2.2), .92)
def ordek():
    t = Tuval(60, 40, 28, 28); c = B(150, 118, 88); t.leke([(-15, -9), (-17, -13), (-6, -9), (6, -9), (12, -5), (7, 0), (-8, 0)], c); t.leke([(-10, -7), (-1, -8), (5, -5), (-4, -3)], B(196, 178, 152), kenar=.6); t.uzuv([(8, -6), (10, -14)], 5, 4, B(62, 96, 80)); t.elips(11.4, -16, 4, 3.6, B(62, 104, 84)); t.leke([(14.4, -17), (19, -15), (14.4, -14)], B(222, 168, 72), False, kenar=.5); t.elips(12.4, -17, .7, .7, MUR, kenar=0); return t.bitir()
def rahle():
    t = Tuval(60, 40, 30, 32); th = B(140, 98, 66); t.leke([(-9, 0), (-6.4, 1), (9, -11), (6.6, -12)], th, False); t.leke([(9, 1), (6.4, 2), (-9, -10), (-6.6, -11)], kis(th, .86), False); t.leke([(-14, -15), (0, -9.6), (0, -11.4), (-13, -18)], B(236, 230, 214), False); t.leke([(14, -14), (0, -9.6), (0, -11.4), (13, -17)], B(244, 240, 228), False)
    for i in range(3): t.cizgi([(-10 + i, -15.4 + i * 1.6), (-2.4, -12.4 + i * .8)], .35, op=.5); t.cizgi([(10 - i, -14.6 + i * 1.5), (2.4, -12.2 + i * .7)], .35, op=.5)
    return t.bitir((0, 0, 9, 2.4))
def semsiye(c):
    t = Tuval(90, 60, 44, 54); t.cizgi([(0, 0), (0, -30)], 1.7); t.leke([(-26, -24), (-21, -35), (-9, -42), (0, -44), (9, -42), (21, -35), (26, -24), (17, -26.6), (8.6, -23.6), (0, -26.4), (-8.6, -23.6), (-17, -26.6)], c)
    for x in (-8.6, 8.6): t.cizgi([(0, -43), (x * .7, -35), (x, -24.4)], .6, op=.55)
    return t.bitir()
def bebek_arabasi():
    t = Tuval(80, 80, 40, 70)
    for x in (-9, 9): t.elips(x, -5, 5, 5, B(70, 66, 70)); t.elips(x, -5, 2.4, 2.4, B(190, 186, 180), kenar=.5)
    t.cizgi([(-9, -6), (6, -16)], 1.5); t.cizgi([(9, -6), (-6, -16)], 1.5); t.cizgi([(-12, -22), (-20, -34)], 1.8); t.leke([(-14, -27), (15, -27), (13, -16), (4, -12), (-8, -13)], B(120, 146, 160)); t.leke([(1, -27), (4, -38), (13, -38), (18, -28), (15, -26)], B(96, 122, 138)); return t.bitir((2, 0, 15, 3.4))
def pisik(r, c, sz=64, en=1., guc=1.):
    """yumuşak ışık lekesi"""
    y, x = np.mgrid[0:sz, 0:int(sz * en)].astype(np.float32); d = np.hypot((x - sz * en / 2) / en, y - sz / 2) / (sz / 2); a = np.clip(1 - d, 0, 1) ** 1.9 * guc; return np.dstack([np.full_like(a, v) for v in c] + [a * 255]).astype(np.uint8), (sz * en / 2, sz / 2)
def araba(ham, renk=None, arka=False):
    """özgün resimdeki araba: kaporta başka renge boyanır; arka: aynı gövdenin kıçı (motor ızgarası, kırmızı stoplar)"""
    x0, y0, x1, y1 = 166, 1902, 392, 2092; z = ham[y0:y1, x0:x1].copy(); k = 4; b = cv2.resize(z, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
    F = lambda l: np.array([((a / 1.6 - x0) * k, (c / 1.6 + 1380 - y0) * k) for a, c in l]); m = np.zeros(b.shape[:2], np.uint8)
    sol = [(287, 938), (296, 912), (312, 884), (342, 862), (378, 851), (420, 848), (464, 853), (506, 868), (528, 890), (538, 914), (547, 934), (559, 936), (558, 948), (548, 952), (568, 970), (594, 992), (609, 1012), (612, 1030), (614, 1052), (612, 1068), (585, 1086), (560, 1094), (520, 1104), (489, 1112), (478, 1121), (462, 1124), (444, 1117), (432, 1098), (424, 1080), (408, 1074), (388, 1060), (372, 1052), (340, 1030), (318, 1012), (300, 1000), (290, 975)]
    cv2.fillPoly(m, [np.int32(egri(F(sol), 6))], 255, cv2.LINE_AA); d = b.astype(np.float32)
    hsv = cv2.cvtColor(b, cv2.COLOR_BGR2HSV).astype(np.float32); boya = cv2.GaussianBlur(((hsv[..., 1] < 75) & (hsv[..., 2] > 118)).astype(np.float32), (0, 0), 1.5)
    cam = np.zeros_like(m); [cv2.fillPoly(cam, [np.int32(F(q))], 255) for q in ([(418, 930), (430, 915), (515, 900), (535, 945), (520, 958), (425, 992)], [(312, 905), (330, 890), (358, 890), (358, 945), (318, 930)], [(364, 915), (405, 922), (412, 975), (368, 955)])]; boya *= 1 - cam / 255.
    # eksik kalan sol arka çamurluk (evin çatısı örtüyordu) düz kaporta rengiyle tamamlanır
    ort = np.zeros_like(m); cv2.fillPoly(ort, [np.int32(F([(286, 962), (300, 958), (352, 1000), (392, 1040), (392, 1062), (340, 1032), (300, 1002)]))], 255); o = cv2.GaussianBlur(ort, (0, 0), 3)[..., None] / 255.; d = d * (1 - o) + np.array([150, 172, 180]) * o; boya = np.maximum(boya, o[..., 0])
    if arka:
        def yama(q, c, kn=5): 
            nonlocal d; a = np.zeros_like(m); cv2.fillPoly(a, [np.int32(egri(F(q), 6))], 255, cv2.LINE_AA); e = cv2.GaussianBlur(a, (0, 0), kn)[..., None] / 255.; d = d * (1 - e) + np.array(c, np.float32) * e
        yama([(480, 1050), (490, 1034), (515, 1032), (520, 1060), (500, 1080), (482, 1072)], (168, 188, 196)); yama([(585, 1005), (605, 1000), (614, 1020), (606, 1038), (588, 1036)], (150, 170, 180)); yama([(514, 1042), (580, 1022), (592, 1046), (530, 1072)], (160, 180, 190))
        yama([(425, 925), (512, 904), (530, 944), (518, 952), (430, 984)], (118, 112, 104), 3)                                       # arka camda sürücü yok
        yama([(440, 925), (505, 908), (512, 918), (444, 940)], (150, 146, 136), 4)
        for i in range(5): q = F([(520 + i * 2, 1034 + i * 7), (582 + i * 2, 1016 + i * 7)]); cv2.line(d, tuple(int(v) for v in q[0]), tuple(int(v) for v in q[1]), (62, 58, 64), 5, cv2.LINE_AA)
        for x, y in ((497, 1056), (602, 1018)):
            q = F([(x, y)])[0]; cv2.ellipse(d, tuple(int(v) for v in q), (19, 24), 0, 0, 360, (46, 40, 46), -1, cv2.LINE_AA); cv2.ellipse(d, tuple(int(v) for v in q), (14, 19), 0, 0, 360, (58, 52, 196), -1, cv2.LINE_AA)
    tk = np.zeros_like(m); [cv2.ellipse(tk, tuple(int(v) for v in F([c])[0]), (int(rx * k / 1.6), int(ry * k / 1.6)), 12, 0, 360, 255, -1, cv2.LINE_AA) for c, rx, ry in (((455, 1088), 30, 44), ((497, 1056), 19, 21), ((601, 1018), 13, 19))]
    dam = np.zeros_like(m); cv2.fillPoly(dam, [np.int32(F([(330, 884), (380, 856), (440, 853), (500, 870), (520, 888), (420, 908), (350, 890)]))], 255); acik = (d.mean(2) > 105).astype(np.float32); boya = np.maximum(boya, cv2.GaussianBlur(dam, (0, 0), 3) / 255. * acik) * (1 - cv2.GaussianBlur(tk, (0, 0), 2) / 255.)
    if renk is not None:
        L = d.mean(2, keepdims=True) / 178.; h = np.clip(np.array(renk, np.float32) * L, 0, 255); h = np.where(L > 1.12, h + (d.mean(2, keepdims=True) - 199) * .8, h); d = d * (1 - boya[..., None]) + h * boya[..., None]
    g = np.zeros_like(m); cv2.fillPoly(g, [np.int32(F([(300, 990), (420, 1075), (450, 1125), (600, 1070), (618, 1086), (580, 1116), (470, 1140), (430, 1128)]))], 255); g = cv2.GaussianBlur(g, (0, 0), 14).astype(np.float32) * .42; a = m.astype(np.float32); yeni = a + g * (1 - a / 255)
    ar = np.zeros_like(m); q = tuple(int(v) for v in F([(334, 1010)])[0]); cv2.ellipse(ar, q, (int(15 * k / 1.6), int(27 * k / 1.6)), 14, 0, 360, 255, -1, cv2.LINE_AA); e = (ar * (m < 128))[..., None] / 255.; d = d * (1 - e) + np.array([52, 46, 50]) * e; m = np.maximum(m, ar); a = m.astype(np.float32); yeni = a + g * (1 - a / 255)
    kn = cv2.morphologyEx(m, cv2.MORPH_GRADIENT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))); e = cv2.GaussianBlur(kn, (0, 0), 1.5)[..., None] / 255.; d = d * (1 - e) + MUR * e
    d = (d * a[..., None] + np.array([84, 62, 72]) * (g * (1 - a / 255))[..., None]) / np.maximum(yeni, 1)[..., None]; y = np.dstack([d, yeni]); w, hh = x1 - x0 + 14, y1 - y0
    y = cv2.copyMakeBorder(y.astype(np.float32), 0, 0, 0, 14 * k, cv2.BORDER_CONSTANT); pm = y.copy(); pm[..., :3] *= pm[..., 3:] / 255; pm = cv2.resize(pm, (w, hh), interpolation=cv2.INTER_AREA); pm[..., :3] = pm[..., :3] / np.maximum(pm[..., 3:], 1e-3) * 255
    return pm.clip(0, 255).astype(np.uint8), (287. - x0, 2052. - y0)
KARE = 6
def karakter(ad):
    global NET; NET = 1.; cv2.setNumThreads(1); p = {}; k = HALK[ad]
    aynali = lambda n, r: (p.__setitem__(n, r), p.__setitem__(n + '~', (r[0][:, ::-1], (r[0].shape[1] - r[1][0], r[1][1]))))
    for y, on in (('f', True), ('b', False)):
        for i in range(KARE): aynali(f'{ad}/{y}{i}', ayakta(ad, on, i / KARE))
        aynali(f'{ad}/{y}d', ayakta(ad, on))
    if ad[0] in 'ek' and ad[1:].isdigit() or ad in ('imam', 'nine'):
        p[f'{ad}/kiyam'] = ayakta(ad, False, None, 'kiyam')
        for z in ('ruku', 'secde', 'kade'): p[f'{ad}/{z}'] = namaz(ad, z)
    if ad in ('c1', 'c2', 'c3', 'c5', 'imam', 'hattat') or ad[0] in 'ek' and ad[1:].isdigit():
        if ad == 'hattat': NET = 1.5
        for i in range(2 if ad in ('imam', 'hattat') else 1): aynali(f'{ad}/of{i}', otur(ad, True, i)); aynali(f'{ad}/ob{i}', otur(ad, False, i))
    if ad in ('satici', 'manav'): NET = 1.5; [aynali(f'{ad}/e{i}', ayakta(ad, True, None, ('el', 'el2')[i])) for i in range(2)]
    if ad == 'copcu': [aynali(f'copcu/s{i}', ayakta('copcu', True, i / 3, 'supur')) for i in range(4)]
    if ad in ('c2', 'c4'): [aynali(f'{ad}/c{i}', comel(ad, i)) for i in range(2)]
    return p
def hepsi(ham):
    p = {}
    aynali = lambda n, r: (p.__setitem__(n, r), p.__setitem__(n + '~', (r[0][:, ::-1], (r[0].shape[1] - r[1][0], r[1][1]))))
    with ProcessPoolExecutor(6) as h: [p.update(q) for q in h.map(karakter, HALK)]
    for n, a in (('kedi', (B(226, 214, 200), B(214, 142, 82), False)), ('tekir', (B(206, 146, 92), B(240, 226, 206), False)), ('kopek', (B(176, 126, 80), B(222, 194, 158), True))):
        for i in range(4): aynali(f'{n}/{i}', dortayak(a[0], a[1], i / 4, .86 if not a[2] else 1.05, a[2]))
    for i in range(2): aynali(f'guvercin/{i}', guvercin(i))
    p['rahle'] = rahle(); aynali('ordek', ordek()); aynali('puset', bebek_arabasi())
    for i, c in enumerate((B(150, 62, 58), B(70, 96, 132), B(196, 160, 84))): p[f'semsiye{i}'] = semsiye(c)
    for i, c in enumerate((None, B(142, 172, 178), B(178, 84, 70), B(96, 122, 160))): p[f'araba{i}'] = araba(ham, c); p[f'araba{i}k'] = araba(ham, c, True)
    p['isik'] = pisik(0, B(255, 214, 140)); p['far'] = pisik(0, B(255, 236, 190), 72, 1.7, .85); p['stop'] = pisik(0, B(255, 70, 50), 34, 1., .9)
    return p
def paketle(p, en=2048):
    sira = sorted(p, key=lambda n: -p[n][0].shape[0]); x = y = rh = 0; yer = {}
    for n in sira:
        h, w = p[n][0].shape[:2]
        if x + w + 2 > en: x, y, rh = 0, y + rh + 2, 0
        yer[n] = (x, y); x += w + 2; rh = max(rh, h)
    a = np.zeros((y + rh, en, 4), np.uint8); j = {}
    for n, (x, y) in yer.items(): r, (ox, oy) = p[n]; h, w = r.shape[:2]; a[y:y + h, x:x + w] = r; j[n] = [x, y, w, h, round(float(ox), 1), round(float(oy), 1)] + ([1.5] if n.split('/')[0] in ('satici', 'manav', 'hattat') and n.split('/')[1][0] in 'eo' else [])
    return a, j
if __name__ == '__main__':
    sys.path.insert(0, 'araclar'); from importlib import import_module
    denetim = sys.argv[1:]; sys.argv[1:] = denetim or ['.']
    p = hepsi(import_module('11_manzara_maskesi').oku('live_sehir_arkaplan')); a, j = paketle(p); cv2.imencode('.webp', a, [cv2.IMWRITE_WEBP_QUALITY, 86])[1].tofile('assets/manzara/kasaba/halk.webp')
    with open('src/sahne/halk.json', 'w', encoding='utf8', newline='\n') as f: json.dump(dict(sorted(j.items())), f, ensure_ascii=False, separators=(',', ':'))
    print(len(p), a.shape, os.path.getsize('assets/manzara/kasaba/halk.webp') // 1024, 'KB')
    if denetim:                       # göz denetimi
        z = np.full((760, 1500, 3), (170, 200, 214), np.uint8); x, y, rh = 10, 10, 0
        for n in [f'{q}/{s}' for q in ('e1', 'e7', 'k3', 'nine', 'c1', 'c5', 'c4') for s in ('f0', 'f1', 'f2', 'f3', 'f4', 'f5', 'b0', 'b2', 'b4', 'fd', 'bd')] + [f'{q}/{s}' for q in ('e2', 'e5', 'k2', 'imam') for s in ('kiyam', 'ruku', 'secde', 'kade', 'of0', 'ob0')] + ['imam/of1', 'hattat/of0', 'hattat/of1', 'simitci/f1', 'simitci/b1', 'bekci/f1', 'copcu/s0', 'copcu/s3', 'satici/e0', 'satici/e1', 'manav/e0', 'baston/f1', 'c2/c0', 'c4/c1', 'kedi/0', 'kedi/1', 'kopek/1', 'tekir/2', 'guvercin/0', 'guvercin/1', 'rahle', 'puset', 'semsiye0', 'araba0', 'araba1', 'araba2k', 'araba0k', 'araba3']:
            r = p[n][0]; h, w = r.shape[:2]
            if x + w > 1490: x, y, rh = 10, y + rh + 6, 0
            if y + h > 760: break
            q = r[..., 3:] / 255.; z[y:y + h, x:x + w] = z[y:y + h, x:x + w] * (1 - q) + r[..., :3] * q; x += w + 6; rh = max(rh, h)
        cv2.imwrite(sys.argv[1], cv2.resize(z, None, fx=1.3, fy=1.3, interpolation=3))
