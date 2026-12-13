import {
  Canvas, Fill, ImageShader, Path, Shader, Skia, useClock, useImage, usePathValue, type SkImage,
} from '@shopify/react-native-skia';
import React, { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useDerivedValue, useSharedValue, type SharedValue } from 'react-native-reanimated';
import type { Bulut } from '../hizmet/gorunum';
import { Guvercinler, Kelebekler, TacYapraklar } from './Canlilar';
import type { Doku, GokDurumu } from './gokyuzu';
import { SAHNE_SKSL } from './golgelendirici';

const DOKU_G = 1530;
const DOKU_Y = 1474;
/** Dokuda tepelerin gökle buluştuğu yükseklik */
const UFUK = 205;
/** Dokuda minarenin şerefesi */
const SEREFE = [1101, 201];
/** Ön bitkilerin vakte göre rengi: her dokunun çayırının öğle dokusuna oranı */
const ON_RENK: Record<Doku, [number, number, number]> = {
  sabah: [1, 0.87, 0.85], ogle: [1, 1, 1], ikindi: [0.93, 0.83, 0.82], aksam: [0.93, 0.62, 0.55], gece: [0.34, 0.42, 0.77],
};

const efekt = Skia.RuntimeEffect.Make(SAHNE_SKSL)!;

const onlukHex = (c: number[]) => `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`;

export function sahneOlculeri(g: number, y: number) {
  const olcek = Math.max((g * 1.08) / DOKU_G, (y * 0.5) / DOKU_Y);
  const ustKenar = Math.max(y - DOKU_Y * olcek, y * 0.44);
  // Taşan genişlik kırpılırken soldaki ağaç da cami de kadrajda kalsın
  const solKenar = -(DOKU_G * olcek - g) * 0.52;
  return { olcek, x: solKenar, y: ustKenar, ufukY: ustKenar + UFUK * olcek };
}

/**
 * Doğudan batıya yay: t=0 sol ufuk, t=1 sağ ufuk. Güneş ve ay aynı yolu izler.
 * Yay omuzlarda dolgun tutulur ki ana kartın arkasında kalmadan çevresinden dolaşsın.
 */
export function yayKonumu(t: number, g: number, ufukY: number, tepeY: number) {
  const x = g * (0.05 + 0.9 * t);
  const tepe = ufukY - tepeY;
  const y = t >= 0 && t <= 1
    ? ufukY - (1 - (1 - Math.sin(Math.PI * t)) ** 2.4) * tepe
    : ufukY + Math.min(1.2, (t < 0 ? -t : t - 1) * 5) * tepe;
  return [x, y] as [number, number];
}

/** Her karede değişebilen, arayüzün yeniden çizilmesini gerektirmeyen değerler */
export type CanliDegerler = {
  /** Derinlik kayması, -1..1 */
  par: SharedValue<[number, number]>;
  /** Vakit girdiğinden beri geçen saniye; kutlama yokken 99 */
  ezan: SharedValue<number>;
  kandil: SharedValue<number>;
  /** Ön bitkilerin yükselmesi: yazılar varken alçak, manzara modunda tam boy */
  onBoy: SharedValue<number>;
  /** Hava: kapalılık, yağmur, kar, sis */
  hava: SharedValue<[number, number, number, number]>;
  /** Fırtına ve bulut miktarı */
  havaEk: SharedValue<[number, number]>;
};

type Props = {
  durum: GokDurumu;
  hareket: boolean;
  ruzgar: number;
  bulut: Bulut;
  kuslar: boolean;
  /** Kelebekler ve taç yapraklar */
  ucusan: boolean;
  /** Yağış varken kuşlar, kelebekler ve yapraklar saklanır */
  yagisli: boolean;
  canli: CanliDegerler;
  /** Yayın en üst noktası: başlık kartının hemen altındaki boşluk */
  tepeY: number;
};

