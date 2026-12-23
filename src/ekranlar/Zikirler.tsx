import React, { useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Ikon, OkIkon, type IkonAdi } from '../bilesenler/ikonlar';
import { Panel } from '../bilesenler/Panel';
import { Cam, Dugme, GOLGE, IkonDugme, IkonKutu, Satir, Secenekler, Yazi } from '../bilesenler/temel';
import { listedeDegistir, listem, ozelKaydet, ozelSil, useZikir } from '../hizmet/zikir';
import { gunYaz, sonYediGun } from '../hizmet/zikirDenetimi';
import { useTema, USTYAZI, YAZI } from '../tema';
import { AYETLER } from '../veri/ayetler';
import { DUALAR, type Dua } from '../veri/dualar';
import { OZEL_SINIR, ZIKIR_GRUPLARI, type OzelZikir, type Zikir, type ZikirGrubu } from '../veri/zikirler';
import type { ZikirSecimi } from './ZikirEkrani';

type Baslat = (s: ZikirSecimi) => void;
const GRUP_IKON: Record<ZikirGrubu['id'], IkonAdi> = { namaz: 'cami', sabah: 'gunes', gun: 'ogle', uyku: 'yatsi', benim: 'kalp' };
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
/** Kendi listesindeyken sayaca ya da başka sekmeye geçen kişi yine listesine döner */
let listesinde = false;
function ZikirListesi({ oneri, baslat }: { oneri: ZikirGrubu['id']; baslat: Baslat }) {
  const t = useTema();
  const kayit = useZikir();
  const [secili, setSecili] = useState<ZikirGrubu['id']>(listesinde ? 'benim' : oneri);
  const [acik, setAcik] = useState<Zikir | null>(null);
  const [ekle, setEkle] = useState(false);
  const [form, setForm] = useState<Partial<OzelZikir> | null>(null);
  const benim = listem(kayit), benimki = secili === 'benim', gruplar = [...ZIKIR_GRUPLARI, benim];
  const grup = gruplar.find((g) => g.id === secili)!, onerilen = ZIKIR_GRUPLARI.find((g) => g.id === oneri)!;
  const son = useRef<Zikir>(ZIKIR_GRUPLARI[0].zikirler[0]);
  if (acik) son.current = acik;
  const z = son.current, zikirGrubu = ZIKIR_GRUPLARI.find((g) => g.zikirler.some((x) => x.id === z.id))!;
  const simdi = new Date(), gunler = sonYediGun(simdi), bugun = kayit.gunler[gunYaz(simdi)] ?? 0;
  const yarim = kayit.yarim?.gun === gunYaz(simdi) ? kayit.yarim : null, yarimGrup = yarim && gruplar.find((g) => g.id === yarim.grup);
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
        {gruplar.map((g) => {
          const s = g.id === secili;
          return (
            <Cam key={g.id} yaricap={20} style={[st.grup, g.id === 'benim' && { flexBasis: '100%' }, s && { borderColor: t.vurgu, borderWidth: 2 }]}>
              <Pressable onPress={() => { listesinde = g.id === 'benim'; setSecili(g.id); }} accessibilityRole="button" accessibilityState={{ selected: s }} style={[st.grupIc, { padding: s ? 11 : 12 }, s && { backgroundColor: t.secili }]}>
                <IkonKutu ad={GRUP_IKON[g.id]} dolu={s} />
                <Yazi k={s ? 'yari' : 'orta'} boy={14} style={{ flex: 1 }}>{g.ad}</Yazi>
                {g.id === 'benim' && benim.zikirler.length > 0 && <Yazi k="yari" boy={14} renk={t.vurgu} style={{ paddingRight: 6 }}>{benim.zikirler.length}</Yazi>}
              </Pressable>
            </Cam>
          );
        })}
      </View>

      <Cam yaricap={24} style={{ paddingVertical: 8 }}>
        {benimki && !grup.zikirler.length && <Yazi boy={14.5} renk={t.soluk} style={{ lineHeight: 21, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }}>Listen boş. Hazır zikirlerden seçebilir ya da kendi zikrini yazabilirsin.</Yazi>}
        {grup.sirali && grup.zikirler.length > (benimki ? 1 : 0) && (
          <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 6 }}><Dugme ad="Hepsini sırayla oku" ikon="oynat" ikincil onPress={() => baslat({ grup })} /></View>
        )}
        {grup.zikirler.map((x) => (
          <View key={x.id} style={st.satir}>
            <Pressable onPress={() => (x.ozel ? setForm(kayit.ozel.find((o) => o.id === x.id) ?? null) : setAcik(x))} accessibilityRole="button" accessibilityLabel={`${x.ad}, ${hedef(x) ? `${hedef(x)} kez` : 'serbest'}. ${x.ozel ? 'Düzenle' : 'Metnini aç'}`} style={({ pressed }) => [st.satirIc, pressed && { opacity: 0.65 }]}>
              <View style={[st.sayi, { borderColor: `${t.vurgu}66` }]}>{hedef(x) ? <Yazi k="yari" boy={14} renk={t.vurgu} style={{ fontVariant: ['tabular-nums'] }}>{hedef(x)}</Yazi> : <Ikon ad="sonsuz" renk={t.vurgu} />}</View>
              <View style={{ flex: 1, gap: 2 }}><Yazi k="orta" boy={16}>{x.ad}</Yazi>{x.ozel && <Yazi boy={12.5} renk={t.soluk}>Kendi eklediğin</Yazi>}</View>
              {x.ozel ? <Ikon ad="kalem" renk={t.soluk} boy={18} /> : <OkIkon renk={t.soluk} yon="sag" />}
            </Pressable>
            <IkonDugme ad="oynat" etiket={`${x.ad}: başla`} onPress={() => baslat({ grup, tek: x.id })} boy={42} renk={t.vurgu} zemin={`${t.vurgu}${t.koyu ? '26' : '1f'}`} />
          </View>
        ))}
        {benimki && (
          <View style={{ gap: 10, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8 }}>
            <Dugme ad="Hazır zikirlerden seç" ikon="arti" ikincil={grup.zikirler.length > 0} onPress={() => setEkle(true)} />
            {kayit.ozel.length < OZEL_SINIR.adet && <Dugme ad="Kendi zikrimi yaz" ikon="kalem" ikincil onPress={() => setForm({})} />}
          </View>
        )}
      </Cam>
      <Yazi boy={12.5} renk={USTYAZI} style={[GOLGE, { textAlign: 'center', lineHeight: 18, marginHorizontal: 12 }]}>{benimki ? 'Listen yalnızca telefonunda durur. Kendi yazdıkların uygulamanın kaynaklı zikirlerinden değildir.' : 'Zikirlerin tamamı Sahîh-i Buhârî ve Sahîh-i Müslim’dendir.'}</Yazi>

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
        <View style={st.altDugme}>
          <Dugme ad={kayit.liste.includes(z.id) ? 'Listemden çıkar' : 'Listeme ekle'} ikon={kayit.liste.includes(z.id) ? 'tik' : 'arti'} ikincil onPress={() => listedeDegistir(z.id)} />
          <Dugme ad="Zikre başla" ikon="tesbih" onPress={() => { setAcik(null); baslat({ grup: zikirGrubu, tek: z.id }); }} />
        </View>
      </Panel>
      <Panel acik={ekle} kapat={() => setEkle(false)} ikon="arti" baslik="Listene zikir seç">
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingBottom: 12 }}>
          {ZIKIR_GRUPLARI.map((g) => (
            <View key={g.id}>
              <Yazi k="yari" boy={13.5} renk={t.vurgu} accessibilityRole="header" style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 4 }}>{g.ad}</Yazi>
              {g.zikirler.map((x) => {
                const var_ = kayit.liste.includes(x.id);
                return (
                  <Pressable key={x.id} onPress={() => listedeDegistir(x.id)} accessibilityRole="checkbox" accessibilityState={{ checked: var_ }} accessibilityLabel={x.ad} style={({ pressed }) => [st.sec, pressed && { backgroundColor: t.secili }]}>
                    <View style={{ flex: 1, gap: 2 }}><Yazi k={var_ ? 'yari' : 'orta'} boy={16}>{x.ad}</Yazi><Yazi boy={12.5} renk={t.soluk}>{hedef(x) ? `${hedef(x)} kez` : 'Serbest'}</Yazi></View>
                    <View style={[st.kutu, { borderColor: var_ ? t.vurgu : t.soluk, backgroundColor: var_ ? t.vurgu : 'transparent' }]}>{var_ && <Ikon ad="tik" boy={16} kalin={2.6} renk={t.koyu ? '#1b2440' : '#fff8ec'} />}</View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </ScrollView>
        <View style={st.altDugme}><Dugme ad="Tamam" ikon="tik" onPress={() => setEkle(false)} /></View>
      </Panel>
      <OzelForm deger={form} kapat={() => setForm(null)} />
    </ScrollView>
  );
}

/** Kişinin kendi zikrini yazdığı panel; `id` varsa düzenler */
function OzelForm({ deger, kapat }: { deger: Partial<OzelZikir> | null; kapat: () => void }) {
  const son = useRef<Partial<OzelZikir>>({});
  if (deger) son.current = deger;
  const d = son.current;
  return (
    <Panel acik={!!deger} kapat={kapat} klavye ikon="kalem" baslik={d.id ? 'Zikrini düzenle' : 'Kendi zikrini yaz'}>
      <OzelAlanlar key={`${d.id ?? 'yeni'}-${!!deger}`} deger={d} kapat={kapat} />
    </Panel>
  );
}
const HAZIR_SAYI = [33, 100, 0];
function OzelAlanlar({ deger, kapat }: { deger: Partial<OzelZikir>; kapat: () => void }) {
  const t = useTema();
  const [ad, setAd] = useState(deger.ad ?? ''), [metin, setMetin] = useState(deger.metin ?? ''), [sayi, setSayi] = useState(String(deger.sayi ?? 33));
  const [uyari, setUyari] = useState(''), [sil, setSil] = useState(false);
  const alan = { backgroundColor: t.ray, color: t.yazi, fontFamily: YAZI.normal };
  const kaydet = () => {
    const n = sayi === '' ? 0 : Number(sayi);
    if (!ad.trim()) return setUyari('Zikrine bir ad ver.');
    if (n > OZEL_SINIR.sayi) return setUyari('En çok 10.000 yazabilirsin.');
    if (ozelKaydet({ id: deger.id, ad, metin, sayi: n })) kapat();
  };
  return (
    <>
      <ScrollView style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 8, gap: 10 }}>
        <Yazi k="orta" boy={14}>Adı</Yazi>
        <TextInput value={ad} onChangeText={(x) => { setAd(x); setUyari(''); }} maxLength={OZEL_SINIR.ad} accessibilityLabel="Zikrin adı" placeholder="Zikrin adı" placeholderTextColor={t.soluk} style={[st.alan, alan]} />
        <Yazi k="orta" boy={14} style={{ marginTop: 6 }}>Metni (istersen)</Yazi>
        <TextInput value={metin} onChangeText={setMetin} maxLength={OZEL_SINIR.metin} multiline accessibilityLabel="Zikrin metni" placeholder="Türkçe ya da Arapça yazabilirsin" placeholderTextColor={t.soluk} style={[st.alan, alan, { height: 104, paddingTop: 13, textAlignVertical: 'top' }]} />
        <Yazi k="orta" boy={14} style={{ marginTop: 6 }}>Kaç kez</Yazi>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput value={sayi === '0' ? '' : sayi} onChangeText={(x) => { setSayi(x.replace(/\D/g, '').slice(0, 5)); setUyari(''); }} keyboardType="number-pad" accessibilityLabel="Kaç kez" placeholder="Serbest" placeholderTextColor={t.soluk} style={[st.alan, alan, { flex: 1, minWidth: 0 }]} />
          {HAZIR_SAYI.map((n) => {
            const s = Number(sayi || 0) === n;
            return <Pressable key={n} onPress={() => { setSayi(String(n)); setUyari(''); }} accessibilityRole="button" accessibilityState={{ selected: s }} style={[st.cip, { borderColor: s ? t.vurgu : t.cizgi, backgroundColor: s ? t.secili : 'transparent' }]}><Yazi k={s ? 'yari' : 'orta'} boy={14}>{n || 'Serbest'}</Yazi></Pressable>;
          })}
        </View>
        {uyari ? <Yazi boy={13.5} renk={t.vurgu} accessibilityLiveRegion="polite">{uyari}</Yazi> : null}
        {deger.id && <Dugme ad={sil ? 'Silmek için yeniden dokun' : 'Bu zikri sil'} ikon="cop" ikincil style={{ marginTop: 6 }} onPress={() => { if (!sil) return setSil(true); ozelSil(deger.id!); kapat(); }} />}
      </ScrollView>
      <View style={st.altDugme}>
        <Dugme ad={deger.id ? 'Kaydet' : 'Listeme ekle'} ikon="tik" onPress={kaydet} />
      </View>
    </>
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
  altDugme: { gap: 10, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 16 }, sec: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 8 },
  kutu: { width: 26, height: 26, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  alan: { height: 48, borderRadius: 14, paddingHorizontal: 16, fontSize: 16 }, cip: { minWidth: 52, height: 48, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  sayi: { width: 42, height: 42, borderRadius: 21, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
