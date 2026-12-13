import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { Ayarlar } from '../src/hizmet/ayarlar';
import { DERINLIK_KATSAYI } from '../src/hizmet/gorunum';
import { widgetTakvimi } from '../src/hizmet/widgetTakvimi';
import { ISTANBUL } from '../src/veri/sehirler';

const a = { konum: ISTANBUL, yontem: 'diyanet', ikindiGolge: 1, duzeltme: {} } as Ayarlar;

test('widget takvimi kesintisiz ilerler', () => {
  for (const simdi of ['2026-06-15T20:45:20+03:00', '2026-12-31T23:59:30+03:00', '2026-12-13T00:30:00+03:00'].map((s) => new Date(s))) {
    const l = widgetTakvimi(a, 60, simdi);
    assert.ok(l.length >= 59 * 6, String(l.length));   // gün sonunda bile 59 gün ileri
    assert.ok(l[0].an > simdi.getTime() && l[0].bas <= simdi.getTime(), 'ilk kayıt şu anı kapsar');
    l.forEach((v, i) => {
      assert.match(v.ad, /^\p{Lu}\p{Ll}+[ae]$/u);   // "Akşama", "Öğleye"
      assert.ok(v.an > v.bas);
      if (i) assert.equal(v.bas, l[i - 1].an);
    });
  }
});
test('Android widget tek hücrelik kalır', () => {
  const x = readFileSync('modules/vakit-widget/android/src/main/res/xml/vakit_widget_bilgi.xml', 'utf8');
  for (const s of ['targetCellWidth="1"', 'targetCellHeight="1"', 'resizeMode="none"', 'minWidth="40dp"', 'minHeight="40dp"']) assert.ok(x.includes(s), s);
});
test('Android widget yalnızca vakti ve kalan süreyi gösterir', () => {
  const d = readFileSync('modules/vakit-widget/android/src/main/res/layout/vakit_widget.xml', 'utf8');
  assert.ok(!d.includes('Chronometer'), 'saniye sayan sayaç yok');
  assert.deepEqual([...d.matchAll(/<TextView android:id="@\+id\/(\w+)"/g)].map((m) => m[1]), ['baslik', 'kalan']);
});
test('eğim kademeleri eşit aralıklarla artar', () => {
  assert.deepEqual(Object.values(DERINLIK_KATSAYI), [0, 1, 2, 3, 4]);
});
