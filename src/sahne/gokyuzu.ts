import { getMoonIllumination, getMoonTimes, getPosition, getTimes } from 'suncalc';
import type { Konum } from '../vakit/hesap';

export type Doku = 'sabah' | 'ogle' | 'ikindi' | 'aksam' | 'gece';
type RGB = [number, number, number];

/** Sahnenin bir andaki hali. Hepsi sürekli değişir; vakitler arasında ani geçiş yoktur. */
export type GokDurumu = {
  /** Yay üzerindeki yer: 0 = sol ufuk (doğuş), 1 = sağ ufuk (batış); dışına taşarsa ufkun altında */
  gunesT: number;
  ayT: number;
  /** 0 yeni ay, 0.5 dolunay */
  ayEvre: number;
  ayIsik: number;
  gunesYukseklik: number;
  /** 0 gündüz, 1 tam gece */
  gece: number;
  /** Güneş ufka yakınken 1 */
  alcak: number;
  dokuA: Doku;
  dokuB: Doku;
  dokuKarisim: number;
  ust: RGB; orta: RGB; alt: RGB; ufuk: RGB;
  bulutIsik: RGB; bulutGolge: RGB;
  gunesRenk: RGB;
};

type Kare = {
  y: number; // güneş yüksekliği (derece)
  doku: Doku;
  renk: [ust: string, orta: string, alt: string, ufuk: string, bulutIsik: string, bulutGolge: string, gunes: string];
};

// Renkler tasarım görselindeki dört panelden ve ana resimden örneklendi.
const SABAH: Kare[] = [
  { y: -16, doku: 'gece', renk: ['#0a1730', '#13284c', '#213f69', '#2f5079', '#4c6488', '#1d3154', '#ffd9a0'] },
  { y: -9, doku: 'gece', renk: ['#16264c', '#2c416f', '#545f8c', '#86799a', '#7f7fa3', '#33426c', '#ffd0a0'] },
  { y: -3, doku: 'sabah', renk: ['#6a78a8', '#9d95bb', '#dba9ae', '#f8bd98', '#f3bfae', '#8d83ad', '#ffcf94'] },
  { y: 3, doku: 'sabah', renk: ['#a9abd0', '#d4b6cb', '#f7c8ac', '#ffdf9f', '#ffe3bd', '#cfa5b6', '#fff0bd'] },
  { y: 11, doku: 'sabah', renk: ['#7fa9da', '#a9c4e2', '#e2d7cd', '#fbe6bd', '#fff3dc', '#c6bccd', '#fff6d4'] },
  { y: 22, doku: 'ogle', renk: ['#3f8dd2', '#68abe2', '#a3cef0', '#d3e7f4', '#fffefb', '#b5c5dc', '#fffbe8'] },
];
const AKSAM: Kare[] = [
  { y: 23, doku: 'ogle', renk: SABAH[5].renk },
  { y: 12, doku: 'ikindi', renk: ['#5b8dc4', '#86abd0', '#dfc6ac', '#fcd28f', '#fff0cd', '#cfa9a6', '#fff3c4'] },
  { y: 3, doku: 'aksam', renk: ['#8e7f9c', '#cf927f', '#f2a064', '#ffc062', '#ffcb8d', '#b7706d', '#ffe7a0'] },
  { y: -3, doku: 'aksam', renk: ['#4e4a78', '#8d6484', '#d57e69', '#f79d5c', '#ee9c7c', '#75517a', '#ffc878'] },
  { y: -9, doku: 'gece', renk: ['#152549', '#2a3c69', '#51557f', '#8a6c80', '#7a6c90', '#2c3961', '#ffc080'] },
  { y: -16, doku: 'gece', renk: SABAH[0].renk },
];

