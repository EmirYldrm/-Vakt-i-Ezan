import { useEffect } from 'react';
import type { SharedValue } from 'react-native-reanimated';

/** Önizlemede eğim yerine fare konumu kullanılır */
export function Egim({ hedef }: { hedef: SharedValue<[number, number]> }) {
  useEffect(() => {
    let x = 0; let y = 0;
    const f = (e: PointerEvent) => { x = (e.clientX / window.innerWidth - 0.5) * 1.8; y = (e.clientY / window.innerHeight - 0.5) * 1.8; };
    const z = setInterval(() => {
      const h = hedef.value;
      if (Math.abs(x - h[0]) + Math.abs(y - h[1]) > 0.002) hedef.value = [h[0] + (x - h[0]) * 0.12, h[1] + (y - h[1]) * 0.12];
    }, 32);
    window.addEventListener('pointermove', f);
    return () => { clearInterval(z); window.removeEventListener('pointermove', f); };
  }, [hedef]);
  return null;
}
