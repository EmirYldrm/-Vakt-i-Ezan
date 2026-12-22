import Constants from 'expo-constants';
import React, { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { HavaIkon } from '../bilesenler/HavaIkon';
import { Ikon, TikIkon, type IkonAdi } from '../bilesenler/ikonlar';
import { Panel } from '../bilesenler/Panel';
import { Alan, Anahtar, Cam, GOLGE, IkonDugme, IkonKutu, Satir, Secenekler, Yazi } from '../bilesenler/temel';
import { YasalMetni } from '../bilesenler/YasalPaneli';
import { ayarla, ayarlariOku, useAyarlar } from '../hizmet/ayarlar';
import { bildirimIzni, bildirimleriKur, tamVakitIste, tamVakitIzni } from '../hizmet/bildirim';
import type { Hava } from '../hizmet/havaCevir';
import { widgetGuncelle } from '../hizmet/widget';
import { USTYAZI, useTema } from '../tema';
import { VAKIT_ADI } from '../vakit/durum';
import { VAKITLER, YONTEMLER, type VakitAdi, type YontemAdi } from '../vakit/hesap';

type Sayfa = 'vakitler' | 'yontem' | 'duzeltme' | 'bildirim' | 'gorunum' | 'hava' | 'ses' | 'hakkinda' | 'gizlilik' | 'aydinlatma';
/** Alt sayfalar geri okuyla `ust` sayfaya döner */
const SAYFALAR: Record<Sayfa, { ad: string; ikon: IkonAdi; ust?: Sayfa }> = {
  vakitler: { ad: 'Vakitler', ikon: 'saat' }, yontem: { ad: 'Hesaplama yöntemi', ikon: 'ayarCubugu', ust: 'vakitler' }, duzeltme: { ad: 'Dakika düzeltmesi', ikon: 'artiEksi', ust: 'vakitler' },
  bildirim: { ad: 'Bildirimler', ikon: 'zil' }, gorunum: { ad: 'Görünüm', ikon: 'palet' }, hava: { ad: 'Hava durumu', ikon: 'bulut' }, ses: { ad: 'Ezan ve ses', ikon: 'cami' },
  hakkinda: { ad: 'Hakkında', ikon: 'bilgi' }, gizlilik: { ad: 'Gizlilik Politikası', ikon: 'kalkan', ust: 'hakkinda' }, aydinlatma: { ad: 'KVKK Aydınlatma Metni', ikon: 'belge', ust: 'hakkinda' },
};

/** Ana sayfasında yalnızca konu kutuları durur; ayrıntılar alttan açılan sayfalardadır */
export function AyarlarEkrani({ konumAc, onizle, manzaraAc, duzenle, ezanIzle, hava, tamSor }: Record<'konumAc' | 'onizle' | 'manzaraAc' | 'duzenle' | 'ezanIzle' | 'tamSor', () => void> & { hava: Hava | null }) {
  const t = useTema();
  const a = useAyarlar();
  const [sayfa, setSayfa] = useState<Sayfa | null>(null);
  // kapanırken içerik bir anda boşalmasın
  const son = useRef<Sayfa>('vakitler');
  if (sayfa) son.current = sayfa;
  const s = sayfa ?? son.current, ust = SAYFALAR[s].ust;
  const kapat = () => setSayfa(null);
  const [uyari, setUyari] = useState('');
  // Android'de tam dakikasında çalışmak ayrı bir izindir ve telefon ayarlarından değiştirilebilir
  const [tam, setTam] = useState(true);
  useEffect(() => {
    const bak = () => { tamVakitIzni().then(setTam); };
    bak();
    const x = AppState.addEventListener('change', (d) => { if (d === 'active') bak(); });
    return () => x.remove();
  }, []);
  const tamIste = async () => {
    const v = await tamVakitIste();
    setTam(v);
    if (v) { bildirimleriKur(ayarlariOku()); widgetGuncelle(ayarlariOku()); }
  };
  const duzeltilen = VAKITLER.filter((v) => a.duzeltme[v]).length;
  const acikVakit = VAKITLER.filter((v) => a.bildirim[v]).length;

  const bildirimSec = async (v: VakitAdi, ac: boolean) => {
    if (ac && !(await bildirimIzni())) {
      setUyari(Platform.OS === 'web' ? 'Bildirimler telefonda çalışır.' : 'Bildirim izni kapalı. Telefon ayarlarından açabilirsin.');
      return;
    }
    setUyari('');
    const ilk = ac && !Object.values(a.bildirim).some(Boolean);
    ayarla({ bildirim: { ...a.bildirim, [v]: ac }, bildirimSoruldu: true });
    if (ilk && !(await tamVakitIzni())) { kapat(); tamSor(); }
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingTop: 4, paddingBottom: 14 }}>
        <Yazi k="yari" boy={26} renk={USTYAZI} style={[GOLGE, { marginBottom: 2 }]} accessibilityRole="header">Ayarlar</Yazi>
        <Cam yaricap={24}><Satir son ikon="pin" baslik={a.konum.ad} alt={a.otomatikKonum ? 'Cihaz konumu' : 'Seçtiğin şehir'} onPress={konumAc} /></Cam>
        <View style={st.izgara}>
          <Karo sayfa="vakitler" durum={duzeltilen ? `${duzeltilen} vakit düzeltildi` : a.yontem === 'diyanet' ? 'Diyanet' : YONTEMLER[a.yontem].ad} ac={setSayfa} />
          <Karo sayfa="bildirim" durum={!acikVakit ? 'Kapalı' : tam ? `${acikVakit} vakit açık` : 'İzin bekliyor'} dikkat={!!acikVakit && !tam} ac={setSayfa} />
          <Karo sayfa="gorunum" durum="Düzen, renk, kalite" ac={setSayfa} />
          <Karo sayfa="hava" durum={!a.hava ? 'Kapalı' : hava ? `${hava.sicaklik}°, ${hava.ad}` : 'Açık'} ac={setSayfa} />
          <Karo sayfa="ses" durum={a.dogaSesi === 'kapali' ? 'Doğa sesi kapalı' : 'Doğa sesi açık'} ac={setSayfa} />
          <Karo sayfa="hakkinda" durum={`Sürüm ${Constants.expoConfig?.version ?? ''}`} ac={setSayfa} />
        </View>
        <Cam yaricap={24} style={st.izlenecek}>
          <Kisayol ikon="film" ad="Günü izle" bas={onizle} />
          <Kisayol ikon="cami" ad="Ezan anı" bas={ezanIzle} />
          <Kisayol ikon="goz" ad="Manzara" bas={manzaraAc} />
        </Cam>
      </ScrollView>

      <Panel acik={!!sayfa} kapat={kapat} geri={ust && (() => setSayfa(ust))} ikon={SAYFALAR[s].ikon} baslik={SAYFALAR[s].ad}>
        <ScrollView key={s} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
          {s === 'vakitler' && (
            <>
              <Satir ikon="ayarCubugu" baslik="Hesaplama yöntemi" alt={YONTEMLER[a.yontem].ad} onPress={() => setSayfa('yontem')} />
              <Satir ikon="artiEksi" baslik="Dakika düzeltmesi" alt={duzeltilen ? `${duzeltilen} vakit` : 'Yok'} onPress={() => setSayfa('duzeltme')} />
              <Alan ikon="ikindi" ad="İkindi vakti">
                <Secenekler liste={[{ d: 1, ad: 'Asr-ı evvel' }, { d: 2, ad: 'Asr-ı sânî' }]} deger={a.ikindiGolge} sec={(d) => ayarla({ ikindiGolge: d as 1 | 2 })} />
              </Alan>
            </>
          )}
          {s === 'yontem' && (Object.keys(YONTEMLER) as YontemAdi[]).map((y) => {
            const secili = y === a.yontem;
            return (
              <Pressable key={y} accessibilityRole="button" accessibilityState={{ selected: secili }} onPress={() => { ayarla({ yontem: y }); setSayfa('vakitler'); }} style={[st.secim, secili && { backgroundColor: t.secili }]}>
                <Yazi boy={16} k={secili ? 'yari' : 'orta'} renk={secili ? t.vurgu : t.yazi} style={{ flex: 1 }}>{YONTEMLER[y].ad}</Yazi>
                {secili && <TikIkon renk={t.vurgu} boy={18} />}
              </Pressable>
            );
          })}
          {s === 'duzeltme' && (
            <>
              <Yazi boy={14} renk={t.soluk} style={{ paddingHorizontal: 20, paddingBottom: 6, lineHeight: 20 }}>Vakitleri yerel imsakiyene göre eşitle.</Yazi>
              {VAKITLER.map((v) => {
                const d = a.duzeltme[v] ?? 0;
                const ek = (n: number) => ayarla({ duzeltme: { ...a.duzeltme, [v]: Math.max(-30, Math.min(30, d + n)) } });
                return <Satir key={v} ikon={v} baslik={VAKIT_ADI[v]} sag={
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Adim ad="−" etiket={`${VAKIT_ADI[v]} 1 dakika azalt`} bas={() => ek(-1)} />
                    <Yazi k="yari" style={{ width: 58, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{d > 0 ? '+' : ''}{d} dk</Yazi>
                    <Adim ad="+" etiket={`${VAKIT_ADI[v]} 1 dakika artır`} bas={() => ek(1)} />
                  </View>} />;
              })}
            </>
          )}
          {s === 'bildirim' && (
            <>
              {!tam && <Satir ikon="saat" baslik="Tam vaktinde çalışsın" alt="İzin vermezsen bildirimler gecikebilir" onPress={tamIste} />}
              {uyari ? <Yazi boy={13.5} renk={t.vurgu} style={{ paddingHorizontal: 20, paddingBottom: 8, lineHeight: 19 }}>{uyari}</Yazi> : null}
              {VAKITLER.map((v) => <Satir key={v} ikon={v} baslik={VAKIT_ADI[v]} sag={<Anahtar etiket={`${VAKIT_ADI[v]} bildirimi`} deger={!!a.bildirim[v]} degis={(x) => bildirimSec(v, x)} />} />)}
              <Alan ikon="zil" ad="Ne zaman haber verilsin?">
                <Secenekler liste={[{ d: 0, ad: 'Vaktinde' }, { d: 10, ad: '10 dk önce' }, { d: 30, ad: '30 dk önce' }]} deger={a.bildirimOnce} sec={(d) => ayarla({ bildirimOnce: d })} />
              </Alan>
              {Platform.OS === 'android' && tam && <Satir ikon="saat" baslik="Gecikmesin" alt="Üstte küçük bir saat simgesi görünür" sag={<Anahtar etiket="Gecikmesin" deger={a.kesinAlarm} degis={(kesinAlarm) => ayarla({ kesinAlarm })} />} />}
            </>
          )}
          {s === 'gorunum' && (
            <>
              <Satir ikon="palet" baslik="Kişiselleştir" alt="Düzen, renk, yazı boyutu" onPress={() => { kapat(); duzenle(); }} />
              <Satir ikon="ruzgar" baslik="Hareketli sahne" sag={<Anahtar etiket="Hareketli sahne" deger={a.hareket} degis={(hareket) => ayarla({ hareket })} />} />
              <Satir ikon="telefon" baslik="Manzarada ekran açık kalsın" alt="Pili daha hızlı tüketir" sag={<Anahtar etiket="Manzarada ekran açık kalsın" deger={a.manzaraUyanik} degis={(manzaraUyanik) => ayarla({ manzaraUyanik })} />} />
              <Alan ikon="parilti" ad="Görüntü kalitesi" not={a.kalite === 'oto' ? undefined : a.kalite === 'tasarruf' ? 'Pili en az bu kullanır.' : 'Donma ya da ısınma olursa Otomatik’i seç.'}>
                <Secenekler liste={[{ d: 'oto', ad: 'Otomatik' }, { d: 'yuksek', ad: 'Yüksek' }, { d: 'dengeli', ad: 'Dengeli' }, { d: 'tasarruf', ad: 'Tasarruf' }]} deger={a.kalite} sec={(kalite) => ayarla({ kalite, otoKademe: 0 })} />
              </Alan>
              <Alan ikon="ay" ad="Ay" not={a.ayModu === 'gercek' ? 'Bazı geceler görünmeyebilir.' : undefined}>
                <Secenekler liste={[{ d: 'herGece', ad: 'Her gece' }, { d: 'gercek', ad: 'Gerçek saatinde' }]} deger={a.ayModu} sec={(d) => ayarla({ ayModu: d })} />
              </Alan>
            </>
          )}
          {s === 'hava' && (
            <>
              <Satir ikon="bulut" baslik="Ana ekranda göster" alt={a.hava && hava ? `Şu an ${hava.sicaklik}°, ${hava.ad.toLocaleLowerCase('tr')}` : undefined} sag={<Anahtar etiket="Hava durumunu göster" deger={a.hava} degis={(x) => ayarla({ hava: x })} />} />
              <Alan ikon="manzara" ad="Manzaradaki hava" not={a.havaSahne === 'gercek' && !a.hava ? 'Gerçek hava için yukarıdaki anahtarı aç.' : undefined}>
                <Secenekler deger={a.havaSahne} sec={(havaSahne) => ayarla({ havaSahne })} liste={[
                  { d: 'gercek', ad: 'Gerçek', ikon: (r) => <Ikon ad="pin" renk={r} boy={20} /> }, { d: 'yok', ad: 'Sakin', ikon: (r) => <HavaIkon tur="acik" gece={false} renk={r} boy={20} /> },
                  { d: 'yagmur', ad: 'Yağmur', ikon: (r) => <HavaIkon tur="yagmur" gece={false} renk={r} boy={20} /> }, { d: 'kar', ad: 'Kar', ikon: (r) => <HavaIkon tur="kar" gece={false} renk={r} boy={20} /> }, { d: 'sis', ad: 'Sis', ikon: (r) => <HavaIkon tur="sis" gece={false} renk={r} boy={20} /> }]} />
              </Alan>
              <Yazi boy={13} renk={t.soluk} style={{ paddingHorizontal: 20, paddingTop: 6, lineHeight: 19 }}>Sunucumuza yalnızca en yakın büyük şehrin adı gider. Kapatırsan hiçbir şey gönderilmez. Hava verisi: MET Norway, CC BY 4.0</Yazi>
            </>
          )}
          {s === 'ses' && (
            <>
              <Satir ikon="cami" baslik="Ezan vaktinde canlansın" alt="5 dakika boyunca ışıklar ve güvercinler" sag={<Anahtar etiket="Ezan vaktinde canlansın" deger={a.ezanAni} degis={(ezanAni) => ayarla({ ezanAni })} />} />
              <Alan ikon={a.dogaSesi === 'kapali' ? 'sesKapali' : 'ses'} ad="Doğa sesleri">
                <Secenekler liste={[{ d: 'kapali', ad: 'Kapalı' }, { d: 'manzara', ad: 'Manzarada' }, { d: 'acik', ad: 'Her zaman' }]} deger={a.dogaSesi} sec={(dogaSesi) => ayarla({ dogaSesi })} />
              </Alan>
              {a.dogaSesi !== 'kapali' && <Alan ikon="ayarCubugu" ad="Ses düzeyi"><Secenekler liste={[{ d: 'kisik', ad: 'Kısık' }, { d: 'orta', ad: 'Orta' }, { d: 'yuksek', ad: 'Yüksek' }]} deger={a.sesDuzeyi} sec={(sesDuzeyi) => ayarla({ sesDuzeyi })} /></Alan>}
            </>
          )}
          {s === 'hakkinda' && (
            <>
              <Satir ikon="film" baslik="Tanıtımı yeniden izle" onPress={() => { kapat(); ayarla({ gezgin: false }); }} />
              <Satir ikon="kalkan" baslik="Gizlilik Politikası" onPress={() => setSayfa('gizlilik')} />
              <Satir ikon="belge" baslik="KVKK Aydınlatma Metni" onPress={() => setSayfa('aydinlatma')} />
              <Satir ikon="bilgi" baslik="Sürüm" sag={<Yazi renk={t.soluk}>{Constants.expoConfig?.version ?? ''}</Yazi>} />
            </>
          )}
          {(s === 'gizlilik' || s === 'aydinlatma') && <YasalMetni tur={s} />}
        </ScrollView>
      </Panel>
    </View>
  );
}

function Karo({ sayfa, durum, dikkat, ac }: { sayfa: Sayfa; durum: string; dikkat?: boolean; ac: (s: Sayfa) => void }) {
  const t = useTema();
  const { ad, ikon } = SAYFALAR[sayfa];
  return (
    <Cam yaricap={24} style={st.karo}>
      <Pressable onPress={() => ac(sayfa)} accessibilityRole="button" accessibilityLabel={`${ad}. ${durum}`} style={({ pressed }) => [st.karoIc, pressed && { backgroundColor: t.secili }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <IkonKutu ad={ikon} boy={42} />
          {dikkat && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: t.vurgu }} />}
        </View>
        <View style={{ gap: 3 }}>
          <Yazi k="yari" boy={16} numberOfLines={1}>{ad}</Yazi>
          <Yazi boy={13} renk={t.soluk} numberOfLines={1}>{durum}</Yazi>
        </View>
      </Pressable>
    </Cam>
  );
}
function Kisayol({ ikon, ad, bas }: { ikon: IkonAdi; ad: string; bas: () => void }) {
  const t = useTema();
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 7 }}>
      <IkonDugme ad={ikon} etiket={ad} onPress={bas} boy={50} renk={t.koyu ? '#1b2440' : '#fff8ec'} zemin={t.vurgu} />
      <Yazi k="orta" boy={13} importantForAccessibility="no" accessibilityElementsHidden>{ad}</Yazi>
    </View>
  );
}
function Adim({ ad, etiket, bas }: { ad: string; etiket: string; bas: () => void }) {
  const t = useTema();
  return <Pressable onPress={bas} accessibilityRole="button" accessibilityLabel={etiket} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? t.secili : t.ray })}><Yazi k="yari" boy={20}>{ad}</Yazi></Pressable>;
}
const st = StyleSheet.create({
  izgara: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  karo: { flexGrow: 1, flexBasis: '44%' },
  karoIc: { padding: 16, gap: 16 },
  izlenecek: { flexDirection: 'row', paddingVertical: 16, paddingHorizontal: 8 },
  secim: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 },
});
