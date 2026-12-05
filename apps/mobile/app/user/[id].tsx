import { formatMinorUnits } from '@zelro/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, Chip, ListGroup, Separator } from 'heroui-native';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  FolderPlus,
  MapPin,
  Receipt,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { useUniwind } from 'uniwind';
import { MemberAvatarCircle } from '@/components/motion/AnimatedAvatarGroup';
import { LivePulseDot, SpecularHighlight } from '@/components/motion/MotionPrimitives';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { CurrencyText } from '@/components/ui/CurrencyText';
import { MerchantIcon } from '@/components/ui/MerchantIcon';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { ZText } from '@/components/ui/ZText';
import {
  computeRelationshipStats,
  useDemoWorkspaceStore,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { copyToClipboard } from '@/lib/clipboard';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/lib/haptics';

export default function UserRelationshipProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useUniwind();
  const isLight = theme === 'light';

  const {
    currentUserId,
    knownUsers,
    groups,
    friendRelations,
    friendLocations,
    myLocationShareMode,
    sendFriendRequest,
    respondFriendRequest,
    inviteFriendToGroup,
    openSheet,
    showToast,
  } = useDemoWorkspaceStore();

  const person =
    knownUsers.find((u) => u.userId === id) ??
    groups.flatMap((g) => g.members).find((m) => m.userId === id);

  if (!person) {
    return (
      <ScreenContainer className="justify-center items-center gap-4">
        <ZText weight="bold" className="text-base text-foreground">
          Kullanıcı profili bulunamadı.
        </ZText>
        <Button variant="secondary" onPress={() => router.back()}>
          <Button.Label>Geri Dön</Button.Label>
        </Button>
      </ScreenContainer>
    );
  }

  const isMe = person.userId === currentUserId;
  const relation = friendRelations[person.userId] ?? 'none';
  const liveLocation =
    myLocationShareMode !== 'ghost' && relation === 'accepted'
      ? friendLocations.find((l) => l.userId === person.userId)
      : undefined;

  const {
    sharedGroups,
    sharedGroupCount,
    sharedExpenses,
    sharedExpenseCount,
    sharedSpendTotalMinor,
    netWithTargetMinor,
  } = computeRelationshipStats(groups, currentUserId, person.userId);

  const invitableGroup = groups.find(
    (g) => !g.members.some((m) => m.userId === person.userId),
  );

  return (
    <ScreenContainer scrollable>
      {/* Top Bar */}
      <View className="flex-row items-center justify-between pt-1">
        <Button variant="ghost" size="sm" onPress={() => router.back()}>
          <ArrowLeft size={16} color="#8B93A7" />
          <Button.Label>Geri</Button.Label>
        </Button>

        <SpringPressable
          onPress={() => {
            triggerLightHaptic();
            void copyToClipboard(person.publicId);
            showToast(`Zelro ID kopyalandı: ${person.publicId}`, 'info');
          }}
          className="h-8 flex-row items-center gap-1.5 rounded-full bg-surface-secondary border border-border px-3"
        >
          <ZText weight="bold" tabular className="text-[11px] text-foreground tracking-wider">
            {person.publicId}
          </ZText>
          <Copy size={11} color="#10B981" />
        </SpringPressable>
      </View>

      {/* Hero Person Identity Card */}
      <View className="rounded-4xl overflow-hidden border border-border-secondary relative">
        <SpecularHighlight tintColor="rgba(52, 211, 153, 0.45)" />
        <LinearGradient
          colors={isLight ? ['#ECFDF5', '#FFFFFF'] : ['#0B2620', '#0D1017', '#0C0E14']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ padding: 22, alignItems: 'center', gap: 12 }}
        >
          <View style={{ position: 'relative' }}>
            <MemberAvatarCircle
              member={person}
              size={76}
              ringColor={isLight ? '#ECFDF5' : '#0B241C'}
            />
            <View
              style={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                width: 24,
                height: 24,
                borderRadius: 999,
                backgroundColor: '#10B981',
                borderWidth: 2.5,
                borderColor: isLight ? '#FFFFFF' : '#0B241C',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShieldCheck size={13} color="#03150E" />
            </View>
          </View>

          <View className="items-center gap-1">
            <ZText weight="extrabold" className="text-xl text-foreground">
              {person.firstName} {person.lastName}
            </ZText>
            <ZText weight="medium" className="text-xs text-muted">
              @{person.username} · {person.publicId}
            </ZText>
          </View>

          {liveLocation ? (
            <SpringPressable
              onPress={() => router.push('/(tabs)/explore')}
              className="flex-row items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1"
            >
              <LivePulseDot size={5} color="#34D399" />
              <MapPin size={12} color="#34D399" />
              <ZText weight="bold" className="text-[11px] text-primary">
                {liveLocation.placeLabel} · {liveLocation.updatedLabel}
              </ZText>
            </SpringPressable>
          ) : null}

          {/* Action / Friendship Controls */}
          {!isMe ? (
            <View className="flex-row items-center gap-2 pt-1 flex-wrap justify-center">
              {relation === 'accepted' ? (
                <>
                  <Chip variant="soft" color="success" size="md" className="self-center">
                    <Check size={12} color="#10B981" />
                    <Chip.Label>Arkadaşsınız</Chip.Label>
                  </Chip>
                  {invitableGroup ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onPress={() => {
                        inviteFriendToGroup(invitableGroup.id, person.userId);
                        triggerSuccessHaptic();
                        showToast(
                          `${person.firstName}, ${invitableGroup.name} grubuna eklendi`,
                          'success',
                        );
                      }}
                    >
                      <FolderPlus size={14} color="#10B981" />
                      <Button.Label>{invitableGroup.name} Gruba Davet</Button.Label>
                    </Button>
                  ) : null}
                  <Button
                    variant="primary"
                    size="sm"
                    onPress={() =>
                      openSheet({
                        type: 'add-expense',
                        defaultGroupId: sharedGroups[0]?.id,
                      })
                    }
                  >
                    <Receipt size={14} color="#03150E" />
                    <Button.Label>Harcama Gir</Button.Label>
                  </Button>
                </>
              ) : relation === 'incoming_pending' ? (
                <>
                  <Button
                    variant="primary"
                    size="sm"
                    onPress={() => {
                      respondFriendRequest(person.userId, true);
                      triggerSuccessHaptic();
                      showToast(`${person.firstName} artık arkadaşın!`, 'success');
                    }}
                  >
                    <Check size={14} color="#03150E" />
                    <Button.Label>İsteği Onayla</Button.Label>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => {
                      respondFriendRequest(person.userId, false);
                      showToast('İstek reddedildi', 'info');
                    }}
                  >
                    <X size={14} color="#FB7185" />
                    <Button.Label>Reddet</Button.Label>
                  </Button>
                </>
              ) : relation === 'outgoing_pending' ? (
                <Chip variant="soft" color="warning" size="md" className="self-center">
                  <Chip.Label>Arkadaşlık İsteği Gönderildi</Chip.Label>
                </Chip>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  onPress={() => {
                    sendFriendRequest(person.userId);
                    triggerSuccessHaptic();
                    showToast(`${person.firstName} kişisine arkadaşlık isteği atıldı`, 'success');
                  }}
                >
                  <UserPlus size={14} color="#03150E" />
                  <Button.Label>Arkadaşlık İsteği Gönder</Button.Label>
                </Button>
              )}
            </View>
          ) : null}
        </LinearGradient>
      </View>

      {/* Shared Relationship Metrics */}
      {!isMe ? (
        <>
          <View className="rounded-3xl bg-surface border border-border py-4 px-2 flex-row items-center">
            <View className="flex-1 items-center gap-0.5">
              <ZText weight="extrabold" tabular className="text-lg text-foreground">
                {sharedGroupCount}
              </ZText>
              <ZText weight="medium" className="text-[11px] text-muted">
                Ortak Grup
              </ZText>
            </View>

            <Separator orientation="vertical" className="h-8" />

            <View className="flex-1 items-center gap-0.5">
              <ZText weight="extrabold" tabular className="text-lg text-foreground">
                {sharedExpenseCount}
              </ZText>
              <ZText weight="medium" className="text-[11px] text-muted">
                Ortak İşlem
              </ZText>
            </View>

            <Separator orientation="vertical" className="h-8" />

            <View className="flex-1 items-center gap-0.5">
              <ZText weight="extrabold" tabular className="text-base text-primary">
                {formatMinorUnits(sharedSpendTotalMinor, 'TRY', 'tr-TR')}
              </ZText>
              <ZText weight="medium" className="text-[11px] text-muted">
                Ortak Hacim
              </ZText>
            </View>
          </View>

          {/* Net Consolidated Balance Between You & This Person */}
          <Card className="bg-surface border border-border rounded-3xl p-4 flex-row items-center justify-between">
            <View className="flex-1 pr-2">
              <ZText weight="bold" className="text-sm text-foreground">
                Aranızdaki Net Denge
              </ZText>
              <ZText weight="medium" className="text-xs text-muted mt-0.5">
                {netWithTargetMinor > 0
                  ? `${person.firstName} tüm ortak gruplarda sana borçlu`
                  : netWithTargetMinor < 0
                    ? `${person.firstName} kişisine ödemen gereken net tutar`
                    : 'Tüm ortak gruplarda hesaplarınız denk'}
              </ZText>
            </View>

            {netWithTargetMinor === 0 ? (
              <CheckCircle2 size={22} color="#10B981" />
            ) : (
              <CurrencyText
                amountMinor={netWithTargetMinor}
                currency="TRY"
                showSign
                weight="extrabold"
                className={`text-lg ${
                  netWithTargetMinor > 0 ? 'text-primary' : 'text-danger'
                }`}
              />
            )}
          </Card>

          {/* Shared Groups (Strictly Mutually Shared) */}
          <View className="gap-2">
            <ZText weight="bold" className="text-xs uppercase tracking-wider text-muted px-1">
              ORTAK GRUPLAR ({sharedGroupCount})
            </ZText>
            {sharedGroups.length === 0 ? (
              <Card className="bg-surface border border-border rounded-3xl p-5 items-center">
                <ZText weight="medium" className="text-xs text-muted">
                  Henüz ortak bir grubunuz bulunmuyor.
                </ZText>
              </Card>
            ) : (
              <ListGroup className="rounded-3xl bg-surface border border-border overflow-hidden">
                {sharedGroups.map((g, idx) => (
                  <React.Fragment key={g.id}>
                    {idx > 0 ? <Separator className="mx-4" /> : null}
                    <ListGroup.Item
                      onPress={() =>
                        router.push({ pathname: '/group/[id]', params: { id: g.id } })
                      }
                    >
                      <ListGroup.ItemContent>
                        <ListGroup.ItemTitle
                          style={{ fontFamily: 'PlusJakartaSans_700Bold' }}
                          className="text-sm text-foreground"
                        >
                          {g.name}
                        </ListGroup.ItemTitle>
                        <ListGroup.ItemDescription
                          style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                          className="text-xs text-muted"
                        >
                          {g.members.length} üye · {g.expenses.length} harcama
                        </ListGroup.ItemDescription>
                      </ListGroup.ItemContent>
                      <ListGroup.ItemSuffix />
                    </ListGroup.Item>
                  </React.Fragment>
                ))}
              </ListGroup>
            )}
          </View>

          {/* Shared Transactions (Strictly Mutual) */}
          <View className="gap-2">
            <ZText weight="bold" className="text-xs uppercase tracking-wider text-muted px-1">
              ORTAK İŞLEM GEÇMİŞİ ({sharedExpenseCount})
            </ZText>
            {sharedExpenses.length === 0 ? (
              <Card className="bg-surface border border-border rounded-3xl p-5 items-center">
                <ZText weight="medium" className="text-xs text-muted">
                  Henüz ortak bir işlem kaydı yok.
                </ZText>
              </Card>
            ) : (
              <ListGroup className="rounded-3xl bg-surface border border-border overflow-hidden">
                {sharedExpenses.map(({ expense, group }, idx) => (
                  <React.Fragment key={expense.id}>
                    {idx > 0 ? <Separator className="mx-4" /> : null}
                    <ListGroup.Item
                      onPress={() =>
                        router.push({
                          pathname: '/group/[id]',
                          params: { id: group.id },
                        })
                      }
                    >
                      <ListGroup.ItemPrefix>
                        <MerchantIcon
                          merchantKey={expense.merchantKey ?? expense.categoryName}
                          size={38}
                        />
                      </ListGroup.ItemPrefix>
                      <ListGroup.ItemContent>
                        <ListGroup.ItemTitle
                          style={{ fontFamily: 'PlusJakartaSans_700Bold' }}
                          className="text-sm text-foreground"
                        >
                          {expense.title}
                        </ListGroup.ItemTitle>
                        <ListGroup.ItemDescription
                          style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                          className="text-xs text-muted"
                        >
                          {group.name} · {expense.occurredAt}
                        </ListGroup.ItemDescription>
                      </ListGroup.ItemContent>
                      <ListGroup.ItemSuffix>
                        <CurrencyText
                          amountMinor={expense.amountMinor}
                          currency={expense.currency}
                          weight="extrabold"
                          className="text-sm text-foreground"
                        />
                      </ListGroup.ItemSuffix>
                    </ListGroup.Item>
                  </React.Fragment>
                ))}
              </ListGroup>
            )}
          </View>
        </>
      ) : null}
    </ScreenContainer>
  );
}
