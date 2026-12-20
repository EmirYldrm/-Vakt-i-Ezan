/** Mağazaya göndermeden önce eksik kalanları söyler. Çalıştırma: npm run yayin */
import fs from 'node:fs';
import { HAVA_SUNUCUSU, YAYIN_ADRESI } from '../src/hizmet/sunucu';
import { SORUMLU } from '../src/veri/yasal';
import { SAYFALAR } from '../sunucu/sayfalar';

async function calis() {
  const eksik: string[] = [];
  const app = JSON.parse(fs.readFileSync('app.json', 'utf8')).expo;
  const sunucu = fs.readFileSync('sunucu/wrangler.jsonc', 'utf8');
  if (!SORUMLU.ad) eksik.push('src/veri/yasal.ts: SORUMLU.ad boş (KVKK, veri sorumlusunun adını ister)');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(SORUMLU.eposta)) eksik.push('src/veri/yasal.ts: SORUMLU.eposta boş ya da hatalı');
  if (/"ILETISIM_ADRESI": ""/.test(sunucu)) eksik.push('sunucu/wrangler.jsonc: ILETISIM_ADRESI boş (MET Norway ister)');
  for (const [f, m] of Object.entries(SAYFALAR)) if (fs.readFileSync(`sunucu/public/${f}`, 'utf8') !== m) eksik.push(`sunucu/public/${f} eski: npx tsx sunucu/sayfalar.ts çalıştır ve sunucuyu yeniden yayınla`);
  if (app.android.permissions.some((i: string) => /FINE_LOCATION|BACKGROUND_LOCATION|USE_EXACT_ALARM/.test(i))) eksik.push('app.json: mağazanın sınırladığı bir izin var');
  if (!YAYIN_ADRESI || HAVA_SUNUCUSU !== YAYIN_ADRESI) eksik.push('src/hizmet/sunucu.ts: YAYIN_ADRESI boş');
  else for (const [yol, aranan] of [['/gizlilik', SORUMLU.eposta], ['/aydinlatma', 'KVKK'], ['/destek', 'Destek'], ['/v1/hava/istanbul', '"v":1']] as const) {
    try {
      const y = await fetch(YAYIN_ADRESI + yol, { signal: AbortSignal.timeout(15_000) });
      if (!y.ok || !(await y.text()).includes(aranan)) eksik.push(`${yol}: canlı sunucu beklenen cevabı vermedi (${y.status})`);
    } catch { eksik.push(`${yol}: canlı sunucuya ulaşılamadı`); }
  }
  console.log(eksik.length ? `Yayına hazır değil:\n${eksik.map((x) => `- ${x}`).join('\n')}` : 'Denetim tamam. Elle yapılacaklar: magaza/YAYIN.md');
  process.exitCode = eksik.length ? 1 : 0;
}
calis();
