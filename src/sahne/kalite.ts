/**
 * Sahnenin telefona göre yükü. Sahne ana iş parçacığında çizilir: çizim yetişmezse yalnız manzara değil bütün uygulama donar.
 * Bu yüzden otomatik modda geciken kareler sayılır ve gerekirse bir alt kademeye inilir.
 */
export type Kalite = 'oto' | 'yuksek' | 'dengeli' | 'tasarruf';
/** yogunluk: dp başına çizilen piksel; kalanını ekran büyütür. hiz: saniyedeki kare, 0 ise sahne durur */
export const KADEMELER = [
  { yogunluk: 2, hiz: 30 },
  { yogunluk: 1.5, hiz: 30 },
  { yogunluk: 1.1, hiz: 20 },
  { yogunluk: 0.8, hiz: 15 },
  { yogunluk: 1.5, hiz: 0 },
] as const;
const SECILEN: Record<Exclude<Kalite, 'oto'>, number> = { yuksek: 0, dengeli: 1, tasarruf: 2 };
export const kademeBul = (kalite: Kalite, oto: number) => Math.min(KADEMELER.length - 1, Math.max(0, kalite === 'oto' ? oto : SECILEN[kalite]));

/** Telefon bir kez ısındı ya da başka uygulama yordu diye sahne sonsuza dek hafif kalmaz: üç günde bir üst kademe yeniden denenir */
export const kademeDene = (oto: number, an: number, simdi: number) => (oto > 0 && Math.abs(simdi - an) > 3 * 86_400_000 ? oto - 1 : oto);

export type Sayac = { bekle: number; sure: number; kare: number; gec: number; ust: number };
/** Açılış ve kademe geçişinde ilk kareler doku yüklediği için sayılmaz */
export const YENI_SAYAC: Sayac = { bekle: 1500, sure: 0, kare: 0, gec: 0, ust: 0 };
const PENCERE = 1500;

/**
 * Bir sahne karesini sayar. `gecen`: önceki sahne karesinden bu yana (ms), `beklenen`: olması gereken.
 * Dönen `in`: inilecek kademe sayısı. Kısa bir takılma yetmez; çok ağır durumda bir pencerede iki kademe inilir.
 */
export function kareSay(s: Sayac, gecen: number, beklenen: number): { s: Sayac; in: number } {
  'worklet';
  if (gecen > 3000) return { s: { bekle: 1500, sure: 0, kare: 0, gec: 0, ust: 0 }, in: 0 };   // uygulama arka plandaydı
  if (s.bekle > 0) return { s: { ...s, bekle: s.bekle - gecen }, in: 0 };
  const y = { ...s, sure: s.sure + gecen, kare: s.kare + 1, gec: s.gec + (gecen > beklenen * 1.5 ? 1 : 0) };
  if (y.sure < PENCERE) return { s: y, in: 0 };
  const oran = y.gec / y.kare;
  const sifir = { bekle: 0, sure: 0, kare: 0, gec: 0 };
  if (oran > 0.8 && y.sure / y.kare > beklenen * 2.5) return { s: { ...sifir, ust: 0 }, in: 2 };
  if (oran > 0.35) return s.ust >= 1 ? { s: { ...sifir, ust: 0 }, in: 1 } : { s: { ...sifir, ust: s.ust + 1 }, in: 0 };
  return { s: { ...sifir, ust: 0 }, in: 0 };
}
