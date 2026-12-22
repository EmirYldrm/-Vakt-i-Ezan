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

Tarayıcıda belirli bir anı görmek için adrese `?an=2026-12-13T20:30:00%2B03:00` eklenir. `&centik=1` çentikli telefon boşluklarını taklit eder, `&manzara=ortakoy` arka planı seçer.

## Yapı

- `src/vakit/`: vakit, hicrî takvim ve kıble hesabı. İnternet kullanmaz.
- `src/pusula/`: kıble pusulası. Android'de yön ham ivmeölçer ve manyetik alan ölçümünden hesaplanır (`hesap.ts`), titreşim süzülür, gerçek kuzey düzeltmesi Dünya Manyetik Modeli'nden (WMM2025, 2029 sonuna kadar geçerli) gelir. Ölçülen alan yerinkine benzemiyorsa kullanıcı uyarılır. iPhone kendi pusulasını kullanır.
- `src/sahne/gokyuzu.ts`: bir andaki güneş, ay ve renk durumu. Vakitlerin renkleri buradaki tablodadır.
- `src/sahne/golgelendirici.ts`: sahnenin GPU kodu (rüzgâr, bulut, yıldız, ay evresi, ışıklar, su, duman). Kod her manzara için ayrı üretilir; manzarada olmayan öğe hesaplanmaz.
- `src/sahne/manzaralar.ts`: arka plan kütüphanesi: ad, yerleşim, su, duman, yürüyen insanlar, tavaf, balon, vapur, fıskiye ve kuşlar. `manzaraDosyalari.ts`: görselleri. `Figurler.tsx`: bunları çizen katman. `ton.ts`: tek dokunun beş vakte uyarlanan rengi. Yalnızca seçili manzara belleğe alınır.
- `src/sahne/kare.ts`: sahnenin tek saati; her şey birlikte, en çok 30 kare/sn yenilenir (`usePathValue` ve `useClock` kullanma, sahneyi ekran hızında çizdirir). `kalite.ts`: çözünürlük ve hız kademeleri, otomatik hafifleme.
- `src/sahne/Canlilar.tsx`: ezan vaktinde havalanan kuşlar, taç yapraklar. `Egim.tsx`: telefonun eğimini derinlik kaymasına çevirir (tarayıcıda fare).
- `src/hizmet/DogaSesi.tsx`: rüzgâr ve geceleri cırcır böceği sesi.
- `src/hizmet/hava.ts`, `havaCevir.ts`: kendi hava sunucumuzdan en yakın şehrin 48 saatlik tahmini (kaynak MET Norway). En yakın şehri telefon bulur, koordinat gönderilmez. 3 saatte bir, yalnızca uygulama açıkken sorulur; tahmin 24 saat internetsiz de ilerler.
- `sunucu/`: Cloudflare'deki hava sunucusu, kullanım paneli ve gizlilik sayfaları. Kurulumu `sunucu/README.md` içinde.
- `src/veri/yasal.ts`: gizlilik politikası ve KVKK aydınlatma metni; hem uygulama hem web sayfaları buradan üretilir.
- `src/bilesenler/Gezgin.tsx`, `gezginAdimlari.ts`: ilk açılış tanıtımı. Yeni bir yeri göstermek için ona `useHedef('ad')` verilir ve adımlara eklenir.
- `src/hizmet/gorunum.ts`: kullanıcının kişiselleştirebildiği görünüm seçenekleri ve varsayılanları.
- `src/ekranlar/`, `src/bilesenler/`: arayüz. Arka plan kütüphanesi `Manzaralar.tsx`, manzara modu `Manzara.tsx`, canlı düzenleyici `GorunumPaneli.tsx`; hareketler `Uygulama.tsx` içinde.
- `modules/vakit-widget/`: Android widget'ı (Kotlin), tek hücre, uygulama ikonu boyunda. Yalnızca "Akşama 1:13" yazar; dakikada bir, telefonu uyandırmayan alarmla yenilenir. `widgets/VakitWidget.tsx`: iOS widget'ı.
- `assets/manzara/`: kütüphanedeki manzaralar (doku, haritalar, figürler, kapak). `assets/sahne/`: varsayılan köyün beş vakte ait manzara dokusu, bulut şeritleri, hareket haritası, kar ve sis örtüsü (`ortu.png`) ve en öndeki çiçek katmanı (`on.webp`). `assets/ses/`: doğa sesleri.
- `araclar/`: bu dokuları `tasarim/` klasöründeki çizimlerden üreten Python betikleri; numara sırasıyla, geçici bir klasör yolu verilerek çalıştırılır. 7, 8, 9 ve 10 yol istemez; 9 doğa seslerini sıfırdan üretir.

