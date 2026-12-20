import { Platform } from 'react-native';
import { hesapAyari } from './hesapAyari';
import { VAKIT_ADI, saatYaz, takvimGunu, vakitListesi } from '../vakit/durum';
import type { Ayarlar } from './ayarlar';

const KANAL = 'vakitler';
// Web'de ve bildirim modülü olmayan ortamlarda uygulama yine açılabilsin diye gerektiğinde yüklenir.
const modul = () => import('expo-notifications');

export async function bildirimIzni() {
  if (Platform.OS === 'web') return false;
  const N = await modul();
  if (Platform.OS === 'android')
    await N.setNotificationChannelAsync(KANAL, { name: 'Namaz vakitleri', importance: N.AndroidImportance.HIGH });
  const v = await N.getPermissionsAsync();
  return v.granted || (await N.requestPermissionsAsync()).granted;
}

/** Android 12+: alarmların dakikasında çalması kullanıcının iznine bağlıdır. Diğer platformlarda hep true */
export async function tamVakitIzni() {
  if (Platform.OS !== 'android') return true;
  try { return (await (await modul()).getExactAlarmPermissionsAsync()).granted; } catch { return true; }
}
/** Telefonun izin ekranını açar; dönünce sonucu verir */
export async function tamVakitIste() {
  if (Platform.OS !== 'android') return true;
  try { return (await (await modul()).requestExactAlarmPermissionsAsync()).granted; } catch { return false; }
}

let sira: Promise<void> = Promise.resolve();
/** Yaklaşan vakitleri yeniden kurar. iOS en fazla 64 bekleyen bildirime izin verdiği için 60'la sınırlı. */
export function bildirimleriKur(a: Ayarlar) {
  if (Platform.OS === 'web') return;
  sira = sira.then(async () => {
    const N = await modul();
    await N.cancelAllScheduledNotificationsAsync();
    if (!Object.values(a.bildirim).some(Boolean)) return;
    if (!(await N.getPermissionsAsync()).granted) return;
    const simdi = Date.now();
    const liste = vakitListesi(takvimGunu(new Date(), a.konum.dilim), 30, a.konum, hesapAyari(a))
      .filter((v) => a.bildirim[v.ad])
      .map((v) => ({ ...v, zil: new Date(v.an.getTime() - a.bildirimOnce * 60_000) }))
      .filter((v) => v.zil.getTime() > simdi + 5000)
      .slice(0, 60);
    for (const v of liste) {
      const ad = VAKIT_ADI[v.ad];
      await N.scheduleNotificationAsync({
        content: {
          title: a.bildirimOnce ? `${ad} vaktine ${a.bildirimOnce} dakika` : `${ad} vakti`,
          body: `${a.konum.ad} için ${ad.toLocaleLowerCase('tr')} vakti ${saatYaz(v.an, a.konum.dilim)}`,
          sound: true,
        },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: v.zil, channelId: KANAL },
      });
    }
  }).catch((e) => console.warn('Bildirimler kurulamadı', e));
}
