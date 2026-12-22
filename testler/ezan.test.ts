import assert from 'node:assert/strict';
import test from 'node:test';
import { EZAN_BITTI, EZAN_SURESI, havadakiler, SURU_OMRU } from '../src/sahne/ezan';

test('güvercinler ezandan sonra beş dakika boyunca ara vermeden uçar', () => {
  assert.equal(EZAN_SURESI, 300);
  for (let sn = 0; sn < EZAN_SURESI - SURU_OMRU; sn += 0.5) assert.ok(havadakiler(sn).length >= 1, `${sn}`);
});
test('süre dolunca havada yarım kalan güvercin olmaz', () => {
  assert.deepEqual(havadakiler(EZAN_SURESI), []);
  assert.deepEqual(havadakiler(EZAN_BITTI), []);
  for (const [n] of havadakiler(EZAN_SURESI - 0.1)) assert.ok(n * 10 + SURU_OMRU <= EZAN_SURESI);
});
test('tanıtımda 30. saniyeden 270. saniyeye geçiş görünmez', () => {
  const g = (sn: number) => havadakiler(sn).map(([n, u]) => [n % 4, Math.round(u * 100)]);
  assert.deepEqual(g(30.001), g(270.001));
});
