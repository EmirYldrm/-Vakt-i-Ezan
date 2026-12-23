/**
 * Manzaraların çizim yükünü karşılaştırır: gerçek gölgelendirici ve görseller, ekran kartı olmadan Skia'da çizilir.
 * Süreler telefonunki değildir; yalnızca birbirine oranı anlamlıdır. Turlar dönüşümlüdür ve ortanca alınır.
 * Çalıştırma: npx tsx araclar/sahne_hizi.ts [manzara …]   (hepsi birkaç dakika sürer; köy her zaman ölçülür)
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { gokDurumu } from '../src/sahne/gokyuzu';
import { sahneSksl } from '../src/sahne/golgelendirici';
import { kandiller, MANZARA_KIMLIKLERI, MANZARALAR, sahneOlculeri } from '../src/sahne/manzaralar';
import { vakitTonu } from '../src/sahne/ton';

/** Çizilen yüzey ekranın dörtte biri: piksel başına iş aynı kalır, ölçüm kısa sürer */
const G = 390, Y = 844, KUCUK = 0.25, TUR = 5;
async function calis() {
  const gerek = createRequire(path.resolve('node_modules/@shopify/react-native-skia/package.json'));
  const yol = gerek.resolve('canvaskit-wasm/bin/full/canvaskit.js');
  const kit = await gerek(yol)({ locateFile: (f: string) => path.join(path.dirname(yol), f) });
  const yuzey = kit.MakeSurface(Math.ceil(G * KUCUK), Math.ceil(Y * KUCUK)), tuval = yuzey.getCanvas();
  tuval.scale(KUCUK, KUCUK);
  const golge = (f: string, tekrar = false) => kit.MakeImageFromEncoded(fs.readFileSync(f)).makeShaderOptions(tekrar ? kit.TileMode.Repeat : kit.TileMode.Clamp, kit.TileMode.Clamp, kit.FilterMode.Linear, kit.MipmapMode.None);
  const ortak = [golge('assets/sahne/bulut_yakin.png', true), golge('assets/sahne/bulut_uzak.png', true), golge('assets/sahne/on.webp')];
  const anlar = { gunduz: '2026-12-20T13:30:00+03:00', gece: '2026-12-20T22:30:00+03:00', ezan: '2026-12-20T19:16:00+03:00' };
  const istenen = process.argv.slice(2);
  const isler: { ad: string; ciz: () => void; ms: number[] }[] = [];
  for (const k of MANZARA_KIMLIKLERI.filter((x) => !istenen.length || x === 'koy' || istenen.includes(x))) {
    const m = MANZARALAR[k], d = k === 'koy' ? 'assets/sahne' : `assets/manzara/${k}`, o = sahneOlculeri(G, Y, 3, m);
    const efekt = kit.RuntimeEffect.Make(sahneSksl({ ...m.kod, g: 1530, y: m.boy, ton: k !== 'koy', kandil: kandiller(m) }));
    const harita = golge(`${d}/harita.png`), ortu = golge(`${d}/ortu.png`);
    for (const [an, tarih] of Object.entries(anlar)) {
      const g = gokDurumu(new Date(tarih), { enlem: 41.01, boylam: 28.98 }, 'herGece'), ton = vakitTonu(g);
      const doku = golge(k === 'koy' ? `${d}/${g.dokuB}.webp` : `${d}/manzara.webp`);
      const deger: Record<string, number | number[]> = {
        res: [G, Y], t: 40, olcek: o.olcek, kaydir: [o.x, o.y], ufukY: o.ufukY, karisim: 1, gunes: [200, 150], ay: [140, 150], ayEvre: 0.4, gece: g.gece, alcak: g.alcak, ruzgar: 1, par: [0.5, 0.2],
        ezan: 99, kandil: an === 'ezan' ? 1 : 0, cami: [200, 300], onBoy: 0, onRenk: [1, 1, 1], bulut: [1, 1], hava: [0, 0, 0, 0], havaEk: [0, 1], ust: g.ust, orta: g.orta, alt: g.alt, ufuk: g.ufuk,
        ton0: ton[0], ton1: ton[1], ton2: ton[2], bIsik: g.bulutIsik, bGolge: g.bulutGolge, gRenk: g.gunesRenk,
      };
      const u: number[] = [];
      for (let i = 0; i < efekt.getUniformCount(); i++) { const v = deger[efekt.getUniformName(i)]; if (v === undefined) throw new Error(efekt.getUniformName(i)); u.push(...[v].flat()); }
      isler.push({ ad: `${k} ${an}`, ms: [], ciz: () => {
        const boya = new kit.Paint(), s = efekt.makeShaderWithChildren(u, [doku, doku, harita, ...ortak, ortu]);
        boya.setShader(s); tuval.drawPaint(boya); yuzey.flush(); s.delete(); boya.delete();
      } });
    }
  }
  const b0 = performance.now();
  for (const i of isler) i.ciz();                       // ısınma
  console.log(`bir tur ${((performance.now() - b0) / 1000).toFixed(1)} sn, ${TUR} tur ölçülüyor`);
  for (let n = 0; n < TUR; n++) for (const i of n % 2 ? [...isler].reverse() : isler) { const b = performance.now(); i.ciz(); i.ms.push(performance.now() - b); }
  const orta = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1];
  for (const an of Object.keys(anlar)) {
    const temel = orta(isler.find((i) => i.ad === `koy ${an}`)!.ms);
    for (const i of isler.filter((x) => x.ad.endsWith(` ${an}`))) console.log(i.ad.padEnd(22), `${orta(i.ms).toFixed(0)} ms`.padStart(8), `x${(orta(i.ms) / temel).toFixed(2)}`, `(${Math.min(...i.ms).toFixed(0)}-${Math.max(...i.ms).toFixed(0)})`);
  }
}
calis();
