import { BlurView } from 'expo-blur';
import React, { useMemo, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ikon, OkIkon, PinIkon } from '../bilesenler/ikonlar';
import { useHedef } from '../bilesenler/Gezgin';
import { TakvimPaneli } from '../bilesenler/TakvimPaneli';
import { HavaIkon } from '../bilesenler/HavaIkon';
import { GOLGE, Yazi } from '../bilesenler/temel';
import { useAyarlar } from '../hizmet/ayarlar';
import { VURGULAR, YAZI_KATSAYI, type Zemin } from '../hizmet/gorunum';
import type { Hava } from '../hizmet/havaCevir';
import { USTYAZI } from '../tema';
import { saatYaz, sureKisa, sureYaz, tarihYaz, VAKIT_ADI, type VakitDurumu } from '../vakit/durum';
import { VAKITLER } from '../vakit/hesap';
import { diniGun, hicri, hicriYaz } from '../vakit/hicri';
import { AYETLER } from '../veri/ayetler';

/** Konum satırının yüksekliği ve altında gök cisimlerine bırakılan boşluk */
export const BASLIK_YUKSEKLIGI = 46;
export const GOK_BOSLUGU = 76;

/** Ana ekranın bütün ölçü ve biçimi kullanıcının görünüm ayarlarından gelir (hizmet/gorunum.ts) */
export function AnaSayfa({ an, d, hava, gece, konumAc }: { an: Date; d: VakitDurumu; hava: Hava | null; gece: boolean; konumAc: () => void }) {
  const { konum, gorunum: g } = useAyarlar();
  const { height, width } = useWindowDimensions();
  const konumHedefi = useHedef('konum'), vakitHedefi = useHedef('vakitler');
  const [takvim, setTakvim] = useState(false);
  const [acik, setAcik] = useState(false);
  const b = (boy: number) => boy * YAZI_KATSAYI[g.yaziBoyu];
  const vurgu = VURGULAR[g.vurgu].renk;
  const kucuk = height < 720;
  const dar = width < 350;
  const oran = Math.min(1, Math.max(0, (an.getTime() - d.simdikiAn.getTime()) / (d.siradakiAn.getTime() - d.simdikiAn.getTime())));
  const kalan = (g.saniye ? sureYaz : sureKisa)(d.siradakiAn.getTime() - an.getTime());
  const etiket = `${VAKIT_ADI[d.siradaki]} vaktine`;
  const gokte = g.duzen === 'gokte';
  // `d` yalnızca dakikada bir değişir; saniye ilerlerken tarih ve vakit satırı yeniden kurulmaz
  const ozelGun = useMemo(() => diniGun(d.gun), [d]);
  // Dinî günün adı satıra sığsın diye o gün havanın açıklaması yazılmaz, sıcaklık kalır
  const havaAdi = !gokte && !ozelGun;
  const tarih = useMemo(() => [tarihYaz(d.gun), g.hicriTarih && hicriYaz(hicri(d.gun)), ozelGun].filter(Boolean).join(' • '), [d, g.hicriTarih, ozelGun]);
  const ayet = AYETLER[Math.floor(Date.UTC(d.gun.yil, d.gun.ay - 1, d.gun.gun) / 86_400_000) % AYETLER.length];

  const ilerleme = (
    <View style={st.ray} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(oran * 100) }}>
      <View style={[st.dolgu, { width: `${oran * 100}%`, backgroundColor: vurgu }]} />
      <View style={[st.isaret, { left: `${oran * 100}%`, backgroundColor: vurgu }]} />
    </View>
  );
  const vakitler = useMemo(() => {
    const b = (boy: number) => boy * YAZI_KATSAYI[g.yaziBoyu];
    return (
    <Pressable onPress={() => setTakvim(true)} accessibilityRole="button" accessibilityLabel="Günün vakitleri. 30 günlük tabloyu aç" style={st.vakitler}>
      {VAKITLER.map((v) => {
        const secili = v === d.simdiki;
        const renk = secili ? vurgu : USTYAZI;
        return (
          <View key={v} style={st.vakit}>
            {!kucuk && <Ikon ad={v} boy={b(19)} renk={renk} />}
            <Yazi boy={b(dar ? 11.5 : 12.5)} renk={renk} k={secili ? 'yari' : 'orta'} style={GOLGE}>{VAKIT_ADI[v]}</Yazi>
            <Yazi k={secili ? 'kalin' : 'yari'} boy={b(dar ? 13 : 15)} renk={renk} style={[st.rakam, GOLGE]}>{saatYaz(d.bugun[v], konum.dilim)}</Yazi>
          </View>
        );
      })}
    </Pressable>
    );
  }, [d, g.yaziBoyu, vurgu, dar, kucuk, konum.dilim]);
  const sayacSatiri = (
    <View style={st.sayacSatiri}>
      <Yazi k="orta" boy={b(15)} renk={USTYAZI} style={[GOLGE, { flexShrink: 1 }]}>{etiket}</Yazi>
      <Yazi k="yari" boy={b(g.saniye ? 36 : 32)} renk={USTYAZI} style={[st.rakam, GOLGE]}>{kalan}</Yazi>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <View>
      <Pressable ref={konumHedefi} onPress={konumAc} accessibilityRole="button" accessibilityLabel={`Konum: ${konum.ad}. Değiştir`} style={[st.baslik, gokte ? { alignItems: 'center' } : hava && { paddingRight: havaAdi ? b(128) : b(58) }]}>
        <View style={st.yan}>
          <PinIkon renk={USTYAZI} />
          <Yazi k="yari" boy={b(16)} renk={USTYAZI} numberOfLines={1} style={[{ flexShrink: 1 }, GOLGE]}>{konum.ad}</Yazi>
          <OkIkon renk={USTYAZI} />
        </View>
        <Yazi k="orta" boy={b(12.5)} renk={USTYAZI} numberOfLines={1} style={GOLGE}>{tarih}</Yazi>
      </Pressable>
      {hava && (
        <View pointerEvents="none" accessible accessibilityLabel={`Hava ${hava.sicaklik} derece, ${hava.ad}`} style={[st.hava, { width: b(126) }]}>
          <View style={[st.yan, { maxWidth: '100%' }]}>
            <HavaIkon tur={hava.tur} gece={gece} renk={USTYAZI} boy={b(20)} />
            <Yazi k="yari" boy={b(16)} renk={USTYAZI} style={[st.rakam, GOLGE]}>{String(hava.sicaklik).replace('-', '−')}°</Yazi>
          </View>
          {havaAdi && <Yazi k="orta" boy={b(12.5)} renk={USTYAZI} numberOfLines={1} style={GOLGE}>{hava.ad}</Yazi>}
        </View>
      )}
      </View>

      {gokte && (
        <View style={{ alignItems: 'center', marginTop: GOK_BOSLUGU }}>
          <Arka tur={g.zemin} style={{ alignItems: 'center' }}>
            <Yazi k="orta" boy={b(15)} renk={USTYAZI} style={GOLGE}>{etiket}</Yazi>
            <Yazi k="yari" boy={b((kucuk ? 42 : 50) - (g.saniye ? 0 : 8))} renk={USTYAZI} style={[st.rakam, GOLGE]}>{kalan}</Yazi>
          </Arka>
        </View>
      )}
      <View style={{ flex: 1 }} />

      <View ref={vakitHedefi} collapsable={false}>
      <Arka tur={g.zemin}>
        {g.ayet && <Yazi k="orta" boy={b(13)} renk={USTYAZI} style={[GOLGE, { lineHeight: b(19), paddingBottom: 14 }]}>“{ayet.metin}” ({ayet.kaynak})</Yazi>}
        {g.duzen === 'sade' ? (
          <Pressable onPress={() => setAcik(!acik)} accessibilityRole="button" accessibilityState={{ expanded: acik }} accessibilityHint="Günün vakitlerini gösterir ya da gizler">
            {sayacSatiri}{ilerleme}
          </Pressable>
        ) : (
          <>{!gokte && sayacSatiri}{ilerleme}</>
        )}
        {(g.duzen !== 'sade' || acik) && vakitler}
      </Arka>
      </View>
      <TakvimPaneli acik={takvim} kapat={() => setTakvim(false)} bugun={d.gun} />
    </View>
  );
}

