import { Amiri_400Regular } from '@expo-google-fonts/amiri/400Regular';
import { CinzelDecorative_700Bold } from '@expo-google-fonts/cinzel-decorative/700Bold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, useLongPressGesture, usePanGesture, usePinchGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { Easing, SlideInDown, SlideOutDown, FadeIn, FadeOut, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SafeAreaInsetsContext, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AyarIkon, EvIkon, ManzaraIkon, PusulaIkon, TesbihIkon } from './bilesenler/ikonlar';
import { BildirimKarti, type BildirimAdimi } from './bilesenler/BildirimKarti';
import { Gezgin, useHedef } from './bilesenler/Gezgin';
import { GorunumPaneli } from './bilesenler/GorunumPaneli';
import { SehirPaneli } from './bilesenler/SehirPaneli';
import { Cam, Dugme, GOLGE, IkonKutu, Yazi } from './bilesenler/temel';
import { YasalPaneli, type YasalTur } from './bilesenler/YasalPaneli';
import { AnaSayfa, BASLIK_YUKSEKLIGI, GOK_BOSLUGU } from './ekranlar/AnaSayfa';
import { AyarlarEkrani } from './ekranlar/Ayarlar';
import { Zikirler } from './ekranlar/Zikirler';
import { ZikirEkrani, type ZikirSecimi } from './ekranlar/ZikirEkrani';
import { GunuIzle } from './ekranlar/GunuIzle';
import { Kible } from './ekranlar/Kible';
import { Manzara } from './ekranlar/Manzara';
import { Manzaralar } from './ekranlar/Manzaralar';
import { ayarla, ayarlariOku, ayarlariYukle, useAyarlar } from './hizmet/ayarlar';
import { bildirimiHazirla, bildirimleriKur, izinDegistiyseKur } from './hizmet/bildirim';
import { DogaSesi } from './hizmet/DogaSesi';
import { useHava } from './hizmet/hava';
import { havaRuzgari, SAKIN, SECILEN } from './hizmet/havaCevir';
import { DERINLIK_KATSAYI, RUZGAR_KATSAYI, SES_KATSAYI, VURGULAR } from './hizmet/gorunum';
import { konumuBul, konumuTazele } from './hizmet/konum';
import { widgetGuncelle } from './hizmet/widget';
import { EZAN_BITTI, EZAN_SURESI } from './sahne/ezan';
import { gokDurumu } from './sahne/gokyuzu';
import { Egim } from './sahne/Egim';
import { kademeBul, kademeDene, KADEMELER } from './sahne/kalite';
import { MANZARA_KIMLIKLERI } from './sahne/manzaralar';
import { Sahne } from './sahne/Sahne';
import { ACIK, EN_GENIS, KOYU, OGLE, TemaBaglami, USTYAZI, useTema } from './tema';
import { gunAdi, saatYaz, VAKIT_ADI, vakitDurumu } from './vakit/durum';
import { onerilenGrup } from './veri/zikirler';
import { VAKITLER, type VakitAdi } from './vakit/hesap';

SplashScreen.preventAutoHideAsync().catch(() => {});
const SEKMELER = [
  { k: 'ana', ad: 'Ana Sayfa', I: EvIkon }, { k: 'kible', ad: 'Kıble', I: PusulaIkon },
  { k: 'manzaralar', ad: 'Manzaralar', I: ManzaraIkon }, { k: 'zikirler', ad: 'Zikirler', I: TesbihIkon }, { k: 'ayarlar', ad: 'Ayarlar', I: AyarIkon },
] as const;
type Sekme = (typeof SEKMELER)[number]['k'];

