import type { Doku } from './gokyuzu';
import type { ManzaraKimligi } from './manzaralar';

/** `doku`: gökyüzü saydam manzara. Tek dosyaysa renkleri vakte göre gölgelendirici çevirir; köyün beş vakti ayrı boyanmıştır */
export type ManzaraDosyasi = { doku: number | Record<Doku, number>; harita: number; ortu: number; figur?: number; halk?: number; kapak: number };
export const DOSYALAR: Record<ManzaraKimligi, ManzaraDosyasi> = {
  koy: {
    doku: {
      sabah: require('../../assets/sahne/sabah.webp'), ogle: require('../../assets/sahne/ogle.webp'), ikindi: require('../../assets/sahne/ikindi.webp'),
      aksam: require('../../assets/sahne/aksam.webp'), gece: require('../../assets/sahne/gece.webp'),
    },
    harita: require('../../assets/sahne/harita.png'), ortu: require('../../assets/sahne/ortu.png'), kapak: require('../../assets/sahne/kapak.webp'),
  },
  haram: { doku: require('../../assets/manzara/haram/manzara.webp'), harita: require('../../assets/manzara/haram/harita.png'), ortu: require('../../assets/manzara/haram/ortu.png'), figur: require('../../assets/manzara/haram/figur.webp'), kapak: require('../../assets/manzara/haram/kapak.webp') },
  nebevi: { doku: require('../../assets/manzara/nebevi/manzara.webp'), harita: require('../../assets/manzara/nebevi/harita.png'), ortu: require('../../assets/manzara/nebevi/ortu.png'), figur: require('../../assets/manzara/nebevi/figur.webp'), kapak: require('../../assets/manzara/nebevi/kapak.webp') },
  kudus: { doku: require('../../assets/manzara/kudus/manzara.webp'), harita: require('../../assets/manzara/kudus/harita.png'), ortu: require('../../assets/manzara/kudus/ortu.png'), kapak: require('../../assets/manzara/kudus/kapak.webp') },
  ayasofya: { doku: require('../../assets/manzara/ayasofya/manzara.webp'), harita: require('../../assets/manzara/ayasofya/harita.png'), ortu: require('../../assets/manzara/ayasofya/ortu.png'), figur: require('../../assets/manzara/ayasofya/figur.webp'), kapak: require('../../assets/manzara/ayasofya/kapak.webp') },
  ortakoy: { doku: require('../../assets/manzara/ortakoy/manzara.webp'), harita: require('../../assets/manzara/ortakoy/harita.png'), ortu: require('../../assets/manzara/ortakoy/ortu.png'), figur: require('../../assets/manzara/ortakoy/figur.webp'), kapak: require('../../assets/manzara/ortakoy/kapak.webp') },
  konya: { doku: require('../../assets/manzara/konya/manzara.webp'), harita: require('../../assets/manzara/konya/harita.png'), ortu: require('../../assets/manzara/konya/ortu.png'), kapak: require('../../assets/manzara/konya/kapak.webp') },
  kapadokya: { doku: require('../../assets/manzara/kapadokya/manzara.webp'), harita: require('../../assets/manzara/kapadokya/harita.png'), ortu: require('../../assets/manzara/kapadokya/ortu.png'), figur: require('../../assets/manzara/kapadokya/figur.webp'), kapak: require('../../assets/manzara/kapadokya/kapak.webp') },
  rize: { doku: require('../../assets/manzara/rize/manzara.webp'), harita: require('../../assets/manzara/rize/harita.png'), ortu: require('../../assets/manzara/rize/ortu.png'), kapak: require('../../assets/manzara/rize/kapak.webp') },
  kasaba: { doku: require('../../assets/manzara/kasaba/manzara.webp'), harita: require('../../assets/manzara/kasaba/harita.png'), ortu: require('../../assets/manzara/kasaba/ortu.png'), halk: require('../../assets/manzara/kasaba/halk.webp'), kapak: require('../../assets/manzara/kasaba/kapak.webp') },
  kualalumpur: { doku: require('../../assets/manzara/kualalumpur/manzara.webp'), harita: require('../../assets/manzara/kualalumpur/harita.png'), ortu: require('../../assets/manzara/kualalumpur/ortu.png'), kapak: require('../../assets/manzara/kualalumpur/kapak.webp') },
};
