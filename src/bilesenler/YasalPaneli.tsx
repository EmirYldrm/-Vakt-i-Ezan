import React from 'react';
import { ScrollView, View } from 'react-native';
import { useTema } from '../tema';
import { AYDINLATMA, GIZLILIK, YASAL_TARIH } from '../veri/yasal';
import { Panel } from './Panel';
import { Yazi } from './temel';

export type YasalTur = 'gizlilik' | 'aydinlatma';

/** Metinler uygulamanın içindedir; internet olmadan da okunur */
export function YasalPaneli({ tur, kapat }: { tur: YasalTur | null; kapat: () => void }) {
  return (
    <Panel acik={!!tur} kapat={kapat} ikon="kalkan" baslik={(tur === 'aydinlatma' ? AYDINLATMA : GIZLILIK).baslik}>
      <ScrollView><YasalMetni tur={tur ?? 'gizlilik'} /></ScrollView>
    </Panel>
  );
}
export function YasalMetni({ tur }: { tur: YasalTur }) {
  const t = useTema();
  const m = tur === 'aydinlatma' ? AYDINLATMA : GIZLILIK;
  return (
      <View style={{ paddingHorizontal: 20, paddingBottom: 28, gap: 18 }}>
        <Yazi boy={13} renk={t.soluk}>Son güncelleme: {YASAL_TARIH}</Yazi>
        {m.bolumler.map(({ b, p }) => (
          <View key={b} style={{ gap: 6 }}>
            <Yazi k="yari" boy={16} accessibilityRole="header">{b}</Yazi>
            {p.map((x) => <Yazi key={x} boy={15} renk={t.soluk} style={{ lineHeight: 22 }}>{x}</Yazi>)}
          </View>
        ))}
      </View>
  );
}
