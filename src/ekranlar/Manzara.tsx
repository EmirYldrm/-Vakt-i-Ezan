import { useKeepAwake } from 'expo-keep-awake';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { GOLGE, Yazi } from '../bilesenler/temel';
import { ayarla, ayarlariOku } from '../hizmet/ayarlar';
import { USTYAZI } from '../tema';

const IPUCU_SAYISI = 3;

/** Manzara modu: ekranda yalnızca arka plan kalır, herhangi bir yere dokununca yazılar döner */
export function Manzara({ cik }: { cik: () => void }) {
  const [ipucu, setIpucu] = useState(() => ayarlariOku().manzaraSayisi < IPUCU_SAYISI);
  const [uyanik] = useState(() => ayarlariOku().manzaraUyanik);
  useEffect(() => {
    const n = ayarlariOku().manzaraSayisi;
    if (n < IPUCU_SAYISI) ayarla({ manzaraSayisi: n + 1 });
    const z = setTimeout(() => setIpucu(false), 3600);
    return () => clearTimeout(z);
  }, []);
  return (
    <Pressable onPress={cik} accessibilityRole="button" accessibilityLabel="Manzara modu. Geri dönmek için dokun" style={[StyleSheet.absoluteFill, st.yer]}>
      {uyanik && <UyanikTut />}
      {ipucu && (
        <Animated.View entering={FadeIn.delay(1000).duration(500)} exiting={FadeOut.duration(700)}>
          <Yazi k="orta" boy={14} renk={USTYAZI} style={GOLGE}>Geri dönmek için dokun</Yazi>
        </Animated.View>
      )}
    </Pressable>
  );
}
function UyanikTut() { useKeepAwake('manzara'); return null; }

const st = StyleSheet.create({ yer: { alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 60 } });
