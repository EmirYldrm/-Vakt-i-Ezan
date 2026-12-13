/** Kullanıcının kişiselleştirebildiği görünüm seçenekleri */
export type Duzen = 'gokte' | 'altta' | 'sade';
export type Zemin = 'yok' | 'hafif' | 'cam';
export type YaziBoyu = 'kucuk' | 'normal' | 'buyuk';
export type Ruzgar = 'hafif' | 'normal' | 'kuvvetli';
/** Telefon eğilince katmanların kayma miktarı */
export type Derinlik = 'yok' | 'hafif' | 'orta' | 'belirgin' | 'guclu';
export type DogaSesiAyari = 'kapali' | 'manzara' | 'acik';
export type SesDuzeyi = 'kisik' | 'orta' | 'yuksek';
/** Sahnede yağış: bulunulan yerin gerçek havası ya da elle seçilen */
export type SahneHavasi = 'yok' | 'gercek' | 'yagmur' | 'kar' | 'sis';
export type Bulut = 'yok' | 'az' | 'normal';

/** Manzaranın üstünde, içinde bulunulan vakti ve ilerlemeyi gösteren renk */
export const VURGULAR = {
  altin: { ad: 'Altın', renk: '#ffe09a' },
  gul: { ad: 'Gül', renk: '#ffc4c9' },
  nane: { ad: 'Nane', renk: '#b9f2d0' },
  gok: { ad: 'Gök mavisi', renk: '#b8deff' },
  eflatun: { ad: 'Eflatun', renk: '#decfff' },
} as const;
export type Vurgu = keyof typeof VURGULAR;

export const YAZI_KATSAYI: Record<YaziBoyu, number> = { kucuk: 0.88, normal: 1, buyuk: 1.14 };
export const RUZGAR_KATSAYI: Record<Ruzgar, number> = { hafif: 0.45, normal: 1, kuvvetli: 1.7 };

export const DERINLIK_KATSAYI: Record<Derinlik, number> = { yok: 0, hafif: 1, orta: 2, belirgin: 3, guclu: 4 };
export const SES_KATSAYI: Record<SesDuzeyi, number> = { kisik: 0.3, orta: 0.6, yuksek: 1 };

export type Gorunum = {
  duzen: Duzen; zemin: Zemin; vurgu: Vurgu; yaziBoyu: YaziBoyu;
  saniye: boolean; hicriTarih: boolean; ayet: boolean;
  ruzgar: Ruzgar; bulut: Bulut; kuslar: boolean;
  ucusan: boolean; derinlik: Derinlik;
};
export const VARSAYILAN_GORUNUM: Gorunum = {
  duzen: 'altta', zemin: 'yok', vurgu: 'altin', yaziBoyu: 'normal',
  saniye: true, hicriTarih: true, ayet: false,
  ruzgar: 'normal', bulut: 'normal', kuslar: true,
  ucusan: true, derinlik: 'belirgin',
};
