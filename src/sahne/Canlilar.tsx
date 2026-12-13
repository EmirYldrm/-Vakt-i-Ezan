import { Group, Path, usePathValue, type SkPathBuilder } from '@shopify/react-native-skia';
import React from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

type T = { t: SharedValue<number> };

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
function ciz(p: SkPathBuilder, sn: number, cami: [number, number], g: number, kanat: boolean) {
  'worklet';
  if (sn > 16) return;
  const k = g / 390;
  for (const b of GUVERCIN) {
    const u = (sn - b.bas) / 9.5;
    if (u <= 0 || u >= 1) continue;
    const e = 1 - (1 - u) ** 1.7;
    const x = cami[0] + (b.x + Math.sin(u * 5 + b.faz) * 9) * k - b.yay * g * e * e;
    const y = cami[1] + 22 * k - e * b.yuk * Math.max(120, cami[1] * 0.86);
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

export function Guvercinler({ ezan, cami, g, gece }: { ezan: SharedValue<number>; cami: [number, number]; g: number; gece: number }) {
  // kanat ve gövde ayrı yollar: üst üste binince birbirini delmesin
  const kanat = usePathValue((p) => { 'worklet'; ciz(p, ezan.value, cami, g, true); });
  const govde = usePathValue((p) => { 'worklet'; ciz(p, ezan.value, cami, g, false); });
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
export function TacYapraklar({ t, g, y, par, opaklik }: T & { g: number; y: number; par: SharedValue<[number, number]>; opaklik: number }) {
  const yol = usePathValue((p) => {
    'worklet';
    const k = Math.min(1.7, g / 390);
    for (const b of YAPRAK) {
      const u = ((t.value + b.ofset) % b.sure) / b.sure;
      const a = t.value * 1.3 + b.faz;
      const x = -20 + u * (g + 40) + Math.sin(a * 0.7) * 14 * k + par.value[0] * g * 0.04;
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

const KELEBEK = [
  { x: 0.20, y: 0.71, hiz: 0.16, faz: 0, boy: 5.4, renk: '#f7dc8c' },
  { x: 0.72, y: 0.73, hiz: 0.13, faz: 2.4, boy: 4.7, renk: '#f6efe6' },
];
/** Çiçeklerin üstünde dolaşan iki kelebek */
export function Kelebekler({ t, g, y, par, opaklik }: T & { g: number; y: number; par: SharedValue<[number, number]>; opaklik: number }) {
  return <>{KELEBEK.map((b) => <Kelebek key={b.x} b={b} t={t} g={g} y={y} par={par} opaklik={opaklik} />)}</>;
}
function Kelebek({ b, t, g, y, par, opaklik }: T & { b: (typeof KELEBEK)[number]; g: number; y: number; par: SharedValue<[number, number]>; opaklik: number }) {
  const yer = useDerivedValue(() => {
    const a = t.value * b.hiz + b.faz;
    const x = g * (b.x + 0.13 * Math.sin(a * 2.1) + 0.06 * Math.sin(a * 5.3)) + par.value[0] * g * 0.035;
    const yy = y * (b.y + 0.045 * Math.sin(a * 3.1 + 1) + 0.012 * Math.sin(a * 13)) + par.value[1] * g * 0.018;
    const yon = Math.cos(a * 2.1) * 0.27 + Math.cos(a * 5.3) * 0.3;
    return [{ translateX: x }, { translateY: yy }, { rotate: yon * 0.9 }];
  });
  const kanat = usePathValue((p) => {
    'worklet';
    const r = b.boy * Math.min(1.7, g / 390);
    // kısa süre kanat kapatıp dinlenir gibi yavaşlar
    const ac = 0.18 + 0.82 * Math.abs(Math.sin(t.value * 7.5 + Math.sin(t.value * 0.9 + b.faz) * 4));
    for (const s of [-1, 1]) {
      p.moveTo(0, 0);
      p.cubicTo(s * r * 0.5 * ac, -r * 1.25, s * r * 1.5 * ac, -r * 1.1, s * r * 1.15 * ac, -r * 0.1);
      p.cubicTo(s * r * 1.3 * ac, r * 0.8, s * r * 0.45 * ac, r * 0.95, 0, 0);
      p.close();
    }
  });
  return (
    <Group transform={yer} opacity={opaklik}>
      <Path path={kanat} color={b.renk} />
      <Path path={kanat} color="#6b4a2c" style="stroke" strokeWidth={0.5} opacity={0.55} />
      <Path path={`M 0 ${-b.boy * 0.5} L 0 ${b.boy * 0.5}`} color="#4a3524" style="stroke" strokeWidth={1} strokeCap="round" />
    </Group>
  );
}
