import assert from 'node:assert/strict';
import test from 'node:test';
import { enYakinSehir, havaAdresi, havaRuzgari, havaYap, SAKIN, simdikiHava, tahminDenetle, type Satir } from '../src/hizmet/havaCevir';
import { metKodu } from '../sunucu/src/met';
import { SEHIRLER, sehirKimligi } from '../src/veri/sehirler';

const KODLAR = [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 68, 69, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 97, 99];
const SAAT = 3_600_000, BAS = 499_000, AN = BAS * SAAT;
const tablo = (n = 48, kod = 0): Satir[] => Array.from({ length: n }, (_, i) => [BAS + i, 10 + i, 20, 12, kod]);

test('bütün hava kodları geçerli bir sahneye çevrilir', () => {
  for (const k of KODLAR) {
    const h = havaYap(k, 12.4, 80, 14, 5);
    assert.ok(h.ad.length > 2 && h.ad.length <= 17, `${k}: ${h.ad} başlığa sığmaz`);
    assert.equal(h.sicaklik, 12);
    for (const [ad, v] of Object.entries(h.sahne)) assert.ok(v >= 0 && v <= 1, `${k} ${ad}=${v}`);
    assert.ok(!(h.sahne.yagmur && h.sahne.kar), `${k}: yağmur ve kar aynı anda olmaz`);
  }
  // Sunucunun gönderebileceği her kodu uygulama tanır
  for (const s of ['clearsky', 'fog', 'lightsleet', 'heavysleetshowers', 'lightssnowshowersandthunder', 'heavyrainandthunder', 'snowshowers'])
    assert.ok(tahminDenetle({ v: 1, s: tablo(3, metKodu(s)!) }, 'x', AN), s);
});
test('açık gök açık, yağmur kapalı, şiddet arttıkça yağış artar', () => {
  assert.equal(havaYap(0, 5, 0, 5, 0).sahne.kapali, 0);
  const [a, b, c] = [61, 63, 65].map((k) => havaYap(k, 5, 80, 5, 0).sahne);
  assert.ok(a.yagmur < b.yagmur && b.yagmur < c.yagmur && a.kapali > 0.6);
  assert.equal(havaYap(95, 5, 80, 5, 0).sahne.firtina, 1);
  assert.ok(Object.is(havaYap(0, -0.3, 0, 5, 0).sicaklik, 0));
  assert.equal(havaRuzgari(null), 1);
  for (const r of [0, 10, 40, 200]) { const k = havaRuzgari(havaYap(0, 5, 0, r, 0)); assert.ok(k >= 0.75 && k <= 1.7); }
  assert.equal(SAKIN.yagmur, 0);
});
test('tahmin saat saat ilerler, 24 saat sonra gösterilmez', () => {
  const t = tahminDenetle({ v: 1, s: tablo() }, 'ankara', AN)!;
  assert.equal(simdikiHava(t, AN)!.sicaklik, 10);
  assert.equal(simdikiHava(t, AN + 5.6 * SAAT)!.sicaklik, 16);
  assert.equal(simdikiHava(t, AN + 24 * SAAT)!.sicaklik, 34);
  assert.equal(simdikiHava(t, AN + 24.1 * SAAT), null);
  assert.equal(simdikiHava(t, AN - SAAT), null);
});
test('bozuk ya da kötü niyetli sunucu cevabı uygulamaya giremez', () => {
  const r = (x: unknown[]) => ({ v: 1, s: [x] });
  for (const y of [null, undefined, {}, 'x', [], { v: 2, s: tablo() }, { v: 1 }, { v: 1, s: [] }, { v: 1, s: 'abc' }, { v: 1, s: tablo(101) }, r([BAS, 1, 2, 3]), r([BAS, '<b>', 2, 3, 0]), r([BAS, 1e9, 2, 3, 0]), r([BAS, 1, -5, 3, 0]),
    r([BAS, 1, 2, 3, 1234]), r([BAS, 1, 2, 3, 'constructor']), r([BAS + 0.5, 1, 2, 3, 0]), r([BAS, null, 2, 3, 0]), r([BAS, NaN, 2, 3, 0]), { v: 1, s: [tablo()[1], tablo()[0]] }, { v: 1, s: [null] }, { hata: 'x' }])
    assert.equal(tahminDenetle(y, 'ankara', AN), null, JSON.stringify(y)?.slice(0, 60));
});
test('en yakın şehir telefonda bulunur; adreste koordinat yoktur', () => {
  for (const s of SEHIRLER) assert.equal(enYakinSehir(s), sehirKimligi(s), s.ad);
  assert.equal(enYakinSehir({ enlem: 41.0082, boylam: 28.9784 }), 'istanbul');
  assert.equal(enYakinSehir({ enlem: 36.742, boylam: 29.918 }), 'antalya');        // Elmalı
  assert.equal(enYakinSehir({ enlem: 0, boylam: -150 }), null);                    // okyanus ortası
  assert.equal(enYakinSehir({ enlem: 64.14, boylam: -21.94 }), null);              // Reykjavik: listede yakını yok
  // Türkiye'nin uç noktaları da bir ile bağlanır
  for (const [enlem, boylam] of [[40.19, 25.9], [36.15, 29.58], [36.08, 32.83], [39.65, 44.81], [37.3, 44.79], [41.52, 41.55], [42.02, 35.15], [38.63, 43.9]]) assert.ok(enYakinSehir({ enlem, boylam }), `${enlem},${boylam}`);
  assert.equal(havaAdresi('https://h.test', 'istanbul'), 'https://h.test/v1/hava/istanbul');
});
