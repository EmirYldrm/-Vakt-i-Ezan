import { saatYaz, takvimGunu, VAKIT_ADI, vakitListesi } from '../vakit/durum';
import { gunEkle } from '../vakit/hesap';
import type { Ayarlar } from './ayarlar';
import { hesapAyari } from './hesapAyari';

/** Widget'ın uygulama açılmadan kendi başına ilerleyebileceği vakit listesi */
export function widgetTakvimi(a: Ayarlar, gunSayisi: number, simdi = new Date()) {
  const l = vakitListesi(gunEkle(takvimGunu(simdi, a.konum.dilim), -1), gunSayisi + 1, a.konum, hesapAyari(a));
  return l.slice(1)
    .map((v, i) => ({ ad: VAKIT_ADI[v.ad], saat: saatYaz(v.an, a.konum.dilim), bas: l[i].an.getTime(), an: v.an.getTime(), tema: l[i].ad }))
    .filter((v) => v.an > simdi.getTime());
}
