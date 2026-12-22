/** Vakit girince kandiller, ışık halesi ve güvercinler bu kadar sürer (sn) */
export const EZAN_SURESI = 300;
/** Ezan yokken `ezan` değeri: her eşiğin üstünde */
export const EZAN_BITTI = 999;
/** Güvercinler bu aralıkla yeni bir küme hâlinde havalanır; bir küme en çok SURU_OMRU saniye görünür */
export const SURU_ARASI = 10, SURU_OMRU = 15;
/** O an havada olan kümeler: [sırası, havalanalı geçen saniye]. Son küme süre dolmadan gökte kaybolur */
export const havadakiler = (sn: number): [number, number][] => {
  'worklet';
  const l: [number, number][] = [];
  if (sn < 0 || sn >= EZAN_SURESI) return l;
  const n = Math.floor(sn / SURU_ARASI);
  for (const i of [n - 1, n]) {
    const u = sn - i * SURU_ARASI;
    if (i >= 0 && u < SURU_OMRU && i * SURU_ARASI + SURU_OMRU <= EZAN_SURESI) l.push([i, u]);
  }
  return l;
};
