import type { Doku, GokDurumu } from './gokyuzu';

/** Altın saatte boyanmış manzaranın vakte göre rengi: kırmızı, yeşil, mavi çarpanı ve doygunluk */
const TON: Record<Doku, [number, number, number, number]> = {
  sabah: [1.0, 0.94, 0.97, 0.95], ogle: [0.99, 1.05, 1.17, 1.06], ikindi: [1.02, 0.97, 0.87, 1.02], aksam: [0.92, 0.69, 0.64, 0.95], gece: [0.23, 0.32, 0.56, 0.55],
};
const PARLAKLIK = [0.30, 0.55, 0.15];

/** Renk dönüşümünün üç satırı; gölgelendirici ve üstündeki figürler aynı dönüşümü kullanır */
export function vakitTonu({ dokuA, dokuB, dokuKarisim: k }: Pick<GokDurumu, 'dokuA' | 'dokuB' | 'dokuKarisim'>) {
  const [r, g, b, d] = TON[dokuA].map((v, i) => v + (TON[dokuB][i] - v) * k);
  return [r, g, b].map((c, i) => PARLAKLIK.map((p, j) => c * (p * (1 - d) + (i === j ? d : 0))));
}
/** Skia renk matrisi (4x5). `isik`: gece aydınlatılan avluda figürlerin aldığı sıcak ışık */
export const tonMatrisi = (t: number[][], isik = 0) => [...t.flatMap((s, i) => [...s.map((v) => v * (1 + isik * [1.5, 1, 0.45][i])), 0, 0]), 0, 0, 0, 1, 0];
