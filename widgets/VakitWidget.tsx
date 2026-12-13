import { Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, minimumScaleFactor, monospacedDigit, multilineTextAlignment } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type VakitWidgetProps = {
  /** Sıradaki vaktin adı ve saati */
  ad: string;
  saat: string;
  /** Geri sayımın başı ve sonu (ms) */
  bas: number;
  son: number;
  /** Şu an içinde bulunulan vakit; zemin rengini belirler */
  tema: string;
  /** Kayıtlı takvim tükendi: uygulama uzun süredir açılmadı */
  bitti?: boolean;
};

/** iOS widget'ı. Geri sayımı sistem yürütür; uygulama arka planda çalışmaz. */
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

  if (aile === 'accessoryInline') return <Text>{p.bitti ? 'Vakt-i Ezan' : `${p.ad} ${p.saat}`}</Text>;
  // Kilit ekranındaki yuvarlak: bir uygulama ikonu boyunda
  if (aile === 'accessoryCircular')
    return p.bitti ? (
      <VStack modifiers={[zemin]}><Text modifiers={[font({ size: 13, weight: 'medium' })]}>Aç</Text></VStack>
    ) : (
      <VStack spacing={0} modifiers={[zemin]}>
        <Text modifiers={[font({ size: 10, weight: 'medium' })]}>{p.ad}</Text>
        <Text
          timerInterval={{ lower: new Date(p.bas), upper: new Date(p.son) }}
          countsDown
          modifiers={[font({ size: 14, weight: 'semibold' }), monospacedDigit(), multilineTextAlignment('center'), minimumScaleFactor(0.6)]}
        />
        <Text modifiers={[font({ size: 10 })]}>{p.saat}</Text>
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
      <Text modifiers={[font({ size: kilit ? 13 : 15, weight: 'medium' }), ...renk]}>{`${p.ad} vaktine`}</Text>
      <Text
        timerInterval={{ lower: new Date(p.bas), upper: new Date(p.son) }}
        countsDown
        modifiers={[font({ size: kilit ? 24 : 31, weight: 'semibold' }), monospacedDigit(), multilineTextAlignment('center'), minimumScaleFactor(0.7), ...renk]}
      />
      <Text modifiers={[font({ size: kilit ? 12 : 15 }), ...renk]}>{p.saat}</Text>
    </VStack>
  );
};

const simdi = Date.now();
export default createWidget<VakitWidgetProps>('VakitWidget', VakitWidget, {
  ad: 'Akşam', saat: '17:43', bas: simdi, son: simdi + 5_055_000, tema: 'ikindi',
});
