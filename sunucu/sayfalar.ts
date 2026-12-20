/** Mağazaların istediği herkese açık sayfaları uygulamadaki metinlerden üretir. Çalıştırma: npx tsx sunucu/sayfalar.ts */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AYDINLATMA, GIZLILIK, SORUMLU, YASAL_TARIH, type YasalMetin } from '../src/veri/yasal';

const kacir = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const DESTEK: YasalMetin = {
  baslik: 'Destek',
  bolumler: [
    { b: 'İletişim', p: [SORUMLU.eposta ? `Soru, öneri ve hata bildirimleri için: ${SORUMLU.eposta}` : 'Soru ve önerilerini uygulamanın mağaza sayfasındaki geliştirici adresine yazabilirsin.'] },
    { b: 'Vakitler farklı görünüyorsa', p: ['Ayarlar’da konumunu ve hesaplama yöntemini kontrol et. Birkaç dakikalık farkı Dakika düzeltmesi bölümünden eşitleyebilirsin.'] },
    { b: 'Bildirim gelmiyorsa', p: ['Ayarlar’daki Bildirimler bölümünden vakti aç. Android’de “Tam vaktinde çalışsın” satırı görünüyorsa ona dokunup izin ver. Telefonunun pil tasarrufu uygulamayı kısıtlıyorsa Vakt-i Ezan’ı kısıtlamadan çıkar.'] },
    { b: 'Hava durumu', p: ['Veri MET Norway’den gelir ve bir tahmindir. En yakın büyük şehrin havası gösterilir; yüksek ya da uzak ilçelerde fark olabilir.'] },
  ],
};
const STIL = 'body{margin:0;background:#faf6ee;color:#1d211f;font:17px/1.65 system-ui,sans-serif}main{max-width:660px;margin:auto;padding:32px 20px 64px}h1{font-size:28px;line-height:1.25;margin:0 0 4px}h2{font-size:19px;margin:30px 0 6px}p{margin:0 0 12px}a{color:#96451c}nav a{margin-right:16px}small{color:#5a5f5a}@media(prefers-color-scheme:dark){body{background:#0f1a30;color:#f3efe4}a{color:#ffd795}small{color:#b9c2d4}}';
const sayfa = (m: YasalMetin, tarih: boolean) => `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${kacir(m.baslik)} | Vakt-i Ezan</title><link rel="stylesheet" href="/stil.css"></head><body><main>
<h1>${kacir(m.baslik)}</h1><p><small>Vakt-i Ezan${tarih ? `, son güncelleme ${YASAL_TARIH}` : ''}</small></p>
${m.bolumler.map(({ b, p }) => `<h2>${kacir(b)}</h2>\n${p.map((x) => `<p>${kacir(x)}</p>`).join('\n')}`).join('\n')}
<nav><p><a href="/gizlilik">Gizlilik Politikası</a><a href="/aydinlatma">KVKK Aydınlatma Metni</a><a href="/destek">Destek</a></p></nav>
</main></body></html>
`;
export const SAYFALAR: Record<string, string> = {
  'gizlilik.html': sayfa(GIZLILIK, true), 'aydinlatma.html': sayfa(AYDINLATMA, true), 'destek.html': sayfa(DESTEK, false), 'index.html': sayfa(DESTEK, false), 'stil.css': `${STIL}\n`,
  _headers: `/*
  Content-Security-Policy: default-src 'none'; style-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Strict-Transport-Security: max-age=31536000
`,
};
const buradan = fileURLToPath(import.meta.url);
if (path.resolve(process.argv[1] ?? '') === buradan) {
  const yer = path.join(path.dirname(buradan), 'public');
  fs.mkdirSync(yer, { recursive: true });
  for (const [f, m] of Object.entries(SAYFALAR)) fs.writeFileSync(path.join(yer, f), m);
  console.log(`${Object.keys(SAYFALAR).length} dosya yazıldı`);
}
