import { Atlas, ColorMatrix, Group, Path, Skia, type SkImage, type SkRSXform, type SkRect } from '@shopify/react-native-skia';
import React, { useMemo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { useYol, type Kare } from './kare';
import { figurBilgisi, GORSEL_G, yakinlik, type Manzara, type ManzaraKimligi } from './manzaralar';

export type Olcu = { olcek: number; x: number; y: number };
type T = { kare: SharedValue<Kare>; m: Manzara; olcu: Olcu; g: number };

/** Özgün görseldeki bir noktanın o andaki ekran yeri; derinlik kayması gölgelendiricidekiyle aynıdır */
export function nokta(m: Manzara, o: Olcu, g: number, par: [number, number], gx: number, gy: number): [number, number] {
  'worklet';
  const k = g * 0.030 * yakinlik(m, gy);
  return [o.x + gx * o.olcek + par[0] * k, o.y + (gy - m.ust) * o.olcek + par[1] * k];
}

/** Işıklar vaktin rengine boyanmaz */
export const KENDI_RENGI = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];

/** Bir figürün atlasta kapladığı yer ve o andaki hali. `ayna`: aynalanmış kopyası, yalnızca sola giderken görünür */
type Dilim =
  | { tur: 'yuru'; w: number; h: number; ayna: boolean; yol: [number, number, number, number]; sure: number; ofset: number; boy: number }
  | { tur: 'tavaf'; w: number; h: number; aci: number; rx: number; ry: number; x: number; y: number; hiz: number }
  | { tur: 'balon'; w: number; h: number; x: number; y: number; boy: number; sure: number; faz: number }
  | { tur: 'vapur'; w: number; h: number; yol: [number, number, number, number]; sure: number };

/** Ayakucu (x, y), boyu `s` katı ve `a` açısıyla duran figür; s=0 gizler */
function yerlestir(x: number, y: number, s: number, a: number, w: number, h: number) {
  'worklet';
  const c = Math.cos(a) * s, n = Math.sin(a) * s;
  return Skia.RSXform(c, n, x - (c * w / 2 - n * h), y - (n * w / 2 + c * h));
}

function hal(d: Dilim, t: number, arka: boolean): [x: number, y: number, boy: number, aci: number] {
  'worklet';
  if (d.tur === 'yuru') {
    const tam = ((t + d.ofset) / d.sure) % 2;
    const geri = tam > 1;
    // uçlarda kısa bir duraklama
    const u = Math.min(1, Math.max(0, ((geri ? tam - 1 : tam) - 0.04) / 0.92));
    const k = geri ? 1 - u : u;
    const sola = (d.yol[2] < d.yol[0]) !== geri;
    const yurur = u > 0 && u < 1 ? 1 : 0;
    const adim = (t + d.ofset * 3.7) * 5.4;
    return [d.yol[0] + (d.yol[2] - d.yol[0]) * k, d.yol[1] + (d.yol[3] - d.yol[1]) * k - Math.abs(Math.sin(adim)) * 2.2 * d.boy * yurur, sola === d.ayna ? d.boy : 0, Math.sin(adim) * 0.028 * yurur];
  }
  if (d.tur === 'tavaf') {
    // saatin tersine: önde soldan sağa, arkada sağdan sola
    const a = d.aci - t * d.hiz;
    const s = Math.sin(a);
    if ((s < 0) !== arka) return [0, 0, 0, 0];
    const y = d.y + s * d.ry;
    const adim = t * 5 + d.aci * 9;
    return [d.x + Math.cos(a) * d.rx, y - Math.abs(Math.sin(adim)) * 1.2, (48 + (y - 1738) * 0.30) / d.h, Math.sin(adim) * 0.025];
  }
  if (d.tur === 'balon') {
    const en = GORSEL_G + 300;
    return [((d.x + 150 + (t / d.sure) * en) % en) - 150, d.y + Math.sin(t * 0.09 + d.faz) * 16 + Math.sin(t * 0.23 + d.faz * 2) * 4, d.boy, Math.sin(t * 0.31 + d.faz) * 0.022];
  }
  const u = ((t + d.sure * 0.28) / d.sure) % 1;
  return [d.yol[0] + (d.yol[2] - d.yol[0]) * u, d.yol[1] + (d.yol[3] - d.yol[1]) * u + Math.sin(t * 0.9) * 1.6, 0.92, Math.sin(t * 0.62) * 0.008];
}

