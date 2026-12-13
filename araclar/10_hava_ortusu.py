"""Hava örtüsü haritası (ortu.png): R = karın tutunma payı, G = sis için yakınlık. Cami sınırı GrabCut ile bulunur."""
import cv2, numpy as np
o = cv2.imread('assets/sahne/ogle.webp', cv2.IMREAD_UNCHANGED); H, W = o.shape[:2]; b = o[..., :3]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
bul = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s); kis = lambda a: np.clip(a, 0, 1)
x0, x1, y1 = 820, 1430, 590                                       # caminin bulunduğu pencere
poli = np.zeros((H, W), np.uint8)
cv2.fillPoly(poli, [np.array([[870, 560], [870, 490], [985, 410], [1040, 385], [1074, 375], [1074, 185], [1086, 125], [1101, 8], [1117, 125], [1130, 185], [1130, 400],
                              [1165, 320], [1200, 270], [1242, 240], [1284, 262], [1325, 320], [1345, 375], [1392, 400], [1392, 550], [1300, 565]], np.int32)], 1)
m = np.full((H, W), cv2.GC_BGD, np.uint8)
m[cv2.dilate(poli, np.ones((15, 15), np.uint8)) > 0] = cv2.GC_PR_BGD; m[poli > 0] = cv2.GC_PR_FGD
hsv = cv2.cvtColor(b, cv2.COLOR_BGR2HSV).astype(np.float32); h, s, v = cv2.split(hsv)
tas = (h < 24) & (b[..., 2].astype(int) > b[..., 0].astype(int) + 12)
m[(poli > 0) & (cv2.erode(tas.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0)] = cv2.GC_FGD
m[(o[..., 3] < 40) & (poli == 0)] = cv2.GC_BGD
z = np.s_[0:y1, x0:x1]; pencere = b[z].copy(); mm = m[z].copy()
cv2.grabCut(pencere, mm, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
cami = np.zeros((H, W), np.float32); cami[z] = np.isin(mm, (1, 3)); cami = cv2.morphologyEx(cami, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); cami = bul(cami, 1.2)

isik = cv2.cvtColor(b, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
yerel = kis(.5 + (bul(isik, 2) - bul(isik, 28)) * 2.6)            # çevresinden aydınlık olan yüz göğe bakar, kar orada tutunur
kar = .50 + .50 * yerel
kar = np.maximum(kar, .80 * (yy > 520)) * (.90 + .10 * kis((isik - .15) * 4))
koyu = kis((.36 - bul(isik, 2.5)) / .22); kar *= 1 - .60 * koyu     # yaprak araları ve gölgeler açık kalır
cati = bul(((h < 13) | (h > 172)) & (s > 85) & (cami > .5), 2)      # kiremit ve kubbe
ust = kis((bul(isik, 1.5) - bul(np.roll(isik, 9, 0), 3)) * 3 + .35)
kar = kar * (1 - cami) + cami * (cati * (.45 + .45 * ust) + (1 - cati) * .10)
yakin = .03 + .97 * kis((yy - 80) / 1340) ** .95; yakin = yakin * (1 - cami) + .42 * cami
k = (765, 738); kucult = lambda a: cv2.resize((kis(a) * 255).astype(np.uint8), k, interpolation=cv2.INTER_AREA)
cv2.imwrite('assets/sahne/ortu.png', np.dstack([np.zeros((738, 765), np.uint8), kucult(yakin), kucult(kar)]), [cv2.IMWRITE_PNG_COMPRESSION, 9])
