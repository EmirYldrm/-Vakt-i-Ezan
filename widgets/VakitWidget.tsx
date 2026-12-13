import { Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, minimumScaleFactor, monospacedDigit, multilineTextAlignment } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type VakitWidgetProps = {
  /** Sıradaki vakit, yönelme ekiyle: "Akşama" */
  ad: string;
  /** İçinde bulunulan ve sıradaki vaktin anı (ms) */
  bas: number;
  son: number;
  /** Şu an içinde bulunulan vakit; zemin rengini belirler */
  tema: string;
  /** Kayıtlı takvim tükendi: uygulama uzun süredir açılmadı */
  bitti?: boolean;
};

/**
 * iOS widget'ı. Kalan süreyi sistem yazar ("1 sa 13 dk"); uygulama arka planda çalışmaz.
 * iOS saniyesiz bir geri sayım vermez: son bir saatte sistem dakikanın yanına saniyeyi de ekler.
 */
const VakitWidget = (p: VakitWidgetProps, ortam: WidgetEnvironment) => {
  'widget';
  // Bu gövde ayrı bir çalışma ortamında koşar; dışarıdaki sabitlere erişemez.
  const zeminler: Record<string, [string, string, string]> = {
    imsak: ['#2F3F70', '#8A5F84', '#FFF6E4'],
    gunes: ['#F7D9B0', '#FBECCB', '#2B2118'],
    ogle: ['#1F5F98', '#3A82BB', '#FFF6E4'],
    ikindi: ['#FBE3B4', '#F3C58A', '#2B2118'],
    aksam: ['#7A3F55', '#B2553A', '#FFF6E4'],
    yatsi: ['#0C1A36', '#213F69', '#FFF6E4'],
  };
  const [ust, alt, yazi] = zeminler[p.tema] ?? zeminler.yatsi;
  const zemin = containerBackground({ type: 'linearGradient', colors: [ust, alt], startPoint: { x: 0.5, y: 0 }, endPoint: { x: 0.5, y: 1 } }, 'widget');
  const aile = ortam.widgetFamily;

  if (aile === 'accessoryInline') return p.bitti ? <Text>Vakt-i Ezan</Text> : <Text><Text>{`${p.ad} `}</Text><Text date={new Date(p.son)} dateStyle="relative" /></Text>;
  // Kilit ekranındaki yuvarlak: bir uygulama ikonu boyunda
  if (aile === 'accessoryCircular')
    return p.bitti ? (
      <VStack modifiers={[zemin]}><Text modifiers={[font({ size: 13, weight: 'medium' })]}>Aç</Text></VStack>
    ) : (
      <VStack spacing={0} modifiers={[zemin]}>
        <Text modifiers={[font({ size: 10, weight: 'medium' })]}>{p.ad}</Text>
        <Text
          date={new Date(p.son)}
          dateStyle="relative"
          modifiers={[font({ size: 13, weight: 'semibold' }), monospacedDigit(), multilineTextAlignment('center'), minimumScaleFactor(0.6)]}
        />
      </VStack>
    );
  const kilit = aile === 'accessoryRectangular';
  const renk = kilit ? [] : [foregroundStyle(yazi)];
  if (p.bitti)
    return (
      <VStack modifiers={[zemin]}>
        <Text modifiers={[font({ size: 14, weight: 'medium' }), multilineTextAlignment('center'), ...renk]}>Vakitler için uygulamayı aç</Text>
      </VStack>
    );
  return (
    <VStack spacing={kilit ? 1 : 5} modifiers={[zemin]}>
      <Text modifiers={[font({ size: kilit ? 13 : 15, weight: 'medium' }), ...renk]}>{p.ad}</Text>
      <Text
        date={new Date(p.son)}
        dateStyle="relative"
        modifiers={[font({ size: kilit ? 22 : 26, weight: 'semibold' }), monospacedDigit(), multilineTextAlignment('center'), minimumScaleFactor(0.7), ...renk]}
      />
    </VStack>
  );
};

const simdi = Date.now();
export default createWidget<VakitWidgetProps>('VakitWidget', VakitWidget, {
  ad: 'Akşama', bas: simdi, son: simdi + 5_055_000, tema: 'ikindi',
});
