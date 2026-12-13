/**
 * Namaz vakti hesabı. Tamamen cihazda çalışır; internet gerektirmez ve konum dışarı gönderilmez.
 *
 * Diyanet yöntemi güneşin konumunu gün başına tek değer (00:00 UTC) alıp sabit temkin dakikaları
 * ekler. Diğer yöntemler güneşin konumunu vaktin kendi anında hesaplar.
 * `testler/vakit.test.ts` sonucu Diyanet'in yayımladığı bir yıllık tabloyla karşılaştırır.
 */
export const VAKITLER = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'] as const;
export type VakitAdi = (typeof VAKITLER)[number];
export type GunVakitleri = Record<VakitAdi, Date>;

export type YontemAdi = 'diyanet' | 'mwl' | 'isna' | 'misir' | 'mekke' | 'karaci';
type Yontem = {
  ad: string;
  imsakAcisi: number;
  yatsiAcisi: number;
  /** Yatsı, akşamdan sabit dakika sonra (Ümmü'l-Kurâ) */
  yatsiDakika?: number;
  temkin?: Partial<Record<VakitAdi, number>>;
  gunSabit?: boolean;
};

export const YONTEMLER: Record<YontemAdi, Yontem> = {
  diyanet: {
    ad: 'Diyanet İşleri Başkanlığı',
    imsakAcisi: 18,
    yatsiAcisi: 17,
    temkin: { gunes: -7, ogle: 5, ikindi: 4, aksam: 7 },
    gunSabit: true,
  },
  mwl: { ad: 'Müslüman Dünya Birliği', imsakAcisi: 18, yatsiAcisi: 17 },
  isna: { ad: 'Kuzey Amerika (ISNA)', imsakAcisi: 15, yatsiAcisi: 15 },
  misir: { ad: 'Mısır Genel Kurumu', imsakAcisi: 19.5, yatsiAcisi: 17.5 },
  mekke: { ad: "Ümmü'l-Kurâ (Mekke)", imsakAcisi: 18.5, yatsiAcisi: 18.5, yatsiDakika: 90 },
  karaci: { ad: 'Karaçi İslami İlimler', imsakAcisi: 18, yatsiAcisi: 18 },
};

export type HesapAyari = {
  yontem: YontemAdi;
  /** İkindi: asr-ı evvel (1) ya da asr-ı sânî (2) */
  ikindiGolge: 1 | 2;
  /** Kullanıcının dakika düzeltmeleri */
  duzeltme: Partial<Record<VakitAdi, number>>;
};

export type Konum = { enlem: number; boylam: number };
/** Takvim günü; ay 1-12 */
export type TakvimGunu = { yil: number; ay: number; gun: number };

const RAD = Math.PI / 180;
const DK = 60_000;
const SAAT = 60 * DK;
const sin = (d: number) => Math.sin(d * RAD);
const cos = (d: number) => Math.cos(d * RAD);
const tan = (d: number) => Math.tan(d * RAD);

/** Güneşin deklinasyonu (derece) ve zaman denklemi (saat). */
function gunes(ms: number) {
  const n = ms / 86_400_000 - 10957.5; // J2000'den beri gün
  const T = n / 36525;
  const L = 280.46646 + 36000.76983 * T;
  const g = 357.52911 + 35999.05029 * T;
  const C = (1.914602 - 0.004817 * T) * sin(g) + 0.019993 * sin(2 * g) + 0.000289 * sin(3 * g);
  const om = 125.04 - 1934.136 * T;
  const lam = L + C - 0.00569 - 0.00478 * sin(om);
  const eps = 23.439291 - 0.0130042 * T + 0.00256 * cos(om);
  const dek = Math.asin(sin(eps) * sin(lam)) / RAD;
  let ra = Math.atan2(cos(eps) * sin(lam), cos(lam)) / RAD;
  let e = (L - 0.0057183 - ra) % 360;
  if (e > 180) e -= 360;
  if (e < -180) e += 360;
  return { dek, denklem: e / 15 };
}

export const gunEkle = (g: TakvimGunu, n: number): TakvimGunu => {
  const d = new Date(Date.UTC(g.yil, g.ay - 1, g.gun + n));
  return { yil: d.getUTCFullYear(), ay: d.getUTCMonth() + 1, gun: d.getUTCDate() };
};

