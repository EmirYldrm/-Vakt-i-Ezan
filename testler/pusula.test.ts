import assert from 'node:assert/strict';
import test from 'node:test';
import { aciFarki, ekranaCevir, manyetikAlan, manyetikYon, Pusula, type Vektor } from '../src/pusula/hesap';
import { kibleAcisi } from '../src/vakit/hesap';
import { SEHIRLER } from '../src/veri/sehirler';

const RAD = Math.PI / 180;
const IST = { enlem: 41.0082, boylam: 28.9784 };
const AN = new Date('2026-12-14T09:00:00Z');
const yer = manyetikAlan(IST, AN);

/** Sanal telefon: `yon` manyetik kuzeye göre, `dik` 0 = masada yatık, 90 = dik, `yan` sağa yatma */
function telefon(yon: number, dik: number, yan: number, alan = yer, ek: Vektor = { x: 0, y: 0, z: 0 }) {
  // Dünya (doğu, kuzey, yukarı) vektörünü telefon eksenlerine çevir: önce yön, sonra dikme, sonra yana yatma
  const cevir = ([d, k, u]: number[]): Vektor => {
    const a = yon * RAD, b = dik * RAD, c = yan * RAD;
    const x1 = d * Math.cos(a) - k * Math.sin(a), y1 = d * Math.sin(a) + k * Math.cos(a);
    const y2 = y1 * Math.cos(b) + u * Math.sin(b), z2 = -y1 * Math.sin(b) + u * Math.cos(b);
    return { x: x1 * Math.cos(c) - z2 * Math.sin(c), y: y2, z: x1 * Math.sin(c) + z2 * Math.cos(c) };
  };
  const m = cevir([0, alan.siddet * Math.cos(alan.egim * RAD), -alan.siddet * Math.sin(alan.egim * RAD)]);
  return { yukari: cevir([0, 0, 1]), alan: { x: m.x + ek.x, y: m.y + ek.y, z: m.z + ek.z } };
}
/** Her çalıştırmada aynı sonucu veren rastgele sayı */
function rastgele(tohum: number) {
  let s = tohum;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return () => Math.sqrt(-2 * Math.log(r())) * Math.cos(2 * Math.PI * r());
}

test('manyetik model: WMM2025 resmî deneme noktaları', () => {
  // NOAA'nın yayımladığı tablodan: yıl, enlem, boylam, sapma, eğim (deniz seviyesine indirildiği için pay bırakılır)
  for (const [enlem, boylam, sapma, egim] of [[43, 93, 0.5, 64.1], [-33, 109, -5.49, -67.5], [-50, -103, 27.96, -54.89], [-29, -110, 15.74, -38.25]]) {
    const a = manyetikAlan({ enlem, boylam }, new Date('2025-01-01T00:00:00Z'));
    assert.ok(Math.abs(a.sapma - sapma) < 0.4 && Math.abs(a.egim - egim) < 0.4, JSON.stringify([enlem, boylam, a]));
  }
  for (const s of SEHIRLER.filter((x) => x.ulke === 'Türkiye')) {
    const a = manyetikAlan(s, AN);
    assert.ok(a.sapma > 4.5 && a.sapma < 7.5, `${s.ad} ${a.sapma}`);
  }
});
test('manyetik model: bozuk ya da modelin süresini aşan tarihte de çalışır', () => {
  for (const t of [new Date(0), new Date('2040-01-01'), new Date(NaN)]) assert.ok(Math.abs(manyetikAlan(IST, t).sapma - 6) < 1);
});

test('yön: yatık, eğik ve dik tutuşta, her yöne doğru', () => {
  for (let yon = 0; yon < 360; yon += 15) for (const dik of [0, 20, 40, 60, 75, 90, 110]) {
    const { yukari, alan } = telefon(yon, dik, 0);
    assert.ok(Math.abs(aciFarki(manyetikYon(yukari, alan)! - yon)) < 0.01, `yön ${yon} dik ${dik}`);
  }
});
test('yön: telefon yana yatınca kaymaz', () => {
  for (let yon = 0; yon < 360; yon += 30) for (const yan of [-30, -10, 10, 30]) for (const dik of [0, 25, 40]) {
    const { yukari, alan } = telefon(yon, dik, yan);
    assert.ok(Math.abs(aciFarki(manyetikYon(yukari, alan)! - yon)) < 0.01);
  }
});
test('yön: hesaplanamayan ölçümlerde null', () => {
  const o = { x: 0, y: 0, z: 0 };
  assert.equal(manyetikYon(o, { x: 1, y: 2, z: 3 }), null);
  assert.equal(manyetikYon({ x: 0, y: 0, z: 1 }, o), null);
  assert.equal(manyetikYon({ x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -40 }), null);
});
test('yön: doğal duruşu yatay olan tablette ekrana göre hesaplanır', () => {
  // Cihaz saat yönünün tersine çevrilince (ROTATION_90) sağ kenarı üste gelir
  const { yukari, alan } = telefon(200, 0, 0);
  for (const aci of [90, 180, 270]) {
    const y = manyetikYon(ekranaCevir(yukari, aci), ekranaCevir(alan, aci))!;
    assert.ok(Math.abs(aciFarki(y - (200 + aci))) < 0.01, `${aci}: ${y}`);
  }
});

