import manyetikVeri from 'geomagnetism/data/wmm-2025.json';
import ManyetikModel from 'geomagnetism/lib/model';
import type { Konum } from '../vakit/hesap';

/** Ham algılayıcı değerinden pusula yönü. Telefona ve işletim sistemine bağlı hiçbir şey içermez; `testler/pusula.test.ts` dener. */
export type Vektor = { x: number; y: number; z: number };

const RAD = Math.PI / 180;
const nokta = (a: Vektor, b: Vektor) => a.x * b.x + a.y * b.y + a.z * b.z;
const carp = (a: Vektor, b: Vektor): Vektor => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const boy = (a: Vektor) => Math.sqrt(nokta(a, a));
const kis = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const aciArasi = (a: Vektor, b: Vektor) => Math.acos(kis(nokta(a, b) / (boy(a) * boy(b) || 1), -1, 1)) / RAD;

/** İki yön arasındaki en kısa fark, -180..180 */
export const aciFarki = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

/** Yerin o noktadaki manyetik alanı (Dünya Manyetik Modeli, WMM2025). */
export type ManyetikAlan = {
  /** Manyetik kuzeyin gerçek kuzeyden sapması, doğu + (derece). Türkiye'de yaklaşık 6° */
  sapma: number;
  /** Alanın yere doğru eğimi (derece) */
  egim: number;
  /** Alanın şiddeti (mikrotesla) */
  siddet: number;
};
export function manyetikAlan({ enlem, boylam }: Konum, an = new Date()): ManyetikAlan {
  const m = new ManyetikModel(manyetikVeri);
  // Model 2029 sonuna kadar geçerli; telefonun tarihi bozuksa ya da süre geçtiyse en yakın gün kullanılır
  const ms = kis(an.getTime() || 0, m.start_date.getTime(), m.end_date.getTime());
  const { decl, incl, f } = m.getTimedModel(new Date(ms)).point([enlem, boylam]);
  return { sapma: decl, egim: incl, siddet: f / 1000 };
}

/** Algılayıcılar telefonun doğal duruşuna göre ölçer; ekran dönükse (yatay doğal duruşlu tabletler) ekrana çevrilir. */
export function ekranaCevir({ x, y, z }: Vektor, ekranAcisi: number): Vektor {
  if (ekranAcisi === 90) return { x: -y, y: x, z };
  if (ekranAcisi === 180) return { x: -x, y: -y, z };
  if (ekranAcisi === 270) return { x: y, y: -x, z };
  return { x, y, z };
}

/**
 * Telefonun baktığı yön, manyetik kuzeyden saat yönünde derece; hesaplanamıyorsa null.
 * `yukari`: durağan telefonda ivmeölçer (göğü gösterir), `alan`: manyetik alan.
 * Telefon yatıkken üst kenarın, dik tutulurken arka kameranın gösterdiği yön alınır; arada yumuşakça geçilir.
 */
export function manyetikYon(yukari: Vektor, alan: Vektor): number | null {
  const dogu = carp(alan, yukari);
  const b = boy(yukari);
  if (b < 1e-6 || boy(dogu) < 1e-3 * b * boy(alan) || boy(alan) < 1e-6) return null;
  const kuzey = carp(yukari, dogu);
  const eD = boy(dogu); const eK = boy(kuzey);
  const dik = kis((Math.abs(yukari.y / b) - 0.7) / 0.2);
  const w = dik * dik * (3 - 2 * dik);
  const ust = [dogu.y / eD, kuzey.y / eK];
  const arka = [-dogu.z / eD, -kuzey.z / eK];
  const d = ust[0] * (1 - w) + arka[0] * w;
  const k = ust[1] * (1 - w) + arka[1] * w;
  if (Math.hypot(d, k) < 1e-3) return null;
  return (Math.atan2(d, k) / RAD + 360) % 360;
}

/** Telefon dururken titreşimi bastıran, çevrilince hemen yetişen süzgeç */
export function suz(eski: Vektor | null, yeni: Vektor, ms: number): Vektor {
  if (!eski) return yeni;
  const fark = Math.max(aciArasi(eski, yeni), Math.abs(boy(yeni) / (boy(eski) || 1) - 1) * 40);
  const sure = 450 - 380 * kis((fark - 3) / 14);
  const a = 1 - Math.exp(-kis(ms, 0, 1000) / sure);
  return { x: eski.x + (yeni.x - eski.x) * a, y: eski.y + (yeni.y - eski.y) * a, z: eski.z + (yeni.z - eski.z) * a };
}

/**
 * Ölçülen alan yerin alanına benzemiyorsa yakında metal ya da mıknatıs vardır veya pusula ayarsızdır.
 * `oncekiZayif`: sınırda gidip gelmesin diye düzelmiş sayılması biraz daha sıkıdır.
 */
export function alanZayif(yukari: Vektor, alan: Vektor, beklenen: ManyetikAlan, oncekiZayif: boolean) {
  const siddetFarki = Math.abs(boy(alan) / beklenen.siddet - 1);
  const egimFarki = Math.abs(90 - aciArasi(alan, { x: -yukari.x, y: -yukari.y, z: -yukari.z }) - beklenen.egim);
  return oncekiZayif ? siddetFarki > 0.2 || egimFarki > 9 : siddetFarki > 0.28 || egimFarki > 13;
}

export type PusulaOkumasi = { yon: number; zayif: boolean };

/** İki algılayıcının ölçümlerini birleştirip gerçek kuzeye göre yön üretir. */
export class Pusula {
  private yukari: Vektor | null = null;
  private alan: Vektor | null = null;
  private yukariAn = 0;
  private alanAn = 0;
  private zayif = false;
  /** Uyarı 0,9 saniyede çıkar, 3 saniyede kalkar: mıknatıs bazı yönlerde kendini gizler, telefon çevrilirken uyarı yanıp sönmesin */
  private degisim = 0;
  ekranAcisi = 0;

  constructor(public beklenen: ManyetikAlan) {}

  ivme(v: Vektor, an: number) {
    if (!(boy(v) > 0)) return;
    this.yukari = suz(this.yukari, v, an - this.yukariAn);
    this.yukariAn = an;
  }

  manyetik(v: Vektor, an: number): PusulaOkumasi | null {
    if (!(boy(v) > 0)) return null;
    this.alan = suz(this.alan, v, an - this.alanAn);
    this.alanAn = an;
    if (!this.yukari) return null;
    const yon = manyetikYon(ekranaCevir(this.yukari, this.ekranAcisi), ekranaCevir(this.alan, this.ekranAcisi));
    if (yon === null) return null;
    if (alanZayif(this.yukari, this.alan, this.beklenen, this.zayif) === this.zayif) this.degisim = an;
    else if (an - this.degisim > (this.zayif ? 3000 : 900)) { this.zayif = !this.zayif; this.degisim = an; }
    return { yon: (yon + this.beklenen.sapma + 360) % 360, zayif: this.zayif };
  }
}
