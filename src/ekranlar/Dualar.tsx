import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { KitapIkon, OkIkon } from '../bilesenler/ikonlar';
import { Cam, Secenekler, Yazi } from '../bilesenler/temel';
import { useTema, YAZI } from '../tema';
import { AYETLER } from '../veri/ayetler';
import { DUALAR, ZIKIRLER } from '../veri/dualar';

export const Dualar = React.memo(function Dualar() {
  const [bolum, setBolum] = useState<'dua' | 'tesbih'>('dua');
  return (
    <View style={{ flex: 1, gap: 12 }}>
      <Cam style={{ padding: 5 }} yaricap={19}><Secenekler liste={[{ d: 'dua', ad: 'Dualar' }, { d: 'tesbih', ad: 'Tesbih' }]} deger={bolum} sec={setBolum} /></Cam>
      {bolum === 'dua' ? <Liste /> : <Tesbih />}
    </View>
  );
});

/** Cihaz takvimine göre gün sayısı; ayet gece yarısı değişir */
const yerelGun = () => { const b = new Date(); return Math.floor(Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) / 86_400_000); };

function Liste() {
  const t = useTema();
  const [acik, setAcik] = useState<string | null>(null);
  const ayet = AYETLER[yerelGun() % AYETLER.length];
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 14 }} style={{ borderRadius: 22 }}>
      <Cam style={st.ayet}>
        <View><KitapIkon renk={t.soluk} boy={30} /></View>
        <Yazi boy={14} style={{ flex: 1, lineHeight: 20 }}><Yazi k="yari" boy={14}>Günün Ayeti: </Yazi>“{ayet.metin}” ({ayet.kaynak})</Yazi>
      </Cam>
      {DUALAR.map((b) => (
        <Cam key={b.baslik}>
          <Yazi k="yari" boy={17} style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 6 }}>{b.baslik}</Yazi>
          {b.dualar.map((d, i) => {
            const a = acik === d.ad;
            return (
              <View key={d.ad} style={i < b.dualar.length - 1 && { borderBottomWidth: 1, borderBottomColor: t.cizgi }}>
                <Pressable onPress={() => setAcik(a ? null : d.ad)} accessibilityRole="button" accessibilityState={{ expanded: a }} style={st.satir}>
                  <Yazi k={a ? 'yari' : 'orta'} boy={16} style={{ flex: 1 }}>{d.ad}</Yazi>
                  {d.not ? <Yazi boy={13} renk={t.soluk}>{d.not}</Yazi> : null}
                  <View style={a && { transform: [{ rotate: '180deg' }] }}><OkIkon renk={t.soluk} /></View>
                </Pressable>
                {a && (
                  <View style={{ paddingHorizontal: 18, paddingBottom: 18, gap: 12 }}>
                    <Yazi boy={25} style={{ fontFamily: YAZI.arapca, lineHeight: 48, textAlign: 'right', writingDirection: 'rtl' }}>{d.arapca}</Yazi>
                    <Yazi k="orta" boy={15.5} style={{ lineHeight: 24 }}>{d.okunus}</Yazi>
                    <Yazi boy={15} renk={t.soluk} style={{ lineHeight: 23 }}>{d.anlam}</Yazi>
                  </View>
                )}
              </View>
            );
          })}
        </Cam>
      ))}
    </ScrollView>
  );
}

function Tesbih() {
  const t = useTema();
  const [{ sira, sayi }, setS] = useState({ sira: 0, sayi: 0 });
  const bitti = sira >= ZIKIRLER.length;
  const z = ZIKIRLER[Math.min(sira, ZIKIRLER.length - 1)];
  const R = 104;
  const cevre = 2 * Math.PI * R;
  const bas = () => {
    if (bitti) return setS({ sira: 0, sayi: 0 });
    const son = sayi + 1 >= z.hedef;
    (son ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => {});
    setS(son ? { sira: sira + 1, sayi: 0 } : { sira, sayi: sayi + 1 });
  };
  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <Cam yaricap={28} style={{ alignItems: 'center', paddingVertical: 28, gap: 22 }}>
        <View style={{ alignItems: 'center', gap: 5, paddingHorizontal: 20 }}>
          <Yazi k="yari" boy={24}>{bitti ? 'Allah kabul etsin' : z.ad}</Yazi>
          <Yazi boy={14.5} renk={t.soluk} style={{ textAlign: 'center' }}>{bitti ? 'Üç tesbihi de tamamladın' : z.anlam}</Yazi>
        </View>
        <Pressable onPress={bas} accessibilityRole="button" accessibilityLabel={bitti ? 'Yeniden başla' : `${z.ad}, ${sayi}. Saymak için dokun`}
          style={({ pressed }) => ({ width: 230, height: 230, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.975 : 1 }] })}>
          <Svg width={230} height={230} viewBox="-115 -115 230 230" style={StyleSheet.absoluteFill}>
            <Circle r={R - 9} fill={t.koyu ? 'rgba(10,20,42,0.45)' : 'rgba(255,255,255,0.45)'} />
            <Circle r={R} fill="none" stroke={t.ray} strokeWidth={8} />
            {(bitti || sayi > 0) && <Circle r={R} fill="none" stroke={t.vurgu} strokeWidth={8} strokeLinecap="round" strokeDasharray={`${cevre * (bitti ? 1 : sayi / z.hedef)} ${cevre * 2}`} transform="rotate(-90)" />}
          </Svg>
          {bitti ? <Yazi k="yari" boy={17} renk={t.vurgu}>Yeniden başla</Yazi> : (
            <><Yazi k="kalin" boy={64} renk={t.vurgu} style={{ fontVariant: ['tabular-nums'], lineHeight: 74 }}>{sayi}</Yazi><Yazi boy={14} renk={t.soluk}>{z.hedef} içinden</Yazi></>
          )}
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {ZIKIRLER.map((x, i) => <View key={x.ad} style={{ width: 34, height: 5, borderRadius: 3, backgroundColor: i < sira ? t.vurgu : t.ray }} />)}
        </View>
        <Pressable onPress={() => setS({ sira: 0, sayi: 0 })} hitSlop={12} disabled={!sira && !sayi} accessibilityRole="button" style={{ opacity: !sira && !sayi ? 0 : 1 }}><Yazi k="orta" boy={14.5} renk={t.soluk}>Sıfırla</Yazi></Pressable>
      </Cam>
    </View>
  );
}
const st = StyleSheet.create({
  ayet: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16 }, satir: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18 } });
