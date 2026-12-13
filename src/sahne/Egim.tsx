import { Platform } from 'react-native';
import { SensorType, useAnimatedReaction, useAnimatedSensor, useSharedValue, type SharedValue } from 'react-native-reanimated';

/**
 * Telefonun eğimini derinlik kaymasına (-1..1) çevirir. Sıfır noktası tutuşa göre kendini yavaşça ayarlar:
 * yatarken de ayaktayken de sahne ortada durur, yalnızca hareket edince kayar.
 */
export function Egim({ hedef }: { hedef: SharedValue<[number, number]> }) {
  const s = useAnimatedSensor(SensorType.GRAVITY, { interval: 32 });
  const taban = useSharedValue<[number, number] | null>(null);
  const isaret = Platform.OS === 'ios' ? -1 : 1;         // iki sistem yerçekimini ters yönde bildirir
  useAnimatedReaction(
    () => ({ x: s.sensor.value.x, y: s.sensor.value.y, z: s.sensor.value.z }),
    ({ x, y, z }) => {
      const b = Math.sqrt(x * x + y * y + z * z);
      if (!(b > 1)) return;                              // algılayıcı yok ya da henüz veri gelmedi
      const yan = Math.asin(Math.min(1, Math.max(-1, (isaret * x) / b)));
      const on = Math.atan2(isaret * y, isaret * z);
      const t = taban.value ?? [yan, on];
      const fark = Math.atan2(Math.sin(on - t[1]), Math.cos(on - t[1]));
      taban.value = [t[0] + (yan - t[0]) * 0.008, t[1] + fark * 0.008];
      const kis = (v: number) => v / Math.sqrt(1 + v * v);  // uçlarda yumuşakça durur
      const hx = kis((yan - t[0]) / 0.28);
      const hy = kis(-fark / 0.32);
      const h = hedef.value;
      hedef.value = [h[0] + (hx - h[0]) * 0.14, h[1] + (hy - h[1]) * 0.14];
    },
  );
  return null;
}
