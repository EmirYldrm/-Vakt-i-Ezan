"""Varsayılan köy manzarasının kütüphane kapağı: ikindi dokusu + gökyüzü geçişi + bulut."""
import cv2, numpy as np
o = cv2.imread('assets/sahne/ikindi.webp', cv2.IMREAD_UNCHANGED).astype(np.float32); G, Y, x0, gok = 1000, 1250, 480, 470
t = np.linspace(0, 1, gok + 260)[:, None, None]; hex_ = lambda h: np.array([int(h[i:i + 2], 16) for i in (5, 3, 1)], np.float32)
r = [hex_(h) for h in ('#5b8dc4', '#86abd0', '#dfc6ac', '#fcd28f')]; s = t * 3
sky = np.select([s < 1, s < 2], [r[0] + (r[1] - r[0]) * s, r[1] + (r[2] - r[1]) * (s - 1)], r[2] + (r[3] - r[2]) * (s - 2)); im = np.zeros((Y, G, 3), np.float32); im[:] = r[3]; im[:len(sky)] = sky
b = cv2.imread('assets/sahne/bulut_yakin.png').astype(np.float32)[:gok, 300:300 + G] / 255; a = b[..., 1:2] * .95 * np.clip((gok - np.arange(gok)) / 110, 0, 1)[:, None, None]     # G yoğunluk, R ışık
im[:gok] = im[:gok] * (1 - a) + (hex_('#cfa9a6') * (1 - b[..., 2:3]) + hex_('#fff0cd') * b[..., 2:3]) * a
m = o[:Y - gok, x0:x0 + G]; a = m[..., 3:] / 255; im[gok:] = im[gok:] * (1 - a) + m[..., :3] * a
cv2.imwrite('assets/sahne/kapak.webp', cv2.resize(im.clip(0, 255).astype(np.uint8), (480, 600), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 82])
