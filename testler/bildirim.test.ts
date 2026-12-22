import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ANDROID_SINIRI, bildirimPlani, IOS_SINIRI } from '../src/hizmet/bildirimPlani';
import { ISTANBUL } from '../src/veri/sehirler';
import { VAKITLER } from '../src/vakit/hesap';

const GUN = 86_400_000;
const a = { konum: ISTANBUL, yontem: 'diyanet' as const, ikindiGolge: 1 as const, duzeltme: {}, bildirim: Object.fromEntries(VAKITLER.map((v) => [v, true])), bildirimOnce: 0 };
const simdi = new Date('2026-12-22T14:30:20+03:00');

test('Android: bütün vakitler açıkken bile bir ay ileriye kurulur', () => {
  const l = bildirimPlani(a, simdi, ANDROID_SINIRI);
  assert.ok(l.at(-1)!.zil.getTime() > simdi.getTime() + 29.5 * GUN, String(l.length));
  assert.ok(l.length <= ANDROID_SINIRI && ANDROID_SINIRI < 500);
});
test('iPhone: sistemin 64 sınırı aşılmaz, en yakın vakitler kalır', () => {
  const l = bildirimPlani(a, simdi, IOS_SINIRI);
  assert.equal(l.length, 60);
  assert.equal(l[0].baslik, 'İkindi vakti');
});
test('yeniden kurulunca aynı vakit aynı kimliği alır, kimlikler tekildir', () => {
  const x = bildirimPlani(a, simdi, 200), y = bildirimPlani(a, new Date(simdi.getTime() + 5 * 60_000), 200);
  assert.deepEqual(x.map((v) => v.kimlik), y.map((v) => v.kimlik));
  assert.equal(new Set(x.map((v) => v.kimlik)).size, x.length);
});
test('çalmak üzere olan bildirim listeden düşmez, geçmiş vakit kurulmaz', () => {
  const ilk = bildirimPlani(a, simdi, 200)[0];
  assert.equal(bildirimPlani(a, new Date(ilk.zil.getTime() - 2000), 200)[0].kimlik, ilk.kimlik);
  assert.equal(bildirimPlani(a, new Date(ilk.zil.getTime() + 20_000), 200)[0].kimlik, ilk.kimlik);
  assert.notEqual(bildirimPlani(a, new Date(ilk.zil.getTime() + 120_000), 200)[0].kimlik, ilk.kimlik);
});
test('önceden haber verme ve seçilmeyen vakitler', () => {
  const l = bildirimPlani({ ...a, bildirim: { aksam: true, ogle: false }, bildirimOnce: 30 }, simdi, 200);
  assert.ok(l.length >= 30 && l.every((v) => v.baslik === 'Akşam vaktine 30 dakika'));
  assert.equal(bildirimPlani({ ...a, bildirim: {} }, simdi, 200).length, 0);
});
test('arka plan görevi açılışta tanımlanır, internete çıkmaz ve konum almaz', () => {
  assert.match(readFileSync('index.ts', 'utf8'), /import '\.\/src\/hizmet\/arkaPlan'/);
  const k = readFileSync('src/hizmet/arkaPlan.ts', 'utf8');
  assert.doesNotMatch(k, /fetch|Location|konumuBul/);
  assert.ok(JSON.parse(readFileSync('app.json', 'utf8')).expo.plugins.includes('expo-background-task'));
});