/** Yazıların arkasındaki isteğe bağlı zemin */
function Arka({ tur, style, children }: { tur: Zemin; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  if (tur === 'yok') return <View style={style}>{children}</View>;
  const cam = tur === 'cam';
  const bulanik = cam && Platform.OS !== 'android';
  return (
    <View style={[st.arka, { borderColor: cam ? 'rgba(255,255,255,0.28)' : 'transparent' }, style]}>
      {bulanik && <BlurView intensity={22} tint="dark" style={StyleSheet.absoluteFill} />}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: cam ? (bulanik ? 'rgba(14,24,34,0.22)' : 'rgba(14,24,34,0.46)') : 'rgba(14,24,34,0.22)' }]} />
      {children}
    </View>
  );
}
const st = StyleSheet.create({
  baslik: { height: BASLIK_YUKSEKLIGI, justifyContent: 'center', gap: 2 },
  hava: { position: 'absolute', right: 0, top: 0, height: BASLIK_YUKSEKLIGI, alignItems: 'flex-end', justifyContent: 'center', gap: 2 },
  yan: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '90%' },
  rakam: { fontVariant: ['tabular-nums'] },
  sayacSatiri: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  ray: { height: 3, borderRadius: 2, marginVertical: 9, backgroundColor: 'rgba(255,255,255,0.38)' },
  dolgu: { height: 3, borderRadius: 2 },
  isaret: { position: 'absolute', top: -3, marginLeft: -4.5, width: 9, height: 9, borderRadius: 5 },
  arka: { borderRadius: 20, borderWidth: 1, overflow: 'hidden', paddingHorizontal: 14, paddingVertical: 8 },
  vakitler: { flexDirection: 'row', marginHorizontal: -8 },
  vakit: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44, gap: 2 },
});
