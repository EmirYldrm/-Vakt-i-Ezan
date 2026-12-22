import { Atlas, ColorMatrix, Group, Skia, type SkImage, type SkRect, type SkRSXform } from '@shopify/react-native-skia';
import React, { useMemo, useState } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { KENDI_RENGI, nokta, type Olcu } from './Figurler';
import { useYol, type Kare } from './kare';
import type { Manzara } from './manzaralar';
import { ENGEL, FIGURLER, halkaSaatleri, sehirAni, type SehirVakti } from './sehirHayati';

type Katmanlar = { kesit: SkRect[]; yer: SkRSXform[] }[];
type T = { kare: SharedValue<Kare>; m: Manzara; olcu: Olcu; g: number; halk: SkImage; renk: number[]; gece: number; vakit: SehirVakti; yagis: boolean };

/** Yaşayan mahalle: yürüyenler, arabalar, cemaat, sohbet halkaları. Kimin nerede olduğunu sehirHayati.ts söyler, burada yalnızca çizilir. */
export function Sehir({ kare, m, olcu, g, halk, renk, gece, vakit, yagis }: T) {
  const kesitler = useMemo(() => FIGURLER.map(([x, y, w, h]) => Skia.XYWHRect(x, y, w, h)), []);
  const tutunma = useMemo(() => FIGURLER.map((f) => [f[4], f[5], f[6] ?? 1]), []);
  const saatler = useMemo(() => halkaSaatleri(vakit), [vakit]);
  // uygulama her açıldığında sokak başka bir andan başlar
  const [ilk] = useState(() => Math.random() * 5000);
  const katmanlar = useDerivedValue<Katmanlar>(() => {
    const { t, par, s, hizli } = kare.value;
    const l: Katmanlar = [0, 1, 2, 3].map(() => ({ kesit: [], yer: [] }));
    for (const f of sehirAni(ilk + t, s, vakit, saatler, gece, yagis, hizli)) {
      const [x, y] = nokta(m, olcu, g, par, f.x, f.y), b = (f.s * olcu.olcek) / tutunma[f.f][2], [ox, oy] = tutunma[f.f];
      const c = Math.cos(f.a) * b, n = Math.sin(f.a) * b;
      l[f.k].kesit.push(kesitler[f.f]);
      l[f.k].yer.push(Skia.RSXform(c, n, x - (c * ox - n * oy), y - (n * ox + c * oy)));
    }
    return l;
  }, [vakit, saatler, gece, yagis, m, olcu, g, ilk]);
  const ortak = { kare, m, olcu, g, halk, katmanlar };
  return (
    <Group>
      {[0, 1, 2].map((k) => <Kat key={k} {...ortak} k={k} renk={renk} />)}
      {gece > 0.15 && <Group blendMode="screen" opacity={Math.min(1, gece * 1.2) * 0.8}><Kat {...ortak} k={3} renk={KENDI_RENGI} /></Group>}
    </Group>
  );
}

function Kat({ kare, m, olcu, g, halk, katmanlar, k, renk }: Pick<T, 'kare' | 'm' | 'olcu' | 'g' | 'halk' | 'renk'> & { katmanlar: SharedValue<Katmanlar>; k: number }) {
  const kesit = useDerivedValue(() => katmanlar.value[k].kesit, [k]);
  const yer = useDerivedValue(() => katmanlar.value[k].yer, [k]);
  const kirp = useYol(kare, (p, { par }) => {
    'worklet';
    for (const c of ENGEL[Math.min(k, 2)]) {
      for (let i = 0; i < c.length; i++) {
        const [x, y] = nokta(m, olcu, g, par, c[i][0], c[i][1]);
        if (i) p.lineTo(x, y); else p.moveTo(x, y);
      }
      p.close();
    }
  });
  return <Group clip={kirp} invertClip><Atlas image={halk} sprites={kesit} transforms={yer} sampling={{ filter: 1, mipmap: 0 }}><ColorMatrix matrix={renk} /></Atlas></Group>;
}
