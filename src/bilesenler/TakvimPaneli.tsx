import React, { useMemo } from 'react';
import { FlatList, View } from 'react-native';
import { hesapAyari } from '../hizmet/hesapAyari';
import { useAyarlar } from '../hizmet/ayarlar';
import { useTema } from '../tema';
import { gunAdi, saatYaz, tarihYaz, VAKIT_ADI } from '../vakit/durum';
import { gunEkle, VAKITLER, vakitleriHesapla, type TakvimGunu } from '../vakit/hesap';
import { diniGun, hicri, hicriYaz } from '../vakit/hicri';
import { Panel } from './Panel';
import { Ikon } from './ikonlar';
import { Yazi } from './temel';

export function TakvimPaneli({ acik, kapat, bugun }: { acik: boolean; kapat: () => void; bugun: TakvimGunu }) {
  const t = useTema();
  const a = useAyarlar();
  const { yil, ay, gun } = bugun;
  const gunler = useMemo(() => !acik ? [] : Array.from({ length: 30 }, (_, i) => {
    const g = gunEkle({ yil, ay, gun }, i);
    const v = vakitleriHesapla(g, a.konum, hesapAyari(a));
    return { g, saat: VAKITLER.map((n) => saatYaz(v[n], a.konum.dilim)), hicri: hicriYaz(hicri(g)), ozel: diniGun(g) };
  }), [acik, a, yil, ay, gun]);
  return (
    <Panel acik={acik} kapat={kapat} ikon="takvim" baslik={`30 gün, ${a.konum.ad}`}>
      <View style={{ flexDirection: 'row', paddingHorizontal: 20, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: t.cizgi }}>
        {VAKITLER.map((v) => <View key={v} style={{ flex: 1, alignItems: 'center', gap: 4 }}><Ikon ad={v} renk={t.vurgu} boy={20} /><Yazi boy={12.5} k="orta" renk={t.soluk}>{VAKIT_ADI[v]}</Yazi></View>)}
      </View>
      <FlatList data={gunler} keyExtractor={(x) => `${x.g.yil}-${x.g.ay}-${x.g.gun}`} style={{ height: 480 }} initialNumToRender={9}
        renderItem={({ item, index }) => (
          <View style={{ paddingHorizontal: 20, paddingVertical: 11, gap: 5, borderBottomWidth: 1, borderBottomColor: t.cizgi, backgroundColor: index ? 'transparent' : t.secili }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Yazi k="yari" boy={14}>{index ? `${tarihYaz(item.g)} ${gunAdi(item.g)}` : 'Bugün'}</Yazi>
              <Yazi boy={13} renk={item.ozel ? t.vurgu : t.soluk} k={item.ozel ? 'yari' : 'normal'} style={{ flex: 1, textAlign: 'right' }} numberOfLines={1}>{item.ozel ?? item.hicri}</Yazi>
            </View>
            <View style={{ flexDirection: 'row' }}>
              {item.saat.map((s, i) => <Yazi key={i} boy={14} k="orta" style={{ flex: 1, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{s}</Yazi>)}
            </View>
          </View>
        )} />
    </Panel>
  );
}
