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
  const hedef = useRef([0, 0]);
  hedef.current = [duzey * 0.55 * Math.min(1.3, 0.6 + 0.4 * ruzgar), duzey * 0.42 * Math.max(0, gece * 1.6 - 0.6)];

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => {});
  }, []);
  useEffect(() => {
    const hepsi: AudioPlayer[] = [r, c];
    const su = [0, 0];
    const caliyor = [false, false];
    hepsi.forEach((p) => { p.loop = true; p.volume = 0; });
    // Ses düzeyi yaklaşık iki saniyede yerine oturur; açılıp kapanırken irkiltmez
    const z = setInterval(() => hepsi.forEach((p, i) => {
      const h = hedef.current[i];
      if (Math.abs(h - su[i]) < 0.004) {
        if (h === 0 && caliyor[i]) { p.pause(); caliyor[i] = false; su[i] = 0; }
        return;
      }
      su[i] += Math.sign(h - su[i]) * Math.min(Math.abs(h - su[i]), 0.02);
      if (!caliyor[i] && h > 0) { p.play(); caliyor[i] = true; }
      p.volume = Math.max(0, Math.min(1, su[i]));
    }), 80);
    return () => clearInterval(z);
  }, [r, c]);
  return null;
}