const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;
const karis = (a: RGB, b: RGB, t: number) => a.map((v, i) => v + (b[i] - v) * t) as RGB;
const kis = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const yumusak = (a: number, b: number, x: number) => {
  const t = kis((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const SAAT = 3_600_000;

/** Şu anı kapsayan doğuş → batış aralığındaki oran; yoksa en yakın aralığın dışına taşan oran */
function yayOrani(an: number, araliklar: [number, number][]) {
  let enIyi = -1;
  let uzak = Infinity;
  for (const [d, b] of araliklar) {
    const t = (an - d) / (b - d);
    if (t >= 0 && t <= 1) return t;
    const u = t < 0 ? -t : t - 1;
    if (u < uzak) { uzak = u; enIyi = t; }
  }
  return enIyi;
}

const onbellek = new Map<string, { gunes: [number, number][]; ay: [number, number][]; ogleY: number }>();
function dogusBatis(an: number, { enlem, boylam }: Konum) {
  const gun = Math.floor(an / (24 * SAAT));
  const anahtar = `${gun}|${enlem.toFixed(2)}|${boylam.toFixed(2)}`;
  const var_ = onbellek.get(anahtar);
  if (var_) return var_;
  const gunes: [number, number][] = [];
  const olay: { t: number; dogus: boolean }[] = [];
  let ogleY = 45;
  for (let i = -2; i <= 2; i++) {
    const d = new Date((gun + i) * 24 * SAAT + 12 * SAAT);
    const t = getTimes(d, enlem, boylam);
    const ogle = t.solarNoon.getTime();
    gunes.push([t.sunrise?.getTime() ?? ogle - 6 * SAAT, t.sunset?.getTime() ?? ogle + 6 * SAAT]);
    if (i === 0) ogleY = getPosition(t.solarNoon, enlem, boylam).altitude;
    const m = getMoonTimes(d, enlem, boylam);
    if (m.rise) olay.push({ t: m.rise.getTime(), dogus: true });
    if (m.set) olay.push({ t: m.set.getTime(), dogus: false });
  }
  olay.sort((a, b) => a.t - b.t);
  const ay: [number, number][] = [];
  for (let i = 0; i + 1 < olay.length; i++)
    if (olay[i].dogus && !olay[i + 1].dogus) ay.push([olay[i].t, olay[i + 1].t]);
  const sonuc = { gunes, ay, ogleY };
  if (onbellek.size > 8) onbellek.clear();
  onbellek.set(anahtar, sonuc);
  return sonuc;
}

export type AyModu = 'herGece' | 'gercek';

export function gokDurumu(tarih: Date, konum: Konum, ayModu: AyModu): GokDurumu {
  const an = tarih.getTime();
  const db = dogusBatis(an, konum);
  const yuk = getPosition(tarih, konum.enlem, konum.boylam).altitude;
  const gunesT = yayOrani(an, db.gunes);

  // Kışın öğlen güneşi alçakta kalsa da gün ortası "gün ortası" gibi görünsün
  const olcekli = yuk > 0 ? yuk * Math.max(1, 25 / Math.max(6, db.ogleY)) : yuk;
  let ogleden = true;
  for (const [d, b] of db.gunes) {
    const orta = (d + b) / 2;
    if (Math.abs(an - orta) <= 12 * SAAT) ogleden = an < orta;
  }
  const kareler = ogleden ? SABAH : [...AKSAM].reverse();
  let i = 0;
  while (i < kareler.length - 2 && olcekli > kareler[i + 1].y) i++;
  const a = kareler[i];
  const b = kareler[i + 1];
  const t = kis((olcekli - a.y) / (b.y - a.y));
  const r = a.renk.map((h, n) => karis(hex(h), hex(b.renk[n]), t));

  const isik = getMoonIllumination(tarih);
  let ayT: number;
  if (ayModu === 'gercek') {
    ayT = db.ay.length ? yayOrani(an, db.ay) : -1;
  } else {
    // Her gece görünen ay: gün batımında soldan doğar, gün doğumunda sağdan batar
    const geceler = db.gunes.slice(0, -1).map(([, batis], n) => [batis, db.gunes[n + 1][0]] as [number, number]);
    ayT = yayOrani(an, geceler);
  }
  return {
    gunesT, ayT,
    ayEvre: isik.phase,
    ayIsik: isik.fraction,
    gunesYukseklik: yuk,
    gece: 1 - yumusak(-13, -3, yuk),
    alcak: yumusak(-9, -1, yuk) * (1 - yumusak(6, 20, olcekli)),
    dokuA: a.doku, dokuB: b.doku, dokuKarisim: t,
    ust: r[0], orta: r[1], alt: r[2], ufuk: r[3], bulutIsik: r[4], bulutGolge: r[5], gunesRenk: r[6],
  };
}

const EVRE = ['Yeni ay', 'Hilal', 'İlk dördün', 'Şişkin ay', 'Dolunay', 'Şişkin ay', 'Son dördün', 'Hilal'];
export const evreAdi = (p: number) => EVRE[Math.round(p * 8) % 8];