export default function Uygulama() {
  const [yazilar, yaziHata] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, CinzelDecorative_700Bold, Amiri_400Regular });
  const [yuklendi, setYuklendi] = useState(false);
  useEffect(() => {
    bildirimiHazirla().catch(() => {});
    ayarlariYukle().then(() => {
      const { otoKademe, otoKademeAn } = ayarlariOku(), yeni = kademeDene(otoKademe, otoKademeAn, Date.now());
      if (yeni !== otoKademe) ayarla({ otoKademe: yeni, otoKademeAn: Date.now() });
      setYuklendi(true);
      if (ayarlariOku().otomatikKonum) konumuBul(false);
    });
  }, []);
  const hazir = (yazilar || yaziHata) && yuklendi;
  useEffect(() => { if (hazir) SplashScreen.hideAsync().catch(() => {}); }, [hazir]);
  if (!hazir) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {CENTIK
        ? <SafeAreaInsetsContext.Provider value={{ top: 59, bottom: 34, left: 0, right: 0 }}><Icerik /></SafeAreaInsetsContext.Provider>
        : <SafeAreaProvider><Icerik /></SafeAreaProvider>}
    </GestureHandlerRootView>
  );
}

/** Yalnızca geliştirirken, web önizlemesinde: ?an=2026-12-13T20:00+03:00 saati sabitler, &centik=1 çentikli telefon boşluğu ekler, &manzara=ortakoy arka planı seçer */
const SORGU = __DEV__ && Platform.OS === 'web' ? new URLSearchParams(window.location.search) : null;
const SABIT_AN = SORGU?.get('an');
const CENTIK = SORGU?.has('centik');
const SORGU_MANZARA = MANZARA_KIMLIKLERI.find((k) => k === SORGU?.get('manzara'));
const suAn = () => (SABIT_AN ? new Date(SABIT_AN) : new Date());

/** Her `adim` ms'nin başında yenilenen saat; uygulama öne gelince hemen güncellenir. Vakitler dakika başında girdiği için adım onları geciktirmez */
function useSimdi(adim: number) {
  const [an, setAn] = useState(suAn);
  useEffect(() => {
    let z: ReturnType<typeof setTimeout>;
    const vur = () => { setAn(suAn()); z = setTimeout(vur, adim + 5 - (Date.now() % adim)); };
    vur();
    const s = AppState.addEventListener('change', (d) => { clearTimeout(z); if (d === 'active') vur(); });
    return () => { clearTimeout(z); s.remove(); };
  }, [adim]);
  return an;
}

function useAktif() {
  const [aktif, setAktif] = useState(AppState.currentState !== 'background');
  useEffect(() => { const s = AppState.addEventListener('change', (x) => setAktif(x === 'active')); return () => s.remove(); }, []);
  return aktif;
}

/** Sahne bu telefona ağır geldi: daha hafif kademeye inilir ve hatırlanır */
const hafiflet = (n: number) => ayarla({ otoKademe: Math.min(KADEMELER.length - 1, ayarlariOku().otoKademe + n), otoKademeAn: Date.now() });

/** "Vakti girdi" yazısı (sn) */
const EZAN_YAZISI = 16;
/** Ayarlar'daki "Ezan anı": başı ve sonu gösterilir (sn) */
const TANITIM_SURESI = 60;

