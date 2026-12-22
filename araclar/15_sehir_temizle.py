"""Mahalle resmine çizilmiş, kımıldamayan insanları, hayvanları ve arabayı siler (12_manzara_hazirla.py çağırır).
Yerlerini 16_sehir_halki.py'nin çizdiği, gerçekten yürüyen halk alır. Boşluklar resmin kendi dokusundan parça parça
örülür; üstü kapalı kalan masa, halı ve yaya geçidi yeniden çizilir. Koordinatlar 1530x2720."""
import cv2, numpy as np
from concurrent.futures import ProcessPoolExecutor
from importlib import import_module
W, H = 1530, 2720
kutu = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
z = lambda f, x, y, l: [(x + a / f, y + b / f) for a, b in l]
Z1 = lambda *l: z(1.7, 400, 1440, l); Z2 = lambda *l: z(1.6, 0, 1380, l); Z3 = lambda *l: z(1.8, 560, 1900, l)
Z4 = lambda *l: z(1.4, 900, 1700, l); Z5 = lambda *l: z(1.7, 0, 2000, l)
# dokunun alınabileceği yüzeyler
Z5R = lambda *l: z(2.4, 0, 1380, l)
AVLU = [(470, 1655), (640, 1600), (634, 1700), (638, 1762), (690, 1788), (800, 1788), (830, 1766), (830, 1690), (845, 1655), (950, 1692), (1100, 1735), (1150, 1748), (1070, 1800), (1000, 1818), (835, 1862), (800, 1880), (700, 1850), (562, 1840), (562, 1760)]
YOL = [(10, 1660), (100, 1640), (85, 1790), (140, 1890), (400, 2040), (760, 2300), (1000, 2460), (1200, 2590), (1529, 2780), (1529, 2720), (1060, 2720), (1060, 2590), (640, 2405), (560, 2370), (420, 2240), (240, 2080), (240, 2045), (190, 1975), (60, 1890), (10, 1850)]
KALDIRIM = [(150, 1755), (260, 1822), (400, 1898), (540, 1965), (640, 2010), (730, 2072), (750, 2140), (830, 2170), (925, 2160), (992, 2215), (992, 2330), (1180, 2440), (1300, 2520), (1300, 2570), (1180, 2510), (980, 2405), (700, 2225), (440, 2020), (250, 1925), (138, 1830)]
ALTKAL = [(235, 2125), (420, 2255), (630, 2400), (600, 2440), (520, 2530), (490, 2480), (455, 2400), (300, 2290), (235, 2200)]
DUVAR = [(150, 1640), (400, 1770), (400, 1888), (150, 1745)]; DUVAR2 = [(530, 1845), (720, 1930), (800, 2010), (800, 2110), (720, 2052), (530, 1950)]
CIM = [(1080, 1890), (1200, 1840), (1420, 1800), (1529, 1900), (1529, 2060), (1400, 2060), (1290, 2060), (1150, 2020)]
UST = [(0, 1600), (60, 1572), (160, 1484), (205, 1488), (174, 1560), (172, 1640), (110, 1680), (0, 1735)]; CARDAK = [(990, 2180), (1100, 2180), (1210, 2270), (1330, 2380), (1330, 2460), (1180, 2430), (990, 2330)]
GECIT = [(235, 1395), (300, 1385), (420, 1420), (420, 1450), (290, 1420), (235, 1430)]
# yeri dokuyla örülmeyecek olanlar: pencere, çiçek, bank, saksı
YASAK = [kutu(172, 1684, 214, 1752), kutu(252, 1728, 296, 1794), kutu(342, 1776, 388, 1848), kutu(546, 1870, 596, 1955), kutu(660, 1930, 716, 2016), [(570, 1840), (790, 1850), (790, 1935), (690, 1945), (640, 1975), (575, 1900)], kutu(255, 1782, 350, 1882), kutu(346, 1848, 394, 1902), kutu(1385, 1840, 1475, 1945), kutu(1280, 1840, 1390, 1905), kutu(1290, 2015, 1340, 2048),
         kutu(20, 1750, 130, 1935), kutu(1078, 2550, 1140, 2720), kutu(1055, 2185, 1100, 2262), kutu(1160, 2355, 1280, 2445), kutu(560, 2350, 625, 2430), kutu(505, 2440, 560, 2520), kutu(795, 2170, 815, 2210),
         kutu(86, 1636, 130, 1765), [(305, 2160), (480, 2085), (585, 2150), (420, 2240)]]
