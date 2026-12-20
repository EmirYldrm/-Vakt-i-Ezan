import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { ADIMLAR, kartYeri } from '../src/bilesenler/gezginAdimlari';
import { AYDINLATMA, GIZLILIK, SORUMLU } from '../src/veri/yasal';
import { SAYFALAR } from '../sunucu/sayfalar';

const oku = (f: string) => fs.readFileSync(f, 'utf8');
const duz = (m: typeof GIZLILIK) => m.bolumler.flatMap((x) => [x.b, ...x.p]).join('\n');
const app = JSON.parse(oku('app.json')).expo;

test('gezgin: her hedef ekranda işaretli, metinler kısa', () => {
  const kaynak = oku('src/ekranlar/AnaSayfa.tsx') + oku('src/Uygulama.tsx');
  for (const { hedef, sekme, baslik, metin } of ADIMLAR) {
    assert.ok(baslik.length <= 26 && metin.length <= 135, baslik);
    assert.ok(kaynak.includes(`k: '${sekme}'`), sekme);
    if (hedef?.startsWith('sekme-')) assert.equal(hedef, `sekme-${sekme}`);
    else if (hedef) assert.ok(kaynak.includes(`useHedef('${hedef}')`), hedef);
  }
});
test('gezgin: kart hiçbir ekranda taşmaz ve aydınlatılan yeri örtmez', () => {
  for (const ekran of [568, 640, 844, 932, 1366]) for (const kart of [190, 230, 260]) for (const k of [null, { x: 10, y: 60, g: 300, b: 50 }, { x: 10, y: ekran - 190, g: 300, b: 100 }, { x: 10, y: ekran - 80, g: 60, b: 50 }]) {
    const y = kartYeri(k, kart, ekran, 32, 32);
    assert.ok(y >= 32 && y + kart <= ekran - 32 + 0.5, `${ekran} ${kart}`);
    if (k) assert.ok(y >= k.y + k.b || y + kart <= k.y, `${ekran} ${kart} ${k.y} örtüyor`);
  }
});
test('aydınlatma metninde Kanun\'un istediği bölümlerin hepsi var', () => {
  const m = duz(AYDINLATMA);
  for (const x of ['Veri sorumlusu', 'amaç', 'Aktarım', 'hukuki sebep', '(f) bendi', '11. madde', '30 gün', 'yurt dışında', 'IP adresi']) assert.ok(m.toLocaleLowerCase('tr').includes(x.toLocaleLowerCase('tr')), x);
  assert.match(m, /onay istemez/);
});
test('gizlilik metni uygulamanın gerçekte yaptığıyla aynı', () => {
  const m = duz(GIZLILIK);
  for (const x of ['MET Norway', 'Cloudflare', 'IP adresin', 'Arka planda konum alınmaz', 'en yakın şehrin adı']) assert.ok(m.includes(x), x);
  // "Reklam ve izleme yok" sözü bozulursa metin de değişmeli
  const paketler = Object.keys(JSON.parse(oku('package.json')).dependencies).join(' ');
  assert.doesNotMatch(paketler, /admob|google-mobile-ads|firebase|analytics|sentry|facebook|appsflyer|amplitude|mixpanel/i);
  assert.ok(m.includes('reklam, istatistik ve izleme yoktur'));
});
test('web sayfaları uygulamadaki metinlerle aynı ve betiksiz', () => {
  for (const [f, m] of Object.entries(SAYFALAR)) assert.equal(oku(`sunucu/public/${f}`), m, `${f}: npx tsx sunucu/sayfalar.ts`);
  for (const f of ['gizlilik.html', 'aydinlatma.html', 'destek.html']) { assert.doesNotMatch(SAYFALAR[f], /<script|https?:\/\//); assert.match(SAYFALAR[f], /<html lang="tr">/); }
  assert.match(SORUMLU.eposta, /^vaktiezan\./, 'kişisel adres herkese açık sayfaya yazılmasın');
});
test('mağazaların sınırladığı izinler yok, gerekçeli API beyanı var', () => {
  for (const i of ['USE_EXACT_ALARM', 'ACCESS_BACKGROUND_LOCATION', 'ACCESS_FINE_LOCATION']) {
    assert.ok(app.android.blockedPermissions.includes(`android.permission.${i}`), i);
    assert.ok(!app.android.permissions.includes(i), i);
  }
  assert.ok(app.android.permissions.includes('SCHEDULE_EXACT_ALARM'));
  assert.ok(app.android.blockedPermissions.includes('com.google.android.gms.permission.AD_ID'));
  const p = app.ios.privacyManifests;
  assert.equal(p.NSPrivacyTracking, false);
  assert.deepEqual(p.NSPrivacyAccessedAPITypes.map((x: { NSPrivacyAccessedAPIType: string }) => x.NSPrivacyAccessedAPIType.replace('NSPrivacyAccessedAPICategory', '')).sort(), ['DiskSpace', 'FileTimestamp', 'SystemBootTime', 'UserDefaults']);
});
test('mağaza metinleri sınırlara sığar', () => {
  const m = oku('magaza/YAYIN.md');
  assert.ok(/\*\*Ad\*\* \(30 harf sınırı\): (.+)/.exec(m)![1].length <= 30);
  assert.ok(/\*\*Kısa açıklama\*\* \(80 harf sınırı\): (.+)/.exec(m)![1].length <= 80);
});
