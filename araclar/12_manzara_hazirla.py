"""Arka plan özgünlerini uygulamaya hazırlar (önce 11_manzara_maskesi.py çalışır).
ARKAPLANLAR/<özgün>.jpeg → assets/manzara/<ad>/{manzara.webp, harita.png, ortu.png, figur.webp, kapak.webp} ve src/sahne/figurler.json
  harita: R salınma, G gece ışıkları (14_gece_isiklari.py çizer), B yakınlık · ortu: R kar tutunması, G sis için yakınlık, B su
Havada donmuş çizilmiş kuşlar ve yürüyecek figürler silinir, yerleri komşu dokuyla doldurulur. Koordinatlar 1530x2720."""
import cv2, numpy as np, sys, os, json
from importlib import import_module
M = import_module('11_manzara_maskesi'); I = import_module('14_gece_isiklari'); S = sys.argv[1]; W, H = M.W, M.H
kis = lambda a: np.clip(a, 0, 1); bul = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

# kaynak, taban: ana yapının oturduğu yer; agac: (x0,y0,x1,y1,kök,pay); sil: (x0,y0,x1,y1,dx,dy) komşu doku kayması;
# fig: ad → kutu, silme kayması (None: yerinde kalır); su: çokgenler; suRenk: yalnızca mavi/açık pikseller · gece ışıkları 14_gece_isiklari.py'de
SAHNE = {
 'kudus': dict(k='Kubbetus-sahra', taban=1500, yesil=.25,
    agac=[(160,740,340,1290,1300,.6),(-40,1240,360,1640,1700,.9),(330,1270,540,1520,1540,.7),(930,1270,1150,1500,1530,.7),(1380,1250,1600,1490,1520,.7),(1410,1000,1480,1200,1210,.5),(1250,1760,1600,2080,2300,.6),(1030,2180,1600,2720,2760,1.),(-60,1890,380,2200,2260,.8)],
    sil=[(535,1255,632,1335,-100,0),(225,1080,305,1145,0,-75),(430,1632,530,1745,115,20),(715,1740,840,1845,-130,20),(805,1730,890,1790,70,40),(893,1615,958,1670,80,0),(955,1705,1035,1760,90,10)],
    su=[[(1270,1590),(1450,1590),(1450,1670),(1270,1670)]], suRenk=1,),
 'ayasofya': dict(k='ayasofya', taban=1480, yesil=.25,
    agac=[(-80,1060,250,1480,1560,.9),(1330,1180,1529,1420,1450,.6),(1130,1330,1290,1480,1520,.6),(1060,1240,1115,1480,1490,.5),(630,1500,970,1720,1740,.6),(1330,1740,1620,1960,2010,.8),(-40,1990,560,2520,2560,1.),(1040,2230,1620,2720,2760,1.)],
    sil=[(1285,1305,1355,1372,75,0),(340,1595,415,1670,0,78),(92,1610,160,1685,-75,10),(1045,1600,1115,1665,55,50)],
    fig={'b':((328,1496,366,1562),(-60,12)),'c':((372,1478,418,1536),(45,12)),'d':((930,1468,972,1532),(-52,10)),'e':((972,1448,1008,1506),(-95,30))},
    su=[[(0,1030),(330,1030),(330,1110),(0,1110)],[(1060,1030),(1529,1030),(1529,1110),(1060,1110)]], suRenk=1,
),
 'ortakoy': dict(k='ortakoy_camii', taban=1330, yesil=.15, agac=[(-40,900,230,1200,1290,.9),(-40,1900,290,2250,2300,1.)],
    sil=[(1370,1508,1475,1568,-115,0),(1130,1308,1235,1378,0,75),(1320,1332,1455,1445,-5,112),(1315,1582,1425,1672,-115,0),(1360,1688,1480,1825,-125,-20),(125,1590,212,1705,75,110)],
    fig={'vapur':((1178,1170,1440,1272),(0,0))},
    su=[[(800,1195),(1529,1195),(1529,2175),(1250,2000),(900,1825),(560,1660),(330,1560),(100,1440),(95,1385),(600,1365),(1020,1305),(1020,1270),(800,1265)]],
),
 'kapadokya': dict(k='kapadokya', taban=1700, yesil=.3, agac=[(-80,1990,380,2330,2420,1.),(1190,1950,1560,2250,2330,1.),(-30,1660,200,1800,1860,.8),(650,1880,830,2040,2070,.7),(820,1990,1010,2130,2160,.7),(180,1660,330,1780,1800,.6),(750,1600,850,1700,1710,.5),(840,1700,920,1800,1810,.6),(400,1660,480,1750,1760,.5),(-60,2450,700,2720,2760,.8),(830,2480,1600,2720,2760,.8)],
    sil=[(670,1056,702,1100,-38,4),(840,1080,876,1122,-40,4),(922,1126,958,1168,-42,0),(998,1176,1035,1238,-48,0),(600,1170,640,1222,-46,0),(772,1166,808,1212,-42,0),(408,1145,438,1184,-36,0)],
    fig={'a':((1106,1096,1168,1182),(-72,10)),'b':((738,1032,792,1098),(-62,8)),'c':((1013,946,1062,1014),None),'d':((312,878,368,962),None),'e':((900,1192,946,1254),(-60,0))},
),
 'konya': dict(k='konya', taban=1650, yesil=.3, agac=[(20,1000,170,1660,1680,.6),(1250,1040,1400,1260,1300,.4),(1010,1290,1270,1550,1640,.9),(730,1470,900,1650,1680,.7),(460,1550,1000,1750,1770,.5),(200,1600,380,1730,1740,.4),(950,1710,1600,2060,2080,.6),(-60,1960,720,2420,2460,.9),(1080,2280,1620,2720,2760,1.)],
    sil=[(250,1975,355,2090,-90,40),(805,1970,905,2092,105,40)], su=[[(0,1780),(300,1780),(300,1890),(0,1890)],[(1320,1800),(1529,1800),(1529,1890),(1320,1890)]], suRenk=1,
),
 'rize': dict(k='rize', taban=1300, yesil=.4, agac=[(1080,2230,1620,2720,2760,1.),(720,1130,880,1290,1310,.6),(30,1280,480,1580,1600,.6),(540,1490,1080,1720,1750,.6),(-50,1900,420,2200,2260,.7),(-50,2280,500,2720,2760,.9)],
    sil=[(1255,868,1335,915,-10,52)], su=[[(1205,1470),(1340,1475),(1440,1560),(1490,1600),(1450,1690),(1400,1710),(1270,1770),(1160,1805),(1075,1790),(1085,1735),(1200,1700),(1325,1650),(1335,1600),(1240,1560)]], suRenk=2,
),
 'kualalumpur': dict(k='kualalumpur', taban=1750, yesil=.22, agac=[(-80,1440,380,1790,1880,.9),(170,1300,350,1500,1720,.9),(310,1430,500,1640,1830,1.),(1310,1440,1540,1640,1760,1.),(1130,1830,1350,2050,2140,.9),(1290,1880,1600,2000,2060,.6),(1350,2040,1600,2280,2320,.8),(0,1960,240,2090,2110,.8),(400,1830,550,1900,1910,.7),(1080,2130,1300,2230,2240,.8),(1120,2420,1600,2720,2750,1.),(640,2530,1000,2720,2740,.9)],
    sil=[(1140,1535,1310,1608,0,-40)], su=[[(560,1790),(1529,1780),(1529,1880),(1330,1900),(1120,1960),(1130,2040),(1010,2050),(1030,2110),(1200,2130),(1070,2190),(1080,2250),(980,2250),(980,2330),(1180,2390),(1330,2400),(1180,2480),(1190,2540),(1000,2560),(850,2600),(650,2590),(640,2719),(0,2719),(0,2200),(320,2160),(330,2100),(270,2060),(480,2090),(590,1990),(590,1920),(420,1900),(560,1880)],[(1130,1560),(1180,1500),(1330,1500),(1360,1560),(1330,1640),(1250,1630),(1170,1620)]],
    suHaric=[(730,2415,1200,2550),(895,2160,1080,2210),(1120,1800,1360,2080)],),
 'kasaba': dict(k='live_sehir_arkaplan', taban=1650, yesil=.3, agac=[(700,1090,780,1330,1340,.5),(780,1020,880,1290,1300,.5),(370,1380,460,1740,1760,.6),(1390,1110,1450,1340,1350,.4),(170,1510,360,1660,1720,.7),(370,1110,460,1220,1240,.6),(230,1230,330,1320,1370,.5),(1180,1520,1620,1820,1900,1.),(-60,2160,170,2420,2560,.9),(1000,2050,1310,2160,2200,.4),(100,2420,440,2680,2700,.5),(400,2580,640,2720,2740,.7)],
    sil=[], su=[[(530,1070),(600,1085),(570,1150),(510,1200),(540,1260),(530,1330),(450,1390),(420,1450),(330,1475),(240,1455),(320,1420),(380,1350),(420,1290),(450,1230),(515,1150)]], suRenk=3,
),
 'haram': dict(k='mescidi_haram_2', taban=1800, yesil=.0, agac=[(-50,2290,230,2680,2700,1.),(1360,2270,1600,2560,2600,1.),(570,2150,740,2320,2330,.8),(440,1790,570,1960,1980,.9),(-30,1820,140,2040,2060,.9)], sil=[],
    fig={'a':((635,1798,670,1888),(-45,30)),'b':((688,1842,722,1936),(-38,20)),'c':((724,1842,762,1940),(48,20)),'d':((826,1795,856,1868),(0,75)),'f':((888,1850,924,1948),(45,10)),'g':((1042,1830,1076,1912),(-45,25)),'h':((1242,1850,1282,1948),(-50,30)),'j':((1085,1806,1108,1870),(-5,60))},
),
 'nebevi': dict(k='mescidi_nebei_3', taban=2000, yesil=.0, agac=[(-40,1630,310,1950,2130,1.),(0,1800,90,2000,2080,.5)],
    sil=[(1000,2100,1095,2190,-110,10),(920,2195,1005,2295,-105,0),(1235,2400,1340,2515,-125,0)],
    fig={'a':((155,1998,190,2072),(40,20)),'b':((204,2004,238,2100),(-8,90)),'c':((252,1998,282,2062),(0,66)),'d':((306,1994,338,2062),(0,68)),'e':((652,2012,686,2116),(0,104)),'f':((700,2018,732,2116),(50,40)),'g':((1104,2022,1140,2116),(-60,20)),'h':((1172,1996,1202,2064),(0,68))},
),
}
def doldur(im, kutu, kay, alfa):
    """figürün kapladığı pikselleri kapatır: kaba renk çevreden, ince doku (taş derzi, dalga) komşu yerden gelir"""
    x0, y0, x1, y1 = [int(v) for v in kutu]; dx, dy = kay; m = np.zeros((H, W), np.uint8); m[y0:y1, x0:x1] = (alfa > 20) * 255
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))); p = 60; z = np.s_[max(0, y0 - p):y1 + p, max(0, x0 - p):x1 + p]
    kaba = bul(cv2.inpaint(im[z], m[z], 5, cv2.INPAINT_TELEA), 6); d = im.astype(np.float32); ince = np.roll(d - bul(d, 6), (-dy, -dx), (0, 1))[z]
    e = kis(bul(m[z] / 255., 2) * 1.6 - .1)[..., None]; y = im.copy(); y[z] = (np.clip(kaba + ince, 0, 255) * e + im[z] * (1 - e)).astype(np.uint8); return y
