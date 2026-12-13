import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { Cam, Dugme, Yazi } from '../bilesenler/temel';
import { useAyarlar } from '../hizmet/ayarlar';
import { useTema, YAZI } from '../tema';
import { kabeUzakligiKm, kibleAcisi } from '../vakit/hesap';

const fark = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;
type Durum = 'bekliyor' | 'calisiyor' | 'izin-yok' | 'yok';

export function Kible() {
  const t = useTema();
  const { konum } = useAyarlar();
  const { width, height } = useWindowDimensions();
  const boy = Math.min(width - 72, height * 0.4, 360);
  const aci = kibleAcisi(konum);
  const [yon, setYon] = useState(0);
  const [durum, setDurum] = useState<Durum>(Platform.OS === 'web' ? 'yok' : 'bekliyor');
  const [dogruluk, setDogruluk] = useState(3);
  const [deneme, setDeneme] = useState(0);
  const donus = useSharedValue(0);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let ab: Location.LocationSubscription | undefined;
    let iptal = false;
    let hedef = 0;
    (async () => {
      const izin = await Location.requestForegroundPermissionsAsync();
      if (!izin.granted) { if (!iptal) setDurum('izin-yok'); return; }
      const s = await Location.watchHeadingAsync((h) => {
        const y = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
        setYon(y); setDogruluk(h.accuracy); setDurum('calisiyor');
        // 359° → 0° geçişinde pusula ters yöne tam tur atmasın
        hedef += fark(-y - hedef);
        donus.value = withSpring(hedef, { damping: 22, stiffness: 110 });
      });
      if (iptal) s.remove(); else ab = s;
    })().catch(() => { if (!iptal) setDurum('yok'); });
    return () => { iptal = true; ab?.remove(); };
  }, [deneme, donus]);

  const sapma = fark(aci - yon);
  const hizali = durum === 'calisiyor' && Math.abs(sapma) <= 3;
  const once = useRef(false);
  useEffect(() => {
    if (hizali && !once.current) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    once.current = hizali;
  }, [hizali]);

  const don = useAnimatedStyle(() => ({ transform: [{ rotate: `${donus.value}deg` }] }));
  const yonRenk = hizali ? (t.koyu ? '#9fe0a8' : '#3c7a3f') : t.vurgu;
  const mesaj = durum === 'calisiyor'
    ? hizali ? 'Kıbleye dönüksün' : `${Math.abs(Math.round(sapma))}° ${sapma > 0 ? 'sağa' : 'sola'} dön`
    : durum === 'izin-yok' ? 'Pusula için konum izni gerekiyor'
      : durum === 'yok' ? `Kıble ${Math.round(aci)}°` : 'Pusula hazırlanıyor';

  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <Cam yaricap={28} style={{ paddingVertical: 26, alignItems: 'center', gap: 20 }}>
        <View style={{ alignItems: 'center', gap: 4, paddingHorizontal: 18 }}>
          <Yazi k="yari" boy={21} renk={hizali ? yonRenk : t.yazi} style={{ textAlign: 'center' }}>{mesaj}</Yazi>
          <Yazi boy={14} renk={t.soluk} style={{ textAlign: 'center' }}>{konum.ad} • Kâbe’ye {Math.round(kabeUzakligiKm(konum)).toLocaleString('tr-TR')} km</Yazi>
        </View>
        <View style={{ width: boy, height: boy }}>
          <Animated.View style={[StyleSheet.absoluteFill, don]}>
            <Svg width={boy} height={boy} viewBox="-100 -100 200 200">
              <Circle r={96} fill={t.koyu ? 'rgba(10,20,42,0.45)' : 'rgba(255,255,255,0.42)'} stroke={t.camKenar} strokeWidth={1} />
              {Array.from({ length: 72 }, (_, i) => (
                <Line key={i} x1={0} x2={0} y1={-91} y2={i % 18 === 0 ? -80 : i % 6 === 0 ? -83 : -87} stroke={t.yazi} strokeOpacity={i % 6 === 0 ? 0.75 : 0.3} strokeWidth={i % 18 === 0 ? 1.6 : 0.9} transform={`rotate(${i * 5})`} />
              ))}
              {(['K', 'D', 'G', 'B'] as const).map((h, i) => (
                <G key={h} transform={`rotate(${i * 90})`}><SvgText y={-64} fontSize={13} fontFamily={YAZI.yari} fill={i ? t.soluk : t.yazi} textAnchor="middle">{h}</SvgText></G>
              ))}
              <G transform={`rotate(${aci})`}>
                <Path d="M0 -50L7 -34H2.2V30A2.2 2.2 0 0 1 -2.2 30V-34H-7z" fill={yonRenk} />
                <G transform="translate(0 -72)">
                  <Rect x={-9} y={-9} width={18} height={18} rx={1.5} fill="#1c1a19" stroke={t.koyu ? '#f3efe4' : '#fff'} strokeWidth={1} />
                  <Rect x={-9} y={-4.5} width={18} height={3.2} fill="#d8ab52" />
                  <Rect x={2} y={0.5} width={4} height={8} fill="#d8ab52" />
                </G>
              </G>
              <Circle r={5} fill={yonRenk} /><Circle r={2} fill={t.koyu ? '#14213f' : '#fff8ec'} />
            </Svg>
          </Animated.View>
          {durum !== 'yok' && <View style={[st.ibre, { borderTopColor: yonRenk }]} />}
        </View>
        {durum === 'izin-yok' ? <Dugme ad="İzin ver" onPress={() => setDeneme((x) => x + 1)} /> : (
          <Yazi boy={13.5} renk={t.soluk} style={{ textAlign: 'center', paddingHorizontal: 28, lineHeight: 19 }}>
            {durum === 'yok' ? 'Bu cihazda pusula yok. Açı, gerçek kuzeyden saat yönünde ölçülür.'
              : dogruluk < 2 ? 'Pusulanın doğruluğu düşük. Telefonu havada 8 çizer gibi çevir.'
                : 'Telefonu yere paralel tut, metal ve mıknatıslı eşyadan uzak dur.'}
          </Yazi>
        )}
      </Cam>
    </View>
  );
}
const st = StyleSheet.create({
  ibre: { position: 'absolute', top: -9, alignSelf: 'center', borderLeftWidth: 8, borderRightWidth: 8, borderTopWidth: 13, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
});
