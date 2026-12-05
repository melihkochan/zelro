import { Platform } from 'react-native';

export interface BiometricCheckResult {
  supported: boolean;
  authenticated: boolean;
  message: string;
}

/**
 * Checks biometric hardware & prompts FaceID/Fingerprint on native development builds.
 */
export async function verifyBiometricHardware(): Promise<BiometricCheckResult> {
  if (Platform.OS === 'web') {
    return {
      supported: false,
      authenticated: true,
      message: 'Web önizlemede Face ID simüle ediliyor (mobilde gerçek sensör çalışır)',
    };
  }

  try {
    const LocalAuth = await import('expo-local-authentication');
    const hasHardware = await LocalAuth.hasHardwareAsync();
    const isEnrolled = await LocalAuth.isEnrolledAsync();

    if (!hasHardware || !isEnrolled) {
      return {
        supported: false,
        authenticated: false,
        message: 'Cihazda kayıtlı Face ID veya parmak izi bulunamadı.',
      };
    }

    const res = await LocalAuth.authenticateAsync({
      promptMessage: 'Zelro biyometrik kilidini doğrula',
      cancelLabel: 'Vazgeç',
      fallbackLabel: 'Parola Kullan',
      disableDeviceFallback: false,
    });

    if (res.success) {
      return {
        supported: true,
        authenticated: true,
        message: 'Face ID / biyometrik doğrulama aktif edildi',
      };
    }

    const errCode = 'error' in res ? String(res.error ?? '') : '';
    let message = 'Biyometrik doğrulama tamamlanamadı, tekrar dene veya önizleme ile aç.';
    if (errCode === 'user_cancel' || errCode === 'system_cancel') {
      message = 'Doğrulama iptal edildi';
    } else if (errCode === 'not_available' || errCode === 'missing_usage_description') {
      message = 'Bu sürümde biyometrik sensör kısıtlı — önizleme kilidini açabilirsin.';
    }

    return {
      supported: true,
      authenticated: false,
      message,
    };
  } catch {
    return {
      supported: false,
      authenticated: false,
      message: 'Bu sürümde biyometrik modül kullanılamıyor — önizleme ile devam edebilirsin.',
    };
  }
}
