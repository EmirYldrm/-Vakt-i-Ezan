import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import type { HavaTuru } from '../hizmet/havaCevir';

const BULUT = 'M7 17.5a3.700 3.700 0 0 1-.4-7.380 5.200 5.200 0 0 1 10-1.100 4.250 4.250 0 0 1 .4 8.480z';
const YUKARI = 'M7 14.500a3.700 3.700 0 0 1-.4-7.380 5.200 5.200 0 0 1 10-1.100 4.250 4.250 0 0 1 .4 8.480z';

export function HavaIkon({ tur, gece, renk, boy = 22 }: { tur: HavaTuru; gece: boolean; renk: string; boy?: number }) {
  const c = { stroke: renk, strokeWidth: 1.700, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const ay = 'M19.500 14.200A8 8 0 1 1 10 4.300a6.300 6.300 0 0 0 9.500 9.900z';
  return (
    <Svg width={boy} height={boy} viewBox="0 0 24 24">
      {tur === 'acik' && (gece ? <Path {...c} d={ay} /> : (
        <>
          <Circle {...c} cx={12} cy={12} r={4.200} />
          <Path {...c} d="M12 2.800v2M12 19.200v2M2.800 12h2M19.200 12h2M5.500 5.500l1.400 1.400M17.100 17.100l1.400 1.400M5.500 18.500l1.400-1.400M17.100 6.900l1.400-1.400" />
        </>
      ))}
      {tur === 'parcali' && <><Path {...c} d={gece ? 'M15.500 4.200a3.600 3.600 0 0 0 5.200 4.300' : 'M15 4.600a4 4 0 0 1 5.600 5.200M17.500 1.600v.8M22.400 6.500h-.8M21.200 2.800l-.6.6'} /><Path {...c} d="M6.500 19.500a3.500 3.500 0 0 1-.3-6.980 4.900 4.900 0 0 1 9.400-1 4 4 0 0 1 .4 7.980z" /></>}
      {tur === 'bulutlu' && <Path {...c} d={BULUT} />}
      {tur === 'sis' && <Path {...c} d="M4 8h12M8 12h12M4 16h9M16 16h4" />}
      {(tur === 'yagmur' || tur === 'kar' || tur === 'firtina') && <Path {...c} d={YUKARI} />}
      {tur === 'yagmur' && <Path {...c} d="M8.500 17.500l-1 3M12.500 17.500l-1 3M16.500 17.500l-1 3" />}
      {tur === 'kar' && <Path {...c} strokeWidth={2.300} d="M8 18.200v.01M12 20.800v.01M16 18.200v.01M12 17.200v.01" />}
      {tur === 'firtina' && <Path {...c} d="M12.800 15.800l-2.300 3.200h3l-2 3" />}
    </Svg>
  );
}