function Icerik() {
  const a = useAyarlar();
  const ic = useSafeAreaInsets();
  const ustBosluk = Math.max(ic.top, 14) + 6;
  const azHareket = useReducedMotion();
  const [sekme, setSekme] = useState<Sekme>('ana');
  const [sehir, setSehir] = useState(false);
  const [izle, setIzle] = useState<Date | null>(null);
  const [manzara, setManzara] = useState(false);
  const [duzenle, setDuzenle] = useState(false);
  const [zikir, setZikir] = useState<ZikirSecimi | null>(null);
  const [yasal, setYasal] = useState<YasalTur | null>(null);
  const [bildirimAdimi, setBildirimAdimi] = useState<BildirimAdimi | null>(null);
  const gezgin = a.kurulum && !a.gezgin && !sehir;
  const gezginBitir = () => { ayarla({ gezgin: true }); setSekme('ana'); };
  // Bildirim hiç açılmadıysa tanıtımdan sonra bir kez sorulur
  const sorulsun = a.kurulum && a.gezgin && !a.bildirimSoruldu && !Object.values(a.bildirim).some(Boolean) && !sehir && !izle && !manzara && !duzenle && !zikir;
  const kart = bildirimAdimi ?? (sorulsun ? 'sor' : null);
  // Saniye yalnızca ana ekranda yazılıyken gerekir; diğer ekranlar saniyede bir boşuna yenilenmez
  const simdi = useSimdi(sekme === 'ana' && !manzara && a.gorunum.saniye ? 1000 : 5000);
  const an = izle ?? simdi;

  // Gökyüzünü gerçek zamanda 10 saniyede bir yenilemek yeter; izleme modunda her adımda yenilenir
  const gokAn = izle ? izle.getTime() : Math.floor(simdi.getTime() / 10_000) * 10_000;
  const gok = useMemo(() => gokDurumu(new Date(gokAn), a.konum, a.ayModu), [gokAn, a.konum, a.ayModu]);
  // Vakitler ve takvim günü hep dakika başında değişir; arada yeniden hesaplanmaz
  const dakika = Math.floor(an.getTime() / 60_000);
  const { konum, yontem, ikindiGolge, duzeltme } = a;
  const d = useMemo(() => vakitDurumu(new Date(dakika * 60_000), konum, { yontem, ikindiGolge, duzeltme }), [dakika, konum, yontem, ikindiGolge, duzeltme]);
  // Gün ortasında vurgu rengi gökle uyumlu maviye döner
  const ogle = gok.dokuB === 'ogle' ? gok.dokuKarisim > 0.6 : gok.dokuA === 'ogle' && gok.dokuKarisim < 0.4;
  const tema = gok.gece > 0.45 ? KOYU : ogle ? OGLE : ACIK;

  // Vakitleri etkileyen bir ayar ya da gün değişince bildirimler ve widget yenilenir
  const altiSaat = Math.floor(simdi.getTime() / 21_600_000);
  useEffect(() => {
    const z = setTimeout(() => { const g = ayarlariOku(); bildirimleriKur(g); widgetGuncelle(g); }, 600);
    return () => clearTimeout(z);
  }, [konum, yontem, ikindiGolge, duzeltme, a.bildirim, a.bildirimOnce, a.kesinAlarm, altiSaat]);

  useEffect(() => {
    const s = BackHandler.addEventListener('hardwareBackPress', () => {
      if (gezgin) { gezginBitir(); return true; }
      if (kart) { ayarla({ bildirimSoruldu: true }); setBildirimAdimi(null); return true; }
      if (manzara) { setManzara(false); return true; }
      if (duzenle) { setDuzenle(false); return true; }
      if (izle) { setIzle(null); return true; }
      if (zikir) { setZikir(null); return true; }
      if (sekme !== 'ana') { setSekme('ana'); return true; }
      return false;
    });
    return () => s.remove();
  }, [izle, sekme, manzara, duzenle, gezgin, zikir, kart]);

  // Derinlik kayması: telefonun eğimi + manzara modunda parmakla sürükleme
  const aktif = useAktif();
  useEffect(() => { if (aktif) { konumuTazele(); izinDegistiyseKur(ayarlariOku()); } }, [aktif]);
  const egim = useSharedValue<[number, number]>([0, 0]);
  const surukle = useSharedValue<[number, number]>([0, 0]);
  const derinlik = DERINLIK_KATSAYI[a.gorunum.derinlik];
  const egimAcik = derinlik > 0 && !azHareket;
  const kat = Math.max(1, derinlik);   // eğim kapalıyken de parmakla bakılabilir
  const par = useDerivedValue<[number, number]>(() => {
    const x = (egimAcik ? egim.value[0] * derinlik : 0) + surukle.value[0] * kat;
    const y = (egimAcik ? egim.value[1] * derinlik : 0) + surukle.value[1] * kat;
    return [Math.max(-1.15 * kat, Math.min(1.15 * kat, x)), Math.max(-kat, Math.min(kat, y)) * 0.55];
  }, [egimAcik, derinlik, kat]);

  // Hava: gerçek ölçüm ya da elle seçilen; sahne yeni havaya birkaç saniyede yumuşakça geçer
  const hava = useHava(a.hava && a.kurulum, aktif, a.konum, simdi.getTime());
  const gercekHava = a.havaSahne === 'gercek' && !izle ? hava : null;
  const hs = izle || a.havaSahne === 'yok' ? SAKIN : a.havaSahne === 'gercek' ? (hava?.sahne ?? SAKIN) : SECILEN[a.havaSahne];
  const havaDeger = useSharedValue<[number, number, number, number]>([0, 0, 0, 0]);
  const havaEk = useSharedValue<[number, number]>([0, 1]);
  useEffect(() => {
    const gecis = { duration: 2500, easing: Easing.inOut(Easing.quad) };
    havaDeger.value = withTiming([hs.kapali, hs.yagmur, hs.kar, hs.sis], gecis);
    havaEk.value = withTiming([hs.firtina, hs.bulut], gecis);
  }, [hs.kapali, hs.yagmur, hs.kar, hs.sis, hs.firtina, hs.bulut, havaDeger, havaEk]);
  const ruzgar = RUZGAR_KATSAYI[a.gorunum.ruzgar] * havaRuzgari(gercekHava);

  // Ezan vakti: vakit girince beş dakika boyunca kandiller yanar, camiden ışık yayılır, güvercinler uçar.
  // Uygulama bu sürenin ortasında açılırsa sahne kaldığı yerden sürer
  const [kutlama, setKutlama] = useState<VakitAdi | null>(null);
  const ezan = useSharedValue(EZAN_BITTI);
  const [ezanYazisi, setEzanYazisi] = useState(false);
  const kandil = useSharedValue(0);
  const ezanZamani = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => ezanZamani.current.forEach(clearTimeout), []);
  const ezanOynat = (v: VakitAdi, bas = 0, tanitim = false) => {
    const sn = tanitim ? TANITIM_SURESI : EZAN_SURESI - bas;
    ezanZamani.current.forEach(clearTimeout);
    setKutlama(v); setEzanYazisi(bas < EZAN_YAZISI);
    ezanZamani.current = [setTimeout(() => setKutlama(null), sn * 1000), setTimeout(() => setEzanYazisi(false), Math.max(0, EZAN_YAZISI - bas) * 1000)];
    // Duran sahne beş dakika boyunca yeniden çizilmesin: orada yalnızca kandiller yanar
    if (azHareket || (!tanitim && (!a.hareket || !KADEMELER[kademeBul(a.kalite, a.otoKademe)].hiz))) return;
    const ak = (son: number, sure: number) => withTiming(son, { duration: sure * 1000, easing: Easing.linear });
    const bitir = withTiming(EZAN_BITTI, { duration: 0 });
    ezan.value = bas;
    // Tanıtımda ortadaki tekrar eden bölüm atlanır; güvercinler 10 saniyede bir aynı yere geldiği için geçiş görünmez
    ezan.value = tanitim ? withSequence(ak(TANITIM_SURESI / 2, TANITIM_SURESI / 2), withTiming(EZAN_SURESI - TANITIM_SURESI / 2, { duration: 0 }), ak(EZAN_SURESI, TANITIM_SURESI / 2), bitir)
      : withSequence(ak(EZAN_SURESI, EZAN_SURESI - bas), bitir);
  };
  const gecen = an.getTime() - d.simdikiAn.getTime();
  const ezanVakti = a.ezanAni && d.simdiki !== 'gunes' && gecen < EZAN_SURESI * 1000;
  const vakitAnahtari = `${d.simdiki}|${d.simdikiAn.getTime()}`;
  useEffect(() => {
    if (ezanVakti && !izle && a.kurulum) ezanOynat(d.simdiki, Math.max(0, gecen / 1000));
    // yalnızca vakit değişince bakılır
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vakitAnahtari]);
  const kandilYansin = ezanVakti || !!kutlama;
  useEffect(() => { kandil.value = withTiming(kandilYansin ? 1 : 0, { duration: kandilYansin ? 400 : 2500 }); }, [kandilYansin, kandil]);

  // Manzara modu: ana ekranda uzun basınca ya da iki parmakla dışa açınca yazılar yavaşça söner
  const manzarayaGec = () => {
    if (manzara) return;
    setSekme('ana'); setManzara(true);
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
  };
  const manzaraSecildi = () => {
    setSekme('ana');
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
  };
  const hareketAcik = a.kurulum && sekme === 'ana' && !izle && !duzenle && !sehir && !gezgin && !kart;
  const uzunBas = useLongPressGesture({ minDuration: 550, enabled: hareketAcik && !manzara, runOnJS: true, onActivate: manzarayaGec });
  const kistir = usePinchGesture({
    enabled: hareketAcik, runOnJS: true,
    onUpdate: (e) => { if (e.scale > 1.12) manzarayaGec(); else if (e.scale < 0.88) setManzara(false); },
  });
  const hareketler = useSimultaneousGestures(uzunBas, kistir, usePanGesture({
    // Manzara modunda parmakla sürükleyerek de sahneye sağdan soldan bakılabilir
    enabled: manzara, minDistance: 8, maxPointers: 1,
    onUpdate: (e) => {
      'worklet';
      const x = e.translationX / 110; const y = e.translationY / 160;
      surukle.value = [x / Math.sqrt(1 + x * x), y / Math.sqrt(1 + y * y)];
    },
    onFinalize: () => { 'worklet'; surukle.value = withSpring([0, 0], { damping: 18, stiffness: 60 }); },
  }));
  const yaziGor = useSharedValue(1);
  useEffect(() => { yaziGor.value = withTiming(manzara ? 0 : 1, { duration: manzara ? 1300 : 500, easing: Easing.inOut(Easing.quad) }); }, [manzara, yaziGor]);
  const onBoy = useSharedValue(0);
  useEffect(() => { onBoy.value = withTiming(manzara || izle ? 1 : 0, { duration: manzara ? 2600 : 700, easing: Easing.inOut(Easing.cubic) }); }, [manzara, izle, onBoy]);
  // Yaşayan mahalle: herkes günün saatine ve vakitlere göre davranır
  const sehirVakti = useMemo(() => {
    const e = VAKITLER.map((v) => { const [sa, dk] = saatYaz(d.bugun[v], konum.dilim).split(':').map(Number); return sa * 3600 + dk * 60; });
    // kutup yazlarında yatsı gece yarısını aşabilir
    for (let i = 1; i < e.length; i++) if (e[i] < e[i - 1]) e[i] = Math.min(86_000, e[i] + 86_400);
    return { e, cuma: gunAdi(d.gun) === 'Cuma' };
  }, [d.bugun, d.gun, konum.dilim]);
  const saat = useSharedValue<[number, number, boolean]>([43_200, 0, false]);
  const sonSaat = useRef({ an: 0, ms: 0, no: 0 });
  useEffect(() => {
    const simdiMs = Date.now(), o = sonSaat.current, hizli = !!izle && Math.abs(gokAn - o.an) > (simdiMs - o.ms) * 5;
    const s = (((sehirVakti.e[2] + (gokAn - d.bugun.ogle.getTime()) / 1000) % 86_400) + 86_400) % 86_400;
    const yaz = (h: boolean) => { sonSaat.current = { an: gokAn, ms: simdiMs, no: sonSaat.current.no + 1 }; saat.value = [s, sonSaat.current.no, h]; };
    yaz(hizli);
    // oynatma durdurulunca hayat kendi hızında sürer
    if (!hizli) return;
    const z = setTimeout(() => yaz(false), 300);
    return () => clearTimeout(z);
  }, [gokAn, sehirVakti, d.bugun, izle, saat]);
  const canli = useMemo(() => ({ par, ezan, kandil, onBoy, hava: havaDeger, havaEk, saat }), [par, ezan, kandil, onBoy, havaDeger, havaEk, saat]);
  const yaziStil = useAnimatedStyle(() => ({ opacity: yaziGor.value }));

  // Görünüm düzenlenirken ekranın tamamı küçülür, seçenekler altında açılır; değişiklik canlı görülür
  const { height } = useWindowDimensions();
  const panelY = Math.min(460, Math.max(330, height * 0.5));
  const kucuk = (height - panelY - ustBosluk - 16) / height;
  const kucult = useSharedValue(0);
  useEffect(() => { kucult.value = withTiming(duzenle ? 1 : 0, { duration: 380, easing: Easing.inOut(Easing.cubic) }); }, [duzenle, kucult]);
  const ekranStil = useAnimatedStyle(() => ({
    borderRadius: kucult.value * 56,
    transform: [{ translateY: kucult.value * ustBosluk }, { scale: 1 - kucult.value * (1 - kucuk) }],
  }), [kucuk, ustBosluk]);

  return (
    <TemaBaglami.Provider value={tema}>
      <View style={{ flex: 1, backgroundColor: '#0d1624' }}>
        <StatusBar style="light" hidden={manzara} animated />
        <GestureDetector gesture={hareketler}>
          <Animated.View collapsable={false} style={[st.ekran, ekranStil]} pointerEvents={duzenle ? 'none' : 'auto'}>
            <Sahne manzara={SORGU_MANZARA ?? a.manzara} durum={gok} derinlik={kat} hareket={a.hareket && !azHareket} kademe={kademeBul(a.kalite, a.otoKademe)} arkada={(sekme !== 'ana' && sekme !== 'manzaralar' && !zikir) || sehir} olc={a.kalite === 'oto' && aktif && a.kurulum && !izle && !duzenle} yavas={hafiflet} ezanda={!!kutlama && !izle} ruzgar={ruzgar} bulut={a.gorunum.bulut} kuslar={a.gorunum.kuslar} ucusan={a.gorunum.ucusan} yagisli={hs.yagmur > 0.1 || hs.kar > 0.1} canli={canli} sehirVakti={sehirVakti}
              tepeY={ustBosluk + BASLIK_YUKSEKLIGI + GOK_BOSLUGU / 2} />
            <Animated.View style={[{ flex: 1 }, yaziStil]} pointerEvents={manzara ? 'none' : 'auto'}
              accessibilityElementsHidden={manzara} importantForAccessibility={manzara ? 'no-hide-descendants' : 'auto'}>
              <Perde yon="ust" boy={ustBosluk + 90} />
              <Perde yon="alt" boy={ic.bottom + 240} />
              <View style={[st.icerik, { paddingTop: ustBosluk, paddingBottom: Math.max(ic.bottom, 14) }]}>
                {izle ? (
                  <GunuIzle an={izle} setAn={(f) => setIzle((o) => (o ? f(o) : o))} d={d} gok={gok} kapat={() => setIzle(null)} />
                ) : zikir ? <ZikirEkrani secim={zikir} kapat={() => setZikir(null)} /> : (
                  <>
                    <View style={{ flex: 1 }}>
                      {sekme === 'ana' && <AnaSayfa an={an} d={d} hava={hava} gece={gok.gece > 0.5} konumAc={() => setSehir(true)} />}
                      {sekme === 'kible' && <Kible />}
                      {sekme === 'manzaralar' && <Manzaralar izle={manzarayaGec} bitir={manzaraSecildi} />}
                      {sekme === 'zikirler' && <Zikirler oneri={onerilenGrup(d.simdiki, (an.getTime() - d.simdikiAn.getTime()) / 60_000)} baslat={setZikir} />}
                      {sekme === 'ayarlar' && (
                        <AyarlarEkrani konumAc={() => setSehir(true)} onizle={() => setIzle(new Date())} manzaraAc={manzarayaGec}
                          duzenle={() => { setSekme('ana'); setDuzenle(true); }}
                          tamSor={() => setBildirimAdimi('tam')} hava={hava} ezanIzle={() => { setSekme('ana'); ezanOynat(d.simdiki === 'gunes' ? 'ogle' : d.simdiki, 0, true); }} />
                      )}
                    </View>
                    <AltMenu sekme={sekme} sec={setSekme} />
                  </>
                )}
              </View>
            </Animated.View>
            {kutlama && ezanYazisi && !duzenle && !izle && sekme === 'ana' && (
              <Animated.View entering={FadeIn.delay(1500).duration(1200)} exiting={FadeOut.duration(1200)} pointerEvents="none" style={[st.ezanYazi, { top: ustBosluk + BASLIK_YUKSEKLIGI + (a.gorunum.duzen === 'gokte' && !manzara ? 190 : 84) }]}>
                <Yazi k="yari" boy={21} renk={USTYAZI} style={GOLGE}>{VAKIT_ADI[kutlama]} vakti girdi</Yazi>
              </Animated.View>
            )}
            {manzara && <Manzara cik={() => setManzara(false)} />}
          </Animated.View>
        </GestureDetector>
        {aktif && egimAcik && (sekme === 'ana' || !!zikir) && !sehir && <Egim hedef={egim} />}
        {aktif && a.dogaSesi !== 'kapali' && (
          <DogaSesi duzey={a.dogaSesi === 'acik' || manzara ? SES_KATSAYI[a.sesDuzeyi] * (kandilYansin ? 0.3 : 1) : 0} gece={gok.gece} ruzgar={ruzgar} />
        )}
        {duzenle && (
          <Animated.View entering={SlideInDown.duration(380)} exiting={SlideOutDown.duration(300)} style={st.duzenle}>
            <GorunumPaneli yukseklik={panelY} kapat={() => setDuzenle(false)} />
          </Animated.View>
        )}
        {!a.kurulum && !izle && <Karsilama sehirSec={() => setSehir(true)} gizlilik={() => setYasal('gizlilik')} />}
        {kart && <BildirimKarti adim={kart} setAdim={setBildirimAdimi} />}
        {gezgin && <Gezgin sekmeAc={setSekme} bitir={gezginBitir} />}
        <SehirPaneli acik={sehir} kapat={() => setSehir(false)} />
        <YasalPaneli tur={yasal} kapat={() => setYasal(null)} />
      </View>
    </TemaBaglami.Provider>
  );
}

