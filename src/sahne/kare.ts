import { Skia, type SkPathBuilder } from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { useDerivedValue, useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { EZAN_BITTI } from './ezan';
import { kareSay, YENI_SAYAC } from './kalite';
import type { CanliDegerler } from './Sahne';

/** Bir karede sahnenin kullandığı bütün canlı değerler */
export type Kare = {
  t: number; par: [number, number]; ezan: number; kandil: number; onBoy: number;
  hava: [number, number, number, number]; havaEk: [number, number];
  /** Günün saniyesi: saat gibi kendi akar, uygulamanın saatiyle ayrışınca ona uyar */
  s: number; saatNo: number;
  /** Gün hızlı izleniyor */
  hizli: boolean;
};

/**
 * Sahnenin tek saati. Eğim, rüzgâr, hava ve kuşlar ayrı ayrı değil, hep birlikte burada yenilenir;
 * böylece sahne ekranın 60-120 Hz hızında değil, saniyede `hiz` kez çizilir. Hiçbir şey değişmediyse hiç çizilmez.
 */
export function useKare(canli: CanliDegerler, hareket: boolean, hiz: number, olc: boolean, yavas: (kademe: number) => void) {
  const kare = useSharedValue<Kare>({ t: 40, par: [0, 0], ezan: EZAN_BITTI, kandil: 0, onBoy: 0, hava: [0, 0, 0, 0], havaEk: [0, 1], s: 43200, saatNo: -1, hizli: false });
  const son = useSharedValue(0);
  const sayac = useSharedValue(YENI_SAYAC);
  useEffect(() => { sayac.value = YENI_SAYAC; }, [hiz, olc, hareket, sayac]);
  useFrameCallback((f) => {
    'worklet';
    const an = f.timestamp;
    const gecen = an - son.value;
    const aralik = 1000 / (hareket && hiz ? hiz : 30);
    if (gecen < aralik - 5) return;
    son.value = an;
    const e = kare.value;
    const [saat, saatNo, hizli] = canli.saat.value;
    const akan = hareket && hiz ? (e.s + Math.min(gecen, 100) / 1000) % 86400 : e.s;
    const y: Kare = {
      t: hareket && hiz ? e.t + Math.min(gecen, 100) / 1000 : e.t,
      par: hiz ? canli.par.value : [0, 0], ezan: canli.ezan.value, kandil: canli.kandil.value, onBoy: canli.onBoy.value,
      hava: canli.hava.value, havaEk: canli.havaEk.value,
      s: saatNo !== e.saatNo && (hizli || e.saatNo < 0 || Math.abs(akan - saat) > 3 || !(hareket && hiz)) ? saat : akan, saatNo, hizli,
    };
    if (y.t !== e.t || y.ezan !== e.ezan || y.kandil !== e.kandil || y.s !== e.s || y.onBoy !== e.onBoy
      || Math.abs(y.par[0] - e.par[0]) + Math.abs(y.par[1] - e.par[1]) > 0.002
      || y.hava.some((v, i) => v !== e.hava[i]) || y.havaEk.some((v, i) => v !== e.havaEk[i])) kare.value = y;
    if (olc && hareket && hiz) {
      const r = kareSay(sayac.value, gecen, aralik);
      sayac.value = r.s;
      if (r.in) scheduleOnRN(yavas, r.in);
    }
  });
  return kare;
}

/**
 * Her sahne karesinde yeniden kurulan yol. Skia'nın usePathValue'su kendi sonucunu da dinlediği için
 * durmadan yeniden çalışıyor ve bütün sahneyi ekran hızında çizdiriyordu.
 */
export function useYol(kare: SharedValue<Kare>, ciz: (p: SkPathBuilder, k: Kare) => void) {
  const ilk = useMemo(() => Skia.PathBuilder.Make(), []);
  const kurucu = useSharedValue(ilk);
  return useDerivedValue(() => {
    const p = kurucu.value;
    p.reset();
    ciz(p, kare.value);
    return p.build();
  });
}
