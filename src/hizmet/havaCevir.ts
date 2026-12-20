import { SEHIRLER, sehirKimligi } from '../veri/sehirler';

export type HavaTuru = 'acik' | 'parcali' | 'bulutlu' | 'sis' | 'yagmur' | 'kar' | 'firtina';

export type Hava = {
  tur: HavaTuru;
  ad: string;
  /** °C, yuvarlanmış */
  sicaklik: number;
  /** km/sa */
  ruzgar: number;
  sahne: HavaSahnesi;
  /** Tahminin gösterdiği an (ms) */
  an: number;
};
/** Sahnenin kullandığı miktarlar, hepsi 0..1 */
export type HavaSahnesi = { kapali: number; yagmur: number; kar: number; sis: number; firtina: number; bulut: number };

export const SAKIN: HavaSahnesi = { kapali: 0, yagmur: 0, kar: 0, sis: 0, firtina: 0, bulut: 1 };
/** Ayarlardan elle seçilen havalar */
export const SECILEN = {
  yagmur: { kapali: 0.85, yagmur: 0.6, kar: 0, sis: 0.12, firtina: 0, bulut: 1 },
  kar: { kapali: 0.7, yagmur: 0, kar: 0.65, sis: 0.18, firtina: 0, bulut: 1 },
  sis: { kapali: 0.45, yagmur: 0, kar: 0, sis: 0.8, firtina: 0, bulut: 0.6 },
} satisfies Record<string, HavaSahnesi>;

type KodSatiri = [ad: string, tur: HavaTuru, yagmur: number, kar: number, sis: number];
/** Dünya Meteoroloji Örgütü hava kodları */
const KOD: Record<number, KodSatiri> = {
  0: ['Açık', 'acik', 0, 0, 0], 1: ['Az bulutlu', 'acik', 0, 0, 0], 2: ['Parçalı bulutlu', 'parcali', 0, 0, 0], 3: ['Kapalı', 'bulutlu', 0, 0, 0],
  45: ['Sisli', 'sis', 0, 0, 0.75], 48: ['Kırağılı sis', 'sis', 0, 0, 0.85],
  51: ['Hafif çisenti', 'yagmur', 0.2, 0, 0.1], 53: ['Çisenti', 'yagmur', 0.3, 0, 0.12], 55: ['Yoğun çisenti', 'yagmur', 0.4, 0, 0.16],
  56: ['Dondurucu çisenti', 'yagmur', 0.25, 0, 0.12], 57: ['Dondurucu çisenti', 'yagmur', 0.4, 0, 0.16],
  61: ['Hafif yağmur', 'yagmur', 0.4, 0, 0.08], 63: ['Yağmurlu', 'yagmur', 0.65, 0, 0.14], 65: ['Kuvvetli yağmur', 'yagmur', 1, 0, 0.24],
  66: ['Dondurucu yağmur', 'yagmur', 0.45, 0, 0.1], 67: ['Dondurucu yağmur', 'yagmur', 0.85, 0, 0.2],
  68: ['Karla karışık', 'kar', 0, 0.3, 0.1], 69: ['Karla karışık', 'kar', 0, 0.55, 0.18],
  71: ['Hafif kar', 'kar', 0, 0.35, 0.08], 73: ['Karlı', 'kar', 0, 0.65, 0.16], 75: ['Yoğun kar', 'kar', 0, 1, 0.3], 77: ['Kar taneli', 'kar', 0, 0.35, 0.08],
  80: ['Hafif sağanak', 'yagmur', 0.45, 0, 0.06], 81: ['Sağanak', 'yagmur', 0.75, 0, 0.12], 82: ['Kuvvetli sağanak', 'yagmur', 1, 0, 0.24],
  85: ['Hafif kar', 'kar', 0, 0.45, 0.1], 86: ['Kar sağanağı', 'kar', 0, 0.9, 0.24],
  95: ['Fırtınalı', 'firtina', 0.7, 0, 0.14], 96: ['Dolulu fırtına', 'firtina', 0.85, 0, 0.18], 97: ['Kuvvetli fırtına', 'firtina', 1, 0, 0.24], 99: ['Dolulu fırtına', 'firtina', 1, 0, 0.24],
};

