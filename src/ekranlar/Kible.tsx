import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { Ikon, PinIkon } from '../bilesenler/ikonlar';
import { Cam, Dugme, Yazi } from '../bilesenler/temel';
import { useAyarlar } from '../hizmet/ayarlar';
import { gercekYer } from '../hizmet/konum';
import { aciFarki } from '../pusula/hesap';
import { usePusula } from '../pusula/usePusula';
import { useTema, YAZI } from '../tema';
import { kabeUzakligiKm, kibleAcisi, type Konum } from '../vakit/hesap';

/** Seçili şehirden bu kadar uzaktaysa kıble, telefonun bulunduğu yerden hesaplanır */
const UZAK_KM = 25;

export const Kible = React.memo(function Kible() {
  const t = useTema();
  const { konum } = useAyarlar();
  const { width, height } = useWindowDimensions();
  const boy = Math.min(width - 72, height * 0.4, 360);

  // Kıble, seçilen şehre değil telefonun durduğu yere bağlıdır. İzin zaten verilmişse bakılır, yeni izin istenmez
  const [gercek, setGercek] = useState<Konum | null>(null);
  useEffect(() => {
    let iptal = false;
    gercekYer().then((y) => { if (!iptal) setGercek(y); });
    return () => { iptal = true; };
  }, [konum]);
  const baskaYer = !!gercek && uzaklikKm(gercek, konum) > UZAK_KM;
  const yer = baskaYer ? gercek : konum;
  const aci = kibleAcisi(yer);

  const [{ yon, zayif }, setOkuma] = useState({ yon: 0, zayif: false });
  const [deneme, setDeneme] = useState(0);
  const donus = useSharedValue(0);
  const hedef = useRef(0);
  const durum = usePusula(yer, deneme, (o) => {
    // 359° → 0° geçişinde pusula ters yöne tam tur atmasın
    hedef.current += aciFarki(-o.yon - hedef.current);
    donus.value = withSpring(hedef.current, { damping: 27, stiffness: 180 });
    // Kadran her ölçümde döner; yazı yalnızca bir derece değişince yenilenir
    const tam = Math.round(o.yon);
    setOkuma((e) => (Math.abs(aciFarki(e.yon - o.yon)) < 0.8 && e.zayif === o.zayif ? e : { yon: tam, zayif: o.zayif }));
  });

  const sapma = aciFarki(aci - yon);
  const once = useRef(false);
  // Sınırda titremesin: 3° içine girince hizalı, 5° dışına çıkınca değil. Güvenilmeyen pusulayla hizalı denmez
  const hizali = durum === 'calisiyor' && !zayif && Math.abs(sapma) <= (once.current ? 5 : 3);
  useEffect(() => {
    if (hizali && !once.current) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    once.current = hizali;
  }, [hizali]);

  const don = useAnimatedStyle(() => ({ transform: [{ rotate: `${donus.value}deg` }] }));
  const yonRenk = hizali ? (t.koyu ? '#9fe0a8' : '#3c7a3f') : t.vurgu;
  const derece = Math.abs(Math.round(sapma));
  const mesaj = durum === 'calisiyor'
    ? hizali ? 'Kıbleye dönüksün' : zayif && derece <= 5 ? 'Kıble bu yönde olabilir' : `${derece}° ${sapma > 0 ? 'sağa' : 'sola'} dön`
    : durum === 'izin-yok' ? 'Pusula için konum izni gerekiyor'
      : durum === 'yok' ? `Kıble ${Math.round(aci)}°` : 'Pusula hazırlanıyor';

  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <Cam yaricap={28} style={{ paddingVertical: 26, alignItems: 'center', gap: 20 }}>
        <View style={{ alignItems: 'center', gap: 4, paddingHorizontal: 18 }}>
          <Yazi k="yari" boy={21} renk={hizali ? yonRenk : t.yazi} style={{ textAlign: 'center' }}>{mesaj}</Yazi>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <PinIkon renk={t.soluk} boy={16} />
          <Yazi boy={14} renk={t.soluk} style={{ flexShrink: 1 }}>{baskaYer ? 'Bulunduğun yer' : konum.ad} • Kâbe’ye {Math.round(kabeUzakligiKm(yer)).toLocaleString('tr-TR')} km</Yazi>
          </View>
        </View>
        <View style={{ width: boy, height: boy }}>
          <Animated.View style={[StyleSheet.absoluteFill, don]}>
            <Kadran boy={boy} aci={aci} yonRenk={yonRenk} />
          </Animated.View>
          {durum !== 'yok' && <View style={[st.ibre, { borderTopColor: yonRenk }]} />}
        </View>
        {durum === 'izin-yok' ? <Dugme ad="İzin ver" ikon="pin" onPress={() => setDeneme((x) => x + 1)} /> : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 24 }}>
          <Ikon ad={zayif ? 'yenile' : durum === 'yok' ? 'bilgi' : 'telefon'} renk={zayif ? t.vurgu : t.soluk} />
          <Yazi boy={13.5} k={zayif ? 'orta' : 'normal'} renk={zayif ? t.vurgu : t.soluk} style={{ flexShrink: 1, lineHeight: 19 }}>
            {durum === 'yok' ? 'Bu cihazda pusula yok. Açı, gerçek kuzeyden saat yönünde ölçülür.'
              : zayif ? 'Pusula şu an yanılıyor olabilir. Metal, mıknatıslı kılıf ve elektronik eşyadan uzaklaş, telefonu havada 8 çizer gibi çevir.'
                : 'Telefonu yere paralel tut, metal ve mıknatıslı eşyadan uzak dur.'}
          </Yazi>
          </View>
        )}
      </Cam>
    </View>
  );
});

/** Kadranın çizimi ağırdır; pusula dönerken yeniden kurulmaz, yalnızca bütün olarak döndürülür */
const Kadran = React.memo(function Kadran({ boy, aci, yonRenk }: { boy: number; aci: number; yonRenk: string }) {
  const t = useTema();
  return (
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
  );
});

const uzaklikKm = (a: Konum, b: Konum) =>
  Math.hypot(a.enlem - b.enlem, (a.boylam - b.boylam) * Math.cos((a.enlem * Math.PI) / 180)) * 111.2;

const st = StyleSheet.create({
  ibre: { position: 'absolute', top: -9, alignSelf: 'center', borderLeftWidth: 8, borderRightWidth: 8, borderTopWidth: 13, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
});
