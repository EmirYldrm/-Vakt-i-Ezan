import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { KitapIkon, OkIkon } from '../bilesenler/ikonlar';
import { Cam, Dugme, GOLGE, Secenekler, Yazi } from '../bilesenler/temel';
import { useZikir } from '../hizmet/zikir';
import { gunYaz, sonYediGun } from '../hizmet/zikirDenetimi';
import { useTema, USTYAZI, YAZI } from '../tema';
import { AYETLER } from '../veri/ayetler';
import { DUALAR } from '../veri/dualar';
import { ZIKIR_GRUPLARI, type ZikirGrubu } from '../veri/zikirler';
import type { ZikirSecimi } from './ZikirEkrani';

/** Zikirden dönünce aynı bölüm açık kalsın */
let sonBolum: 'dua' | 'zikir' = 'dua';
export const Dualar = React.memo(function Dualar({ oneri, baslat }: { oneri: ZikirGrubu['id']; baslat: (s: ZikirSecimi) => void }) {
  const [bolum, setBolum] = useState<'dua' | 'zikir'>(sonBolum);
  const degis = (b: 'dua' | 'zikir') => { sonBolum = b; setBolum(b); };
  return (
    <View style={{ flex: 1, gap: 12 }}>
      <Cam style={{ padding: 5 }} yaricap={19}><Secenekler liste={[{ d: 'dua', ad: 'Dualar' }, { d: 'zikir', ad: 'Zikir' }]} deger={bolum} sec={degis} /></Cam>
      {bolum === 'dua' ? <Liste /> : <Zikirler oneri={oneri} baslat={baslat} />}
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

const GUN_HARFI = ['P', 'P', 'S', 'Ç', 'P', 'C', 'C'];
function Zikirler({ oneri, baslat }: { oneri: ZikirGrubu['id']; baslat: (s: ZikirSecimi) => void }) {
  const t = useTema();
  const kayit = useZikir();
  const [acik, setAcik] = useState<string | null>(null);
  const grup = ZIKIR_GRUPLARI.find((g) => g.id === oneri)!;
  const simdi = new Date(), gunler = sonYediGun(simdi), bugun = kayit.gunler[gunYaz(simdi)] ?? 0;
  const yarim = kayit.yarim?.gun === gunYaz(simdi) ? kayit.yarim : null, yarimGrup = yarim && ZIKIR_GRUPLARI.find((g) => g.id === yarim.grup);
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 14 }} style={{ borderRadius: 22 }}>
      <Cam style={{ padding: 18, gap: 14 }}>
        <View style={{ gap: 3 }}>
          <Yazi k="orta" boy={13.5} renk={t.soluk}>Şimdi için</Yazi>
          <Yazi k="yari" boy={21}>{grup.ad}</Yazi>
          <Yazi boy={14.5} renk={t.soluk}>{grup.alt}</Yazi>
        </View>
        {grup.sirali ? <Dugme ad="Başla" onPress={() => baslat({ grup })} />
          : <Dugme ad={`${grup.zikirler[yerelGun() % grup.zikirler.length].ad} ile başla`} onPress={() => baslat({ grup, tek: grup.zikirler[yerelGun() % grup.zikirler.length].id })} />}
        {yarimGrup && <Dugme ad={`Kaldığın yerden: ${yarimGrup.ad}`} ikincil onPress={() => baslat({ grup: yarimGrup, devam: true })} />}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }} accessible accessibilityLabel={`Bugün ${bugun} zikir`}>
          <Yazi boy={14} style={{ flexGrow: 1 }}>{bugun ? <>Bugün <Yazi k="yari" boy={14}>{bugun}</Yazi> zikir</> : 'Bugün henüz başlamadın'}</Yazi>
          <View style={{ flexDirection: 'row', gap: 12 }}>{gunler.map((g, i) => {
            const n = kayit.gunler[gunYaz(g)] ?? 0, b = n ? 8 + Math.min(1, n / 200) * 10 : 5;
            return <View key={i} style={{ alignItems: 'center', gap: 4 }}><View style={{ width: 18, height: 18, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: b, height: b, borderRadius: b / 2, backgroundColor: n ? t.vurgu : t.ray }} /></View><Yazi k={i === 6 ? 'yari' : 'normal'} boy={11} renk={i === 6 ? t.yazi : t.soluk}>{GUN_HARFI[g.getDay()]}</Yazi></View>;
          })}</View>
        </View>
      </Cam>
      {ZIKIR_GRUPLARI.map((g) => (
        <Cam key={g.id}>
          <View style={st.baslik}>
            <View style={{ flex: 1 }}><Yazi k="yari" boy={17}>{g.ad}</Yazi><Yazi boy={13} renk={t.soluk}>{g.alt}</Yazi></View>
            {g.sirali && <Pressable onPress={() => baslat({ grup: g })} hitSlop={10} accessibilityRole="button" accessibilityLabel={`${g.ad}: sırayla başla`} style={[st.sirayla, { backgroundColor: t.secili }]}><Yazi k="yari" boy={13.5} renk={t.vurgu}>Sırayla</Yazi></Pressable>}
          </View>
          {g.zikirler.map((z, i) => {
            const a = acik === z.id, hedef = kayit.hedef[z.id] ?? z.sayi;
            return (
              <View key={z.id} style={i < g.zikirler.length - 1 && { borderBottomWidth: 1, borderBottomColor: t.cizgi }}>
                <Pressable onPress={() => setAcik(a ? null : z.id)} accessibilityRole="button" accessibilityState={{ expanded: a }} style={st.satir}>
                  <Yazi k={a ? 'yari' : 'orta'} boy={16} style={{ flex: 1 }}>{z.ad}</Yazi>
                  <Yazi boy={13} renk={t.soluk}>{hedef ? `${hedef} kez` : 'Serbest'}</Yazi>
                  <View style={a && { transform: [{ rotate: '180deg' }] }}><OkIkon renk={t.soluk} /></View>
                </Pressable>
                {a && (
                  <View style={{ paddingHorizontal: 18, paddingBottom: 18, gap: 12 }}>
                    <Yazi boy={25} style={{ fontFamily: YAZI.arapca, lineHeight: 48, textAlign: 'right', writingDirection: 'rtl' }}>{z.arapca}</Yazi>
                    <Yazi k="orta" boy={15.5} style={{ lineHeight: 24 }}>{z.okunus}</Yazi>
                    <Yazi boy={15} renk={t.soluk} style={{ lineHeight: 23 }}>{z.anlam}</Yazi>
                    <View style={{ gap: 4, paddingLeft: 12, borderLeftWidth: 2, borderLeftColor: t.vurgu }}>
                      <Yazi boy={14} style={{ lineHeight: 21 }}>{z.not}{z.sayi ? '' : ' Hadiste belirli bir sayı verilmez.'}</Yazi>
                      <Yazi k="yari" boy={13} renk={t.vurgu}>{z.kaynak}</Yazi>
                    </View>
                    <Dugme ad="Zikre başla" onPress={() => baslat({ grup: g, tek: z.id })} />
                  </View>
                )}
              </View>
            );
          })}
        </Cam>
      ))}
      <Yazi boy={13} renk={USTYAZI} style={[GOLGE, { textAlign: 'center', lineHeight: 19, marginHorizontal: 12 }]}>Zikirlerin tamamı Sahîh-i Buhârî ve Sahîh-i Müslim’dendir. Açıklamalar hadislerin kısa özetidir.</Yazi>
    </ScrollView>
  );
}
const st = StyleSheet.create({
  ayet: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16 }, satir: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18 },
  baslik: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingTop: 16, paddingBottom: 8 }, sirayla: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center' } });
