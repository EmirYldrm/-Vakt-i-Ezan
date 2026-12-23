import React from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';

type P = { renk: string; boy?: number };
const c = (renk: string, w = 1.7) => ({ stroke: renk, strokeWidth: w, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const });

export const EvIkon = ({ renk, boy = 26 }: P) => (
  <Svg width={boy} height={boy} viewBox="0 0 24 24">
    <Path {...c(renk)} d="M3.5 11.2 12 4l8.5 7.2M5.6 9.8V19a1 1 0 0 0 1 1h10.800a1 1 0 0 0 1-1V9.8" />
    <Path d="M10 20v-4.600a2 2 0 0 1 4 0V20z" fill={renk} />
  </Svg>
);
export const PusulaIkon = ({ renk, boy = 26 }: P) => (
  <Svg width={boy} height={boy} viewBox="0 0 24 24">
    <Circle {...c(renk)} cx={12} cy={12} r={8.7} />
    <Path {...c(renk, 1.5)} d="M15.6 8.4 13.4 13.4 8.4 15.6 10.6 10.6z" />
  </Svg>
);
export const TesbihIkon = ({ renk, boy = 26 }: P) => (
  <Svg width={boy} height={boy} viewBox="0 0 24 24">
    {Array.from({ length: 12 }, (_, i) => {
      const a = ((i * 30 + 135) * Math.PI) / 180;
      return <Circle key={i} {...c(renk, 1.3)} cx={13.6 + 6.5 * Math.cos(a)} cy={9.8 + 6.5 * Math.sin(a)} r={1.5} />;
    })}
    <Path {...c(renk, 1.5)} d="M8 15.6 5.2 18.600M5.2 18.600 3.2 18.900M5.2 18.600 4.9 20.800" />
  </Svg>
);
export const AyarIkon = ({ renk, boy = 26 }: P) => (
  <Svg width={boy} height={boy} viewBox="0 0 24 24">
    <Circle {...c(renk)} cx={12} cy={12} r={2.8} />
    {/* sekiz dişli çark */}
    <Path {...c(renk)} d={Array.from({ length: 32 }, (_, i) => {
      const a = ((i * 11.25 - 11.25) * Math.PI) / 180;
      const r = i % 4 < 2 ? 8.8 : 6.7;
      return `${i ? 'L' : 'M'}${(12 + r * Math.sin(a)).toFixed(2)} ${(12 - r * Math.cos(a)).toFixed(2)}`;
    }).join('') + 'z'} />
  </Svg>
);
export const ManzaraIkon = ({ renk, boy = 26 }: P) => (
  <Svg width={boy} height={boy} viewBox="0 0 24 24">
    <Path {...c(renk)} d="M5.500 4h13a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
    <Circle {...c(renk, 1.5)} cx={8.8} cy={9} r={1.7} />
    <Path {...c(renk)} d="M3.800 17.200 9 12.800l3 2.600 4.200-4.400 4.200 4.200" />
  </Svg>
);
export const GozIkon = ({ renk, boy = 19 }: P) => (
  <Svg width={boy} height={boy} viewBox="0 0 24 24">
    <Path {...c(renk, 1.9)} d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" /><Circle {...c(renk, 1.9)} cx={12} cy={12} r={2.900} />
  </Svg>
);
export const TikIkon = ({ renk, boy = 15 }: P) => <Svg width={boy} height={boy} viewBox="0 0 24 24"><Path {...c(renk, 3.2)} d="M5 12.500l4.700 4.700L19.500 7.200" /></Svg>;
export const PinIkon = ({ renk, boy = 18 }: P) => (
  <Svg width={boy} height={boy} viewBox="0 0 24 24">
    <Path {...c(renk, 2)} d="M12 21s7-6.2 7-11.4A7 7 0 0 0 5 9.6C5 14.8 12 21 12 21z" /><Circle {...c(renk, 2)} cx={12} cy={9.8} r={2.4} />
  </Svg>
);
export const OkIkon = ({ renk, boy = 16, yon = 'asagi' }: P & { yon?: 'asagi' | 'sag' }) => (
  <Svg width={boy} height={boy} viewBox="0 0 24 24"><Path {...c(renk, 2.2)} d={yon === 'asagi' ? 'M6 9l6 6 6-6' : 'M9 6l6 6-6 6'} /></Svg>
);
export const KitapIkon = ({ renk, boy = 30 }: P) => (
  <Svg width={boy} height={boy} viewBox="0 0 24 24">
    <Path {...c(renk, 1.4)} d="M12 6.6C9.8 5 6.6 4.8 3.5 5.2V17.800C6.6 17.400 9.8 17.600 12 19.200 14.200 17.600 17.400 17.400 20.500 17.800V5.2C17.400 4.800 14.200 5 12 6.600zM12 6.600V19.200" />
    <Path {...c(renk, 1.2)} d="M14.600 14.400C14.800 11.700 15.900 9.700 18.200 8.700 18.400 11.400 17.300 13.400 14.600 14.400zM6 9.200C7.300 9.200 8.500 9.400 9.600 9.900M6 12C7.300 12 8.500 12.200 9.600 12.700" />
  </Svg>
);
export const OynatIkon = ({ renk, boy = 20, dur }: P & { dur?: boolean }) => (
  <Svg width={boy} height={boy} viewBox="0 0 24 24"><Path fill={renk} stroke={renk} strokeWidth={1.5} strokeLinejoin="round" d={dur ? 'M7.5 5.5h2.500v13H7.5zM14 5.5h2.500v13H14z' : 'M8.5 5.5v13L18.5 12z'} /></Svg>
);

