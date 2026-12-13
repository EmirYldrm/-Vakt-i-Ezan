/** Metinlerin yayından önce bir ilahiyatçıya kontrol ettirilmesi önerilir. */
export type Dua = { ad: string; not?: string; arapca: string; okunus: string; anlam: string };
export const DUALAR: { baslik: string; dualar: Dua[] }[] = [
  {
    baslik: 'Namaz duaları',
    dualar: [
      {
        ad: 'Sübhâneke', not: 'Namazın başında',
        arapca: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالَى جَدُّكَ وَلَا إِلَهَ غَيْرُكَ',
        okunus: 'Sübhânekellâhümme ve bi hamdik ve tebârakesmük ve teâlâ ceddük ve lâ ilâhe ğayruk.',
        anlam: 'Allah’ım! Seni her türlü eksiklikten tenzih eder, sana hamdederim. Adın mübarektir, şanın yücedir. Senden başka ilah yoktur.',
      },
      {
        ad: 'Ettehiyyâtü', not: 'Oturuşlarda',
        arapca: 'التَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
        okunus: 'Ettehiyyâtü lillâhi vessalevâtü vettayyibât. Esselâmü aleyke eyyühennebiyyü ve rahmetullâhi ve berakâtüh. Esselâmü aleynâ ve alâ ibâdillâhissâlihîn. Eşhedü en lâ ilâhe illallâh ve eşhedü enne Muhammeden abdühû ve rasûlüh.',
        anlam: 'Bütün tazimler, dualar ve güzel sözler Allah’a mahsustur. Ey Peygamber! Selam, Allah’ın rahmeti ve bereketi senin üzerine olsun. Selam bize ve Allah’ın salih kullarına olsun. Allah’tan başka ilah olmadığına, Muhammed’in O’nun kulu ve elçisi olduğuna şahitlik ederim.',
      },
      {
        ad: 'Allâhümme Salli', not: 'Son oturuşta',
        arapca: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
        okunus: 'Allâhümme salli alâ Muhammedin ve alâ âli Muhammed. Kemâ salleyte alâ İbrâhîme ve alâ âli İbrâhîm. İnneke hamîdün mecîd.',
        anlam: 'Allah’ım! İbrâhim’e ve âline rahmet ettiğin gibi Muhammed’e ve âline de rahmet et. Şüphesiz sen övülmeye layık ve yücesin.',
      },
      {
        ad: 'Allâhümme Bârik', not: 'Son oturuşta',
        arapca: 'اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
        okunus: 'Allâhümme bârik alâ Muhammedin ve alâ âli Muhammed. Kemâ bârekte alâ İbrâhîme ve alâ âli İbrâhîm. İnneke hamîdün mecîd.',
        anlam: 'Allah’ım! İbrâhim’e ve âline bereket verdiğin gibi Muhammed’e ve âline de bereket ver. Şüphesiz sen övülmeye layık ve yücesin.',
      },
      {
        ad: 'Rabbenâ Âtinâ', not: 'Bakara, 201',
        arapca: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
        okunus: 'Rabbenâ âtinâ fiddünyâ haseneten ve fil âhirati haseneten ve kınâ azâbennâr.',
        anlam: 'Rabbimiz! Bize dünyada da iyilik ver, ahirette de iyilik ver ve bizi ateş azabından koru.',
      },
      {
        ad: 'Rabbenâğfirlî', not: 'İbrâhim, 41',
        arapca: 'رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ',
        okunus: 'Rabbenâğfirlî ve li vâlideyye ve lil mü’minîne yevme yekûmül hisâb.',
        anlam: 'Rabbimiz! Hesabın görüleceği gün beni, annemi, babamı ve bütün müminleri bağışla.',
      },
    ],
  },
  {
    baslik: 'Günlük dualar',
    dualar: [
      {
        ad: 'Ezan duası', not: 'Ezandan sonra',
        arapca: 'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ',
        okunus: 'Allâhümme rabbe hâzihid da‘vetit tâmmeh, vessalâtil kâimeh, âti Muhammedenil vesîlete vel fazîleh, veb‘ashü makâmen mahmûdenillezî vaadteh.',
        anlam: 'Ey bu eksiksiz davetin ve kılınacak namazın Rabbi olan Allah’ım! Muhammed’e vesîleyi ve fazileti ver; onu, kendisine vaat ettiğin övülmüş makama ulaştır.',
      },
      {
        ad: 'Âyetü’l-Kürsî', not: 'Bakara, 255',
        arapca: 'اللَّهُ لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ وَلَا يَئُودُهُ حِفْظُهُمَا وَهُوَ الْعَلِيُّ الْعَظِيمُ',
        okunus: 'Allâhü lâ ilâhe illâ hüvel hayyül kayyûm. Lâ te’huzühû sinetün ve lâ nevm. Lehû mâ fissemâvâti ve mâ fil ard. Men zellezî yeşfeu indehû illâ bi iznih. Ya‘lemü mâ beyne eydîhim ve mâ halfehüm. Ve lâ yuhîtûne bi şey’in min ilmihî illâ bi mâ şâe. Vesia kürsiyyühüssemâvâti vel ard. Ve lâ yeûdühû hifzuhümâ. Ve hüvel aliyyül azîm.',
        anlam: 'Allah, kendisinden başka ilah olmayandır; diridir, her şeyi ayakta tutandır. O’nu ne uyuklama tutar ne uyku. Göklerdeki ve yerdeki her şey O’nundur. İzni olmadan O’nun katında kim şefaat edebilir? Kullarının önündekini ve arkasındakini bilir. Onlar O’nun ilminden, dilediği kadarından başkasını kavrayamazlar. Kürsüsü gökleri ve yeri kuşatmıştır; onları korumak O’na güç gelmez. O yücedir, büyüktür.',
      },
      {
        ad: 'Sıkıntı anında', not: 'Enbiyâ, 87',
        arapca: 'لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ',
        okunus: 'Lâ ilâhe illâ ente sübhâneke innî küntü minezzâlimîn.',
        anlam: 'Senden başka ilah yoktur. Seni tenzih ederim. Gerçekten ben zalimlerden oldum.',
      },
      {
        ad: 'Yolculukta', not: 'Zuhruf, 13-14',
        arapca: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ',
        okunus: 'Sübhânellezî sehhara lenâ hâzâ ve mâ künnâ lehû mukrinîn. Ve innâ ilâ rabbinâ le münkalibûn.',
        anlam: 'Bunu bizim hizmetimize vereni tenzih ederiz; yoksa biz buna güç yetiremezdik. Şüphesiz biz Rabbimize döneceğiz.',
      },
      {
        ad: 'Uyumadan önce',
        arapca: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
        okunus: 'Bismikellâhümme emûtü ve ahyâ.',
        anlam: 'Allah’ım! Senin adınla ölür, senin adınla dirilirim.',
      },
    ],
  },
];
export const ZIKIRLER = [
  { ad: 'Sübhânallah', anlam: 'Allah her türlü eksiklikten uzaktır', hedef: 33 },
  { ad: 'Elhamdülillâh', anlam: 'Hamd Allah’a mahsustur', hedef: 33 },
  { ad: 'Allâhü ekber', anlam: 'Allah en büyüktür', hedef: 33 },
];
