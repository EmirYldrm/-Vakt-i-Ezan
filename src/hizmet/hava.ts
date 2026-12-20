import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import type { Konum } from '../vakit/hesap';
import { BAYAT, enYakinSehir, havaAdresi, simdikiHava, TAZE, tahminDenetle, type Hava, type Tahmin } from './havaCevir';
import { HAVA_SUNUCUSU } from './sunucu';

const ANAHTAR = 'hava.v2';
const DAKIKA = 60_000;

/**
 * En yakın listedeki şehrin havası. Sunucuya yalnızca şehrin adı gider; konum telefonda kalır.
 * Gelen tahmin 24 saat saklanır ve internetsizken de saat saat ilerler. Vakitler bundan hiç etkilenmez.
 */
export function useHava(acik: boolean, aktif: boolean, { enlem, boylam }: Konum, simdi: number): Hava | null {
  const [tahmin, setTahmin] = useState<Tahmin | null>(null);
  const sehir = useMemo(() => enYakinSehir({ enlem, boylam }), [enlem, boylam]);

  useEffect(() => {
    if (!acik || !aktif || !sehir || !HAVA_SUNUCUSU) return;   // arka planda internete çıkılmaz
    let bitti = false;
    let son: Tahmin | null = null;
    let hata = 0;
    let z: ReturnType<typeof setTimeout> | undefined;
    let iptal: AbortController | undefined;
    const yaz = (k: Tahmin | null) => { son = k; if (!bitti) setTahmin(k); };

    const bak = async () => {
      let bekle = son ? son.alindi + TAZE - Date.now() : 0;
      if (bekle <= 0 || bekle > TAZE) {
        iptal = new AbortController();
        const sure = setTimeout(() => iptal?.abort(), 12_000);
        let yeni: Tahmin | null = null;
        try {
          const y = await fetch(havaAdresi(HAVA_SUNUCUSU, sehir), { signal: iptal.signal, credentials: 'omit' });
          const metin = y.ok ? await y.text() : '';
          if (metin && metin.length < 20_000) yeni = tahminDenetle(JSON.parse(metin), sehir, Date.now());
        } catch { /* çevrimdışı ya da bozuk cevap */ } finally { clearTimeout(sure); }
        if (bitti) return;
        if (yeni) {
          yaz(yeni); hata = 0; bekle = TAZE;
          AsyncStorage.setItem(ANAHTAR, JSON.stringify(yeni)).catch(() => {});
        } else {
          // Sunucu zorlanıyorsa üstüne gidilmez: 5, 10, 20, 40, 60 dakika
          bekle = Math.min(60, 5 * 2 ** hata++) * DAKIKA;
        }
      }
      z = setTimeout(bak, Math.max(DAKIKA, bekle));
    };

    (async () => {
      try {
        const k = JSON.parse((await AsyncStorage.getItem(ANAHTAR)) ?? 'null') as Tahmin | null;
        const t = k?.sehir === sehir ? tahminDenetle({ v: 1, s: k.s }, sehir, k.alindi) : null;
        const yas = Date.now() - (t?.alindi ?? 0);
        yaz(t && yas >= 0 && yas < BAYAT ? t : null);
      } catch { yaz(null); }
      if (!bitti) bak();
    })();
    return () => { bitti = true; clearTimeout(z); iptal?.abort(); };
  }, [acik, aktif, sehir]);

  const onDakika = Math.floor(simdi / (10 * DAKIKA)) * 10 * DAKIKA;
  // Şehir değişince eski şehrin havası bir an bile görünmesin
  return useMemo(() => (acik && tahmin && tahmin.sehir === sehir ? simdikiHava(tahmin, onDakika) : null), [acik, tahmin, sehir, onDakika]);
}
