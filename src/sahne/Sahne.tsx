import {
  Canvas, Fill, ImageShader, loadData, Path, Shader, Group, Skia, type SkImage, type SkRuntimeEffect,
} from '@shopify/react-native-skia';
import React, { useEffect, useMemo, useState } from 'react';
import { PixelRatio, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeOut, useDerivedValue, type SharedValue } from 'react-native-reanimated';
import type { Bulut } from '../hizmet/gorunum';
import { Guvercinler, TacYapraklar } from './Canlilar';
import { Figurler, Fiskiyeler, KusTurlari } from './Figurler';
import type { Doku, GokDurumu } from './gokyuzu';
import { sahneSksl } from './golgelendirici';
import { KADEMELER } from './kalite';
import { useKare, useYol, type Kare } from './kare';
import { DOSYALAR } from './manzaraDosyalari';
import { kandiller, MANZARALAR, sahneOlculeri, type ManzaraKimligi } from './manzaralar';
import { Sehir } from './Sehir';
import type { SehirVakti } from './sehirHayati';
import { tonMatrisi, vakitTonu } from './ton';

/** Ön bitkilerin vakte göre rengi: her dokunun çayırının öğle dokusuna oranı */
const ON_RENK: Record<Doku, [number, number, number]> = {
  sabah: [1, 0.87, 0.85], ogle: [1, 1, 1], ikindi: [0.93, 0.83, 0.82], aksam: [0.93, 0.62, 0.55], gece: [0.34, 0.42, 0.77],
};

type Yuklu = { kimlik: ManzaraKimligi; efekt: SkRuntimeEffect; doku: SkImage | Record<Doku, SkImage>; harita: SkImage; ortu: SkImage; figur: SkImage | null; halk: SkImage | null };
type Ortak = { yakin: SkImage; uzak: SkImage; on: SkImage };

const hataYaz = (e: unknown) => { if (__DEV__) console.error('Manzara yüklenemedi', e); };

async function resim(kaynak: number) {
  const r = await loadData(kaynak, (d) => Skia.Image.MakeImageFromEncoded(d));
  if (!r) throw new Error('Görsel açılamadı');
  return r;
}
/** Web'de require sayı değil nesne döndürdüğü için türe değil içeriğe bakılır */
const besVakit = (d: number | Record<Doku, number>): d is Record<Doku, number> => typeof d === 'object' && 'ogle' in d;
async function manzarayiYukle(kimlik: ManzaraKimligi): Promise<Yuklu> {
  const { doku, harita, ortu, figur, halk } = DOSYALAR[kimlik], m = MANZARALAR[kimlik], tek = !besVakit(doku);
  const dokular = !besVakit(doku) ? resim(doku)
    : Promise.all(Object.entries(doku).map(async ([k, v]) => [k, await resim(v)] as const)).then((l) => Object.fromEntries(l) as Record<Doku, SkImage>);
  const [d, h, o, f, a] = await Promise.all([dokular, resim(harita), resim(ortu), figur ? resim(figur) : null, halk ? resim(halk) : null]);
  const efekt = Skia.RuntimeEffect.Make(sahneSksl({ ...m.kod, g: 1530, y: m.boy, ton: tek, kandil: kandiller(m) }))!;
  return { kimlik, efekt, doku: d, harita: h, ortu: o, figur: f, halk: a };
}
/** Yalnızca seçili manzara bellekte durur. Yenisi bütünüyle hazır olana kadar eskisi ekranda kalır. */
function useManzara(kimlik: ManzaraKimligi) {
  const [yuklu, setYuklu] = useState<Yuklu | null>(null);
  useEffect(() => {
    let iptal = false;
    manzarayiYukle(kimlik).then((y) => { if (!iptal) setYuklu(y); }, hataYaz);
    return () => { iptal = true; };
  }, [kimlik]);
  return yuklu;
}
function useOrtak() {
  const [ortak, setOrtak] = useState<Ortak | null>(null);
  useEffect(() => {
    Promise.all([resim(require('../../assets/sahne/bulut_yakin.png')), resim(require('../../assets/sahne/bulut_uzak.png')), resim(require('../../assets/sahne/on.webp'))])
      .then(([yakin, uzak, on]) => setOrtak({ yakin, uzak, on }), hataYaz);
  }, []);
  return ortak;
}

const onlukHex = (c: number[]) => `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`;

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
  /** Günün saniyesi, her yenilenişte artan sıra, gün hızlı mı izleniyor */
  saat: SharedValue<[number, number, boolean]>;
};

type Props = {
  manzara: ManzaraKimligi;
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
  /** Taç yapraklar */
  ucusan: boolean;
  /** Yağış varken kuşlar ve yapraklar saklanır */
  yagisli: boolean;
  canli: CanliDegerler;
  /** Yaşayan mahalle için günün vakitleri */
  sehirVakti: SehirVakti;
  /** Vakit yeni girdi: beyaz kuşlar havalanır */
  ezanda: boolean;
  /** Yayın en üst noktası: başlık kartının hemen altındaki boşluk */
  tepeY: number;
};

