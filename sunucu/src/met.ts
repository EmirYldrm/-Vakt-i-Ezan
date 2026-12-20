import { SEHIRLER, sehirKimligi } from '../../src/veri/sehirler';
import { DAKIKA, gun, SAAT, sonGunler, type Durum, type Grup, type Ortam, type Satir } from './ortam';

const MET = 'https://api.met.no/weatherapi/locationforecast/2.0/compact';
export const GRUP_BOYU = 6;
export const KIMLIKLER = SEHIRLER.map(sehirKimligi);
const YER = new Map(KIMLIKLER.map((k, i) => [k, i]));
export const GRUP_SAYISI = Math.ceil(SEHIRLER.length / GRUP_BOYU);
export const grupNo = (kimlik: string) => { const i = YER.get(kimlik); return i === undefined ? -1 : Math.floor(i / GRUP_BOYU); };

/** MET Türkiye için aynı yeri 3 saatten sık sormamayı istiyor */
export const YENILE = 3 * SAAT;
const SAKLANAN_SAAT = 48;
const EN_BUYUK = 400_000;

/** MET'in simge adları → Dünya Meteoroloji Örgütü kodları (uygulamanın bildiği dil) */
const KOD: Record<string, number> = { clearsky: 0, fair: 1, partlycloudy: 2, cloudy: 3, fog: 45 };
for (const [ad, hafif, orta, kuvvetli] of [['rain', 61, 63, 65], ['rainshowers', 80, 81, 82], ['sleet', 68, 69, 69], ['sleetshowers', 68, 69, 69], ['snow', 71, 73, 75], ['snowshowers', 85, 86, 86]] as const) {
  KOD[`light${ad}`] = hafif; KOD[ad] = orta; KOD[`heavy${ad}`] = kuvvetli;
  const kar = ad.startsWith('snow');
  // "lightss…" MET'in kendi yazım hatası; onlar da düzeltmiyor
  for (const on of ['light', 'lights', '', 'heavy']) KOD[`${on}${ad}andthunder`] = kar ? (on === 'heavy' ? 75 : 73) : on === 'heavy' ? 97 : 95;
}
export function metKodu(simge: unknown): number | undefined {
  const ad = typeof simge === 'string' ? simge.replace(/_(day|night|polartwilight)$/, '') : '';
  return Object.hasOwn(KOD, ad) ? KOD[ad] : undefined;
}

const sayi = (x: unknown, az: number, cok: number): x is number => typeof x === 'number' && x >= az && x <= cok;

/** MET'in 40 KB'lık cevabından 48 saatlik küçük tablo; biçim bozuksa null */
export function metCevir(y: unknown, an: number): Satir[] | null {
  const seri = (y as { properties?: { timeseries?: unknown } } | null)?.properties?.timeseries;
  if (!Array.isArray(seri)) return null;
  const s: Satir[] = [];
  const ilk = Math.floor(an / SAAT);
  for (const x of seri) {
    const saat = Date.parse(x?.time) / SAAT;
    if (!Number.isInteger(saat) || saat < ilk) continue;
    if (saat >= ilk + SAKLANAN_SAAT) break;
    const d = x.data?.instant?.details;
    const kod = metKodu((x.data?.next_1_hours ?? x.data?.next_6_hours)?.summary?.symbol_code);
    if (kod === undefined || !sayi(d?.air_temperature, -90, 65) || !sayi(d?.cloud_area_fraction, 0, 100) || !sayi(d?.wind_speed, 0, 120)) continue;
    s.push([saat, Math.round(d.air_temperature * 10) / 10, Math.round(d.cloud_area_fraction), Math.round(d.wind_speed * 3.6), kod]);
  }
  return s.length >= 24 ? s : null;
}

const oku = async (y: Response) => {
  if (Number(y.headers.get('content-length') ?? 0) > EN_BUYUK) throw new Error('cevap çok büyük');
  const m = await y.text();
  if (m.length > EN_BUYUK) throw new Error('cevap çok büyük');
  return JSON.parse(m) as unknown;
};

