import { dakikaOnce, ozet } from './izleme';
import { GRUP_SAYISI, KIMLIKLER, YENILE } from './met';
import { gun, GUN, SAAT, type Durum, type Ortam } from './ortam';

const tr = (n: number) => Math.round(n).toLocaleString('tr-TR');
const kacir = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const RENK = { rahat: '#7fb58a', 'yaklaşıyor': '#f0cf92', 'dolmak üzere': '#ef8f7a' };

const STIL = `:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0f1a30;color:#f3efe4;font:16px/1.5 system-ui,sans-serif}
main{max-width:640px;margin:auto;padding:24px 18px 48px}h1{font-size:22px;margin:0 0 2px}h2{font-size:17px;margin:28px 0 8px}p{margin:0 0 10px}.s{color:#b9c2d4;font-size:14px}
.b{font-size:44px;font-weight:700;line-height:1.1;margin:18px 0 2px}svg{display:block;width:100%;height:auto;margin:10px 0}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}td{padding:9px 0;border-top:1px solid #26355a}td:last-child{text-align:right}
.u{border:1px solid #7a6238;background:#2a2a35;border-radius:12px;padding:12px 14px;margin:14px 0}code{word-break:break-word}`;

export function panelSayfasi(o: Ortam, d: Durum, an: number, nonce: string): string {
  const u = ozet(o, d, an);
  const gunler = Array.from({ length: 14 }, (_, i) => gun(an - (13 - i) * GUN));
  const enCok = Math.max(1, ...gunler.map((g) => d.kullanim[g]?.istek ?? 0));
  const taze = Array.from({ length: GRUP_SAYISI }, (_, i) => d.tamam[i] ?? 0).filter((t) => an - t < YENILE + SAAT).length;
  const sehir = taze === GRUP_SAYISI ? `${KIMLIKLER.length}` : `yaklaşık ${tr((taze / GRUP_SAYISI) * KIMLIKLER.length)}`;
  const met = d.met[gun(an)] ?? { istek: 0, hata: 0 };
  const oneri = !u.olculdu ? '' : u.hal === 'rahat' ? 'Yapman gereken bir şey yok.'
    : u.ucretli ? 'Pakete dahil istekler azalıyor. Aşan her milyon istek yaklaşık 0,30 $ ekler.'
    : 'Sınıra yaklaşıyorsun. Bu birkaç gün üst üste olursa Cloudflare’de 5 $’lık pakete geç.';
  const eksikler = [
    !o.ANALIZ_ANAHTARI || !o.HESAP_KIMLIGI ? 'Kullanım oranı için ANALIZ_ANAHTARI ve HESAP_KIMLIGI' : '',
    !o.TELEGRAM_ANAHTARI || !o.BILDIRIM_KONUSU ? 'Telefona uyarı için TELEGRAM_ANAHTARI ve BILDIRIM_KONUSU' : '', !o.ILETISIM_ADRESI ? 'MET Norway için ILETISIM_ADRESI' : '',
  ].filter(Boolean);
  const satir = (a: string, b: string) => `<tr><td>${a}</td><td>${b}</td></tr>`;
  const cubuk = (g: string, i: number) => {
    const n = d.kullanim[g]?.istek ?? 0, b = Math.max(n ? 2 : 0, (n / enCok) * 110);
    return `<rect x="${i * 43 + 4}" y="${(124 - b).toFixed(1)}" width="30" height="${b.toFixed(1)}" rx="3" fill="${i === 13 ? '#f0cf92' : '#6f8fc4'}"><title>${g}: ${tr(n)} istek</title></rect>`
      + `<text x="${i * 43 + 19}" y="143" font-size="14" text-anchor="middle" fill="#b9c2d4">${+g.slice(8)}</text>`;
  };
  const dolu = Math.max(u.kullanilan ? 18 : 0, Math.min(600, u.oran * 6)).toFixed(0);
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="300">
<title>Hava sunucusu</title><style nonce="${nonce}">${STIL}</style></head><body><main>
<h1>Hava sunucusu</h1><p class="s">${u.ucretli ? 'Ücretli paket, aylık sınır' : 'Ücretsiz paket, günlük sınır'}. Ölçüm: ${d.olcum ? dakikaOnce(an, d.olcum) : 'henüz yok'}</p>
${eksikler.length ? `<div class="u"><b>Kurulumda eksik var</b><br>${eksikler.map(kacir).join('<br>')}</div>` : ''}
${d.olcum ? `<p class="b">%${u.oran < 10 ? u.oran.toFixed(1).replace('.', ',') : tr(u.oran)}</p>
<p>${u.ucretli ? 'Bu ay' : 'Bugün'} ${tr(u.kullanilan)} / ${tr(u.sinir)} istek. Durum: <b>${u.hal}</b></p>
<svg viewBox="0 0 600 18" role="img" aria-label="Kullanım oranı yüzde ${tr(u.oran)}"><rect width="600" height="18" rx="9" fill="#26355a"/><rect width="${dolu}" height="18" rx="9" fill="${RENK[u.hal]}"/></svg>
<p>${oneri}</p>` : `<p class="b">–</p><p>Kullanım henüz ölçülmedi. ${kacir(d.olcumHatasi)}</p>`}
${d.haberHatasi ? `<div class="u">Telefona uyarı gidemiyor: ${kacir(d.haberHatasi)}</div>` : ''}
${d.olcum && !u.olculdu ? `<div class="u">Ölçüm eskidi, oran güncel olmayabilir. ${kacir(d.olcumHatasi)}</div>` : ''}
<h2>Son 14 gün</h2><svg viewBox="0 0 600 150" role="img" aria-label="Günlük istek sayıları">${gunler.map(cubuk).join('')}</svg>
<table>${satir('Dün', `${tr(u.dun)} istek`)}${satir('Dünkü kullanıcı (kaba tahmin)', tr(u.kisi))}${satir('Bu ay', `${tr(u.buAy)} istek`)}${satir('Bu ayın ücreti (tahmini)', `${u.ucret.toFixed(2).replace('.', ',')} $`)}${satir('Bugünkü hata', tr(d.kullanim[gun(an)]?.hata ?? 0))}</table>
<h2>Hava verisi</h2>
<table>${satir('Güncel şehir', `${sehir} / ${KIMLIKLER.length}`)}${satir('MET Norway’e bugün', `${tr(met.istek)} istek`)}${satir('Başarısız olan', tr(met.hata))}${d.bekle > an ? satir('MET’e ara verildi', `${new Date(d.bekle).toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' })}’e kadar`) : ''}</table>
${d.sonHata ? `<p class="s">Son hata: <code>${kacir(d.sonHata)}</code></p>` : ''}
<p class="s">Günler UTC’ye göredir; günlük sınır Türkiye’de 03:00’te yenilenir. Kullanıcı sayısı, kişi başına günde 3 istek varsayılarak bulunur. Sayfa 5 dakikada bir kendini yeniler.</p>
</main></body></html>`;
}
