import { requireOptionalNativeModule } from 'expo';

/** Expo Go'da bulunmadığı için isteğe bağlı yüklenir */
export default requireOptionalNativeModule<{ guncelle(takvimJson: string): void }>('VakitWidget');
