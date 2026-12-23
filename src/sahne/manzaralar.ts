import type { SahneKod } from './golgelendirici';
import figurler from './figurler.json';

/**
 * Arka plan kütüphanesi. Yeni manzara eklemek: araclar/11 ve 12 ile dosyaları üret, buraya ve manzaraDosyalari.ts'e bir kayıt ekle.
 * Bütün konumlar özgün 1530x2720 görseldedir; ekrana `noktaYeri` çevirir.
 */
export const MANZARA_KIMLIKLERI = ['koy', 'haram', 'nebevi', 'kudus', 'ayasofya', 'ortakoy', 'konya', 'kapadokya', 'rize', 'kasaba', 'kualalumpur'] as const;
export type ManzaraKimligi = (typeof MANZARA_KIMLIKLERI)[number];
export type Bolge = 'harem' | 'turkiye' | 'dunya';
type Nokta = [number, number];

/** Görselden kesilmiş figürün yolu: ayakucu bir uçtan öbürüne gider, döner, geri gelir. `sure` bir gidiş (sn) */
export type Yuruyen = { f: string; yol: [number, number, number, number]; sure: number; ofset: number; boy: number };
export type Balon = { f: string; x: number; y: number; boy: number; sure: number };
export type KusTuru = { x: number; y: number; rx: number; ry: number; adet: number; boy: number; sure: number };

export type Manzara = {
  ad: string; yer: string; bolge: Bolge;
  /** Dokunun özgün görseldeki üst kenarı ve boyu */
  ust: number; boy: number;
  /** Göğün bittiği yükseklik */
  ufuk: number;
  /** Ana yapının tabanı: buraya kadar her şey tek derinliktedir */
  taban: number;
  /** Ekrana sığmayan genişlik kırpılırken ortada tutulacak yer */
  odak: number;
  /** Ezan vakti ışığın yayıldığı ana şerefe */
  serefe: Nokta;
  /** Şerefelerin korkuluk çizgileri, soldan sağa: kandiller bunların üstüne eşit aralıkla dizilir. Aşağıdan bakılan şerefenin ortası yukarıda, yukarıdan bakılanınki aşağıdadır */
  kandil: Nokta[][];
  kod: Omit<SahneKod, 'g' | 'y' | 'ton' | 'kandil'>;
  yaprak: boolean;
  /** Gece avlunun aydınlığı, 0..1 */
  avluIsigi?: number;
  yuruyen?: Yuruyen[];
  /** Kâbe'nin çevresinde saatin tersine dönen kalabalık */
  tavaf?: { x: number; y: number; ic: Nokta; dis: Nokta; adet: number; kabe: Nokta[] };
  balon?: Balon[];
  /** Denizde sağdan sola geçen vapur */
  vapur?: { f: string; yol: [number, number, number, number]; sure: number };
  /** Figürlerin arkasından geçtiği yapılar */
  onde?: Nokta[][];
  fiskiye?: [x: number, y: number, boy: number, en: number][];
  kuslar?: KusTuru[];
  /** Halkı yaşayan manzara: insanlar, arabalar, cemaat (sehirHayati.ts) */
  sehir?: boolean;
};

const F = figurler as unknown as Record<string, { ust: number; boy: number; figur?: Record<string, number[]>; atlas?: number[] }>;
export const figurBilgisi = (k: ManzaraKimligi) => F[k];
const olcu = (k: ManzaraKimligi) => ({ ust: F[k].ust, boy: F[k].boy });
/** özgün görseldeki yüksekliği doku yüksekliğine çevirir */
const y = (k: ManzaraKimligi, v: number) => v - F[k].ust;
const bacalar = (k: ManzaraKimligi, l: [number, number, number][]) => l.map(([a, b, c]): [number, number, number] => [a, y(k, b), c]);