/** Diyanet tablosuyla en iyi örtüşme, yuvarlamadan önce 2,5 sn pay bırakınca elde ediliyor (ölçüldü). */
const yuvarla = (ms: number, pay = 0) => Math.round((ms + pay) / DK) * DK;

export function vakitleriHesapla(gun: TakvimGunu, konum: Konum, ayar: HesapAyari): GunVakitleri {
  const y = YONTEMLER[ayar.yontem];
  const t0 = Date.UTC(gun.yil, gun.ay - 1, gun.gun);
  const { enlem, boylam } = konum;

  const ogleAni = (an: number) => t0 + (12 - boylam / 15 - gunes(an).denklem) * SAAT;
  /** Güneşin `yon` tarafında (−1 sabah, +1 akşam) verilen yüksekliğe geldiği an; gelmiyorsa NaN */
  const yukseklikAni = (yukseklik: (dek: number) => number, yon: -1 | 1) => {
    let an = y.gunSabit ? t0 : t0 + (12 - boylam / 15) * SAAT;
    for (let i = 0; i < (y.gunSabit ? 1 : 4); i++) {
      const { dek } = gunes(an);
      const c = (sin(yukseklik(dek)) - sin(enlem) * sin(dek)) / (cos(enlem) * cos(dek));
      if (Math.abs(c) > 1) return NaN;
      an = ogleAni(an) + (yon * Math.acos(c) * SAAT) / RAD / 15;
    }
    return an;
  };

  const ogle = ogleAni(y.gunSabit ? t0 : t0 + (12 - boylam / 15) * SAAT);
  // Kutup kuşağında güneş doğmuyor ya da batmıyorsa, öğleden 6 saat önce/sonrası varsayılır.
  const dogusHam = yukseklikAni(() => -0.8333, -1);
  const batisHam = yukseklikAni(() => -0.8333, 1);
  const dogus = Number.isNaN(dogusHam) ? ogle - 6 * SAAT : dogusHam;
  const batis = Number.isNaN(batisHam) ? ogle + 6 * SAAT : batisHam;
  const ikindiHam = yukseklikAni(
    (dek) => Math.atan(1 / (ayar.ikindiGolge + tan(Math.abs(enlem - dek)))) / RAD,
    1,
  );
  const ikindi = Number.isNaN(ikindiHam) ? ogle + (batis - ogle) * 0.6 : ikindiHam;

  // Yüksek enlemlerde şafak/şafak-ı ahmer kaybolabildiği için imsak ve yatsı geceye oranla sınırlanır.
  const gece = 24 * SAAT - (batis - dogus);
  const oran = Math.abs(enlem) > 48 ? 1 / 7 : 1 / 2;
  let imsak = yukseklikAni(() => -y.imsakAcisi, -1);
  let yatsi = y.yatsiDakika ? batis + y.yatsiDakika * DK : yukseklikAni(() => -y.yatsiAcisi, 1);
  // Güneşin hiç doğmadığı kutup günlerinde de sıra bozulmasın diye doğuştan sonraya düşen imsak da sınırlanır.
  if (Number.isNaN(imsak) || imsak < dogus - gece * oran || imsak >= dogus) imsak = dogus - gece * oran;
  if (Number.isNaN(yatsi) || yatsi > batis + gece * oran || yatsi <= batis) yatsi = batis + gece * oran;

  const ham = { imsak, gunes: dogus, ogle, ikindi, aksam: batis, yatsi };
  const sonuc = {} as GunVakitleri;
  for (const v of VAKITLER) {
    const ek = (y.temkin?.[v] ?? 0) + (ayar.duzeltme[v] ?? 0);
    sonuc[v] = new Date(yuvarla(ham[v], y.gunSabit ? 2500 : 0) + ek * DK);
  }
  return sonuc;
}

/** Kâbe yönü, gerçek kuzeyden saat yönünde derece. */
export function kibleAcisi({ enlem, boylam }: Konum) {
  const kE = 21.422487;
  const dB = 39.826206 - boylam;
  const a = Math.atan2(sin(dB), cos(enlem) * tan(kE) - sin(enlem) * cos(dB)) / RAD;
  return (a + 360) % 360;
}

export function kabeUzakligiKm({ enlem, boylam }: Konum) {
  const kE = 21.422487;
  const a = sin((kE - enlem) / 2) ** 2 + cos(enlem) * cos(kE) * sin((39.826206 - boylam) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}
