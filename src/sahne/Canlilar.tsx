import { Group, Path, type SkPathBuilder } from '@shopify/react-native-skia';
import React from 'react';
import type { SharedValue } from 'react-native-reanimated';
import { havadakiler } from './ezan';
import { useYol, type Kare } from './kare';

type T = { kare: SharedValue<Kare> };

/** Vakit girince camiden göğe havalanan beyaz kuşlar. Uzaklaştıkça küçülür, yükseldikçe kaybolurlar. */
const GUVERCIN = [
  { bas: 1.2, x: 0, yay: 0.34, yuk: 1.0, hiz: 10.5, faz: 0 },
  { bas: 1.7, x: 26, yay: 0.20, yuk: 0.92, hiz: 11.2, faz: 1.3 },
  { bas: 2.1, x: -16, yay: 0.46, yuk: 0.86, hiz: 10.1, faz: 2.2 },
  { bas: 2.9, x: 40, yay: 0.08, yuk: 1.05, hiz: 11.6, faz: 3.0 },
  { bas: 3.3, x: 10, yay: 0.58, yuk: 0.78, hiz: 10.8, faz: 4.1 },
  { bas: 4.4, x: -30, yay: 0.28, yuk: 1.1, hiz: 10.4, faz: 5.2 },
  { bas: 5.0, x: 22, yay: 0.40, yuk: 0.95, hiz: 11.4, faz: 0.8 },
];
/** Her kümenin gidişi farklı: yatay yön ve açıklık, yükseliş, kaç kuş */
const SURU = [[1, 1, 7], [-0.8, 0.9, 5], [0.55, 1.08, 6], [-1.1, 0.8, 4]];
function ciz(p: SkPathBuilder, ezan: number, cami: [number, number], g: number, kanat: boolean) {
  'worklet';
  const k = g / 390;
  for (const [n, sn] of havadakiler(ezan)) for (let j = 0; j < SURU[n % 4][2]; j++) {
    const b = GUVERCIN[j], yon = SURU[n % 4][0];
    const u = (sn - b.bas) / 9.5;
    if (u <= 0 || u >= 1) continue;
    const e = 1 - (1 - u) ** 1.7;
    const x = cami[0] + (b.x + Math.sin(u * 5 + b.faz) * 9) * k - b.yay * yon * g * e * e;
    const y = cami[1] + 22 * k - e * b.yuk * SURU[n % 4][1] * Math.max(120, cami[1] * 0.86);
    // doğup sönmesi boyla: tek yol içinde ayrı opaklık verilemez
    const w = (14 - 7 * e) * k * Math.min(1, u * 9) * Math.min(1, (1 - u) * 5);
    const suzul = Math.min(1, Math.max(0, 1.5 - Math.sin(u * 9 + b.faz) * 0.9 - u * 0.6));
    const c = Math.sin(sn * b.hiz + b.faz) * suzul + 0.3 * (1 - suzul);
    const uc = -c * w * 0.85;
    const om = -w * (0.22 + 0.3 * c);
    // iki kanat
    if (kanat) for (const s of [-1, 1]) {
      p.moveTo(x, y - w * 0.10);
      p.quadTo(x + s * w * 0.45, y + om, x + s * w, y + uc);
      p.quadTo(x + s * w * 0.62, y + om * 0.35 + w * 0.22, x + s * w * 0.10, y + w * 0.16);
      p.close();
    }
    if (kanat) continue;
    // gövde ve yelpaze kuyruk
    p.addOval({ x: x - w * 0.36, y: y - w * 0.13, width: w * 0.62, height: w * 0.27 });
    p.moveTo(x + w * 0.16, y);
    p.lineTo(x + w * 0.52, y + w * 0.02);
    p.lineTo(x + w * 0.46, y + w * 0.22);
    p.close();
  }
}

export function Guvercinler({ kare, cami, g, gece }: T & { cami: [number, number]; g: number; gece: number }) {
  // kanat ve gövde ayrı yollar: üst üste binince birbirini delmesin
  const kanat = useYol(kare, (p, d) => { 'worklet'; ciz(p, d.ezan, cami, g, true); });
  const govde = useYol(kare, (p, d) => { 'worklet'; ciz(p, d.ezan, cami, g, false); });
  return (
    <Group>
      <Path path={kanat} color="#4a5672" opacity={0.16} transform={[{ translateY: 1.2 }]} />
      <Path path={kanat} color={gece > 0.5 ? '#dfe7f7' : '#ffffff'} opacity={0.96} />
      <Path path={govde} color={gece > 0.5 ? '#dfe7f7' : '#ffffff'} opacity={0.96} />
    </Group>
  );
}

const YAPRAK = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({
  ofset: i * 4.7 + (i % 3) * 1.9, sure: 21 + (i * 7) % 11, y: 0.50 + ((i * 37) % 40) / 100, dus: 0.07 + (i % 4) * 0.03, boy: 2.1 + (i % 3) * 0.7, faz: i * 1.9,
}));
/** Esintiyle sürüklenen taç yapraklar */
export function TacYapraklar({ kare, g, y, opaklik }: T & { g: number; y: number; opaklik: number }) {
  const yol = useYol(kare, (p, { t, par }) => {
    'worklet';
    const k = Math.min(1.7, g / 390);
    for (const b of YAPRAK) {
      const u = ((t + b.ofset) % b.sure) / b.sure;
      const a = t * 1.3 + b.faz;
      const x = -20 + u * (g + 40) + Math.sin(a * 0.7) * 14 * k + par[0] * g * 0.04;
      const yy = y * (b.y + b.dus * u) + Math.sin(a) * 9 * k + Math.sin(a * 0.37) * 15 * k;
      const r = b.boy * k;
      const don = Math.cos(a * 1.4);                     // havada takla atarken incelir
      const c = Math.cos(a * 0.8) * r * 1.6;
      const s = Math.sin(a * 0.8) * r * 1.6;
      const nx = -Math.sin(a * 0.8) * r * 0.9 * don;
      const ny = Math.cos(a * 0.8) * r * 0.9 * don;
      p.moveTo(x - c, yy - s);
      p.quadTo(x + nx, yy + ny, x + c, yy + s);
      p.quadTo(x - nx * 0.6, yy - ny * 0.6, x - c, yy - s);
      p.close();
    }
  });
  return <Path path={yol} color="#ffe3e2" opacity={opaklik} />;
}
