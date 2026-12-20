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
