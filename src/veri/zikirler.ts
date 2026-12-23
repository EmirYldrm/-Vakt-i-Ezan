import type { VakitAdi } from '../vakit/hesap';

/**
 * Yalnızca Buhârî ve Müslim'in Sahîh'lerinde geçen zikirler. `not` alıntı değil, hadisin kısa özetidir;
 * `kaynak` kitap, bölüm ve uluslararası hadis numarasıdır. Hadis sayı vermiyorsa `sayi` 0'dır ve hedefi kişi seçer.
 * Metinlerin yayından önce bir ilahiyatçıya kontrol ettirilmesi önerilir.
 */
export type Zikir = { id: string; ad: string; arapca: string; okunus: string; anlam: string; sayi: number; secenek?: number[]; not: string; kaynak: string; /** Sırayla okunan dizide yer almaz */ tek?: boolean; /** Kişinin kendi yazdığı: kaynağı yoktur, hazır zikirlerle karıştırılmaz */ ozel?: boolean };
export type ZikirGrubu = { id: 'namaz' | 'sabah' | 'gun' | 'uyku' | 'benim'; ad: string; alt: string; /** Birbiri ardına okunan dizi */ sirali: boolean; zikirler: Zikir[] };

const TEHLIL = {
  arapca: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
  okunus: 'Lâ ilâhe illallâhü vahdehû lâ şerîke leh, lehül mülkü ve lehül hamdü ve hüve alâ külli şey’in kadîr.',
  anlam: 'Allah’tan başka ilah yoktur; O tektir, ortağı yoktur. Mülk O’nundur, hamd O’na mahsustur. O’nun her şeye gücü yeter.',
};
const SUBHANALLAH = { ad: 'Sübhânallah', arapca: 'سُبْحَانَ اللَّهِ', okunus: 'Sübhânallâh.', anlam: 'Allah her türlü eksiklikten uzaktır.' };
const HAMD = { ad: 'Elhamdülillâh', arapca: 'الْحَمْدُ لِلَّهِ', okunus: 'Elhamdülillâh.', anlam: 'Hamd Allah’a mahsustur.' };
const TEKBIR = { ad: 'Allâhü ekber', arapca: 'اللَّهُ أَكْبَرُ', okunus: 'Allâhü ekber.', anlam: 'Allah en büyüktür.' };
const NAMAZ_NOTU = 'Her namazın ardından otuz üçer kez söyleyip yüzü tehlil ile tamamlayanın günahları, deniz köpüğü kadar da olsa bağışlanır.';
const UYKU_NOTU = 'Peygamberimiz, yorulup yardımcı isteyen kızı Fâtıma’ya yatarken otuz üçer kez söylemeyi öğretti; bunun ondan daha hayırlı olduğunu bildirdi.';