def kes(im, kutu, balon=False):
    """kutudaki figürü saydam zeminle keser"""
    x0, y0, x1, y1 = kutu; p = 14; X0, Y0 = max(0, x0 - p), max(0, y0 - p); z = im[Y0:y1 + p, X0:x1 + p].copy(); k = 3
    b = cv2.resize(z, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC); m = np.zeros(b.shape[:2], np.uint8)
    cv2.grabCut(b, m, ((x0 - X0) * k, (y0 - Y0) * k, (x1 - x0) * k, (y1 - y0) * k), np.zeros((1, 65)), np.zeros((1, 65)), 7, cv2.GC_INIT_WITH_RECT)
    a = np.isin(m, (1, 3)).astype(np.uint8); n, l, st, _ = cv2.connectedComponentsWithStats(a)
    if n > 1: a = np.isin(l, [i for i in range(1, n) if st[i, 4] > .12 * st[1:, 4].max()]).astype(np.uint8)
    a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)); a = bul(a, 1.6)
    a = cv2.resize(kis(a * 1.5 - .35), (z.shape[1], z.shape[0]), interpolation=cv2.INTER_AREA)
    d = np.s_[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0]; return np.dstack([z[d], (a[d] * 255).astype(np.uint8)])
def ortakoy_onar(im, maske):
    """gök maskesinin yediği şerefe kenarları ve köprü kabloları geri gelir, yapıların arasında kalan gündüz göğü silinir"""
    def cok(p, deger, sart=None):
        m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.int32(np.round(p))], 1); m = m > 0
        if sart is not None: m &= sart
        maske[m] = deger
    kutu = lambda a, b, c, d: [(a, b), (c, b), (c, d), (a, d)]
    gri = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    for p in ([(377, 684), (405, 678), (430, 678), (444, 684), (444, 704), (438, 712), (431, 739), (432, 746), (388, 746), (390, 739), (382, 712), (378, 704)], kutu(393, 570, 428, 679), kutu(392, 746, 431, 1000),
              [(203, 726), (217, 721), (249, 721), (263, 726), (263, 745), (258, 752), (251, 781), (252, 785), (213, 785), (214, 781), (208, 752), (203, 745)], kutu(217, 626, 248, 721), kutu(214, 785, 250, 1000)): cok(p, 1)
    cok(kutu(372, 868, 390, 918), 0, gri > 165); cok(kutu(386, 868, 390, 940), 0); cok(kutu(204, 706, 215, 719), 0)
    cok([(717, 893), (722, 901), (719, 907), (721, 917), (725, 921), (725, 929), (737, 939), (749, 954), (749, 936), (747, 925), (747, 912), (735, 885)], 0); cok(kutu(777, 872, 795, 899), 0)
    # köprü: kulenin içi, tabliyenin üstü ve kıyıdaki açıklar gök olur
    cok([(1275, 953), (1304, 952), (1304, 1014), (1275, 1015)], 0, gri > 150); cok([(1275, 1031), (1304, 1029), (1304, 1070), (1275, 1072)], 0, gri > 150)
    cok(kutu(975, 1084, 1027, 1100), 0, gri > 188); cok(kutu(1398, 1048, 1424, 1068), 0, gri > 175)
    for k in ((1388, 928, 1424, 952), (1434, 924, 1452, 936), (1328, 974, 1352, 990), (1402, 974, 1424, 988)): cok(kutu(*k), 0)
    ust = [(801, 1039), (905, 1045), (980, 1051), (1080, 1062), (1150, 1071), (1215, 1077), (1262, 1084)]
    cok(ust + [(1262, 936), (1100, 960), (801, 980)], 0); cok([(1212, 1077), (1235, 1073), (1263, 1071), (1263, 1085)], 1)
    ciz = np.zeros((H, W), np.uint8); kat = lambda p, k: cv2.polylines(ciz, [np.int32(np.array(p) * 8)], False, 255, k, cv2.LINE_AA, 3)
    on, arka = I.KABLO; duz = lambda p, x: float(np.interp(x, [q[0] for q in p], [q[1] for q in p]))
    kat(on, 2); kat(arka, 2)
    ince = np.zeros((H, W), np.uint8)
    for i, x in enumerate(range(985, 1262, 9)): c = arka if i % 2 else on; cv2.line(ince, (x, int(duz(c, x))), (x, int(duz(ust, x))), 170, 1)
    for x, y in I.KOPRU_LAMBA: cv2.line(ciz, (x, y), (x, int(duz(ust, x)) if x < 1262 else y + 15), 235, 1)
    kat([(251, 868), (344, 910)], 2); kat([(251, 902), (334, 932)], 2)
    for x, y in ((261, 872), (272, 912), (306, 893), (315, 926)): cv2.line(ince, (x, y), (x, 1003), 170, 1)
    m = np.maximum(ciz, ince).astype(np.float32) / 255; m[:, 1262:] = 0; sag = np.zeros((H, W), np.uint8); cv2.polylines(sag, [np.int32([(1318 * 8, 944 * 8), (1457 * 8, 1111 * 8)])], False, 235, 1, cv2.LINE_AA, 3); m = np.maximum(m, sag / 255.).astype(np.float32); m[maske > .5] *= .8; e = m[..., None]
    im = (im * (1 - e) + np.array([104, 94, 100]) * e).astype(np.uint8); im[(m > 0) & (maske < .5)] = (104, 94, 100); maske = np.maximum(maske, m)
    # silinen büyük vapurdan kalan direk, pruva ve bayrak
    for (x0, y0, x1, y1), dx in (((1164, 1194, 1204, 1264), -62), ((1414, 1200, 1440, 1228), -40), ((1246, 1132, 1262, 1172), -18)):
        e = np.zeros((H, W), np.float32); e[y0 + 3:y1 - 3, x0 + 3:x1 - 3] = 1; e = bul(e, 2)[y0:y1, x0:x1, None]; im[y0:y1, x0:x1] = im[y0:y1, x0:x1] * (1 - e) + im[y0:y1, x0 + dx:x1 + dx] * e
    return im, maske
