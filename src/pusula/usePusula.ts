import * as Location from 'expo-location';
import { Accelerometer, Magnetometer } from 'expo-sensors';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { SensorType, useAnimatedReaction, useAnimatedSensor } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { Konum } from '../vakit/hesap';
import { manyetikAlan, Pusula, type PusulaOkumasi } from './hesap';

export type PusulaDurumu = 'bekliyor' | 'calisiyor' | 'izin-yok' | 'yok';
const ARALIK = 40;
/** Algılayıcı var görünüp bu süre boyunca ölçüm vermezse pusula yok sayılır */
const SABIR = 4000;

/**
 * Gerçek kuzeye göre telefonun yönü; her ölçümde `oku` çağrılır.
 * Android'de yön ham algılayıcılardan burada hesaplanır: hazır pusula (expo-location) titreşimi süzmüyor, ayarsız
 * pusulayı bildirmiyor ve algılayıcı yoksa sonsuza dek bekletiyordu. iPhone kendi birleştirilmiş pusulasını kullanır.
 */
export function usePusula({ enlem, boylam }: Konum, deneme: number, oku: (o: PusulaOkumasi) => void): PusulaDurumu {
  const [durum, setDurum] = useState<PusulaDurumu>(Platform.OS === 'web' ? 'yok' : 'bekliyor');
  const okuRef = useRef(oku);
  useEffect(() => { okuRef.current = oku; });
  const ekranAcisi = useEkranAcisi();

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let iptal = false;
    let geldi = false;
    const abonelikler: { remove: () => void }[] = [];
    const ekle = (s: { remove: () => void }) => { if (iptal) s.remove(); else abonelikler.push(s); };
    const ver = (o: PusulaOkumasi) => {
      if (iptal) return;
      if (!geldi) { geldi = true; setDurum('calisiyor'); }
      okuRef.current(o);
    };
    const beklenen = manyetikAlan({ enlem, boylam });

    const basla = async () => {
      if (Platform.OS === 'ios') {
        const izin = await Location.requestForegroundPermissionsAsync();
        if (iptal) return;
        if (!izin.granted) { setDurum('izin-yok'); return; }
        ekle(await Location.watchHeadingAsync((h) => {
          // Konum henüz bilinmiyorsa iPhone gerçek kuzeyi veremez (-1): sapmayı biz ekleriz
          const yon = h.trueHeading >= 0 ? h.trueHeading : (h.magHeading + beklenen.sapma + 360) % 360;
          ver({ yon, zayif: h.accuracy < 2 });
        }));
      } else {
        const var_ = await Promise.all([Magnetometer.isAvailableAsync(), Accelerometer.isAvailableAsync()]);
        if (iptal) return;
        if (!var_.every(Boolean)) { setDurum('yok'); return; }
        const p = new Pusula(beklenen);
        Magnetometer.setUpdateInterval(ARALIK);
        Accelerometer.setUpdateInterval(ARALIK);
        ekle(Accelerometer.addListener((v) => p.ivme(v, Date.now())));
        ekle(Magnetometer.addListener((v) => {
          p.ekranAcisi = ekranAcisi.current;
          const o = p.manyetik(v, Date.now());
          if (o) ver(o);
        }));
      }
      const z = setTimeout(() => { if (!geldi && !iptal) setDurum('yok'); }, SABIR);
      ekle({ remove: () => clearTimeout(z) });
    };
    basla().catch(() => { if (!iptal) setDurum('yok'); });
    return () => { iptal = true; abonelikler.forEach((s) => s.remove()); };
  }, [enlem, boylam, deneme, ekranAcisi]);
  return durum;
}

/** Ekranın doğal duruşa göre dönüklüğü; telefonlarda hep 0, bazı tabletlerde 90 ya da 270 */
function useEkranAcisi() {
  const aci = useRef(0);
  const s = useAnimatedSensor(SensorType.GRAVITY, { interval: 500, adjustToInterfaceOrientation: false });
  const yaz = (a: number) => { aci.current = a; };
  useAnimatedReaction(
    () => s.sensor.value.interfaceOrientation,
    (a, once) => { if (a !== once) scheduleOnRN(yaz, a); },
  );
  return aci;
}
