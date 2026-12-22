import { VAKIT_ADI, saatYaz, takvimGunu, vakitListesi } from '../vakit/durum';
import type { Ayarlar } from './ayarlar';
import { hesapAyari } from './hesapAyari';

/** iPhone 64'ten fazla bekleyen bildirimi yok sayar; Android'de sınır uygulama başına 500 alarm */
export const IOS_SINIRI = 60;
export const ANDROID_SINIRI = 200;
const GUN_SAYISI = 31;

/** Önümüzdeki bir ayın bildirimleri. Son bir dakikada çalması gerekenler de listede kalır ki geciken silinmesin */
export function bildirimPlani(a: Pick<Ayarlar, 'konum' | 'yontem' | 'ikindiGolge' | 'duzeltme' | 'bildirim' | 'bildirimOnce'>, simdi: Date, sinir: number) {
  return vakitListesi(takvimGunu(simdi, a.konum.dilim), GUN_SAYISI, a.konum, hesapAyari(a as Ayarlar))
    .filter((v) => a.bildirim[v.ad])
    .map((v) => {
      const ad = VAKIT_ADI[v.ad], zil = new Date(v.an.getTime() - a.bildirimOnce * 60_000);
      return {
        kimlik: `vakit-${v.ad}-${zil.getTime()}`, zil,
        baslik: a.bildirimOnce ? `${ad} vaktine ${a.bildirimOnce} dakika` : `${ad} vakti`,
        metin: `${a.konum.ad} için ${ad.toLocaleLowerCase('tr')} vakti ${saatYaz(v.an, a.konum.dilim)}`,
      };
    })
    .filter((v) => v.zil.getTime() > simdi.getTime() - 60_000)
    .slice(0, sinir);
}
