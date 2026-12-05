import { inviteCodeSchema } from '@zelro/shared';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { Button, Chip, CloseButton, InputGroup } from 'heroui-native';
import { Camera, QrCode, ScanLine } from 'lucide-react-native';
import React, { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useUniwind } from 'uniwind';
import { AnimatedSheet } from '@/components/motion/MotionPrimitives';
import { ZText } from '@/components/ui/ZText';
import { useDemoWorkspaceStore } from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/lib/haptics';

type JoinMode = 'manual' | 'scan';

export function JoinGroupSheet() {
  const { theme } = useUniwind();
  const isLight = theme === 'light';

  const { activeSheet, closeSheet, groups, knownUsers, currentUserId, friendRelations, showToast } =
    useDemoWorkspaceStore();
  const isOpen = activeSheet?.type === 'join-group';
  const [mode, setMode] = useState<JoinMode>('manual');
  const [code, setCode] = useState('');
  const [scannedOnce, setScannedOnce] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const firstGroup = groups[0];
  const firstFriend = knownUsers.find(
    (u) => u.userId !== currentUserId && friendRelations[u.userId] === 'accepted',
  );

  if (!isOpen) return null;

  const normalized = code.trim().toUpperCase();
  const valid = inviteCodeSchema.safeParse(normalized).success;

  const handleJoin = () => {
    if (!valid) return;
    triggerLightHaptic();
    closeSheet();
    router.push({
      pathname: '/invite/[code]',
      params: { code: normalized, source: 'code' },
    });
  };

  const handleDecodedPayload = (rawPayload: string) => {
    const clean = rawPayload.trim();
    if (!clean) return;

    // Group invite link or ZLR-XXXXXX code
    const inviteMatch = clean.toUpperCase().match(/ZLR-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}/);
    if (inviteMatch) {
      triggerSuccessHaptic();
      setCode(inviteMatch[0]);
      closeSheet();
      router.push({
        pathname: '/invite/[code]',
        params: { code: inviteMatch[0], source: 'qr' },
      });
      return;
    }

    // Profile QR payload e.g. zelro://user/ZLR#2950?u=canyilmaz
    const userTagMatch = clean.toUpperCase().match(/ZLR#\d{4}/);
    if (userTagMatch) {
      const matched = knownUsers.find(
        (u) => u.publicId.toUpperCase() === userTagMatch[0],
      );
      triggerSuccessHaptic();
      closeSheet();
      if (matched) {
        showToast(`${matched.firstName} ${matched.lastName} QR ile bulundu`, 'success');
        router.push({
          pathname: '/user/[id]',
          params: { id: matched.userId },
        });
      } else {
        showToast(`Kullanıcı QR algılandı: ${userTagMatch[0]}`, 'info');
      }
    }
  };

  return (
    <AnimatedSheet visible={isOpen} onClose={closeSheet}>
      {/* Compact Minimalist Header */}
      <View className="flex-row items-center justify-between" style={{ minHeight: 36 }}>
        <View>
          <ZText weight="extrabold" className="text-base text-foreground tracking-tight">
            Davet Koduyla Katıl
          </ZText>
          <ZText weight="medium" className="text-xs text-muted">
            ZLR-XXXXXX gir veya kamerayla QR okut
          </ZText>
        </View>
        <CloseButton onPress={closeSheet} />
      </View>

      {/* Segmented Mode Switch: Manuel Kod | QR Okut */}
      <View className="flex-row gap-1.5 rounded-full bg-surface-secondary border border-border p-1">
        {(
          [
            { id: 'manual', label: 'Manuel Kod' },
            { id: 'scan', label: 'QR Okut' },
          ] as const
        ).map((item) => {
          const active = mode === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => {
                triggerLightHaptic();
                setScannedOnce(false);
                setMode(item.id);
              }}
              className="flex-1 py-1.5 rounded-full items-center"
              style={{
                backgroundColor: active ? '#10B981' : 'transparent',
              }}
            >
              <ZText
                weight="bold"
                style={{
                  fontSize: 12,
                  color: active ? '#03150E' : isLight ? '#475569' : '#94A3B8',
                }}
              >
                {item.label}
              </ZText>
            </Pressable>
          );
        })}
      </View>

      {mode === 'manual' ? (
        <>
          <InputGroup>
            <InputGroup.Prefix isDecorative>
              <QrCode size={15} color="#10B981" />
            </InputGroup.Prefix>
            <InputGroup.Input
              value={code}
              onChangeText={(val) => setCode(val.toUpperCase())}
              autoCapitalize="characters"
              placeholder="ZLR-XXXXXX"
              className="font-bold tracking-widest"
            />
          </InputGroup>

          <ZText weight="medium" className="text-xs text-center text-muted">
            {valid
              ? 'Kod biçimi doğrulandı. Grup önizlemesine geçebilirsin.'
              : 'Örnek biçim: ZLR-XXXXXX (0, O, 1, I karakterleri kullanılmaz)'}
          </ZText>

          <Button variant="primary" size="md" isDisabled={!valid} onPress={handleJoin}>
            <Button.Label>Grubu Kontrol Et</Button.Label>
          </Button>
        </>
      ) : (
        <View className="gap-3">
          {Platform.OS !== 'web' ? (
            !permission?.granted ? (
              <View className="rounded-3xl bg-surface-secondary border border-border p-5 items-center gap-3">
                <Camera size={28} color="#10B981" />
                <ZText weight="semibold" className="text-xs text-foreground text-center">
                  Grup veya profil QR kodlarını taramak için kamera izni gerekiyor.
                </ZText>
                <Button variant="primary" size="sm" onPress={() => void requestPermission()}>
                  <Button.Label>Kameraya İzin Ver</Button.Label>
                </Button>
              </View>
            ) : (
              <View
                className="h-[220px] rounded-3xl overflow-hidden relative"
                style={{
                  borderWidth: 1,
                  borderColor: 'rgba(16, 185, 129, 0.50)',
                }}
              >
                <CameraView
                  style={{ flex: 1 }}
                  facing="back"
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  onBarcodeScanned={(res) => {
                    if (scannedOnce || !res?.data) return;
                    setScannedOnce(true);
                    handleDecodedPayload(res.data);
                  }}
                />
              </View>
            )
          ) : (
            <View
              className="rounded-3xl bg-[#070B11] p-5 items-center justify-center gap-3 relative overflow-hidden"
              style={{
                borderWidth: 1,
                borderColor: 'rgba(16, 185, 129, 0.42)',
              }}
            >
              <View
                className="w-[156px] h-[156px] rounded-2xl items-center justify-center relative"
                style={{
                  borderWidth: 1.5,
                  borderStyle: 'dashed',
                  borderColor: 'rgba(52, 211, 153, 0.55)',
                }}
              >
                <ScanLine size={40} color="#10B981" />
                <ZText weight="semibold" className="text-[11px] text-primary mt-2">
                  QR Kamerası Hazır
                </ZText>
              </View>
              <ZText weight="medium" className="text-[11px] text-muted text-center">
                Gerçek cihazda arka kamera QR okur · Web önizlemede hızlı test seç:
              </ZText>
              <View className="flex-row flex-wrap justify-center gap-2">
                {firstGroup ? (
                  <Chip
                    variant="soft"
                    color="success"
                    size="sm"
                    onPress={() => handleDecodedPayload(`https://zelro.app/invite/${firstGroup.inviteCode}`)}
                  >
                    <Chip.Label>{firstGroup.name} QR</Chip.Label>
                  </Chip>
                ) : null}
                {firstFriend ? (
                  <Chip
                    variant="soft"
                    color="accent"
                    size="sm"
                    onPress={() => handleDecodedPayload(`zelro://user/${firstFriend.publicId}?u=${firstFriend.username}`)}
                  >
                    <Chip.Label>{`${firstFriend.firstName} ${firstFriend.lastName}`.trim()} QR</Chip.Label>
                  </Chip>
                ) : null}
                {!firstGroup && !firstFriend ? (
                  <ZText weight="medium" className="text-[11px] text-muted text-center">
                    Grup veya arkadaş eklediğinde QR test çipleri burada görünür.
                  </ZText>
                ) : null}
              </View>
            </View>
          )}
        </View>
      )}
    </AnimatedSheet>
  );
}
