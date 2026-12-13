import { gunEkle, vakitleriHesapla, type GunVakitleri, type HesapAyari, type TakvimGunu, type VakitAdi, VAKITLER } from './hesap';
import type { Sehir } from '../veri/sehirler';

export const VAKIT_ADI: Record<VakitAdi, string> = {
  imsak: 'İmsak', gunes: 'Güneş', ogle: 'Öğle', ikindi: 'İkindi', aksam: 'Akşam', yatsi: 'Yatsı',
};

const bicimler = new Map<string, Intl.DateTimeFormat>();
const bicim = (dilim: string, tur: 'saat' | 'gun') => {
  const k = tur + dilim;
  let b = bicimler.get(k);
  if (!b) {
    b = tur === 'saat'
      ? new Intl.DateTimeFormat('en-GB', { timeZone: dilim, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      : new Intl.DateTimeFormat('en-CA', { timeZone: dilim, year: 'numeric', month: '2-digit', day: '2-digit' });
    bicimler.set(k, b);
  }
  return b;
};
/** Saati, konumun kendi saat diliminde yazar */
export const saatYaz = (d: Date, dilim: string) => bicim(dilim, 'saat').format(d);
export function takvimGunu(d: Date, dilim: string): TakvimGunu {
  const p = Object.fromEntries(bicim(dilim, 'gun').formatToParts(d).map((x) => [x.type, x.value]));
  return { yil: +p.year, ay: +p.month, gun: +p.day };
}
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const tarihYaz = (g: TakvimGunu) => `${g.gun} ${AYLAR[g.ay - 1]}`;
export const gunAdi = (g: TakvimGunu) => GUNLER[new Date(Date.UTC(g.yil, g.ay - 1, g.gun)).getUTCDay()];

export type VakitDurumu = {
  gun: TakvimGunu;
  bugun: GunVakitleri;
  simdiki: VakitAdi;
  simdikiAn: Date;
  siradaki: VakitAdi;
  siradakiAn: Date;
};

/** Verilen günden başlayarak sıralı vakit listesi */
export function vakitListesi(bas: TakvimGunu, gunSayisi: number, konum: Sehir, ayar: HesapAyari) {
  const l: { ad: VakitAdi; an: Date }[] = [];
  for (let i = 0; i < gunSayisi; i++) {
    const v = vakitleriHesapla(gunEkle(bas, i), konum, ayar);
    for (const ad of VAKITLER) l.push({ ad, an: v[ad] });
  }
  return l.sort((a, b) => a.an.getTime() - b.an.getTime());
}

export function vakitDurumu(an: Date, konum: Sehir, ayar: HesapAyari): VakitDurumu {
  const gun = takvimGunu(an, konum.dilim);
  const l = vakitListesi(gunEkle(gun, -1), 3, konum, ayar);
  const i = l.findIndex((v) => v.an > an);
  return {
    gun, bugun: vakitleriHesapla(gun, konum, ayar),
    simdiki: l[i - 1].ad, simdikiAn: l[i - 1].an, siradaki: l[i].ad, siradakiAn: l[i].an,
  };
}
export function sureYaz(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':');
}

/** Saniyesiz biçim: "1 sa 53 dk" */
export function sureKisa(ms: number) {
  const d = Math.max(0, Math.ceil(ms / 60_000));
  const sa = Math.floor(d / 60);
  return sa ? `${sa} sa ${d % 60} dk` : `${d} dk`;
}
