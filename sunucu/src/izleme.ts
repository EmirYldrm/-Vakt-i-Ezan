import { DAKIKA, gun, GUN, SAAT, sonGunler, type Durum, type Ortam } from './ortam';

/** Cloudflare Workers'ın Aralık 2026 fiyatları; değişirse yalnızca burası güncellenir */
export const FIYAT = { ucretsizGun: 100_000, ucretliAy: 10_000_000, taban: 5, milyonBasi: 0.3 };
/** Bir kullanıcı uygulamayı gün içinde açtıkça ortalama bu kadar sorar (en sık 3 saatte bir) */
export const KISI_ISTEK = 3;
/** Sunucunun havayı yenilemek için günde kendi çalışması (5 dakikada bir); Cloudflare bunları da sayar, kullanıcı değildir */
export const KENDI_ISTEK = 288;

export function ozet(o: Ortam, d: Durum, an: number) {
  const ucretli = o.PAKET === 'ucretli';
  const bugun = d.kullanim[gun(an)]?.istek ?? 0;
  const dun = d.kullanim[gun(an - GUN)]?.istek ?? 0;
  const buAy = Object.entries(d.kullanim).filter(([g]) => g.startsWith(gun(an).slice(0, 7))).reduce((t, [, v]) => t + v.istek, 0);
  const kullanilan = ucretli ? buAy : bugun, sinir = ucretli ? FIYAT.ucretliAy : FIYAT.ucretsizGun;
  const oran = (100 * kullanilan) / sinir;
  return {
    ucretli, bugun, dun, buAy, kullanilan, sinir, oran,
    ucret: ucretli ? FIYAT.taban + Math.max(0, Math.ceil((buAy - FIYAT.ucretliAy) / 1e6)) * FIYAT.milyonBasi : 0,
    kisi: Math.round(Math.max(0, dun - KENDI_ISTEK) / KISI_ISTEK),
    hal: oran >= 90 ? 'dolmak üzere' as const : oran >= 70 ? 'yaklaşıyor' as const : 'rahat' as const,
    olculdu: d.olcum > an - 2 * SAAT,
  };
}

const SORGU = 'query($h:string,$b:string,$s:string){viewer{accounts(filter:{accountTag:$h}){workersInvocationsAdaptive(limit:1000,filter:{datetime_geq:$b,datetime_leq:$s}){sum{requests errors}dimensions{date}}}}}';
type Analiz = { data?: { viewer?: { accounts?: { workersInvocationsAdaptive?: { sum: { requests: number; errors: number }; dimensions: { date: string } }[] }[] } } };

/** Kullanım sayısı Cloudflare'in kendi sayacından okunur; kullanıcı başına kayıt tutmak gerekmez */
export async function kullanimOku(o: Ortam, d: Durum, an: number): Promise<void> {
  if (!o.ANALIZ_ANAHTARI || !o.HESAP_KIMLIGI) { d.olcumHatasi = 'ANALIZ_ANAHTARI ve HESAP_KIMLIGI girilmemiş'; return; }
  try {
    const y = await fetch('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${o.ANALIZ_ANAHTARI}`, 'Content-Type': 'application/json' },
      // Sınır bütün hesap için olduğundan yalnız bu sunucuya değil hesabın tamamına bakılır
      body: JSON.stringify({ query: SORGU, variables: { h: o.HESAP_KIMLIGI, b: `${gun(an - 30 * GUN)}T00:00:00Z`, s: new Date(an).toISOString() } }),
    });
    const j = (await y.json().catch(() => ({}))) as Analiz & { errors?: { message?: string }[] };
    // Cloudflare'in kendi açıklaması anahtarı içermez; panelde sebebi göstermek için saklanır
    if (!y.ok || j.errors?.length) throw new Error(`Cloudflare ${y.status}: ${String(j.errors?.[0]?.message ?? '')}`);
    const satirlar = j.data?.viewer?.accounts?.[0]?.workersInvocationsAdaptive;
    if (!Array.isArray(satirlar)) throw new Error('kullanım bilgisi okunamadı; anahtarın izni "Account Analytics: Read" olmalı');
    const k: Durum['kullanim'] = {};
    for (const s of satirlar) {
      const g = (k[String(s.dimensions.date).slice(0, 10)] ??= { istek: 0, hata: 0 });
      g.istek += Number(s.sum.requests) || 0; g.hata += Number(s.sum.errors) || 0;
    }
    d.kullanim = sonGunler({ ...d.kullanim, ...k }, an, 31);
    d.olcum = an; d.olcumHatasi = '';
  } catch (e) { d.olcumHatasi = (e instanceof Error ? e.message : 'bilinmeyen').slice(0, 160); }
}

