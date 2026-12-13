"""Doğa seslerini sıfırdan üretir (kayıt kullanılmaz, telif yoktur): rüzgâr, kuşlar, cırcır böcekleri.
Her dosyanın başı ve sonu sessizliğe yakın biter; cihaz döngüde küçük bir boşluk bıraksa bile duyulmaz."""
import numpy as np, sys
from scipy.io import wavfile
F = 22050; r = np.random.default_rng(7)
def gurultu(n, egri):
    """istenen tayfta, başı sonuna eklenebilen gürültü"""
    f = np.fft.rfftfreq(n, 1 / F); s = egri(np.maximum(f, 1)) * np.exp(1j * r.uniform(0, 2 * np.pi, len(f))); x = np.fft.irfft(s, n); return x / np.abs(x).std()
def yavas(n, hiz):
    """0..1 arasında ağır ağır dalgalanan zarf"""
    f = np.fft.rfftfreq(n, 1 / F); s = np.where((f > 0) & (f < hiz), 1 / np.maximum(f, .02) ** .5, 0) * np.exp(1j * r.uniform(0, 2 * np.pi, len(f)))
    x = np.fft.irfft(s, n); x = (x - x.min()) / (x.max() - x.min()); return x
bant = lambda a, b, e=2: lambda f: 1 / (1 + (a / f) ** (2 * e)) / (1 + (f / b) ** (2 * e))
def kenar(x, sn):
    n = int(sn * F); w = .5 - .5 * np.cos(np.linspace(0, np.pi, n)); x[:n] *= w; x[-n:] *= w[::-1]; return x
def yanki(x, sn, pay):
    """açık alan yankısı; sondan taşan kuyruk başa sarılır"""
    n = len(x); m = int(sn * F); k = r.normal(size=m) * np.exp(-np.linspace(0, 7, m)); K = np.fft.rfft(np.r_[k, np.zeros(n - m)]); f = np.fft.rfftfreq(n, 1 / F)
    y = np.fft.irfft(np.fft.rfft(x) * K / (1 + (f / 3200) ** 2), n); return x + y / (np.abs(y).max() + 1e-9) * np.abs(x).max() * pay
def yaz(ad, x, tepe):
    x = x / np.abs(x).max() * tepe; wavfile.write(f'assets/ses/{ad}.wav', F, (x * 32767).astype(np.int16)); print(ad, f'{len(x)/F:.0f} sn  rms {20*np.log10(x.std()):.1f} dB  tepe {20*np.log10(tepe):.1f} dB')

# rüzgâr: uğultu + yaprak hışırtısı, aynı esintiyle kabarır
n = 26 * F; e = yavas(n, .22); e2 = np.roll(e, int(.35 * F))
ses = gurultu(n, lambda f: bant(90, 420)(f) * f ** -.6) * (.25 + .75 * e ** 1.5) + .30 * gurultu(n, lambda f: bant(700, 2600, 1)(f) * f ** -.7) * (.10 + .90 * e2 ** 2.2)
yaz('ruzgar', kenar(ses, 2.2), .55)

def ot(sure, f0, f1, egri=0., titre=(0, 0), armonik=.12):
    """tek ıslık: frekansı f0→f1 kayar, yay çizer, isterse titrer"""
    m = int(sure * F); t = np.linspace(0, 1, m); f = f0 + (f1 - f0) * t + egri * np.sin(np.pi * t) + titre[1] * np.sin(2 * np.pi * titre[0] * t * sure)
    a = 2 * np.pi * np.cumsum(f) / F; z = np.sin(np.pi * t) ** 1.3; return (np.sin(a) + armonik * np.sin(2 * a)) * z
n = 44 * F; x = np.zeros(n)
def koy(s, sn, g): i = int(sn * F); x[i:i + len(s)] += s[:max(0, n - i)] * g
def ispinoz(t0, g):                                      # alçalan kısa dizi
    for i in range(r.integers(5, 8)): koy(ot(.075 + .006 * i, 3900 - 170 * i, 3350 - 170 * i, 180), t0 + i * .125, g * (.6 + .08 * i))
def bulbul(t0, g):                                       # uzun yumuşak ıslıklar, ardından tril
    for i in range(3): koy(ot(.26, 2350 + 40 * i, 2500 + 40 * i, 90), t0 + i * .42, g * (.45 + .18 * i))
    koy(ot(.62, 2900, 2750, 0, (21, 190)), t0 + 1.42, g * .8)
def serce(t0, g):
    for i in range(r.integers(2, 5)): koy(ot(.06, 3300, 4000, 420, armonik=.2), t0 + i * r.uniform(.2, .34), g * r.uniform(.5, .9))
def kumru(t0, g):                                        # uzaktan "gu-guuk-guk"
    for d, u, f in ((0, .22, 520), (.34, .55, 560), (1.02, .30, 515)): koy(ot(u, f * .96, f, 22, armonik=.05), t0 + d, g)
olay = [(1.5, ispinoz, .55), (5.2, serce, .30), (8.0, bulbul, .50), (12.6, kumru, .60), (16.4, ispinoz, .34), (19.3, serce, .42), (22.4, bulbul, .30), (26.8, kumru, .42), (29.6, ispinoz, .50), (33.0, serce, .26), (35.2, bulbul, .44), (40.0, ispinoz, .26)]
for t0, fn, g in olay: fn(t0 + r.uniform(-.2, .2), g)
f = np.fft.rfftfreq(n, 1 / F); x = np.fft.irfft(np.fft.rfft(x) / np.sqrt(1 + (f / 4200) ** 4), n)     # uzaklık: tiz yumuşar
yaz('kuslar', kenar(yanki(x, 1.5, .34), .6), .42)

# gece: üç cırcır böceği, her biri kendi ritminde; yanında çok hafif gece havası
n = 32 * F; t = np.arange(n) / F; x = np.zeros(n)
for fr, sn, g, bas in ((3900, .92, .30, .0), (4250, 1.31, .20, .4), (3650, 1.77, .16, .9)):
    for i in range(int((31 - bas) / sn)):
        if r.random() < .14: continue
        for j in range(4): koy(ot(.034, fr, fr * .99, armonik=.04), .5 + bas + i * sn + j * .052, g * (.7 + .1 * j) * (.75 + .25 * np.sin(i * .5 + fr)))
f = np.fft.rfftfreq(n, 1 / F); x = np.fft.irfft(np.fft.rfft(x) / np.sqrt(1 + (f / 3600) ** 4), n)
x = yanki(x, .9, .30); x += gurultu(n, lambda f: bant(120, 380)(f) * f ** -.5) * .012 * (.5 + .5 * yavas(n, .2))
yaz('gece', kenar(x, 1.0), .34)
