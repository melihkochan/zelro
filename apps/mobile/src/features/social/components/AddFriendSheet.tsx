import {
  Button,
  Chip,
  CloseButton,
  InputGroup,
  ListGroup,
  Separator,
} from 'heroui-native';
import { Copy, QrCode, UserPlus } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { useUniwind } from 'uniwind';
import { MemberAvatarCircle } from '@/components/motion/AnimatedAvatarGroup';
import { AnimatedSheet } from '@/components/motion/MotionPrimitives';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { ZText } from '@/components/ui/ZText';
import { useDemoWorkspaceStore } from '@/features/groups/store/useDemoWorkspaceStore';
import { copyToClipboard } from '@/lib/clipboard';
import {
  triggerLightHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from '@/lib/haptics';

export function AddFriendSheet() {
  const { theme } = useUniwind();
  const isLight = theme === 'light';

  const {
    activeSheet,
    closeSheet,
    currentUser,
    currentUserId,
    knownUsers,
    friendRelations,
    sendFriendRequestByIdentifier,
    showToast,
  } = useDemoWorkspaceStore();

  const isOpen = activeSheet?.type === 'add-friend';
  const [identifier, setIdentifier] = useState('');

  if (!isOpen) return null;

  const suggestions = knownUsers.filter(
    (u) =>
      u.userId !== currentUserId &&
      friendRelations[u.userId] !== 'accepted' &&
      friendRelations[u.userId] !== 'outgoing_pending',
  );

  const handleSubmit = (override?: string) => {
    const query = (override ?? identifier).trim();
    if (!query) return;

    const res = sendFriendRequestByIdentifier(query, { instantConnect: true });
    if (!res.ok) {
      triggerWarningHaptic();
      showToast(res.error ?? 'Kişi bulunamadı', 'warning');
      return;
    }

    triggerSuccessHaptic();
    const displayName = [res.user?.firstName, res.user?.lastName].filter(Boolean).join(' ') || 'Arkadaş';
    showToast(
      `${displayName} (${res.user?.publicId ?? ''}) arkadaşlarına eklendi`,
      'success',
    );
    setIdentifier('');
    closeSheet();
  };

  return (
    <AnimatedSheet
      visible={isOpen}
      onClose={closeSheet}
      specularColor="rgba(251, 191, 36, 0.38)"
    >
      {/* Compact Minimalist Header */}
      <View className="flex-row items-center justify-between" style={{ minHeight: 36 }}>
        <View>
          <ZText weight="extrabold" className="text-base text-foreground tracking-tight">
            Arkadaş Ekle
          </ZText>
          <ZText weight="medium" className="text-xs text-muted">
            Ad soyad, @kullanıcı adı veya Zelro ID ile hemen arkadaş ekle
          </ZText>
        </View>
        <CloseButton onPress={closeSheet} />
      </View>

      {/* Compact Copyable Zelro ID Bar */}
      <SpringPressable
        onPress={() => {
          triggerLightHaptic();
          void copyToClipboard(currentUser.publicId);
          showToast(`Senin Zelro ID kodun: ${currentUser.publicId}`, 'info');
        }}
        className="flex-row items-center justify-between rounded-2xl bg-surface-secondary border border-border px-3.5 py-2.5"
      >
        <View className="flex-row items-center gap-2.5">
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 11,
              backgroundColor: 'rgba(16, 185, 129, 0.14)',
              borderWidth: 1,
              borderColor: 'rgba(52, 211, 153, 0.28)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <QrCode size={16} color="#10B981" />
          </View>
          <View>
            <ZText weight="medium" className="text-[10px] text-muted">
              SENİN ZELRO ID KODUN
            </ZText>
            <ZText weight="extrabold" tabular className="text-sm text-foreground tracking-wider">
              {currentUser.publicId}
            </ZText>
          </View>
        </View>
        <View className="flex-row items-center gap-1 rounded-full bg-surface border border-border px-2.5 py-1">
          <Copy size={11} color="#10B981" />
          <ZText
            weight="bold"
            style={{ fontSize: 11, color: isLight ? '#047857' : '#34D399' }}
          >
            Kopyala
          </ZText>
        </View>
      </SpringPressable>

      {/* HeroUI Search InputGroup */}
      <InputGroup>
        <InputGroup.Prefix isDecorative>
          <UserPlus size={15} color="#10B981" />
        </InputGroup.Prefix>
        <InputGroup.Input
          value={identifier}
          onChangeText={setIdentifier}
          placeholder="Ad Soyad, @kullanıcı veya ZLR# (Örn: Emirhan Koçhan)"
          autoCapitalize="words"
        />
      </InputGroup>

      {/* Unified Suggestions ListGroup */}
      {suggestions.length > 0 ? (
        <View className="gap-1.5">
          <ZText weight="bold" className="text-[11px] uppercase tracking-wider text-muted">
            HIZLI ÖNERİLER
          </ZText>
          <ListGroup
            variant="secondary"
            className="rounded-2xl bg-surface-secondary border border-border overflow-hidden"
          >
            {suggestions.slice(0, 3).map((person, idx) => (
              <React.Fragment key={person.userId}>
                {idx > 0 ? <Separator className="mx-3.5" /> : null}
                <ListGroup.Item onPress={() => handleSubmit(person.publicId)}>
                  <ListGroup.ItemPrefix>
                    <MemberAvatarCircle member={person} size="sm" />
                  </ListGroup.ItemPrefix>
                  <ListGroup.ItemContent>
                    <ListGroup.ItemTitle
                      style={{ fontFamily: 'PlusJakartaSans_700Bold' }}
                      className="text-xs text-foreground"
                    >
                      {person.firstName} {person.lastName}
                    </ListGroup.ItemTitle>
                    <ListGroup.ItemDescription
                      style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                      className="text-[11px] text-muted"
                    >
                      {person.publicId} · @{person.username}
                    </ListGroup.ItemDescription>
                  </ListGroup.ItemContent>
                  <ListGroup.ItemSuffix>
                    <Chip variant="soft" color="accent" size="sm" className="self-center">
                      <Chip.Label>İstek At</Chip.Label>
                    </Chip>
                  </ListGroup.ItemSuffix>
                </ListGroup.Item>
              </React.Fragment>
            ))}
          </ListGroup>
        </View>
      ) : null}

      <Button
        variant="primary"
        size="md"
        isDisabled={identifier.trim().length < 2}
        onPress={() => handleSubmit()}
      >
        <UserPlus size={16} color="#03150E" />
        <Button.Label>Arkadaş Olarak Ekle</Button.Label>
      </Button>
    </AnimatedSheet>
  );
}
