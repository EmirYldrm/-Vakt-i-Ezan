import type { IkonAdi } from './ikonlar';

export type Kutu = { x: number; y: number; g: number; b: number };
export type Adim = { sekme: 'ana' | 'kible' | 'manzaralar' | 'zikirler' | 'ayarlar'; ikon: IkonAdi; hedef?: string; baslik: string; metin: string };

/** Hedef adları `useHedef` ile işaretlenen ekran parçalarıdır */
export const ADIMLAR: Adim[] = [
  { sekme: 'ana', ikon: 'pin', hedef: 'konum', baslik: 'Bulunduğun yer', metin: 'Vakitler burada yazan yere göre hesaplanır. Yolculukta değiştirmek için dokunman yeter.' },
  { sekme: 'ana', ikon: 'saat', hedef: 'vakitler', baslik: 'Günün vakitleri', metin: 'Sıradaki vakte kalan süre ve bugünün vakitleri. Saatlere dokunursan 30 günlük tablo açılır.' },
  { sekme: 'ana', ikon: 'ogle', baslik: 'Gökyüzü gerçek', metin: 'Güneş, ay ve ışık bulunduğun yerin saatine uyar. Ekrana uzun basarsan yazılar kaybolur, yalnızca manzara kalır.' },
  { sekme: 'kible', ikon: 'pusula', hedef: 'sekme-kible', baslik: 'Kıble', metin: 'Telefonu düz tutup yavaşça çevir. Kıbleye döndüğünde telefon titrer.' },
  { sekme: 'manzaralar', ikon: 'manzara', hedef: 'sekme-manzaralar', baslik: 'Manzaralar', metin: 'Beğendiğine dokun, Uygula’ya bas. Her manzara günün saatine ve havaya göre değişir.' },
  { sekme: 'zikirler', ikon: 'tesbih', hedef: 'sekme-zikirler', baslik: 'Zikirler ve dualar', metin: 'Hadislerdeki zikirler burada. Dualara üstteki düğmeden geçersin.' },
  { sekme: 'ayarlar', ikon: 'zil', hedef: 'sekme-ayarlar', baslik: 'Bildirimler ve görünüm', metin: 'Vakit bildirimlerini buradan açabilir, yazıları ve renkleri kendine göre ayarlayabilirsin.' },
];

/** Kart, aydınlatılan yerin altına sığmıyorsa üstüne geçer; hiçbir zaman ekrandan taşmaz */
export function kartYeri(k: Kutu | null, kart: number, ekran: number, ust: number, alt: number) {
  const enAlt = ekran - alt - kart;
  if (!k) return Math.max(ust, Math.min(enAlt, ekran * 0.5));
  const altina = k.y + k.b + 14;
  return Math.max(ust, altina <= enAlt ? altina : Math.min(enAlt, k.y - 14 - kart));
}
