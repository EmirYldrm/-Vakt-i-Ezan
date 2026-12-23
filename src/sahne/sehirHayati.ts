import halk from './halk.json';

/**
 * Mahalle'nin yaşayan halkı. Kimse yerinde durmaz, hiçbir şey saklanmaz: herkesin o anda nerede ve ne yaptığı
 * yalnızca saatten hesaplanır (t: sahnenin akan saniyesi, s: günün saniyesi). Böylece uygulama ne zaman açılırsa
 * açılsın mahalle olması gereken haldedir ve arka planda hiçbir iş yapılmaz.
 * Konumlar özgün 1530x2720 görseldedir; figürleri araclar/16_sehir_halki.py çizer.
 */
export type SehirVakti = {
  /** imsak, güneş, öğle, ikindi, akşam, yatsı: günün saniyesi */
  e: number[];
  cuma: boolean;
};
/** f: figür sırası, k: katman (0 avlu arkası, 1 avlu önü, 2 sokak ve bahçe, 3 ışıklar) */
export type Yer = { f: number; x: number; y: number; s: number; a: number; k: number; z: number };

const ADLAR = Object.keys(halk);
export const FIGURLER = Object.values(halk) as number[][];
const no = (ad: string) => { const i = ADLAR.indexOf(ad); if (i < 0) throw new Error(`Figür yok: ${ad}`); return i; };
const varsa = (ad: string) => ADLAR.indexOf(ad);