const calistir = (p: Pusula, sure: number, bas: number, uret: (ms: number) => ReturnType<typeof telefon>, gurultu = rastgele(7)) => {
  const l: { ms: number; yon: number; zayif: boolean }[] = [];
  for (let ms = 0; ms <= sure; ms += 40) {
    const { yukari, alan } = uret(ms);
    const g = (v: Vektor, m: number) => ({ x: v.x + gurultu() * m, y: v.y + gurultu() * m, z: v.z + gurultu() * m });
    p.ivme(g(yukari, 0.02), bas + ms);
    const o = p.manyetik(g(alan, 1.2), bas + ms);
    if (o) l.push({ ms, ...o });
  }
  return l;
};
test('pusula: gerçek kuzeye göre, elde titrerken 2 dereceden az oynar', () => {
  const l = calistir(new Pusula(yer), 8000, 1e6, () => telefon(145, 25, 5)).filter((x) => x.ms > 1500);
  const hatalar = l.map((x) => Math.abs(aciFarki(x.yon - (145 + yer.sapma))));
  assert.ok(Math.max(...hatalar) < 2, `en büyük hata ${Math.max(...hatalar)}`);
  assert.ok(l.every((x) => !x.zayif));
});
test('pusula: kullanıcı dönünce yarım saniyede yetişir', () => {
  const l = calistir(new Pusula(yer), 4000, 1e6, (ms) => telefon(ms < 2000 ? 10 : 130, 20, 0));
  const son = l.find((x) => x.ms >= 2500)!;
  assert.ok(Math.abs(aciFarki(son.yon - (130 + yer.sapma))) < 6, `${son.yon}`);
});
test('pusula: metal yanında uyarır, uzaklaşınca uyarı kalkar', () => {
  const l = calistir(new Pusula(yer), 10000, 1e6, (ms) => telefon(80, 20, 0, yer, ms > 2000 && ms < 5000 ? { x: -30, y: -10, z: 15 } : undefined));
  const z = (ms: number) => l.find((x) => x.ms >= ms)!.zayif;
  assert.deepEqual([z(1900), z(4500), z(9500)], [false, true, false]);
});
test('pusula: mıknatıslı kılıf, kendini gizlediği yönde bile telefon çevrilince yakalanır', () => {
  // Bu mıknatıs 80° yönünde alanın şiddetini bozmadan yalnızca yönünü çevirir; tek duruşta anlaşılamaz
  const l = calistir(new Pusula(yer), 8000, 1e6, (ms) => telefon(80 + Math.max(0, ms - 2000) / 1000 * 30, 20, 0, yer, { x: 40, y: -10, z: 0 }));
  assert.ok(!l.find((x) => x.ms >= 1900)!.zayif && l.at(-1)!.zayif);
});
test('pusula: tek bir bozuk ölçüm uyarı çıkarmaz', () => {
  const l = calistir(new Pusula(yer), 4000, 1e6, (ms) => telefon(80, 20, 0, yer, ms === 2000 ? { x: 300, y: 0, z: 0 } : undefined));
  assert.ok(l.every((x) => !x.zayif));
  assert.ok(Math.abs(aciFarki(l.at(-1)!.yon - (80 + yer.sapma))) < 2.5);
});

test('kıble açısı: bilinen şehirler', () => {
  for (const [enlem, boylam, aci] of [[41.0082, 28.9784, 151.6], [39.9334, 32.8597, 160.1], [52.52, 13.405, 136.7], [40.7128, -74.006, 58.5], [-6.2088, 106.8456, 295.1], [-33.8688, 151.2093, 277.5]])
    assert.ok(Math.abs(aciFarki(kibleAcisi({ enlem, boylam }) - aci)) < 0.5, `${enlem},${boylam}: ${kibleAcisi({ enlem, boylam })}`);
});