export const Sahne = React.memo(function Sahne({ durum, hareket, ruzgar, bulut, kuslar, ucusan, yagisli, canli, tepeY }: Props) {
  const { width: g, height: y } = useWindowDimensions();
  const doku: Record<Doku, SkImage | null> = {
    sabah: useImage(require('../../assets/sahne/sabah.webp')),
    ogle: useImage(require('../../assets/sahne/ogle.webp')),
    ikindi: useImage(require('../../assets/sahne/ikindi.webp')),
    aksam: useImage(require('../../assets/sahne/aksam.webp')),
    gece: useImage(require('../../assets/sahne/gece.webp')),
  };
  const harita = useImage(require('../../assets/sahne/harita.png'));
  const yakin = useImage(require('../../assets/sahne/bulut_yakin.png'));
  const uzak = useImage(require('../../assets/sahne/bulut_uzak.png'));

  const ortu = useImage(require('../../assets/sahne/ortu.png'));
  const on = useImage(require('../../assets/sahne/on.webp'));

  const saat = useClock();
  const kare = useSharedValue(hareket);
  useEffect(() => { kare.value = hareket; }, [hareket, kare]);
  // Sahne çok yavaş aktığı için saniyede 30 kare yeterli; pilden tasarruf eder.
  const t = useDerivedValue(() => (kare.value ? Math.floor(saat.value / 33.4) * 0.0334 + 40 : 40));

  const olcu = useMemo(() => sahneOlculeri(g, y), [g, y]);
  const cami = useMemo<[number, number]>(() => [olcu.x + SEREFE[0] * olcu.olcek, olcu.y + SEREFE[1] * olcu.olcek], [olcu]);
  const sabit = useMemo(() => ({
    cami,
    onRenk: ON_RENK[durum.dokuA].map((v, i) => v + (ON_RENK[durum.dokuB][i] - v) * durum.dokuKarisim),
    res: [g, y],
    olcek: olcu.olcek,
    kaydir: [olcu.x, olcu.y],
    ufukY: olcu.ufukY,
    karisim: durum.dokuKarisim,
    gunes: yayKonumu(durum.gunesT, g, olcu.ufukY, tepeY),
    ay: yayKonumu(durum.ayT, g, olcu.ufukY, tepeY),
    // Kavuşum günlerinde de ince bir hilal görünsün
    ayEvre: Math.min(0.955, Math.max(0.045, durum.ayEvre)),
    gece: durum.gece,
    alcak: durum.alcak,
    ruzgar,
    bulut: [bulut === 'yok' ? 0 : 1, bulut === 'normal' ? 1 : 0],
    ust: durum.ust, orta: durum.orta, alt: durum.alt, ufuk: durum.ufuk,
    bIsik: durum.bulutIsik, bGolge: durum.bulutGolge, gRenk: durum.gunesRenk,
  }), [g, y, olcu, cami, durum, tepeY, ruzgar, bulut]);
  const uniforms = useDerivedValue(() => ({
    ...sabit, t: t.value, par: canli.par.value, ezan: canli.ezan.value, kandil: canli.kandil.value, onBoy: canli.onBoy.value,
    hava: canli.hava.value, havaEk: canli.havaEk.value,
  }), [sabit, canli]);

  const A = doku[durum.dokuA];
  const B = doku[durum.dokuB];
  const hazir = A && B && harita && yakin && uzak && on && ortu;

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: onlukHex(durum.orta) }]} pointerEvents="none">
      {hazir && (
        <Canvas style={StyleSheet.absoluteFill}>
          <Fill>
            <Shader source={efekt} uniforms={uniforms}>
              {[A, B, harita].map((im, i) => (
                <ImageShader key={i} image={im} tx="clamp" ty="clamp" sampling={{ filter: 1, mipmap: 0 }} />
              ))}
              {[yakin, uzak].map((im, i) => (
                <ImageShader key={i + 3} image={im} tx="repeat" ty="clamp" sampling={{ filter: 1, mipmap: 0 }} />
              ))}
              <ImageShader image={on} tx="clamp" ty="clamp" sampling={{ filter: 1, mipmap: 0 }} />
              <ImageShader image={ortu} tx="clamp" ty="clamp" sampling={{ filter: 1, mipmap: 0 }} />
            </Shader>
          </Fill>
          {kuslar && !yagisli && durum.gece < 0.9 && <Kuslar t={t} g={g} ufukY={olcu.ufukY} opaklik={(1 - durum.gece) * 0.62} />}
          {ucusan && !yagisli && durum.gece < 0.6 && (
            <>
              <TacYapraklar t={t} g={g} y={y} par={canli.par} opaklik={(1 - durum.gece) * 0.72} />
              <Kelebekler t={t} g={g} y={y} par={canli.par} opaklik={1 - durum.gece / 0.6} />
            </>
          )}
          <Guvercinler ezan={canli.ezan} cami={cami} g={g} gece={durum.gece} />
        </Canvas>
      )}
    </View>
  );
});