// ——— karakterler: figür adları bir kez sayıya çevrilir, her karede yazı birleştirilmez
type Kisi = { f: number[]; fa: number[]; b: number[]; ba: number[]; dur: number[]; kiyam: number; ruku: number; secde: number; kade: number; of: number[]; ofa: number[]; ob: number; oba: number; adim: number; hiz: number };
const kisi = (ad: string): Kisi => {
  const alti = (g: string, a: string) => [0, 1, 2, 3, 4, 5].map((i) => no(`${ad}/${g}${i}${a}`));
  const cocuk = ad[0] === 'c' && ad !== 'copcu';
  const of1 = varsa(`${ad}/of1`), of1a = varsa(`${ad}/of1~`), of0 = varsa(`${ad}/of0`), of0a = varsa(`${ad}/of0~`);
  return {
    f: alti('f', ''), fa: alti('f', '~'), b: alti('b', ''), ba: alti('b', '~'), dur: [no(`${ad}/fd`), no(`${ad}/fd~`), no(`${ad}/bd`), no(`${ad}/bd~`)],
    kiyam: varsa(`${ad}/kiyam`), ruku: varsa(`${ad}/ruku`), secde: varsa(`${ad}/secde`), kade: varsa(`${ad}/kade`),
    of: [of0, of1 < 0 ? of0 : of1], ofa: [of0a, of1a < 0 ? of0a : of1a], ob: varsa(`${ad}/ob0`), oba: varsa(`${ad}/ob0~`),
    adim: cocuk ? 39 : 48, hiz: ad === 'nine' || ad === 'e3' || ad === 'e7' ? 27 : cocuk ? 44 : 37,
  };
};
const KISILER = ['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'e9', 'e10', 'e11', 'e12', 'e13', 'e14', 'imam', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'nine', 'c1', 'c2', 'c3', 'c4', 'c5', 'simitci', 'bekci', 'copcu', 'satici', 'manav', 'hattat', 'baston'] as const;
const K = KISILER.map(kisi);
const kim = (ad: (typeof KISILER)[number]) => KISILER.indexOf(ad);
const dizi = (ad: string, n: number) => Array.from({ length: n }, (_, i) => [no(`${ad}${i}`), no(`${ad}${i}~`)]);
const F = {
  rahle: no('rahle'), puset: [no('puset'), no('puset~')], semsiye: [0, 1, 2].map((i) => no(`semsiye${i}`)), isik: no('isik'), far: no('far'),
  araba: [0, 1, 2, 3].map((i) => no(`araba${i}`)),
  kedi: dizi('kedi/', 4), tekir: dizi('tekir/', 4), kopek: dizi('kopek/', 4), guvercin: dizi('guvercin/', 2), ordek: [no('ordek'), no('ordek~')],
  supur: dizi('copcu/s', 4), satici: dizi('satici/e', 2), manav: dizi('manav/e', 2), comelE: dizi('c2/c', 2), comelK: dizi('c4/c', 2),
};

// ——— yollar
/** [x, y, katman]; katman bir sonraki noktaya kadar geçerlidir. 1: avlu, 2: sokak ve bahçe */
type Nokta = [number, number, number];
type Yol = { p: Nokta[]; u: number[] };
const yol = (p: Nokta[]): Yol => {
  const u = [0];
  for (let i = 1; i < p.length; i++) u.push(u[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { p, u };
};
const ters = (p: Nokta[]): Nokta[] => p.map((q, i): Nokta => { const j = p.length - 1 - i; return [p[j][0], p[j][1], j > 0 ? p[j - 1][2] : p[0][2]]; });
/** Cami tarafındaki kaldırım: ağacın arkasından çeşmenin, çardağın önünden manava */
const KALDIRIM: Nokta[] = [[250, 1592, 2], [175, 1642, 2], [122, 1702, 2], [116, 1788, 2], [160, 1846, 2], [270, 1900, 2], [400, 1962, 2], [560, 2062, 2], [720, 2160, 2], [880, 2262, 2], [984, 2370, 2], [1150, 2440, 2], [1222, 2532, 2], [1280, 2616, 2], [1396, 2722, 2], [1490, 2830, 2]];
const ALT: Nokta[] = [[186, 2092, 2], [264, 2168, 2], [345, 2222, 2], [440, 2300, 2], [560, 2398, 2], [700, 2520, 2]];
const KOPRU: Nokta[] = [[440, 1464, 1], [372, 1426, 1], [305, 1409, 1], [236, 1419, 1], [206, 1452, 1], [146, 1516, 1], [56, 1582, 1], [-50, 1652, 1]];
const KAPI: Nokta[] = [[250, 1592, 2], [175, 1642, 2], [122, 1702, 2], [116, 1788, 2], [160, 1846, 2], [270, 1900, 2], [400, 1950, 2], [470, 1930, 2], [474, 1898, 1], [520, 1858, 1], [600, 1815, 1]];
const BAHCE: Nokta[] = [[1490, 2830, 2], [1396, 2722, 2], [1280, 2616, 2], [1222, 2532, 2], [1150, 2440, 2], [984, 2370, 2], [962, 2268, 2], [1010, 2168, 2], [1078, 2052, 2], [1092, 1960, 2], [1106, 1908, 2]];
const GECIT: Nokta[] = [[186, 2092, 2], [264, 2168, 2], [345, 2214, 2], [560, 2082, 2], [720, 2160, 2], [880, 2262, 2], [984, 2370, 2], [1150, 2440, 2], [1222, 2532, 2], [1280, 2616, 2], [1396, 2722, 2], [1490, 2830, 2]];
const KALDIRIM_Y = yol(KALDIRIM), KALDIRIM_T = yol(ters(KALDIRIM)), ALT_Y = yol(ALT), ALT_T = yol(ters(ALT)), KOPRU_Y = yol(KOPRU), KOPRU_T = yol(ters(KOPRU)), GECIT_Y = yol(GECIT);
const manavaDek = (s: Nokta[]) => { const i = KALDIRIM.findIndex((q) => q[0] === 1280); return [...s.slice(0, i), [1338, 2664, 2] as Nokta]; };
const MANAV_G = yol(manavaDek(KALDIRIM)), MANAV_D = yol(ters(manavaDek(KALDIRIM)));
/** Durulan yer yolun ucudur; dönüşte aynı yoldan geri gidilir */
const gidis = (p: Nokta[]) => ({ g: yol(p), d: yol(ters(p)) });

/** Görseldeki yüksekliğe göre insan boyu (çizim boyu 92) */
const BOY_Y = [1400, 1590, 1716, 1840, 2090, 2340, 2600], BOY = [40, 72, 78, 92, 132, 150, 160];
const ara = (x: number, xs: number[], ys: number[]) => {
  'worklet';
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + ((ys[i] - ys[i - 1]) * (x - xs[i - 1])) / (xs[i] - xs[i - 1]);
  return ys[ys.length - 1];
};
const buyukluk = (y: number) => {
  'worklet';
  return ara(y, BOY_Y, BOY) / 92;
};
/** Aynı iki sayı için hep aynı rastgele değer, 0..1 */
export const zar = (a: number, b: number) => {
  'worklet';
  const v = Math.sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453;
  return v - Math.floor(v);
};
/** Yolun başından `m` ilerideki nokta: x, y, yön ve katman */
const yerinde = (r: Yol, m: number): [number, number, number, number, number] => {
  'worklet';
  const { p, u } = r;
  let i = 1;
  while (i < u.length - 1 && u[i] < m) i++;
  const k = Math.min(1, Math.max(0, (m - u[i - 1]) / Math.max(1, u[i] - u[i - 1]))), a = p[i - 1], b = p[i];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, b[0] - a[0], b[1] - a[1], a[2]];
};
/** Şadırvanın, soldaki revağın ya da son cemaat yeri sütunlarının ardındakiler arka katmanda çizilir */
const katman = (k: number, x: number, y: number) => {
  'worklet';
  return k === 1 && (x < 850 ? y < 1735 : y < 1648 + 0.4 * (x - 965)) ? 0 : k;
};

type Cikti = Yer[];
const koy = (c: Cikti, f: number, x: number, y: number, s: number, k: number, a = 0, z = 0) => {
  'worklet';
  if (f >= 0) c.push({ f, x, y, s, a, k, z: y + z });
};
/** Yürüyen kişi: adım, gidilen yola bağlıdır; ayak yerde kaymaz */
const yuru = (c: Cikti, i: number, r: Yol, m: number, yan = 0, geri = 0, yagis = false) => {
  'worklet';
  const kisi = K[i], [x, y, dx, dy, k] = yerinde(r, Math.max(0, m - geri)), L = Math.hypot(dx, dy) || 1, s = buyukluk(y);
  const kare = Math.floor((((m - geri) / (kisi.adim * s)) * 6) % 6 + 6) % 6, on = dy > 0;
  const X = x - (dy / L) * yan * s, Y = y + (dx / L) * yan * s * 0.6;
  koy(c, (on ? (dx >= 0 ? kisi.f : kisi.fa) : dx >= 0 ? kisi.b : kisi.ba)[kare], X, Y, s, katman(k, X, Y));
  if (yagis && k === 2) koy(c, F.semsiye[i % 3], X + (dx >= 0 ? 5 : -5) * s, Y - 58 * s, s * 1.05, k, 0, 60 * s);
};
/** Bakılan yöne göre ayakta duran, hafifçe kımıldanan kişi */
const dur = (c: Cikti, i: number, x: number, y: number, dx: number, dy: number, t: number, k: number) => {
  'worklet';
  const s = buyukluk(y);
  koy(c, K[i].dur[(dy > 0 ? 0 : 2) + (dx < 0 ? 1 : 0)], x, y, s, katman(k, x, y), Math.sin(t * 0.8 + i * 1.7) * 0.014);
};
const otur = (c: Cikti, i: number, x: number, y: number, dx: number, dy: number, t: number, k: number, el: number, salin: number) => {
  'worklet';
  const q = K[i], s = buyukluk(y), a = Math.sin(t * (0.9 + (i % 4) * 0.13) + x * 0.07) * salin;
  koy(c, dy > 0 ? (dx >= 0 ? q.of : q.ofa)[el] : dx >= 0 ? q.ob : q.oba, x, y, s, katman(k, x, y), a);
};

// ——— namaz
export const KIYAM = 0, RUKU = 1, SECDE = 2, KADE = 3, BITTI = 4;
const RUKUN = [6, 3, 6, 3.5, 6];               // rükû, kavme, secde, celse, secde
/** Tekbirden `u` saniye sonraki duruş. `kiyam`: bir rekâtta ayakta geçen süre */
export const namazDurusu = (u: number, rekat: number, kiyam: number) => {
  'worklet';
  if (u < 0) return KIYAM;
  let v = u;
  for (let r = 1; r <= rekat; r++) {
    const ayakta = r === 1 ? kiyam * 1.25 : r > 2 ? kiyam * 0.7 : kiyam;
    if (v < ayakta) return KIYAM;
    v -= ayakta;
    const d = [RUKU, KIYAM, SECDE, KADE, SECDE];
    for (let j = 0; j < 5; j++) { if (v < RUKUN[j]) return d[j]; v -= RUKUN[j]; }
    const oturus = r === rekat ? kiyam * 1.15 : r === 2 ? kiyam * 0.6 : 0;
    if (v < oturus) return KADE;
    v -= oturus;
  }
  return BITTI;
};
export const namazSuresi = (rekat: number, kiyam: number) => {
  'worklet';
  let t = kiyam * 1.15;
  for (let r = 1; r <= rekat; r++) t += 24.5 + (r === 1 ? kiyam * 1.25 : r > 2 ? kiyam * 0.7 : kiyam) + (r === 2 && rekat > 2 ? kiyam * 0.6 : 0);
  return t;
};
const kilan = (c: Cikti, i: number, x: number, y: number, poz: number, t: number, k: number) => {
  'worklet';
  const q = K[i], f = poz === RUKU ? q.ruku : poz === SECDE ? q.secde : poz === KADE ? q.kade : q.kiyam;
  koy(c, f, x, y, buyukluk(y), katman(k, x, y), poz === KIYAM || poz === KADE ? Math.sin(t * 0.7 + x) * 0.008 : 0);
};
/** İmsak, öğle, ikindi, akşam, yatsı: e içindeki sırası, farzın rekâtı, ezandan kamete saniye, son sünneti var mı */
const NAMAZ = [[0, 2, 600, 0], [2, 4, 480, 1], [3, 4, 480, 0], [4, 3, 180, 1], [5, 4, 480, 1]];
const FARZ_KIYAM = 24, SUNNET_KIYAM = 13, HUTBE = 540;
/** Yaklaşan ya da kılınan vakit: [sıra, ezandan beri geçen saniye]. Gün hızlı izlenirken aralık genişler ki namaz görülebilsin */
export const cemaatAni = (s: number, v: SehirVakti, hizli: boolean): [number, number] => {
  'worklet';
  const k = hizli ? 6 : 1;
  for (let i = 0; i < NAMAZ.length; i++) {
    const a = (s - v.e[NAMAZ[i][0]]) / k;
    if (a > -330 && a < 1500) return [i, a];
  }
  return [-1, 0];
};
/** Avludan kapıya: son cemaat yerinin basamakları, sütunun ardından camiye */
const BASAMAK: Nokta[] = [[690, 1828, 1], [840, 1760, 1], [896, 1676, 1], [908, 1634, 1]], ESIK: Nokta[] = [[945, 1620, 1], [986, 1609, 1]];
const SOL_YOL: Nokta[] = [[560, 1772, 1], [474, 1726, 1], [476, 1676, 1], [566, 1636, 1], [588, 1600, 1]];
const BAHCEDEN: Nokta[] = [...BAHCE, [1062, 1886, 1], [1024, 1846, 1]];
type Tur = 'sol' | 'on' | 'hali';
/** Kapıdan içeri girdikten sonra kılınacak yere giden yol */
const yereYol = (tur: Tur, x: number, y: number): Nokta[] => {
  const son: Nokta = [x, y, 1];
  if (tur === 'sol') return [...SOL_YOL, son];
  if (tur === 'hali') return [[690, 1828, 1], [x - 24, y + 8, 1], son];
  return x < 850 ? [...BASAMAK, [872, 1602, 1], son] : x < 940 ? [...BASAMAK, son] : [...BASAMAK, [945, 1628, 1], son];
};
/** Cami dolunca safların taştığı yerler. İmam içeridedir, dışarıdan görünmez; şadırvanın çevresi boş kalır */
const SAF_YER: [Tur, number, number][] = [];
for (let r = 4; r >= 0; r--) for (let j = 0; j < 3; j++) SAF_YER.push(['sol', 508 + 39 * r - 26 * j, 1622 - 13 * r - 11.5 * j]);         // bahçenin solundaki revak
for (const x of [724, 749, 774, 799, 824, 847, 870, 894, 972, 997, 1022, 1047, 1071, 1095, 1119]) SAF_YER.push(['on', x, x < 960 ? 1599 + 0.4 * (x - 850) : 1632 + 0.27 * (x - 966)]);   // son cemaat yeri; kapının önü açık
SAF_YER.sort((a, b) => zar(a[1], a[2]) - zar(b[1], b[2]));
/** Halının üst kenarından ayak ucuna; t saf boyunca 0..1 */
const HALIDA = (sira: number, t: number): [number, number] => [918 - 55 * sira + 150 * t, 1716 + 29.5 * sira + 65 * t];
for (const t of [0.3, 0.48, 0.12, 0.66, 0.84]) SAF_YER.push(['hali', ...HALIDA(0, t)]);
export const SAF_ADEDI = { revak: 30, hali: 5 };
const ERKEKLER = (['e7', 'e2', 'e13', 'e10', 'e3', 'e11', 'e1', 'e4', 'e8', 'e14', 'e9', 'e6', 'e12', 'e5'] as const).map(kim);
const SAF = SAF_YER.map(([tur, x, y], n) => ({ x, y, hali: tur === 'hali', i: ERKEKLER[(n * 5) % ERKEKLER.length], ...gidis([...(tur !== 'sol' && n % 3 === 2 ? BAHCEDEN : KAPI), ...(tur !== 'sol' && n % 3 === 2 ? yereYol(tur, x, y).slice(tur === 'on' ? 2 : 1) : yereYol(tur, x, y))]) }));
const KADIN_KIM = (['k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k2', 'k1'] as const).map(kim);
const ICERI = [gidis([...BAHCEDEN, [960, 1760, 1], ...BASAMAK.slice(2), ...ESIK]), gidis([...KAPI, ...BASAMAK, ...ESIK])];
/** Hanımlar caminin içinde kılar: yalnızca kapıya gidişleri ve çıkışları görünür */
const KADIN_YOL = ICERI[0];

type Safta = { x: number; y: number; i: number; g: Yol; d: Yol };
/** Cemaatten biri: gelir, sünnetini kılar, kamette kalkar, imamla kılar, tesbihini çeker, dağılır */
const cemaattenBiri = (c: Cikti, p: Safta, n: number, adet: number, a: number, vakit: number, cuma: boolean, t: number, yagis: boolean) => {
  'worklet';
  const kamet = cuma ? HUTBE + 60 : NAMAZ[vakit][2], rekat = cuma ? 2 : NAMAZ[vakit][1], v = K[p.i].hiz * 1.12 * buyukluk(1900), son = p.g.u.length - 1;
  const varis = -230 + (Math.min(kamet, 420) + 190) * ((n + zar(n, vakit)) / adet), yola = varis - p.g.u[son] / v;
  if (a < yola) return;
  if (a < varis) { yuru(c, p.i, p.g, (a - yola) * v, 0, 0, yagis); return; }
  const farz = kamet + zar(n, 5) * 0.7, bitis = farz + namazSuresi(rekat, FARZ_KIYAM);
  if (a < kamet - 9) {
    const u = a - varis - 7;
    if (cuma ? a > 60 : varis > kamet - 120 || u < 0) { kilan(c, p.i, p.x, p.y, KADE, t, 1); return; }
    const d = namazDurusu(u, 2, SUNNET_KIYAM);
    kilan(c, p.i, p.x, p.y, d === BITTI ? KADE : d, t, 1);
    return;
  }
  if (a < farz) { dur(c, p.i, p.x, p.y, 1, -1, t, 1); return; }
  if (a < bitis) { kilan(c, p.i, p.x, p.y, namazDurusu(a - farz, rekat, FARZ_KIYAM), t, 1); return; }
  // tesbihat; ardından arka saflardan başlayarak dağılırlar, kimi son sünneti kılar
  let kalk = bitis + 85 + (adet - 1 - n) * 4 + zar(n, 9) * 16;
  if (NAMAZ[vakit][3] && zar(n, vakit + 3) < 0.6) {
    const u = a - bitis - 22 - zar(n, 2) * 10, sure = namazSuresi(2, SUNNET_KIYAM);
    if (u > 0 && u < sure) { kilan(c, p.i, p.x, p.y, namazDurusu(u, 2, SUNNET_KIYAM), t, 1); return; }
    kalk = Math.max(kalk, bitis + 34 + sure + 30);
  }
  if (a < kalk) { kilan(c, p.i, p.x, p.y, KADE, t, 1); return; }
  const m = (a - kalk) * v;
  if (m < p.d.u[son]) yuru(c, p.i, p.d, m, 0, 0, yagis);
};
const cemaat = (c: Cikti, vakit: number, a: number, cuma: boolean, t: number, yagis: boolean) => {
  'worklet';
  // önce caminin içi dolar; geç kalanlar revaklarda saf tutar, birkaç kişi de avludaki halılarda. Yağmurda halılar boş kalır
  const farz = cuma ? HUTBE + 60 : NAMAZ[vakit][2], dagilis = farz + namazSuresi(cuma ? 2 : NAMAZ[vakit][1], FARZ_KIYAM) + 90;
  for (let n = 0; n < 14; n++) {
    const y = ICERI[n % 2], i = ERKEKLER[(n * 3 + vakit) % ERKEKLER.length], v = K[i].hiz * 1.25 * buyukluk(1900), g = a + 325 - n * 19 - zar(n, vakit) * 8, d = a - dagilis - n * 12;
    if (g > 0 && g * v < y.g.u[y.g.u.length - 1]) yuru(c, i, y.g, g * v, 0, 0, yagis);
    else if (d > 0 && d * v < y.d.u[y.d.u.length - 1]) yuru(c, i, y.d, d * v, 0, 0, yagis);
  }
  for (let n = 0; n < SAF.length; n++) if (!yagis || !SAF[n].hali) cemaattenBiri(c, SAF[n], n, SAF.length, a, vakit, cuma, t, yagis);
  // hanımlar kametten önce içeri girer, namaz ve tesbihattan sonra teker teker çıkar
  const kamet = cuma ? HUTBE + 60 : NAMAZ[vakit][2], cikis = kamet + namazSuresi(cuma ? 2 : NAMAZ[vakit][1], FARZ_KIYAM) + 95, son = KADIN_YOL.g.u[KADIN_YOL.g.u.length - 1];
  for (let n = 0; n < KADIN_KIM.length; n++) {
    const i = KADIN_KIM[n], v = K[i].hiz * 1.12 * buyukluk(1900), g = a - (Math.min(kamet, 420) - 25 - (KADIN_KIM.length - 1 - n) * 32 - zar(n, vakit) * 10) + son / v, d = a - cikis - n * 11 - zar(n, 9) * 6;
    if (g > 0 && g * v < son) yuru(c, i, KADIN_YOL.g, g * v, 0, 0, yagis);
    else if (d > 0 && d * v < son) yuru(c, i, KADIN_YOL.d, d * v, 0, 0, yagis);
  }
};

// ——— vakit içinde tek başına kılanlar
const tekYer = (ad: (typeof KISILER)[number], x: number, y: number, tur: Tur | 'icerde', sure: number, ofset: number, abdest: boolean) => {
  const p = tur === 'icerde' ? [] : yereYol(tur, x, y);
  return { i: kim(ad), x, y, sure, ofset, abdest, icerde: tur === 'icerde', acikta: tur === 'hali', ...(tur === 'icerde' ? KADIN_YOL : gidis([...KAPI, ...p])), a: gidis([...KAPI, [652, 1792, 1]]), ad: yol([[652, 1792, 1], ...p]) };
};
/** Yalnızca serili halılarda ve revaklarda kılınır */
export const TEKLER = [
  tekYer('e4', ...HALIDA(1, 0.3), 'hali', 430, 0, true), tekYer('e9', ...HALIDA(0, 0.5), 'hali', 520, 190, false), tekYer('e6', 1000, 1641, 'on', 610, 350, true), tekYer('k3', 998, 1606, 'icerde', 470, 90, false),
  tekYer('e8', ...HALIDA(2, 0.55), 'hali', 560, 410, true), tekYer('k5', 998, 1606, 'icerde', 590, 300, false), tekYer('e3', 586, 1596, 'sol', 680, 520, false), tekYer('k6', 998, 1606, 'icerde', 640, 480, false), tekYer('e1', ...HALIDA(1, 0.75), 'hali', 740, 230, false),
  tekYer('e13', 808, 1582, 'on', 700, 60, true),
];
/** Bu saatte tek başına namaz kılınır mı; kerahat vakitlerinde kimse durmaz. 0..1 */
export const tekNamazOlasiligi = (s: number, v: SehirVakti) => {
  'worklet';
  const [imsak, gunes, ogle, , aksam, yatsi] = v.e;
  if (s > gunes - 420 && s < gunes + 2700) return 0;           // güneş doğarken
  if (s > ogle - 2400 && s < ogle) return 0;                     // tam tepedeyken
  if (s > aksam - 2700 && s < aksam) return 0;                   // batarken
  if (s < imsak - 5400 || s > yatsi + 5400) return s > imsak - 10800 && s < imsak ? 0.35 : 0.1;
  if (s < imsak) return 0.42;                                    // teheccüd
  if (s < ogle - 2400 && s > gunes) return 0.4;                  // kuşluk
  if (s > yatsi + 2700) return 0.3;
  return 0.85;
};
const tekKilanlar = (c: Cikti, s: number, v: SehirVakti, t: number, hizli: boolean, yagis: boolean) => {
  'worklet';
  for (let n = 0; n < TEKLER.length; n++) {
    const p = TEKLER[n];
    if (yagis && p.acikta) continue;                          // yağmurda yalnızca kapalı yerler
    const d = Math.floor((t + p.ofset) / p.sure), u = t + p.ofset - d * p.sure, s0 = hizli ? s : (s - u + 86400) % 86400;
    if (zar(n + 31, d) > tekNamazOlasiligi(s0, v) || cemaatAni(s0 + 60, v, hizli)[0] >= 0 || cemaatAni(s0 + 260, v, hizli)[0] >= 0) continue;
    const hiz = K[p.i].hiz * 1.1 * buyukluk(1880), ab = p.abdest ? p.a.g : p.g, l1 = ab.u[ab.u.length - 1] / hiz;
    if (u < l1) { yuru(c, p.i, ab, u * hiz, 0, 0, yagis); continue; }
    let w = u - l1;
    if (p.abdest) {
      if (w < 16) { otur(c, p.i, 652, 1792, 1, -1, t, 1, 0, 0.05); continue; }   // şadırvanda abdest
      w -= 16;
      const l2 = p.ad.u[p.ad.u.length - 1] / hiz;
      if (w < l2) { yuru(c, p.i, p.ad, w * hiz); continue; }
      w -= l2;
    }
    const rekat = zar(n, d + 7) < 0.55 ? 2 : 4, sure = namazSuresi(rekat, SUNNET_KIYAM);
    if (p.icerde && w < sure + 26) continue;                    // hanımlar caminin içinde, görünmeden kılar
    if (w < sure) { kilan(c, p.i, p.x, p.y, namazDurusu(w, rekat, SUNNET_KIYAM), t, 1); continue; }
    w -= sure;
    if (w < 26) { kilan(c, p.i, p.x, p.y, KADE, t, 1); continue; }
    w -= 26;
    if (w * hiz < p.d.u[p.d.u.length - 1]) yuru(c, p.i, p.d, w * hiz, 0, 0, yagis);
  }
};

// ——— sohbet halkaları
type Halka = { x: number; y: number; rx: number; ry: number; giris: Nokta[]; k: number; rahle: boolean };
const AGAC_ALTI: Halka = { x: 1292, y: 1974, rx: 112, ry: 60, giris: BAHCE, k: 2, rahle: true };
const AVLU_HALI: Halka = { x: 579, y: 1712, rx: 62, ry: 30, giris: KAPI, k: 1, rahle: false };
/** Hoca derse caminin kapısından gelir, vakit yaklaşınca yine camiye döner */
const CAMIDEN: Nokta[] = [...ters([...BASAMAK.slice(2), ...ESIK]), [960, 1760, 1], [1024, 1846, 1], [1062, 1886, 1], [1106, 1908, 2]];
const halkaKur = (h: Halka, adlar: (typeof KISILER)[number][], bas: number) => adlar.map((ad, n) => {
  const a = bas + (n / adlar.length) * Math.PI * 2, x = h.x + Math.cos(a) * h.rx, y = h.y + Math.sin(a) * h.ry;
  return { i: kim(ad), x, y, dx: h.x - x, dy: h.y - y, k: h.k, rahle: h.rahle, ...gidis([...(ad === 'imam' ? CAMIDEN : h.giris), [x, y, h.k]]) };
});
type Uye = ReturnType<typeof halkaKur>[number];
const COCUK_HALKA = halkaKur(AGAC_ALTI, ['imam', 'c1', 'c5', 'e6', 'c2', 'c3', 'c1', 'c5'], -0.95), AKSAM_HALKA = halkaKur(AGAC_ALTI, ['imam', 'e8', 'e1', 'e9', 'e4', 'e5', 'e10', 'e2'], -0.95);
const ERKEK_HALKA = halkaKur(AVLU_HALI, ['e7', 'e4', 'e10', 'e6', 'e3'], -1.2);
/** Halkaların toplanma ve dağılma saatleri: sabahtan başlar, namazlarda ara verir, yatsıdan sonra dağılır */
export const halkaSaatleri = (v: SehirVakti) => {
  const [, gunes, ogle, ikindi, aksam, yatsi] = v.e, uzun = (l: [number, number][]) => l.filter(([a, b]) => b - a > 900);
  const gece = Math.min(yatsi + 4200, 86400 - 600);
  return {
    cocuk: uzun([[gunes + 2700, ogle - 420], [ogle + 1500, ikindi - 420], [ikindi + 1500, aksam - 900]]), aksam: uzun([[aksam + 1200, yatsi - 420], [yatsi + 1260, gece]]),
    erkek: uzun([[ikindi + 1700, aksam - 1500], [aksam + 1300, yatsi - 480], [yatsi + 1400, gece - 900]]),
  };
};
export type HalkaSaatleri = ReturnType<typeof halkaSaatleri>;
const halka = (c: Cikti, uyeler: Uye[], saat: [number, number][], s: number, t: number) => {
  'worklet';
  let oturan = 0;
  for (const [bas, son] of saat) {
    if (s < bas - 200 || s > son + 260) continue;
    for (let n = 0; n < uyeler.length; n++) {
      const p = uyeler[n], v = K[p.i].hiz * 1.15 * buyukluk(p.k === 2 ? 2200 : 1880), L = p.g.u[p.g.u.length - 1], gel = bas + n * 13 + zar(n, 3) * 9, git = son + ((n * 5) % uyeler.length) * 11 + zar(n, 4) * 8;
      if (s < gel - L / v) continue;
      if (s < gel) { yuru(c, p.i, p.g, L - (gel - s) * v); continue; }
      if (s < git) {
        oturan++;
        const hoca = n === 0, el = hoca && Math.sin(t * 0.55) + Math.sin(t * 0.23) * 0.6 > 0.35 ? 1 : 0;
        otur(c, p.i, p.x, p.y, p.dx, p.dy, t, p.k, el, hoca ? 0.012 : p.rahle ? 0.045 : 0.022);
        if (p.rahle) koy(c, F.rahle, p.x + p.dx * 0.30, p.y + p.dy * 0.30 + (p.dy > 0 ? 8 : 0), buyukluk(p.y), 2);
        continue;
      }
      if ((s - git) * v < L) yuru(c, p.i, p.d, (s - git) * v);
    }
  }
  return oturan;
};

// ——— sokak
/** Sokağın kalabalığı, 0..1: şafakla canlanır, yatsıdan sonra boşalır */
export const kalabalik = (s: number, v: SehirVakti) => {
  'worklet';
  const [imsak, gunes, , , aksam, yatsi] = v.e, sabah = Math.max(gunes + 5400, 30600);
  const x = [0, imsak - 1800, gunes, sabah, aksam, yatsi + 600, yatsi + 4200, yatsi + 7800], y = [0.05, 0.05, 0.3, 0.92, 1, 0.62, 0.22, 0.06];
  return ara(s, x, y);
};
type Yolcu = { kim: number[]; aralik: number[]; yollar: Yol[]; sure: number; ofset: number; esik: number; saat?: [number, number]; puset?: boolean; hiz?: number; durak?: [number, number] };
const y_ = (adlar: (typeof KISILER)[number][], yollar: Yol[], sure: number, ofset: number, esik: number, ek: Partial<Yolcu> = {}): Yolcu =>
  ({ kim: adlar.map(kim), aralik: adlar.map((_, i) => (i % 2 ? 1 : -1) * 25 * Math.ceil(i / 2) || 0), yollar, sure, ofset, esik, ...ek });
const YOLCULAR: Yolcu[] = [
  y_(['e4', 'k2'], [KALDIRIM_Y, KALDIRIM_T], 96, 0, 0.35), y_(['k1', 'c4'], [KALDIRIM_T, KALDIRIM_Y], 124, 55, 0.5, { puset: true }), y_(['e9', 'baston'], [KALDIRIM_Y, ALT_Y], 131, 88, 0.55),
  y_(['e1'], [KALDIRIM_T, ALT_T, KALDIRIM_Y], 89, 30, 0.12), y_(['k3'], [ALT_Y, KALDIRIM_T], 78, 12, 0.3), y_(['e8'], [KALDIRIM_Y, KALDIRIM_T], 109, 71, 0.6), y_(['e3'], [ALT_T, KALDIRIM_T], 158, 20, 0.45),
  y_(['c5', 'c2', 'c1'], [KALDIRIM_Y, KALDIRIM_T], 83, 40, 0.4, { hiz: 1.45, saat: [27000, 32400] }), y_(['c3', 'c5'], [KALDIRIM_T, KALDIRIM_Y], 97, 61, 0.5, { hiz: 1.5, saat: [52200, 70200] }),
  y_(['e6'], [KOPRU_Y, KOPRU_T], 47, 9, 0.15), y_(['k5', 'k4'], [KOPRU_T, KOPRU_Y], 71, 33, 0.4), y_(['e5'], [KOPRU_T], 88, 60, 0.65), y_(['k6'], [ALT_T, ALT_Y], 67, 41, 0.62), y_(['e10', 'e5'], [ALT_Y, ALT_T], 103, 80, 0.7),
  y_(['simitci'], [KALDIRIM_Y, ALT_Y], 92, 25, 0.1, { saat: [21600, 39600] }), y_(['bekci'], [KALDIRIM_T, ALT_Y, KALDIRIM_Y], 116, 0, 0),
];
const ALISVERIS = [{ i: kim('k4'), c: kim('c4'), sure: 118, ofset: 10, esik: 0.45 }, { i: kim('e2'), c: -1, sure: 149, ofset: 95, esik: 0.5 }];
/** Araba ve yayalar ortak bir düzene uyar: önce arabalar geçer, sonra yayalar karşıya geçerken gelen araba durup bekler */
export const TRAFIK = 52, GECIS_BASI = 32, GECIS_SONU = 42;
/** Yol tek yön, tek şerittir: sol yukarıdan sağ aşağıya, yolun ortasından */
const ARABA_YOLU = yol([[-170, 1722, 2], [30, 1838, 2], [235, 1986, 2], [450, 2136, 2], [640, 2272, 2], [900, 2462, 2], [1200, 2676, 2], [1540, 2918, 2]]);
/** Arabanın yaya geçidinden önce durduğu yer */
const DUR_CIZGISI = ARABA_YOLU.u[3] - 200, ARABA_HIZ = 135, DURAN_BASI = 25.5;
export const arabaYolu = (u: number, durur: boolean) => {
  'worklet';
  if (!durur) return u * ARABA_HIZ;
  const fren = (2 * DUR_CIZGISI) / ARABA_HIZ;                    // durana dek yavaşlar
  if (u < fren) return DUR_CIZGISI * (1 - (1 - u / fren) ** 2);
  const w = u - (GECIS_SONU + 1.5 - DURAN_BASI);
  if (w <= 0) return DUR_CIZGISI;
  return DUR_CIZGISI + (w < 2.4 ? (ARABA_HIZ * w * w) / 4.8 : ARABA_HIZ * (w - 1.2));
};
const SEFER = [{ bas: 0, durur: false }, { bas: 9, durur: false }, { bas: 16, durur: false }, { bas: DURAN_BASI, durur: true }, { bas: 46, durur: false }];
const NINE = kim('nine'), C1 = kim('c1');
const sokak = (c: Cikti, s: number, v: SehirVakti, t: number, hizli: boolean, yagis: boolean, gece: number) => {
  'worklet';
  const [vakit, a] = cemaatAni(s, v, hizli), namazda = vakit >= 0 && a > -60 && a < 760 ? 0.45 : 1;
  for (let n = 0; n < YOLCULAR.length; n++) {
    const y = YOLCULAR[n], d = Math.floor((t + y.ofset) / y.sure), u = t + y.ofset - d * y.sure, s0 = hizli ? s : (s - u + 86400) % 86400, i = y.kim[0];
    if (n === YOLCULAR.length - 1) { if (s0 > v.e[0] - 1800 && s0 < v.e[5] + 4500) continue; }                                       // bekçi: yalnızca gece
    else if (kalabalik(s0, v) * namazda * (yagis ? 0.6 : 1) * (0.8 + zar(n, d) * 0.45) < y.esik + 0.08 || (y.saat && (s0 < y.saat[0] || s0 > y.saat[1]))) continue;
    const r = y.yollar[Math.floor(zar(n + 11, d) * y.yollar.length) % y.yollar.length], hiz = K[i].hiz * (y.hiz ?? 1) * (r === KOPRU_Y || r === KOPRU_T ? 0.52 : 1.38), m = u * hiz, L = r.u[r.u.length - 1];
    if (m > L) continue;
    for (let j = 0; j < y.kim.length; j++) if (m > j * 9) yuru(c, y.kim[j], r, m, y.aralik[j], j * 9, yagis);
    if (y.puset) { const [x, py, dx, , k] = yerinde(r, Math.min(L, m + 34)); koy(c, F.puset[dx >= 0 ? 0 : 1], x, py, buyukluk(py), k); }
    if (n === YOLCULAR.length - 1) { const [x, py, , , k] = yerinde(r, Math.min(L, m + 46)); if (k === 2) koy(c, F.isik, x, py - 34 * buyukluk(py), 1.7 * buyukluk(py), 3); }
  }
  // manava uğrayanlar
  for (let n = 0; n < ALISVERIS.length; n++) {
    const y = ALISVERIS[n], d = Math.floor((t + y.ofset) / y.sure), u = t + y.ofset - d * y.sure, s0 = hizli ? s : (s - u + 86400) % 86400;
    if (kalabalik(s0, v) * namazda < y.esik || s0 < v.e[1] + 3600 || s0 > v.e[4] + 1800) continue;
    const hiz = K[y.i].hiz * 1.38, L = MANAV_G.u[MANAV_G.u.length - 1], g = L / hiz, w = u - g;
    if (w < 0) { yuru(c, y.i, MANAV_G, u * hiz, 0, 0, yagis); if (y.c >= 0 && u * hiz > 26) yuru(c, y.c, MANAV_G, u * hiz, 20, 26); }
    else if (w < 24) { dur(c, y.i, 1338, 2664, 1, -1, t, 2); if (y.c >= 0) dur(c, y.c, 1296, 2650, 1, Math.sin(t * 0.4) > 0.3 ? 1 : -1, t, 2); }
    else if ((w - 24) * hiz < L * 0.999) { yuru(c, y.i, MANAV_D, (w - 24) * hiz, 0, 0, yagis); if (y.c >= 0 && (w - 24) * hiz > 26) yuru(c, y.c, MANAV_D, (w - 24) * hiz, 20, 26); }
  }
  // arabalar
  const d = Math.floor(t / TRAFIK), u = t - d * TRAFIK, yogun = kalabalik(s, v);
  for (let n = 0; n < SEFER.length; n++) {
    const q = SEFER[n];
    for (let o = 0; o < 2; o++) {                                // bir önceki turdan yolda kalan da çizilir
      const w = u - q.bas + o * TRAFIK, tur = d - o, renk = Math.floor(zar(n + 3, tur) * 4) % 4;
      if (w < 0 || zar(n + 50, tur) > 0.05 + yogun * 0.75) continue;
      const m = arabaYolu(w, q.durur), r = ARABA_YOLU;
      if (m > r.u[r.u.length - 1]) continue;
      const [x, y] = yerinde(r, m), b = ara(y, [1690, 2052, 2560], [0.66, 1, 1.2]), titre = Math.sin(t * 21) * 0.25;
      koy(c, F.araba[renk], x, y + titre, b, 2, 0, 14);
      if (gece > 0.15) { koy(c, F.far, x + 118 * b, y + 118 * b, 2.5 * b, 3, 0.68); koy(c, F.isik, x + 24 * b, y + 20 * b, 0.62 * b, 3); koy(c, F.isik, x + 89 * b, y - 4 * b, 0.55 * b, 3); }
    }
  }
  // yaya geçidi: arabalar durunca nineyle torunu geçer
  for (let o = 0; o < 2; o++) {
    const hiz = K[NINE].hiz * 1.38, kaldirimda = GECIT_Y.u[2] / hiz, bas = GECIS_BASI - kaldirimda, w = u - bas + o * TRAFIK, tur = d - o;
    if (w < 0 || tur % 2 || kalabalik((s - w + 86400) % 86400, v) * (yagis ? 0.5 : 1) < 0.5) continue;
    const m = w * hiz;
    if (m < GECIT_Y.u[GECIT_Y.u.length - 1]) { yuru(c, NINE, GECIT_Y, m, 0, 0, yagis); if (m > 6) yuru(c, C1, GECIT_Y, m, 24, 4); }
  }
};

// ——— esnaf, hattat, çeşme başındaki çocuklar, hayvanlar
const SATICI_YOL = gidis([[186, 2092, 2], [264, 2168, 2], [430, 2296, 2], [540, 2400, 2], [506, 2488, 2]]), MANAV_YOL = gidis([...KALDIRIM.slice(0, 13), [1296, 2516, 2]].reverse() as Nokta[]);
const HATTAT_YOL = gidis([...BAHCE.slice(0, 5), [1290, 2400, 1], [1232, 2340, 1], [1140, 2306, 1]]), CIRAK_YOL = gidis([...KALDIRIM.slice(0, 10), [1000, 2350, 1], [1020, 2334, 1]]), COPCU_YOL = gidis([[1490, 2830, 2], [1396, 2722, 2], [1196, 2560, 2], [1130, 2484, 2]]);
const CESME = [{ i: kim('c4'), f: F.comelK, x: 742, y: 2122, sola: false, ofset: 0 }, { i: kim('c2'), f: F.comelE, x: 868, y: 2166, sola: true, ofset: 9 }].map((q) => ({ ...q, ...gidis([...KALDIRIM.slice(0, 8), [q.x - 20, q.y + 36, 2], [q.x, q.y, 2]]) }));
const geliyor = (c: Cikti, i: number, r: { g: Yol; d: Yol }, bas: number, son: number, s: number) => {
  'worklet';
  // işinin başındaysa true; geliyor ya da gidiyorsa yolda çizilir
  const v = K[i].hiz * 1.4, L = r.g.u[r.g.u.length - 1];
  if (s >= bas && s < son) return true;
  if (s >= bas - L / v && s < bas) yuru(c, i, r.g, L - (bas - s) * v);
  else if (s >= son && (s - son) * v < L) yuru(c, i, r.d, (s - son) * v);
  return false;
};
const SATICI = kim('satici'), MANAV = kim('manav'), HATTAT = kim('hattat'), COPCU = kim('copcu'), C3 = kim('c3'), CK4 = kim('c4');
const esnaf = (c: Cikti, s: number, v: SehirVakti, t: number, yagis: boolean) => {
  'worklet';
  const [, gunes, , , aksam] = v.e, kepenk = aksam + 3000;
  if (geliyor(c, SATICI, SATICI_YOL, gunes + 3000, kepenk, s)) koy(c, F.satici[Math.sin(t * 1.1) > 0 ? 1 : 0][Math.sin(t * 0.31) > 0.55 ? 0 : 1], 506, 2488, buyukluk(2400) * 0.94, 2, Math.sin(t * 0.9) * 0.012);
  if (geliyor(c, MANAV, MANAV_YOL, gunes + 2600, kepenk + 700, s)) koy(c, F.manav[Math.sin(t * 0.8 + 2) > 0.1 ? 1 : 0][Math.sin(t * 0.27 + 1) > -0.3 ? 0 : 1], 1296, 2516, buyukluk(2546) * 0.96, 2, Math.sin(t * 0.8) * 0.012);
  if (geliyor(c, HATTAT, HATTAT_YOL, gunes + 5400, aksam - 1200, s)) otur(c, HATTAT, 1140, 2306, -1, 1, t, 1, Math.sin(t * 0.7) > 0.5 ? 1 : 0, 0.014);
  if (geliyor(c, CK4, CIRAK_YOL, gunes + 6600, aksam - 1500, s)) dur(c, CK4, 1020, 2334, 1, Math.sin(t * 0.23) > 0.8 ? 1 : -1, t, 1);
  if (geliyor(c, C3, CIRAK_YOL, gunes + 6660, aksam - 1480, s)) otur(c, C3, 1080, 2384, 1, -1, t, 1, 0, 0.03);
  // çöpçü sabah ve ikindiden sonra kaldırım kenarını süpürür
  for (let n = 0; n < 2; n++) {
    const bas = n ? v.e[3] + 1800 : gunes - 1200, son = bas + (n ? 4200 : 7800);
    if (geliyor(c, COPCU, COPCU_YOL, bas, son, s)) {
      const u = (s - bas) / 170, g = u % 2, k = g > 1 ? 2 - g : g, f = Math.floor(t * 4) % 6;
      koy(c, F.supur[f > 3 ? 6 - f : f][g > 1 ? 1 : 0], 1130 - 250 * k, 2484 - 170 * k, buyukluk(2400), 2);
    }
  }
  if (yagis) return;
  // çeşme: birkaç dakikada bir su doldurmaya gelirler
  for (let n = 0; n < CESME.length; n++) {
    const q = CESME[n], d = Math.floor((s + 100 * n) / 420), bas = d * 420 - 100 * n + 90;
    if (bas < gunes + 7200 || bas > aksam - 1500 || zar(n + 70, d) > 0.8) continue;
    if (geliyor(c, q.i, q, bas, bas + 150 + zar(n, d) * 60, s)) koy(c, q.f[Math.sin(t * 2.1 + n) > 0 ? 1 : 0][q.sola ? 1 : 0], q.x, q.y, buyukluk(q.y), 2);
  }
};
const HAYVAN = [{ f: F.kedi, r: [ALT_Y, ALT_T], sure: 74, ofset: 20, b: 1 }, { f: F.tekir, r: [KALDIRIM_Y, KALDIRIM_T], sure: 137, ofset: 70, b: 1 }, { f: F.kopek, r: [KALDIRIM_T, KALDIRIM_Y], sure: 171, ofset: 120, b: 1 }];
const DERE = yol([[474, 1294, 1], [492, 1324, 1], [456, 1358, 1], [418, 1384, 1]]);
const hayvanlar = (c: Cikti, s: number, v: SehirVakti, t: number, yagis: boolean) => {
  'worklet';
  if (!yagis) for (let n = 0; n < HAYVAN.length; n++) {
    const h = HAYVAN[n], d = Math.floor((t + h.ofset) / h.sure), u = t + h.ofset - d * h.sure, r = h.r[d % 2], L = r.u[r.u.length - 1];
    // birkaç adım atar, durup bakınır
    const tam = Math.floor(u / 9), kal = u - tam * 9, m = (tam * 6 + Math.min(6, kal)) * 46, yurur = kal < 6;
    if (m > L) continue;
    const [x, y, dx, dy, k] = yerinde(r, m), b = buyukluk(y);
    koy(c, h.f[yurur ? Math.floor(m / (7 * b)) % 4 : 1][dx >= 0 ? 0 : 1], x - (dy > 0 ? 18 : -18) * b, y + 14 * b, b * h.b, k);
  }
  const gunduz = s > v.e[1] - 900 && s < v.e[4] + 300;
  if (gunduz && !yagis) for (let n = 0; n < 6; n++) {
    // güvercinler yemden yeme seker
    const sure = 5 + n * 0.7, d = Math.floor(t / sure), u = Math.min(1, ((t - d * sure) / sure) * 5), kose = (j: number): [number, number] => [850 + zar(n, j) * 120, 2204 + zar(n + 9, j) * 66], a = kose(d - 1), b = kose(d), x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u;
    koy(c, F.guvercin[u >= 1 && Math.sin(t * 5.2 + n * 2) > 0.1 ? 1 : 0][b[0] >= a[0] ? 0 : 1], x, y - (u < 1 ? Math.abs(Math.sin(u * 12.6)) * 7 : 0), 1.05, 2);
  }
  for (let n = 0; n < 3; n++) {
    const g = (t / 96 + n * 0.09) % 2, k = g > 1 ? 2 - g : g, [x, y] = yerinde(DERE, DERE.u[DERE.u.length - 1] * k);
    koy(c, F.ordek[g > 1 ? 0 : 1], x + n * 9 - 8, y + Math.sin(t * 1.3 + n * 2) * 1.1 + n * 4, 0.7 + (y - 1290) / 400, 0, Math.sin(t * 1.1 + n) * 0.03);
  }
};

/** Mahallenin o andaki hali: çizilecek figürler, uzaktan yakına sıralı */
export const sehirAni = (t: number, s: number, v: SehirVakti, h: HalkaSaatleri, gece: number, yagis: boolean, hizli: boolean): Yer[] => {
  'worklet';
  const c: Cikti = [], [vakit, a] = cemaatAni(s, v, hizli);
  if (vakit >= 0) cemaat(c, vakit, a, v.cuma && vakit === 1, t, yagis);
  tekKilanlar(c, s, v, t, hizli, yagis);
  if (!yagis) {
    const n = halka(c, COCUK_HALKA, h.cocuk, s, t) + halka(c, AKSAM_HALKA, h.aksam, s, t), m = halka(c, ERKEK_HALKA, h.erkek, s, t);
    // gece halkaların ortasında fener yanar
    if (gece > 0.15) { const p = 1 + Math.sin(t * 7) * 0.02 + Math.sin(t * 11.3) * 0.015; if (n > 2) koy(c, F.isik, AGAC_ALTI.x, AGAC_ALTI.y + 4, 7.4 * p, 3); if (m > 2) koy(c, F.isik, AVLU_HALI.x, AVLU_HALI.y - 4, 4.4 * p, 3); }
  }
  sokak(c, s, v, t, hizli, yagis, gece);
  esnaf(c, s, v, t, yagis);
  hayvanlar(c, s, v, t, yagis);
  return c.sort((p, q) => p.z - q.z);
};

// ——— figürlerin arkasından geçtiği yapılar, katman katman
const z = (f: number, x: number, y: number, l: [number, number][]): [number, number][] => l.map(([a, b]) => [x + a / f, y + b / f]);
const Z1 = (...l: [number, number][]) => z(1.7, 400, 1440, l), T1 = (...l: [number, number][]) => z(1.3, 0, 1340, l), T2 = (...l: [number, number][]) => z(1.05, 0, 1850, l), Z4 = (...l: [number, number][]) => z(1.4, 900, 1700, l);
const dik = (a: number, b: number, c: number, d: number): [number, number][] => [[a, b], [c, b], [c, d], [a, d]];
const KAPI_YAPISI = [T1([525, 510], [590, 483], [740, 545], [672, 585]), T1([530, 520], [570, 560], [570, 750], [535, 735]), T1([530, 512], [672, 584], [672, 640], [640, 610], [605, 588], [570, 625], [545, 640]), T1([642, 600], [672, 584], [730, 562], [730, 645], [686, 655], [686, 805], [648, 795])];
const SELVI = T1([515, 80], [535, 170], [560, 270], [582, 420], [575, 500], [525, 555], [480, 520], [455, 440], [475, 300], [490, 180]);
export const ENGEL: [number, number][][][] = [
  [
    ...KAPI_YAPISI, SELVI,
    Z1([405, 310], [440, 295], [460, 270], [490, 245], [540, 238], [560, 190], [575, 238], [640, 250], [670, 295], [715, 330], [715, 352], [690, 395], [692, 520], [722, 540], [722, 560], [600, 578], [500, 575], [408, 530], [410, 500], [430, 490], [430, 392], [405, 352]),
    dik(525, 1520, 539, 1626), dik(610, 1498, 627, 1600), dik(440, 1530, 454, 1668), [[426, 1525], [447, 1536], [700, 1468], [700, 1430], [450, 1430]],
    dik(703, 1440, 721, 1565), dik(775, 1475, 791, 1587), dik(854, 1505, 874, 1617), dik(948, 1522, 965, 1643), dik(1034, 1552, 1052, 1669), dik(1126, 1575, 1148, 1699),
    Z1([536, 160], [645, 196], [645, 246], [536, 208]), Z1([665, 205], [775, 240], [775, 285], [665, 250]), Z1([960, 296], [1080, 332], [1080, 378], [960, 342]), Z1([1110, 345], [1238, 384], [1238, 428], [1110, 392]),
    T1([288, 104], [345, 88], [400, 88], [460, 110], [498, 137], [498, 185], [288, 185]), T1([415, 190], [715, 78], [900, 130], [900, 160], [570, 250]),
  ],
  [
    ...KAPI_YAPISI, SELVI, [[527, 1836], [560, 1838], [608, 1858], [669, 1850], [754, 1855], [800, 1880], [835, 1862], [992, 1824], [1010, 1832], [1010, 1890], [850, 2000], [527, 2000]],
    [[1041, 1802], [1050, 1795], [1165, 1728], [1200, 1740], [1200, 1800], [1085, 1888], [1041, 1888]],
    Z4([195, 842], [258, 794], [427, 872], [427, 886], [352, 930], [195, 858]), Z4([120, 590], [143, 590], [143, 862], [120, 862]), Z4([440, 770], [468, 770], [468, 1026], [440, 1026]), Z4([388, 935], [434, 935], [434, 1020], [388, 1020]),
    T2([1025, 285], [1080, 245], [1150, 215], [1230, 210], [1320, 245], [1400, 290], [1400, 350], [1300, 415], [1245, 400], [1030, 312]),
  ],
  [
    T1([240, 300], [270, 235], [330, 212], [395, 235], [432, 300], [440, 355], [400, 405], [355, 410], [350, 470], [335, 470], [330, 408], [250, 385], [232, 340]),
    T2([0, 75], [65, 42], [118, 85], [252, 186], [232, 205], [232, 312], [292, 350], [292, 480], [246, 532], [212, 532], [190, 540], [0, 620]), T2([280, 490], [345, 445], [475, 508], [472, 528], [428, 556], [428, 600], [520, 650], [520, 714], [400, 690], [280, 560]),
    T2([500, 770], [665, 600], [712, 606], [942, 690], [1106, 796], [1086, 804], [1086, 930], [500, 930]), T2([1135, 846], [1155, 818], [1176, 846], [1166, 884], [1164, 930], [1148, 930], [1145, 884]),
    T2([1025, 285], [1080, 245], [1150, 215], [1230, 210], [1320, 245], [1400, 290], [1400, 350], [1300, 400], [1245, 385], [1030, 300]),
  ],
];
