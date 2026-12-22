# Mağazaya hazırlık

Kurallar 20 Aralık 2026'da Google ve Apple'ın resmî sayfalarından okundu. Göndermeden önce `npm run yayin` eksikleri söyler.

## Senin yapacakların

- [ ] `src/veri/yasal.ts` içinde veri sorumlusunun adı ve uygulamaya özel bir e-posta. Metinleri bir hukukçuya okut; özellikle Cloudflare üzerinden yurt dışına aktarım bölümünü.
- [ ] `sunucu/README.md` içindeki kurulum, sonra `npm run yayin`.
- [ ] Manzara görsellerinin ticari kullanım hakkı.
- [ ] Ayet meâlleri ve duaların bir ilahiyatçı tarafından kontrolü. Apple, dinî metinlerin yanlış aktarılmasını ret sebebi sayar (kural 1.1.5).
- [ ] Yeni sürümün gerçek Android telefonda ve iPhone'da denenmesi.
- [ ] Ekran görüntüleri (gerçek telefondan) ve Google Play için 1024×500 tanıtım görseli.

## Google Play

**Test süresi.** Geliştirici hesabı kişisel ve 13 Kasım 2023'ten sonra açıldıysa, yayın izni için kapalı testte **en az 12 kişi, en az 14 gün kesintisiz** kayıtlı kalmalı. Ayrılıp dönen kişinin süresi baştan başlar; bu yüzden 15-20 kişiyle başla. Dahili test bu süreye sayılmaz. Sonra yayın başvurusunda test, uygulama ve hazırlık soruları cevaplanır; inceleme genelde 7 gün ya da daha kısa sürer.

Test edenlere sorulacaklar (cevapları başvuruda kullanılır):

1. Vakitler bulunduğun yerin imsakiyesiyle aynı mı?
2. Bildirim tam vaktinde geldi mi? Telefonun markası ne?
3. Kıble yönü doğru muydu?
4. Manzara akıcı mı, telefon ısındı mı?
5. Widget doğru ilerliyor mu?
6. İlk açılıştaki tanıtım anlaşılır mıydı?
7. Neyi değiştirmek isterdin?

| Konu | Durum |
| --- | --- |
| Hedef Android sürümü | API 36 (Android 16); 31 Ağustos 2026'dan beri yeni uygulama ve güncellemelerde istenen en düşük sürüm. API 37 için duyurulmuş tarih yok (22 Aralık 2026'da bakıldı) |
| 16 KB bellek sayfası | 1 Şubat 2027'den sonra uymayan güncelleme yayınlanamaz. 671f7f9 derlemesindeki 26 arm64 kitaplığının hepsi uyumlu |
| Android 16 büyük ekran | Tablette dikey kilit yok sayılır; ekranlar 1280×800 yatayda web önizlemesinde denendi |
| Konum | Yalnızca yaklaşık ve uygulama açıkken. Arka plan konumu ve kesin konum kapalı, ek beyan gerekmez |
| Tam vaktinde alarm | `SCHEDULE_EXACT_ALARM`, kullanıcı izniyle. `USE_EXACT_ALARM` yalnızca alarm ve takvim uygulamalarına açık olduğu için kaldırıldı |
| Gizlilik politikası | Uygulamada ve `/gizlilik` adresinde. Play Console'da adresi gir |
| Reklam | "Reklam içermez". Reklam eklenince bu beyan, veri güvenliği formu ve gizlilik metinleri değişir |

**Veri güvenliği formu**

- Veri topluyor ya da paylaşıyor mu? Evet.
- Yaklaşık konum: toplanıyor, paylaşılmıyor. **Geçici işleniyor** (şehir adı cevap verilir verilmez unutulur). İsteğe bağlı (hava kapatılabilir). Amaç: uygulama işlevi.
- Aktarımda şifreli mi? Evet. Hesap oluşturma: yok.
- Başka hiçbir tür işaretlenmez.

## App Store

- TestFlight: en çok 100 iç ve 10.000 dış test kullanıcısı; bir sürüm 90 gün denenebilir. Dış test için ilk sürüm Apple'ın beta incelemesinden geçer.
- Uygulama gizliliği: **Veri toplanmıyor**. Apple, isteği yanıtladıktan sonra saklanmayan veriyi "toplanan" saymaz.
- Gizlilik politikası adresi `/gizlilik`, destek adresi `/destek`.
- Gerekçeli API beyanları `app.json` içindeki `privacyManifests` bölümünde.
- İnceleme notu: "Uygulamada hesap yoktur. Konum izni verilmezse 'Şehrimi kendim seçeyim' ile devam edilir. Vakitler ve kıble cihazda hesaplanır."

## Mağaza metni

**Ad** (30 harf sınırı): Vakt-i Ezan: Namaz Vakitleri

**Kısa açıklama** (80 harf sınırı): Gerçek gökyüzüyle yaşayan manzaralar, namaz vakitleri ve kıble. Reklamsız.

**Açıklama**

Vakt-i Ezan, namaz vakitlerini bulunduğun yerin gökyüzüyle birlikte gösterir. Güneş gerçekten doğduğunda ekranında da doğar, akşam olunca kandiller yanar, yağmur yağarsa manzaraya da yağar.

• Vakitler telefonunda hesaplanır, internetsiz çalışır
• Sıradaki vakte kalan süre ve 30 günlük tablo
• İstersen vaktinde, istersen 10 ya da 30 dakika önce bildirim
• Kıble pusulası
• Ana ekran widget'ı
• Mescid-i Haram, Mescid-i Nebevî, Kubbetü's-Sahra, Ayasofya ve daha fazlası: 11 canlı manzara
• Namaz duaları ve günlük dualar, okunuşu ve anlamıyla

Üyelik, reklam ve izleme yoktur. Konumun hava sunucumuza gönderilmez.

Vakitler hesaba dayanır; resmî takvimle arada dakika farkı olabilir. Ayarlar'dan eşitleyebilirsin.

Hava verisi: MET Norway.
