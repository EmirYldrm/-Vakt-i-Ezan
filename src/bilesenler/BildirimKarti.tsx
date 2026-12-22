import React, { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ayarla, ayarlariOku } from '../hizmet/ayarlar';
import { bildirimIzni, bildirimleriKur, tamVakitIste, tamVakitIzni } from '../hizmet/bildirim';
import { EN_GENIS, useTema } from '../tema';
import { Cam, Dugme, IkonKutu, Yazi } from './temel';

export type BildirimAdimi = 'sor' | 'tam';
const BES_VAKIT = { imsak: true, ogle: true, ikindi: true, aksam: true, yatsi: true };

/** Tanıtımdan sonra bir kez bildirim sorar; Android'de tam vaktinde çalma iznini de neden gerektiğini söyleyerek ister */
export function BildirimKarti({ adim, setAdim }: { adim: BildirimAdimi; setAdim: (a: BildirimAdimi | null) => void }) {
  const t = useTema();
  const ic = useSafeAreaInsets();
  const [uyari, setUyari] = useState('');
  const [mesgul, setMesgul] = useState(false);
  const bitir = () => { ayarla({ bildirimSoruldu: true }); setAdim(null); };
  const ac = async () => {
    setMesgul(true);
    const izin = await bildirimIzni().catch(() => false);
    setMesgul(false);
    if (!izin) { setUyari(Platform.OS === 'web' ? 'Bildirimler telefonda çalışır.' : 'Bildirim izni kapalı. İstediğinde telefon ayarlarından açabilirsin.'); return; }
    ayarla({ bildirim: { ...ayarlariOku().bildirim, ...BES_VAKIT }, bildirimSoruldu: true });
    setAdim((await tamVakitIzni()) ? null : 'tam');
  };
  const tamAc = async () => {
    setMesgul(true);
    if (await tamVakitIste()) bildirimleriKur(ayarlariOku());
    bitir();
  };
  return (
    <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut.duration(250)} style={[StyleSheet.absoluteFill, st.yer, { paddingBottom: ic.bottom + 24 }]} accessibilityViewIsModal>
      <Cam opak yaricap={28} style={{ width: '100%', maxWidth: EN_GENIS - 40 }}>
        <View style={{ padding: 24, gap: 12 }}>
          <IkonKutu ad={adim === 'sor' ? 'zil' : 'saat'} boy={52} dolu />
          <Yazi k="yari" boy={22} accessibilityRole="header">{adim === 'sor' ? 'Vakit girince haber verelim mi?' : 'Tam vaktinde çalsın mı?'}</Yazi>
          <Yazi boy={15.5} renk={t.soluk} style={{ lineHeight: 23 }}>
            {adim === 'sor' ? 'Beş vakit için bildirim gelir. Vakitleri ve ne kadar önce haber verileceğini Ayarlar’dan değiştirebilirsin.'
              : 'Android bunun için ayrı bir izin ister. Açılan ekranda Vakt-i Ezan’a izin verip geri dön. İzin vermezsen bildirimler gecikebilir.'}
          </Yazi>
          {uyari ? <Yazi boy={14} renk={t.vurgu} style={{ lineHeight: 20 }}>{uyari}</Yazi> : null}
          {uyari ? <Dugme ad="Tamam" onPress={bitir} style={{ marginTop: 6 }} /> : (
            <>
              <Dugme ad={adim === 'sor' ? 'Evet, haber ver' : 'İzin ver'} ikon={adim === 'sor' ? 'zil' : 'tik'} mesgul={mesgul} onPress={adim === 'sor' ? ac : tamAc} style={{ marginTop: 6 }} />
              <Dugme ad="Şimdi değil" ikincil onPress={bitir} />
            </>
          )}
        </View>
      </Cam>
    </Animated.View>
  );
}
const st = StyleSheet.create({ yer: { justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 18, backgroundColor: 'rgba(8,14,28,0.42)' } });
