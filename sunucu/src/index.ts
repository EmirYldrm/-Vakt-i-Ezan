import { haberVer, kullanimOku } from './izleme';
import { GRUP_SAYISI, grupNo, grupYenile } from './met';
import { durumOku, type Grup, type Ortam, type Sinir } from './ortam';
import { panelSayfasi } from './panel';

const ORTAK = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY',
  'Strict-Transport-Security': 'max-age=31536000', 'Cross-Origin-Resource-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
};
const json = (govde: unknown, status = 200, ek: Record<string, string> = {}) =>
  new Response(JSON.stringify(govde), { status, headers: { ...ORTAK, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...ek } });

/** Aynı grubu her istekte depodan okumamak için kısa süreli bellek */
const bellek = new Map<number, { t: number; g: Grup }>();
export const bellegiBosalt = () => bellek.clear();
async function grup(o: Ortam, n: number, an: number): Promise<Grup> {
  const b = bellek.get(n);
  if (b && an - b.t < 600_000) return b.g;
  try {
    const ham = await o.DEPO.get(`grup:${n}`, { cacheTtl: 600 });
    const g = ((ham && JSON.parse(ham)) || {}) as Grup;
    if (ham) bellek.set(n, { t: an, g });
    return g;
  } catch { return b?.g ?? {}; }                        // depo cevap vermezse eldeki eski tablo iş görür
}

async function izinli(s: Sinir, i: Request) {
  // IP yalnızca bu anlık sayaçta kullanılır; hiçbir yere yazılmaz
  try { return (await s.limit({ key: i.headers.get('cf-connecting-ip') ?? 'yok' })).success; } catch { return true; }
}

const ozut = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
/** Karşılaştırma süresi, parolanın kaç harfinin doğru olduğunu ele vermez */
async function ayni(a: string, b: string) {
  const [x, y] = await Promise.all([ozut(a), ozut(b)]);
  let fark = 0;
  for (let i = 0; i < x.length; i++) fark |= x[i] ^ y[i];
  return fark === 0;
}

async function panel(i: Request, o: Ortam): Promise<Response> {
  if ((o.PANEL_SIFRESI ?? '').length < 16) return json({ hata: 'Panel kapalı: en az 16 harfli PANEL_SIFRESI girilmeli' }, 503);
  if (!(await izinli(o.PANEL_SINIRI, i))) return json({ hata: 'Çok deneme yapıldı, bir dakika bekle' }, 429, { 'Retry-After': '60' });
  let verilen = '';
  try {
    const b = i.headers.get('authorization') ?? '';
    if (b.startsWith('Basic ') && b.length < 500) verilen = new TextDecoder().decode(Uint8Array.from(atob(b.slice(6)), (c) => c.charCodeAt(0)));
  } catch { /* bozuk başlık */ }
  if (!(await ayni(verilen.slice(verilen.indexOf(':') + 1), o.PANEL_SIFRESI!)))
    return json({ hata: 'Parola gerekli' }, 401, { 'WWW-Authenticate': 'Basic realm="Hava sunucusu", charset="UTF-8"' });
  const nonce = crypto.randomUUID();
  return new Response(panelSayfasi(o, await durumOku(o), Date.now(), nonce), {
    headers: {
      ...ORTAK, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex',
      'Content-Security-Policy': `default-src 'none'; style-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
    },
  });
}

export default {
  async fetch(i: Request, o: Ortam): Promise<Response> {
    try {
      const u = new URL(i.url);
      if (i.method !== 'GET' && i.method !== 'HEAD') return json({ hata: 'Yalnızca okunur' }, 405, { Allow: 'GET, HEAD' });
      if (u.pathname === '/panel') return await panel(i, o);
      const m = /^\/v1\/hava\/([a-z0-9-]{2,30})$/.exec(u.pathname);
      const n = m && !u.search ? grupNo(m[1]) : -1;
      if (!m || n < 0) return json({ hata: 'Bulunamadı' }, 404);
      if (!(await izinli(o.ISTEK_SINIRI, i))) return json({ hata: 'Çok istek' }, 429, { 'Retry-After': '120' });
      const k = (await grup(o, n, Date.now()))[m[1]];
      if (!k) return json({ hata: 'Veri henüz hazır değil' }, 503, { 'Retry-After': '900' });
      const deneme: Record<string, string> = o.DENEME_WEB ? { 'Access-Control-Allow-Origin': o.DENEME_WEB, 'Cross-Origin-Resource-Policy': 'cross-origin' } : {};
      return json({ v: 1, an: k.an, s: k.s }, 200, { 'Cache-Control': 'public, max-age=600', ...deneme });
    } catch { return json({ hata: 'Sunucu hatası' }, 500); }
  },
  async scheduled(_c: unknown, o: Ortam): Promise<void> {
    const an = Date.now(), d = await durumOku(o);
    await Promise.all([grupYenile(o, d, an), kullanimOku(o, d, an)]);
    await haberVer(o, d, an, GRUP_SAYISI);
    await o.DEPO.put('durum', JSON.stringify(d));
  },
};