const kis = (x: number) => Math.min(1, Math.max(0, x));
const sayi = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** [saat (1970'ten beri), °C, bulut %, rüzgâr km/sa, hava kodu] */
export type Satir = [number, number, number, number, number];
export type Tahmin = { sehir: string; alindi: number; s: Satir[] };

const SAAT = 3_600_000;
/** Bundan eski tahmin yenilenir / artık gösterilmez */
export const TAZE = 3 * SAAT;
export const BAYAT = 24 * SAAT;
/** Bundan uzaktaki şehrin havası bulunulan yeri anlatmaz */
const EN_UZAK_KM = 150;

const uygun = (x: unknown, az: number, cok: number) => sayi(x) && x >= az && x <= cok;
/** Sunucu cevabını denetler: tek bir satır bile beklenen aralıkta değilse hiçbiri kullanılmaz */
export function tahminDenetle(yanit: unknown, sehir: string, alindi: number): Tahmin | null {
  const y = yanit as { v?: unknown; s?: unknown } | null;
  if (!y || y.v !== 1 || !Array.isArray(y.s) || !y.s.length || y.s.length > 100) return null;
  let onceki = 0;
  for (const r of y.s as unknown[]) {
    if (!Array.isArray(r) || r.length !== 5 || !uygun(r[0], 400_000, 2_000_000) || !Number.isInteger(r[0]) || r[0] <= onceki) return null;
    if (!uygun(r[1], -90, 65) || !uygun(r[2], 0, 100) || !uygun(r[3], 0, 450) || !Object.hasOwn(KOD, r[4])) return null;
    onceki = r[0];
  }
  return { sehir, alindi, s: y.s as Satir[] };
}

/** Tahminin bu andaki hali; sıcaklık iki saat arasında yumuşak geçer */
export function simdikiHava({ alindi, s }: Tahmin, an: number): Hava | null {
  if (an - alindi > BAYAT) return null;
  const i = s.findIndex((r) => r[0] === Math.floor(an / SAAT));
  if (i < 0) return null;
  const [saat, derece, bulut, ruzgar, kod] = s[i];
  const sonra = s[i + 1]?.[0] === saat + 1 ? s[i + 1][1] : derece;
  return havaYap(kod, derece + (sonra - derece) * (an / SAAT - saat), bulut, ruzgar, an);
}

export function havaYap(kod: number, derece: number, bulut: number, ruzgar: number, an: number): Hava {
  const [ad, tur, yagmur, kar, sis] = KOD[kod] ?? KOD[2];
  const ortu = kis(bulut / 100), yagis = Math.max(yagmur, kar);
  return {
    tur, ad, an, ruzgar,
    sicaklik: Math.round(derece) + 0,                    // -0 yazılmasın
    sahne: {
      yagmur, kar, sis,
      kapali: yagis > 0 ? 0.6 + 0.35 * yagis : tur === 'sis' ? 0.45 : tur === 'bulutlu' ? 0.6 + 0.2 * kis((ortu - 0.8) / 0.2) : kis((ortu - 0.6) / 0.4) * 0.35,
      firtina: tur === 'firtina' ? 1 : 0,
      bulut: tur === 'sis' ? 0.6 : yagis > 0 ? 1 : kis(0.55 + ortu * 1.5),
    },
  };
}

/** Hava, kullanıcının seçtiği rüzgârı hafifletir ya da güçlendirir */
export const havaRuzgari = (h: Hava | null) => (h ? Math.min(1.7, Math.max(0.75, 0.65 + h.ruzgar / 28)) : 1);

/** Konuma en yakın listedeki şehir. Hesap telefonda yapılır; konum hiçbir yere gönderilmez */
export function enYakinSehir({ enlem, boylam }: { enlem: number; boylam: number }): string | null {
  let en = EN_UZAK_KM, kimlik: string | null = null;
  const rad = Math.PI / 180;
  for (const s of SEHIRLER) {
    const a = Math.sin(((s.enlem - enlem) * rad) / 2) ** 2 + Math.cos(enlem * rad) * Math.cos(s.enlem * rad) * Math.sin(((s.boylam - boylam) * rad) / 2) ** 2;
    const km = 12_742 * Math.asin(Math.min(1, Math.sqrt(a)));
    if (km < en) { en = km; kimlik = sehirKimligi(s); }
  }
  return kimlik;
}
export const havaAdresi = (sunucu: string, sehir: string) => `${sunucu}/v1/hava/${sehir}`;
