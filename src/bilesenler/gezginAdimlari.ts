export type Kutu = { x: number; y: number; g: number; b: number };
export type Adim = { sekme: 'ana' | 'kible' | 'manzaralar' | 'dualar' | 'ayarlar'; hedef?: string; baslik: string; metin: string };

/** Hedef adları `useHedef` ile işaretlenen ekran parçalarıdır */
export const ADIMLAR: Adim[] = [
  { sekme: 'ana', hedef: 'konum', baslik: 'Bulunduğun yer', metin: 'Vakitler burada yazan yere göre hesaplanır. Yolculukta değiştirmek için dokunman yeter.' },
  { sekme: 'ana', hedef: 'vakitler', baslik: 'Günün vakitleri', metin: 'Sıradaki vakte kalan süre ve bugünün vakitleri. Saatlere dokunursan 30 günlük tablo açılır.' },
  { sekme: 'ana', baslik: 'Gökyüzü gerçek', metin: 'Güneş, ay ve ışık bulunduğun yerin saatine uyar. Ekrana uzun basarsan yazılar kaybolur, yalnızca manzara kalır.' },
  { sekme: 'kible', hedef: 'sekme-kible', baslik: 'Kıble', metin: 'Telefonu düz tutup yavaşça çevir. Kıbleye döndüğünde telefon titrer.' },
  { sekme: 'manzaralar', hedef: 'sekme-manzaralar', baslik: 'Manzaralar', metin: 'Arka planını buradan seç. Her manzara günün saatine ve havaya göre değişir.' },
  { sekme: 'dualar', hedef: 'sekme-dualar', baslik: 'Dualar', metin: 'Günlük dualar ve hadislerdeki zikirler burada.' },
  { sekme: 'ayarlar', hedef: 'sekme-ayarlar', baslik: 'Bildirimler ve görünüm', metin: 'Vakit bildirimlerini buradan açabilir, yazıları ve renkleri kendine göre ayarlayabilirsin.' },
];

/** Kart, aydınlatılan yerin altına sığmıyorsa üstüne geçer; hiçbir zaman ekrandan taşmaz */
export function kartYeri(k: Kutu | null, kart: number, ekran: number, ust: number, alt: number) {
  const enAlt = ekran - alt - kart;
  if (!k) return Math.max(ust, Math.min(enAlt, ekran * 0.5));
  const altina = k.y + k.b + 14;
  return Math.max(ust, altina <= enAlt ? altina : Math.min(enAlt, k.y - 14 - kart));
}
