import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import type { AyModu } from '../sahne/gokyuzu';
import type { VakitAdi, YontemAdi } from '../vakit/hesap';
import type { Kalite } from '../sahne/kalite';
import type { ManzaraKimligi } from '../sahne/manzaralar';
import { ISTANBUL, type Sehir } from '../veri/sehirler';
import { ayarlariDenetle } from './ayarDenetimi';
import { VARSAYILAN_GORUNUM, type DogaSesiAyari, type Gorunum, type SahneHavasi, type SesDuzeyi } from './gorunum';

export type Ayarlar = {
  kurulum: boolean;
  /** İlk açılış gezgini izlendi ya da geçildi */
  gezgin: boolean;
  konum: Sehir;
  /** true ise konum açılışta cihazdan yenilenir */
  otomatikKonum: boolean;
  yontem: YontemAdi;
  ikindiGolge: 1 | 2;
  duzeltme: Partial<Record<VakitAdi, number>>;
  bildirim: Partial<Record<VakitAdi, boolean>>;
  /** Vakitten kaç dakika önce; 0 = tam vaktinde */
  bildirimOnce: number;
  /** Android: telefonun çalar saat yöntemi; pil tasarrufu geciktiremez ama üstte saat simgesi görünür */
  kesinAlarm: boolean;
  /** Tanıtımdan sonra bildirim sorusu gösterildi */
  bildirimSoruldu: boolean;
  ayModu: AyModu;
  hareket: boolean;
  kalite: Kalite;
  /** Otomatik kalitenin bu telefonda indiği kademe */
  otoKademe: number;
  /** Kademenin en son değiştiği an (ms) */
  otoKademeAn: number;
  gorunum: Gorunum;
  /** Manzara modunda ekran kendiliğinden kapanmasın */
  manzaraUyanik: boolean;
  /** Manzara moduna kaç kez girildi; ilk birkaç seferde çıkış ipucu gösterilir */
  manzaraSayisi: number;
  dogaSesi: DogaSesiAyari;
  sesDuzeyi: SesDuzeyi;
  /** Vakit girince kandiller, kuşlar ve ışık halesi */
  ezanAni: boolean;
  /** Ana ekranda sıcaklık; sunucumuza en yakın şehrin adı gönderilir */
  hava: boolean;
  havaSahne: SahneHavasi;
  /** Kütüphaneden seçilen arka plan */
  manzara: ManzaraKimligi;
};

const VARSAYILAN: Ayarlar = {
  kurulum: false, gezgin: false, konum: ISTANBUL, otomatikKonum: false, yontem: 'diyanet', ikindiGolge: 1,
  duzeltme: {}, bildirim: {}, bildirimOnce: 0, kesinAlarm: true, bildirimSoruldu: false, ayModu: 'herGece', hareket: true, kalite: 'oto', otoKademe: 0, otoKademeAn: 0,
  gorunum: VARSAYILAN_GORUNUM, manzaraUyanik: false, manzaraSayisi: 0,
  dogaSesi: 'kapali', sesDuzeyi: 'orta', ezanAni: true,
  hava: true, havaSahne: 'gercek', manzara: 'koy',
};
const ANAHTAR = 'ayarlar.v1';

let durum = VARSAYILAN;
const dinleyenler = new Set<() => void>();
const abone = (f: () => void) => { dinleyenler.add(f); return () => { dinleyenler.delete(f); }; };

let yukleme: Promise<void> | undefined;
/** Bir kez okunur: arka plan görevi, açık uygulamadaki yeni ayarların üstüne eskisini yazamaz */
export const ayarlariYukle = () => (yukleme ??= oku());
async function oku() {
  try {
    const ham = await AsyncStorage.getItem(ANAHTAR);
    if (ham) durum = ayarlariDenetle(JSON.parse(ham), VARSAYILAN);
  } catch { /* bozuk kayıt: varsayılanlarla devam */ }
  dinleyenler.forEach((f) => f());
}
export function ayarla(yeni: Partial<Ayarlar>) {
  durum = { ...durum, ...yeni };
  dinleyenler.forEach((f) => f());
  AsyncStorage.setItem(ANAHTAR, JSON.stringify(durum)).catch(() => {});
}
export const gorunumAyarla = (yeni: Partial<Gorunum>) => ayarla({ gorunum: { ...durum.gorunum, ...yeni } });
export const ayarlariOku = () => durum;
export const useAyarlar = () => useSyncExternalStore(abone, ayarlariOku, ayarlariOku);