# (silinecek çokgen, kaynak yüzey); None: düz yüzey, çevresinden yumuşakça dolar
SIL = [
    (kutu(462, 1561, 498, 1626), None), (kutu(490, 1575, 526, 1630), None), (kutu(542, 1536, 575, 1592), None), (kutu(567, 1551, 601, 1606), None), (kutu(585, 1519, 611, 1578), None), (kutu(627, 1527, 641, 1577), None), (kutu(637, 1535, 670, 1583), None),
    (kutu(793, 1522, 813, 1561), None), (kutu(809, 1530, 827, 1562), None), (kutu(984, 1576, 1014, 1621), None), (kutu(1064, 1612, 1090, 1650), None), (kutu(1092, 1618, 1120, 1660), None),
    (kutu(528, 1641, 564, 1722), AVLU), (kutu(573, 1632, 607, 1708), AVLU), ([(573, 1738), (612, 1736), (645, 1752), (650, 1808), (694, 1822), (690, 1850), (640, 1852), (573, 1834)], AVLU),
    (Z1((515, 640), (575, 530), (690, 470), (755, 398), (930, 378), (1000, 393), (1168, 450), (1172, 600), (1085, 603), (1028, 618), (1030, 650), (900, 712), (778, 758), (725, 752)), AVLU), (kutu(968, 1800, 1010, 1822), AVLU),
    (kutu(478, 1310, 512, 1337), None), (kutu(432, 1337, 475, 1375), None),        # ördekler
    (Z5R((165, 420), (205, 395), (232, 372), (232, 325), (262, 315), (282, 350), (282, 378), (308, 382), (335, 382), (358, 440), (352, 512), (300, 514), (290, 498), (215, 516), (165, 505)), None),
    ([(148, 1738), (228, 1738), (228, 1800), (148, 1758)], DUVAR), ([(148, 1757), (228, 1799), (232, 1852), (148, 1852)], KALDIRIM),
    ([(541, 1950), (602, 1950), (676, 1975), (676, 2026), (600, 1984), (541, 1958)], DUVAR2), ([(541, 1957), (600, 1983), (676, 2025), (676, 2112), (588, 2112), (541, 2100)], KALDIRIM), ([(673, 2036), (690, 2036), (734, 2064), (734, 2083), (673, 2083)], KALDIRIM),
    (Z3((290, 300), (298, 245), (372, 245), (376, 312), (408, 330), (386, 345)), DUVAR2), (Z3((278, 345), (290, 298), (386, 344), (352, 366), (355, 405), (300, 425), (278, 400)), KALDIRIM),
    (Z3((478, 375), (498, 325), (558, 322), (594, 400), (594, 445), (478, 385)), DUVAR2), (Z3((478, 384), (596, 444), (640, 480), (596, 500), (465, 492), (478, 440)), KALDIRIM),
    (kutu(716, 2134, 795, 2196), KALDIRIM), (kutu(814, 2186, 862, 2232), KALDIRIM), (kutu(858, 2180, 904, 2222), KALDIRIM), (kutu(898, 2196, 950, 2248), KALDIRIM),
    (Z5((648, 270), (650, 60), (690, 45), (750, 60), (830, 120), (900, 285), (770, 292)), YOL),
    (kutu(507, 2262, 566, 2336), YOL), (Z5((943, 580), (960, 340), (985, 312), (1100, 335), (1135, 540), (1215, 612), (1190, 640), (1040, 600)), YOL), (Z5((735, 720), (770, 585), (850, 583), (890, 690), (890, 845), (845, 850), (820, 770), (750, 742)), ALTKAL),
    (Z4((312, 345), (350, 265), (420, 238), (480, 225), (520, 232), (545, 250), (588, 210), (640, 212), (662, 300), (738, 308), (785, 385), (600, 480), (510, 494), (330, 412)), CIM),
    (Z4((150, 750), (225, 748), (290, 815), (300, 735), (402, 733), (405, 850), (432, 868), (425, 925), (345, 975), (200, 970), (155, 925)), CARDAK),
]
# yolun aynı eğimle sürdüğü yerler: (çokgen, kaynağın kayması)
KOPYA = [
    (Z2((282, 938), (312, 875), (370, 845), (470, 843), (535, 885), (565, 935), (622, 1000), (660, 1075), (662, 1130), (600, 1160), (450, 1165), (435, 1125), (394, 1068), (392, 1046), (350, 1014), (292, 966)), 390, 315),
    (Z4((255, 1010), (365, 1010), (365, 1150), (412, 1262), (330, 1275), (255, 1250)), -170, -110), (Z4((393, 1072), (488, 1072), (488, 1262), (415, 1262), (393, 1210)), -66, -43),
    (Z4((546, 1200), (575, 1120), (628, 1122), (640, 1240), (682, 1240), (680, 1365), (600, 1345), (548, 1335)), -140, -91),
    (Z5R((632, -8), (690, -8), (690, 92), (632, 92)), 25, 0),
]
RIHTIM = next(i for i, (p, _) in enumerate(SIL) if p[0] == (165 / 2.4, 1380 + 420 / 2.4))
def ciz_maske(l):
    m = np.zeros((H, W), np.uint8)
    for p in l: cv2.fillPoly(m, [np.int32(np.round(p))], 255)
    return m
