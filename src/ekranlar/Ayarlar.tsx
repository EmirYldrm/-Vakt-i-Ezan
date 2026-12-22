import Constants from 'expo-constants';
import React, { useEffect, useState } from 'react';
import { AppState, Platform, Pressable, ScrollView, View } from 'react-native';
import { OkIkon } from '../bilesenler/ikonlar';
import { Panel } from '../bilesenler/Panel';
import { Anahtar, Cam, Satir, Secenekler, Yazi } from '../bilesenler/temel';
import { ayarla, ayarlariOku, useAyarlar } from '../hizmet/ayarlar';
import type { YasalTur } from '../bilesenler/YasalPaneli';
import { bildirimIzni, bildirimleriKur, tamVakitIste, tamVakitIzni } from '../hizmet/bildirim';
import type { Hava } from '../hizmet/havaCevir';
import { widgetGuncelle } from '../hizmet/widget';
import { useTema } from '../tema';
import { VAKIT_ADI } from '../vakit/durum';
import { VAKITLER, YONTEMLER, type VakitAdi, type YontemAdi } from '../vakit/hesap';

export function AyarlarEkrani({ konumAc, onizle, manzaraAc, duzenle, ezanIzle, hava, yasal, tamSor }: Record<'konumAc' | 'onizle' | 'manzaraAc' | 'duzenle' | 'ezanIzle' | 'tamSor', () => void> & { hava: Hava | null; yasal: (t: YasalTur) => void }) {
  const t = useTema();
  const a = useAyarlar();
  const [panel, setPanel] = useState<'yontem' | 'duzeltme' | null>(null);
  const [uyari, setUyari] = useState('');
  // Android'de tam dakikasında çalışmak ayrı bir izindir ve telefon ayarlarından değiştirilebilir
  const [tam, setTam] = useState(true);
  useEffect(() => {
    const bak = () => { tamVakitIzni().then(setTam); };
    bak();
    const s = AppState.addEventListener('change', (d) => { if (d === 'active') bak(); });
    return () => s.remove();
  }, []);
  const tamIste = async () => {
    const v = await tamVakitIste();
    setTam(v);
    if (v) { bildirimleriKur(ayarlariOku()); widgetGuncelle(ayarlariOku()); }
  };
  const duzeltilen = VAKITLER.filter((v) => a.duzeltme[v]).map((v) => `${VAKIT_ADI[v]} ${a.duzeltme[v]! > 0 ? '+' : ''}${a.duzeltme[v]}`);

  const bildirimSec = async (v: VakitAdi, ac: boolean) => {
    if (ac && !(await bildirimIzni())) {
      setUyari(Platform.OS === 'web' ? 'Bildirimler telefonda çalışır.' : 'Bildirim izni kapalı. Telefon ayarlarından açabilirsin.');
      return;
    }
    setUyari('');
    const ilk = ac && !Object.values(a.bildirim).some(Boolean);
    ayarla({ bildirim: { ...a.bildirim, [v]: ac }, bildirimSoruldu: true });
    if (ilk && !(await tamVakitIzni())) tamSor();
  };
  const ok = <OkIkon renk={t.soluk} yon="sag" />;

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 14 }} style={{ borderRadius: 22 }}>
      <Bolum ad="Vakitler">
        <Satir baslik="Konum" alt={`${a.konum.ad}${a.otomatikKonum ? ' (cihaz konumu)' : ''}`} onPress={konumAc} sag={ok} />
        <Satir baslik="Hesaplama yöntemi" alt={YONTEMLER[a.yontem].ad} onPress={() => setPanel('yontem')} sag={ok} />
        <Satir baslik="Dakika düzeltmesi" alt={duzeltilen.join(', ') || 'Yok'} onPress={() => setPanel('duzeltme')} sag={ok} />
        <View style={{ padding: 18, paddingTop: 12, gap: 10 }}>
          <Yazi k="orta">İkindi vakti</Yazi>
          <Secenekler liste={[{ d: 1, ad: 'Asr-ı evvel' }, { d: 2, ad: 'Asr-ı sânî' }]} deger={a.ikindiGolge} sec={(d) => ayarla({ ikindiGolge: d as 1 | 2 })} />
        </View>
      </Bolum>

      <Bolum ad="Bildirimler">
        {!tam && <Satir baslik="Tam vaktinde çalışsın" alt="Android bunun için ayrıca izin ister. İzin vermezsen bildirimler ve widget birkaç dakika gecikebilir." onPress={tamIste} sag={ok} />}
        {uyari ? <Yazi boy={13.5} renk={t.vurgu} style={{ paddingHorizontal: 18, paddingBottom: 8, lineHeight: 19 }}>{uyari}</Yazi> : null}
        {VAKITLER.map((v) => <Satir key={v} baslik={VAKIT_ADI[v]} sag={<Anahtar etiket={`${VAKIT_ADI[v]} bildirimi`} deger={!!a.bildirim[v]} degis={(x) => bildirimSec(v, x)} />} />)}
        <View style={{ padding: 18, paddingTop: 12, gap: 10 }}>
          <Yazi k="orta">Ne zaman haber verilsin?</Yazi>
          <Secenekler liste={[{ d: 0, ad: 'Vaktinde' }, { d: 10, ad: '10 dk önce' }, { d: 30, ad: '30 dk önce' }]} deger={a.bildirimOnce} sec={(d) => ayarla({ bildirimOnce: d })} />
        </View>
        {Platform.OS === 'android' && tam && <Satir son baslik="Gecikmesin" alt="Telefonun çalar saat yöntemi kullanılır; üstte küçük bir saat simgesi görünür. Kapatırsan bazı telefonlar bildirimi birkaç dakika geciktirebilir." sag={<Anahtar etiket="Gecikmesin" deger={a.kesinAlarm} degis={(kesinAlarm) => ayarla({ kesinAlarm })} />} />}
      </Bolum>

      <Bolum ad="Görünüm">
        <Satir baslik="Kişiselleştir" alt="Düzen, renk, yazı boyutu, bulutlar, rüzgâr" onPress={duzenle} sag={ok} />
        <Satir baslik="Manzara modu" alt="Yalnızca arka plan kalır. Ana ekranda uzun basarak ya da iki parmağını dışa açarak da geçebilirsin." onPress={manzaraAc} sag={ok} />
        <Satir baslik="Manzarada ekran açık kalsın" alt="Pili daha hızlı tüketir" sag={<Anahtar etiket="Manzarada ekran açık kalsın" deger={a.manzaraUyanik} degis={(manzaraUyanik) => ayarla({ manzaraUyanik })} />} />
        <Satir baslik="Günü izle" alt="Güneşin ve ayın bir günlük yolculuğunu baştan sona seyret" onPress={onizle} sag={ok} />
        <Satir baslik="Hareketli sahne" alt="Rüzgâr, bulutlar, kuşlar ve yıldızlar" sag={<Anahtar etiket="Hareketli sahne" deger={a.hareket} degis={(hareket) => ayarla({ hareket })} />} />
        <View style={{ padding: 18, paddingTop: 12, gap: 10 }}>
          <Yazi k="orta">Görüntü kalitesi</Yazi>
          <Secenekler liste={[{ d: 'oto', ad: 'Otomatik' }, { d: 'yuksek', ad: 'Yüksek' }, { d: 'dengeli', ad: 'Dengeli' }, { d: 'tasarruf', ad: 'Tasarruf' }]} deger={a.kalite} sec={(kalite) => ayarla({ kalite, otoKademe: 0 })} />
          <Yazi boy={13} renk={t.soluk} style={{ lineHeight: 18 }}>
            {a.kalite === 'oto' ? 'Sahne telefonuna ağır gelirse kendiliğinden hafifler.' : a.kalite === 'tasarruf' ? 'Donan ya da ısınan telefonlar için. Pili en az bu kullanır.' : 'Donma ya da ısınma olursa Otomatik’i seç.'}
          </Yazi>
        </View>
        <View style={{ padding: 18, paddingTop: 12, gap: 10 }}>
          <Yazi k="orta">Ay</Yazi>
          <Secenekler liste={[{ d: 'herGece', ad: 'Her gece görünsün' }, { d: 'gercek', ad: 'Gerçek saatinde' }]} deger={a.ayModu} sec={(d) => ayarla({ ayModu: d })} />
          <Yazi boy={13} renk={t.soluk} style={{ lineHeight: 18 }}>
            {a.ayModu === 'herGece' ? 'Ay akşam soldan doğar, sabah sağdan batar. Evresi gerçektir.' : 'Ay, bulunduğun yerdeki gerçek doğuş ve batış saatlerine uyar. Bazı geceler görünmeyebilir.'}
          </Yazi>
        </View>
      </Bolum>

      <Bolum ad="Hava durumu">
        <Satir baslik="Hava durumunu göster" alt={!a.hava ? 'Kapalı' : hava ? `Şu an ${hava.sicaklik}°, ${hava.ad.toLocaleLowerCase('tr')}` : 'Bağlantı kurulunca ana ekranda görünür'} sag={<Anahtar etiket="Hava durumunu göster" deger={a.hava} degis={(x) => ayarla({ hava: x })} />} />
        <View style={{ padding: 18, paddingTop: 12, gap: 10 }}>
          <Yazi k="orta">Manzaradaki hava</Yazi>
          <Secenekler liste={[{ d: 'yok', ad: 'Sakin' }, { d: 'gercek', ad: 'Gerçek' }, { d: 'yagmur', ad: 'Yağmur' }, { d: 'kar', ad: 'Kar' }, { d: 'sis', ad: 'Sis' }]} deger={a.havaSahne} sec={(havaSahne) => ayarla({ havaSahne })} />
          <Yazi boy={13} renk={t.soluk} style={{ lineHeight: 18 }}>
            {a.havaSahne === 'gercek' && !a.hava ? 'Gerçek hava için yukarıdaki anahtarı aç. ' : ''}En yakın büyük şehrin tahmini gösterilir. Sunucumuza yalnızca o şehrin adı gider, konumun telefonunda kalır. Kapatırsan hiçbir şey gönderilmez. Hava verisi: MET Norway, CC BY 4.0
          </Yazi>
        </View>
      </Bolum>

      <Bolum ad="Atmosfer">
        <Satir baslik="Ezan vaktinde canlansın" alt="Vakit girince kandiller yanar, beyaz kuşlar havalanır, camiden ışık yayılır" sag={<Anahtar etiket="Ezan vaktinde canlansın" deger={a.ezanAni} degis={(ezanAni) => ayarla({ ezanAni })} />} />
        <Satir baslik="Ezan anını izle" alt="Vakti beklemeden bir kez oynat" onPress={ezanIzle} sag={ok} />
        <View style={{ padding: 18, paddingTop: 12, gap: 10 }}>
          <Yazi k="orta">Doğa sesleri</Yazi>
          <Secenekler liste={[{ d: 'kapali', ad: 'Kapalı' }, { d: 'manzara', ad: 'Manzarada' }, { d: 'acik', ad: 'Her zaman' }]} deger={a.dogaSesi} sec={(dogaSesi) => ayarla({ dogaSesi })} />
          {a.dogaSesi !== 'kapali' && <Secenekler liste={[{ d: 'kisik', ad: 'Kısık' }, { d: 'orta', ad: 'Orta' }, { d: 'yuksek', ad: 'Yüksek' }]} deger={a.sesDuzeyi} sec={(sesDuzeyi) => ayarla({ sesDuzeyi })} />}
          <Yazi boy={13} renk={t.soluk} style={{ lineHeight: 18 }}>Hafif rüzgâr, geceleri cırcır böcekleri. Vakit girince birkaç dakika kısılır, uygulamadan çıkınca susar.</Yazi>
        </View>
      </Bolum>

      <Bolum ad="Hakkında">
        <Satir baslik="Tanıtımı yeniden izle" alt="Ekranları kısaca gezdirir" onPress={() => ayarla({ gezgin: false })} sag={ok} />
        <Satir baslik="Gizlilik Politikası" onPress={() => yasal('gizlilik')} sag={ok} />
        <Satir baslik="KVKK Aydınlatma Metni" onPress={() => yasal('aydinlatma')} sag={ok} />
        <Satir son baslik="Sürüm" sag={<Yazi renk={t.soluk}>{Constants.expoConfig?.version ?? ''}</Yazi>} />
      </Bolum>

      <Panel acik={panel === 'yontem'} kapat={() => setPanel(null)} baslik="Hesaplama yöntemi">
        {(Object.keys(YONTEMLER) as YontemAdi[]).map((y) => (
          <Pressable key={y} accessibilityRole="button" onPress={() => { ayarla({ yontem: y }); setPanel(null); }} style={{ minHeight: 54, justifyContent: 'center', paddingHorizontal: 20, backgroundColor: y === a.yontem ? t.secili : 'transparent' }}>
            <Yazi boy={16} k={y === a.yontem ? 'yari' : 'orta'} renk={y === a.yontem ? t.vurgu : t.yazi}>{YONTEMLER[y].ad}</Yazi>
          </Pressable>
        ))}
        <View style={{ height: 16 }} />
      </Panel>
      <Panel acik={panel === 'duzeltme'} kapat={() => setPanel(null)} baslik="Dakika düzeltmesi">
        <Yazi boy={14} renk={t.soluk} style={{ paddingHorizontal: 20, paddingBottom: 6, lineHeight: 20 }}>Vakitler bulunduğun yerin imsakiyesinden farklıysa buradan eşitleyebilirsin.</Yazi>
        {VAKITLER.map((v, i) => {
          const d = a.duzeltme[v] ?? 0;
          const ek = (n: number) => ayarla({ duzeltme: { ...a.duzeltme, [v]: Math.max(-30, Math.min(30, d + n)) } });
          return <Satir key={v} son={i === 5} baslik={VAKIT_ADI[v]} sag={
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Adim ad="−" etiket={`${VAKIT_ADI[v]} 1 dakika azalt`} bas={() => ek(-1)} />
              <Yazi k="yari" style={{ width: 58, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{d > 0 ? '+' : ''}{d} dk</Yazi>
              <Adim ad="+" etiket={`${VAKIT_ADI[v]} 1 dakika artır`} bas={() => ek(1)} />
            </View>} />;
        })}
        <View style={{ height: 12 }} />
      </Panel>
    </ScrollView>
  );
}
function Adim({ ad, etiket, bas }: { ad: string; etiket: string; bas: () => void }) {
  const t = useTema();
  return <Pressable onPress={bas} accessibilityRole="button" accessibilityLabel={etiket} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? t.secili : t.ray })}><Yazi k="yari" boy={20}>{ad}</Yazi></Pressable>;
}
function Bolum({ ad, children }: { ad: string; children: React.ReactNode }) {
  return <Cam><Yazi k="yari" boy={17} style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 4 }}>{ad}</Yazi>{children}</Cam>;
}
