import assert from 'node:assert/strict';
import test from 'node:test';
import { KADEMELER, kademeBul, kademeDene, kareSay, YENI_SAYAC } from '../src/sahne/kalite';

/** Verilen kare sürelerini oynatır, toplam inilen kademeyi ve ilk inişe kadar geçen süreyi döndürür */
function oynat(sure: (i: number) => number, ms: number, hiz = 30) {
  let s = YENI_SAYAC, inen = 0, t = 0, ilk = 0;
  for (let i = 0; t < ms; i++) { const g = sure(i); t += g; const r = kareSay(s, g, 1000 / hiz); s = r.s; inen += r.in; if (r.in && !ilk) ilk = t; }
  return { inen, ilk };
}
test('akıcı telefonda kalite düşmez', () => {
  assert.equal(oynat(() => 33.3, 60_000).inen, 0);
  assert.equal(oynat((i) => (i % 2 ? 41.7 : 25), 60_000).inen, 0);          // 90 ve 120 Hz ekranda oynayan aralık
  assert.equal(oynat((i) => (i % 20 ? 33.3 : 180), 60_000).inen, 0);        // ara sıra takılma
});
test('donan telefonda birkaç saniyede hafifler', () => {
  const agir = oynat(() => 200, 5_000);
  assert.ok(agir.inen >= 2 && agir.ilk < 4_000, JSON.stringify(agir));
  assert.ok(oynat(() => 66.7, 6_000).inen === 1);
});
test('arka plandan dönüş yavaşlık sayılmaz', () => {
  assert.equal(oynat((i) => (i % 40 === 39 ? 10_000 : 33.3), 120_000).inen, 0);
});
test('her kademe bir öncekinden hafif', () => {
  const yuk = KADEMELER.map((k) => k.yogunluk ** 2 * k.hiz);
  yuk.forEach((y, i) => i && assert.ok(y < yuk[i - 1] * 0.6));
  assert.equal(kademeBul('oto', 9), KADEMELER.length - 1);
  assert.equal(kademeBul('yuksek', 3), 0);
});
test('düşen kalite üç gün sonra bir kademe yeniden denenir', () => {
  const g = 86_400_000, simdi = 1_800_000_000_000;
  assert.equal(kademeDene(2, simdi - 4 * g, simdi), 1);
  assert.equal(kademeDene(2, simdi - 2 * g, simdi), 2);
  assert.equal(kademeDene(0, 0, simdi), 0);
  assert.equal(kademeDene(4, simdi + 90 * g, simdi), 3);   // saati ileri alınmış telefon takılı kalmaz
});