const tr = (n: number) => Math.round(n).toLocaleString('tr-TR');
type Uyari = { k: string; baslik: string; metin: string; acil: boolean };
/** Telefona gidecek uyarılar; aynı anahtar (k) bir kez gönderilir */
export function uyarilar(o: Ortam, d: Durum, an: number, grupSayisi: number): Uyari[] {
  const u = ozet(o, d, an), donem = u.ucretli ? gun(an).slice(0, 7) : gun(an), l: Uyari[] = [];
  const esik = [100, 90, 70].find((e) => u.oran >= e);
  if (esik) l.push({
    k: `sinir-${esik}:${donem}`, acil: esik >= 90,
    baslik: esik === 100 ? 'Hava sunucusu sınırı doldu' : `Hava sunucusu %${esik} doldu`,
    metin: u.ucretli
      ? `Bu ay ${tr(u.kullanilan)} istek oldu; pakete dahil olan ${tr(u.sinir)}. Tahmini ücret ${u.ucret.toFixed(2)} $.`
      : `Bugün ${tr(u.kullanilan)} istek oldu; günlük sınır ${tr(u.sinir)}. Dolarsa hava gece 03:00'e kadar yenilenmez, namaz vakitleri etkilenmez. Sık oluyorsa 5 $'lık pakete geç.`,
  });
  const bayat = Array.from({ length: grupSayisi }, (_, i) => d.tamam[i] ?? 0).filter((t) => an - t > 9 * SAAT).length;
  const ilkDeneme = Math.min(...d.denendi.filter(Boolean), an);
  if (bayat && (ilkDeneme < an - 9 * SAAT || Math.max(0, ...d.tamam.filter(Boolean)) < an - 9 * SAAT) && d.denendi.some(Boolean))
    l.push({ k: `bayat:${gun(an)}`, acil: true, baslik: 'Bazı şehirlerin havası yenilenmiyor', metin: `${bayat} / ${grupSayisi} grup 9 saattir eski. Son hata: ${d.sonHata || 'yok'}` });
  if (d.eskiSurum) l.push({ k: `surum:${gun(an).slice(0, 7)}`, acil: false, baslik: 'MET Norway servisi değişiyor', metin: 'Kullandığımız sürüm yakında kapanacak. Sunucu kodunun güncellenmesi gerekiyor.' });
  if (o.ANALIZ_ANAHTARI && d.olcum && an - d.olcum > GUN) l.push({ k: `olcum:${gun(an)}`, acil: false, baslik: 'Kullanım sayısı okunamıyor', metin: d.olcumHatasi });
  return l;
}

/** Kurulumun çalıştığını göstermek için yalnızca bir kez gönderilir */
const KURULDU: Uyari = { k: 'kuruldu', acil: false, baslik: 'Uyarılar açık', metin: "Hava sunucusu günlük sınırın %70, %90 ve %100'üne ulaşınca buradan haber verir." };
const TELEGRAM = 'https://api.telegram.org/bot';
type Guncelleme = { update_id: number; message?: { text?: string; chat?: { id?: number; type?: string } } };
/**
 * Bot, yalnızca BILDIRIM_KONUSU'nu (gizli eşleşme kodu) ona yazan kişiye bağlanır.
 * Botu bulan başkası kodu bilmediği için uyarıları alamaz.
 */
async function telegramBagla(o: Ortam, d: Durum): Promise<void> {
  const y = await fetch(`${TELEGRAM}${o.TELEGRAM_ANAHTARI}/getUpdates?timeout=0&allowed_updates=%5B%22message%22%5D`, { redirect: 'manual', signal: AbortSignal.timeout(8000) });
  if (!y.ok) throw new Error(`Telegram ${y.status}`);
  const l = ((await y.json()) as { result?: Guncelleme[] }).result ?? [];
  const m = l.find((u) => u.message?.chat?.type === 'private' && u.message.text?.trim() === o.BILDIRIM_KONUSU && Number.isSafeInteger(u.message.chat.id));
  if (m) d.telegram = m.message!.chat!.id;
  // Okunan mesajlar Telegram'dan silinir; kod sohbette kalmaz
  const son = Math.max(0, ...l.map((u) => u.update_id));
  if (son) await fetch(`${TELEGRAM}${o.TELEGRAM_ANAHTARI}/getUpdates?timeout=0&offset=${son + 1}`, { redirect: 'manual', signal: AbortSignal.timeout(8000) });
}

/** Uyarı, Telegram botundan telefona gelir. Mesajda kullanıcı bilgisi yoktur */
export async function haberVer(o: Ortam, d: Durum, an: number, grupSayisi: number): Promise<void> {
  if (!/^\d{5,15}:[A-Za-z0-9_-]{30,50}$/.test(o.TELEGRAM_ANAHTARI ?? '')) { d.haberHatasi = o.TELEGRAM_ANAHTARI ? 'TELEGRAM_ANAHTARI hatalı' : 'TELEGRAM_ANAHTARI girilmemiş'; return; }
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(o.BILDIRIM_KONUSU ?? '')) { d.haberHatasi = 'BILDIRIM_KONUSU 16-64 harf, rakam, - ya da _ olmalı'; return; }
  try {
    if (!d.telegram) await telegramBagla(o, d);
    if (!d.telegram) { d.haberHatasi = "Telegram'da bota eşleşme kodunu (BILDIRIM_KONUSU) yaz"; return; }
    d.haberHatasi = '';
    for (const { k, baslik, metin, acil } of [KURULDU, ...uyarilar(o, d, an, grupSayisi)]) {
      if (d.haber[k]) continue;
      const y = await fetch(`${TELEGRAM}${o.TELEGRAM_ANAHTARI}/sendMessage`, {
        method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: d.telegram, text: `${baslik}\n\n${metin}`, disable_notification: !acil, link_preview_options: { is_disabled: true } }),
      });
      if (y.ok) d.haber[k] = an;
      else { d.haberHatasi = `Telegram ${y.status}`; if (y.status === 403) d.telegram = undefined; break; }  // 403: bot engellendi, yeniden eşleşmeli
    }
  } catch (e) { d.haberHatasi = `Telegram: ${e instanceof Error ? e.message.slice(0, 100) : 'cevap yok'}`; }  // bir sonraki turda yeniden denenir
  d.haber = Object.fromEntries(Object.entries(d.haber).filter(([k, t]) => k === KURULDU.k || an - t < 40 * GUN));
}
export const dakikaOnce = (an: number, t: number) => {
  const dk = Math.round((an - t) / DAKIKA);
  return dk < 1 ? 'şimdi' : dk < 60 ? `${dk} dk önce` : `${Math.round(dk / 60)} saat önce`;
};
