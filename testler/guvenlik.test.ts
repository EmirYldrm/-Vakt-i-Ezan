import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { ayarlariDenetle } from '../src/hizmet/ayarDenetimi';
import { VARSAYILAN_GORUNUM } from '../src/hizmet/gorunum';
import { havaAdresi } from '../src/hizmet/havaCevir';
import { hesapAyari } from '../src/hizmet/hesapAyari';
import type { Ayarlar } from '../src/hizmet/ayarlar';
import { vakitDurumu } from '../src/vakit/durum';
import { ISTANBUL } from '../src/veri/sehirler';

const V: Ayarlar = {
  kurulum: false, konum: ISTANBUL, otomatikKonum: false, yontem: 'diyanet', ikindiGolge: 1, duzeltme: {}, bildirim: {}, bildirimOnce: 0,
  ayModu: 'herGece', hareket: true, kalite: 'oto', otoKademe: 0, gorunum: VARSAYILAN_GORUNUM, manzaraUyanik: false, manzaraSayisi: 0,
  dogaSesi: 'kapali', sesDuzeyi: 'orta', ezanAni: true, hava: true, havaSahne: 'gercek',
};
const oku = (f: string) => fs.readFileSync(f, 'utf8');

test('geçerli ayarlar olduğu gibi geri gelir', () => {
  const a: Ayarlar = { ...V, kurulum: true, yontem: 'mwl', ikindiGolge: 2, duzeltme: { ogle: -3 }, bildirim: { imsak: true, aksam: false }, bildirimOnce: 30, kalite: 'dengeli', otoKademe: 4,
    konum: { ad: 'Çankaya, Ankara', ulke: 'Türkiye', enlem: 39.917, boylam: 32.862, dilim: 'Europe/Istanbul' }, gorunum: { ...VARSAYILAN_GORUNUM, derinlik: 'guclu', vurgu: 'gul' } };
  assert.deepEqual(ayarlariDenetle(JSON.parse(JSON.stringify(a)), V), a);
});
test('bozuk kayıt varsayılana döner, vakit hesabı çökmez', () => {
  const kotu: unknown[] = [null, 5, 'x', [], {}, { konum: null }, { konum: { ad: 'A', ulke: '', enlem: 'x', boylam: 3, dilim: 'UTC' } },
    { konum: { ad: 'A', ulke: '', enlem: 41, boylam: 29, dilim: 'Yok/Boyle' } }, { konum: { ad: 'A', ulke: '', enlem: 400, boylam: 29, dilim: 'UTC' } },
    { yontem: 'yok' }, { yontem: '__proto__' }, { yontem: 'constructor' }, { gorunum: { vurgu: 'toString', yaziBoyu: 9 } }, { duzeltme: { ogle: 1e9, imsak: 'a' } },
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

test('dışarı giden tek adres Open-Meteo ve konum 10 km\'ye yuvarlanır', () => {
  const u = new URL(havaAdresi(41.00823, 28.97841));
  assert.deepEqual([u.protocol, u.host, u.searchParams.get('latitude'), u.searchParams.get('longitude')], ['https:', 'api.open-meteo.com', '41.0', '29.0']);
  const kaynak = fs.readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f)).map((f) => oku(`src/${f}`)).join('\n');
  const adresler = [...kaynak.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map((m) => m[1]);
  assert.deepEqual([...new Set(adresler)], ['api.open-meteo.com']);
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
