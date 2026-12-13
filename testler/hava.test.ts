import assert from 'node:assert/strict';
import test from 'node:test';
import { havaAdresi, havaCevir, havaRuzgari, SAKIN } from '../src/hizmet/havaCevir';

const yanit = (weather_code: number, ek = {}) => ({ current: { temperature_2m: 12.4, weather_code, cloud_cover: 80, wind_speed_10m: 14, ...ek } });
const KODLAR = [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 97, 99];

test('bütün hava kodları geçerli bir sahneye çevrilir', () => {
  for (const k of KODLAR) {
    const h = havaCevir(yanit(k), 5)!;
    assert.ok(h.ad.length > 2 && h.ad.length <= 17, `${k}: ${h.ad} başlığa sığmaz`);
    assert.equal(h.sicaklik, 12);
    for (const [ad, v] of Object.entries(h.sahne)) assert.ok(v >= 0 && v <= 1, `${k} ${ad}=${v}`);
    assert.ok(!(h.sahne.yagmur && h.sahne.kar), `${k}: yağmur ve kar aynı anda olmaz`);
  }
});
test('açık gök açık, yağmur kapalı, şiddet arttıkça yağış artar', () => {
  assert.equal(havaCevir(yanit(0, { cloud_cover: 0 }), 0)!.sahne.kapali, 0);
  const [a, b, c] = [61, 63, 65].map((k) => havaCevir(yanit(k), 0)!.sahne);
  assert.ok(a.yagmur < b.yagmur && b.yagmur < c.yagmur && a.kapali > 0.6);
  assert.equal(havaCevir(yanit(95), 0)!.sahne.firtina, 1);
});
test('bozuk yanıt uygulamayı bozmaz', () => {
  for (const y of [null, undefined, {}, 'x', { current: null }, { current: {} }, { current: { temperature_2m: 'a', weather_code: 1 } }, { error: true, reason: 'x' }])
    assert.equal(havaCevir(y, 0), null);
  assert.equal(havaCevir(yanit(1234), 0)!.tur, 'parcali');
  assert.ok(Object.is(havaCevir(yanit(0, { temperature_2m: -0.3 }), 0)!.sicaklik, 0));
});
test('konum yuvarlanarak gönderilir, rüzgâr sınırlıdır', () => {
  const u = havaAdresi(41.01234, 28.97812);
  assert.ok(u.includes('latitude=41.0&longitude=29.0&') && !u.includes('41.01'));
  assert.equal(havaRuzgari(null), 1);
  for (const r of [0, 10, 40, 200]) { const k = havaRuzgari({ ...havaCevir(yanit(0), 0)!, ruzgar: r }); assert.ok(k >= 0.75 && k <= 1.7); }
  assert.equal(SAKIN.yagmur, 0);
});
