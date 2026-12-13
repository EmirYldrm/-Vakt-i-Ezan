import test from 'node:test';
import assert from 'node:assert/strict';
import { gokDurumu } from '../src/sahne/gokyuzu';
import { vakitDurumu } from '../src/vakit/durum';
import { SEHIRLER } from '../src/veri/sehirler';

const ayar = { yontem: 'diyanet', ikindiGolge: 1, duzeltme: {} } as const;
const IST = { enlem: 41.01, boylam: 28.98 };
const g = (s: string) => gokDurumu(new Date(s), IST, 'herGece');

test('güneş sabah solda, öğlen tepede, akşam sağda', () => {
  assert.ok(g('2026-12-13T08:25:00+03:00').gunesT < 0.05);
  assert.ok(Math.abs(g('2026-12-13T12:58:00+03:00').gunesT - 0.5) < 0.02);
  assert.ok(g('2026-12-13T17:30:00+03:00').gunesT > 0.95);
});
test('ay akşam soldan doğar, sabah sağdan batar', () => {
  assert.ok(g('2026-12-13T17:50:00+03:00').ayT < 0.05);
  assert.ok(g('2026-12-14T08:00:00+03:00').ayT > 0.95);
});
test('bütün şehirlerde, yıl boyunca her saat geçerli bir sahne ve sıralı vakitler', () => {
  const uc = { ad: 'Tromsø', ulke: 'Norveç', enlem: 69.65, boylam: 18.96, dilim: 'Europe/Oslo' };
  for (const s of [...SEHIRLER.filter((_, i) => i % 6 === 0 || i > 80), uc])
    for (let gun = 0; gun < 365; gun += 13)
      for (let saat = 0; saat < 24; saat += 5) {
        const an = new Date(Date.UTC(2026, 0, 1 + gun, saat, 17));
        for (const mod of ['herGece', 'gercek'] as const) {
          const d = gokDurumu(an, s, mod);
          for (const [k, v] of Object.entries(d)) for (const x of [v].flat()) if (typeof x === 'number') assert.ok(Number.isFinite(x), `${s.ad} ${an.toISOString()} ${k}`);
        }
        const v = vakitDurumu(an, s, ayar);
        assert.ok(v.simdikiAn <= an && v.siradakiAn > an, s.ad);
        const l = Object.values(v.bugun).map(Number);
        for (let i = 1; i < 6; i++) assert.ok(l[i] >= l[i - 1], `${s.ad} ${an.toISOString()} sıra ${l.map((x) => new Date(x).toISOString())}`);
      }
});
