import { VAKITLER, YONTEMLER } from '../vakit/hesap';
import { MANZARA_KIMLIKLERI } from '../sahne/manzaralar';
import type { Ayarlar } from './ayarlar';
import { DERINLIK_KATSAYI, RUZGAR_KATSAYI, SES_KATSAYI, VURGULAR, YAZI_KATSAYI, type Gorunum } from './gorunum';

const nesne = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const sayi = (x: unknown, az: number, cok: number) => typeof x === 'number' && x >= az && x <= cok;
const metin = (x: unknown, uzun: number) => typeof x === 'string' && x.length <= uzun;
const biri = (liste: readonly unknown[]) => (x: unknown) => liste.includes(x);
const evetHayir = (x: unknown) => typeof x === 'boolean';
const dilimGecerli = (x: unknown) => {
  try { return metin(x, 64) && !!new Intl.DateTimeFormat('en', { timeZone: x as string }); } catch { return false; }
};
const konumGecerli = (x: unknown) => {
  const k = nesne(x);
  return metin(k.ad, 120) && metin(k.ulke, 120) && sayi(k.enlem, -90, 90) && sayi(k.boylam, -180, 180) && dilimGecerli(k.dilim);
};

type Kural<T> = { [K in keyof T]-?: (x: unknown) => boolean };
const GORUNUM: Kural<Gorunum> = {
  duzen: biri(['gokte', 'altta', 'sade']), zemin: biri(['yok', 'hafif', 'cam']), vurgu: biri(Object.keys(VURGULAR)),
  yaziBoyu: biri(Object.keys(YAZI_KATSAYI)), saniye: evetHayir, hicriTarih: evetHayir, ayet: evetHayir,
  ruzgar: biri(Object.keys(RUZGAR_KATSAYI)), bulut: biri(['yok', 'az', 'normal']), kuslar: evetHayir,
  ucusan: evetHayir, derinlik: biri(Object.keys(DERINLIK_KATSAYI)),
};
const AYAR: Kural<Omit<Ayarlar, 'gorunum' | 'duzeltme' | 'bildirim'>> = {
  kurulum: evetHayir, gezgin: evetHayir, konum: konumGecerli, otomatikKonum: evetHayir, yontem: biri(Object.keys(YONTEMLER)), ikindiGolge: biri([1, 2]),
  bildirimOnce: (x) => sayi(x, 0, 120), kesinAlarm: evetHayir, bildirimSoruldu: evetHayir, ayModu: biri(['herGece', 'gercek']), hareket: evetHayir,
  kalite: biri(['oto', 'yuksek', 'dengeli', 'tasarruf']), otoKademe: (x) => sayi(x, 0, 4) && Number.isInteger(x), otoKademeAn: (x) => sayi(x, 0, 1e14),
  manzaraUyanik: evetHayir, manzaraSayisi: (x) => sayi(x, 0, 1e9), dogaSesi: biri(['kapali', 'manzara', 'acik']),
  sesDuzeyi: biri(Object.keys(SES_KATSAYI)), ezanAni: evetHayir, hava: evetHayir, havaSahne: biri(['yok', 'gercek', 'yagmur', 'kar', 'sis']),
  manzara: biri(MANZARA_KIMLIKLERI),
};
function sec<T extends object>(varsayilan: T, kayit: unknown, kural: Partial<Record<keyof T, (x: unknown) => boolean>>): T {
  const k = nesne(kayit);
  const y = { ...varsayilan };
  for (const ad of Object.keys(kural) as (keyof T & string)[])
    if (Object.hasOwn(k, ad) && kural[ad]!(k[ad])) y[ad] = k[ad] as T[typeof ad];
  return y;
}
const vakitler = (kayit: unknown, kural: (x: unknown) => boolean) =>
  Object.fromEntries(VAKITLER.filter((v) => kural(nesne(kayit)[v])).map((v) => [v, nesne(kayit)[v]]));

/**
 * Telefonda saklı ayarları denetler: bilinmeyen alan alınmaz, geçersiz değer varsayılana döner.
 * Böylece bozulmuş ya da eski sürümden kalmış bir kayıt uygulamanın her açılışta çökmesine yol açamaz.
 */
export function ayarlariDenetle(kayit: unknown, varsayilan: Ayarlar): Ayarlar {
  const k = nesne(kayit);
  return {
    ...sec(varsayilan, k, AYAR),
    gorunum: sec(varsayilan.gorunum, k.gorunum, GORUNUM),
    duzeltme: vakitler(k.duzeltme, (x) => sayi(x, -30, 30) && Number.isInteger(x)),
    bildirim: vakitler(k.bildirim, evetHayir),
  };
}