/** Çizgi ikon seti: hepsi 24'lük kareye, aynı kalınlıkta çizilir. `n`: içi dolu küçük noktalar, `o`: halkalar [x, y, yarıçap] */
type Cizim = { d?: string; o?: [number, number, number][]; n?: [number, number][] };
const ISIN = 'M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.500 5.500l1.400 1.400M17.100 17.100l1.400 1.400M5.500 18.500l1.400-1.400M17.100 6.900l1.400-1.400';
const YARIM = 'M3 19h18M7.500 19a4.500 4.500 0 0 1 9 0M4.800 12.300l1.400 1.300M19.200 12.300l-1.400 1.300';
const HOPARLOR = 'M4 9.500v5h3.500l4.500 4v-13l-4.500 4z';
const AY = 'M19.500 14.200A8 8 0 1 1 10 4.300a6.300 6.300 0 0 0 9.500 9.900z';
const CIZIMLER = {
  // vakitler
  imsak: { d: 'M3 20h18M16.300 12.400A5.600 5.600 0 1 1 10.300 4.400a4.500 4.500 0 0 0 6 8z' },
  gunes: { d: `${YARIM}M12 10V4M9.600 6.300 12 3.900l2.400 2.400` },
  ogle: { d: ISIN, o: [[12, 12, 4.2]] },
  ikindi: { d: 'M4 20h16M12 2.800v1.900M4.800 10.800h1.900M17.300 10.800h1.900M6.900 5.700l1.300 1.300M17.100 5.700l-1.300 1.300', o: [[12, 10.8, 3.7]] },
  aksam: { d: `${YARIM}M12 4v6M9.600 7.700 12 10.100l2.400-2.400` },
  yatsi: { d: `${AY}M17.600 3.500v4M15.600 5.500h4` },
  // genel
  ay: { d: AY },
  zil: { d: 'M6 16.800V11a6 6 0 0 1 12 0v5.800l1.600 1.700H4.400zM10 21a2.300 2.300 0 0 0 4 0M12 5V3.300' },
  saat: { d: 'M12 7.200V12l3.200 2', o: [[12, 12, 8.6]] },
  ara: { d: 'M15.500 15.500l5 5', o: [[10.8, 10.8, 6.3]] },
  kapat: { d: 'M6.500 6.500l11 11M17.500 6.500l-11 11' },
  arti: { d: 'M12 5v14M5 12h14' },
  kalem: { d: 'M4.500 19.500l1-4.200L16 4.800l3.200 3.200L8.700 18.500zM13.800 7l3.200 3.200' },
  cop: { d: 'M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 12.500h9l1-12.500M10.300 10.500v5.500M13.700 10.500v5.500' },
  geri: { d: 'M14.500 5.500 8 12l6.500 6.500' },
  geriAl: { d: 'M8.500 5l-4 4 4 4M4.500 9H14a5.500 5.500 0 0 1 0 11h-3' },
  ileri: { d: 'M5 12h14M13 6l6 6-6 6' },
  yenile: { d: 'M19.500 12a7.500 7.500 0 1 1-2.200-5.300M19.500 3.800v4.400h-4.400' },
  tik: { d: 'M5 12.500l4.700 4.700L19.500 7.200' },
  ses: { d: `${HOPARLOR}M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11` },
  sesKapali: { d: `${HOPARLOR}M16 9.700l4.600 4.600M20.600 9.700 16 14.300` },
  palet: { d: 'M12 3.500a8.500 8.500 0 1 0 0 17c1.500 0 2-1 1.600-2.100-.600-1.600.4-2.900 2-2.900h1.900a3 3 0 0 0 3-3c0-5-3.800-9-8.500-9z', n: [[7.8, 11.5], [10.3, 7.7], [14.800, 7.9]] },
  bulut: { d: 'M7 18a3.900 3.900 0 0 1-.4-7.700 5.400 5.400 0 0 1 10.300-1.100A4.400 4.400 0 0 1 17.300 18z' },
  bilgi: { d: 'M12 11.200v5', o: [[12, 12, 8.6]], n: [[12, 8]] },
  kalkan: { d: 'M12 3.500 5 6v5.500c0 4.500 3 7.500 7 9 4-1.500 7-4.500 7-9V6zM9 12l2.200 2.200L15 10.200' },
  belge: { d: 'M6.500 3.500h7.500l4 4v13H6.500zM14 3.500v4h4M9.800 12.500h5M9.800 16h5' },
  takvim: { d: 'M4.500 6h15v14h-15zM4.500 10.500h15M8.500 3.500v4M15.500 3.500v4' },
  ayarCubugu: { d: 'M4 7.500h8M16 7.500h4M4 16.500h4M12 16.500h8', o: [[14, 7.5, 2], [10, 16.5, 2]] },
  artiEksi: { d: 'M12 4v8M8 8h8M8 18h8' },
  ruzgar: { d: 'M3.500 9h10a2.500 2.500 0 1 0-2.400-3.200M3.500 13H18a2.700 2.700 0 1 1-2.600 3.400M3.500 17h7' },
  parilti: { d: 'M11 4.500l1.700 5 5 1.700-5 1.700-1.700 5-1.700-5-5-1.700 5-1.700zM18.500 15.500v4M16.500 17.500h4' },
  telefon: { d: 'M8 3.500h8A1.500 1.500 0 0 1 17.500 5v14a1.500 1.500 0 0 1-1.500 1.500H8A1.500 1.500 0 0 1 6.500 19V5A1.500 1.500 0 0 1 8 3.500zM11 17.500h2' },
  cami: { d: 'M3.500 20.500h17M6 20.500V13h12v7.500M6.500 13a5.500 5.500 0 0 1 11 0M12 7.500V4.500M10.200 20.500v-2.700a1.800 1.800 0 0 1 3.600 0v2.700' },
  kus: { d: 'M3 9.500c3.300-1.600 6.300 0 9 4.500 2.700-4.500 5.700-6.100 9-4.500' },
  yaprak: { d: 'M7.300 17C2.800 9.500 9.500 4.500 19.500 4.500c.3 10.500-5 16-12.200 12.500zM4.500 20l9-9' },
  yazi: { d: 'M3.500 18.500 9 5.500l5.500 13M5.500 14h7M16.500 10.500h4.500M18.700 10.500v8' },
  katman: { d: 'M12 4 3.500 8.500 12 13l8.500-4.500zM4 12.500l8 4.200 8-4.200M4 16.300l8 4.200 8-4.200' },
  duzen: { d: 'M4.500 5h15v14h-15zM4.500 13.500h15M12 13.500V19' },
  cam: { d: 'M5 5h14v14H5zM9 15l6-6M8.500 10.500l2-2' },
  sonsuz: { d: 'M12 12c-2-3-3.600-4-5.200-4a4 4 0 0 0 0 8c1.600 0 3.200-1 5.200-4s3.600-4 5.200-4a4 4 0 0 1 0 8c-1.600 0-3.200-1-5.200-4z' },
  dua: { d: 'M11 20.500c-4-1-6-3.500-6-7V9l2.500 3V5c0-1.200 1.600-1.200 1.800 0L11 12zM13 20.500c4-1 6-3.500 6-7V9l-2.500 3V5c0-1.200-1.600-1.200-1.800 0L13 12z' },
  kalp: { d: 'M12 19.500C5.500 15 3.500 11.500 4.500 8.300 5.500 5.300 9.500 5 12 8.200c2.500-3.200 6.500-2.900 7.500.1 1 3.200-1 6.700-7.500 11.200z' },
  film: { d: 'M4 6h16v12H4zM10 9.300v5.400l4.500-2.700z' },
} satisfies Record<string, Cizim>;
export type IkonAdi = keyof typeof CIZIMLER | 'ev' | 'pusula' | 'tesbih' | 'ayar' | 'manzara' | 'goz' | 'pin' | 'kitap' | 'oynat';
const OZEL: Partial<Record<IkonAdi, (p: P) => React.JSX.Element>> = { ev: EvIkon, pusula: PusulaIkon, tesbih: TesbihIkon, ayar: AyarIkon, manzara: ManzaraIkon, goz: GozIkon, pin: PinIkon, kitap: KitapIkon, oynat: OynatIkon };
export const Ikon = React.memo(function Ikon({ ad, renk, boy = 22, kalin = 1.8 }: P & { ad: IkonAdi; kalin?: number }) {
  const O = OZEL[ad];
  if (O) return <O renk={renk} boy={boy} />;
  const { d, o, n }: Cizim = CIZIMLER[ad as keyof typeof CIZIMLER];
  return (
    <Svg width={boy} height={boy} viewBox="0 0 24 24">
      {d && <Path {...c(renk, kalin)} d={d} />}
      {o?.map(([x, y, r]) => <Circle key={`${x}${y}`} {...c(renk, kalin)} cx={x} cy={y} r={r} />)}
      {n?.map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={1.25} fill={renk} />)}
    </Svg>
  );
});
