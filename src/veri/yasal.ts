/**
 * Gizlilik politikası ve KVKK aydınlatma metni. Uygulamadaki ekran ve web sayfaları (sunucu/sayfalar.ts) buradan üretilir;
 * uygulama yeni bir veri göndermeye başlarsa (reklam, satın alma, istatistik) önce bu metinler değişmelidir.
 */

/** Yayından önce doldurulur; boşken `npm run yayin` geçit vermez. Kişisel e-posta yerine uygulamaya özel bir adres kullan */
export const SORUMLU = { ad: 'Emir Yıldırım', eposta: 'vaktiezan.info@gmail.com' };
export const YASAL_TARIH = '20 Aralık 2026';

export type YasalMetin = { baslik: string; bolumler: { b: string; p: string[] }[] };
const ad = SORUMLU.ad || 'Vakt-i Ezan geliştiricisi';
const iletisim = SORUMLU.eposta || 'uygulamanın mağaza sayfasındaki geliştirici adresi';

export const GIZLILIK: YasalMetin = {
  baslik: 'Gizlilik Politikası',
  bolumler: [
    { b: 'Kısaca', p: [
      'Vakt-i Ezan’da üyelik, reklam, istatistik ve izleme yoktur.',
      'Konumun telefonundan hava sunucumuza gönderilmez. Hava durumu için yalnızca sana en yakın şehrin adı gönderilir. Hava durumunu kapatırsan hiçbir şey gönderilmez.',
    ] },
    { b: 'Kim sorumlu?', p: [`Bu uygulamayı ${ad} geliştirir ve yayınlar. Gizlilikle ilgili her konuda iletişim: ${iletisim}.`] },
    { b: 'Konum', p: [
      'İzin verirsen yaklaşık konumun, uygulama açıkken namaz vakitlerini, kıble yönünü ve gökyüzünü hesaplamak için kullanılır. Hesap telefonunda yapılır. Konum yaklaşık 100 metreye yuvarlanarak yalnızca telefonunda saklanır. Arka planda konum alınmaz.',
      'Bulunduğun yerin adını telefonunun kendi harita servisi (Android’de Google, iPhone’da Apple) bulur. Bunun için yuvarlanmış konum o servise iletilir ve onların gizlilik kuralları geçerlidir.',
      'İzin vermek zorunda değilsin. Şehrini listeden seçtiğinde cihaz konumu hiç kullanılmaz.',
    ] },
    { b: 'Hava durumu', p: [
      'Telefonun, listedeki en yakın şehri kendisi bulur ve hava sunucumuza yalnızca o şehrin adını gönderir. Sunucu hava tahminini MET Norway’den (Norveç Meteoroloji Enstitüsü) alır; MET Norway senin hakkında hiçbir bilgi görmez.',
      'Her internet bağlantısında olduğu gibi sunucuya IP adresin de ulaşır. Bu adres, yalnızca aşırı isteği engelleyen bir dakikalık sayaçta kullanılır; kaydetmeyiz, şehir bilgisiyle birlikte saklamayız, başka amaçla kullanmayız.',
      'Sunucumuz Cloudflare altyapısında çalışır. Cloudflare, hizmeti sunmak ve korumak için bağlantı bilgisini kendi kurallarına göre işleyebilir ve sunucuları yurt dışında olabilir.',
    ] },
    { b: 'Telefonunda kalanlar', p: [
      'Ayarların, seçtiğin yer, son hava tahmini, zikir sayıların, bildirim ve widget takvimi yalnızca telefonunda tutulur. Uygulamayı silince bunlar da silinir.',
      'Bildirimler telefonunda kurulur, bir sunucudan gönderilmez. Hareket ve pusula algılayıcıları yalnızca kıble yönü ve manzaranın derinliği için kullanılır; ölçümler saklanmaz.',
    ] },
    { b: 'Paylaşım ve güvenlik', p: ['Verini satmayız ve reklam için kimseyle paylaşmayız. Sunucumuzla bağlantı şifrelidir (HTTPS).', 'Uygulama mağazaları, kendi ayarlarına göre bize kimliğini göstermeyen çökme ve yükleme sayıları sunabilir.'] },
    { b: 'Saklama ve silme', p: ['Sunucumuzda sana ait bir kayıt tutmadığımız için silinecek bir hesabın ya da verin yoktur. Telefonundaki bilgileri silmek için uygulamayı kaldırman yeterlidir. Konum iznini telefon ayarlarından istediğin an geri alabilirsin.'] },
    { b: 'Çocuklar', p: ['Uygulama çocuklara yönelik hazırlanmamıştır; herkesten olduğu gibi çocuklardan da ad, e-posta gibi bir bilgi istemez.'] },
    { b: 'Değişiklikler', p: ['Veri kullanımı değişirse bu metin ve tarihi güncellenir. Yeni bir izin ya da onay gerekiyorsa önce uygulamada sorulur.'] },
  ],
};