export const Sahne = React.memo(function Sahne({ manzara, durum, derinlik, hareket, kademe, arkada, olc, yavas, ruzgar, bulut, kuslar, ucusan, yagisli, canli, sehirVakti, ezanda, tepeY }: Props) {
  const { width: g, height: y } = useWindowDimensions();
  const yuklu = useManzara(manzara);
  const ortak = useOrtak();
  // Ölçüler de ekrandaki görsele göredir; seçilen manzara açılırken eskisi yerinden oynamaz
  const kimlik = yuklu?.kimlik ?? manzara;
  const m = MANZARALAR[kimlik];

  const { yogunluk, hiz } = KADEMELER[kademe];
  const kare = useKare(canli, hareket, arkada ? Math.min(hiz, 15) : hiz, olc && !arkada, yavas);
  const oran = Math.min(1, yogunluk / PixelRatio.get());
  const cg = Math.ceil(g * oran), cy = Math.ceil(y * oran) + 1;

  const olcu = useMemo(() => sahneOlculeri(g, y, derinlik, m), [g, y, derinlik, m]);
  const cami = useMemo<[number, number]>(() => [olcu.x + m.serefe[0] * olcu.olcek, olcu.y + (m.serefe[1] - m.ust) * olcu.olcek], [olcu, m]);
  const ton = useMemo(() => vakitTonu(durum), [durum]);
  const sabit = useMemo(() => ({
    cami, ton0: ton[0], ton1: ton[1], ton2: ton[2],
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
  }), [g, y, olcu, cami, ton, durum, tepeY, ruzgar, bulut]);
  const uniforms = useDerivedValue(() => {
    const { t, par, ezan, kandil, onBoy, hava, havaEk } = kare.value;
    return { ...sabit, t, par, ezan, kandil, onBoy, hava, havaEk };
  }, [sabit]);

  // Geçiş yokken tek doku yeter; ikincisi boşuna açılıp ekran kartına taşınmaz
  const tek = yuklu && !('ogle' in yuklu.doku) ? (yuklu.doku as SkImage) : null;
  const vakit = yuklu && !tek ? (yuklu.doku as Record<Doku, SkImage>) : null;
  const A = tek ?? vakit?.[durum.dokuKarisim > 0.995 ? durum.dokuB : durum.dokuA];
  const B = tek ?? vakit?.[durum.dokuKarisim < 0.005 ? durum.dokuA : durum.dokuB];
  const renk = useMemo(() => tonMatrisi(ton, (m.avluIsigi ?? 0) * durum.gece), [ton, m, durum.gece]);
  const canlilar = { kare, m, olcu, g };

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: onlukHex(durum.orta) }]} pointerEvents="none">
      {yuklu && ortak && A && B && (
        // Küçük bir yüzeye çizilir, ekranı doldurması için büyütülür. Android'de opaque: yüzey doğrudan ekrana verilir, arayüzle birlikte yeniden çizilmez
        <View collapsable={false} style={{ width: cg, height: cy, transformOrigin: 'top left', transform: [{ scale: g / cg }] }}>
        <Canvas opaque={Platform.OS === 'android'} style={{ width: cg, height: cy }}>
          <Group transform={[{ scale: cg / g }]}>
          <Fill key={kimlik}>
            <Shader source={yuklu.efekt} uniforms={uniforms}>
              {[A, B, yuklu.harita].map((im, i) => (
                <ImageShader key={i} image={im} tx="clamp" ty="clamp" sampling={{ filter: 1, mipmap: 0 }} />
              ))}
              {[ortak.yakin, ortak.uzak].map((im, i) => (
                <ImageShader key={i + 3} image={im} tx="repeat" ty="clamp" sampling={{ filter: 1, mipmap: 0 }} />
              ))}
              <ImageShader image={ortak.on} tx="clamp" ty="clamp" sampling={{ filter: 1, mipmap: 0 }} />
              <ImageShader image={yuklu.ortu} tx="clamp" ty="clamp" sampling={{ filter: 1, mipmap: 0 }} />
            </Shader>
          </Fill>
          {kuslar && !yagisli && durum.gece < 0.9 && <Kuslar kare={kare} g={g} ufukY={olcu.ufukY} opaklik={(1 - durum.gece) * 0.62} />}
          {yuklu.figur && !(m.balon && yagisli) && <Figurler key={`f-${kimlik}`} {...canlilar} kimlik={kimlik} figur={yuklu.figur} renk={renk} gece={durum.gece} />}
          {m.sehir && yuklu.halk && <Sehir key={`h-${kimlik}`} {...canlilar} halk={yuklu.halk} renk={renk} gece={durum.gece} vakit={sehirVakti} yagis={yagisli} />}
          {m.fiskiye && <Fiskiyeler {...canlilar} gece={durum.gece} />}
          {kuslar && m.kuslar && !yagisli && durum.gece < 0.95 && <KusTurlari {...canlilar} gece={durum.gece} />}
          {ucusan && m.yaprak && !yagisli && durum.gece < 0.6 && <TacYapraklar kare={kare} g={g} y={y} opaklik={(1 - durum.gece) * 0.72} />}
          {ezanda && <Guvercinler kare={kare} cami={cami} g={g} gece={durum.gece} />}
          </Group>
        </Canvas>
        </View>
      )}
      {/* manzara değişirken gök renginde kısa bir perde: yenisi birden belirmez */}
      {kimlik !== manzara && <Animated.View exiting={FadeOut.duration(700)} style={[StyleSheet.absoluteFill, { backgroundColor: onlukHex(durum.orta), opacity: 0.55 }]} />}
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
