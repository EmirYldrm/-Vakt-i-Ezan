import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import type { Konum } from '../vakit/hesap';
import { havaAdresi, havaCevir, type Hava } from './havaCevir';

const ANAHTAR = 'hava.v1';
const DAKIKA = 60_000;
/** Bu kadar eski ölçüm yenilenir / artık gösterilmez */
const TAZE = 30 * DAKIKA;
const GECERLI = 3 * 60 * DAKIKA;

type Kayit = { adres: string; hava: Hava };

/**
 * Bulunulan yerin şu anki havası (Open-Meteo; anahtar gerektirmez). İnternet yoksa son ölçüm üç saat kadar gösterilir,
 * sonra sessizce kaybolur; vakitler bundan hiç etkilenmez.
 */
export function useHava(acik: boolean, aktif: boolean, { enlem, boylam }: Konum): Hava | null {
  const [kayit, setKayit] = useState<Kayit | null>(null);
  const adres = havaAdresi(enlem, boylam);

  useEffect(() => {
    if (!acik || !aktif) return;                          // arka planda internete çıkılmaz
    let bitti = false;
    let son: Kayit | null = null;
    let z: ReturnType<typeof setTimeout> | undefined;
    let iptal: AbortController | undefined;
    const yaz = (k: Kayit | null) => { son = k; if (!bitti) setKayit(k); };

    const bak = async () => {
      const yas = son ? Date.now() - son.hava.an : Infinity;
      let bekle = TAZE - yas;
      if (bekle <= 0) {
        bekle = 5 * DAKIKA;                               // alınamazsa beş dakika sonra yeniden denenir
        iptal = new AbortController();
        const sure = setTimeout(() => iptal?.abort(), 12_000);
        try {
          const y = await fetch(adres, { signal: iptal.signal });
          const hava = y.ok ? havaCevir(await y.json(), Date.now()) : null;
          if (bitti) return;
          if (hava) {
            const k = { adres, hava };
            yaz(k);
            bekle = TAZE;
            AsyncStorage.setItem(ANAHTAR, JSON.stringify(k)).catch(() => {});
          }
        } catch { /* çevrimdışı */ } finally { clearTimeout(sure); }
        if (bitti) return;
        if (son && Date.now() - son.hava.an > GECERLI) yaz(null);
      }
      z = setTimeout(bak, Math.max(DAKIKA, bekle));
    };

    (async () => {
      try {
        const k = JSON.parse((await AsyncStorage.getItem(ANAHTAR)) ?? 'null') as Kayit | null;
        const yas = k && Number.isFinite(k.hava?.sicaklik) && k.hava.sahne && k.hava.ad ? Date.now() - k.hava.an : Infinity;
        // Geçerli kayıt yoksa bellekteki bayat ölçüm de silinir (uygulama uzun süre sonra çevrimdışı açılmış olabilir)
        yaz(k?.adres === adres && yas >= 0 && yas < GECERLI ? k : null);
      } catch { yaz(null); }
      if (!bitti) bak();
    })();
    return () => { bitti = true; clearTimeout(z); iptal?.abort(); };
  }, [acik, aktif, adres]);

  // Şehir değişince eski şehrin havası bir an bile görünmesin
  return acik && kayit?.adres === adres ? kayit.hava : null;
}
