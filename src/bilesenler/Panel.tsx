import React, { useMemo, useRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EN_GENIS, TemaBaglami, useTema } from '../tema';
import type { IkonAdi } from './ikonlar';
import { Cam, IkonDugme, IkonKutu, Yazi } from './temel';

/** Alttan açılan panel. Başlığından aşağı çekince, boşluğa ya da çarpıya dokununca kapanır; `geri` verilirse bir önceki sayfaya döner, `klavye` verilirse klavye açılınca üstüne çıkar */
export function Panel({ acik, kapat, geri, ikon, baslik, klavye, children }: { klavye?: boolean; acik: boolean; kapat: () => void; geri?: () => void; ikon?: IkonAdi; baslik: string; children: ReactNode }) {
  const kapatRef = useRef(kapat);
  kapatRef.current = kapat;
  const cek = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, h) => h.dy > 8 && h.dy > Math.abs(h.dx),
    onPanResponderRelease: (_, h) => { if (h.dy > 40) kapatRef.current(); },
  }), []);
  const t = useTema();
  const ic = useSafeAreaInsets();
  return (
    <Modal visible={acik} transparent animationType="slide" onRequestClose={geri ?? kapat} statusBarTranslucent navigationBarTranslucent>
      <TemaBaglami.Provider value={t}>
        <KeyboardAvoidingView behavior="padding" enabled={!!klavye} style={st.yer}>
          <Pressable style={{ flex: 1, width: '100%', minHeight: ic.top + 40 }} onPress={kapat} accessibilityLabel="Kapat" />
          <Cam opak yaricap={28} style={st.panel}>
            <View {...cek.panHandlers}>
              <View style={[st.tutamac, { backgroundColor: t.ray }]} />
              <View style={st.ust}>
                {geri ? <IkonDugme ad="geri" etiket="Geri" onPress={geri} boy={40} /> : ikon ? <IkonKutu ad={ikon} boy={40} dolu /> : null}
                <Yazi k="yari" boy={19} style={{ flex: 1 }} accessibilityRole="header">{baslik}</Yazi>
                <IkonDugme ad="kapat" etiket="Kapat" onPress={kapat} boy={40} />
              </View>
            </View>
            <View style={{ flexShrink: 1, paddingBottom: ic.bottom }}>{children}</View>
          </Cam>
        </KeyboardAvoidingView>
      </TemaBaglami.Provider>
    </Modal>
  );
}
const st = StyleSheet.create({
  yer: { flex: 1, alignItems: 'center', backgroundColor: 'rgba(8,14,28,0.38)' },
  panel: { width: '100%', maxWidth: EN_GENIS, flexShrink: 1, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0 },
  ust: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 },
  tutamac: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginTop: 10 },
});