/** Yazıların arkasında kenara doğru belli belirsiz koyulaşan geçiş; kutu yerine okunurluğu bu sağlar */
const Perde = React.memo(function Perde({ yon, boy }: { yon: 'ust' | 'alt'; boy: number }) {
  const alt = yon === 'alt';
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, height: boy, ...(alt ? { bottom: 0 } : { top: 0 }) }}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={yon} x1="0" x2="0" y1={alt ? '0' : '1'} y2={alt ? '1' : '0'}>
            <Stop offset="0" stopColor="#0c1822" stopOpacity="0" />
            <Stop offset="0.5" stopColor="#0c1822" stopOpacity={alt ? 0.28 : 0.1} />
            <Stop offset="1" stopColor="#0c1822" stopOpacity={alt ? 0.56 : 0.32} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${yon})`} />
      </Svg>
    </View>
  );
});

const AltMenu = React.memo(function AltMenu({ sekme, sec }: { sekme: Sekme; sec: (s: Sekme) => void }) {
  const vurgu = VURGULAR[useAyarlar().gorunum.vurgu].renk;
  return (
    <View style={st.menu}>
      {SEKMELER.map((x) => <SekmeDugmesi key={x.k} {...x} secili={x.k === sekme} renk={x.k === sekme ? vurgu : USTYAZI} sec={sec} />)}
    </View>
  );
});
function SekmeDugmesi({ k, ad, I, secili, renk, sec }: (typeof SEKMELER)[number] & { secili: boolean; renk: string; sec: (s: Sekme) => void }) {
  return (
    <Pressable ref={useHedef(`sekme-${k}`)} onPress={() => sec(k)} accessibilityRole="tab" accessibilityLabel={ad} accessibilityState={{ selected: secili }} style={st.sekme}>
      <I renk={renk} /><Yazi boy={11} k={secili ? 'yari' : 'orta'} renk={renk} style={GOLGE}>{ad}</Yazi>
    </Pressable>
  );
}

function Karsilama({ sehirSec, gizlilik }: { sehirSec: () => void; gizlilik: () => void }) {
  const t = useTema();
  const ic = useSafeAreaInsets();
  const [uyari, setUyari] = useState('');
  const [mesgul, setMesgul] = useState(false);
  const bul = async () => {
    setMesgul(true); setUyari('');
    const s = await konumuBul(true);
    setMesgul(false);
    if (s === 'izin-yok') setUyari('Konum izni verilmedi. Şehrini listeden seçebilirsin.');
    else if (s === 'hata') setUyari('Konum alınamadı. Telefonun konum servisi açık mı? Şehrini listeden de seçebilirsin.');
  };
  return (
    <View style={[StyleSheet.absoluteFill, st.karsilama, { paddingBottom: ic.bottom + 24 }]}>
      <Cam opak yaricap={28} style={{ padding: 24, gap: 12, width: '100%', maxWidth: EN_GENIS - 40 }}>
        <IkonKutu ad="pin" boy={52} dolu />
        <Yazi k="yari" boy={22}>Neredesin?</Yazi>
        <Yazi boy={15.5} renk={t.soluk} style={{ lineHeight: 23 }}>Vakt-i Ezan, namaz vakitlerini, kıbleyi ve gökyüzünü hesaplamak için uygulama açıkken yaklaşık konumunu kullanır. Hesap telefonunda yapılır. Yer adını telefonunun harita servisi bulur; hava durumu için yalnızca en yakın şehrin adı gönderilir.</Yazi>
        {uyari ? <Yazi boy={14} renk={t.vurgu} style={{ lineHeight: 20 }}>{uyari}</Yazi> : null}
        <Dugme ad="Konumumu kullan" ikon="pin" mesgul={mesgul} style={{ marginTop: 6 }} onPress={bul} />
        <Dugme ad="Şehrimi kendim seçeyim" ikon="ara" ikincil onPress={sehirSec} />
        <Pressable onPress={gizlilik} accessibilityRole="link" style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center', marginBottom: -10 }}>
          <Yazi k="orta" boy={14} renk={t.vurgu}>Gizlilik Politikası</Yazi>
        </Pressable>
      </Cam>
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, overflow: 'hidden', transformOrigin: 'top' },
  duzenle: { position: 'absolute', bottom: 0, width: '100%', maxWidth: EN_GENIS, alignSelf: 'center' },
  icerik: { flex: 1, width: '100%', maxWidth: EN_GENIS, alignSelf: 'center', paddingHorizontal: 18, gap: 10 },
  ezanYazi: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  menu: { flexDirection: 'row' },
  sekme: { flex: 1, minHeight: 46, alignItems: 'center', justifyContent: 'center', gap: 2 },
  karsilama: { justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 18, backgroundColor: 'rgba(8,14,28,0.30)' },
});
