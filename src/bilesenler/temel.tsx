import { BlurView } from 'expo-blur';
import React, { type ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Switch, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useTema, YAZI } from '../tema';
import { Ikon, OkIkon, type IkonAdi } from './ikonlar';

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

/** Vurgu renginde hafif bir zemine oturan ikon */
export function IkonKutu({ ad, boy = 38, dolu }: { ad: IkonAdi; boy?: number; dolu?: boolean }) {
  const t = useTema();
  return (
    <View style={{ width: boy, height: boy, borderRadius: boy * 0.32, alignItems: 'center', justifyContent: 'center', backgroundColor: dolu ? t.vurgu : `${t.vurgu}${t.koyu ? '26' : '1f'}` }}>
      <Ikon ad={ad} boy={boy * 0.56} renk={dolu ? (t.koyu ? '#1b2440' : '#fff8ec') : t.vurgu} />
    </View>
  );
}
/** Yazısı olmayan yuvarlak düğme */
export function IkonDugme({ ad, etiket, onPress, renk, zemin, boy = 44, style }: { ad: IkonAdi; etiket: string; onPress: () => void; renk?: string; zemin?: string; boy?: number; style?: StyleProp<ViewStyle> }) {
  const t = useTema();
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={etiket}
      style={({ pressed }) => [{ width: boy, height: boy, borderRadius: boy / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: zemin ?? t.ray, opacity: pressed ? 0.65 : 1 }, style]}>
      <Ikon ad={ad} boy={boy * 0.48} renk={renk ?? t.yazi} kalin={2} />
    </Pressable>
  );
}
/** Başlığı ikonlu ayar alanı; altına seçenekler gelir */
export function Alan({ ikon, ad, not, children }: { ikon: IkonAdi; ad: string; not?: string; children: ReactNode }) {
  const t = useTema();
  return (
    <View style={{ paddingHorizontal: 20, paddingVertical: 12, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><IkonKutu ad={ikon} /><Yazi k="orta" boy={16} style={{ flex: 1 }}>{ad}</Yazi></View>
      {children}
      {not ? <Yazi boy={13} renk={t.soluk} style={{ lineHeight: 19 }}>{not}</Yazi> : null}
    </View>
  );
}

/** onPress verilip `sag` verilmezse sağda ok görünür */
export function Satir({ ikon, baslik, alt, sag, onPress, son }: { ikon?: IkonAdi; baslik: string; alt?: string; sag?: ReactNode; onPress?: () => void; son?: boolean }) {
  const t = useTema();
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [st.satir, !son && !ikon && { borderBottomWidth: 1, borderBottomColor: t.cizgi }, pressed && { backgroundColor: t.secili }]}>
      {ikon && <IkonKutu ad={ikon} />}
      <View style={{ flex: 1, gap: 3 }}>
        <Yazi k="orta" boy={16}>{baslik}</Yazi>
        {alt ? <Yazi boy={13} renk={t.soluk} style={{ lineHeight: 18 }}>{alt}</Yazi> : null}
      </View>
      {sag ?? (onPress ? <OkIkon renk={t.soluk} yon="sag" /> : null)}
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
export function Secenekler<T extends string | number>({ liste, deger, sec }: { liste: { d: T; ad: string; ikon?: (renk: string) => ReactNode }[]; deger: T; sec: (d: T) => void }) {
  const t = useTema();
  return (
    <View style={[st.secenekler, { backgroundColor: t.ray }]}>
      {liste.map(({ d, ad, ikon }) => (
        <Pressable key={String(d)} onPress={() => sec(d)} accessibilityRole="button" accessibilityState={{ selected: d === deger }}
          style={[st.secenek, ikon && { paddingVertical: 8, gap: 4 }, liste.length > 4 && { paddingHorizontal: 2 }, d === deger && { backgroundColor: t.koyu ? 'rgba(190,212,255,0.26)' : 'rgba(255,255,255,0.86)' }]}>
          {ikon?.(d === deger ? t.yazi : t.soluk)}
          <Yazi k={d === deger ? 'yari' : 'orta'} boy={liste.length > 4 ? 12.5 : 13.5} renk={d === deger ? t.yazi : t.soluk} numberOfLines={1}>{ad}</Yazi>
        </Pressable>
      ))}
    </View>
  );
}
/** mesgul: iş sürerken döner işaret gösterir ve ikinci kez basılmaz */
export function Dugme({ ad, ikon, onPress, ikincil, mesgul, style }: { ad: string; ikon?: IkonAdi; onPress: () => void; ikincil?: boolean; mesgul?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTema();
  const renk = ikincil ? t.yazi : t.koyu ? '#1b2440' : '#fff8ec';
  return (
    <Pressable onPress={onPress} disabled={mesgul} accessibilityRole="button" accessibilityState={{ busy: !!mesgul, disabled: !!mesgul }} accessibilityLabel={ad}
      style={({ pressed }) => [st.dugme, { backgroundColor: ikincil ? t.ray : t.koyu ? '#f0cf92' : t.vurgu, opacity: pressed ? 0.8 : 1 }, style]}>
      {mesgul ? <ActivityIndicator color={renk} /> : <>{ikon && <Ikon ad={ikon} boy={20} renk={renk} kalin={2} />}<Yazi k="yari" renk={renk} numberOfLines={1} style={{ flexShrink: 1 }}>{ad}</Yazi></>}
    </Pressable>
  );
}
const st = StyleSheet.create({
  satir: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 10 },
  secenekler: { flexDirection: 'row', borderRadius: 14, padding: 3 },
  secenek: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 11, paddingHorizontal: 6 },
  dugme: { minHeight: 50, borderRadius: 16, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
});
