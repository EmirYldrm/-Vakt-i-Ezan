import React, { useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ikon, OkIkon, type IkonAdi } from '../bilesenler/ikonlar';
import { Panel } from '../bilesenler/Panel';
import { Cam, Dugme, GOLGE, IkonDugme, IkonKutu, Satir, Secenekler, Yazi } from '../bilesenler/temel';
import { useZikir } from '../hizmet/zikir';
import { gunYaz, sonYediGun } from '../hizmet/zikirDenetimi';
import { useTema, USTYAZI, YAZI } from '../tema';
import { AYETLER } from '../veri/ayetler';
import { DUALAR, type Dua } from '../veri/dualar';
import { ZIKIR_GRUPLARI, type Zikir, type ZikirGrubu } from '../veri/zikirler';
import type { ZikirSecimi } from './ZikirEkrani';

type Baslat = (s: ZikirSecimi) => void;
const GRUP_IKON: Record<ZikirGrubu['id'], IkonAdi> = { namaz: 'cami', sabah: 'gunes', gun: 'ogle', uyku: 'yatsi' };
const DUA_IKON: Record<string, IkonAdi> = { 'Ezan duası': 'cami', 'Âyetü’l-Kürsî': 'kitap', 'Sıkıntı anında': 'kalp', Yolculukta: 'pusula', 'Uyumadan önce': 'yatsi' };

/** Sekme zikirlerle açılır; dualara üstteki düğmeden geçilir */
export const Zikirler = React.memo(function Zikirler({ oneri, baslat }: { oneri: ZikirGrubu['id']; baslat: Baslat }) {
  const [bolum, setBolum] = useState<'zikir' | 'dua'>('zikir');
  return (
    <View style={{ flex: 1, gap: 14 }}>
      <Cam style={{ padding: 5 }} yaricap={20}>
        <Secenekler deger={bolum} sec={setBolum} liste={[{ d: 'zikir', ad: 'Zikirler', ikon: (r) => <Ikon ad="tesbih" renk={r} boy={22} /> }, { d: 'dua', ad: 'Dualar', ikon: (r) => <Ikon ad="dua" renk={r} boy={22} /> }]} />
      </Cam>
      {bolum === 'dua' ? <DuaListesi /> : <ZikirListesi oneri={oneri} baslat={baslat} />}
    </View>
  );
});

/** Cihaz takvimine göre gün sayısı; ayet gece yarısı değişir */
const yerelGun = () => { const b = new Date(); return Math.floor(Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) / 86_400_000); };

function DuaListesi() {
  const t = useTema();
  const [acik, setAcik] = useState<Dua | null>(null);
  const son = useRef<Dua>(DUALAR[0].dualar[0]);
  if (acik) son.current = acik;
  const d = son.current;
  const ayet = AYETLER[yerelGun() % AYETLER.length];
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={st.liste}>
      <Cam yaricap={24} style={{ padding: 20, gap: 14 }}>
        <View style={st.yan}><IkonKutu ad="kitap" dolu /><Yazi k="yari" boy={16}>Günün ayeti</Yazi></View>
        <Yazi k="orta" boy={16.5} style={{ lineHeight: 26 }}>“{ayet.metin}”</Yazi>
        <Yazi k="yari" boy={13} renk={t.vurgu}>{ayet.kaynak}</Yazi>
      </Cam>
      {DUALAR.map((b) => (
        <View key={b.baslik} style={{ gap: 10 }}>
          <Baslik>{b.baslik}</Baslik>
          <Cam yaricap={24} style={{ paddingVertical: 6 }}>
            {b.dualar.map((x) => <Satir key={x.ad} ikon={DUA_IKON[x.ad] ?? 'dua'} baslik={x.ad} alt={x.not} onPress={() => setAcik(x)} />)}
          </Cam>
        </View>
      ))}
      <Panel acik={!!acik} kapat={() => setAcik(null)} ikon={DUA_IKON[d.ad] ?? 'dua'} baslik={d.ad}>
        <ScrollView key={d.ad} contentContainerStyle={st.metin}><Metin {...d} /></ScrollView>
      </Panel>
    </ScrollView>
  );
}