def isik_farki(kaynak, delik, hedef):
    """gölge ve ışık farkı: örülen yerin yumuşak rengi çevrenin rengine uydurulur"""
    h, w = delik.shape; dis = (delik == 0).astype(np.float32); alt = np.zeros_like(hedef); top = np.zeros((h, w, 1), np.float32)
    for sg in (6, 14, 30, 60, 120):
        g = cv2.GaussianBlur(dis, (0, 0), sg)[..., None] * (1 - top); alt += g * cv2.GaussianBlur(kaynak * dis[..., None], (0, 0), sg) / (cv2.GaussianBlur(dis, (0, 0), sg)[..., None] + 1e-4); top += g
    return (alt / (top + 1e-4) - cv2.GaussianBlur(hedef, (0, 0), 11)) * .85
def kopya(im, p, dx, dy):
    d = cv2.dilate(ciz_maske([p]), np.ones((3, 3), np.uint8)); x, y, w, h = cv2.boundingRect(d); u = 90; x0, y0, x1, y1 = max(0, x - u), max(0, y - u), min(W, x + w + u), min(H, y + h + u); K = np.s_[y0:y1, x0:x1]
    M = np.float32([[1, 0, dx], [0, 1, dy]]); g = cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)[K].astype(np.float32); a = im[K].astype(np.float32); d = d[K]
    h2 = np.where(d[..., None] > 0, g, a); g = g + isik_farki(a, d, h2); e = cv2.GaussianBlur(cv2.dilate(d, np.ones((7, 7), np.uint8)).astype(np.float32) / 255, (0, 0), 2)[..., None]; e = np.where(d[..., None] > 0, 1, e); im[K] = (a * (1 - e) + g * e).clip(0, 255).astype(np.uint8)
