import test from 'node:test';
import assert from 'node:assert/strict';
import { BOS_KAYIT, gunYaz, sonYediGun, zikirDenetle } from '../src/hizmet/zikirDenetimi';
import { hedefSecenekleri, onerilenGrup, ZIKIR_GRUPLARI, zikirBul } from '../src/veri/zikirler';

const hepsi = ZIKIR_GRUPLARI.flatMap((g) => g.zikirler);
const simdi = new Date(2026, 11, 22, 23, 30);
test('her zikrin Arapçası, okunuşu, anlamı ve Buhârî ya da Müslim numarası var', () => {
  assert.equal(new Set(hepsi.map((z) => z.id)).size, hepsi.length);
  for (const z of hepsi) {
    assert.match(z.arapca, /^[\u0600-\u06ff\s]+$/, z.id);
    assert.ok(z.okunus && z.anlam && z.not, z.id);
    assert.match(z.kaynak, /^(Buhârî|Müslim), .*\d{3,4}/, z.id);
    for (const k of z.kaynak.split('; ')) assert.match(k, /^(Buhârî|Müslim), /, z.id);
    assert.ok(!z.sayi || hedefSecenekleri(z).length === 0 || hedefSecenekleri(z).includes(z.sayi), z.id);
  }
});
test('namaz tesbihatı 33+33+33 ve bir tehlil ile yüze tamamlanır', () => {
  const n = ZIKIR_GRUPLARI.find((g) => g.id === 'namaz')!.zikirler.slice(2);
  assert.deepEqual(n.map((z) => z.sayi), [33, 33, 33, 1]);
});
test('öneri vakte uyar', () => {
  assert.equal(onerilenGrup('ogle', 5), 'namaz');
  assert.equal(onerilenGrup('gunes', 5), 'sabah');
  assert.equal(onerilenGrup('ogle', 90), 'gun');
  assert.equal(onerilenGrup('aksam', 61), 'sabah');
  assert.equal(onerilenGrup('yatsi', 120), 'uyku');
});
test('geçerli kayıt geri gelir, eski günler ve bozuk değerler atılır', () => {
  const k = { gunler: { '2026-12-22': 132, '2026-12-16': 5 }, hedef: { salavat: 100, tehlil: 10 }, yarim: { gun: '2026-12-22', grup: 'namaz', sira: 2, sayi: 12 } };
  assert.deepEqual(zikirDenetle(k, simdi), k);
  assert.deepEqual(zikirDenetle({ ...k, gunler: { ...k.gunler, '2026-12-15': 9, '2026-12-21': -4, x: 3 }, hedef: { ...k.hedef, yok: 33, 'gun-hamd': 7 } }, simdi), k);
  for (const kotu of [null, 4, 'a', [], {}, { gunler: [] }, { yarim: { gun: '2026-12-21', grup: 'namaz', sira: 1, sayi: 0 } }, { yarim: { gun: '2026-12-22', grup: 'gun', sira: 1, sayi: 0 } }, { yarim: { gun: '2026-12-22', grup: 'namaz', sira: 99, sayi: 0 } }, { yarim: { gun: '2026-12-22', grup: 'namaz', sira: 2, sayi: 34 } }, { yarim: { gun: '2026-12-22', grup: 'namaz', sira: '__proto__', sayi: 1 } }])
    assert.deepEqual(zikirDenetle(kotu, simdi), BOS_KAYIT, JSON.stringify(kotu));
});
test('son yedi gün takvim günüyle ilerler', () => {
  assert.deepEqual(sonYediGun(new Date(2027, 0, 2, 0, 5)).map(gunYaz), ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  assert.ok(zikirBul('salavat'));
});
