import { getCalendars } from 'expo-localization';
import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { SEHIRLER, type Sehir } from '../veri/sehirler';
import type { Konum } from '../vakit/hesap';
import { ayarla } from './ayarlar';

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

/** Cihaz konumunu alır. Yer adı işletim sisteminin kendi servisinden gelir; bulunamazsa en yakın şehir yazılır. */
export async function konumuBul(izinIste: boolean): Promise<'tamam' | 'izin-yok' | 'hata'> {
  try {
    const izin = izinIste
      ? await Location.requestForegroundPermissionsAsync()
      : await Location.getForegroundPermissionsAsync();
    if (!izin.granted) return 'izin-yok';
    const k =
      (await Location.getLastKnownPositionAsync({ maxAge: 30 * 60_000 }).catch(() => null)) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
    const enlem = yuvarla(k.coords.latitude), boylam = yuvarla(k.coords.longitude);
    let ad = '';
    let ulke = '';
    try {
      const [a] = await Location.reverseGeocodeAsync({ latitude: enlem, longitude: boylam });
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
    const dilim = getCalendars()[0]?.timeZone ?? 'Europe/Istanbul';
    ayarla({ konum: { ad, ulke, enlem, boylam, dilim }, otomatikKonum: true, kurulum: true });
    return 'tamam';
  } catch {
    return 'hata';
  }
}
