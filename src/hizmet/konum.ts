import { getCalendars } from 'expo-localization';
import * as Location from 'expo-location';
import { SEHIRLER, type Sehir } from '../veri/sehirler';
import { ayarla } from './ayarlar';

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
    const { latitude: enlem, longitude: boylam } = k.coords;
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
