export type HavaTuru = 'acik' | 'parcali' | 'bulutlu' | 'sis' | 'yagmur' | 'kar' | 'firtina';

export type Hava = {
  tur: HavaTuru;
  ad: string;
  /** °C, yuvarlanmış */
  sicaklik: number;
  /** km/sa */
  ruzgar: number;
  sahne: HavaSahnesi;
  /** Ölçümün alındığı an (ms) */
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

type Satir = [ad: string, tur: HavaTuru, yagmur: number, kar: number, sis: number];
/** Dünya Meteoroloji Örgütü hava kodları */
const KOD: Record<number, Satir> = {
  0: ['Açık', 'acik', 0, 0, 0], 1: ['Az bulutlu', 'acik', 0, 0, 0], 2: ['Parçalı bulutlu', 'parcali', 0, 0, 0], 3: ['Kapalı', 'bulutlu', 0, 0, 0],
  45: ['Sisli', 'sis', 0, 0, 0.75], 48: ['Kırağılı sis', 'sis', 0, 0, 0.85],
  51: ['Hafif çisenti', 'yagmur', 0.2, 0, 0.1], 53: ['Çisenti', 'yagmur', 0.3, 0, 0.12], 55: ['Yoğun çisenti', 'yagmur', 0.4, 0, 0.16],
  56: ['Dondurucu çisenti', 'yagmur', 0.25, 0, 0.12], 57: ['Dondurucu çisenti', 'yagmur', 0.4, 0, 0.16],
  61: ['Hafif yağmur', 'yagmur', 0.4, 0, 0.08], 63: ['Yağmurlu', 'yagmur', 0.65, 0, 0.14], 65: ['Kuvvetli yağmur', 'yagmur', 1, 0, 0.24],
  66: ['Dondurucu yağmur', 'yagmur', 0.45, 0, 0.1], 67: ['Dondurucu yağmur', 'yagmur', 0.85, 0, 0.2],
  71: ['Hafif kar', 'kar', 0, 0.35, 0.08], 73: ['Karlı', 'kar', 0, 0.65, 0.16], 75: ['Yoğun kar', 'kar', 0, 1, 0.3], 77: ['Kar taneli', 'kar', 0, 0.35, 0.08],
  80: ['Hafif sağanak', 'yagmur', 0.45, 0, 0.06], 81: ['Sağanak', 'yagmur', 0.75, 0, 0.12], 82: ['Kuvvetli sağanak', 'yagmur', 1, 0, 0.24],
  85: ['Hafif kar', 'kar', 0, 0.45, 0.1], 86: ['Kar sağanağı', 'kar', 0, 0.9, 0.24],
  95: ['Fırtınalı', 'firtina', 0.7, 0, 0.14], 96: ['Dolulu fırtına', 'firtina', 0.85, 0, 0.18], 97: ['Kuvvetli fırtına', 'firtina', 1, 0, 0.24], 99: ['Dolulu fırtına', 'firtina', 1, 0, 0.24],
};

const kis = (x: number) => Math.min(1, Math.max(0, x));
const sayi = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** Open-Meteo yanıtını uygulamanın diline çevirir; eksik ya da bozuk yanıtta null */
export function havaCevir(yanit: unknown, an: number): Hava | null {
  const c = (yanit as { current?: Record<string, unknown> } | null)?.current;
  if (!c || !sayi(c.temperature_2m) || !sayi(c.weather_code)) return null;
  const [ad, tur, yagmur, kar, sis] = KOD[c.weather_code] ?? KOD[2];
  const ortu = sayi(c.cloud_cover) ? kis(c.cloud_cover / 100) : tur === 'acik' ? 0.1 : 0.6;
  const yagis = Math.max(yagmur, kar);
  return {
    tur, ad, an,
    sicaklik: Math.round(c.temperature_2m) + 0,          // -0 yazılmasın
    ruzgar: sayi(c.wind_speed_10m) ? Math.max(0, c.wind_speed_10m) : 8,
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

/** Konum yaklaşık 10 km'ye yuvarlanır: hava için yeterli, kişinin tam yerini dışarı vermez */
export function havaAdresi(enlem: number, boylam: number) {
  return `https://api.open-meteo.com/v1/forecast?latitude=${enlem.toFixed(1)}&longitude=${boylam.toFixed(1)}&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m`;
}