/** Görselden kesilmiş insanlar, balonlar ve vapur. Yapıların arkasına geçtiklerinde kırpılırlar. */
export function Figurler({ kare, m, olcu, g, kimlik, figur, renk, gece }: T & { kimlik: ManzaraKimligi; figur: SkImage; renk: number[]; gece: number }) {
  const { dilim, kesit } = useMemo(() => {
    const b = figurBilgisi(kimlik), dilim: Dilim[] = [], kesit: SkRect[] = [];
    const ekle = (f: string, ayna: boolean, d: (w: number, h: number) => Dilim) => {
      const [x, , w, h] = b.figur![f];
      kesit.push(Skia.XYWHRect(x, ayna ? (b.atlas![1] + 4) / 2 : 0, w, h));
      dilim.push(d(w, h));
    };
    m.balon?.forEach((q, i) => ekle(q.f, false, (w, h) => ({ tur: 'balon', w, h, ...q, faz: i * 1.7 })));
    if (m.vapur) { const v = m.vapur; ekle(v.f, false, (w, h) => ({ tur: 'vapur', w, h, ...v })); }
    if (m.tavaf) {
      const { x, y, ic, dis, adet } = m.tavaf, adlar = Object.keys(b.figur!);
      // içteki halkalar önce çizilir: öndekiler üstte kalır
      for (let i = 0; i < adet; i++) {
        const r = i / (adet - 1), sapma = ((i * 37) % 11) / 11;
        ekle(adlar[(i * 5) % adlar.length], i % 2 === 0, (w, h) => ({
          tur: 'tavaf', w, h, x, y, rx: ic[0] + (dis[0] - ic[0]) * r, ry: ic[1] + (dis[1] - ic[1]) * r, aci: i * 2.399 + sapma * 0.4, hiz: 0.052 - 0.014 * r + sapma * 0.006,
        }));
      }
    }
    // önden gidenler sonra çizilir
    [...(m.yuruyen ?? [])].sort((p, q) => p.yol[1] - q.yol[1]).forEach((q) => { for (const ayna of [false, true]) ekle(q.f, ayna, (w, h) => ({ tur: 'yuru', w, h, ayna, ...q })); });
    return { dilim, kesit };
  }, [m, kimlik]);
  const isik = useMemo(() => {
    const b = figurBilgisi(kimlik), i = b.figur?.isik, v = m.vapur;
    if (!i || !v) return null;
    const [, , w, h] = b.figur![v.f];
    // yansıma teknenin altına taştığı için kesit daha uzun, tutunma noktası aynı
    return { dilim: [{ tur: 'vapur', w, h, ...v }] as Dilim[], kesit: [Skia.XYWHRect(i[0], i[1], i[2], i[3])] };
  }, [m, kimlik]);
  const opaklik = m.balon ? Math.max(0, 1 - gece * 1.4) : 1;
  if (opaklik === 0) return null;
  const ortak = { kare, m, olcu, g, dilim, kesit, figur, renk };
  return (
    <Group opacity={opaklik}>
      {m.tavaf && <Katman {...ortak} arka gizle={[...(m.onde ?? []), m.tavaf.kabe]} />}
      <Katman {...ortak} gizle={m.onde} />
      {isik && gece > 0.02 && <Group opacity={1 - (1 - gece) ** 4}><Katman {...ortak} {...isik} renk={KENDI_RENGI} gizle={m.onde} /></Group>}
    </Group>
  );
}

function Katman({ kare, m, olcu, g, dilim, kesit, figur, renk, arka = false, gizle }: T & { dilim: Dilim[]; kesit: SkRect[]; figur: SkImage; renk: number[]; arka?: boolean; gizle?: [number, number][][] }) {
  const yerler = useDerivedValue<SkRSXform[]>(() => {
    const { t, par } = kare.value;
    return dilim.map((d) => {
      const [gx, gy, boy, aci] = arka && d.tur !== 'tavaf' ? [0, 0, 0, 0] : hal(d, t, arka);
      if (!boy) return Skia.RSXform(0, 0, -999, -999);
      const [x, y] = nokta(m, olcu, g, par, gx, gy);
      return yerlestir(x, y, boy * olcu.olcek, aci, d.w, d.h);
    });
  }, [dilim, m, olcu, g, arka]);
  const kirp = useYol(kare, (p, { par }) => {
    'worklet';
    for (const c of gizle ?? []) {
      for (let i = 0; i < c.length; i++) {
        const [x, y] = nokta(m, olcu, g, par, c[i][0], c[i][1]);
        if (i) p.lineTo(x, y); else p.moveTo(x, y);
      }
      p.close();
    }
  });
  const atlas = <Atlas image={figur} sprites={kesit} transforms={yerler} sampling={{ filter: 1, mipmap: 0 }}><ColorMatrix matrix={renk} /></Atlas>;
  return gizle?.length ? <Group clip={kirp} invertClip>{atlas}</Group> : atlas;
}