export const MANZARALAR: Record<ManzaraKimligi, Manzara> = {
  koy: {
    ad: 'Köy Sabahı', yer: 'Anadolu', bolge: 'turkiye', ust: 1246, boy: 1474, ufuk: 1451, taban: 1800, odak: 765, serefe: [1101, 1447], kandil: [[[1073, 1447], [1087, 1449.6], [1101, 1450.5], [1115, 1449.6], [1129, 1447]]], yaprak: true,
    kod: { golge: [200, 420], cayir: [560, 760], pus: [330, 105, 1], duman: [[424, 332, 170]], yer: 640, onBitki: true, bocek: true },
  },
  haram: {
    ad: 'Mescid-i Haram', yer: 'Mekke', bolge: 'harem', ...olcu('haram'), ufuk: 1330, taban: 1800, odak: 800, serefe: [308, 1040], kandil: [[[250, 1044], [271, 1037], [322, 1037], [366, 1044]], [[261, 672], [286, 655], [325, 655], [361, 667]], [[646, 876], [669, 865], [699, 865], [736, 877]], [[631, 1184], [661, 1179], [700, 1179], [742, 1184]], [[903, 1144], [930, 1140], [956, 1144]]], yaprak: false, avluIsigi: 0.9,
    kod: { golge: [1400, 1700], duman: [], yer: y('haram', 1900), onBitki: false, bocek: false },
    tavaf: { x: 772, y: 1792, ic: [205, 30], dis: [305, 54], adet: 40, kabe: [[609, 1500], [770, 1487], [936, 1505], [936, 1768], [780, 1792], [611, 1764]] },
    onde: [[[0, 1300], [456, 1300], [456, 1905], [0, 2010]], [[1108, 1300], [1208, 1300], [1208, 2200], [1108, 2200]], [[1300, 1300], [1390, 1300], [1390, 2080], [1300, 2080]]],
    yuruyen: [
      { f: 'h', yol: [600, 1950, 1060, 1925], sure: 75, ofset: 0, boy: 1.02 }, { f: 'b', yol: [1075, 1975, 640, 2040], sure: 88, ofset: 31, boy: 1.1 }, { f: 'c', yol: [1082, 1965, 655, 2032], sure: 88, ofset: 32.5, boy: 1.08 },
    ],
    kuslar: [{ x: 520, y: 760, rx: 330, ry: 120, adet: 5, boy: 17, sure: 38 }, { x: 1000, y: 900, rx: 240, ry: 90, adet: 4, boy: 13, sure: 31 }],
  },
  nebevi: {
    ad: 'Mescid-i Nebevî', yer: 'Medine', bolge: 'harem', ...olcu('nebevi'), ufuk: 1600, taban: 2000, odak: 770, serefe: [1042, 1136], kandil: [[[984, 1141], [1005, 1135], [1045, 1133], [1085, 1136], [1100, 1141]], [[994, 999], [1015, 986], [1073, 986], [1091, 999]], [[964, 1328], [1021, 1312], [1130, 1322]], [[166, 1193], [198, 1188], [229, 1194]], [[162, 1309], [195, 1306], [230, 1310]], [[433, 1231], [463, 1228], [494, 1234]], [[431, 1346], [462, 1342], [494, 1348]]], yaprak: false, avluIsigi: 0.8,
    kod: { golge: [1150, 1400], duman: [], yer: y('nebevi', 2100), onBitki: false, bocek: false },
    onde: [[[975, 1800], [1030, 1800], [1030, 2070], [975, 2070]], [[1395, 1700], [1480, 1700], [1480, 2125], [1395, 2125]], [[110, 1800], [195, 1800], [195, 2290], [110, 2290]]],
    yuruyen: [
      { f: 'b', yol: [400, 2172, 960, 2160], sure: 92, ofset: 5, boy: 1.12 }, { f: 'f', yol: [1100, 2205, 560, 2225], sure: 98, ofset: 40, boy: 1.2 }, { f: 'e', yol: [1120, 2212, 585, 2232], sure: 98, ofset: 41.6, boy: 1.16 },
      { f: 'g', yol: [690, 2118, 960, 2110], sure: 60, ofset: 20, boy: 1 }, { f: 'a', yol: [215, 2075, 385, 2072], sure: 46, ofset: 8, boy: 1 }, { f: 'd', yol: [1330, 2068, 1060, 2070], sure: 64, ofset: 13, boy: 1 },
      { f: 'h', yol: [680, 2062, 930, 2064], sure: 58, ofset: 33, boy: 0.96 }, { f: 'c', yol: [1215, 2064, 1380, 2066], sure: 44, ofset: 27, boy: 0.98 },
    ],
    fiskiye: [[455, 1905, 26, 22]],
    kuslar: [{ x: 700, y: 1220, rx: 430, ry: 130, adet: 6, boy: 19, sure: 41 }, { x: 900, y: 2000, rx: 330, ry: 90, adet: 3, boy: 24, sure: 27 }],
  },
  kudus: {
    ad: 'Kubbetü’s-Sahra', yer: 'Kudüs', bolge: 'harem', ...olcu('kudus'), ufuk: 1020, taban: 1500, odak: 765, serefe: [95, 965], kandil: [[[64, 966], [92, 965], [127, 966]]], yaprak: false,
    kod: { golge: [350, 700], duman: [], su: { dalga: 3, akis: [0, 0], parilti: 1, gok: 0.2, ust: y('kudus', 1590), boy: 800 }, yer: y('kudus', 1550), onBitki: false, bocek: true },
    fiskiye: [[1360, 1515, 22, 26], [1322, 1582, 6, 34], [1398, 1582, 6, 34]],
    kuslar: [{ x: 770, y: 880, rx: 480, ry: 130, adet: 6, boy: 18, sure: 43 }, { x: 760, y: 1640, rx: 360, ry: 110, adet: 4, boy: 25, sure: 29 }],
  },
  ayasofya: {
    ad: 'Ayasofya', yer: 'İstanbul', bolge: 'turkiye', ...olcu('ayasofya'), ufuk: 1010, taban: 1480, odak: 760, serefe: [391, 784], kandil: [[[356, 787], [390, 781], [426, 787]], [[218, 839], [245, 835], [271, 839]], [[996, 863], [1016, 860], [1037, 863]], [[1250, 843], [1277, 840], [1304, 842]]], yaprak: true,
    kod: { golge: [400, 700], duman: [], su: { dalga: 2.5, akis: [0, 0], parilti: 0.9, gok: 0.35, ust: y('ayasofya', 1030), boy: 500 }, yer: y('ayasofya', 1520), onBitki: false, bocek: true },
    yuruyen: [
      { f: 'b', yol: [215, 1566, 520, 1530], sure: 62, ofset: 0, boy: 1 }, { f: 'c', yol: [980, 1522, 660, 1500], sure: 70, ofset: 20, boy: 0.94 }, { f: 'd', yol: [300, 1545, 470, 1512], sure: 44, ofset: 12, boy: 0.96 },
      { f: 'e', yol: [1005, 1530, 700, 1506], sure: 74, ofset: 47, boy: 0.98 }, { f: 'b', yol: [420, 1790, 560, 1700], sure: 40, ofset: 9, boy: 1.5 }, { f: 'c', yol: [880, 1640, 985, 1600], sure: 36, ofset: 30, boy: 1.2 },
    ],
    onde: [[[540, 1440], [556, 1440], [556, 1540], [540, 1540]], [[824, 1420], [840, 1420], [840, 1520], [824, 1520]]],
    kuslar: [{ x: 760, y: 900, rx: 560, ry: 130, adet: 6, boy: 15, sure: 46 }, { x: 640, y: 1640, rx: 330, ry: 100, adet: 3, boy: 22, sure: 30 }],
  },
  ortakoy: {
    ad: 'Ortaköy', yer: 'İstanbul', bolge: 'turkiye', ...olcu('ortakoy'), ufuk: 1120, taban: 1330, odak: 700, serefe: [411, 682], kandil: [[[378, 685], [402, 679], [428, 679], [444, 685]], [[203, 728], [223, 721], [248, 720], [262, 727]]], yaprak: false,
    kod: { golge: [700, 1000], duman: [], su: { dalga: 8, akis: [0, 0], parilti: 1.25, gok: 0.42, ust: y('ortakoy', 1195), boy: 980 }, yer: y('ortakoy', 1300), onBitki: false, bocek: false },
    vapur: { f: 'vapur', yol: [1800, 1274, 640, 1262], sure: 210 },
    onde: [[[0, 400], [806, 400], [806, 1300], [0, 1300]]],
    kuslar: [{ x: 1080, y: 860, rx: 330, ry: 120, adet: 4, boy: 24, sure: 34 }, { x: 1120, y: 1500, rx: 340, ry: 130, adet: 4, boy: 34, sure: 26 }],
  },
  konya: {
    ad: 'Mevlânâ Türbesi', yer: 'Konya', bolge: 'turkiye', ...olcu('konya'), ufuk: 1090, taban: 1650, odak: 740, serefe: [664, 857], kandil: [[[625, 859], [644, 855], [664, 853], [685, 855], [704, 859]]], yaprak: true,
    kod: { golge: [500, 800], duman: [], su: { dalga: 3.5, akis: [0, 0], parilti: 1, gok: 0.2, ust: y('konya', 1780), boy: 800 }, yer: y('konya', 1700), onBitki: false, bocek: true },
    fiskiye: [[137, 1655, 34, 34], [78, 1752, 8, 42], [196, 1752, 8, 42], [1435, 1768, 24, 26], [1400, 1832, 6, 26], [1470, 1832, 6, 26]],
    kuslar: [{ x: 900, y: 860, rx: 460, ry: 110, adet: 6, boy: 14, sure: 44 }, { x: 760, y: 1900, rx: 320, ry: 120, adet: 4, boy: 26, sure: 28 }],
  },
  kapadokya: {
    ad: 'Kapadokya', yer: 'Nevşehir', bolge: 'turkiye', ...olcu('kapadokya'), ufuk: 1030, taban: 1700, odak: 720, serefe: [581, 1387], kandil: [[[557, 1386], [581, 1388], [606, 1385]]], yaprak: true,
    kod: { golge: [120, 420], pus: [230, 150, 0.8], duman: [], yer: y('kapadokya', 1800), onBitki: false, bocek: true },
    balon: [
      { f: 'a', x: 1130, y: 1120, boy: 1.5, sure: 900 }, { f: 'b', x: 760, y: 1010, boy: 1.15, sure: 1150 }, { f: 'c', x: 1040, y: 880, boy: 1.3, sure: 1000 }, { f: 'd', x: 350, y: 790, boy: 1.75, sure: 820 },
      { f: 'e', x: 910, y: 1170, boy: 0.95, sure: 1300 }, { f: 'a', x: 560, y: 1150, boy: 0.62, sure: 1500 }, { f: 'c', x: 250, y: 1080, boy: 0.6, sure: 1600 }, { f: 'd', x: 1330, y: 960, boy: 0.8, sure: 1400 },
      { f: 'b', x: 620, y: 690, boy: 0.9, sure: 1250 }, { f: 'e', x: 1250, y: 720, boy: 1.2, sure: 1080 },
    ],
  },
  rize: {
    ad: 'Çay Bahçeleri', yer: 'Rize', bolge: 'turkiye', ...olcu('rize'), ufuk: 790, taban: 1300, odak: 640, serefe: [588, 805], kandil: [[[551, 808], [569, 804], [588, 802], [606, 804], [624, 809]]], yaprak: false,
    kod: { golge: [150, 450], pus: [390, 190, 2.1], duman: bacalar('rize', [[183, 1122, 120], [1361, 1158, 170]]), su: { dalga: 5, akis: [-34, 62], parilti: 1.5, gok: 0.16, ust: y('rize', 1470), boy: 400 }, yer: y('rize', 1500), onBitki: false, bocek: true },
    kuslar: [{ x: 1050, y: 900, rx: 330, ry: 90, adet: 4, boy: 14, sure: 40 }],
  },
  kasaba: {
    ad: 'Yaşayan Mahalle', yer: 'Anadolu', bolge: 'turkiye', ...olcu('kasaba'), ufuk: 890, taban: 1650, odak: 850, serefe: [1245, 1052], kandil: [[[1199, 1052], [1222, 1056], [1245, 1058], [1268, 1056], [1291, 1052]]], yaprak: false,
    kod: { golge: [250, 600], duman: bacalar('kasaba', [[152, 1195, 170], [72, 1932, 190], [1478, 1072, 110], [795, 2558, 190]]), su: { dalga: 4, akis: [-22, 40], parilti: 1.2, gok: 0.2, ust: y('kasaba', 1070), boy: 400 }, yer: y('kasaba', 1600), onBitki: false, bocek: false },
    sehir: true,
    kuslar: [{ x: 900, y: 980, rx: 480, ry: 130, adet: 7, boy: 15, sure: 42 }],
  },
  kualalumpur: {
    ad: 'Göl Camii', yer: 'Kuala Lumpur', bolge: 'dunya', ...olcu('kualalumpur'), ufuk: 1290, taban: 1750, odak: 660, serefe: [328, 1165], kandil: [[[303, 1166], [323, 1163], [352, 1166]], [[296, 1281], [316, 1280], [337, 1280], [357, 1284]], [[500, 1185], [520, 1182], [545, 1186]]], yaprak: false,
    kod: { golge: [200, 500], pus: [480, 130, 1.8], duman: [], su: { dalga: 7, akis: [0, 0], parilti: 1, gok: 0.38, ust: y('kualalumpur', 1500), boy: 1220 }, yer: y('kualalumpur', 1780), onBitki: false, bocek: true },
    kuslar: [{ x: 1080, y: 1480, rx: 330, ry: 80, adet: 6, boy: 13, sure: 36 }],
  },
};

