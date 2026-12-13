import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { OynatIkon } from '../bilesenler/ikonlar';
import { Cam, Yazi } from '../bilesenler/temel';
import { useAyarlar } from '../hizmet/ayarlar';
import { evreAdi, type GokDurumu } from '../sahne/gokyuzu';
import { useTema } from '../tema';
import { saatYaz, VAKIT_ADI, type VakitDurumu } from '../vakit/durum';

const GUN = 86_400_000;
/** Günün 24 saatini elle ya da oynatarak gezme */
export function GunuIzle({ an, setAn, d, gok, kapat }: { an: Date; setAn: (f: (o: Date) => Date) => void; d: VakitDurumu; gok: GokDurumu; kapat: () => void }) {
  const t = useTema();
  const { konum } = useAyarlar();
  const [oynuyor, setOynuyor] = useState(true);
  const [w, setW] = useState(1);
  // İmsaktan bir buçuk saat öncesinden başlar: gece → gündüz → gece tek çizgide
  const [bas] = useState(() => d.bugun.imsak.getTime() - 5_400_000);
  const ayarlaRef = useRef(setAn);
  ayarlaRef.current = setAn;
  const oran = Math.min(1, Math.max(0, (an.getTime() - bas) / GUN));
  const git = (x: number) => { setOynuyor(false); setAn(() => new Date(bas + Math.min(0.9999, Math.max(0, x / w)) * GUN)); };
  useEffect(() => {
    if (!oynuyor) return;
    let son = Date.now();
    const z = setInterval(() => {
      const n = Date.now(); const dt = Math.min(200, n - son); son = n;
      ayarlaRef.current((o) => new Date(bas + ((((o.getTime() - bas + (dt / 60_000) * GUN) % GUN) + GUN) % GUN)));
    }, 50);
    return () => clearInterval(z);
  }, [oynuyor, bas]);
  return (
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Cam yaricap={26} style={{ padding: 18, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pressable onPress={() => setOynuyor(!oynuyor)} accessibilityRole="button" accessibilityLabel={oynuyor ? 'Duraklat' : 'Oynat'} style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: t.secili }}><OynatIkon renk={t.yazi} dur={oynuyor} /></Pressable>
          <View style={{ flex: 1 }}>
            <Yazi k="kalin" boy={24} style={{ fontVariant: ['tabular-nums'] }}>{saatYaz(an, konum.dilim)}</Yazi>
            <Yazi boy={13.5} renk={t.soluk}>{VAKIT_ADI[d.simdiki]} vakti{gok.gece > 0.5 ? ` • ${evreAdi(gok.ayEvre)}, %${Math.round(gok.ayIsik * 100)} aydınlık` : ''}</Yazi>
          </View>
          <Pressable onPress={kapat} hitSlop={12} accessibilityRole="button"><Yazi k="yari" renk={t.vurgu}>Bitti</Yazi></Pressable>
        </View>
        <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityRole="adjustable" accessibilityLabel="Günün saati"
          onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true}
          onResponderGrant={(e) => git(e.nativeEvent.locationX)} onResponderMove={(e) => git(e.nativeEvent.locationX)} style={{ height: 36, justifyContent: 'center' }}>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: t.ray, pointerEvents: 'none' }}><View style={{ height: 6, borderRadius: 3, width: `${oran * 100}%`, backgroundColor: t.dolgu }} /></View>
          <View style={{ position: 'absolute', left: oran * w - 12, width: 24, height: 24, borderRadius: 12, backgroundColor: '#fffaf0', borderWidth: 2, borderColor: t.vurgu, pointerEvents: 'none' }} />
        </View>
      </Cam>
    </View>
  );
}
