import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { sahneSksl } from '../src/sahne/golgelendirici';
import { figurBilgisi, GORSEL_G, kandiller, MANZARA_KIMLIKLERI, MANZARALAR, sahneOlculeri, type ManzaraKimligi } from '../src/sahne/manzaralar';
import { vakitTonu } from '../src/sahne/ton';

const yeniler = MANZARA_KIMLIKLERI.filter((k) => k !== 'koy');
const klasor = (k: ManzaraKimligi) => (k === 'koy' ? 'assets/sahne' : `assets/manzara/${k}`);
const pngOlcusu = (f: string) => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const kod = (k: ManzaraKimligi) => sahneSksl({ ...MANZARALAR[k].kod, g: GORSEL_G, y: MANZARALAR[k].boy, ton: k !== 'koy', kandil: kandiller(MANZARALAR[k]) });

test('ilk sürümde varsayılan ve 10 yeni manzara var', () => {
  assert.equal(MANZARA_KIMLIKLERI[0], 'koy');
  assert.equal(yeniler.length, 10);
});
test('her manzaranın dosyaları tam ve ölçüleri birbirini tutuyor', () => {
  const kaynak = fs.readFileSync('src/sahne/manzaraDosyalari.ts', 'utf8');
  for (const [, yol] of kaynak.matchAll(/require\('\.\.\/\.\.\/([^']+)'\)/g)) assert.ok(fs.statSync(yol).size > 500, yol);
  for (const k of MANZARA_KIMLIKLERI) {
    for (const f of ['harita.png', 'ortu.png']) assert.deepEqual(pngOlcusu(`${klasor(k)}/${f}`), [765, Math.floor(MANZARALAR[k].boy / 2) + (k === 'koy' ? 1 : 0)], `${k}/${f}`);
  }
});
test('bütün gölgelendiriciler derleniyor; olmayan öğenin kodu girmiyor', async () => {
  const gerek = createRequire(path.resolve('node_modules/@shopify/react-native-skia/package.json'));
  const yol = gerek.resolve('canvaskit-wasm/bin/full/canvaskit.js');
  const kit = await gerek(yol)({ locateFile: (f: string) => path.join(path.dirname(yol), f) });
  for (const k of MANZARA_KIMLIKLERI) {
    const s = kod(k);
    assert.doesNotMatch(s, /undefined|NaN|\[object/, k);
    let hata = '';
    const e = kit.RuntimeEffect.Make(s, (h: string) => { hata = h; });
    assert.ok(e, `${k}: ${hata}`);
    e.delete();
    assert.equal(s.includes('su>0.01'), !!MANZARALAR[k].kod.su, k);
    assert.equal(s.includes('onSira(p,kayma'), k === 'koy', k);
  }
});
test('figürler atlasta var, yolları görselin içinde', () => {
  for (const k of yeniler) {
    const m = MANZARALAR[k], b = figurBilgisi(k);
    for (const f of [...(m.yuruyen ?? []), ...(m.balon ?? []), ...(m.vapur ? [m.vapur] : [])]) assert.ok(b.figur?.[f.f], `${k}/${f.f}`);
    for (const y of m.yuruyen ?? []) for (const [i, v] of y.yol.entries()) assert.ok(v > 0 && v < (i % 2 ? 2720 : GORSEL_G), k);
    assert.equal(fs.existsSync(`${klasor(k)}/figur.webp`), !!b.figur, k);
  }
});
test('manzara her ekranda ve en güçlü eğimde kenarını göstermez, minare ekranda kalır', () => {
  for (const k of MANZARA_KIMLIKLERI) for (const [g, y] of [[320, 568], [360, 640], [390, 844], [412, 915], [430, 932], [600, 960], [768, 1024], [1024, 1366], [1194, 834]]) for (const d of [1, 2, 3, 4]) {
    const m = MANZARALAR[k], o = sahneOlculeri(g, y, d, m), yan = g * 0.030 * 1.15 * d, ad = `${k} ${g}x${y} d${d}`;
    assert.ok(o.x <= -yan * 0.95 && o.x + GORSEL_G * o.olcek >= g + yan * 0.95, `${ad} yan`);
    // en alttaki satır ekranın altından yukarı kalkmaz (yakınlık 1)
    assert.ok(o.y + m.boy * o.olcek - g * 0.030 * 0.55 * d >= y - 1, `${ad} alt`);
    assert.ok((o.y > 0 || g > y) && o.ufukY > 0 && o.ufukY < y, `${ad} üst`);
  }
});
test('vakit rengi: gece koyu ve mavi, akşam sıcak', () => {
  const beyaz = (d: 'ogle' | 'aksam' | 'gece') => vakitTonu({ dokuA: d, dokuB: d, dokuKarisim: 0 }).map((s) => s[0] + s[1] + s[2]);
  const [o, a, g] = [beyaz('ogle'), beyaz('aksam'), beyaz('gece')];
  assert.ok(g[0] < o[0] * 0.4 && g[2] > g[0]);
  assert.ok(a[0] > a[2]);
});
test('kelebek kalmadı', () => {
  const hepsi = fs.readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f)).map((f) => fs.readFileSync(`src/${f}`, 'utf8')).join('');
  assert.doesNotMatch(hepsi, /kelebek/i);
});
test('gece ışıkları: her yeni manzarada lamba ve cam var, vapurun ışık katmanı tekneyle aynı ende', async () => {
  const gerek = createRequire(path.resolve('node_modules/@shopify/react-native-skia/package.json'));
  const yol = gerek.resolve('canvaskit-wasm/bin/full/canvaskit.js');
  const kit = await gerek(yol)({ locateFile: (f: string) => path.join(path.dirname(yol), f) });
  for (const k of yeniler) {
    const r = kit.MakeImageFromEncoded(fs.readFileSync(`${klasor(k)}/harita.png`)), g = r.width(), y = r.height();
    const p = r.readPixels(0, 0, { width: g, height: y, colorType: kit.ColorType.RGBA_8888, alphaType: kit.AlphaType.Unpremul, colorSpace: kit.ColorSpace.SRGB });
    let parlak = 0, zayif = 0;
    for (let i = 1; i < p.length; i += 4) { if (p[i] > 128) parlak++; else if (p[i] > 25) zayif++; }
    const n = g * y;
    // ışık yalnızca işaretli yerlerdedir: sahnenin tamamına yayılmaz, yapı da karanlıkta kalmaz
    assert.ok(parlak > 300 && parlak < n * 0.03, `${k} parlak ${parlak / n}`);
    assert.ok(zayif > n * 0.01 && zayif < n * 0.4, `${k} zayıf ${zayif / n}`);
    r.delete();
  }
  const { figur, atlas } = figurBilgisi('ortakoy');
  assert.equal(figur!.isik[2], figur!.vapur[2]);
  assert.ok(figur!.isik[3] > figur!.vapur[3] && figur!.isik[0] + figur!.isik[2] <= atlas![0]);
});
