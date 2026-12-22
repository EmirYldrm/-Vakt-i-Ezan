import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EN_GENIS, useTema } from '../tema';
import { ADIMLAR, kartYeri, type Adim, type Kutu } from './gezginAdimlari';
import { Cam, Dugme, IkonKutu, Yazi } from './temel';

type Oge = React.ComponentRef<typeof View>;
/** Gezginin aydınlatacağı gerçek ekran parçaları */
const hedefler = new Map<string, Oge>();
export const useHedef = (ad: string) => useCallback((v: Oge | null) => { if (v) hedefler.set(ad, v); else hedefler.delete(ad); }, [ad]);

const olc = (v: Oge) => new Promise<Kutu>((coz) => v.measureInWindow((x, y, g, b) => coz({ x, y, g, b })));
const KARE = 48;
const PAY = 8;

/**
 * İlk açılış gezgini: uygulamanın kendi düğmelerini tek tek aydınlatır, sekmeler arkada gerçekten açılır.
 * Her adımda geçilebilir; Ayarlar'dan yeniden başlatılır.
 */
export function Gezgin({ sekmeAc, bitir }: { sekmeAc: (s: Adim['sekme']) => void; bitir: () => void }) {
  const t = useTema();
  const ic = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const azHareket = useReducedMotion();
  const [n, setN] = useState(0);
  const [kutu, setKutu] = useState<Kutu | null>(null);
  const [boy, setBoy] = useState(200);
  const kok = useRef<Oge>(null);
  const adim = ADIMLAR[n];

  const x = useSharedValue(width / 2), y = useSharedValue(height / 2), g = useSharedValue(0), b = useSharedValue(0);
  useEffect(() => {
    let bitti = false;
    sekmeAc(adim.sekme);
    (async () => {
      let k: Kutu | null = null;
      // Yeni açılan sekmenin yerleşmesi birkaç kare sürebilir
      for (let i = 0; i < 20 && !bitti && adim.hedef; i++) {
        await new Promise((r) => requestAnimationFrame(r));
        const v = hedefler.get(adim.hedef);
        if (!v || !kok.current) continue;
        const [h, z] = await Promise.all([olc(v), olc(kok.current)]);
        if (h.g > 0 && h.b > 0) { k = { x: h.x - z.x - PAY, y: h.y - z.y - PAY / 2, g: h.g + 2 * PAY, b: h.b + PAY }; break; }
      }
      if (bitti) return;
      const s = { duration: azHareket ? 0 : 380, easing: Easing.inOut(Easing.cubic) };
      const h = k ?? { x: width / 2, y: height * 0.36, g: 0, b: 0 };
      x.value = withTiming(h.x, s); y.value = withTiming(h.y, s); g.value = withTiming(h.g, s); b.value = withTiming(h.b, s);
      setKutu(k);
      AccessibilityInfo.announceForAccessibility(`${adim.baslik}. ${adim.metin}`);
    })();
    return () => { bitti = true; };
    // sekmeAc her çizimde yeniden kurulur; adım değişince bir kez çalışması yeter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, width, height, azHareket]);

  // Delik, dört kenarı ekranı örtecek kadar kalın bir çerçeveyle açılır
  const delik = useAnimatedStyle(() => ({ left: x.value - height, top: y.value - height, width: g.value + 2 * height, height: b.value + 2 * height, borderWidth: height, borderRadius: height + 18 }));
  const halka = useAnimatedStyle(() => ({ left: x.value, top: y.value, width: g.value, height: b.value, opacity: g.value > KARE / 2 ? 1 : 0 }));
  const son = n === ADIMLAR.length - 1;
  const yer = kartYeri(kutu, boy, height, ic.top + 12, ic.bottom + 12);

  return (
    <Animated.View ref={kok as never} entering={azHareket ? undefined : FadeIn.duration(250)} style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} accessibilityViewIsModal>
      {/* Gezgin sürerken altındaki düğmelere yanlışlıkla basılmaz */}
      <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={() => {}} />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', borderColor: 'rgba(7,13,26,0.66)' }, delik]} />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', borderRadius: 18, borderWidth: 2, borderColor: '#ffd795' }, halka]} />
      <View pointerEvents="box-none" style={[st.kart, { top: yer }]}>
        <Cam opak yaricap={24} style={{ width: '100%', maxWidth: EN_GENIS - 40 }}>
          <View onLayout={(e) => setBoy(e.nativeEvent.layout.height)} style={{ padding: 20, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <IkonKutu ad={adim.ikon} boy={42} dolu />
              <Yazi k="yari" boy={19} style={{ flex: 1 }} accessibilityRole="header">{adim.baslik}</Yazi>
              <Yazi boy={13} renk={t.soluk} style={{ fontVariant: ['tabular-nums'] }} accessibilityLabel={`${ADIMLAR.length} adımın ${n + 1}. adımı`}>{n + 1} / {ADIMLAR.length}</Yazi>
            </View>
            <Yazi boy={15.5} renk={t.soluk} style={{ lineHeight: 23 }}>{adim.metin}</Yazi>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <Dugme ikincil style={{ flex: 1 }} ad={n ? 'Geri' : 'Geç'} onPress={() => (n ? setN(n - 1) : bitir())} />
              <Dugme style={{ flex: 1.5 }} ad={son ? 'Başla' : 'Devam'} onPress={() => (son ? bitir() : setN(n + 1))} />
            </View>
            {n > 0 && !son && (
              <Pressable onPress={bitir} accessibilityRole="button" style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center', marginBottom: -10 }}>
                <Yazi k="orta" boy={14} renk={t.soluk}>Tanıtımı geç</Yazi>
              </Pressable>
            )}
          </View>
        </Cam>
      </View>
    </Animated.View>
  );
}
const st = StyleSheet.create({ kart: { position: 'absolute', left: 0, right: 0, paddingHorizontal: 18, alignItems: 'center' } });
