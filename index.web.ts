// Web yalnızca geliştirirken önizleme içindir. Skia'nın WASM'ı yüklendikten sonra uygulama açılır.
import '@expo/metro-runtime';
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { registerRootComponent } from 'expo';

LoadSkiaWeb({ locateFile: (f: string) => `/${f}` }).then(async () => {
  registerRootComponent((await import('./src/Uygulama')).default);
});
