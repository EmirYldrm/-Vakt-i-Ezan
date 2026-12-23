import assert from 'node:assert/strict';
import fs from 'node:fs';
import test, { beforeEach } from 'node:test';
import sunucu, { bellegiBosalt } from '../sunucu/src/index';
import { KENDI_ISTEK, ozet, uyarilar } from '../sunucu/src/izleme';
import { GRUP_SAYISI, grupNo, KIMLIKLER, metCevir, metKodu } from '../sunucu/src/met';
import { BOS, DAKIKA, gun, GUN, SAAT, type Durum, type Ortam } from '../sunucu/src/ortam';

type Cevap = (u: URL, s: RequestInit) => Response | Promise<Response>;
const AN = Date.UTC(2026, 11, 20, 12, 7);
let simdi = AN, istekler: { u: URL; s: RequestInit }[] = [], cevap: Cevap;
Date.now = () => simdi;
globalThis.fetch = (async (a: string, s: RequestInit = {}) => { const u = new URL(a); istekler.push({ u, s }); return cevap(u, s); }) as typeof fetch;

const saatlik = { instant: { details: { air_temperature: 12.34, cloud_area_fraction: 40.2, wind_speed: 5 } }, next_1_hours: { summary: { symbol_code: 'lightrainshowers_day' } } };
const seri = (bas: number, adet = 60, data: unknown = saatlik) => ({ properties: { timeseries: Array.from({ length: adet }, (_, i) => ({ time: new Date((Math.floor(bas / SAAT) + i) * SAAT).toISOString(), data })) } });
const met: Cevap = () => Response.json(seri(simdi), { headers: { expires: new Date(simdi + 20 * DAKIKA).toUTCString(), 'last-modified': 'Sun, 20 Dec 2026 12:00:00 GMT' } });
const analiz = (...g: [number, string][]) => Response.json({ data: { viewer: { accounts: [{ workersInvocationsAdaptive: g.map(([requests, date]) => ({ sum: { requests, errors: 0 }, dimensions: { date } })) }] } } });
const SIFRE = 'uzun-bir-deneme-parolasi';
function ortam(ek: Partial<Ortam> = {}) {
  const kayit = new Map<string, string>(), anahtarlar: string[] = [];
  const o = {
    kayit, anahtarlar, yazma: 0,
    DEPO: { get: async (k: string) => kayit.get(k) ?? null, put: async (k: string, v: string) => { o.yazma++; kayit.set(k, v); } },
    ISTEK_SINIRI: { limit: async ({ key }: { key: string }) => { anahtarlar.push(key); return { success: true }; } },
    PANEL_SINIRI: { limit: async () => ({ success: true }) },
    ILETISIM_ADRESI: 'https://ornek.test/destek', PANEL_SIFRESI: SIFRE, ...ek,
  };
  return o;
}
type O = ReturnType<typeof ortam>;
const sor = (o: Ortam, yol: string, s: RequestInit = {}) => sunucu.fetch(new Request(`https://sunucu.test${yol}`, s), o);
const durum = (o: O) => JSON.parse(o.kayit.get('durum')!) as Durum;
const don = async (o: Ortam, tur: number) => { for (let i = 0; i < tur; i++) { await sunucu.scheduled(null, o); simdi += 5 * DAKIKA; } };
const giris = (p: string) => ({ headers: { authorization: `Basic ${Buffer.from(`yonetici:${p}`).toString('base64')}` } });
/** Yalnızca ilk grup (Adana…) yenilenecek hale getirir */
const yalnizIlk = (o: O) => { const d = durum(o); for (let g = 1; g < GRUP_SAYISI; g++) d.tamam[g] = d.denendi[g] = simdi; o.kayit.set('durum', JSON.stringify(d)); };

beforeEach(() => { simdi = AN; istekler = []; cevap = met; bellegiBosalt(); });