/** Fıskiyelerden iki yana dökülen su damlaları */
export function Fiskiyeler({ kare, m, olcu, g, gece }: T & { gece: number }) {
  const yol = useYol(kare, (p, { t, par }) => {
    'worklet';
    for (const [fx, fy, boy, en] of m.fiskiye ?? []) {
      for (let i = 0; i < 22; i++) {
        const u = (t * 0.85 + i / 22 + ((i * 7) % 5) * 0.03) % 1;
        const yon = i % 2 ? 1 : -1;
        const a = 0.35 + 0.65 * (((i * 13) % 7) / 6);
        const [x, y] = nokta(m, olcu, g, par, fx + yon * en * a * u, fy - boy * 2.6 * u * (1 - u) + boy * 1.5 * u * u);
        const r = (2.9 - 1.3 * u) * olcu.olcek * Math.min(1, (1 - u) * 5);
        p.addOval({ x: x - r * 0.8, y: y - r * (1 + u), width: r * 1.6, height: r * 2 * (1 + u) });
      }
    }
  });
  return <Path path={yol} color={gece > 0.5 ? '#a9bde6' : '#ffffff'} opacity={0.8 - gece * 0.25} />;
}

/** Yapının çevresinde ve avluda geniş halkalar çizen beyaz kuşlar */
export function KusTurlari({ kare, m, olcu, g, gece }: T & { gece: number }) {
  const ciz = (govde: boolean) => (p: Parameters<Parameters<typeof useYol>[1]>[0], { t, par }: Kare) => {
    'worklet';
    for (const k of m.kuslar ?? []) for (let i = 0; i < k.adet; i++) {
      const a = (t / k.sure) * 6.283 + i * (0.5 + 0.17 * ((i * 5) % 3));
      const genis = 0.78 + 0.09 * ((i * 7) % 5);
      const [x, y] = nokta(m, olcu, g, par, k.x + Math.cos(a) * k.rx * genis, k.y + Math.sin(a) * k.ry * genis + Math.sin(a * 2 + i) * k.ry * 0.3 + ((i * 31) % 7 - 3) * 8);
      const w = k.boy * olcu.olcek * 1.5 * (0.84 + 0.24 * Math.sin(a) + 0.04 * (i % 3));
      const yon = Math.sin(a) > 0 ? -1 : 1;                           // önde sola, arkada sağa uçar
      const suzul = Math.min(1, Math.max(0, Math.sin(t * 0.6 + i * 2.1) * 2 + 0.8));
      const c = Math.sin(t * (6.4 + (i % 3) * 0.5) + i * 1.9) * suzul + 0.35 * (1 - suzul);
      const yat = Math.cos(a) * 0.18;                                 // dönerken kanat yatırır
      if (govde) {
        p.moveTo(x + yon * w * 0.46, y - w * 0.03);
        p.quadTo(x + yon * w * 0.1, y - w * 0.17, x - yon * w * 0.52, y - w * 0.07);
        p.lineTo(x - yon * w * 0.5, y + w * 0.11);
        p.quadTo(x + yon * w * 0.05, y + w * 0.17, x + yon * w * 0.46, y - w * 0.03);
        p.close();
      } else for (const s of [-1, 1]) {
        const uc = -c * w * 0.8 + s * yat * w;
        p.moveTo(x + w * 0.12, y - w * 0.05);
        p.quadTo(x + s * w * 0.5 + w * 0.08, y + uc * 0.6 - w * 0.2, x + s * w - yon * w * 0.16, y + uc);
        p.quadTo(x + s * w * 0.5 - w * 0.1, y + uc * 0.4 + w * 0.1, x - w * 0.14, y + w * 0.06);
        p.close();
      }
    }
  };
  const kanat = useYol(kare, ciz(false));
  const govde = useYol(kare, ciz(true));
  const renk = gece > 0.5 ? '#8fa2cc' : '#fffdf8';
  return (
    <Group opacity={1 - gece * 0.55}>
      <Path path={kanat} color="#4b4658" opacity={0.34} transform={[{ translateY: 0.9 }]} />
      <Path path={kanat} color={renk} />
      <Path path={govde} color={renk} />
    </Group>
  );
}
