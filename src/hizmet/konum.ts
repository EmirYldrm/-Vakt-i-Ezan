import { getCalendars } from 'expo-localization';
import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { SEHIRLER, type Sehir } from '../veri/sehirler';
import type { Konum } from '../vakit/hesap';
import { ayarla, ayarlariOku } from './ayarlar';

/** Yaklaşık 100 m: vakit ve kıble için fazlasıyla yeterli, kişinin tam yeri telefonda bile saklanmaz */
const yuvarla = (x: number) => Math.round(x * 1000) / 1000;

/** Telefonun bilinen son yeri; izin verilmemişse sormadan null döner */
export async function gercekYer(): Promise<Konum | null> {
  try {
    if (Platform.OS === 'web' || !(await Location.getForegroundPermissionsAsync()).granted) return null;
    const k = await Location.getLastKnownPositionAsync({ maxAge: 2 * 3_600_000 });
    return k && { enlem: yuvarla(k.coords.latitude), boylam: yuvarla(k.coords.longitude) };
  } catch { return null; }
}

const DAKIKA = 60_000;
/** Süresi dolan iş null döner; telefon konumu hiç veremezse ekran sonsuza dek beklemez */
const enCok = <T,>(is: Promise<T>, ms: number) => {
  let z: ReturnType<typeof setTimeout>;
  return Promise.race([is, new Promise<null>((c) => { z = setTimeout(() => c(null), ms); })]).finally(() => clearTimeout(z));
};
/** Yaklaşık 1 km içinde ve aynı saat diliminde kalındıysa vakitler değişmez, hiçbir şey yeniden kurulmaz */
export const ayniYer = (a: Konum & { dilim: string }, b: Konum & { dilim: string }) =>
  a.dilim === b.dilim && Math.abs(a.enlem - b.enlem) < 0.01 && Math.abs(a.boylam - b.boylam) < 0.01;

// Kullanıcının her seçimi bu sayıyı artırır; o sırada süren daha eski arama artık sonucunu yazamaz
let secim = 0, isteyen = 0, sonBakis = 0;
/** Şehir elle seçildi: süren konum araması seçimi değiştirmesin */
export const sehriSec = (konum: Sehir) => { secim++; ayarla({ konum, otomatikKonum: false, kurulum: true }); };

/** Uygulamaya dönünce: konum açıksa ve son bakıştan bu yana 15 dakika geçtiyse sessizce yenilenir */
export function konumuTazele() {
  if (!ayarlariOku().otomatikKonum || isteyen || Date.now() - sonBakis < 15 * DAKIKA) return;
  konumuBul(false);
}

/** Cihaz konumunu alır. Yer adı işletim sisteminin kendi servisinden gelir; bulunamazsa en yakın şehir yazılır. */
export async function konumuBul(izinIste: boolean): Promise<'tamam' | 'izin-yok' | 'hata' | 'iptal'> {
  if (izinIste) { secim++; isteyen++; }
  const benim = secim;
  sonBakis = Date.now();
  try {
    const izin = izinIste
      ? await Location.requestForegroundPermissionsAsync()
      : await Location.getForegroundPermissionsAsync();
    if (!izin.granted) return 'izin-yok';
    const k =
      (await Location.getLastKnownPositionAsync({ maxAge: 15 * DAKIKA }).catch(() => null)) ??
      (await enCok(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), 20_000));
    if (!k) return 'hata';
    const enlem = yuvarla(k.coords.latitude), boylam = yuvarla(k.coords.longitude);
    const dilim = getCalendars()[0]?.timeZone ?? 'Europe/Istanbul';
    if (benim !== secim) return 'iptal';
    if (!izinIste && ayniYer(ayarlariOku().konum, { enlem, boylam, dilim })) return 'tamam';
    let ad = '';
    let ulke = '';
    try {
      const a = (await enCok(Location.reverseGeocodeAsync({ latitude: enlem, longitude: boylam }), 8000))?.[0];
      const ilce = a?.subregion ?? a?.district ?? a?.city ?? '';
      const il = a?.region ?? a?.city ?? '';
      ad = ilce && il && ilce !== il ? `${ilce}, ${il}` : il || ilce;
      ulke = a?.country ?? '';
    } catch { /* web ya da çevrimdışı */ }
    if (!ad) {
      const uzaklik = (s: Sehir) =>
        (s.enlem - enlem) ** 2 + ((s.boylam - boylam) * Math.cos((enlem * Math.PI) / 180)) ** 2;
      const yakin = SEHIRLER.reduce((a, b) => (uzaklik(b) < uzaklik(a) ? b : a));
      ({ ad, ulke } = uzaklik(yakin) < 2 ? yakin : { ad: 'Konumum', ulke: '' });
    }
    if (benim !== secim) return 'iptal';
    ayarla({ konum: { ad, ulke, enlem, boylam, dilim }, otomatikKonum: true, kurulum: true });
    return 'tamam';
  } catch {
    return 'hata';
  } finally { if (izinIste) isteyen--; }
}
