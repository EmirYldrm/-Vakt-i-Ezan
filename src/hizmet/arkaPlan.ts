import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { ayarlariOku, ayarlariYukle } from './ayarlar';
import { bildirimleriKur } from './bildirim';
import { widgetGuncelle } from './widget';

const GOREV = 'vakitleri-yenile';

/**
 * Uygulama haftalarca açılmasa da bildirimler ve widget bitmesin diye telefon bunu günde bir iki kez kendisi çalıştırır.
 * İnternete çıkmaz, konum almaz. Görev her açılışta en baştan tanımlanmalıdır; bu yüzden index.ts'ten yüklenir.
 */
TaskManager.defineTask(GOREV, async () => {
  try {
    await ayarlariYukle();
    const a = ayarlariOku();
    if (a.kurulum) { await bildirimleriKur(a); widgetGuncelle(a); }
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch { return BackgroundTask.BackgroundTaskResult.Failed; }
});
TaskManager.isAvailableAsync()
  .then((var_) => (var_ ? BackgroundTask.registerTaskAsync(GOREV, { minimumInterval: 12 * 60 }) : undefined))
  .catch(() => { /* Expo Go'da ve kısıtlanmış telefonda yok; uygulama açılınca yine yenilenir */ });
