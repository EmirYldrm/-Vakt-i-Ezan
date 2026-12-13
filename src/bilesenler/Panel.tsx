import React, { type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EN_GENIS, TemaBaglami, useTema } from '../tema';
import { Cam, Yazi } from './temel';

/** Alttan açılan panel */
export function Panel({ acik, kapat, baslik, children }: { acik: boolean; kapat: () => void; baslik: string; children: ReactNode }) {
  const t = useTema();
  const ic = useSafeAreaInsets();
  return (
    <Modal visible={acik} transparent animationType="slide" onRequestClose={kapat} statusBarTranslucent navigationBarTranslucent>
      <TemaBaglami.Provider value={t}>
        <View style={st.yer}>
          <Pressable style={{ flex: 1, width: '100%', minHeight: ic.top + 40 }} onPress={kapat} accessibilityLabel="Kapat" />
          <Cam opak yaricap={28} style={st.panel}>
            <View style={st.ust}>
              <Yazi k="yari" boy={18} style={{ flex: 1 }}>{baslik}</Yazi>
              <Pressable onPress={kapat} hitSlop={12} accessibilityRole="button"><Yazi k="yari" renk={t.vurgu}>Kapat</Yazi></Pressable>
            </View>
            <View style={{ flexShrink: 1, paddingBottom: ic.bottom }}>{children}</View>
          </Cam>
        </View>
      </TemaBaglami.Provider>
    </Modal>
  );
}
const st = StyleSheet.create({
  yer: { flex: 1, alignItems: 'center', backgroundColor: 'rgba(8,14,28,0.38)' },
  panel: { width: '100%', maxWidth: EN_GENIS, flexShrink: 1, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0 },
  ust: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12 },
});
