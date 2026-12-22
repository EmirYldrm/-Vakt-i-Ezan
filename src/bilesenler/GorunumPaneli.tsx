import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gorunumAyarla, useAyarlar } from '../hizmet/ayarlar';
import { VARSAYILAN_GORUNUM, VURGULAR, type Gorunum, type Vurgu } from '../hizmet/gorunum';
import { useTema } from '../tema';
import type { IkonAdi } from './ikonlar';
import { Alan, Anahtar, Cam, Dugme, IkonDugme, IkonKutu, Satir, Secenekler, Yazi } from './temel';

/** Küçültülmüş canlı ekranın altında açılan kişiselleştirme paneli. Her dokunuş hemen uygulanır ve saklanır. */
export function GorunumPaneli({ yukseklik, kapat }: { yukseklik: number; kapat: () => void }) {
  const t = useTema();
  const ic = useSafeAreaInsets();
  const { gorunum: g } = useAyarlar();
  const secim = <K extends keyof Gorunum>(ikon: IkonAdi, ad: string, k: K, liste: { d: Gorunum[K] & string; ad: string }[]) => (
    <Alan ikon={ikon} ad={ad}><Secenekler liste={liste} deger={g[k] as Gorunum[K] & string} sec={(d) => gorunumAyarla({ [k]: d })} /></Alan>
  );
  const anahtar = (ikon: IkonAdi, ad: string, k: 'saniye' | 'hicriTarih' | 'ayet' | 'kuslar' | 'ucusan') => (
    <Satir ikon={ikon} baslik={ad} sag={<Anahtar etiket={ad} deger={g[k]} degis={(d) => gorunumAyarla({ [k]: d })} />} />
  );
  return (
    <Cam opak yaricap={28} style={[st.panel, { height: yukseklik }]}>
      <View style={st.ust}>
        <IkonKutu ad="palet" boy={40} dolu />
        <Yazi k="yari" boy={18} style={{ flex: 1 }}>Görünüm</Yazi>
        <IkonDugme ad="tik" etiket="Bitti" onPress={kapat} renk={t.koyu ? '#1b2440' : '#fff8ec'} zemin={t.vurgu} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: ic.bottom + 20 }}>
        {secim('duzen', 'Düzen', 'duzen', [{ d: 'altta', ad: 'Altta' }, { d: 'gokte', ad: 'Gökte' }, { d: 'sade', ad: 'Sade' }])}
        <Alan ikon="palet" ad="Vurgu rengi">
          <View style={st.renkler}>
            {(Object.keys(VURGULAR) as Vurgu[]).map((v) => (
              <Pressable key={v} onPress={() => gorunumAyarla({ vurgu: v })} accessibilityRole="button" accessibilityLabel={VURGULAR[v].ad} accessibilityState={{ selected: v === g.vurgu }}
                style={[st.renk, { borderColor: v === g.vurgu ? t.yazi : 'transparent' }]}>
                <View style={[st.nokta, { backgroundColor: VURGULAR[v].renk, borderColor: t.ray }]} />
              </Pressable>
            ))}
          </View>
        </Alan>
        {secim('yazi', 'Yazı boyutu', 'yaziBoyu', [{ d: 'kucuk', ad: 'Küçük' }, { d: 'normal', ad: 'Normal' }, { d: 'buyuk', ad: 'Büyük' }])}
        {secim('cam', 'Yazıların arkası', 'zemin', [{ d: 'yok', ad: 'Boş' }, { d: 'hafif', ad: 'Hafif gölge' }, { d: 'cam', ad: 'Buzlu cam' }])}
        <View style={{ marginTop: 8 }}>
          {anahtar('saat', 'Sayaçta saniyeler', 'saniye')}
          {anahtar('ay', 'Hicrî tarih', 'hicriTarih')}
          {anahtar('kitap', 'Günün ayeti', 'ayet')}
          {anahtar('kus', 'Kuşlar', 'kuslar')}
          {anahtar('yaprak', 'Taç yapraklar', 'ucusan')}
        </View>
        {secim('katman', 'Derinlik (telefonu eğince kayar)', 'derinlik', [{ d: 'yok', ad: 'Kapalı' }, { d: 'hafif', ad: 'Hafif' }, { d: 'orta', ad: 'Orta' }, { d: 'belirgin', ad: 'Belirgin' }, { d: 'guclu', ad: 'Güçlü' }])}
        {secim('bulut', 'Bulutlar', 'bulut', [{ d: 'yok', ad: 'Açık gök' }, { d: 'az', ad: 'Az' }, { d: 'normal', ad: 'Normal' }])}
        {secim('ruzgar', 'Rüzgâr', 'ruzgar', [{ d: 'hafif', ad: 'Hafif' }, { d: 'normal', ad: 'Normal' }, { d: 'kuvvetli', ad: 'Kuvvetli' }])}
        <Dugme ikincil ad="Varsayılana dön" ikon="geriAl" onPress={() => gorunumAyarla(VARSAYILAN_GORUNUM)} style={{ marginHorizontal: 18, marginTop: 22 }} />
      </ScrollView>
    </Cam>
  );
}
const st = StyleSheet.create({
  panel: { width: '100%', borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0 },
  ust: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 6 },
  renkler: { flexDirection: 'row', gap: 10 },
  renk: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  nokta: { width: 32, height: 32, borderRadius: 16, borderWidth: 1 },
});
