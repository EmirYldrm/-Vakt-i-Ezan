import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import React, { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Dugme, GOLGE, IkonDugme, Yazi } from '../bilesenler/temel';
import { zikirHedefi, zikirKaydet, zikirOku, zikirSay, zikirYarim, useZikir } from '../hizmet/zikir';
import { gunYaz } from '../hizmet/zikirDenetimi';
import { USTYAZI, YAZI } from '../tema';
import { hedefSecenekleri, type ZikirGrubu } from '../veri/zikirler';

export type ZikirSecimi = { grup: ZikirGrubu; tek?: string; devam?: boolean };
const SOLUK = 'rgba(255,255,255,0.82)', ALTIN = '#ffdc9c', ZEMIN = 'rgba(255,255,255,0.16)';
const ARA = 46, TANE = 34, BOSLUK = 34, YARI = 6;
const titre = (f: () => Promise<void>) => { f().catch(() => {}); };

/** Zikir: yazılar manzaranın üstünde durur, ekranın her yerine dokunarak sayılır, tesbih taneleri parmakla birlikte akar */
export function ZikirEkrani({ secim, kapat }: { secim: ZikirSecimi; kapat: () => void }) {
  const uyanik = useUyanik();
  const { grup, tek, devam } = secim;
  const azHareket = useReducedMotion();
  const kayit = useZikir();
  const { height } = useWindowDimensions();
  const liste = useMemo(() => grup.zikirler.filter((z) => (tek ? z.id === tek : !z.tek)), [grup, tek]);
  const [{ sira, sayi }, setS] = useState(() => { const y = zikirOku().yarim; return devam && y?.grup === grup.id ? { sira: y.sira, sayi: y.sayi } : { sira: 0, sayi: 0 }; });
  const bitti = sira >= liste.length;
  const z = liste[Math.min(sira, liste.length - 1)];
  const hedef = kayit.hedef[z.id] ?? z.sayi;
  const secenekler = tek ? hedefSecenekleri(z) : [];

  // Dokunuşlar çok hızlı gelebilir: sayaç, çizimi beklemeden buradan yürür
  const an = useRef({ sira, sayi });
  const bekle = useRef(false);
  const yaz = useCallback((s: number, n: number) => { an.current = { sira: s, sayi: n }; setS({ sira: s, sayi: n }); if (!tek) zikirYarim(s < liste.length && (s || n) ? { gun: gunYaz(new Date()), grup: grup.id, sira: s, sayi: n } : null); }, [grup.id, liste.length, tek]);
  useEffect(() => zikirKaydet, []);

  const ip = useSharedValue(sayi);
  const sakin = useSharedValue(0);
  const nefes = useSharedValue(0);
  const halka = useSharedValue(1), hx = useSharedValue(0), hy = useSharedValue(0);
  useEffect(() => { if (!azHareket) nefes.value = withRepeat(withTiming(1, { duration: 5200, easing: Easing.inOut(Easing.sin) }), -1, true); }, [azHareket, nefes]);
  const zaman = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(zaman.current), []);

  // Halka sayfaya değil bu kutuya göre çizilir: üst çubuk ve kenar boşluğu düşülmezse parmağın altına kayar
  const kutu = useRef<React.ComponentRef<typeof Pressable>>(null);
  const dalga = (x: number, y: number) => kutu.current?.measure((_x, _y, _g, _b, sx, sy) => { hx.value = x - sx; hy.value = y - sy; halka.value = 0; halka.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }); });
  const say = (e?: GestureResponderEvent) => {
    if (an.current.sira >= liste.length || bekle.current) return;
    uyanik.dokun();
    const n = an.current.sayi + 1, son = hedef > 0 && n >= hedef;
    zikirSay(1);
    ip.value = withTiming(n, { duration: azHareket ? 0 : 240, easing: Easing.out(Easing.cubic) });
    // sayarken açıklamalar geri çekilir, durunca döner
    sakin.value = withSequence(withTiming(1, { duration: 500 }), withDelay(3200, withTiming(0, { duration: 1400 })));
    if (e && !azHareket) dalga(e.nativeEvent.pageX, e.nativeEvent.pageY);
    if (son) titre(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
    else titre(() => Haptics.impactAsync(n % 33 === 0 ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light));
    if (!son) return yaz(an.current.sira, n);
    // son tane yerine otursun, sonra sıradakine geçilir
    an.current = { ...an.current, sayi: n }; setS({ ...an.current }); bekle.current = true;
    zaman.current = setTimeout(() => { bekle.current = false; ip.value = 0; yaz(an.current.sira + 1, 0); }, 650);
  };
  const geri = () => {
    if (bekle.current || !an.current.sayi) return;
    zikirSay(-1); ip.value = withTiming(an.current.sayi - 1, { duration: 200 }); yaz(an.current.sira, an.current.sayi - 1);
  };
  const bastan = () => { ip.value = 0; yaz(0, 0); };

  const sakinStil = useAnimatedStyle(() => ({ opacity: 1 - sakin.value * 0.72 }));
  const nefesStil = useAnimatedStyle(() => ({ opacity: 0.35 + nefes.value * 0.4, transform: [{ scale: 0.94 + nefes.value * 0.12 }] }));
  const halkaStil = useAnimatedStyle(() => ({ opacity: (1 - halka.value) * 0.5, transform: [{ translateX: hx.value - 60 }, { translateY: hy.value - 60 }, { scale: 0.25 + halka.value * 1.1 }] }));
  const uzun = z.arapca.length > 160 || (!!z.ozel && z.okunus.length > 180), arapcaBoy = z.arapca.length < 34 ? 46 : z.arapca.length < 110 ? 33 : 26;
  const bugun = kayit.gunler[gunYaz(new Date())] ?? 0;

  return (
    <Animated.View entering={FadeIn.duration(700)} exiting={FadeOut.duration(350)} style={{ flex: 1 }}>
      {uyanik.acik && !bitti && <UyanikTut />}
      <View pointerEvents="none" style={st.perde}>
        <Svg width="100%" height="100%">
          <Defs><LinearGradient id="zp" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#0a1226" stopOpacity={0.62} /><Stop offset="0.5" stopColor="#0a1226" stopOpacity={0.5} /><Stop offset="0.72" stopColor="#0a1226" stopOpacity={0.3} /><Stop offset="1" stopColor="#0a1226" stopOpacity={0.62} /></LinearGradient></Defs>
          <Rect width="100%" height="100%" fill="url(#zp)" />
        </Svg>
      </View>
      <View style={st.ust}>
        <View style={{ flex: 1, gap: 7 }}>
          <Yazi k="yari" boy={16} renk={USTYAZI} style={GOLGE}>{grup.ad}</Yazi>
          {liste.length > 1 && <View style={{ flexDirection: 'row', gap: 5 }}>{liste.map((x, i) => <View key={x.id} style={{ height: 3, flex: 1, maxWidth: 34, borderRadius: 2, backgroundColor: i < sira ? ALTIN : i === sira ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.28)' }} />)}</View>}
        </View>
        <IkonDugme ad="kapat" etiket="Zikirden çık" onPress={kapat} renk={USTYAZI} zemin={ZEMIN} />
      </View>

      {bitti ? (
        <Animated.View entering={FadeIn.duration(1200)} style={st.son}>
          <Yazi boy={40} renk={ALTIN} style={[GOLGE, { fontFamily: YAZI.arapca, lineHeight: 74, textAlign: 'center' }]}>تَقَبَّلَ اللَّهُ</Yazi>
          <Yazi k="yari" boy={25} renk={USTYAZI} style={GOLGE}>Allah kabul etsin</Yazi>
          <Yazi boy={15} renk={SOLUK} style={[GOLGE, { textAlign: 'center' }]}>Bugün {bugun} zikir çektin</Yazi>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 26 }}><Dugme ad="Yeniden" ikon="yenile" ikincil onPress={bastan} style={{ flex: 1 }} /><Dugme ad="Bitir" ikon="tik" onPress={kapat} style={{ flex: 1 }} /></View>
        </Animated.View>
      ) : (
        <Pressable ref={kutu} onPress={say} accessibilityRole="button"
          accessibilityLabel={`${z.ad}, ${sayi}${hedef ? `, hedef ${hedef}` : ''}. Saymak için dokun`} style={{ flex: 1 }}>
          <View pointerEvents="none" style={st.isikYer}><Animated.View style={nefesStil}><Isik /></Animated.View></View>
          <Animated.View key={`${z.id}`} entering={FadeIn.duration(800)} style={{ flex: 1 }}>
            <ScrollView scrollEnabled={uzun} showsVerticalScrollIndicator={false} pointerEvents={uzun ? 'auto' : 'none'} contentContainerStyle={st.metin}>
              <Metin say={uzun ? say : undefined}>
                {!!z.arapca && <Yazi boy={arapcaBoy} renk="#fffaf0" style={[GOLGE, { fontFamily: YAZI.arapca, lineHeight: arapcaBoy * 1.95, textAlign: 'center', writingDirection: 'rtl' }]}>{z.arapca}</Yazi>}
                {z.arapca ? <Yazi k="orta" boy={16.5} renk={USTYAZI} style={[GOLGE, st.orta]}>{z.okunus}</Yazi>
                  : <Yazi k="yari" boy={z.okunus.length < 40 ? 32 : 22} renk="#fffaf0" style={[GOLGE, { textAlign: 'center', lineHeight: z.okunus.length < 40 ? 44 : 34 }]}>{z.okunus}</Yazi>}
                <Animated.View style={[{ gap: 16, alignItems: 'center' }, sakinStil]}>
                  {z.ozel ? <Yazi k="yari" boy={12.5} renk={ALTIN} style={[GOLGE, st.orta]}>Kendi eklediğin</Yazi> : <>
                    <Yazi boy={14.5} renk={SOLUK} style={[GOLGE, st.orta]}>{z.anlam}</Yazi>
                    <View style={st.hadis}><Yazi boy={13} renk={SOLUK} style={[st.orta, { lineHeight: 19 }]}>{z.not}</Yazi><Yazi k="yari" boy={12.5} renk={ALTIN} style={st.orta}>{z.kaynak}</Yazi></View>
                  </>}
                </Animated.View>
              </Metin>
            </ScrollView>
          </Animated.View>
          <View pointerEvents="none" style={{ alignItems: 'center' }}>
            <Yazi k="kalin" boy={58} renk={USTYAZI} style={[GOLGE, { fontVariant: ['tabular-nums'], lineHeight: 68 }]}>{sayi}</Yazi>
            <Yazi boy={13.5} renk={SOLUK} style={GOLGE}>{hedef ? `${hedef} içinden` : 'dilediğin kadar'}</Yazi>
          </View>
          <View pointerEvents="none" style={{ height: Math.min(130, height * 0.15) }}><Tesbih ip={ip} hedef={hedef} sayi={sayi} /></View>
          <Animated.View pointerEvents="none" style={[st.halka, halkaStil]} />
        </Pressable>
      )}
      {!bitti && (
        <View style={st.alt}>
          <View style={st.dugme}>{sayi > 0 && <IkonDugme ad="geriAl" etiket="Son dokunuşu geri al" onPress={geri} renk={USTYAZI} zemin={ZEMIN} />}</View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {secenekler.map((n) => (
              <Pressable key={n} onPress={() => { zikirHedefi(z.id, n); if (n && an.current.sayi >= n) bastan(); }} accessibilityRole="button" accessibilityState={{ selected: n === hedef }} style={[st.hedef, n === hedef && { backgroundColor: 'rgba(255,220,156,0.28)', borderColor: ALTIN }]}>
                <Yazi k="yari" boy={13} renk={USTYAZI}>{n || 'Serbest'}</Yazi>
              </Pressable>
            ))}
          </View>
          {liste.length > 1 ? <View style={[st.dugme, { alignItems: 'flex-end' }]}><IkonDugme ad="ileri" etiket="Sonraki zikir" onPress={() => { if (!bekle.current) { ip.value = 0; yaz(an.current.sira + 1, 0); } }} renk={USTYAZI} zemin={ZEMIN} /></View> : <View style={st.dugme} />}
        </View>
      )}
    </Animated.View>
  );
}

/** Son dokunuştan sonra ekran bu kadar açık tutulur; telefon unutulursa kendi süresinde kapanır */
const UYANIK_MS = 3 * 60_000;
function useUyanik() {
  const [acik, setAcik] = useState(true);
  const z = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dokun = useCallback(() => { clearTimeout(z.current); setAcik(true); z.current = setTimeout(() => setAcik(false), UYANIK_MS); }, []);
  useEffect(() => { dokun(); return () => clearTimeout(z.current); }, [dokun]);
  return { acik, dokun };
}
function UyanikTut() { useKeepAwake('zikir', { suppressDeactivateWarnings: true }); return null; }

/** Uzun metin kaydırılabildiği için dokunuşu kendi alır; kısa metinde dokunuş arkadaki ekrana geçer */
function Metin({ say, children }: { say?: (e: GestureResponderEvent) => void; children: ReactNode }) {
  return say ? <Pressable onPress={say} accessible={false} style={st.dizi}>{children}</Pressable> : <View style={st.dizi}>{children}</View>;
}
/** Metnin ardında yavaşça nefes alan ışık */
const Isik = React.memo(function Isik() {
  return <Svg width={360} height={360}><Defs><RadialGradient id="zi" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#ffdf9f" stopOpacity={0.42} /><Stop offset="0.5" stopColor="#ffdf9f" stopOpacity={0.13} /><Stop offset="1" stopColor="#ffdf9f" stopOpacity={0} /></RadialGradient></Defs><Circle cx={180} cy={180} r={180} fill="url(#zi)" /></Svg>;
});

/** İpteki taneler: sayılanlar sola geçer, ortadaki boşluktan her dokunuşta bir tane kayar */
const Tesbih = React.memo(function Tesbih({ ip, hedef, sayi }: { ip: SharedValue<number>; hedef: number; sayi: number }) {
  const { width } = useWindowDimensions();
  const orta = Math.min(width, 520) / 2 - 18;
  // her tane 2*YARI+2'de bir yeniden kullanılır; sayı değişince yalnızca bir tane öbür uca geçer
  const adet = YARI * 2 + 2, ilk = sayi - YARI - 1;
  return <>{Array.from({ length: adet }, (_, j) => { const n = ilk + ((((j - ilk) % adet) + adet) % adet); return <Tane key={j} n={n} ip={ip} orta={orta} gizli={n < 0 || (hedef > 0 && n >= hedef)} nisan={(n + 1) % 33 === 0} />; })}</>;
});
const Tane = React.memo(function Tane({ n, ip, orta, gizli, nisan }: { n: number; ip: SharedValue<number>; orta: number; gizli: boolean; nisan: boolean }) {
  const stil = useAnimatedStyle(() => {
    const k = n + 0.5 - ip.value;                                // eksi: sayıldı, artı: sırada
    const itme = Math.max(-1, Math.min(1, k * 2)) * BOSLUK, x = k * ARA + itme, u = x / 190;
    return { opacity: gizli ? 0 : Math.max(0, 1 - Math.abs(u) ** 3 * 0.75), transform: [{ translateX: orta + x - TANE / 2 }, { translateY: 26 + u * u * 34 }, { scale: 1 - Math.min(0.3, Math.abs(u) * 0.2) }] };
  }, [n, gizli, orta]);
  const parlak = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(Math.max(0, Math.min(1, ip.value - n)), [0, 1], ['rgba(20,24,40,0.34)', 'rgba(255,214,140,0)']) }), [n]);
  return <Animated.View style={[st.tane, stil]}><TaneResmi nisan={nisan} /><Animated.View style={[StyleSheet.absoluteFill, { borderRadius: TANE / 2 }, parlak]} /></Animated.View>;
});
const TaneResmi = React.memo(function TaneResmi({ nisan }: { nisan: boolean }) {
  const r = TANE / 2, ad = nisan ? 'tn' : 'tt';
  return (
    <Svg width={TANE} height={TANE}>
      <Defs><RadialGradient id={ad} cx="36%" cy="30%" r="75%"><Stop offset="0" stopColor={nisan ? '#e4fff4' : '#fff0cc'} /><Stop offset="0.35" stopColor={nisan ? '#5fb59a' : '#dba155'} /><Stop offset="1" stopColor={nisan ? '#1d5a4c' : '#74401c'} /></RadialGradient></Defs>
      <Circle cx={r} cy={r} r={r - 1} fill={`url(#${ad})`} /><Circle cx={r * 0.7} cy={r * 0.58} r={3} fill="#ffffff" opacity={0.75} />
    </Svg>
  );
});
const st = StyleSheet.create({
  perde: { position: 'absolute', left: -400, right: -400, top: -200, bottom: -200 },
  ust: { flexDirection: 'row', alignItems: 'center', gap: 18, minHeight: 46, paddingHorizontal: 4 },
  metin: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 14 }, orta: { textAlign: 'center', lineHeight: 23 },
  dizi: { alignItems: 'center', gap: 14, alignSelf: 'stretch' },
  hadis: { gap: 6, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.22)', maxWidth: 380 },
  isikYer: { position: 'absolute', left: 0, right: 0, top: 0, height: '56%', alignItems: 'center', justifyContent: 'center' },
  halka: { position: 'absolute', left: 0, top: 0, width: 120, height: 120, borderRadius: 60, borderWidth: 1.5, borderColor: ALTIN, backgroundColor: 'rgba(255,220,156,0.10)' },
  tane: { position: 'absolute', left: 0, top: 0, width: TANE, height: TANE },
  alt: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, dugme: { minWidth: 72, minHeight: 44, justifyContent: 'center' },
  hedef: { minWidth: 52, minHeight: 40, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.34)', alignItems: 'center', justifyContent: 'center' },
  son: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12 },
});
