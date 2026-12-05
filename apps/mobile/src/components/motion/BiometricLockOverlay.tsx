import { Button, Card, Chip, Surface } from 'heroui-native';
import { Lock, ScanFace, ShieldCheck } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import { SpecularHighlight } from '@/components/motion/MotionPrimitives';
import { ZText } from '@/components/ui/ZText';
import { useDemoWorkspaceStore } from '@/features/groups/store/useDemoWorkspaceStore';
import { verifyBiometricHardware } from '@/lib/biometrics';
import { triggerSuccessHaptic, triggerWarningHaptic } from '@/lib/haptics';

/**
 * Full-screen OLED Biometric / Face ID Lock Shield.
 * Opt-in from Profil -> Güvenlik, only locks after >= 15s genuine backgrounding,
 * ignores Face ID prompt inactive transitions, and provides a safe preview fallback.
 */
export function BiometricLockOverlay() {
  const biometricLockEnabled = useDemoWorkspaceStore((s) => s.biometricLockEnabled);
  const biometricLocked = useDemoWorkspaceStore((s) => s.biometricLocked);
  const setBiometricLocked = useDemoWorkspaceStore((s) => s.setBiometricLocked);
  const currentUser = useDemoWorkspaceStore((s) => s.currentUser);
  const showToast = useDemoWorkspaceStore((s) => s.showToast);

  const [unlocking, setUnlocking] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const backgroundedAtRef = useRef<number | null>(null);
  const isAuthenticatingRef = useRef(false);
  const justUnlockedUntilRef = useRef(0);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background') {
        backgroundedAtRef.current = Date.now();
        return;
      }
      if (nextState === 'active') {
        const bgAt = backgroundedAtRef.current;
        backgroundedAtRef.current = null;
        if (
          biometricLockEnabled &&
          !isAuthenticatingRef.current &&
          Date.now() > justUnlockedUntilRef.current &&
          bgAt !== null &&
          Date.now() - bgAt >= 15_000
        ) {
          setAuthError(null);
          setBiometricLocked(true);
        }
      }
    });
    return () => sub.remove();
  }, [biometricLockEnabled, setBiometricLocked]);

  if (!biometricLocked) return null;

  const handleUnlock = async () => {
    setUnlocking(true);
    setAuthError(null);
    isAuthenticatingRef.current = true;
    try {
      const result = await verifyBiometricHardware();
      if (result.authenticated) {
        justUnlockedUntilRef.current = Date.now() + 2500;
        triggerSuccessHaptic();
        setAuthError(null);
        setBiometricLocked(false);
        showToast('Biyometrik kilit açıldı', 'success');
      } else {
        triggerWarningHaptic();
        setAuthError(result.message);
        showToast(result.message, 'warning');
      }
    } finally {
      isAuthenticatingRef.current = false;
      setUnlocking(false);
    }
  };

  const handlePreviewUnlock = () => {
    justUnlockedUntilRef.current = Date.now() + 2500;
    triggerSuccessHaptic();
    setAuthError(null);
    setBiometricLocked(false);
    showToast('Önizleme kilidi açıldı', 'info');
  };

  return (
    <View
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        zIndex: 999,
        backgroundColor: 'rgba(3, 5, 8, 0.96)',
        justifyContent: 'center',
        paddingHorizontal: 22,
      }}
    >
      <Card className="bg-surface border border-primary/40 rounded-4xl overflow-hidden relative">
        <SpecularHighlight tintColor="rgba(16, 185, 129, 0.48)" />
        <Card.Body className="p-6 items-center gap-4">
          <View
            style={{
              width: 78,
              height: 78,
              borderRadius: 28,
              backgroundColor: 'rgba(16, 185, 129, 0.14)',
              borderWidth: 1.5,
              borderColor: 'rgba(52, 211, 153, 0.45)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ScanFace size={38} color="#10B981" />
          </View>

          <Chip variant="soft" color="accent" size="sm">
            <ShieldCheck size={12} color="#10B981" />
            <Chip.Label>Zelro Biyometrik Kasa Koruması</Chip.Label>
          </Chip>

          <View className="items-center gap-1.5">
            <ZText weight="extrabold" className="text-xl text-foreground text-center">
              Cüzdanın Kilitli
            </ZText>
            <ZText weight="medium" className="text-xs text-muted text-center leading-4">
              {currentUser.firstName} {currentUser.lastName} ({currentUser.publicId}) hesap bakiyeleri ve izole gruplar korumada.
            </ZText>
          </View>

          <Surface
            variant="secondary"
            className="w-full rounded-2xl p-3 flex-row items-center gap-2.5 border border-border"
          >
            <Lock size={14} color={authError ? '#FB7185' : '#34D399'} />
            <ZText
              weight="medium"
              className={`text-[11px] flex-1 ${authError ? 'text-danger' : 'text-muted'}`}
            >
              {authError
                ? authError
                : Platform.OS === 'web'
                  ? 'Web önizlemede Face ID / parmak izi simülasyonu tek dokunuşla açılır.'
                  : 'Devam etmek için cihaz Face ID veya parmak izi sensörünü doğrula.'}
            </ZText>
          </Surface>

          <View className="w-full gap-2">
            <Button
              variant="primary"
              isDisabled={unlocking}
              onPress={() => void handleUnlock()}
            >
              <ScanFace size={16} color="#03150E" />
              <Button.Label>
                {unlocking ? 'Doğrulanıyor...' : 'Face ID / Biyometrik ile Aç'}
              </Button.Label>
            </Button>

            {authError ? (
              <Button variant="ghost" size="sm" onPress={handlePreviewUnlock}>
                <Button.Label>Önizleme ile Devam Et</Button.Label>
              </Button>
            ) : null}
          </View>
        </Card.Body>
      </Card>
    </View>
  );
}
