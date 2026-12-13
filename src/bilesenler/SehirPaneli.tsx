import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, TextInput, View } from 'react-native';
import { ayarla, useAyarlar } from '../hizmet/ayarlar';
import { konumuBul } from '../hizmet/konum';
import { useTema, YAZI } from '../tema';
import { sehirAra } from '../veri/sehirler';
import { Panel } from './Panel';
import { Dugme, Yazi } from './temel';

export function SehirPaneli({ acik, kapat }: { acik: boolean; kapat: () => void }) {
  const t = useTema();
  const a = useAyarlar();
  const [q, setQ] = useState('');
  const [mesgul, setMesgul] = useState(false);
  const [uyari, setUyari] = useState('');
  const liste = useMemo(() => sehirAra(q), [q]);
  const bul = async () => {
    setMesgul(true); setUyari('');
    const s = await konumuBul(true);
    setMesgul(false);
    if (s === 'tamam') kapat();
    else setUyari(s === 'izin-yok'
      ? 'Konum izni kapalı. Telefon ayarlarından izin verebilir ya da aşağıdan şehrini seçebilirsin.'
      : 'Konum alınamadı. Konum servisinin açık olduğunu kontrol et ya da aşağıdan şehrini seç.');
  };
  return (
    <Panel acik={acik} kapat={kapat} baslik="Konum">
      <View style={{ paddingHorizontal: 20, gap: 10, paddingBottom: 8 }}>
        {mesgul ? <ActivityIndicator style={{ height: 50 }} color={t.vurgu} /> : <Dugme ad="Bulunduğum konumu kullan" onPress={bul} />}
        {uyari ? <Yazi boy={13.5} renk={t.vurgu} style={{ lineHeight: 19 }}>{uyari}</Yazi> : null}
        <TextInput value={q} onChangeText={setQ} placeholder="Şehir ara" placeholderTextColor={t.soluk} autoCorrect={false}
          style={{ height: 48, borderRadius: 14, paddingHorizontal: 16, backgroundColor: t.ray, color: t.yazi, fontFamily: YAZI.normal, fontSize: 16 }} />
      </View>
      <FlatList data={liste} keyExtractor={(s) => s.ad + s.ulke} keyboardShouldPersistTaps="handled" style={{ height: 380 }} initialNumToRender={14}
        ListEmptyComponent={<Yazi renk={t.soluk} style={{ padding: 20, lineHeight: 21 }}>Bu adla şehir bulunamadı. Listede olmayan yerler için bulunduğun konumu kullanabilirsin.</Yazi>}
        renderItem={({ item }) => {
          const secili = !a.otomatikKonum && item.ad === a.konum.ad && item.ulke === a.konum.ulke;
          return (
            <Pressable accessibilityRole="button" onPress={() => { ayarla({ konum: item, otomatikKonum: false, kurulum: true }); setQ(''); kapat(); }}
              style={({ pressed }) => ({ minHeight: 50, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: pressed ? t.secili : 'transparent' })}>
              <Yazi k={secili ? 'yari' : 'orta'} boy={16} renk={secili ? t.vurgu : t.yazi} style={{ flex: 1 }}>{item.ad}</Yazi>
              <Yazi boy={13} renk={t.soluk}>{item.ulke}</Yazi>
            </Pressable>
          );
        }} />
    </Panel>
  );
}
