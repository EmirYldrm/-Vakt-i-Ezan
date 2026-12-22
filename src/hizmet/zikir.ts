import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { BOS_KAYIT, gunYaz, zikirDenetle, type ZikirKaydi } from './zikirDenetimi';

// Zikir kaydı yalnızca telefonda durur; hiçbir yere gönderilmez
const ANAHTAR = 'zikir.v1';
let durum = BOS_KAYIT, yuklendi = false, z: ReturnType<typeof setTimeout> | undefined;
const dinleyenler = new Set<() => void>();
const duyur = () => dinleyenler.forEach((f) => f());
function yukle() {
  if (yuklendi) return;
  yuklendi = true;
  AsyncStorage.getItem(ANAHTAR).then((ham) => {
    if (!ham) return;
    const eski = zikirDenetle(JSON.parse(ham), new Date()), gunler = { ...eski.gunler };
    // kayıt okunana dek çekilenler de sayılır
    for (const [g, n] of Object.entries(durum.gunler)) gunler[g] = (gunler[g] ?? 0) + n;
    durum = { gunler, hedef: { ...eski.hedef, ...durum.hedef }, yarim: durum.yarim ?? eski.yarim };
    duyur();
  }).catch(() => {});
}
export const zikirKaydet = () => { clearTimeout(z); z = undefined; AsyncStorage.setItem(ANAHTAR, JSON.stringify(zikirDenetle(durum, new Date()))).catch(() => {}); };
/** Her dokunuşta diske yazılmaz: kısa bir duraklamada topluca yazılır */
const degis = (y: Partial<ZikirKaydi>) => { durum = { ...durum, ...y }; duyur(); clearTimeout(z); z = setTimeout(zikirKaydet, 1500); };
export const zikirSay = (n: number) => { const g = gunYaz(new Date()); degis({ gunler: { ...durum.gunler, [g]: Math.max(0, (durum.gunler[g] ?? 0) + n) } }); };
export const zikirHedefi = (id: string, n: number) => degis({ hedef: { ...durum.hedef, [id]: n } });
export const zikirYarim = (y: ZikirKaydi['yarim']) => degis({ yarim: y });
const abone = (f: () => void) => { yukle(); dinleyenler.add(f); return () => { dinleyenler.delete(f); }; };
export const zikirOku = () => durum;
export const useZikir = () => useSyncExternalStore(abone, zikirOku, zikirOku);