def or_(is_):
    """deliği, kenarına en iyi uyan parçaları resmin temiz yerlerinden taşıyarak örer; yalnız deliğin çevresinde çalışır"""
    im, delik, ara, tum, P, ic, pay = is_; cv2.setNumThreads(1); ys, xs = np.nonzero(delik)
    X0, Y0, X1, Y1 = max(xs.min() - pay, 0), max(ys.min() - pay, 0), min(xs.max() + pay, W), min(ys.max() + pay, H)
    if ara is None:                                           # düz sıva, kapı, uzak yer
        K = np.s_[Y0:Y1, X0:X1]; d = delik[K]; y = cv2.inpaint(im[K], d, 4, cv2.INPAINT_TELEA).astype(np.float32)
        return K, (cv2.GaussianBlur(y, (0, 0), 1.2) + np.random.default_rng(1).normal(0, 2.2, y.shape[:2])[..., None]).clip(0, 255).astype(np.uint8), (d > 0).astype(np.float32)[..., None]
    tum = tum | (255 - ciz_maske([ara]))
    K = np.s_[Y0:Y1, X0:X1]; im, delik, tum = im[K], delik[K], tum[K]; h, w = delik.shape; r = P // 2; q = ic // 2; bos = delik > 0; hedef = im.astype(np.float32); kaynak = hedef.copy()
    kay = cv2.dilate(tum, np.ones((P, P), np.uint8), borderValue=0)[r:h - r, r:w - r] > 0; yy, xx = np.mgrid[r:h - r, r:w - r]
    e1 = np.minimum(np.arange(P), np.arange(P)[::-1]); gecis = np.clip(np.minimum.outer(e1, e1) / 9., 0, 1)[..., None].astype(np.float32)
    dis2 = hedef.copy()                                       # parçaların deliğin dışına taşan payı: kenarda özgün resme karışır
    while bos.any():
        dolu = cv2.boxFilter((~bos).astype(np.float32), -1, (P, P)); kenar = bos & (cv2.erode(bos.astype(np.uint8), np.ones((3, 3), np.uint8), borderValue=1) == 0)
        ys, xs = np.nonzero(kenar if kenar.any() else bos); k = int(np.argmax(dolu[ys, xs])); cy = int(np.clip(ys[k], r, h - r - 1)); cx = int(np.clip(xs[k], r, w - r - 1))
        s = np.s_[cy - r:cy + r + 1, cx - r:cx + r + 1]; b = (~bos[s]).astype(np.float32)
        u = cv2.matchTemplate(kaynak, hedef[s], cv2.TM_SQDIFF, mask=np.dstack([b] * 3)); u = np.where(np.isfinite(u), np.maximum(u, 0), 1e12) + 1; u[kay] = 1e12
        u = u * (1 + .0012 * np.hypot(yy - cy, (xx - cx) * .7)); j, i = np.unravel_index(int(np.argmin(u)), u.shape)   # yakın doku yeğlenir
        # önce konan parçayla arası yumuşak geçer: basamak görünmez
        yeni = kaynak[j:j + P, i:i + P]; dis2[s] = dis2[s] * (1 - gecis) + yeni * gecis; onceki = (delik[s] > 0) & ~bos[s]; bs = bos[s].copy()
        hedef[s][onceki] = (hedef[s] * (1 - gecis) + yeni * gecis)[onceki]; hedef[s][bs] = yeni[bs]; bos[s] = False
        if bos[ys[k], xs[k]]: hedef[ys[k], xs[k]] = hedef[cy, cx]; bos[ys[k], xs[k]] = False
    fark = isik_farki(kaynak, delik, hedef); hedef = hedef + fark; dis2 = dis2 + fark; yumusak = cv2.GaussianBlur(hedef, (0, 0), .8)
    dik = cv2.morphologyEx((delik > 0).astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8))[..., None]
    ring = cv2.GaussianBlur(cv2.dilate((delik > 0).astype(np.float32), np.ones((13, 13), np.uint8)), (0, 0), 3.2); ring[(tum > 0) & (delik == 0)] *= 0; ring = np.where(delik > 0, 1, ring)[..., None]
    return K, np.where(delik[..., None] > 0, np.where(dik > 0, yumusak, hedef), dis2).clip(0, 255).astype(np.uint8), ring
MUREKKEP = (48, 40, 46)
def cokgen(im, p, renk, kenar=1.6, doku=.06, tohum=1):
    """mürekkep kenarlı, sulu boya dokulu yüzey"""
    k = 4; p = np.array(p, float); x0, y0 = np.floor(p.min(0)).astype(int) - 6; x1, y1 = np.ceil(p.max(0)).astype(int) + 6; b = np.zeros(((y1 - y0) * k, (x1 - x0) * k), np.uint8)
    q = np.int32(np.round((p - (x0, y0)) * k)); cv2.fillPoly(b, [q], 255); c = np.zeros_like(b)
    if kenar: cv2.polylines(c, [q], True, 255, max(1, int(kenar * k)), cv2.LINE_AA)
    kuc = lambda a: cv2.resize(a, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA).astype(np.float32)[..., None] / 255
    r = np.random.default_rng(tohum); n = cv2.GaussianBlur(r.normal(0, 1, (y1 - y0, x1 - x0)).astype(np.float32), (0, 0), 5); n = n / (n.std() + 1e-6) * doku + r.normal(0, .02, n.shape)
    s = np.s_[y0:y1, x0:x1]; f = im[s].astype(np.float32); f = f * (1 - kuc(b)) + np.array(renk, np.float32) * (1 + n[..., None]) * kuc(b); f = f * (1 - .85 * kuc(c)) + np.array(MUREKKEP, np.float32) * .85 * kuc(c)
    im[s] = f.clip(0, 255).astype(np.uint8)