const GUN_HARFI = ['P', 'P', 'S', 'Ç', 'P', 'C', 'C'];
function ZikirListesi({ oneri, baslat }: { oneri: ZikirGrubu['id']; baslat: Baslat }) {
  const t = useTema();
  const kayit = useZikir();
  const [secili, setSecili] = useState(oneri);
  const [acik, setAcik] = useState<Zikir | null>(null);
  const grup = ZIKIR_GRUPLARI.find((g) => g.id === secili)!, onerilen = ZIKIR_GRUPLARI.find((g) => g.id === oneri)!;
  const son = useRef<Zikir>(grup.zikirler[0]);
  if (acik) son.current = acik;
  const z = son.current, zikirGrubu = ZIKIR_GRUPLARI.find((g) => g.zikirler.some((x) => x.id === z.id))!;
  const simdi = new Date(), gunler = sonYediGun(simdi), bugun = kayit.gunler[gunYaz(simdi)] ?? 0;
  const yarim = kayit.yarim?.gun === gunYaz(simdi) ? kayit.yarim : null, yarimGrup = yarim && ZIKIR_GRUPLARI.find((g) => g.id === yarim.grup);
  const gununZikri = onerilen.zikirler[yerelGun() % onerilen.zikirler.length];
  const hedef = (x: Zikir) => kayit.hedef[x.id] ?? x.sayi;
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={st.liste}>
      <Cam yaricap={24} style={{ padding: 20, gap: 18 }}>
        <View style={st.yan}>
          <IkonKutu ad={GRUP_IKON[oneri]} boy={54} dolu />
          <View style={{ flex: 1, gap: 3 }}>
            <Yazi k="orta" boy={13} renk={t.vurgu}>Şimdi için</Yazi>
            <Yazi k="yari" boy={20}>{onerilen.sirali ? onerilen.ad : gununZikri.ad}</Yazi>
          </View>
        </View>
        <Dugme ad="Başla" ikon="oynat" onPress={() => baslat(onerilen.sirali ? { grup: onerilen } : { grup: onerilen, tek: gununZikri.id })} />
        {yarimGrup && <Dugme ad={`Devam et: ${yarimGrup.ad}`} ikon="yenile" ikincil onPress={() => baslat({ grup: yarimGrup, devam: true })} />}
        <View style={[st.yan, { justifyContent: 'space-between' }]} accessible accessibilityLabel={`Bugün ${bugun} zikir`}>
          <View><Yazi k="kalin" boy={24} style={{ fontVariant: ['tabular-nums'] }}>{bugun}</Yazi><Yazi boy={12.5} renk={t.soluk}>bugün</Yazi></View>
          <View style={{ flexDirection: 'row', gap: 10, flexShrink: 1 }}>{gunler.map((g, i) => {
            const n = kayit.gunler[gunYaz(g)] ?? 0, b = n ? 10 + Math.min(1, n / 200) * 22 : 5;
            return (
              <View key={i} style={{ alignItems: 'center', gap: 6 }}>
                <View style={{ height: 32, justifyContent: 'flex-end' }}><View style={{ width: 9, height: b, borderRadius: 5, backgroundColor: n ? t.vurgu : t.ray }} /></View>
                <Yazi k={i === 6 ? 'yari' : 'normal'} boy={11} renk={i === 6 ? t.yazi : t.soluk}>{GUN_HARFI[g.getDay()]}</Yazi>
              </View>
            );
          })}</View>
        </View>
      </Cam>

      <View style={st.gruplar}>
        {ZIKIR_GRUPLARI.map((g) => {
          const s = g.id === secili;
          return (
            <Cam key={g.id} yaricap={20} style={[st.grup, s && { borderColor: t.vurgu, borderWidth: 2 }]}>
              <Pressable onPress={() => setSecili(g.id)} accessibilityRole="button" accessibilityState={{ selected: s }} style={[st.grupIc, { padding: s ? 11 : 12 }, s && { backgroundColor: t.secili }]}>
                <IkonKutu ad={GRUP_IKON[g.id]} dolu={s} />
                <Yazi k={s ? 'yari' : 'orta'} boy={14} style={{ flex: 1 }}>{g.ad}</Yazi>
              </Pressable>
            </Cam>
          );
        })}
      </View>

      <Cam yaricap={24} style={{ paddingVertical: 8 }}>
        {grup.sirali && (
          <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 6 }}><Dugme ad="Hepsini sırayla oku" ikon="oynat" ikincil onPress={() => baslat({ grup })} /></View>
        )}
        {grup.zikirler.map((x) => (
          <View key={x.id} style={st.satir}>
            <Pressable onPress={() => setAcik(x)} accessibilityRole="button" accessibilityLabel={`${x.ad}, ${hedef(x) ? `${hedef(x)} kez` : 'serbest'}. Metnini aç`} style={({ pressed }) => [st.satirIc, pressed && { opacity: 0.65 }]}>
              <View style={[st.sayi, { borderColor: `${t.vurgu}66` }]}>{hedef(x) ? <Yazi k="yari" boy={14} renk={t.vurgu} style={{ fontVariant: ['tabular-nums'] }}>{hedef(x)}</Yazi> : <Ikon ad="sonsuz" renk={t.vurgu} />}</View>
              <Yazi k="orta" boy={16} style={{ flex: 1 }}>{x.ad}</Yazi>
              <OkIkon renk={t.soluk} yon="sag" />
            </Pressable>
            <IkonDugme ad="oynat" etiket={`${x.ad}: başla`} onPress={() => baslat({ grup, tek: x.id })} boy={42} renk={t.vurgu} zemin={`${t.vurgu}${t.koyu ? '26' : '1f'}`} />
          </View>
        ))}
      </Cam>
      <Yazi boy={12.5} renk={USTYAZI} style={[GOLGE, { textAlign: 'center', lineHeight: 18, marginHorizontal: 12 }]}>Zikirlerin tamamı Sahîh-i Buhârî ve Sahîh-i Müslim’dendir.</Yazi>

      <Panel acik={!!acik} kapat={() => setAcik(null)} ikon={GRUP_IKON[zikirGrubu.id]} baslik={z.ad}>
        <ScrollView key={z.id} style={{ flexShrink: 1 }} contentContainerStyle={st.metin}>
          <Metin {...z}>
            <View style={{ gap: 6, paddingLeft: 14, borderLeftWidth: 2, borderLeftColor: t.vurgu }}>
              <Yazi boy={14} style={{ lineHeight: 21 }}>{z.not}{z.sayi ? '' : ' Hadiste belirli bir sayı verilmez.'}</Yazi>
              <Yazi k="yari" boy={13} renk={t.vurgu}>{z.kaynak}</Yazi>
              <Yazi boy={12.5} renk={t.soluk}>Hadisin kısa özetidir</Yazi>
            </View>
          </Metin>
        </ScrollView>
        <Dugme ad="Zikre başla" ikon="tesbih" onPress={() => { setAcik(null); baslat({ grup: zikirGrubu, tek: z.id }); }} style={{ marginHorizontal: 20, marginTop: 8, marginBottom: 16 }} />
      </Panel>
    </ScrollView>
  );
}

