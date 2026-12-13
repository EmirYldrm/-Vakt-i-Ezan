"""Hareket haritasını (harita.png) iyileştirir: R = rüzgârda salınma payı, B = yakınlık. G (gece ışıkları) korunur.
Çiçek başları renginden tek tek bulunur; ağaç ve çalılar kökten tepeye artan payla salınır.
Derinlikte cami, ağaçlar ve çalılar kendi tabanlarının uzaklığında tek parça durur; eğince bükülmezler."""
import cv2, numpy as np
o = cv2.imread('assets/sahne/ogle.webp', cv2.IMREAD_UNCHANGED); H, W = o.shape[:2]
eski = cv2.imread('assets/sahne/harita.png')
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
bul = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)
hsv = cv2.cvtColor(o[..., :3], cv2.COLOR_BGR2HSV).astype(np.float32); h, s, v = cv2.split(hsv)
kis = lambda a: np.clip(a, 0, 1)

# ağaç ve çalılar: (x0, y0, x1, y1, taban, salınım payı, kenar yumuşaklığı)
BITKI = [
    (20, 270, 306, 500, 556, .95, 10), (238, 440, 500, 600, 612, .5, 9), (-70, 392, 95, 575, 590, .4, 9),
    (840, 300, 1040, 490, 500, .7, 8), (1356, 212, 1416, 440, 460, .8, 4), (1412, 262, 1466, 440, 460, .75, 4),
    (1462, 318, 1610, 480, 500, .5, 8), (1362, 418, 1530, 545, 552, .3, 8), (588, 412, 636, 528, 538, .55, 4),
    (628, 430, 740, 538, 550, .4, 5), (734, 424, 846, 520, 530, .4, 5), (1204, 540, 1610, 775, 790, .85, 10),
    (0, 840, 235, 1110, 1150, .6, 16),
]
zemin = kis((yy - 80) / (1420 - 80)) ** .95          # aşağı indikçe yaklaşır
derin = .03 + .97 * zemin
sal = np.zeros((H, W), np.float32)
for x0, y0, x1, y1, t, pay, yum in BITKI:
    cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
    m = bul(((np.abs(xx - cx) / rx) ** 2.5 + (np.abs(yy - cy) / ry) ** 2.5) < 1, yum)
    sal = np.maximum(sal, m * kis((t - yy) / (t - y0)) ** 1.25 * pay)
    dt = .03 + .97 * kis((min(t, 1180) - 80) / 1340) ** .95
    k = kis(m * 1.6); derin = derin * (1 - k) + dt * k
# cami ve minare tek düzlemde
cami = np.zeros((H, W), np.float32)
cv2.fillPoly(cami, [np.array([[852, 555], [852, 490], [948, 400], [1040, 360], [1072, 350], [1072, 190], [1084, 130], [1101, 15], [1119, 130],
                              [1132, 190], [1132, 355], [1140, 325], [1242, 225], [1345, 325], [1392, 385], [1392, 555]], np.int32)], 1)
cami = kis(bul(cami, 5) * 1.5); dc = .03 + .97 * kis((545 - 80) / 1340) ** .95
# derinlikte pay bırakılır: kayarken minarenin ince ucu ve kubbe kenarı bükülmesin
genis = cv2.dilate((cami > .5).astype(np.uint8), np.ones((1, 57), np.uint8)); genis[:60, 1060:1142] = 1
genis = kis(bul(genis, 7) * 1.4); derin = derin * (1 - genis) + dc * genis

# çayır: çim dokusu + tek tek çiçek başları
yesil = kis(bul((h > 24) & (h < 80) & (s > 55), 10) * 1.3 - .15)
yakin = kis((yy - 560) / 640)
cim = yesil * (.10 + .42 * yakin) * (yy > 545)
yerel = bul(s, 26)
cicek = (((s < 62) & (v > 196)) | ((h > 12) & (h < 30) & (s > 120) & (v > 205)) | (((h > 140) | (h < 8)) & (s > 48) & (v > 150)) | ((h > 125) & (h <= 140) & (s > 40) & (v > 150))) & (yy > 720)
cicek = cv2.morphologyEx(cicek.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, et, ist, _ = cv2.connectedComponentsWithStats(cicek)
bas = np.zeros((H, W), np.uint8)
for i in range(1, n):
    x, y, w, hh, a = ist[i]
    if 18 < a < 5200 and w < 130 and hh < 130: bas[et == i] = 255       # taş ve patika büyük parçalardır, dışarıda kalır
buyuk = cv2.dilate(bas, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
# sap: başın altına doğru azalan pay
sap = np.zeros((H, W), np.float32); b = bul(buyuk / 255., 5)
for d, p in ((0, 1.), (14, .86), (30, .66), (48, .44), (68, .24)):
    sap = np.maximum(sap, np.roll(b, d, 0) * p)
tas = bul(((xx > 1370) & (yy > 862) & (yy < 928)) | ((xx < 350) & (yy > 1335) & (yy < 1440)), 10)
cayir = np.maximum(cim, sap * (yy > 560) * (.45 + .55 * yakin)) * (1 - kis(tas * 1.2)) * (1 - cami)
sal = np.maximum(sal * (1 - kis(cami * 1.2) * (yy < 560)), cayir)
sal = bul(sal, 6); derin = bul(derin, 3)
k = (eski.shape[1], eski.shape[0]); kucult = lambda a: cv2.resize((kis(a) * 255).astype(np.uint8), k, interpolation=cv2.INTER_AREA)
cv2.imwrite('assets/sahne/harita.png', np.dstack([kucult(derin), eski[..., 1], kucult(sal)]), [cv2.IMWRITE_PNG_COMPRESSION, 9])
print('çiçek sayısı', len(np.unique(et[bas > 0])))