export const AYDINLATMA: YasalMetin = {
  baslik: 'KVKK Aydınlatma Metni',
  bolumler: [
    { b: 'Bu metin neden var?', p: ['6698 sayılı Kişisel Verilerin Korunması Kanunu’nun 10. maddesi, hangi verinin neden işlendiğini sana açıkça söylememizi ister. Bu metin bilgi verir; onay istemez.'] },
    { b: 'Veri sorumlusu', p: [`${ad}. İletişim: ${iletisim}.`] },
    { b: 'İşlenen veriler ve amaçları', p: [
      'Şehir adı: Bulunduğun ya da seçtiğin şehrin hava durumunu göstermek için.',
      'IP adresi: İsteğini yanıtlamak ve sunucuyu aşırı isteğe karşı korumak için.',
      'Cihaz konumu, ayarlar ve algılayıcı ölçümleri telefonunda işlenir, bize ulaşmaz.',
    ] },
    { b: 'Toplama yöntemi ve hukuki sebep', p: [
      'Şehir adı ve IP adresi, hava durumu açıkken internet üzerinden otomatik yolla alınır. Cevap verildikten sonra tarafımızca saklanmaz.',
      'Hukuki sebep, Kanun’un 5. maddesinin 2. fıkrasının (f) bendidir: temel hak ve özgürlüklerine zarar vermemek kaydıyla, istediğin hizmeti sunmak ve güvenliğini sağlamak için meşru menfaat.',
    ] },
    { b: 'Aktarım', p: [
      'Hava sunucumuz Cloudflare altyapısında barındırılır. Şehir adı ve IP adresi, sunucunun çalışması ve korunması amacıyla bu altyapıdan geçer; sunucular yurt dışında bulunabilir. Aktarım Kanun’un 8. ve 9. maddelerine göre yapılır.',
      'MET Norway’e ve başka hiçbir kuruma kişisel verin aktarılmaz. Resmî makamların kanuna dayanan talepleri saklıdır.',
      'Hava durumunu Ayarlar’dan kapattığında bu işleme ve aktarım tamamen durur.',
    ] },
    { b: 'Haklarım neler?', p: [
      'Kanun’un 11. maddesine göre verinin işlenip işlenmediğini ve amacına uygun kullanılıp kullanılmadığını öğrenebilir, bilgi isteyebilir, yurt içinde ve yurt dışında kime aktarıldığını bilebilirsin.',
      'Eksik ya da yanlışsa düzeltilmesini, şartları oluştuğunda silinmesini ve bunların aktarılan kişilere bildirilmesini isteyebilirsin. Yalnızca otomatik sistemlerle yapılan bir analizin aleyhine sonucuna itiraz edebilir, kanuna aykırı işleme yüzünden zarara uğrarsan zararının giderilmesini isteyebilirsin.',
      `Başvurunu ${iletisim} üzerinden iletebilirsin. En geç 30 gün içinde ücretsiz yanıtlanır. Yanıttan memnun kalmazsan Kişisel Verileri Koruma Kurulu’na şikâyette bulunabilirsin.`,
    ] },
  ],
};
