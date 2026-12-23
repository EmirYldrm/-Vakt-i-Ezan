import test from 'node:test';
import assert from 'node:assert/strict';
import halk from '../src/sahne/halk.json';
import { BITTI, cemaatAni, FIGURLER, halkaSaatleri, KADE, kalabalik, KIYAM, namazDurusu, namazSuresi, RUKU, SAF_ADEDI, SECDE, sehirAni, TEKLER, tekNamazOlasiligi, type SehirVakti, type Yer } from '../src/sahne/sehirHayati';

const sa = (a: number, b = 0) => a * 3600 + b * 60;
const ADLAR = Object.keys(halk);
const v: SehirVakti = { e: [sa(5, 20), sa(6, 45), sa(13, 5), sa(16, 30), sa(19, 10), sa(20, 30)], cuma: false };
const h = halkaSaatleri(v);
const an = (s: number, t = 1000, ek: { yagis?: boolean; cuma?: boolean; gece?: number } = {}) => sehirAni(t, s, { ...v, cuma: !!ek.cuma }, h, ek.gece ?? 0, !!ek.yagis, false);
const say = (l: Yer[], son: string) => l.filter((y) => ADLAR[y.f].endsWith(son)).length;
const NAMAZ = /\/(kiyam|ruku|secde|kade)$/;
const kilanlar = (l: Yer[]) => l.filter((y) => NAMAZ.test(ADLAR[y.f]) && y.k < 2);
/** Soldaki revağın, son cemaat yerinin ve serili halıların zemini */
const solRevak = (y: Yer) => y.x > 445 && y.x < 700 && y.y < 1650 - 0.327 * (y.x - 450) && y.y > 1588 - 0.3 * (y.x - 450) - 2;
const sonCemaat = (y: Yer) => y.x > 715 && y.x < 1140 && y.y < 1612 + 0.4 * (y.x - 850) && y.y > 1530 + 0.36 * (y.x - 790);
const halida = (y: Yer) => [0, 1, 2, 3].some((r) => { const X = y.x - 950 + 55 * r, Y = y.y - 1698 - 29.5 * r, t = (X * 25 + Y * 45) / (150 * 25 + 65 * 45), u = (Y - 65 * t) / 25; return t > 0 && t < 1 && u > 0 && u <= 1; });
const SAFLAR = SAF_ADEDI.revak + SAF_ADEDI.hali;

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
test('cemaat kametle ayağa kalkar, hep birlikte aynı rüknü eda eder', () => {
  const kamet = v.e[2] + 480;
  assert.ok(kilanlar(an(kamet - 40)).length >= SAFLAR - 3);
  for (const [u, ad] of [[15, '/kiyam'], [32, '/ruku'], [42, '/secde']] as const) {
    const l = kilanlar(an(kamet + u));
    assert.equal(l.length, SAFLAR, ad);
    assert.ok(l.every((y) => ADLAR[y.f].endsWith(ad)), ad);
  }
  assert.ok(kilanlar(an(kamet + 1000)).length <= 2, 'namazdan sonra dağılırlar');
});
test('her vakit iki revak da dolar, birkaç kişi halıda kılar; yağmurda halılar boş kalır', () => {
  for (const [i, bekle] of [[0, 600], [2, 480], [3, 480], [4, 180], [5, 480]]) {
    const l = kilanlar(an(v.e[i] + bekle + 12)), y = kilanlar(an(v.e[i] + bekle + 12, 1000, { yagis: true }));
    assert.deepEqual([l.filter(solRevak).length, l.filter(sonCemaat).length, l.filter(halida).length], [15, 15, SAF_ADEDI.hali], `vakit ${i}`);
    assert.deepEqual([y.filter(solRevak).length, y.filter(sonCemaat).length, y.length], [15, 15, SAF_ADEDI.revak], `yağmurda ${i}`);
  }
});
test('namaz yalnızca revaklarda ve serili halılarda kılınır; şadırvanın çevresi boştur, imam dışarıda görünmez', () => {
  for (const p of TEKLER) if (!p.icerde) assert.ok([solRevak, sonCemaat, halida].some((f) => f(p as unknown as Yer)), `${p.x},${p.y}`);
  for (const cuma of [false, true]) for (let s = 0; s < 86400; s += 41) for (const y of kilanlar(an(s, s * 1.37, { cuma }))) {
    assert.ok(solRevak(y) || sonCemaat(y) || halida(y), `${s} ${ADLAR[y.f]} ${y.x},${y.y}`);
    assert.ok(!ADLAR[y.f].startsWith('imam'), 'imam içeride kıldırır');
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
test('cumada hutbe oturarak dinlenir', () => {
  const l = kilanlar(an(v.e[2] + 520, 1000, { cuma: true }));
  assert.ok(say(l, '/kade') >= SAFLAR - 2);
});
test('avluda hanımlar sohbet halkası kurmaz', () => {
  for (let s = 0; s < 86400; s += 53) for (const y of an(s, s)) if (y.k < 2 && y.y < 1900) assert.ok(!/^(k\d|nine)\/o/.test(ADLAR[y.f]), `${s}`);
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
    const donuk = a.filter((q) => b.has(q) && !/^(rahle|semsiye)/.test(ADLAR[+q.split(',')[0]]) && !/kedi|tekir|kopek|guvercin|\/(secde|ruku)$/.test(ADLAR[+q.split(',')[0]]));
    assert.deepEqual(donuk.map((q) => ADLAR[+q.split(',')[0]]), []);
  }
});
test('yol tek yöndür: arabalar art arda gider, çarpışmaz, geçitteki yayaya yol verir', () => {
  let araba_ = 0, once: Yer[] = [];
  for (let t = 0; t < 52 * 24; t += 0.25) {
    const l = an(sa(17), t), araba = l.filter((y) => ADLAR[y.f].startsWith('araba'));
    araba_ += araba.length;
    for (let i = 0; i < araba.length; i++) for (let j = i + 1; j < araba.length; j++) assert.ok(Math.hypot(araba[i].x - araba[j].x, araba[i].y - araba[j].y) > 300, `t=${t}`);
    // hiçbiri geri gelmez: her arabanın az önceki yeri kendisinin sol yukarısındadır
    if (t) for (const a of araba) if (a.x > 0) assert.ok(once.some((b) => b.f === a.f && b.x <= a.x + 0.01 && b.y <= a.y + 0.8 && a.x - b.x < 40), `t=${t} ${a.x}`);
    once = araba;
    const nine = l.find((y) => ADLAR[y.f].startsWith('nine/') && y.x > 352 && y.x < 545 && y.y > 2085 && y.y < 2212);
    if (nine) for (const a of araba) assert.ok(Math.hypot(a.x - nine.x, a.y - 30 - nine.y) > 120, `geçitte t=${t}`);
  }
  assert.ok(araba_ > 500, 'yolda araba var');
});
test('yolda yürüyenler sıçramaz, sayılar her saatte geçerlidir', () => {
  for (let s = 0; s < 86400; s += 311) for (const yagis of [false, true]) {
    const l = an(s, s * 1.37, { yagis, gece: 1 });
    assert.ok(l.length < 130, `${l.length}`);
    for (const y of l) assert.ok(FIGURLER[y.f] && Number.isFinite(y.x + y.y + y.s + y.a + y.z) && y.s > 0.2 && y.s < 9 && y.k >= 0 && y.k < 4, `${s} ${ADLAR[y.f]}`);
  }
  // cemaatten birinin gelişi, namazı ve dönüşü kesintisizdir
  const iz = (s: number) => an(s).filter((y) => y.k < 2 && y.x > 480 && y.x < 1070 && y.y < 1850 && /^e/.test(ADLAR[y.f])).map((y) => [y.x, y.y]);
  for (let s = v.e[2] + 100; s < v.e[2] + 1000; s += 0.5) {
    const once = an(s).map((y) => [y.x, y.y]), sonra = iz(s + 0.5);
    for (const [x, y] of sonra) if (Math.hypot(x - 986, y - 1609) > 40) assert.ok(once.some(([a, b]) => Math.hypot(a - x, b - y) < 34), `s=${s} ${x},${y}`);
  }
});
test('hızlı izlemede namaz vakti görülebilecek kadar uzar', () => {
  assert.equal(cemaatAni(v.e[2] + 900 * 3, v, true)[0], 1);
  assert.equal(cemaatAni(v.e[2] + 900 * 3, v, false)[0], -1);
});
