import test from 'node:test';
import assert from 'node:assert/strict';
import { BOS_KAYIT, gunYaz, ozelDenetle, sonYediGun, zikirDenetle } from '../src/hizmet/zikirDenetimi';
import { benimGrubum, hedefSecenekleri, onerilenGrup, OZEL_SINIR, ozelZikir, ZIKIR_GRUPLARI, zikirBul } from '../src/veri/zikirler';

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
  const k = { gunler: { '2026-12-22': 132, '2026-12-16': 5 }, hedef: { salavat: 100, tehlil: 10 }, yarim: { gun: '2026-12-22', grup: 'namaz', sira: 2, sayi: 12 }, liste: ['salavat', 'o17'], ozel: [{ id: 'o17', ad: 'Yâ Sabûr', metin: '', sayi: 70 }] };
  assert.deepEqual(zikirDenetle(k, simdi), k);
  assert.deepEqual(zikirDenetle({ ...k, gunler: { ...k.gunler, '2026-12-15': 9, '2026-12-21': -4, x: 3 }, hedef: { ...k.hedef, yok: 33, 'gun-hamd': 7 } }, simdi), k);
  for (const kotu of [null, 4, 'a', [], {}, { gunler: [] }, { yarim: { gun: '2026-12-21', grup: 'namaz', sira: 1, sayi: 0 } }, { yarim: { gun: '2026-12-22', grup: 'gun', sira: 1, sayi: 0 } }, { yarim: { gun: '2026-12-22', grup: 'namaz', sira: 99, sayi: 0 } }, { yarim: { gun: '2026-12-22', grup: 'namaz', sira: 2, sayi: 34 } }, { yarim: { gun: '2026-12-22', grup: 'namaz', sira: '__proto__', sayi: 1 } }])
    assert.deepEqual(zikirDenetle(kotu, simdi), BOS_KAYIT, JSON.stringify(kotu));
});
test('son yedi gün takvim günüyle ilerler', () => {
  assert.deepEqual(sonYediGun(new Date(2027, 0, 2, 0, 5)).map(gunYaz), ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  assert.ok(zikirBul('salavat'));
});
test('kişisel liste: seçilen ve yazılan zikirler sırasıyla gelir, yarım kalan listeye dönülür', () => {
  const ozel = [{ id: 'o1', ad: 'Yâ Latîf', metin: 'يَا لَطِيفُ', sayi: 129 }, { id: 'o2', ad: 'Kendi duam', metin: 'Rabbim kolaylaştır', sayi: 0 }];
  const g = benimGrubum(['o1', 'gece-uyaninca', 'yok', 'o2'], ozel);
  assert.deepEqual(g.zikirler.map((z) => z.id), ['o1', 'gece-uyaninca', 'o2']);
  assert.ok(g.zikirler.every((z) => !z.tek), 'listede her biri sırayla okunur');
  assert.equal(g.zikirler[0].arapca, 'يَا لَطِيفُ'); assert.equal(g.zikirler[2].okunus, 'Rabbim kolaylaştır');
  const k = zikirDenetle({ liste: ['o1', 'salavat'], ozel, yarim: { gun: '2026-12-22', grup: 'benim', sira: 0, sayi: 128 } }, simdi);
  assert.deepEqual(k.liste, ['o1', 'salavat', 'o2'], 'yazılan zikir listeden düşmez');
  assert.equal(k.yarim?.grup, 'benim');
  assert.equal(zikirDenetle({ liste: [], ozel: [], yarim: { gun: '2026-12-22', grup: 'benim', sira: 0, sayi: 5 } }, simdi).yarim, null);
});
test('yazılan zikir hazır zikirlerle karışmaz, bozuk kayıt atılır', () => {
  const z = ozelZikir({ id: 'o5', ad: 'A', metin: '', sayi: 5 });
  assert.ok(z.ozel && z.kaynak === '' && hedefSecenekleri(z).length === 0);
  assert.deepEqual(ozelDenetle({ id: 'o5', ad: '  Yâ\n  Rab ', metin: 'a\u0000b\nc', sayi: 3, fazla: 1 }), { id: 'o5', ad: 'Yâ Rab', metin: 'a b\nc', sayi: 3 });
  for (const kotu of [null, 'x', {}, { id: 'salavat', ad: 'A', sayi: 1 }, { id: 'o1', ad: '  ', sayi: 1 }, { id: 'o1', ad: 'A', sayi: -1 }, { id: 'o1', ad: 'A', sayi: 1.5 }, { id: 'o1', ad: 'A', sayi: OZEL_SINIR.sayi + 1 }]) assert.equal(ozelDenetle(kotu), null, JSON.stringify(kotu));
  assert.equal(ozelDenetle({ id: 'o1', ad: 'x'.repeat(500), metin: 'y'.repeat(5000), sayi: 1 })!.metin.length, OZEL_SINIR.metin);
  const cok = Array.from({ length: 200 }, (_, i) => ({ id: `o${i}`, ad: 'A', metin: '', sayi: 1 }));
  assert.equal(zikirDenetle({ ozel: [...cok, ...cok] }, simdi).ozel.length, OZEL_SINIR.adet);
});