test('sunucu: bütün şehirler iki saatte dolar, MET günde yaklaşık 1.000 kez sorulur', async () => {
  const o = ortam();
  await don(o, GRUP_SAYISI);
  assert.equal(istekler.length, 127);
  assert.ok(GRUP_SAYISI * 5 <= 120);
  for (const k of KIMLIKLER) assert.equal((await sor(o, `/v1/hava/${k}`)).status, 200, k);
  const p = ortam(); simdi = AN; istekler = []; await don(p, 288);
  assert.ok(istekler.length > 127 * 6 && istekler.length <= 127 * 8, `${istekler.length}`);
  assert.ok(p.yazma < 600, 'ücretsiz paketin günlük 1.000 yazma sınırı');
  const once = istekler.length;
  for (let i = 0; i < 500; i++) await sor(p, `/v1/hava/${KIMLIKLER[i % 127]}`);
  assert.equal(istekler.length, once, 'kullanıcı isteği MET\'e istek doğurmaz');
});
test('sunucu: MET kurallarına uyulur (kimlik, iki ondalık, koşullu istek)', async () => {
  const o = ortam();
  await don(o, 1);
  assert.equal(istekler.length, 6);
  for (const { u, s } of istekler) {
    assert.equal(u.origin + u.pathname, 'https://api.met.no/weatherapi/locationforecast/2.0/compact');
    assert.match(new Headers(s.headers).get('user-agent')!, /^VaktiEzan\/1\.0 https:\/\//);
    for (const x of ['lat', 'lon']) assert.match(u.searchParams.get(x)!, /^-?\d+\.\d\d$/);
    assert.equal(s.redirect, 'manual');
  }
  istekler = []; simdi = AN + 3 * SAAT + DAKIKA; yalnizIlk(o);
  cevap = () => new Response(null, { status: 304 });
  await sunucu.scheduled(null, o);
  assert.equal(new Headers(istekler[0].s.headers).get('if-modified-since'), 'Sun, 20 Dec 2026 12:00:00 GMT');
  const y = await (await sor(o, '/v1/hava/adana')).json() as { an: number; s: unknown[] };
  assert.equal(y.an, simdi); assert.equal(y.s.length, 48);
});
test('sunucu: iletişim adresi yoksa MET hiç sorulmaz', async () => {
  const o = ortam({ ILETISIM_ADRESI: '' });
  await don(o, 3);
  assert.equal(istekler.length, 0);
  assert.match(durum(o).sonHata, /ILETISIM_ADRESI/);
});
test('sunucu: MET yavaşla ya da yasak derse durulur, eldeki veri sunulur', async () => {
  for (const [kod, saat] of [[429, 1], [403, 6]] as const) {
    simdi = AN; istekler = []; cevap = met; bellegiBosalt();
    const o = ortam();
    await don(o, GRUP_SAYISI);
    simdi += 3 * SAAT; cevap = () => new Response('', { status: kod });
    const an = simdi; await sunucu.scheduled(null, o);
    const n = istekler.length;
    for (simdi = an + 5 * DAKIKA; simdi < an + saat * SAAT; simdi += 5 * DAKIKA) await sunucu.scheduled(null, o);
    assert.equal(istekler.length, n, `${kod} sonrası istek atılmamalı`);
    assert.equal((await sor(o, '/v1/hava/adana')).status, 200);
  }
});
test('sunucu: bozuk, dev, yönlendiren ve uydurma MET cevabı iyi verinin üstüne yazılmaz', async () => {
  const ayrinti = (d: unknown, kod = 'rain') => Response.json(seri(simdi, 60, { instant: { details: d }, next_1_hours: { summary: { symbol_code: kod } } }));
  const iyiAyrinti = saatlik.instant.details;
  const kotu: Cevap[] = [
    () => new Response('<html>'), () => Response.json({}), () => Response.json({ properties: { timeseries: 'x' } }), () => Response.json(null), () => Response.json({ properties: { timeseries: [null, 5] } }),
    () => new Response('x'.repeat(500_000)), () => new Response('{}', { headers: { 'content-length': '99999999' } }),
    () => new Response(null, { status: 302, headers: { location: 'https://kotu.test/' } }), () => new Response('', { status: 500 }),
    () => { throw new DOMException('zaman aşımı', 'TimeoutError'); },
    () => ayrinti({ ...iyiAyrinti, air_temperature: 900 }), () => ayrinti({ ...iyiAyrinti, air_temperature: '<script>' }), () => ayrinti(iyiAyrinti, '__proto__'), () => ayrinti(iyiAyrinti, 'constructor'),
    () => Response.json(seri(simdi - 9 * GUN)), () => Response.json(seri(simdi, 10)),
  ];
  for (const [i, k] of kotu.entries()) {
    simdi = AN; cevap = met; bellegiBosalt();
    const o = ortam(); await don(o, 1);
    const iyi = JSON.parse(o.kayit.get('grup:0')!).adana.s;
    simdi = AN + 4 * SAAT; cevap = k; yalnizIlk(o);
    await sunucu.scheduled(null, o);
    assert.deepEqual(JSON.parse(o.kayit.get('grup:0')!).adana.s, iyi, `kötü cevap ${i}`);
    assert.match(durum(o).sonHata, /Adana|Adıyaman|Afyon|Ağrı|Aksaray|Amasya/);
    assert.ok(durum(o).sonHata.length <= 200);
  }
});
test('sunucu: listede olmayan, bozuk ve aşırı uzun istekler reddedilir', async () => {
  const o = ortam(); await don(o, GRUP_SAYISI);
  const once = istekler.length;
  for (const y of ['/', '/v1/hava/', '/v1/hava/atlantis', '/v1/hava/__proto__', '/v1/hava/constructor', '/v1/hava/Adana', '/v1/hava/adana/', '/v1/hava/adana?x=1', '/v1/hava/..%2f..%2fdurum', '/v1/hava/grup:0',
    `/v1/hava/${'a'.repeat(5000)}`, '/v1/hava/adana%00', '/v1/hava/%F0%9F%98%80', '/v1/hava?url=https://kotu.test', '/durum', '/.env', '/.dev.vars', '/wrangler.jsonc', '/v1/hava/41.0,29.0', '/Panel', '/panel/'])
    assert.equal((await sor(o, y)).status, 404, y);
  for (const method of ['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']) assert.equal((await sor(o, '/v1/hava/adana', { method })).status, 405, method);
  assert.equal(istekler.length, once, 'dışarıya hiç bağlanılmaz');
});
test('sunucu: istek sınırı aşılınca 429; sayaç bozulursa hava yine çalışır', async () => {
  const o = ortam(); await don(o, 1);
  o.ISTEK_SINIRI.limit = async () => ({ success: false });
  const y = await sor(o, '/v1/hava/adana');
  assert.equal(y.status, 429); assert.ok(y.headers.get('retry-after'));
  o.ISTEK_SINIRI.limit = async () => { throw new Error('bozuk'); };
  assert.equal((await sor(o, '/v1/hava/adana')).status, 200);
});
test('sunucu: veri yoksa ya da depo bozuksa açık hata döner, iç ayrıntı sızmaz', async () => {
  const o = ortam();
  assert.equal((await sor(o, '/v1/hava/adana')).status, 503);
  o.DEPO.get = async () => { throw new Error('gizli iç ayrıntı'); };
  const y = await sor(o, '/v1/hava/adana');
  assert.equal(y.status, 503); assert.doesNotMatch(await y.text(), /gizli/);
  for (const c of ['{bozuk', 'null', '[]']) {
    const p = ortam(); p.kayit.set('durum', c); p.kayit.set('grup:0', c); bellegiBosalt();
    await sunucu.scheduled(null, p);
    assert.equal((await sor(p, '/v1/hava/adana')).status, 200, c);
  }
});
test('sunucu: cevapta yalnızca hava var, IP kaydedilmez, tarayıcılara kapalı', async () => {
  const o = ortam(); await don(o, 1);
  const y = await sor(o, '/v1/hava/adana', { headers: { 'cf-connecting-ip': '1.2.3.4' } });
  const j = await y.json() as { s: unknown[] };
  assert.deepEqual(Object.keys(j), ['v', 'an', 's']);
  assert.deepEqual(j.s[0], [Math.floor(AN / SAAT), 12.3, 40, 18, 80]);
  assert.equal(y.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(y.headers.get('access-control-allow-origin'), null);
  assert.deepEqual(o.anahtarlar, ['1.2.3.4']);
  assert.ok(![...o.kayit.values()].some((v) => v.includes('1.2.3.4')));
});
test('panel: parolasız açılmaz; parola kısa ya da yoksa tümden kapalıdır', async () => {
  const o = ortam(); await don(o, 1);
  for (const s of [{}, giris(''), giris('yanlis'), giris(`${SIFRE}x`), giris(SIFRE.slice(0, -1)), { headers: { authorization: 'Basic !!!' } }, { headers: { authorization: `Bearer ${SIFRE}` } }, { headers: { authorization: `Basic ${'A'.repeat(900)}` } }]) {
    const y = await sor(o, '/panel', s);
    assert.equal(y.status, 401); assert.doesNotMatch(await y.text(), /istek|MET/);
  }
  assert.equal((await sor(ortam({ PANEL_SIFRESI: undefined }), '/panel', giris(''))).status, 503);
  assert.equal((await sor(ortam({ PANEL_SIFRESI: '1234' }), '/panel', giris('1234'))).status, 503);
  assert.equal((await sor(ortam({ PANEL_SINIRI: { limit: async () => ({ success: false }) } }), '/panel', giris(SIFRE))).status, 429);
});
test('panel: oranı gösterir, gizli değerleri göstermez, dışarıdan gelen metni çalıştırmaz', async () => {
  const o = ortam({ ANALIZ_ANAHTARI: 'analiz-gizli', HESAP_KIMLIGI: 'hesap-gizli', BILDIRIM_KONUSU: 'konu-gizli-0123456789', TELEGRAM_ANAHTARI: '123456789:telegram-gizli-ABCDEFGHIJKLMNOPQRSTU' });
  cevap = (u, s) => (u.host === 'api.cloudflare.com' ? analiz([40_000, gun(AN)], [2_000, gun(AN)], [30_000, gun(AN - GUN)]) : met(u, s));
  await sunucu.scheduled(null, o);
  const d = durum(o); d.sonHata = '<script>alert(1)</script>'; o.kayit.set('durum', JSON.stringify(d));
  const y = await sor(o, '/panel', giris(SIFRE)), h = await y.text();
  assert.equal(y.status, 200);
  assert.match(h, /%42</); assert.match(h, /42\.000 \/ 100\.000/); assert.match(h, /9\.904/);
  assert.doesNotMatch(h, /<script|gizli|undefined|NaN|parolasi/);
  assert.match(y.headers.get('content-security-policy')!, /default-src 'none'/);
  assert.equal(y.headers.get('cache-control'), 'no-store');
  for (const x of istekler.filter((i) => i.u.host === 'api.met.no')) assert.doesNotMatch(JSON.stringify(x.s), /gizli/);
});
test('uyarı: bot yalnızca kodu yazana bağlanır, her eşikte bir kez haber verir', async () => {
  const KOD = 'deneme-konusu-0123456789', BOT = '123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef';
  const o = ortam({ ANALIZ_ANAHTARI: 'a', HESAP_KIMLIGI: 'h', BILDIRIM_KONUSU: KOD, TELEGRAM_ANAHTARI: BOT });
  let n = 50_000, tg = 200;
  const haber: { chat_id: number; text: string; disable_notification: boolean }[] = [];
  let mesajlar = [{ update_id: 7, message: { text: 'merhaba', chat: { id: 666, type: 'private' } } }, { update_id: 8, message: { text: KOD, chat: { id: 999, type: 'group' } } }];
  cevap = (u, s) => {
    if (u.host === 'api.telegram.org') {
      assert.ok(u.pathname.startsWith(`/bot${BOT}/`));
      if (u.pathname.endsWith('/getUpdates')) { const r = Response.json({ ok: true, result: u.searchParams.has('offset') ? [] : mesajlar }); if (u.searchParams.has('offset')) mesajlar = []; return r; }
      if (tg === 200) haber.push(JSON.parse(s.body as string));
      return new Response('{}', { status: tg });
    }
    return u.host === 'api.cloudflare.com' ? analiz([n, gun(AN)]) : met(u, s);
  };
  await don(o, 2); assert.equal(haber.length, 0, 'kodu bilmeyen ya da grup sohbeti bağlanamaz'); assert.match(durum(o).haberHatasi!, /eşleşme kodunu/);
  mesajlar = [{ update_id: 9, message: { text: ` ${KOD} `, chat: { id: 4242, type: 'private' } } }];
  await don(o, 2); assert.equal(haber.length, 1); assert.equal(haber[0].chat_id, 4242); assert.match(haber.shift()!.text, /^Uyarılar açık/);
  n = 71_000; tg = 500; await don(o, 1); assert.equal(haber.length, 0); assert.equal(durum(o).haberHatasi, 'Telegram 500');
  tg = 200; await don(o, 3); assert.equal(haber.length, 1); assert.match(haber[0].text, /%70/); assert.equal(haber[0].disable_notification, true);
  n = 95_000; await don(o, 3); assert.equal(haber.length, 2); assert.match(haber[1].text, /95\.000/); assert.equal(haber[1].disable_notification, false);
  n = 120_000; await don(o, 3); assert.equal(haber.length, 3); assert.match(haber[2].text, /doldu/);
  assert.equal(durum(o).haberHatasi, '');
});
test('uyarı: veri eskirse ve ölçüm durursa haber verilir; ilk dolumda yanlış alarm yok', async () => {
  const o = ortam(); cevap = met;
  for (let i = 0; i < GRUP_SAYISI; i++) { await don(o, 1); assert.deepEqual(uyarilar(o, durum(o), simdi, GRUP_SAYISI), []); }
  assert.equal(uyarilar(o, durum(o), simdi + 12 * SAAT, GRUP_SAYISI)[0].baslik, 'Bazı şehirlerin havası yenilenmiyor');
  assert.equal(uyarilar(ortam({ ANALIZ_ANAHTARI: 'a' }), { ...BOS, olcum: AN, olcumHatasi: 'x' }, AN + 2 * GUN, 0)[0].baslik, 'Kullanım sayısı okunamıyor');
});
test('panel: ücretli pakette aylık sınır ve ücret', () => {
  const kullanim = { '2026-12-01': { istek: 12_500_000, hata: 0 }, '2026-11-30': { istek: 9e9, hata: 0 } };
  const u = ozet(ortam({ PAKET: 'ucretli' }), { ...BOS, kullanim }, AN);
  assert.equal(u.oran, 125); assert.equal(u.ucret.toFixed(2), '5.90');
});
test('sunucu: MET simgelerinin hepsi tanınır', () => {
  const yagis = ['rain', 'sleet', 'snow'].flatMap((x) => ['light', '', 'heavy'].flatMap((g) => [`${g}${x}`, `${g}${x}andthunder`, `${g}${x}showers`]));
  const firtina = ['lightrainshowersandthunder', 'rainshowersandthunder', 'heavyrainshowersandthunder', 'lightssleetshowersandthunder', 'sleetshowersandthunder', 'heavysleetshowersandthunder', 'lightssnowshowersandthunder', 'snowshowersandthunder', 'heavysnowshowersandthunder'];
  const l = ['clearsky_day', 'fair_night', 'partlycloudy_polartwilight', 'cloudy', 'fog', ...yagis, ...firtina];
  assert.equal(new Set(l).size, 41);
  for (const s of l) assert.equal(typeof metKodu(s), 'number', s);
  for (const s of ['__proto__', 'constructor', 'yok', '', null, 5]) assert.equal(metKodu(s), undefined);
  assert.equal(metCevir(seri(AN, 10), AN), null);
  assert.equal(grupNo('toString'), -1);
});
test('sunucu: depoda gizli bilgi yok, kullanıcı kaydı kapalı', () => {
  const a = fs.readFileSync('sunucu/wrangler.jsonc', 'utf8');
  assert.match(a, /"observability": \{ "enabled": false \}/);
  assert.doesNotMatch(a, /SIFRE|ANAHTARI|HESAP_KIMLIGI|BILDIRIM_KONUSU|TELEGRAM|account_id/);
  for (const f of ['.gitignore', '.easignore']) assert.match(fs.readFileSync(f, 'utf8'), /\.dev\.vars/);
  for (const f of fs.readdirSync('sunucu/src')) assert.doesNotMatch(fs.readFileSync(`sunucu/src/${f}`, 'utf8'), /console\./, f);
});

test('sunucu: kendi yenileme çalışmaları kullanıcı sayılmaz', () => {
  const an = Date.UTC(2026, 11, 23, 12);
  const kisi = (istek: number) => ozet(ortam({ PAKET: 'ucretsiz' }), { ...BOS, kullanim: { '2026-12-22': { istek, hata: 0 } } }, an).kisi;
  assert.equal(kisi(190), 0);
  assert.equal(kisi(KENDI_ISTEK), 0);
  assert.equal(kisi(KENDI_ISTEK + 300), 100);
  const dakika = Number(/"crons": \["\d+-59\/(\d+) /.exec(fs.readFileSync('sunucu/wrangler.jsonc', 'utf8'))![1]);
  assert.equal(KENDI_ISTEK, (24 * 60) / dakika);
});
