import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { benimGrubum, type OzelZikir } from '../veri/zikirler';
import { BOS_KAYIT, gunYaz, ozelDenetle, zikirDenetle, type ZikirKaydi } from './zikirDenetimi';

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
    durum = { gunler, hedef: { ...eski.hedef, ...durum.hedef }, yarim: durum.yarim ?? eski.yarim, liste: [...new Set([...eski.liste, ...durum.liste])], ozel: [...eski.ozel, ...durum.ozel] };
    duyur();
  }).catch(() => {});
}
export const zikirKaydet = () => { clearTimeout(z); z = undefined; AsyncStorage.setItem(ANAHTAR, JSON.stringify(zikirDenetle(durum, new Date()))).catch(() => {}); };
/** Her dokunuşta diske yazılmaz: kısa bir duraklamada topluca yazılır */
const degis = (y: Partial<ZikirKaydi>) => { durum = { ...durum, ...y }; duyur(); clearTimeout(z); z = setTimeout(zikirKaydet, 1500); };
export const zikirSay = (n: number) => { const g = gunYaz(new Date()); degis({ gunler: { ...durum.gunler, [g]: Math.max(0, (durum.gunler[g] ?? 0) + n) } }); };
export const zikirHedefi = (id: string, n: number) => degis({ hedef: { ...durum.hedef, [id]: n } });
export const zikirYarim = (y: ZikirKaydi['yarim']) => degis({ yarim: y });
// Liste değişince yarıda kalan sıra anlamını yitirir
const listeDegis = (y: Partial<ZikirKaydi>) => { degis({ ...y, ...(durum.yarim?.grup === 'benim' ? { yarim: null } : {}) }); zikirKaydet(); };
export const listedeDegistir = (id: string) => listeDegis({ liste: durum.liste.includes(id) ? durum.liste.filter((x) => x !== id) : [...durum.liste, id] });
/** Yeni zikir ekler ya da var olanı günceller; geçersizse false döner */
export const ozelKaydet = (x: Omit<OzelZikir, 'id'> & { id?: string }) => {
  const o = ozelDenetle({ ...x, id: x.id ?? `o${Date.now()}` });
  if (!o) return false;
  if (x.id) listeDegis({ ozel: durum.ozel.map((q) => (q.id === o.id ? o : q)) });
  else listeDegis({ ozel: [...durum.ozel, o], liste: [...durum.liste, o.id] });
  return true;
};
export const ozelSil = (id: string) => listeDegis({ ozel: durum.ozel.filter((q) => q.id !== id), liste: durum.liste.filter((q) => q !== id) });
export const listem = (k: ZikirKaydi) => benimGrubum(k.liste, k.ozel);
const abone = (f: () => void) => { yukle(); dinleyenler.add(f); return () => { dinleyenler.delete(f); }; };
export const zikirOku = () => durum;
export const useZikir = () => useSyncExternalStore(abone, zikirOku, zikirOku);
