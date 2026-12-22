import test from 'node:test';
import assert from 'node:assert/strict';
import halk from '../src/sahne/halk.json';
import { BITTI, cemaatAni, FIGURLER, halkaSaatleri, KADE, kalabalik, KIYAM, namazDurusu, namazSuresi, RUKU, SECDE, sehirAni, tekNamazOlasiligi, type SehirVakti, type Yer } from '../src/sahne/sehirHayati';

const sa = (a: number, b = 0) => a * 3600 + b * 60;
const ADLAR = Object.keys(halk);
const v: SehirVakti = { e: [sa(5, 20), sa(6, 45), sa(13, 5), sa(16, 30), sa(19, 10), sa(20, 30)], cuma: false };
const h = halkaSaatleri(v);
const an = (s: number, t = 1000, ek: { yagis?: boolean; cuma?: boolean; gece?: number } = {}) => sehirAni(t, s, { ...v, cuma: !!ek.cuma }, h, ek.gece ?? 0, !!ek.yagis, false);
const say = (l: Yer[], son: string) => l.filter((y) => ADLAR[y.f].endsWith(son)).length;
const saftakiler = (l: Yer[]) => l.filter((y) => y.x > 740 && y.x < 1075 && y.y > 1700 && y.y < 1880 && y.k < 2);

