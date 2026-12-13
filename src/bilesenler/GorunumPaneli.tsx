import React, { type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gorunumAyarla, useAyarlar } from '../hizmet/ayarlar';
import { VARSAYILAN_GORUNUM, VURGULAR, type Gorunum, type Vurgu } from '../hizmet/gorunum';
import { useTema } from '../tema';
import { Anahtar, Cam, Dugme, Satir, Secenekler, Yazi } from './temel';

/** Küçültülmüş canlı ekranın altında açılan kişiselleştirme paneli. Her dokunuş hemen uygulanır ve saklanır. */
export function GorunumPaneli({ yukseklik, kapat }: { yukseklik: number; kapat: () => void }) {
  const t = useTema();
  const ic = useSafeAreaInsets();
  const { gorunum: g } = useAyarlar();
  const secim = <K extends keyof Gorunum>(ad: string, k: K, liste: { d: Gorunum[K] & string; ad: string }[]) => (
    <Grup ad={ad}><Secenekler liste={liste} deger={g[k] as Gorunum[K] & string} sec={(d) => gorunumAyarla({ [k]: d })} /></Grup>
  );
  const anahtar = (ad: string, k: 'saniye' | 'hicriTarih' | 'ayet' | 'kuslar' | 'ucusan', son?: boolean) => (
    <Satir baslik={ad} son={son} sag={<Anahtar etiket={ad} deger={g[k]} degis={(d) => gorunumAyarla({ [k]: d })} />} />
  );
  return (
    <Cam opak yaricap={28} style={[st.panel, { height: yukseklik }]}>
      <View style={st.ust}>
        <Yazi k="yari" boy={18} style={{ flex: 1 }}>Görünüm</Yazi>
        <Pressable onPress={kapat} hitSlop={14} accessibilityRole="button"><Yazi k="yari" renk={t.vurgu}>Bitti</Yazi></Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: ic.bottom + 20 }}>
        {secim('Düzen', 'duzen', [{ d: 'altta', ad: 'Altta' }, { d: 'gokte', ad: 'Gökte' }, { d: 'sade', ad: 'Sade' }])}
        <Grup ad="Vurgu rengi">
          <View style={st.renkler}>
            {(Object.keys(VURGULAR) as Vurgu[]).map((v) => (
              <Pressable key={v} onPress={() => gorunumAyarla({ vurgu: v })} accessibilityRole="button" accessibilityLabel={VURGULAR[v].ad} accessibilityState={{ selected: v === g.vurgu }}
                style={[st.renk, { borderColor: v === g.vurgu ? t.yazi : 'transparent' }]}>
                <View style={[st.nokta, { backgroundColor: VURGULAR[v].renk, borderColor: t.ray }]} />
              </Pressable>
            ))}
          </View>
        </Grup>
        {secim('Yazı boyutu', 'yaziBoyu', [{ d: 'kucuk', ad: 'Küçük' }, { d: 'normal', ad: 'Normal' }, { d: 'buyuk', ad: 'Büyük' }])}
        {secim('Yazıların arkası', 'zemin', [{ d: 'yok', ad: 'Boş' }, { d: 'hafif', ad: 'Hafif gölge' }, { d: 'cam', ad: 'Buzlu cam' }])}
        <View style={{ marginTop: 8 }}>
          {anahtar('Sayaçta saniyeler', 'saniye')}
          {anahtar('Hicrî tarih', 'hicriTarih')}
          {anahtar('Günün ayeti', 'ayet')}
          {anahtar('Kuşlar', 'kuslar')}
          {anahtar('Kelebekler ve taç yapraklar', 'ucusan', true)}
        </View>
        {secim('Derinlik (telefonu eğince kayar)', 'derinlik', [{ d: 'yok', ad: 'Kapalı' }, { d: 'hafif', ad: 'Hafif' }, { d: 'orta', ad: 'Orta' }, { d: 'belirgin', ad: 'Belirgin' }, { d: 'guclu', ad: 'Güçlü' }])}
        {secim('Bulutlar', 'bulut', [{ d: 'yok', ad: 'Açık gök' }, { d: 'az', ad: 'Az' }, { d: 'normal', ad: 'Normal' }])}
        {secim('Rüzgâr', 'ruzgar', [{ d: 'hafif', ad: 'Hafif' }, { d: 'normal', ad: 'Normal' }, { d: 'kuvvetli', ad: 'Kuvvetli' }])}
        <Dugme ikincil ad="Varsayılana dön" onPress={() => gorunumAyarla(VARSAYILAN_GORUNUM)} style={{ marginHorizontal: 18, marginTop: 22 }} />
      </ScrollView>
    </Cam>
  );
}
function Grup({ ad, children }: { ad: string; children: ReactNode }) {
  return <View style={{ paddingHorizontal: 18, paddingTop: 12, gap: 9 }}><Yazi k="orta">{ad}</Yazi>{children}</View>;
}
const st = StyleSheet.create({
  panel: { width: '100%', borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0 },
  ust: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 18, paddingBottom: 4 },
  renkler: { flexDirection: 'row', gap: 10 },
  renk: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  nokta: { width: 32, height: 32, borderRadius: 16, borderWidth: 1 },
});