/** Her şerefede yedi kandil: ana şerefeye göre yerleri ve şerefenin boyuna göre büyüklükleri */
export const kandiller = (m: Manzara): SahneKod['kandil'] => m.kandil.map((c) => {
  const u = [0];
  for (let i = 1; i < c.length; i++) u.push(u[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
  const boy = u[u.length - 1];
  return {
    boy: Math.round(Math.max(0.5, Math.min(1, boy / 92)) * 100) / 100,
    yer: Array.from({ length: 7 }, (_, n): Nokta => {
      const d = (boy * n) / 6; let i = 1; while (i < u.length - 1 && u[i] < d) i++;
      const k = (d - u[i - 1]) / (u[i] - u[i - 1]);
      const f = (e: 0 | 1) => Math.round((c[i - 1][e] + (c[i][e] - c[i - 1][e]) * k - m.serefe[e]) * 10) / 10;
      return [f(0), f(1)];
    }),
  };
});

export const GORSEL_G = 1530;
/** Gövdenin tek derinlikte durduğu pay; ekranın altına doğru 1 olur (araclar/12 ile aynı eğri) */
export const yakinlik = (m: Manzara, gy: number) => {
  'worklet';
  return 0.30 + 0.70 * Math.max(0, Math.min(1, (gy - m.taban) / (2720 - m.taban))) ** 0.9;
};

/** `derinlik`: eğim kademesi (1-4). Sahne, en uçta bile kenarı görünmeyecek kadar geniş tutulur. */
export function sahneOlculeri(g: number, y: number, derinlik = 1, m: Manzara = MANZARALAR.koy) {
  const yan = 0.030 * 1.15 * derinlik, dik = 0.030 * 0.55 * derinlik;
  const varsayilan = m === MANZARALAR.koy;
  const olcek = Math.max((g * (1 + Math.max(0.08, yan / 0.48))) / GORSEL_G, (y * (varsayilan ? 0.5 : 0.62) + dik * g) / m.boy);
  // Geniş ekranda görsel taşarsa alttan kırpılır: kubbe ve minare hep görünür. Yatay pencerede ufuk ekranın altına inmesin
  const enUst = varsayilan ? y * 0.44 : Math.min(y * 0.12, y * 0.72 - (m.ufuk - m.ust) * olcek);
  const ustKenar = Math.max(y - m.boy * olcek + dik * g, enUst);
  const tasan = GORSEL_G * olcek - g, pay = g * yan;
  const solKenar = varsayilan ? -tasan * 0.52 : -Math.min(tasan - pay, Math.max(pay, m.odak * olcek - g / 2));
  return { olcek, x: solKenar, y: ustKenar, ufukY: ustKenar + (m.ufuk - m.ust) * olcek };
}
