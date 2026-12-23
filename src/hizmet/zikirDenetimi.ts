import { benimGrubum, hedefSecenekleri, OZEL_SINIR, type OzelZikir, ZIKIR_GRUPLARI, zikirBul } from '../veri/zikirler';

/** gunler: gün → o gün çekilen zikir; hedef: kişinin seçtiği sayılar; yarim: yarıda bırakılan dizi; liste: kişinin listesindeki zikirler; ozel: kendi yazdıkları */
export type ZikirKaydi = { gunler: Record<string, number>; hedef: Record<string, number>; yarim: { gun: string; grup: string; sira: number; sayi: number } | null; liste: string[]; ozel: OzelZikir[] };
export const BOS_KAYIT: ZikirKaydi = { gunler: {}, hedef: {}, yarim: null, liste: [], ozel: [] };
/** Cihaz takvimine göre gün: 2026-12-22 */
export const gunYaz = (t: Date) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
export const sonYediGun = (t: Date) => Array.from({ length: 7 }, (_, i) => new Date(t.getFullYear(), t.getMonth(), t.getDate() - 6 + i, 12));

const nesne = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const tam = (x: unknown, az: number, cok: number): x is number => Number.isInteger(x) && (x as number) >= az && (x as number) <= cok;

const metin = (x: unknown, boy: number) => (typeof x === 'string' ? x.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, boy) : '');
/** Kişinin yazdığını düzeltir; adı olmayan ya da sayısı geçersiz olan kabul edilmez */
export function ozelDenetle(x: unknown): OzelZikir | null {
  const o = nesne(x), ad = metin(o.ad, OZEL_SINIR.ad).replace(/\s+/g, ' ');
  return typeof o.id === 'string' && /^o\d{1,16}$/.test(o.id) && ad && tam(o.sayi, 0, OZEL_SINIR.sayi) ? { id: o.id, ad, metin: metin(o.metin, OZEL_SINIR.metin), sayi: o.sayi } : null;
}
/** Saklı kaydı denetler: yalnızca son yedi gün, bilinen zikirler ve geçerli sayılar kalır */
export function zikirDenetle(kayit: unknown, simdi: Date): ZikirKaydi {
  const k = nesne(kayit), g = nesne(k.gunler), h = nesne(k.hedef), y = nesne(k.yarim);
  const gunler: Record<string, number> = {}, hedef: Record<string, number> = {};
  for (const t of sonYediGun(simdi)) { const a = gunYaz(t); if (Object.hasOwn(g, a) && tam(g[a], 1, 1e6)) gunler[a] = g[a] as number; }
  for (const [id, n] of Object.entries(h)) { const z = zikirBul(id); if (z && hedefSecenekleri(z).includes(n as number)) hedef[id] = n as number; }
  const ozel: OzelZikir[] = [];
  for (const x of Array.isArray(k.ozel) ? k.ozel : []) { const o = ozelDenetle(x); if (o && ozel.length < OZEL_SINIR.adet && !ozel.some((q) => q.id === o.id)) ozel.push(o); }
  const liste = [...new Set(Array.isArray(k.liste) ? k.liste : [])].filter((id): id is string => typeof id === 'string' && (!!zikirBul(id) || ozel.some((o) => o.id === id)));
  for (const o of ozel) if (!liste.includes(o.id)) liste.push(o.id);          // kişinin yazdığı her zaman listesinde durur
  const grup = [...ZIKIR_GRUPLARI, benimGrubum(liste, ozel)].find((x) => x.sirali && x.id === y.grup), z = grup?.zikirler.filter((x) => !x.tek)[y.sira as number];
  const yarim = grup && z && y.gun === gunYaz(simdi) && tam(y.sira, 0, 200) && tam(y.sayi, 0, Math.max(0, (hedef[z.id] ?? z.sayi) || 1e5)) && ((y.sira as number) > 0 || (y.sayi as number) > 0)
    ? { gun: y.gun as string, grup: grup.id, sira: y.sira as number, sayi: y.sayi as number } : null;
  return { gunler, hedef, yarim, liste, ozel };
}
