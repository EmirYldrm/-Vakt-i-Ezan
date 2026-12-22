import { BlurView } from 'expo-blur';
import React, { type ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Switch, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useTema, YAZI } from '../tema';

type Kalinlik = 'normal' | 'orta' | 'yari' | 'kalin';
export function Yazi({ k = 'normal', boy = 15, renk, style, ...p }: TextProps & { k?: Kalinlik; boy?: number; renk?: string }) {
  const t = useTema();
  return <Text maxFontSizeMultiplier={1.25} {...p} style={[{ fontFamily: YAZI[k], fontSize: boy, color: renk ?? t.yazi }, style as StyleProp<TextStyle>]} />;
}

/** Kutusuz metnin parlak gökte de okunmasını sağlayan yumuşak gölge; iç boşluk gölgenin kırpılmasını önler */
export const GOLGE: TextStyle = { textShadowColor: 'rgba(12,20,34,0.62)', textShadowRadius: 7, textShadowOffset: { width: 0, height: 1 }, padding: 8, margin: -8 };

/** Yarı saydam cam yüzey. Android'de canlı bulanıklık pahalı olduğundan biraz daha dolgun düz renk kullanılır. */
export function Cam({ children, style, opak, yaricap = 22 }: { children?: ReactNode; style?: StyleProp<ViewStyle>; opak?: boolean; yaricap?: number }) {
  const t = useTema();
  const bulanik = Platform.OS !== 'android' && !opak;
  return (
    <View style={[{ borderRadius: yaricap, borderWidth: 1, borderColor: t.camKenar, overflow: 'hidden' }, style]}>
      {bulanik && <BlurView intensity={26} tint={t.koyu ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: opak ? t.camOpak : bulanik ? t.cam : t.camDuz }]} />
      {children}
    </View>
  );
}

export function Satir({ baslik, alt, sag, onPress, son }: { baslik: string; alt?: string; sag?: ReactNode; onPress?: () => void; son?: boolean }) {
  const t = useTema();
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [st.satir, !son && { borderBottomWidth: 1, borderBottomColor: t.cizgi }, pressed && { backgroundColor: t.secili }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Yazi k="orta">{baslik}</Yazi>
        {alt ? <Yazi boy={13} renk={t.soluk} style={{ lineHeight: 18 }}>{alt}</Yazi> : null}
      </View>
      {sag}
    </Pressable>
  );
}
export function Anahtar({ deger, degis, etiket }: { deger: boolean; degis: (v: boolean) => void; etiket: string }) {
  const t = useTema();
  const acik = t.koyu ? '#c99a4e' : '#5f8358';
  return (
    <Switch accessibilityLabel={etiket} value={deger} onValueChange={degis} thumbColor="#ffffff" ios_backgroundColor={t.ray}
      trackColor={{ false: t.ray, true: acik }} {...(Platform.OS === 'web' ? { activeThumbColor: '#ffffff' } : {})} />
  );
}
export function Secenekler<T extends string | number>({ liste, deger, sec }: { liste: { d: T; ad: string }[]; deger: T; sec: (d: T) => void }) {
  const t = useTema();
  return (
    <View style={[st.secenekler, { backgroundColor: t.ray }]}>
      {liste.map(({ d, ad }) => (
        <Pressable key={String(d)} onPress={() => sec(d)} accessibilityRole="button" accessibilityState={{ selected: d === deger }}
          style={[st.secenek, liste.length > 4 && { paddingHorizontal: 2 }, d === deger && { backgroundColor: t.koyu ? 'rgba(190,212,255,0.26)' : 'rgba(255,255,255,0.86)' }]}>
          <Yazi k={d === deger ? 'yari' : 'orta'} boy={liste.length > 4 ? 12.5 : 13.5} renk={d === deger ? t.yazi : t.soluk} numberOfLines={1}>{ad}</Yazi>
        </Pressable>
      ))}
    </View>
  );
}
/** mesgul: iş sürerken döner işaret gösterir ve ikinci kez basılmaz */
export function Dugme({ ad, onPress, ikincil, mesgul, style }: { ad: string; onPress: () => void; ikincil?: boolean; mesgul?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTema();
  return (
    <Pressable onPress={onPress} disabled={mesgul} accessibilityRole="button" accessibilityState={{ busy: !!mesgul, disabled: !!mesgul }} accessibilityLabel={ad}
      style={({ pressed }) => [st.dugme, { backgroundColor: ikincil ? t.ray : t.koyu ? '#f0cf92' : t.vurgu, opacity: pressed ? 0.8 : 1 }, style]}>
      {mesgul ? <ActivityIndicator color={ikincil ? t.yazi : t.koyu ? '#1b2440' : '#fff8ec'} /> : <Yazi k="yari" renk={ikincil ? t.yazi : t.koyu ? '#1b2440' : '#fff8ec'}>{ad}</Yazi>}
    </Pressable>
  );
}
const st = StyleSheet.create({
  satir: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 11 },
  secenekler: { flexDirection: 'row', borderRadius: 14, padding: 3 },
  secenek: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 11, paddingHorizontal: 6 },
  dugme: { minHeight: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
});
