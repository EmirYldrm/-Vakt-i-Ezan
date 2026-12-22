import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { ayarlariDenetle } from '../src/hizmet/ayarDenetimi';
import { VARSAYILAN_GORUNUM } from '../src/hizmet/gorunum';
import { enYakinSehir, havaAdresi } from '../src/hizmet/havaCevir';
import { YAYIN_ADRESI } from '../src/hizmet/sunucu';
import { hesapAyari } from '../src/hizmet/hesapAyari';
import type { Ayarlar } from '../src/hizmet/ayarlar';
import { vakitDurumu } from '../src/vakit/durum';
import { ISTANBUL } from '../src/veri/sehirler';

const V: Ayarlar = {
  kurulum: false, gezgin: false, konum: ISTANBUL, otomatikKonum: false, yontem: 'diyanet', ikindiGolge: 1, duzeltme: {}, bildirim: {}, bildirimOnce: 0, kesinAlarm: true, bildirimSoruldu: false, otoKademeAn: 0,
  ayModu: 'herGece', hareket: true, kalite: 'oto', otoKademe: 0, gorunum: VARSAYILAN_GORUNUM, manzaraUyanik: false, manzaraSayisi: 0,
  dogaSesi: 'kapali', sesDuzeyi: 'orta', ezanAni: true, hava: true, havaSahne: 'gercek', manzara: 'koy',
};
const oku = (f: string) => fs.readFileSync(f, 'utf8');

test('geçerli ayarlar olduğu gibi geri gelir', () => {
  const a: Ayarlar = { ...V, kurulum: true, yontem: 'mwl', ikindiGolge: 2, duzeltme: { ogle: -3 }, bildirim: { imsak: true, aksam: false }, bildirimOnce: 30, kalite: 'dengeli', otoKademe: 4, manzara: 'ortakoy',
    konum: { ad: 'Çankaya, Ankara', ulke: 'Türkiye', enlem: 39.917, boylam: 32.862, dilim: 'Europe/Istanbul' }, gorunum: { ...VARSAYILAN_GORUNUM, derinlik: 'guclu', vurgu: 'gul' } };
  assert.deepEqual(ayarlariDenetle(JSON.parse(JSON.stringify(a)), V), a);
});
test('bozuk kayıt varsayılana döner, vakit hesabı çökmez', () => {
  const kotu: unknown[] = [null, 5, 'x', [], {}, { konum: null }, { konum: { ad: 'A', ulke: '', enlem: 'x', boylam: 3, dilim: 'UTC' } },
    { konum: { ad: 'A', ulke: '', enlem: 41, boylam: 29, dilim: 'Yok/Boyle' } }, { konum: { ad: 'A', ulke: '', enlem: 400, boylam: 29, dilim: 'UTC' } },
    { yontem: 'yok' }, { manzara: 'silinmis' }, { yontem: '__proto__' }, { yontem: 'constructor' }, { gorunum: { vurgu: 'toString', yaziBoyu: 9 } }, { duzeltme: { ogle: 1e9, imsak: 'a' } },
    { otoKademe: 2.5 }, { otoKademe: -1 }, { bildirimOnce: -50 }, JSON.parse('{"__proto__":{"kirli":true},"hava":"evet"}')];
  for (const k of kotu) {
    const a = ayarlariDenetle(k, V);
    assert.deepEqual(a, V, JSON.stringify(k));
    assert.ok(vakitDurumu(new Date(), a.konum, hesapAyari(a)).siradakiAn.getTime() > 0);
  }
  assert.equal(({} as Record<string, unknown>).kirli, undefined);
});
test('bilinmeyen alanlar saklanmaz', () => {
  assert.ok(!('fazla' in ayarlariDenetle({ fazla: 1, kurulum: true }, V)));
});

test('uygulama yalnızca kendi hava sunucusuna bağlanır ve konum göndermez', () => {
  const dosyalar = fs.readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f)).map((f) => [f, oku(`src/${f}`)] as const);
  const adresler = dosyalar.flatMap(([, m]) => [...m.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map((x) => x[1]));
  assert.ok(new Set(adresler).size <= 1, adresler.join());
  assert.ok(YAYIN_ADRESI === '' || /^https:\/\/[a-z0-9.-]+$/.test(YAYIN_ADRESI));
  assert.deepEqual(dosyalar.filter(([, m]) => /\bfetch\(|XMLHttpRequest|WebSocket/.test(m)).map(([f]) => f.replace(/\\/g, '/')), ['hizmet/hava.ts']);
  // İsteğe giren tek değişken, 127 şehirlik listeden gelen kimliktir
  assert.equal(new URL(havaAdresi('https://h.test', enYakinSehir({ enlem: 41.00823, boylam: 28.97841 })!)).href, 'https://h.test/v1/hava/istanbul');
});
test('Android: gereksiz izinler kapalı, widget dışarıya kapalı, konum yedeklenmez', () => {
  const a = JSON.parse(oku('app.json')).expo.android;
  for (const i of ['ACCESS_FINE_LOCATION', 'ACTIVITY_RECOGNITION', 'SYSTEM_ALERT_WINDOW', 'RECORD_AUDIO', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE']) {
    assert.ok(a.blockedPermissions.includes(`android.permission.${i}`), i);
    assert.ok(!a.permissions.includes(i), i);
  }
  assert.equal(a.allowBackup, false);
  assert.doesNotMatch(oku('modules/vakit-widget/android/src/main/AndroidManifest.xml'), /exported="true"/);
});

test('dakika başına yuvarlanan hesap her saniyede aynı sonucu verir', () => {
  const ayar = hesapAyari(V);
  const bas = Date.UTC(2026, 11, 14);
  for (let i = 0; i < 4000; i++) {
    const an = bas + i * 43_217;                          // iki güne yayılan, dakikaya denk gelmeyen anlar
    assert.deepEqual(vakitDurumu(new Date(Math.floor(an / 60_000) * 60_000), ISTANBUL, ayar), vakitDurumu(new Date(an), ISTANBUL, ayar));
  }
});
