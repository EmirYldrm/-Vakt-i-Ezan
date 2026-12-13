import { setAudioModeAsync, useAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useEffect, useRef } from 'react';

type Props = { duzey: number; gece: number; ruzgar: number };

/**
 * Hafif doğa sesleri: rüzgâr her zaman, cırcır böcekleri gece. Yumuşakça açılıp kısılır.
 * Telefonun sessiz modu (iPhone) dinlenir, başka uygulamada çalan ses kesilmez, arka planda susar.
 */
export function DogaSesi({ duzey, gece, ruzgar }: Props) {
  const r = useAudioPlayer(require('../../assets/ses/ruzgar.wav'));
  const c = useAudioPlayer(require('../../assets/ses/gece.wav'));
  const hr = duzey * 0.55 * Math.min(1.3, 0.6 + 0.4 * ruzgar);
  // Gece yavaşça değişir; küçük adımlara yuvarlanır ki ses her an yeniden ayarlanmasın
  const hc = Math.round(duzey * 0.42 * Math.max(0, gece * 1.6 - 0.6) * 50) / 50;
  const su = useRef([0, 0]);
  const caliyor = useRef([false, false]);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => {});
  }, []);
  useEffect(() => {
    su.current = [0, 0]; caliyor.current = [false, false];
    for (const p of [r, c]) { p.loop = true; p.volume = 0; }
  }, [r, c]);
  useEffect(() => {
    const hepsi: AudioPlayer[] = [r, c];
    const hedef = [hr, hc];
    // Ses düzeyi yaklaşık iki saniyede yerine oturur; açılıp kapanırken irkiltmez. Oturunca sayaç durur
    const z = setInterval(() => {
      let oturdu = true;
      hepsi.forEach((p, i) => {
        const fark = hedef[i] - su.current[i];
        if (Math.abs(fark) < 0.004) {
          if (hedef[i] === 0 && caliyor.current[i]) { p.pause(); caliyor.current[i] = false; su.current[i] = 0; }
          return;
        }
        oturdu = false;
        su.current[i] += Math.sign(fark) * Math.min(Math.abs(fark), 0.02);
        if (!caliyor.current[i] && hedef[i] > 0) { p.play(); caliyor.current[i] = true; }
        p.volume = Math.max(0, Math.min(1, su.current[i]));
      });
      if (oturdu) clearInterval(z);
    }, 80);
    return () => clearInterval(z);
  }, [r, c, hr, hc]);
  return null;
}
