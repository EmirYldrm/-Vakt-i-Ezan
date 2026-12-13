import { gunEkle, type TakvimGunu } from './hesap';

export const HICRI_AYLAR = [
  'Muharrem', 'Safer', 'Rebiülevvel', 'Rebiülâhir', 'Cemâziyelevvel', 'Cemâziyelâhir',
  'Recep', 'Şâban', 'Ramazan', 'Şevval', 'Zilkade', 'Zilhicce',
];
export type HicriGun = { gun: number; ay: number; yil: number };

const RAD = Math.PI / 180;
const s = (d: number) => Math.sin(d * RAD);

/** k. yeni ayın (kavuşum) anı, UTC ms. Meeus, Astronomical Algorithms, 49. bölüm. */
function kavusum(k: number) {
  const T = k / 1236.85;
  const jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T;
  const E = 1 - 0.002516 * T;
  const M = 2.5534 + 29.1053567 * k;
  const Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T * T;
  const F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T;
  const O = 124.7746 - 1.56375588 * k;
  const duz =
    -0.4072 * s(Mp) + 0.17241 * E * s(M) + 0.01608 * s(2 * Mp) + 0.01039 * s(2 * F) +
    0.00739 * E * s(Mp - M) - 0.00514 * E * s(Mp + M) + 0.00208 * E * E * s(2 * M) -
    0.00111 * s(Mp - 2 * F) - 0.00057 * s(Mp + 2 * F) + 0.00056 * E * s(2 * Mp + M) -
    0.00042 * s(3 * Mp) + 0.00042 * E * s(M + 2 * F) + 0.00038 * E * s(M - 2 * F) -
    0.00024 * E * s(2 * Mp - M) - 0.00017 * s(O);
  return (jde + duz - 2440587.5) * 86_400_000 - 69_000; // ΔT ≈ 69 sn
}

const GUN = 86_400_000;
/**
 * Diyanet takvimi ayı, hilalin yeryüzünde ilk görülebildiği akşamın ertesi günü başlatır.
 * Kavuşum + 12 saat kuralı Diyanet'in 2026 ve Ocak 2027 ay başlarının tamamını verir (test edilir).
 */
const ayBasi = (k: number) => Math.floor((kavusum(k) + GUN / 2) / GUN) + 1;

// 1 Recep 1448 = 10 Aralık 2026 ↔ k = 333
const K0 = 333;
const AY0 = 1448 * 12 + 6;

export function hicri(g: TakvimGunu): HicriGun {
  const gun = Date.UTC(g.yil, g.ay - 1, g.gun) / GUN;
  let k = Math.round((gun - 10962) / 29.530588861) + 1;
  while (ayBasi(k) > gun) k--;
  const n = AY0 + (k - K0);
  return { gun: gun - ayBasi(k) + 1, ay: (n % 12) + 1, yil: Math.floor(n / 12) };
}

export const hicriYaz = (h: HicriGun) => `${h.gun} ${HICRI_AYLAR[h.ay - 1]} ${h.yil}`;

/** O güne denk gelen dinî gün; kandiller gecesi idrak edilen gün gösterilir. */
export function diniGun(g: TakvimGunu): string | null {
  const h = hicri(g);
  const haftaGunu = new Date(Date.UTC(g.yil, g.ay - 1, g.gun)).getUTCDay();
  if (h.ay === 7 && haftaGunu === 4 && h.gun <= 7) return 'Regaib Kandili';
  const sabit: Record<string, string> = {
    '1.1': 'Hicrî Yılbaşı', '10.1': 'Aşure Günü', '11.3': 'Mevlid Kandili', '26.7': 'Miraç Kandili',
    '14.8': 'Berat Kandili', '1.9': 'Ramazan Başlangıcı', '26.9': 'Kadir Gecesi',
    '1.10': 'Ramazan Bayramı 1. gün', '2.10': 'Ramazan Bayramı 2. gün', '3.10': 'Ramazan Bayramı 3. gün',
    '9.12': 'Kurban Bayramı Arefesi', '10.12': 'Kurban Bayramı 1. gün', '11.12': 'Kurban Bayramı 2. gün',
    '12.12': 'Kurban Bayramı 3. gün', '13.12': 'Kurban Bayramı 4. gün',
  };
  if (sabit[`${h.gun}.${h.ay}`]) return sabit[`${h.gun}.${h.ay}`];
  const yarin = hicri(gunEkle(g, 1));
  if (yarin.ay === 10 && yarin.gun === 1) return 'Ramazan Bayramı Arefesi';
  return null;
}