## Güvenlik ve gizlilik

- Hesap, reklam ve izleme yoktur. Uygulamanın kendi attığı tek istek hava sunucumuza gider ve yalnızca şehir adı taşır. Yer adını telefonun kendi konum servisi bulur; ona 100 m'ye yuvarlı konum verilir.
- Android'de yalnızca yaklaşık konum izni istenir. Kütüphanelerin eklediği gereksiz izinler `app.json` içindeki `blockedPermissions` ile çıkarılır; ayarlar ve konum bulut yedeğine girmez.
- Saklanan ayarlar açılışta denetlenir (`src/hizmet/ayarDenetimi.ts`). Yeni bir ayar eklenince buraya kuralı da yazılmalıdır, yoksa tür denetimi hata verir.
- `package.json` içindeki `overrides`, açığı bilinen iki dolaylı paketi (`minimatch`, `css-what`) düzeltilmiş sürüme çeker.

## Sahnenin katmanları

Arkadan öne: gök, güneş, ay ve yıldızlar → uzak bulutlar → yakın bulutlar → manzara → ezan ışıkları → iki sıra ön çiçek → uçuşanlar. Manzara tek dokudur; `harita.png` içindeki yakınlık değeri sayesinde dağ, cami ve çayır eğince ayrı hızlarda kayar. Böylece beş vakit için beşer ayrı katman belleğe yüklenmez.

## Yeni arka plan eklemek

1. Özgün görsel (9:16) `ARKAPLANLAR/` klasörüne konur. Bu klasör depoya gönderilmez.
2. `araclar/11_manzara_maskesi.py` gökyüzünü ayırır: `IC` yapının içinden, `DIS` gökten geçen çizgilerdir. Çıktı gözle denetlenir.
3. `araclar/14_gece_isiklari.py` içine gece yanacak pencereler, lambalar ve projektörle aydınlanan yüzeyler elle işaretlenir; tek başına da çalışır.
   `araclar/12_manzara_hazirla.py` haritaları çıkarır ve sonunda onu çağırır: ağaçlar, su, havada donmuş çizili kuşların silinmesi, hareket edecek figürlerin kesilmesi.
4. `manzaralar.ts` ve `manzaraDosyalari.ts` dosyalarına birer kayıt eklenir. `npm test` dosyaları, gölgelendiriciyi ve ekran ölçülerini denetler.
5. `npx tsx araclar/sahne_hizi.ts` çizim yükünü varsayılan manzarayla karşılaştırır.

### Yaşayan Mahalle

`kasaba` manzarasındaki herkes günlük hayatını sürdürür. Kimin nerede ne yaptığını `src/sahne/sehirHayati.ts` yalnızca saatten ve o günün vakitlerinden hesaplar; `Sehir.tsx` çizer.
Resimdeki donuk insanları `15_sehir_temizle.py` siler, hareketli halkı `16_sehir_halki.py` çizer. Yeniden üretmek için:

1. `python araclar/15_sehir_temizle.py <geçici>/m/kasaba_temiz.png`
2. `python araclar/12_manzara_hazirla.py <geçici> kasaba`
3. `python araclar/16_sehir_halki.py`

### Zikirler

`src/veri/zikirler.ts` yalnızca Buhârî ve Müslim'de geçen zikirleri, kitap ve hadis numarasıyla tutar. Hadis sayı vermiyorsa `sayi: 0` yazılır, hedefi kişi seçer. Sayımlar yalnızca telefonda, son yedi gün için saklanır.

## Yayından önce

- `npm run yayin` eksikleri söyler; adımlar ve mağaza formlarının cevapları `magaza/YAYIN.md` içindedir.
- Reklam ya da satın alma eklenirse gizlilik metinleri, mağaza beyanları ve `app.json` içindeki `AD_ID` engeli birlikte değişmelidir.
- Ayet meâlleri ve dua metinleri bir ilahiyatçıya kontrol ettirilmeli (`src/veri/`).
- Android 14 ve sonrasında tam vaktinde bildirim ve widget için kullanıcı Ayarlar'daki "Tam vaktinde çalışsın" satırından izin verir; vermezse birkaç dakika gecikebilir.
- 48° üstü enlemlerde imsak ve yatsı yaklaşık kuralla sınırlanır, Diyanet'in o bölgelere özel takvimiyle fark edebilir.