type Kus = { dx: number; dy: number; boy: number; hiz: number; faz: number };
const SURU: { sure: number; ofset: number; yon: 1 | -1; y: number; kuslar: Kus[] }[] = [
  {
    sure: 58, ofset: 4, yon: 1, y: 0.6,
    kuslar: [
      { dx: 0, dy: 0, boy: 8.5, hiz: 4.6, faz: 0 },
      { dx: -27, dy: 13, boy: 7, hiz: 5.0, faz: 1.1 },
      { dx: -31, dy: -11, boy: 6.4, hiz: 5.3, faz: 2.4 },
      { dx: -58, dy: 20, boy: 5.6, hiz: 5.6, faz: 3.1 },
      { dx: -66, dy: 3, boy: 5.2, hiz: 5.2, faz: 4.6 },
    ],
  },
  {
    sure: 91, ofset: 47, yon: -1, y: 0.8,
    kuslar: [
      { dx: 0, dy: 0, boy: 4.6, hiz: 6.0, faz: 0.4 },
      { dx: 17, dy: 7, boy: 4.1, hiz: 6.3, faz: 2.0 },
      { dx: 23, dy: -5, boy: 3.8, hiz: 6.5, faz: 3.7 },
    ],
  },
];

function Kuslar({ t, g, ufukY, opaklik }: { t: { value: number }; g: number; ufukY: number; opaklik: number }) {
  const yol = usePathValue((p) => {
    'worklet';
    const k = Math.max(1, g / 480);
    for (const s of SURU) {
      const ilerleme = ((t.value + s.ofset) % s.sure) / s.sure;
      const bx = s.yon > 0 ? -60 + ilerleme * (g + 190) : g + 60 - ilerleme * (g + 150);
      const by = ufukY * (s.y - 0.1 * Math.sin(ilerleme * 3.1)) + Math.sin(t.value * 0.5 + s.ofset) * 7;
      for (const b of s.kuslar) {
        const x = bx + b.dx * k * s.yon * (s.yon > 0 ? 1 : -1) + Math.sin(t.value * 0.33 + b.faz) * 4;
        const y = by + b.dy * k + Math.cos(t.value * 0.41 + b.faz) * 3;
        // birkaç çırpış, ardından süzülme
        const suzul = Math.min(1, Math.max(0, Math.sin(t.value * 0.55 + b.faz * 2) * 2.2 + 0.7));
        const c = Math.sin(t.value * b.hiz + b.faz) * suzul + 0.25 * (1 - suzul);
        const w = b.boy * k;
        const uc = -c * w * 0.62;
        const om = -w * (0.3 + 0.18 * c);
        const ka = w * 0.12;
        p.moveTo(x - w, y + uc);
        p.quadTo(x - w * 0.5, y + om + uc * 0.35, x, y);
        p.quadTo(x + w * 0.5, y + om + uc * 0.35, x + w, y + uc);
        p.quadTo(x + w * 0.45, y + om + uc * 0.35 + ka * 1.7, x, y + ka * 1.6);
        p.quadTo(x - w * 0.45, y + om + uc * 0.35 + ka * 1.7, x - w, y + uc);
        p.close();
      }
    }
  });
  return <Path path={yol} color="#3a3540" opacity={opaklik} />;
}
