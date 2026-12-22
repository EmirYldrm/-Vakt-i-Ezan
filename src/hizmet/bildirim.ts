import { Platform } from 'react-native';
import { ANDROID_SINIRI, bildirimPlani, IOS_SINIRI } from './bildirimPlani';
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

/** Uygulama ekrandayken de vakit bildirimi görünsün ve duyulsun; bu ayar olmadan telefon onu sessizce yutar */
export async function bildirimiHazirla() {
  if (Platform.OS === 'web') return;
  (await modul()).setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

let sira: Promise<void> = Promise.resolve();
let sonIzin = '';
const izinDurumu = async () => `${(await (await modul()).getPermissionsAsync()).granted}|${await tamVakitIzni()}`;

/**
 * Yaklaşan vakitleri kurar. Eskiler önce silinmez: aynı vakit aynı kimlikle üstüne yazılır, sonra fazlalar kaldırılır.
 * Böylece iş yarıda kesilse bile telefon bildirimsiz kalmaz.
 */
export function bildirimleriKur(a: Ayarlar): Promise<void> {
  if (Platform.OS === 'web') return Promise.resolve();
  sira = sira.then(async () => {
    const N = await modul();
    sonIzin = await izinDurumu();
    const acik = Object.values(a.bildirim).some(Boolean) && sonIzin.startsWith('true');
    const plan = acik ? bildirimPlani(a, new Date(), Platform.OS === 'ios' ? IOS_SINIRI : ANDROID_SINIRI) : [];
    const kalsin = new Set(plan.map((v) => v.kimlik));
    for (const v of plan) {
      if (v.zil.getTime() < Date.now() + 5000) continue;   // çalmak üzere: dokunulmaz
      await N.scheduleNotificationAsync({
        identifier: v.kimlik,
        content: { title: v.baslik, body: v.metin, sound: true },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: v.zil, channelId: KANAL, delivery: a.kesinAlarm ? 'alarmClock' : 'bestEffort' },
      });
    }
    for (const { identifier } of await N.getAllScheduledNotificationsAsync())
      if (!kalsin.has(identifier)) await N.cancelScheduledNotificationAsync(identifier);
  }).catch((e) => console.warn('Bildirimler kurulamadı', e));
  return sira;
}

/** Bildirim ya da tam vakit izni telefon ayarlarından değiştiyse bildirimler yeni izne göre kurulur */
export async function izinDegistiyseKur(a: Ayarlar) {
  if (Platform.OS === 'web' || !sonIzin) return;
  try { if ((await izinDurumu()) !== sonIzin) await bildirimleriKur(a); } catch { /* bir sonraki dönüşte bakılır */ }
}