figur = {}
yol = 'src/sahne/figurler.json'
if os.path.exists(yol): figur = json.load(open(yol, encoding='utf8'))
for ad in sys.argv[2:] or SAHNE:
    c = SAHNE[ad]; im = M.oku(c['k']); maske = cv2.imread(f"{S}/m/{c['k']}_maske.png", 0).astype(np.float32) / 255
    yar = cv2.imdecode(np.fromfile(f"ARKAPLANLAR/{c['k']}.jpeg", np.uint8), 1).shape[1]
    if yar < 1000: im = np.clip(im + .7 * (im.astype(np.float32) - cv2.GaussianBlur(im, (0, 0), 2.2)), 0, 255).astype(np.uint8)   # yarı boy özgünler biraz keskinleşir
    kesik = {n: kes(im, k) for n, (k, _) in c.get('fig', {}).items()}
    for kutu, kay, al in [(q[:4], q[4:], kes(im, q[:4])[..., 3]) for q in c['sil']] + [(k, kay, kesik[n][..., 3]) for n, (k, kay) in c.get('fig', {}).items() if kay]:
        if kay == (0, 0):                                     # vapur: deniz ve kıyı yatay bantlar halinde, iki yandan
            x0, y0, x1, y1 = kutu; x0 -= 4; x1 += 4
            if x1 < 1100: sol, sag = im[y0:y1, x1 + 2:x1 + 2 + (x1 - x0)], None
            else: sol, sag = im[y0:y1, x0 - 130:x0 - 2], None
            pay = np.concatenate([sol, sol[:, ::-1], sol], 1)[:, :x1 - x0].astype(np.float32); t = np.linspace(0, 1, x1 - x0)[None, :, None]
            kn = kis(np.minimum(t, 1 - t) * 12); im[y0:y1, x0:x1] = (pay * kn + im[y0:y1, x0:x1] * (1 - kn)).astype(np.uint8); continue
        im = doldur(im, kutu, kay, al)
    if ad == 'ortakoy': im, maske = ortakoy_onar(im, maske)
    if ad == 'kasaba': im = cv2.imread(f'{S}/m/kasaba_temiz.png')     # önce: python araclar/15_sehir_temizle.py <geçici>/m/kasaba_temiz.png
    if 'vapur' in kesik: kesik['isik'] = I.vapur_isigi(kesik['vapur'])
    T = max(0, int(np.argmax((maske > .5).sum(1) > 2)) - 6); taban = c['taban']
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32); h, s, v = cv2.split(hsv); B, G, R = [im[..., i].astype(np.float32) for i in range(3)]
    yesil = kis(bul((h > 27) & (h < 88) & (s > 45), 7) * 1.4 - .25)
    # yakınlık: yapının tabanına kadar tek düzlem, ondan sonra öne doğru yaklaşır
    derin = .30 + .70 * kis((yy - taban) / (H - taban)) ** .9
    sal = yesil * c['yesil'] * kis((yy - taban + 500) / 900)
    agac = np.zeros((H, W), np.float32)
    for x0, y0, x1, y1, t, pay in c['agac']:
        m = bul(((np.abs(xx - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 2.6 + (np.abs(yy - (y0 + y1) / 2) / ((y1 - y0) / 2)) ** 2.6) < 1, 10)
        agac = np.maximum(agac, m); sal = np.maximum(sal, m * kis((t - yy) / (t - y0)) ** 1.2 * pay * (.30 + .70 * kis(bul(yesil, 5) * 1.5)))
    su = np.zeros((H, W), np.float32)
    if c.get('su'):
        p = np.zeros((H, W), np.uint8); cv2.fillPoly(p, [np.int32(q) for q in c['su']], 1); su = p.astype(np.float32)
        # sudaki bitkiler: halkanın içinde yalnızca yeşil ve kahverengi pikseller suya sayılmaz
        bitki = cv2.dilate((((h > 22) & (h < 92) & (s > 62)) | (v < 110) | ((h > 150) & (s > 70))).astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
        for x0, y0, x1, y1 in c.get('suHaric', []): su[(((xx - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 2 + ((yy - (y0 + y1) / 2) / ((y1 - y0) / 2)) ** 2 < 1) & bitki] = 0
        tip = c.get('suRenk')
        if tip: su *= cv2.morphologyEx(((B > R + (-22 if tip == 3 else 4)) | ((tip == 2) & (s < 60) & (v > 170))).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
        else: su *= 1 - cv2.dilate(cv2.morphologyEx(((v < 105) & ((h < 24) | (h > 165)) & (s > 40)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), np.ones((9, 9), np.uint8))
        su = cv2.erode(su, np.ones((3, 3))) if tip else cv2.erode(su, np.ones((7, 7)))
        su = bul(su, 1.5 if tip else 4); sal *= 1 - kis(su * 2)
    sal = bul(sal, 6) * maske
    gri = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
    # kar: yatay yüzeyler ve aydınlık üst kenarlar; su açık kalır
    L = gri / 255; yerel = kis(.5 + (bul(L, 2) - bul(L, 28)) * 2.6); ust = kis((bul(L, 1.5) - bul(np.roll(L, 9, 0), 3)) * 3 + .30)
    yer = kis((yy - taban) / 160); kar = (yer * (.55 + .35 * yerel) + (1 - yer) * (.12 + .60 * ust * yerel + .30 * yesil)) * (1 - .55 * kis((.36 - bul(L, 2.5)) / .22)) * (1 - kis(su * 2))
    sis = .04 + .96 * kis((yy - (taban - 600)) / (H - taban + 600)) ** .95
    os.makedirs(f'assets/manzara/{ad}', exist_ok=True); D = f'assets/manzara/{ad}/'
    # kenarda gök rengi kalmasın: saydam kıyı pikselleri içteki renkle doldurulur
    ic = (maske > .93).astype(np.float32); pay = bul(ic, 2.5) + 1e-3; dol = np.dstack([bul(im[..., i] * ic, 2.5) / pay for i in range(3)]); a = bul(maske, .8); a = kis(a * 1.25 - .22)
    ren = np.where((maske > .93)[..., None], im, np.where((pay > .02)[..., None], dol, im)).clip(0, 255).astype(np.uint8); 
    if c['k'] == 'ortakoy_camii': ren = np.where(((yy < 1140) & (maske > .03) & (maske < .93) & (pay < .25))[..., None], np.array([120, 105, 110], np.uint8), ren).astype(np.uint8); a = np.maximum(a, np.where(yy < 1140, maske, 0))
    cv2.imencode('.webp', np.dstack([ren, (a * 255).astype(np.uint8)])[T:], [cv2.IMWRITE_WEBP_QUALITY, 84])[1].tofile(D + 'manzara.webp')
    hy = (H - T) // 2; k = lambda a: cv2.resize((kis(a[T:]) * 255).astype(np.uint8), (765, hy), interpolation=cv2.INTER_AREA)
    for n, q in (('harita', np.dstack([k(derin), k(sal) * 0, k(sal) // 4 * 4])), ('ortu', np.dstack([k(su), k(sis), k(bul(kar, 2)) // 12 * 12]))): cv2.imwrite(D + n + '.png', q, [cv2.IMWRITE_PNG_COMPRESSION, 9])
    f = {'ust': T, 'boy': H - T}
    if kesik:
        gen = sum(q.shape[1] + 4 for q in kesik.values()); yuk = max(q.shape[0] for q in kesik.values()); atlas = np.zeros((2 * yuk + 4, gen, 4), np.uint8); x = 0; f['figur'] = {}; f['atlas'] = [gen, 2 * yuk + 4]
        for n, q in kesik.items():                            # alt sıra aynalanmış halleri
            atlas[:q.shape[0], x:x + q.shape[1]] = q; atlas[yuk + 4:yuk + 4 + q.shape[0], x:x + q.shape[1]] = q[:, ::-1]; f['figur'][n] = [x, 0, q.shape[1], q.shape[0]]; x += q.shape[1] + 4
        cv2.imencode('.webp', atlas, [cv2.IMWRITE_WEBP_QUALITY, 90])[1].tofile(D + 'figur.webp')
    figur[ad] = f
    # kütüphane kapağı: özgün gökyüzüyle, yapıyı ortalayan kesit
    ham = M.oku(c['k']); u = max(0, T - 120); cv2.imencode('.webp', cv2.resize(ham[u:u + 1912], (480, 600), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 80])[1].tofile(D + 'kapak.webp')
    # göz denetimi
    g = im.copy(); g[..., 0] = np.maximum(g[..., 0], su * 255); g[..., 2] = np.maximum(g[..., 2], sal * 255)
    cv2.imencode('.jpg', cv2.resize(np.hstack([im[T:], g[T:]]), None, fx=.33, fy=.33, interpolation=3))[1].tofile(f'{S}/m/{ad}_d.jpg')
    print(ad, T, {n: q.shape[:2] for n, q in kesik.items()}, os.path.getsize(D + 'manzara.webp') // 1024, 'KB')
with open(yol, 'w', encoding='utf8', newline='\n') as f: json.dump(figur, f, ensure_ascii=False)
for ad in sys.argv[2:] or SAHNE: I.harita(ad)
