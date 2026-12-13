import VakitWidget from '../../modules/vakit-widget';
import type { Ayarlar } from './ayarlar';
import { widgetTakvimi } from './widgetTakvimi';

export function widgetGuncelle(a: Ayarlar) {
  VakitWidget?.guncelle(JSON.stringify(widgetTakvimi(a, 60)));
}
