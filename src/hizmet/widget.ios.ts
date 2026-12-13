import { isRunningInExpoGo } from 'expo';
import type { Ayarlar } from './ayarlar';
import { widgetTakvimi } from './widgetTakvimi';

export function widgetGuncelle(a: Ayarlar) {
  if (isRunningInExpoGo()) return; // widget uzantısı Expo Go'da yok
  try {
    const VakitWidget = (require('../../widgets/VakitWidget') as typeof import('../../widgets/VakitWidget')).default;
    const l = widgetTakvimi(a, 14);
    const son = l[l.length - 1];
    VakitWidget.updateTimeline([
      ...l.map((v) => ({ date: new Date(v.bas), props: { ad: v.ad, saat: v.saat, bas: v.bas, son: v.an, tema: v.tema } })),
      { date: new Date(son.an), props: { ad: '', saat: '', bas: son.bas, son: son.an, tema: 'yatsi', bitti: true } },
    ]);
  } catch (e) {
    console.warn('Widget güncellenemedi', e);
  }
}
