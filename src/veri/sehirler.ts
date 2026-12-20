export type Sehir = { ad: string; ulke: string; enlem: number; boylam: number; dilim: string };

const TR = `Adana 37.00 35.32|Adıyaman 37.76 38.28|Afyonkarahisar 38.76 30.54|Ağrı 39.72 43.05|Aksaray 38.37 34.03|Amasya 40.65 35.83|Ankara 39.93 32.86|Antalya 36.90 30.70|Ardahan 41.11 42.70|Artvin 41.18 41.82|Aydın 37.85 27.85|Balıkesir 39.65 27.89|Bartın 41.64 32.34|Batman 37.88 41.13|Bayburt 40.26 40.22|Bilecik 40.14 29.98|Bingöl 38.88 40.50|Bitlis 38.40 42.11|Bolu 40.74 31.61|Burdur 37.72 30.29|Bursa 40.18 29.07|Çanakkale 40.15 26.41|Çankırı 40.60 33.62|Çorum 40.55 34.95|Denizli 37.77 29.09|Diyarbakır 37.91 40.23|Düzce 40.84 31.16|Edirne 41.68 26.56|Elazığ 38.68 39.22|Erzincan 39.75 39.49|Erzurum 39.91 41.28|Eskişehir 39.78 30.52|Gaziantep 37.07 37.38|Giresun 40.91 38.39|Gümüşhane 40.46 39.48|Hakkâri 37.58 43.74|Hatay 36.20 36.16|Iğdır 39.92 44.04|Isparta 37.76 30.55|İstanbul 41.01 28.98|İzmir 38.42 27.14|Kahramanmaraş 37.58 36.93|Karabük 41.20 32.62|Karaman 37.18 33.22|Kars 40.60 43.10|Kastamonu 41.38 33.78|Kayseri 38.73 35.49|Kırıkkale 39.85 33.51|Kırklareli 41.74 27.22|Kırşehir 39.15 34.17|Kilis 36.72 37.12|Kocaeli 40.77 29.94|Konya 37.87 32.48|Kütahya 39.42 29.98|Malatya 38.35 38.31|Manisa 38.61 27.43|Mardin 37.31 40.74|Mersin 36.80 34.63|Muğla 37.22 28.36|Muş 38.73 41.49|Nevşehir 38.62 34.71|Niğde 37.97 34.68|Ordu 40.98 37.88|Osmaniye 37.07 36.25|Rize 41.02 40.52|Sakarya 40.78 30.40|Samsun 41.29 36.33|Siirt 37.93 41.94|Sinop 42.03 35.15|Sivas 39.75 37.02|Şanlıurfa 37.16 38.79|Şırnak 37.52 42.46|Tekirdağ 40.98 27.51|Tokat 40.31 36.55|Trabzon 41.00 39.72|Tunceli 39.11 39.55|Uşak 38.67 29.41|Van 38.50 43.38|Yalova 40.65 29.27|Yozgat 39.82 34.81|Zonguldak 41.45 31.79`;

const DUNYA = `Mekke;Suudi Arabistan;21.42 39.83;Asia/Riyadh|Medine;Suudi Arabistan;24.47 39.61;Asia/Riyadh|Kudüs;Filistin;31.78 35.22;Asia/Jerusalem|Lefkoşa;Kıbrıs;35.19 33.36;Asia/Nicosia|Bakü;Azerbaycan;40.41 49.87;Asia/Baku|Berlin;Almanya;52.52 13.40;Europe/Berlin|Köln;Almanya;50.94 6.96;Europe/Berlin|Frankfurt;Almanya;50.11 8.68;Europe/Berlin|Hamburg;Almanya;53.55 9.99;Europe/Berlin|Münih;Almanya;48.14 11.58;Europe/Berlin|Stuttgart;Almanya;48.78 9.18;Europe/Berlin|Viyana;Avusturya;48.21 16.37;Europe/Vienna|Zürih;İsviçre;47.37 8.54;Europe/Zurich|Amsterdam;Hollanda;52.37 4.90;Europe/Amsterdam|Rotterdam;Hollanda;51.92 4.48;Europe/Amsterdam|Brüksel;Belçika;50.85 4.35;Europe/Brussels|Paris;Fransa;48.86 2.35;Europe/Paris|Lyon;Fransa;45.76 4.84;Europe/Paris|Strazburg;Fransa;48.57 7.75;Europe/Paris|Londra;Birleşik Krallık;51.51 -0.13;Europe/London|Stokholm;İsveç;59.33 18.07;Europe/Stockholm|Kopenhag;Danimarka;55.68 12.57;Europe/Copenhagen|Oslo;Norveç;59.91 10.75;Europe/Oslo|Roma;İtalya;41.90 12.50;Europe/Rome|Madrid;İspanya;40.42 -3.70;Europe/Madrid|Saraybosna;Bosna Hersek;43.86 18.41;Europe/Sarajevo|Üsküp;Kuzey Makedonya;41.99 21.43;Europe/Skopje|Priştine;Kosova;42.66 21.17;Europe/Belgrade|Sofya;Bulgaristan;42.70 23.32;Europe/Sofia|Atina;Yunanistan;37.98 23.73;Europe/Athens|Moskova;Rusya;55.76 37.62;Europe/Moscow|Dubai;BAE;25.20 55.27;Asia/Dubai|Doha;Katar;25.29 51.53;Asia/Qatar|Kahire;Mısır;30.04 31.24;Africa/Cairo|Tiflis;Gürcistan;41.72 44.79;Asia/Tbilisi|Taşkent;Özbekistan;41.30 69.24;Asia/Tashkent|Almatı;Kazakistan;43.24 76.89;Asia/Almaty|Bişkek;Kırgızistan;42.87 74.59;Asia/Bishkek|Cakarta;Endonezya;-6.21 106.85;Asia/Jakarta|Kuala Lumpur;Malezya;3.14 101.69;Asia/Kuala_Lumpur|New York;ABD;40.71 -74.01;America/New_York|Chicago;ABD;41.88 -87.63;America/Chicago|Los Angeles;ABD;34.05 -118.24;America/Los_Angeles|Toronto;Kanada;43.65 -79.38;America/Toronto|Sidney;Avustralya;-33.87 151.21;Australia/Sydney|Melbourne;Avustralya;-37.81 144.96;Australia/Melbourne`;

export const SEHIRLER: Sehir[] = [
  ...TR.split('|').map((s) => {
    const [ad, e, b] = s.split(' ');
    return { ad, ulke: 'Türkiye', enlem: +e, boylam: +b, dilim: 'Europe/Istanbul' };
  }),
  ...DUNYA.split('|').map((s) => {
    const [ad, ulke, k, dilim] = s.split(';');
    const [e, b] = k.split(' ');
    return { ad, ulke, enlem: +e, boylam: +b, dilim };
  }),
];
export const ISTANBUL = SEHIRLER.find((s) => s.ad === 'İstanbul')!;

const sade = (s: string) =>
  s.replace(/[İI]/g, 'i').toLowerCase().replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g')
    .replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/â/g, 'a');
/** "istanbul", "Istanbul", "sanliurfa" gibi yazımların hepsini bulur */
export const sehirAra = (q: string) => {
  const a = sade(q.trim());
  return a ? SEHIRLER.filter((s) => sade(s.ad).includes(a) || sade(s.ulke).startsWith(a)) : SEHIRLER;
};

/** Hava sunucusundaki adı: "İstanbul" → "istanbul", "New York" → "new-york". Sunucu yalnızca bu listeyi tanır */
export const sehirKimligi = (s: Sehir) => sade(s.ad).normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
