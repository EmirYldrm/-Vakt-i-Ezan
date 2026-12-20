# Hava sunucusu

Cloudflare Workers'ta çalışır. 5 dakikada bir en bayat 6 şehri MET Norway'den yeniler; 127 şehrin her biri 3 saatte bir sorulur (günde yaklaşık 1.000 istek, kullanıcı sayısından bağımsız). Telefon yalnızca şehir adı gönderir: `/v1/hava/istanbul`.

| Adres | Ne |
| --- | --- |
| `/v1/hava/<şehir>` | 48 saatlik tahmin |
| `/panel` | Kullanım oranı, son 14 gün, tahmini ücret, verinin tazeliği (parolalı) |
| `/gizlilik`, `/aydinlatma`, `/destek` | Mağazaların istediği sayfalar; ücretsizdir, sınıra sayılmaz |

## İlk kurulum

Komutlar `sunucu` klasöründe çalıştırılır. Parola ve anahtarlar yalnızca `wrangler secret put` ile girilir; hiçbir dosyaya yazılmaz.

1. `npx wrangler login`: tarayıcıda Cloudflare hesabına izin verilir.
2. `npm run yayinla`: adres ekrana yazılır (`https://vakt-i-ezan.<ad>.workers.dev`).
3. Adres iki yere yazılır: `wrangler.jsonc` içinde `ILETISIM_ADRESI` (sonuna `/destek` eklenerek) ve `src/hizmet/sunucu.ts` içinde `YAYIN_ADRESI`. Sonra yeniden `npm run yayinla`. Şehirler yaklaşık iki saatte dolar.
4. `npx wrangler secret put PANEL_SIFRESI`: en az 16 harfli, başka yerde kullanılmayan bir parola. Panel `/panel` adresinde açılır; kullanıcı adı kutusu boş kalabilir.
5. Kullanım oranı için Cloudflare panelinde API anahtarı oluşturulur, tek izni "Account Analytics: Read" olur. `npx wrangler secret put ANALIZ_ANAHTARI` ve `npx wrangler secret put HESAP_KIMLIGI` (hesap kimliği Cloudflare panelinde "Account ID").
6. Uyarılar Telegram'dan gelir. Telegram'da @BotFather'a `/newbot` yazılır, bota bir ad verilir; verilen anahtar `npx wrangler secret put TELEGRAM_ANAHTARI` ile girilir. Sonra tahmin edilemeyecek 16-64 harfli bir eşleşme kodu `npx wrangler secret put BILDIRIM_KONUSU` ile girilir ve aynı kod bota mesaj olarak yazılır. Bot 5 dakika içinde "Uyarılar açık" diye cevap verir. Kodu bilmeyen biri bota bağlanamaz.

Cloudflare hesabında iki adımlı doğrulama açık olmalıdır: hesabı ele geçiren, uygulamaya sahte hava gönderebilir.

## Uyarılar

Kullanım %70, %90 ve %100'e ulaşınca, veri 9 saat yenilenmeyince, kullanım sayısı bir gün okunamayınca ve MET Norway sürümü kapanacağını bildirince telefona haber gider. Her biri bir kez gönderilir.

## Sınır dolarsa

Ücretsiz paket günde 100.000 istek verir (yaklaşık 33.000 kullanıcı). Dolunca hava 03:00'e kadar yenilenmez; telefonlar elindeki 24 saatlik tahmini kullanır, vakitler etkilenmez. Sık oluyorsa Cloudflare'de ücretli pakete geçilir ve `PAKET` değeri `ucretli` yapılır; panel o zaman aylık 10 milyon isteği ve ücreti gösterir.

IP başına dakikada 120 istek sınırı MET verisini ve depoyu korur, ama reddedilen istek de günlük sayıya girer. Bunu Cloudflare'in kapısında durdurmak için kendi alan adı ve bir hız sınırı kuralı gerekir.

## Deneme

`.dev.vars` dosyasına `PANEL_SIFRESI` ve `ILETISIM_ADRESI` yazılır (depoya girmez), `npm run dene` ile açılır. Yenileme turu elle tetiklenir: `curl http://localhost:8787/cdn-cgi/local/scheduled`. Güvenlik testleri `testler/sunucu.test.ts` içindedir.
