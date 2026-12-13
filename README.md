# Vakt-i Ezan

iOS ve Android için, arka planı güneşin ve ayın gerçek durumuna göre yaşayan namaz vakti uygulaması (Expo SDK 58, TypeScript, Skia).

## Çalıştırma

| Amaç | Komut |
| --- | --- |
| Tarayıcıda önizleme | `npm run web` |
| Testler (Diyanet karşılaştırması dahil) | `npm test` |
| Tür denetimi | `npm run tip` |
| Telefona kurulabilir Android APK'sı | `npx eas-cli@latest build -p android --profile preview` |
| iPhone sürümü (Apple Developer hesabı gerekir) | `npx eas-cli@latest build -p ios --profile preview` |

Widget'lar yerel kod içerdiği için Expo Go'da ve tarayıcıda görünmez; derlenmiş sürüm gerekir.

Tarayıcıda belirli bir anı görmek için adrese `?an=2026-12-13T20:30:00%2B03:00` eklenir. `&centik=1` çentikli telefon boşluklarını taklit eder.

## Yapı

- `src/vakit/`: vakit, hicrî takvim ve kıble hesabı. İnternet kullanmaz.
- `src/pusula/`: kıble pusulası. Android'de yön ham ivmeölçer ve manyetik alan ölçümünden hesaplanır (`hesap.ts`), titreşim süzülür, gerçek kuzey düzeltmesi Dünya Manyetik Modeli'nden (WMM2025, 2029 sonuna kadar geçerli) gelir. Ölçülen alan yerinkine benzemiyorsa kullanıcı uyarılır. iPhone kendi pusulasını kullanır.
- `src/sahne/gokyuzu.ts`: bir andaki güneş, ay ve renk durumu. Vakitlerin renkleri buradaki tablodadır.
- `src/sahne/golgelendirici.ts`: sahnenin GPU kodu (rüzgâr, bulut, yıldız, ay evresi, ışıklar).
- `src/sahne/kare.ts`: sahnenin tek saati; her şey birlikte, en çok 30 kare/sn yenilenir (`usePathValue` ve `useClock` kullanma, sahneyi ekran hızında çizdirir). `kalite.ts`: çözünürlük ve hız kademeleri, otomatik hafifleme.
- `src/sahne/Canlilar.tsx`: ezan vaktinde havalanan kuşlar, kelebekler, taç yapraklar. `Egim.tsx`: telefonun eğimini derinlik kaymasına çevirir (tarayıcıda fare).
- `src/hizmet/DogaSesi.tsx`: rüzgâr ve geceleri cırcır böceği sesi.
- `src/hizmet/hava.ts`, `havaCevir.ts`: Open-Meteo'dan anlık hava (anahtarsız). Konum 10 km'ye yuvarlanır, kapalıyken istek atılmaz, çevrimdışı son ölçüm en çok 3 saat gösterilir.
- `src/hizmet/gorunum.ts`: kullanıcının kişiselleştirebildiği görünüm seçenekleri ve varsayılanları.
- `src/ekranlar/`, `src/bilesenler/`: arayüz. Manzara modu `Manzara.tsx`, canlı düzenleyici `GorunumPaneli.tsx`; hareketler `Uygulama.tsx` içinde.
- `modules/vakit-widget/`: Android widget'ı (Kotlin), tek hücre, uygulama ikonu boyunda. Yalnızca "Akşama 1:13" yazar; dakikada bir, telefonu uyandırmayan alarmla yenilenir. `widgets/VakitWidget.tsx`: iOS widget'ı.
- `assets/sahne/`: beş vakte ait manzara dokusu, bulut şeritleri, hareket haritası, kar ve sis örtüsü (`ortu.png`) ve en öndeki çiçek katmanı (`on.webp`). `assets/ses/`: doğa sesleri.
- `araclar/`: bu dokuları `tasarim/` klasöründeki çizimlerden üreten Python betikleri; numara sırasıyla, geçici bir klasör yolu verilerek çalıştırılır. 7, 8, 9 ve 10 yol istemez; 9 doğa seslerini sıfırdan üretir.

## Güvenlik ve gizlilik

- Hesap, reklam ve izleme yoktur. Uygulamanın kendi gönderdiği tek istek Open-Meteo'ya gider (konum 10 km'ye yuvarlı). Yer adını telefonun kendi konum servisi bulur; ona 100 m'ye yuvarlı konum verilir.
- Android'de yalnızca yaklaşık konum izni istenir. Kütüphanelerin eklediği gereksiz izinler `app.json` içindeki `blockedPermissions` ile çıkarılır; ayarlar ve konum bulut yedeğine girmez.
- Saklanan ayarlar açılışta denetlenir (`src/hizmet/ayarDenetimi.ts`). Yeni bir ayar eklenince buraya kuralı da yazılmalıdır, yoksa tür denetimi hata verir.
- `package.json` içindeki `overrides`, açığı bilinen iki dolaylı paketi (`minimatch`, `css-what`) düzeltilmiş sürüme çeker.

## Sahnenin katmanları

Arkadan öne: gök, güneş, ay ve yıldızlar → uzak bulutlar → yakın bulutlar → manzara → ezan ışıkları → iki sıra ön çiçek → uçuşanlar. Manzara tek dokudur; `harita.png` içindeki yakınlık değeri sayesinde dağ, cami ve çayır eğince ayrı hızlarda kayar. Böylece beş vakit için beşer ayrı katman belleğe yüklenmez.

## Yeni arka plan eklemek

Aynı kadrajdan `sabah`, `ogle`, `ikindi`, `aksam`, `gece` adlı, gökyüzü saydam 1530×1474 dokular ve bir `harita.png` (kırmızı: rüzgârda salınma, yeşil: gece ışıkları, mavi: yakınlık) yeterlidir.

## Yayından önce

- Open-Meteo'nun ücretsiz servisi yalnızca ticari olmayan kullanım içindir; reklam ya da abonelik eklenirse ücretli plan gerekir.
- Ayet meâlleri ve dua metinleri bir ilahiyatçıya kontrol ettirilmeli (`src/veri/`).
- `USE_EXACT_ALARM` izni Google Play'de gerekçe ister; vakit bildirimleri ve widget için kullanılır.
- 48° üstü enlemlerde imsak ve yatsı yaklaşık kuralla sınırlanır, Diyanet'in o bölgelere özel takvimiyle fark edebilir.