def hali(im, kose, renk, ic, tohum=1):
    """dört köşesi verilen halı: kenar bordürü, göbek ve küçük motifler"""
    a, b, c, d = [np.array(q, float) for q in kose]; yer = lambda u, v: (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v
    dort = lambda u0, v0, u1, v1: [yer(u0, v0), yer(u1, v0), yer(u1, v1), yer(u0, v1)]
    golge = [q + (2, 3) for q in (a, b, c, d)]; m = np.zeros((H, W), np.float32); cv2.fillPoly(m, [np.int32(golge)], 1.); im[:] = (im * (1 - .3 * cv2.GaussianBlur(m, (0, 0), 3))[..., None]).astype(np.uint8)
    cokgen(im, [a, b, c, d], renk, 1.3, .035, tohum); cokgen(im, dort(.06, .08, .94, .92), ic, .7, .035, tohum + 1); cokgen(im, dort(.12, .16, .88, .84), renk, .6, .035, tohum + 2)
    for i in range(9):
        u = .17 + .66 * i / 8
        for v in (.24, .76): cokgen(im, [yer(u, v - .045), yer(u + .022, v), yer(u, v + .045), yer(u - .022, v)], ic, 0, .05, i)
    cokgen(im, [yer(.5, .3), yer(.68, .5), yer(.5, .7), yer(.32, .5)], ic, .6, .06, 5); cokgen(im, [yer(.5, .39), yer(.6, .5), yer(.5, .61), yer(.4, .5)], renk, .5, .06, 6)
# cemaatin safları: ilk sıranın solu, saf boyunca ve saftan safa adım (src/sahne/sehirHayati.ts ile aynı)
SAF0, SAF_U, SAF_V = np.array([940., 1722.]), np.array([30., 13.]), np.array([-56., 30.])
def manav_onu(im):
    """kopyalanan parçayla çoğalan yaprak ve saksılar silinir, müşterinin kapattığı tezgâh yüzü ve kasa tamamlanır"""
    T = lambda *l: z(2.4, 680, 2420, l)
    for p in (T((1190, 322), (1345, 322), (1345, 385), (1190, 385)), T((1188, 240), (1262, 262), (1262, 340), (1225, 340)), T((1455, 436), (1535, 436), (1535, 488), (1455, 488)), T((1540, 480), (1600, 500), (1600, 560), (1570, 556)), T((1585, 536), (1690, 536), (1690, 612), (1585, 600)),
              T((1364, 330), (1384, 330), (1400, 400), (1378, 412)), T((1512, 172), (1618, 172), (1612, 256), (1522, 256)), T((1290, 84), (1390, 84), (1390, 132), (1290, 124)), T((1700, 545), (1724, 545), (1716, 612), (1700, 612))):
        K, y, d = or_((im, ciz_maske([p]), None, None, 0, 0, 24)); d = cv2.GaussianBlur(d, (0, 0), 1.2)[..., None]; im[K][:] = (im[K] * (1 - d) + y * d).astype(np.uint8)
    yuz = (112, 146, 180)
    cokgen(im, T((1566, 256), (1662, 334), (1712, 372), (1712, 505), (1566, 408)), yuz, 1.3, .035, 11)
    for x in (1602, 1640, 1677): cokgen(im, T((x, 285 + (x - 1566) * .78), (x + 3, 288 + (x - 1566) * .78), (x + 3, 408 + (x - 1566) * .66), (x, 405 + (x - 1566) * .66)), (76, 100, 130), 0)
    cokgen(im, T((1604, 164), (1628, 180), (1652, 300), (1572, 238)), (52, 110, 190), .8, .05, 12)
    for x, y in ((1604, 196), (1594, 226), (1618, 216), (1616, 248), (1638, 262), (1640, 232)): cokgen(im, T(*[(x + 14 * np.cos(a), y + 13 * np.sin(a)) for a in np.linspace(0, 6.28, 14)[:-1]]), (64, 134, 212), .7, .05, x)
    cokgen(im, T((1572, 236), (1652, 300), (1652, 324), (1566, 256)), (104, 142, 182), 1.2, .04, 13); cokgen(im, T((1604, 160), (1610, 166), (1576, 242), (1566, 240)), (104, 142, 182), 1., .04, 14)
def temizle(im):
    ham = im; im = im.copy(); tum = cv2.dilate(ciz_maske([q[0] for q in SIL + KOPYA]), np.ones((3, 3), np.uint8)) | ciz_maske(YASAK)
    with ProcessPoolExecutor(6) as h:
        for K, y, d in h.map(or_, [(im, cv2.dilate(ciz_maske([p]), np.ones((3, 3), np.uint8)), ara, tum, 27, 17, (ek or [130])[0]) for p, ara, *ek in SIL]): im[K][:] = (im[K] * (1 - d) + y * d).astype(np.uint8)
    for q in KOPYA: kopya(im, *q)
    for s in (((535, 270), (572, 258), (715, 380), (688, 392)), ((600, 245), (640, 233), (782, 345), (750, 362)), ((668, 216), (706, 203), (848, 312), (820, 328)), ((735, 190), (770, 176), (910, 286), (880, 300)), ((800, 170), (835, 160), (970, 255), (943, 270))):
        cokgen(im, Z5(*s), (218, 226, 232), 0, .035, 3)
    # revak ve son cemaat yeri: figürlerin kapattığı sıva ve halı
    A = lambda *l: [(440 + a / 3.0725, 1490 + b / 3.0725) for a, b in l]; B = lambda *l: [(770 + (a - 890) / 4.7486, 1490 + b / 4.7486) for a, b in l]; C = lambda *l: [(960 + (a - 1790) / 3.2647, 1540 + b / 3.2647) for a, b in l]
    def renk(q): x, y = np.int32(q[0]); return tuple(float(v) for v in np.median(ham[y - 3:y + 4, x - 3:x + 4].reshape(-1, 3), 0))
    def boya(kes, *isler):
        hr = im.copy()
        for q, r, k in isler: cokgen(hr, q, r, k, .04, 11)
        m = cv2.GaussianBlur(ciz_maske(kes), (0, 0), .6)[..., None] / 255.; im[:] = (im * (1 - m) + hr * m).astype(np.uint8)
    kir = (86, 86, 146)
    # rıhtımın kaldırım taşı
    for l in (((150, 440), (375, 322)), ((150, 460), (375, 341))): boya([SIL[RIHTIM][0]], (Z5R(l[0], l[1], (l[1][0], l[1][1] + 2.5), (l[0][0], l[0][1] + 2.5)), (92, 84, 92), 0))
    boya([A((36, 222), (262, 150), (262, 400), (36, 470)), A((302, 148), (350, 134), (424, 128), (450, 92), (526, 92), (526, 318), (302, 385)), A((568, 112), (640, 112), (664, 154), (780, 205), (780, 252), (568, 312))],
         (A((36, 228), (162, 214), (300, 150), (350, 136), (424, 128), (450, 90), (640, 108), (670, 162), (592, 128), (36, 302)), renk(A((235, 165))), 0), (A((36, 302), (592, 128), (784, 204), (784, 258), (36, 480)), kir, 1.1),
         (A((60, 452), (560, 298), (775, 236), (775, 228), (560, 288), (60, 440)), (124, 146, 168), 0), *[(A((x, y), (x + 40, y - 12), (x + 96, y + 44), (x + 56, y + 56)), (118, 140, 128), .5) for x, y in ((226, 264), (420, 204), (620, 178))])
    boya([B((1002, 150), (1118, 150), (1140, 238), (1215, 262), (1292, 320), (1292, 440), (1002, 332))], (B((1000, 150), (1120, 150), (1140, 240), (1210, 262), (1296, 290), (1296, 330), (1000, 234)), renk(B((1040, 130))), 0), (B((1000, 234), (1296, 330), (1296, 446), (1000, 336)), kir, 1.))
    boya([C((1868, 112), (1962, 112), (1962, 222), (2028, 246), (2028, 303), (1812, 246), (1812, 184), (1868, 200))], (C((1868, 100), (1962, 100), (1962, 226), (1868, 200)), renk(C((1905, 80))), .8), (C((1810, 182), (2030, 247), (2030, 306), (1810, 249)), kir, 1.))
    boya([C((2142, 240), (2312, 262), (2338, 330), (2338, 424), (2122, 338), (2122, 256))], (C((2120, 236), (2340, 262), (2340, 332), (2120, 256)), renk(C((2130, 215))), 0), (C((2110, 252), (2340, 332), (2340, 430), (2100, 337)), kir, 1.))
    # çeşme teknesinin önü
    cokgen(im, Z3((354, 374), (464, 422), (464, 462), (354, 416)), (142, 160, 168), 1.3, .05, 13); cokgen(im, Z3((464, 422), (512, 396), (512, 436), (464, 462)), (118, 134, 144), 1.3, .05, 14)
    # saf halıları avlunun içinde kalır, duvarın üstüne taşmaz
    hr = im.copy()
    for i in range(4):
        o = SAF0 + SAF_V * i; bas = o - SAF_U * .55 + SAF_V * -.62; son = o + SAF_U * 4.55 + SAF_V * -.62
        cokgen(hr, [bas, son, son + SAF_V * .86, bas + SAF_V * .86], (128, 146, 122) if i % 2 else (134, 150, 134), .8, .025, 20 + i)
        for v in (.09, .77): cv2.line(hr, tuple(np.int32(bas + SAF_V * v)), tuple(np.int32(son + SAF_V * v)), (168, 188, 180), 1, cv2.LINE_AA)
    m = cv2.GaussianBlur(ciz_maske([[(700, 1690), (1140, 1690), (1140, 1770), (1046, 1800), (1006, 1822), (838, 1858), (800, 1872), (700, 1872)]]), (0, 0), .7)[..., None] / 255.; im[:] = (im * (1 - m) + hr * m).astype(np.uint8)
    hali(im, [(488, 1712), (592, 1664), (668, 1698), (570, 1748)], (84, 82, 138), (156, 180, 204), 40)          # avludaki sohbet halısı
    hali(im, [(1132, 1968), (1290, 1880), (1452, 1968), (1292, 2062)], (74, 76, 146), (148, 176, 202), 50)        # ağaç altı
    # hat masası
    T = lambda *l: Z4(*l); koyu, tahta, yan = (52, 72, 104), (84, 116, 158), (62, 88, 126)
    for x, y, h in ((206, 850, 60), (345, 915, 62), (412, 878, 56), (262, 812, 40)): cokgen(im, T((x, y), (x + 14, y), (x + 14, y + h), (x, y + h)), koyu, 1.2, .05, int(x))
    cokgen(im, T((195, 842), (352, 914), (352, 928), (195, 856)), yan, 1.2); cokgen(im, T((352, 914), (427, 872), (427, 885), (352, 928)), koyu, 1.2); cokgen(im, T((195, 842), (258, 794), (427, 872), (352, 914)), tahta, 1.4)
    cokgen(im, T((268, 838), (308, 812), (368, 842), (326, 870)), (222, 234, 242), .8, .02)
    for i in range(3): cv2.polylines(im, [np.int32(T((292 + i * 12, 838 - i * 6), (304 + i * 12, 846 - i * 7), (318 + i * 12, 847 - i * 7)))], False, MUREKKEP, 1, cv2.LINE_AA)
    cokgen(im, T((372, 868), (386, 856), (392, 860), (378, 874)), (90, 150, 110), .7); cokgen(im, T((236, 826), (246, 806), (250, 808), (242, 828)), (50, 50, 60), .6)
    manav_onu(im)
    return import_module('sokak_onar').onar(im, ham)
if __name__ == '__main__':
    import sys
    im = temizle(import_module('11_manzara_maskesi').oku('live_sehir_arkaplan')); cv2.imwrite(sys.argv[1], im)
