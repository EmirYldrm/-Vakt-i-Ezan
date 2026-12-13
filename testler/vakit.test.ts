import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VAKITLER, vakitleriHesapla, kibleAcisi } from '../src/vakit/hesap';
import { hicri, hicriYaz } from '../src/vakit/hicri';

const tablo = JSON.parse(fs.readFileSync('testler/diyanet.json', 'utf8'));
const AY = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const iller: Record<string, [string, number, number]> = {
  9541: ['İstanbul', 41.0082, 28.9784], 9206: ['Ankara', 39.9334, 32.8597], 9402: ['Diyarbakır', 37.9144, 40.2306],
};
for (const [id, [ad, enlem, boylam]] of Object.entries(iller)) {
  test(`${ad}: Diyanet'in yıllık tablosuyla en fazla 1 dk fark`, () => {
    const say: Record<string, number> = {};
    for (const [t, satir] of Object.entries<string[]>(tablo[id])) {
      const [g, a, y] = t.split(' ');
      const v = vakitleriHesapla({ yil: +y, ay: AY.indexOf(a) + 1, gun: +g }, { enlem, boylam }, { yontem: 'diyanet', ikindiGolge: 1, duzeltme: {} });
      VAKITLER.forEach((n, i) => {
        const [s, d] = satir[i + 1].split(':').map(Number);
        const fark = (((v[n].getUTCHours() + 3) % 24) * 60 + v[n].getUTCMinutes()) - (s * 60 + d);
        say[`${n} ${fark}`] = (say[`${n} ${fark}`] ?? 0) + 1;
        assert.ok(Math.abs(fark) <= 1, `${t} ${n}: ${fark} dk`);
      });
    }
    console.log(ad, JSON.stringify(say));
  });
}
test('kıble: İstanbul yaklaşık 151,6°', () => {
  assert.ok(Math.abs(kibleAcisi({ enlem: 41.0082, boylam: 28.9784 }) - 151.6) < 0.5);
});
test('hicrî tarih: Diyanet tablosundaki her gün', () => {
  const sade = (x: string) => x.toLocaleLowerCase('tr').replace(/â/g, 'a').replace(/rebi[uü]l/g, 'rebiül').replace('rebiülahir','rebiülahir');
  for (const [t, satir] of Object.entries<string[]>(tablo[9541])) {
    const [g, a, y] = t.split(' ');
    assert.equal(sade(hicriYaz(hicri({ yil: +y, ay: AY.indexOf(a) + 1, gun: +g }))), sade(satir[0]), t);
  }
});

test('kalan süre saniyesiz biçimde yukarı yuvarlanır', async () => {
  const { sureKisa } = await import('../src/vakit/durum');
  assert.deepEqual([0, 1_000, 59 * 60_000 + 1, 113 * 60_000].map(sureKisa), ['0 dk', '1 dk', '1 sa 0 dk', '1 sa 53 dk']);
});
