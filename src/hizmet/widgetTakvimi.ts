import { takvimGunu, vakitListesi } from '../vakit/durum';
import { gunEkle, type VakitAdi } from '../vakit/hesap';
import type { Ayarlar } from './ayarlar';
import { hesapAyari } from './hesapAyari';

/** "Akşama 1:13" gibi okunsun diye vakit adları yönelme ekiyle */
const VAKTE: Record<VakitAdi, string> = {
  imsak: 'İmsaka', gunes: 'Güneşe', ogle: 'Öğleye', ikindi: 'İkindiye', aksam: 'Akşama', yatsi: 'Yatsıya',
};

/** Widget'ın uygulama açılmadan kendi başına ilerleyebileceği vakit listesi */
export function widgetTakvimi(a: Ayarlar, gunSayisi: number, simdi = new Date()) {
  const l = vakitListesi(gunEkle(takvimGunu(simdi, a.konum.dilim), -1), gunSayisi + 1, a.konum, hesapAyari(a));
  return l.slice(1)
    .map((v, i) => ({ ad: VAKTE[v.ad], bas: l[i].an.getTime(), an: v.an.getTime(), tema: l[i].ad }))
    .filter((v) => v.an > simdi.getTime());
}