test('rekâtlar doğru sırayla kılınır: kıyam, rükû, iki secde, ikinci ve son rekâtta oturuş', () => {
  for (const rekat of [2, 3, 4]) {
    const sira: number[] = [];
    for (let u = 0; u < namazSuresi(rekat, 24) + 1; u += 0.25) { const d = namazDurusu(u, rekat, 24); if (sira[sira.length - 1] !== d) sira.push(d); }
    assert.equal(sira.filter((d) => d === RUKU).length, rekat);
    assert.equal(sira.filter((d) => d === SECDE).length, rekat * 2);
    assert.equal(sira[0], KIYAM);
    assert.deepEqual(sira.slice(-2), [KADE, BITTI]);
  }
});
test('cemaat kametle ayağa kalkar, imamla birlikte aynı rüknü eda eder', () => {
  const kamet = v.e[2] + 480;
  assert.ok(saftakiler(an(kamet - 40)).length >= 18);
  for (const [u, ad] of [[15, '/kiyam'], [32, '/ruku'], [42, '/secde']] as const) {
    const l = saftakiler(an(kamet + u));
    assert.equal(l.length, 21, `${ad}: 20 kişi ve imam`);
    assert.ok(l.every((y) => ADLAR[y.f].endsWith(ad)), ad);
  }
  assert.ok(saftakiler(an(kamet + 1000)).length <= 2, 'namazdan sonra dağılırlar');
});
test('her vakit cemaatle kılınır, yağmurda avluda saf kurulmaz', () => {
  for (const [i, bekle] of [[0, 600], [2, 480], [3, 480], [4, 180], [5, 480]]) {
    assert.ok(say(saftakiler(an(v.e[i] + bekle + 12)), '/kiyam') === 21, `vakit ${i}`);
    assert.equal(say(saftakiler(an(v.e[i] + bekle + 12, 1000, { yagis: true })), '/kiyam'), 0);
  }
});
test('hanımlar dışarıda namaz kılmaz: camiye girerken ve çıkarken görünür, namazda görünmezler', () => {
  const hanim = (l: Yer[]) => l.filter((y) => /^(k\d|nine)\//.test(ADLAR[y.f])), kapida = (l: Yer[]) => hanim(l).filter((y) => y.k < 2 && y.x > 850 && y.y < 1765).length;
  for (const cuma of [false, true]) for (const yagis of [false, true]) {
    for (let s = 0; s < 86400; s += 37) for (const y of hanim(an(s, s * 1.37, { cuma, yagis }))) assert.ok(!/\/(kiyam|ruku|secde|kade)$/.test(ADLAR[y.f]), `${s} ${ADLAR[y.f]}`);
    for (const [i, kamet] of [[0, 600], [2, cuma ? 600 : 480], [3, 480], [4, 180], [5, 480]]) {
      let giren = 0, cikan = 0;
      for (let u = -320; u < kamet; u += 3) giren = Math.max(giren, kapida(an(v.e[i] + u, 1000, { cuma, yagis })));
      for (let u = kamet; u < kamet + 170; u += 5) assert.equal(kapida(an(v.e[i] + u, 1000, { cuma, yagis })), 0, `namazda ${i} ${u}`);
      for (let u = kamet + 170; u < 1500; u += 3) cikan = Math.max(cikan, kapida(an(v.e[i] + u, 1000, { cuma, yagis })));
      assert.ok(giren > 0 && cikan > 0, `vakit ${i}: ${giren} girer, ${cikan} çıkar`);
      assert.equal(kapida(an(v.e[i] + 1499, 1000, { cuma, yagis })), 0, 'aralık biterken herkes gitmiş');
    }
  }
});
test('cumada hutbe dinlenir: imam ayakta cemaate dönük, cemaat oturur', () => {
  const l = saftakiler(an(v.e[2] + 520, 1000, { cuma: true }));
  assert.ok(say(l, '/kade') >= 18);
  assert.equal(l.filter((y) => ADLAR[y.f].startsWith('imam/fd')).length, 1);
});
test('kerahat vakitlerinde kimse namaza durmaz, vakit içinde tek tük kılınır', () => {
  for (const s of [v.e[1] + 60, v.e[1] + 2400, v.e[2] - 600, v.e[4] - 900]) {
    assert.equal(tekNamazOlasiligi(s, v), 0);
    for (let t = 0; t < 700; t += 23) { const l = an(s, t); assert.equal(say(l, '/secde') + say(l, '/ruku') + say(l, '/kiyam'), 0, `${s} ${t}`); }
  }
  let toplam = 0, n = 0;
  for (let t = 0; t < 3000; t += 11, n++) { const l = an(sa(14, 40) + t, t); toplam += say(l, '/secde') + say(l, '/ruku') + say(l, '/kiyam') + say(l, '/kade'); }
  assert.ok(toplam / n > 0.5 && toplam / n < 6, `ortalama ${toplam / n}`);
});
test('sohbet halkaları sabahtan başlar, namazda ara verir, gece dağılır', () => {
  const oturan = (s: number) => an(s).filter((y) => /\/o[fb]\d/.test(ADLAR[y.f]) && y.k === 2 && y.x > 1150 && y.y < 2060 && y.y > 1880).length;
  for (const s of [sa(8), sa(11), sa(14), sa(18), sa(20), sa(21, 20)]) assert.equal(oturan(s), 8, `${s / 3600}`);
  for (const s of [v.e[2] + 520, v.e[4] + 200, v.e[5] + 520, sa(23), sa(2)]) assert.equal(oturan(s), 0, `${s / 3600}`);
  const dagilan = oturan(h.aksam[1][1] + 45);
  assert.ok(dagilan > 0 && dagilan < 8, 'bir anda değil, teker teker dağılırlar');
});
test('gündüz sokak canlı, gece ıssız; kimse yerinde donup kalmaz', () => {
  const insan = (s: number) => { let n = 0; for (let t = 0; t < 600; t += 20) n += an(s + t, t).filter((y) => /\/[fb]\d/.test(ADLAR[y.f])).length; return n / 30; };
  assert.ok(insan(sa(11)) > 5, `${insan(sa(11))}`);
  assert.ok(insan(sa(3)) < 2.5, `${insan(sa(3))}`);
  assert.ok(kalabalik(sa(18), v) > 0.9 && kalabalik(sa(2), v) < 0.1);
  for (const s of [sa(10), sa(17), sa(21), sa(3)]) {
    const a = an(s, 500).map((y) => `${y.f},${y.x.toFixed(2)},${y.y.toFixed(2)},${y.a.toFixed(4)}`), b = new Set(an(s + 2, 502).map((y) => `${y.f},${y.x.toFixed(2)},${y.y.toFixed(2)},${y.a.toFixed(4)}`));
    const donuk = a.filter((q) => b.has(q) && !/^(rahle|semsiye)/.test(ADLAR[+q.split(',')[0]]) && !/kedi|tekir|kopek|guvercin/.test(ADLAR[+q.split(',')[0]]));
    assert.deepEqual(donuk.map((q) => ADLAR[+q.split(',')[0]]), []);
  }
});
test('arabalar çarpışmaz ve yaya geçidinden geçenin üstüne gelmez', () => {
  let karsilasma = 0;
  for (let t = 0; t < 52 * 24; t += 0.25) {
    const l = an(sa(17), t), araba = l.filter((y) => ADLAR[y.f].startsWith('araba') && y.x > -115);   // ekranın dışındakiler sayılmaz
    for (let i = 0; i < araba.length; i++) for (let j = i + 1; j < araba.length; j++) {
      const a = araba[i], b = araba[j], dx = (b.x - a.x), dy = (b.y - a.y), boyuna = Math.abs(dx * 0.79 + dy * 0.62), enine = Math.abs(-dx * 0.62 + dy * 0.79);
      if (boyuna < 170) { karsilasma++; assert.ok(enine > 90, `t=${t} ${boyuna} ${enine}`); }
    }
    const nine = l.find((y) => ADLAR[y.f].startsWith('nine/') && y.x > 352 && y.x < 545 && y.y > 2085 && y.y < 2212);
    if (nine) for (const a of araba) assert.ok(Math.hypot(a.x - nine.x, a.y - 30 - nine.y) > 120, `geçitte t=${t}`);
  }
  assert.ok(karsilasma > 0, 'iki yönde de araba var');
});
test('yolda yürüyenler sıçramaz, sayılar her saatte geçerlidir', () => {
  for (let s = 0; s < 86400; s += 311) for (const yagis of [false, true]) {
    const l = an(s, s * 1.37, { yagis, gece: 1 });
    assert.ok(l.length < 130, `${l.length}`);
    for (const y of l) assert.ok(FIGURLER[y.f] && Number.isFinite(y.x + y.y + y.s + y.a + y.z) && y.s > 0.2 && y.s < 9 && y.k >= 0 && y.k < 4, `${s} ${ADLAR[y.f]}`);
  }
  // cemaatten birinin gelişi, namazı ve dönüşü kesintisizdir
  const iz = (s: number) => saftakiler(an(s)).map((y) => [y.x, y.y]);
  for (let s = v.e[2] + 100; s < v.e[2] + 1000; s += 0.5) {
    const once = an(s).map((y) => [y.x, y.y]), sonra = iz(s + 0.5);
    for (const [x, y] of sonra) if (x > 780 && x < 1040 && y > 1712 && y < 1850) assert.ok(once.some(([a, b]) => Math.hypot(a - x, b - y) < 34), `s=${s} ${x},${y}`);
  }
});
test('hızlı izlemede namaz vakti görülebilecek kadar uzar', () => {
  assert.equal(cemaatAni(v.e[2] + 900 * 3, v, true)[0], 1);
  assert.equal(cemaatAni(v.e[2] + 900 * 3, v, false)[0], -1);
});
