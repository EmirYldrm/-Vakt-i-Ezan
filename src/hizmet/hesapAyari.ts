import type { HesapAyari } from '../vakit/hesap';
import type { Ayarlar } from './ayarlar';
export const hesapAyari = (a: Ayarlar): HesapAyari => ({
  yontem: a.yontem, ikindiGolge: a.ikindiGolge, duzeltme: a.duzeltme,
});