function Metin({ arapca, okunus, anlam, children }: { arapca: string; okunus: string; anlam: string; children?: ReactNode }) {
  const t = useTema();
  return (
    <>
      <Yazi boy={27} style={{ fontFamily: YAZI.arapca, lineHeight: 54, textAlign: 'right', writingDirection: 'rtl' }}>{arapca}</Yazi>
      <Yazi k="orta" boy={16.5} style={{ lineHeight: 26 }}>{okunus}</Yazi>
      <Yazi boy={15.5} renk={t.soluk} style={{ lineHeight: 24 }}>{anlam}</Yazi>
      {children}
    </>
  );
}
const Baslik = ({ children }: { children: string }) => <Yazi k="yari" boy={17} renk={USTYAZI} style={[GOLGE, { marginLeft: -4 }]} accessibilityRole="header">{children}</Yazi>;
const st = StyleSheet.create({
  liste: { gap: 16, paddingBottom: 16 }, yan: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  metin: { paddingHorizontal: 22, paddingBottom: 24, gap: 18 },
  gruplar: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, grup: { flexGrow: 1, flexBasis: '44%' }, grupIc: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 11 },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 16, paddingRight: 14 }, satirIc: { flex: 1, minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 13 },
  sayi: { width: 42, height: 42, borderRadius: 21, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
