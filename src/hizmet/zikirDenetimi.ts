import { hedefSecenekleri, ZIKIR_GRUPLARI, zikirBul } from '../veri/zikirler';

/** gunler: gün → o gün çekilen zikir; hedef: kişinin seçtiği sayılar; yarim: yarıda bırakılan dizi */
export type ZikirKaydi = { gunler: Record<string, number>; hedef: Record<string, number>; yarim: { gun: string; grup: string; sira: number; sayi: number } | null };
export const BOS_KAYIT: ZikirKaydi = { gunler: {}, hedef: {}, yarim: null };
/** Cihaz takvimine göre gün: 2026-12-22 */
export const gunYaz = (t: Date) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
export const sonYediGun = (t: Date) => Array.from({ length: 7 }, (_, i) => new Date(t.getFullYear(), t.getMonth(), t.getDate() - 6 + i, 12));

const nesne = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const tam = (x: unknown, az: number, cok: number): x is number => Number.isInteger(x) && (x as number) >= az && (x as number) <= cok;

/** Saklı kaydı denetler: yalnızca son yedi gün, bilinen zikirler ve geçerli sayılar kalır */
export function zikirDenetle(kayit: unknown, simdi: Date): ZikirKaydi {
  const k = nesne(kayit), g = nesne(k.gunler), h = nesne(k.hedef), y = nesne(k.yarim);
  const gunler: Record<string, number> = {}, hedef: Record<string, number> = {};
  for (const t of sonYediGun(simdi)) { const a = gunYaz(t); if (Object.hasOwn(g, a) && tam(g[a], 1, 1e6)) gunler[a] = g[a] as number; }
  for (const [id, n] of Object.entries(h)) { const z = zikirBul(id); if (z && hedefSecenekleri(z).includes(n as number)) hedef[id] = n as number; }
  const grup = ZIKIR_GRUPLARI.find((x) => x.sirali && x.id === y.grup), z = grup?.zikirler.filter((x) => !x.tek)[y.sira as number];
  const yarim = grup && z && y.gun === gunYaz(simdi) && tam(y.sira, 0, 20) && tam(y.sayi, 0, Math.max(0, (hedef[z.id] ?? z.sayi) || 1e5)) && ((y.sira as number) > 0 || (y.sayi as number) > 0)
    ? { gun: y.gun as string, grup: grup.id, sira: y.sira as number, sayi: y.sayi as number } : null;
  return { gunler, hedef, yarim };
}