/** En bayat grubu yeniler. Kullanıcı isteğinden hiç tetiklenmez: MET'e giden istek sayısı kullanıcı sayısına bağlı değildir */
export async function grupYenile(o: Ortam, d: Durum, an: number): Promise<void> {
  if (an < d.bekle) return;
  if (!/^https:\/\/\S+\.\S+/.test(o.ILETISIM_ADRESI ?? '')) { d.sonHata = 'ILETISIM_ADRESI yazılmamış; MET Norway iletişim adresi olmadan sorulmaz'; return; }
  let n = -1, enEski = Infinity;
  for (let i = 0; i < GRUP_SAYISI; i++) {
    const t = d.tamam[i] ?? 0, x = d.denendi[i] ?? 0;
    // Eksik kalan grup en erken 30 dakika sonra yeniden denenir
    if (an - t < YENILE || an - x < 30 * DAKIKA) continue;
    if (x < enEski) { enEski = x; n = i; }
  }
  if (n < 0) return;
  d.denendi[n] = an;
  const sayac = (d.met[gun(an)] ??= { istek: 0, hata: 0 });
  let eski: Grup = {};
  try { eski = JSON.parse((await o.DEPO.get(`grup:${n}`)) ?? '{}') ?? {}; } catch { /* bozuksa baştan */ }
  const yeni: Grup = {};
  let eksik = 0;

  await Promise.all(SEHIRLER.slice(n * GRUP_BOYU, (n + 1) * GRUP_BOYU).map(async (s) => {
    const k = sehirKimligi(s), onceki = eski[k];
    if (onceki) yeni[k] = onceki;
    if (onceki && an - onceki.an < YENILE) return;
    if (onceki?.bitis && onceki.bitis > an) { eksik++; return; }
    try {
      sayac.istek++;
      const y = await fetch(`${o.DENEME_MET ?? MET}?lat=${s.enlem.toFixed(2)}&lon=${s.boylam.toFixed(2)}`, {
        headers: { 'User-Agent': `VaktiEzan/1.0 ${o.ILETISIM_ADRESI}`, Accept: 'application/json', ...(onceki?.degisim ? { 'If-Modified-Since': onceki.degisim } : {}) },
        redirect: 'manual', signal: AbortSignal.timeout(10_000),
      });
      if (y.status === 429 || y.status === 403) {
        d.bekle = Math.max(d.bekle, an + (y.status === 403 ? 6 : 1) * SAAT);
        throw new Error(`MET ${y.status}: ${y.status === 403 ? 'erişim reddedildi' : 'çok istek'}`);
      }
      const bitis = Date.parse(y.headers.get('expires') ?? '');
      const ortak = { an, ...(bitis > an ? { bitis: Math.min(bitis, an + 6 * SAAT) } : {}) };
      if (y.status === 304 && onceki && onceki.s.at(-1)![0] * SAAT > an + 24 * SAAT) { yeni[k] = { ...onceki, ...ortak }; return; }
      if (y.status !== 200 && y.status !== 203) {
        // Saklanan tablo kısaldıysa bir sonrakinde koşulsuz, tam cevap istenir
        if (y.status === 304 && onceki) yeni[k] = { an: onceki.an, s: onceki.s };
        throw new Error(`MET ${y.status}`);
      }
      d.eskiSurum = y.status === 203;
      const t = metCevir(await oku(y), an);
      if (!t) throw new Error('MET cevabı beklenen biçimde değil');
      yeni[k] = { s: t, ...ortak, degisim: y.headers.get('last-modified')?.slice(0, 40) };
    } catch (e) {
      eksik++; sayac.hata++;
      d.sonHata = `${new Date(an).toISOString().slice(0, 16)} ${s.ad}: ${e instanceof Error ? e.message : 'bilinmeyen'}`.slice(0, 200);
    }
  }));
  if (Object.keys(yeni).length) await o.DEPO.put(`grup:${n}`, JSON.stringify(yeni));
  if (!eksik) d.tamam[n] = an;
  d.met = sonGunler(d.met, an, 14);
}