export const ZIKIR_GRUPLARI: ZikirGrubu[] = [
  {
    id: 'namaz', ad: 'Namazdan sonra', alt: 'Selamın ardından tesbihat', sirali: true,
    zikirler: [
      { id: 'namaz-istigfar', ad: 'Estağfirullah', arapca: 'أَسْتَغْفِرُ اللَّهَ', okunus: 'Estağfirullâh.', anlam: 'Allah’tan bağışlanma dilerim.', sayi: 3, not: 'Peygamberimiz namazı bitirince önce üç kez bağışlanma dilerdi.', kaynak: 'Müslim, Mesâcid, 591' },
      { id: 'namaz-selam', ad: 'Allâhümme entesselâm', arapca: 'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ', okunus: 'Allâhümme entesselâmü ve minkesselâm, tebârekte yâ zel celâli vel ikrâm.', anlam: 'Allah’ım! Sen selamsın, esenlik sendendir. Ey yücelik ve ikram sahibi, sen mübareksin.', sayi: 1, not: 'Peygamberimiz istiğfarın ardından bunu söylerdi.', kaynak: 'Müslim, Mesâcid, 591-592' },
      { id: 'namaz-tesbih', ...SUBHANALLAH, sayi: 33, not: NAMAZ_NOTU, kaynak: 'Müslim, Mesâcid, 597' },
      { id: 'namaz-hamd', ...HAMD, sayi: 33, not: NAMAZ_NOTU, kaynak: 'Müslim, Mesâcid, 597' },
      { id: 'namaz-tekbir', ...TEKBIR, sayi: 33, not: NAMAZ_NOTU, kaynak: 'Müslim, Mesâcid, 597' },
      { id: 'namaz-tehlil', ad: 'Yüzü tamamlayan tehlil', ...TEHLIL, sayi: 1, not: NAMAZ_NOTU, kaynak: 'Müslim, Mesâcid, 597' },
    ],
  },
  {
    id: 'sabah', ad: 'Sabah ve akşam', alt: 'Günü zikirle açıp kapatmak', sirali: true,
    zikirler: [
      { id: 'seyyidul-istigfar', ad: 'Seyyidül istiğfâr', arapca: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ لَكَ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ', okunus: 'Allâhümme ente rabbî lâ ilâhe illâ ent. Halaktenî ve ene abdük, ve ene alâ ahdike ve va‘dike mesteta‘t. Eûzü bike min şerri mâ sana‘t. Ebûü leke bi ni‘metike aleyye ve ebûü leke bi zenbî, fağfirlî, fe innehû lâ yağfiruz zünûbe illâ ent.', anlam: 'Allah’ım! Rabbim sensin, senden başka ilah yoktur. Beni sen yarattın, ben senin kulunum. Gücüm yettiğince sana verdiğim söz üzereyim. Yaptıklarımın şerrinden sana sığınırım. Bana verdiğin nimeti de günahımı da itiraf ederim. Beni bağışla; günahları ancak sen bağışlarsın.', sayi: 1, not: 'Peygamberimiz buna istiğfarın en üstünü dedi: gönülden inanarak gündüz söyleyip akşam olmadan, gece söyleyip sabah olmadan ölen cennetliktir.', kaynak: 'Buhârî, Deavât 2, 6306' },
      { id: 'subhanallahi-bihamdihi', ad: 'Sübhânallâhi ve bi hamdihî', arapca: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', okunus: 'Sübhânallâhi ve bi hamdih.', anlam: 'Allah’ı hamdiyle tesbih ederim.', sayi: 100, not: 'Günde yüz kez söyleyenin günahları deniz köpüğü kadar da olsa silinir. Sabah akşam yüzer kez söyleyenden daha faziletlisini, ancak onun kadar ya da daha çok söyleyen getirir.', kaynak: 'Buhârî, Deavât 65, 6405; Müslim, Zikir, 2691-2692' },
      { id: 'tehlil', ad: 'Tehlil', ...TEHLIL, sayi: 100, secenek: [10, 100], not: 'Günde yüz kez söyleyene yüz iyilik yazılır, yüz kötülüğü silinir ve akşama kadar şeytandan korunur. On kez söylemenin de büyük sevabı bildirilmiştir.', kaynak: 'Buhârî, Deavât 64, 6403-6404; Müslim, Zikir, 2691 ve 2693' },
      { id: 'adede-halkihi', ad: 'Adede halkıhî', arapca: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ', okunus: 'Sübhânallâhi ve bi hamdihî, adede halkıhî ve rıdâ nefsihî ve zinete arşihî ve midâde kelimâtih.', anlam: 'Yarattıkları sayısınca, razı olacağı kadar, arşının ağırlığınca ve kelimelerinin mürekkebince Allah’ı hamdiyle tesbih ederim.', sayi: 3, not: 'Sabahtan kuşluğa dek zikreden Cüveyriye annemize Peygamberimiz, üç kez söylenen bu sözlerin onun bütün zikrine denk geleceğini söyledi.', kaynak: 'Müslim, Zikir, 2726' },
      { id: 'euzu-kelimat', ad: 'Eûzü bi kelimâtillâh', arapca: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ', okunus: 'Eûzü bi kelimâtillâhit tâmmâti min şerri mâ halak.', anlam: 'Yarattıklarının şerrinden Allah’ın eksiksiz kelimelerine sığınırım.', sayi: 1, not: 'Kendisini akrep sokan birine Peygamberimiz, akşam olunca bunu söyleseydi zarar görmeyeceğini bildirdi.', kaynak: 'Müslim, Zikir, 2708-2709' },
    ],
  },
  {
    id: 'gun', ad: 'Gün boyu', alt: 'İstediğini seç, dilediğin kadar söyle', sirali: false,
    zikirler: [
      { id: 'gun-tesbih', ...SUBHANALLAH, sayi: 100, not: 'Günde yüz kez tesbih edene bin iyilik yazılır ya da bin hatası silinir.', kaynak: 'Müslim, Zikir, 2698' },
      { id: 'gun-istigfar', ad: 'Estağfirullâhe ve etûbü ileyh', arapca: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', okunus: 'Estağfirullâhe ve etûbü ileyh.', anlam: 'Allah’tan bağışlanma diler, O’na tövbe ederim.', sayi: 100, secenek: [70, 100], not: 'Peygamberimiz günde yetmişten çok, bir başka rivayette yüz kez bağışlanma dilediğini söyledi.', kaynak: 'Buhârî, Deavât 3, 6307; Müslim, Zikir, 2702' },
      { id: 'salavat', ad: 'Salavat', arapca: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ', okunus: 'Allâhümme salli alâ Muhammedin ve alâ âli Muhammed.', anlam: 'Allah’ım! Muhammed’e ve onun ailesine rahmet et.', sayi: 0, not: 'Peygamberimize bir kez salavat getirene Allah on kat rahmet eder. Buradaki söz, uzun salavatın ilk cümlesidir.', kaynak: 'Müslim, Salât, 408; Buhârî, Deavât 32, 6357' },
      { id: 'iki-kelime', ad: 'Mîzanda ağır iki söz', arapca: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', okunus: 'Sübhânallâhi ve bi hamdihî, sübhânallâhil azîm.', anlam: 'Allah’ı hamdiyle tesbih ederim; yüce Allah’ı tesbih ederim.', sayi: 0, not: 'Dile hafif, mîzanda ağır, Rahmân’a sevimli iki söz olarak anılır.', kaynak: 'Buhârî, Deavât 65, 6406; Müslim, Zikir, 2694' },
      { id: 'dort-soz', ad: 'En sevimli dört söz', arapca: 'سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ وَلَا إِلَهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ', okunus: 'Sübhânallâhi vel hamdü lillâhi ve lâ ilâhe illallâhü vallâhü ekber.', anlam: 'Allah eksiklikten uzaktır, hamd O’na mahsustur, O’ndan başka ilah yoktur, Allah en büyüktür.', sayi: 0, not: 'Peygamberimiz bunları söylemenin, kendisine güneşin üzerine doğduğu her şeyden daha sevimli olduğunu bildirdi. Hangisiyle başlansa olur.', kaynak: 'Müslim, Zikir, 2695 ve Âdâb, 2137' },
      { id: 'la-havle', ad: 'Lâ havle', arapca: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', okunus: 'Lâ havle ve lâ kuvvete illâ billâh.', anlam: 'Güç ve kuvvet ancak Allah iledir.', sayi: 0, not: 'Peygamberimiz bu söz için cennet hazinelerinden bir hazine dedi.', kaynak: 'Buhârî, Deavât 50, 6384; Müslim, Zikir, 2704' },
      { id: 'gun-hamd', ...HAMD, sayi: 0, not: 'Elhamdülillâh sözü mîzanı doldurur.', kaynak: 'Müslim, Tahâret, 223' },
      { id: 'hasbunallah', ad: 'Hasbünallâh', arapca: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', okunus: 'Hasbünallâhü ve ni‘mel vekîl.', anlam: 'Allah bize yeter; O ne güzel vekildir.', sayi: 0, not: 'İbrâhim aleyhisselam ateşe atılırken, Peygamberimiz de düşmanın toplandığı haber verildiğinde bunu söyledi.', kaynak: 'Buhârî, Tefsîr, 4563' },
    ],
  },
  {
    id: 'uyku', ad: 'Uyumadan önce', alt: 'Günü huzurla bitirmek', sirali: true,
    zikirler: [
      { id: 'uc-sure', ad: 'İhlâs, Felak ve Nâs', arapca: 'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ\n\nقُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِنْ شَرِّ مَا خَلَقَ ۝ وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ\n\nقُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَهِ النَّاسِ ۝ مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ', okunus: 'Üç sure besmeleyle, birlikte okunur; üçü bir sayılır.', anlam: 'Allah’ın birliğini söyleyen İhlâs ile O’na sığınmayı öğreten Felak ve Nâs sureleri.', sayi: 3, not: 'Peygamberimiz her gece yatağında bu üç sureyi avuçlarına okuyup üfler, ellerini başından başlayarak vücuduna sürerdi; bunu üç kez yapardı.', kaynak: 'Buhârî, Fezâilü’l-Kur’ân 14, 5017' },
      { id: 'uyku-tekbir', ...TEKBIR, sayi: 33, not: UYKU_NOTU, kaynak: 'Buhârî, Deavât 11, 6318' },
      { id: 'uyku-tesbih', ...SUBHANALLAH, sayi: 33, not: UYKU_NOTU, kaynak: 'Buhârî, Deavât 11, 6318' },
      { id: 'uyku-hamd', ...HAMD, sayi: 33, not: UYKU_NOTU, kaynak: 'Buhârî, Deavât 11, 6318' },
      { id: 'bismike', ad: 'Bismike emûtü ve ahyâ', arapca: 'بِاسْمِكَ أَمُوتُ وَأَحْيَا', okunus: 'Bismike emûtü ve ahyâ.', anlam: 'Senin adınla ölür, senin adınla dirilirim.', sayi: 1, not: 'Peygamberimiz yatağına uzandığında bunu söylerdi.', kaynak: 'Buhârî, Deavât 7, 6312' },
      { id: 'gece-uyaninca', ad: 'Gece uyanınca', tek: true, arapca: `${TEHLIL.arapca}، الْحَمْدُ لِلَّهِ وَسُبْحَانَ اللَّهِ وَلَا إِلَهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ`, okunus: 'Lâ ilâhe illallâhü vahdehû lâ şerîke leh, lehül mülkü ve lehül hamdü ve hüve alâ külli şey’in kadîr. Elhamdü lillâhi ve sübhânallâhi ve lâ ilâhe illallâhü vallâhü ekber ve lâ havle ve lâ kuvvete illâ billâh.', anlam: 'Allah’tan başka ilah yoktur; O tektir, ortağı yoktur. Mülk ve hamd O’nundur, her şeye gücü yeter. Hamd Allah’adır, O eksiklikten uzaktır, en büyüktür; güç ve kuvvet ancak O’nunladır.', sayi: 1, not: 'Gece uyanıp bunu söyleyen, ardından bağışlanma diler ya da dua ederse duası kabul edilir; abdest alıp namaz kılarsa namazı da kabul olunur.', kaynak: 'Buhârî, Teheccüd 21, 1154' },
    ],
  },
];
export const zikirBul = (id: string) => ZIKIR_GRUPLARI.flatMap((g) => g.zikirler).find((z) => z.id === id);

/** Kişinin kendi yazdığı zikir; sayi 0 ise serbest sayılır */
export type OzelZikir = { id: string; ad: string; metin: string; sayi: number };
export const OZEL_SINIR = { ad: 60, metin: 600, sayi: 10_000, adet: 50 };
export const ozelZikir = (o: OzelZikir): Zikir => {
  const arapca = /[\u0600-\u06ff]/.test(o.metin);
  return { id: o.id, ad: o.ad, arapca: arapca ? o.metin : '', okunus: arapca ? o.ad : o.metin || o.ad, anlam: '', sayi: o.sayi, not: '', kaynak: '', ozel: true };
};
/** Kişinin listesi: seçtiği hazır zikirler ve kendi yazdıkları, eklediği sırayla */
export const benimGrubum = (liste: string[], ozel: OzelZikir[]): ZikirGrubu => ({
  id: 'benim', ad: 'Zikir listem', alt: 'Kendi seçtiklerin', sirali: true,
  zikirler: liste.flatMap((id) => {
    const o = ozel.find((x) => x.id === id), z = o ? ozelZikir(o) : zikirBul(id);
    return z ? [{ ...z, tek: false }] : [];
  }),
});

/** Hedef seçenekleri; 0 serbest sayımdır */
export const hedefSecenekleri = (z: Zikir) => (z.ozel ? [] : z.sayi === 0 ? [0, 33, 100] : z.secenek ? [...z.secenek, 0] : z.sayi >= 33 ? [z.sayi, 0] : []);

/** Şu an için en uygun grup: vakit yeni girdiyse namaz tesbihatı, sonra günün vaktine göre */
export const onerilenGrup = (vakit: VakitAdi, dakika: number): ZikirGrubu['id'] => {
  if (vakit !== 'gunes' && dakika < 60) return 'namaz';
  return vakit === 'yatsi' ? 'uyku' : vakit === 'ogle' ? 'gun' : 'sabah';
};
