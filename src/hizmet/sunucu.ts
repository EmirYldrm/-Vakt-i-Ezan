/**
 * Hava sunucumuzun adresi (sunucu/ klasörü). Sunucu yayınlanınca buraya yazılır, sonunda / olmaz.
 * Boşken uygulama hiçbir yere bağlanmaz ve hava gösterilmez; `npm run yayin` boşken geçit vermez.
 */
export const YAYIN_ADRESI: string = 'https://vakt-i-ezan.vakt-i-ezan-sunucu.workers.dev';

export const HAVA_SUNUCUSU: string = (typeof __DEV__ !== 'undefined' && __DEV__ && process.env.EXPO_PUBLIC_HAVA_SUNUCUSU) || YAYIN_ADRESI;
