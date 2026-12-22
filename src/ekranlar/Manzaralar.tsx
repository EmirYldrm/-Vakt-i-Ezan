import * as Haptics from 'expo-haptics';
import React, { useMemo, useRef, useState } from 'react';
import { FlatList, Image, PanResponder, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { TikIkon } from '../bilesenler/ikonlar';
import { Dugme, GOLGE, IkonDugme, Yazi } from '../bilesenler/temel';
import { ayarla, useAyarlar } from '../hizmet/ayarlar';
import { VURGULAR } from '../hizmet/gorunum';
import { DOSYALAR } from '../sahne/manzaraDosyalari';
import { MANZARA_KIMLIKLERI, MANZARALAR, type Bolge, type ManzaraKimligi } from '../sahne/manzaralar';
import { USTYAZI } from '../tema';

const BOLUMLER: { d: Bolge | 'hepsi'; ad: string }[] = [{ d: 'hepsi', ad: 'Tümü' }, { d: 'harem', ad: 'Kutsal mekânlar' }, { d: 'turkiye', ad: 'Türkiye' }, { d: 'dunya', ad: 'Dünya' }];
const ARA = 12;

/** Arka plan kütüphanesi. Dokunulan manzara arkada hemen canlanır; kartlar altta durur ki sahne görünsün.
 * Uygula, boş bir yere dokunmak ya da aşağı kaydırmak seçilen manzarayla ana sayfaya döner. */
export const Manzaralar = React.memo(function Manzaralar({ izle, bitir }: { izle: () => void; bitir: () => void }) {
  const bitirRef = useRef(bitir);
  bitirRef.current = bitir;
  const cek = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, h) => h.dy > 16 && h.dy > Math.abs(h.dx) * 1.5,
    onPanResponderRelease: (_, h) => { if (h.dy > 50) bitirRef.current(); },
  }), []);
  const { manzara, gorunum } = useAyarlar();
  const vurgu = VURGULAR[gorunum.vurgu].renk;
  const { height } = useWindowDimensions();
  const [bolum, setBolum] = useState<Bolge | 'hepsi'>('hepsi');
  const liste = useMemo(() => MANZARA_KIMLIKLERI.filter((k) => bolum === 'hepsi' || MANZARALAR[k].bolge === bolum), [bolum]);
  const serit = useRef<FlatList<ManzaraKimligi>>(null);
  const boy = Math.round(Math.min(200, Math.max(128, height * 0.2)));
  const en = Math.round(boy * 0.8);
  const secili = MANZARALAR[manzara];
  const ilk = Math.max(0, liste.indexOf(manzara));

  const sec = (k: ManzaraKimligi) => {
    if (k === manzara) return;
    ayarla({ manzara: k });
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
  };
  return (
    <View style={{ flex: 1 }} {...cek.panHandlers}>
      <Pressable style={StyleSheet.absoluteFill} onPress={bitir} accessibilityRole="button" accessibilityLabel="Ana sayfaya dön" />
      <View pointerEvents="none" style={st.ust} accessibilityLiveRegion="polite">
        <Yazi k="yari" boy={22} renk={USTYAZI} style={GOLGE} accessibilityRole="header">{secili.ad}</Yazi>
        <Yazi k="orta" boy={14} renk={USTYAZI} style={GOLGE}>{secili.yer}</Yazi>
      </View>
      <View style={{ flex: 1 }} pointerEvents="none" />
      <View style={{ gap: 12 }}>
        <View pointerEvents="box-none" style={st.islem}>
          <Dugme ad="Uygula" ikon="tik" onPress={bitir} style={st.uygula} />
          <IkonDugme ad="goz" etiket="Yazıları gizle ve manzarayı izle" onPress={izle} renk={USTYAZI} zemin="rgba(12,24,34,0.5)" style={st.goz} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.tasan} contentContainerStyle={st.bolumler}>
          {BOLUMLER.map(({ d, ad }) => {
            const s = d === bolum;
            return (
              <Pressable key={d} onPress={() => { setBolum(d); serit.current?.scrollToOffset({ offset: 0, animated: false }); }} accessibilityRole="button" accessibilityState={{ selected: s }}
                style={[st.bolum, { backgroundColor: s ? vurgu : 'rgba(12,24,34,0.46)' }]}>
                <Yazi k={s ? 'yari' : 'orta'} boy={13.5} renk={s ? '#1d2430' : USTYAZI}>{ad}</Yazi>
              </Pressable>
            );
          })}
        </ScrollView>
        <FlatList ref={serit} horizontal data={liste} keyExtractor={(k) => k} showsHorizontalScrollIndicator={false} style={st.tasan} contentContainerStyle={st.serit}
          extraData={`${manzara}|${vurgu}`} initialScrollIndex={bolum === 'hepsi' ? ilk : 0} getItemLayout={(_, i) => ({ length: en + ARA, offset: (en + ARA) * i, index: i })}
          renderItem={({ item: k }) => {
            const s = k === manzara, m = MANZARALAR[k];
            return (
              <Pressable onPress={() => sec(k)} accessibilityRole="button" accessibilityLabel={`${m.ad}, ${m.yer}`} accessibilityState={{ selected: s }} style={{ width: en }}>
                <View style={[st.kart, { height: boy, borderColor: s ? vurgu : 'rgba(255,255,255,0.45)', borderWidth: s ? 3 : 1 }]}>
                  <Image source={DOSYALAR[k].kapak} style={st.kapak} resizeMode="cover" />
                  {s && <View style={[st.tik, { backgroundColor: vurgu }]}><TikIkon renk="#1d2430" /></View>}
                </View>
                <Yazi k={s ? 'yari' : 'orta'} boy={13} renk={s ? vurgu : USTYAZI} numberOfLines={1} style={[st.ad, GOLGE]}>{m.ad}</Yazi>
              </Pressable>
            );
          }} />
      </View>
    </View>
  );
});
const st = StyleSheet.create({
  ust: { minHeight: 46, gap: 3, justifyContent: 'center' },
  islem: { minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  uygula: { minWidth: 168, borderRadius: 25 },
  goz: { position: 'absolute', right: 0 },
  // şerit ekranın kenarına kadar uzanır
  tasan: { marginHorizontal: -18, flexGrow: 0 },
  bolumler: { paddingHorizontal: 18, gap: 8 },
  bolum: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 15, borderRadius: 20 },
  serit: { paddingHorizontal: 18, gap: ARA },
  kart: { borderRadius: 18, overflow: 'hidden', backgroundColor: 'rgba(12,24,34,0.4)' },
  kapak: { width: '100%', height: '100%' },
  tik: { position: 'absolute', right: 7, top: 7, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  ad: { textAlign: 'center', marginTop: -2 },
});
