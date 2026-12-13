import {
  Canvas, Fill, ImageShader, Path, Shader, Group, Skia, useImage, type SkImage,
} from '@shopify/react-native-skia';
import React, { useMemo } from 'react';
import { PixelRatio, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import type { Bulut } from '../hizmet/gorunum';
import { Guvercinler, Kelebekler, TacYapraklar } from './Canlilar';
import type { Doku, GokDurumu } from './gokyuzu';
import { SAHNE_SKSL } from './golgelendirici';
import { KADEMELER } from './kalite';
import { useKare, useYol, type Kare } from './kare';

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

/** `derinlik`: eğim kademesi (1-4). Sahne, en uçta bile kenarı görünmeyecek kadar geniş tutulur. */
export function sahneOlculeri(g: number, y: number, derinlik = 1) {
  const yan = 0.030 * 1.15 * derinlik, dik = 0.030 * 0.55 * derinlik;
  const olcek = Math.max((g * (1 + Math.max(0.08, yan / 0.48))) / DOKU_G, (y * 0.5) / DOKU_Y);
  const ustKenar = Math.max(y - DOKU_Y * olcek + dik * g, y * 0.44);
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
  /** Derinlik kayması, -1..1 çarpı eğim kademesi */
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
  /** Eğim kademesi, 1-4 */
  derinlik: number;
  hareket: boolean;
  /** KADEMELER içindeki sıra: çözünürlük ve kare hızı */
  kademe: number;
  /** Sahnenin üstünde başka bir ekran var: yarı hızda akar */
  arkada: boolean;
  /** Otomatik kalite: geciken kareler sayılır, yetişmiyorsa `yavas` çağrılır */
  olc: boolean;
  yavas: (kademe: number) => void;
  ruzgar: number;
  bulut: Bulut;
  kuslar: boolean;
  /** Kelebekler ve taç yapraklar */
  ucusan: boolean;
  /** Yağış varken kuşlar, kelebekler ve yapraklar saklanır */
  yagisli: boolean;
  canli: CanliDegerler;
  /** Vakit yeni girdi: beyaz kuşlar havalanır */
  ezanda: boolean;
  /** Yayın en üst noktası: başlık kartının hemen altındaki boşluk */
  tepeY: number;
};

export const Sahne = React.memo(function Sahne({ durum, derinlik, hareket, kademe, arkada, olc, yavas, ruzgar, bulut, kuslar, ucusan, yagisli, canli, ezanda, tepeY }: Props) {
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

  const { yogunluk, hiz } = KADEMELER[kademe];
  const kare = useKare(canli, hareket, arkada ? Math.min(hiz, 15) : hiz, olc && !arkada, yavas);
  const oran = Math.min(1, yogunluk / PixelRatio.get());
  const cg = Math.ceil(g * oran), cy = Math.ceil(y * oran) + 1;

  const olcu = useMemo(() => sahneOlculeri(g, y, derinlik), [g, y, derinlik]);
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
  const uniforms = useDerivedValue(() => ({ ...sabit, ...kare.value }), [sabit]);

  // Geçiş yokken tek doku yeter; ikincisi boşuna açılıp ekran kartına taşınmaz
  const A = doku[durum.dokuKarisim > 0.995 ? durum.dokuB : durum.dokuA];
  const B = doku[durum.dokuKarisim < 0.005 ? durum.dokuA : durum.dokuB];
  const hazir = A && B && harita && yakin && uzak && on && ortu;

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: onlukHex(durum.orta) }]} pointerEvents="none">
      {hazir && (
        // Küçük bir yüzeye çizilir, ekranı doldurması için büyütülür. Android'de opaque: yüzey doğrudan ekrana verilir, arayüzle birlikte yeniden çizilmez
        <View collapsable={false} style={{ width: cg, height: cy, transformOrigin: 'top left', transform: [{ scale: g / cg }] }}>
        <Canvas opaque={Platform.OS === 'android'} style={{ width: cg, height: cy }}>
          <Group transform={[{ scale: cg / g }]}>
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
          {kuslar && !yagisli && durum.gece < 0.9 && <Kuslar kare={kare} g={g} ufukY={olcu.ufukY} opaklik={(1 - durum.gece) * 0.62} />}
          {ucusan && !yagisli && durum.gece < 0.6 && (
            <>
              <TacYapraklar kare={kare} g={g} y={y} opaklik={(1 - durum.gece) * 0.72} />
              <Kelebekler kare={kare} g={g} y={y} opaklik={1 - durum.gece / 0.6} />
            </>
          )}
          {ezanda && <Guvercinler kare={kare} cami={cami} g={g} gece={durum.gece} />}
          </Group>
        </Canvas>
        </View>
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

function Kuslar({ kare, g, ufukY, opaklik }: { kare: SharedValue<Kare>; g: number; ufukY: number; opaklik: number }) {
  const yol = useYol(kare, (p, { t }) => {
    'worklet';
    const k = Math.max(1, g / 480);
    for (const s of SURU) {
      const ilerleme = ((t + s.ofset) % s.sure) / s.sure;
      const bx = s.yon > 0 ? -60 + ilerleme * (g + 190) : g + 60 - ilerleme * (g + 150);
      const by = ufukY * (s.y - 0.1 * Math.sin(ilerleme * 3.1)) + Math.sin(t * 0.5 + s.ofset) * 7;
      for (const b of s.kuslar) {
        const x = bx + b.dx * k * s.yon * (s.yon > 0 ? 1 : -1) + Math.sin(t * 0.33 + b.faz) * 4;
        const y = by + b.dy * k + Math.cos(t * 0.41 + b.faz) * 3;
        // birkaç çırpış, ardından süzülme
        const suzul = Math.min(1, Math.max(0, Math.sin(t * 0.55 + b.faz * 2) * 2.2 + 0.7));
        const c = Math.sin(t * b.hiz + b.faz) * suzul + 0.25 * (1 - suzul);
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
