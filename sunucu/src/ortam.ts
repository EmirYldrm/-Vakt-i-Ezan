export type Depo = { get(k: string, o?: { cacheTtl?: number }): Promise<string | null>; put(k: string, v: string): Promise<void> };
export type Sinir = { limit(o: { key: string }): Promise<{ success: boolean }> };
export type Ortam = {
  DEPO: Depo;
  ISTEK_SINIRI: Sinir;
  PANEL_SINIRI: Sinir;
  PAKET?: string;
  ILETISIM_ADRESI?: string;
  /** Gizli değerler: `wrangler secret put <AD>`. Hiçbiri koda ya da depoya yazılmaz */
  PANEL_SIFRESI?: string;
  ANALIZ_ANAHTARI?: string;
  HESAP_KIMLIGI?: string;
  /** Telegram botunun anahtarı (@BotFather verir) */
  TELEGRAM_ANAHTARI?: string;
  /** Bota yazılacak gizli eşleşme kodu */
  BILDIRIM_KONUSU?: string;
  /** Yalnızca bilgisayardaki denemede (.dev.vars) */
  DENEME_MET?: string;
  DENEME_WEB?: string;
};

/** Saat başına bir satır: [saat (1970'ten beri), °C, bulut %, rüzgâr km/sa, hava kodu (WMO)] */
export type Satir = [number, number, number, number, number];
export type SehirKaydi = { an: number; s: Satir[]; degisim?: string; bitis?: number };
export type Grup = Record<string, SehirKaydi>;
export type GunSayaci = { istek: number; hata: number };

/** Sunucunun tek ortak kaydı. Kullanıcıya ait hiçbir bilgi içermez */
export type Durum = {
  /** Grupların son deneme ve son tam başarı anı */
  denendi: number[];
  tamam: number[];
  met: Record<string, GunSayaci>;
  kullanim: Record<string, GunSayaci>;
  olcum: number;
  olcumHatasi: string;
  /** MET "yavaşla" ya da "yasak" derse bu ana dek hiç istek atılmaz */
  bekle: number;
  sonHata: string;
  eskiSurum: boolean;
  haber: Record<string, number>;
  /** Telefona son uyarı neden gidemedi; boşsa sorun yok */
  haberHatasi?: string;
  /** Uyarıların gideceği Telegram sohbeti (eşleşmeden sonra) */
  telegram?: number;
};
export const BOS: Durum = { denendi: [], tamam: [], met: {}, kullanim: {}, olcum: 0, olcumHatasi: '', bekle: 0, sonHata: '', eskiSurum: false, haber: {} };

export const DAKIKA = 60_000, SAAT = 3_600_000, GUN = 86_400_000;
export const gun = (an: number) => new Date(an).toISOString().slice(0, 10);
export const sonGunler = <T>(k: Record<string, T>, an: number, adet: number) => Object.fromEntries(Object.entries(k).filter(([g]) => g > gun(an - adet * GUN)));

export async function durumOku(o: Ortam): Promise<Durum> {
  // Şablon kopyalanır: aynı süreçteki turlar birbirinin dizilerini değiştirmesin
  const bos = structuredClone(BOS);
  try { return { ...bos, ...JSON.parse((await o.DEPO.get('durum')) ?? '{}') }; } catch { return bos; }
}
