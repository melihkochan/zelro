import {
  LOCATION_SHARE_MODES,
  PLAN_LIMITS,
  type LocationShareMode,
} from '@zelro/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  Accordion,
  Button,
  Chip,
  ListGroup,
  Separator,
  Spinner,
  Switch,
} from 'heroui-native';
import {
  ArrowLeft,
  Activity,
  Bell,
  Camera,
  Check,
  ChevronRight,
  Coins,
  Copy,
  Crown,
  EyeOff,
  Infinity as InfinityIcon,
  KeyRound,
  LayoutGrid,
  Moon,
  Plane,
  QrCode,
  Radio,
  RotateCcw,
  ScanFace,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  Terminal,
  UserPlus,
  X,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUniwind } from 'uniwind';
import { AnimatedQrCode } from '@/components/motion/AnimatedQrCode';
import { BeuiLoader } from '@/components/motion/BeuiLoader';
import { MorphingModal } from '@/components/motion/MorphingModal';
import { DigitSwap } from '@/components/motion/NumberAnimations';
import { ThemeToggle, useThemeToggle } from '@/components/motion/ThemeToggle';
import { MemberAvatarCircle } from '@/components/motion/AnimatedAvatarGroup';
import { LivePulseDot } from '@/components/motion/MotionPrimitives';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { ZText } from '@/components/ui/ZText';
import { ProfileAuroraBackdrop } from '@/features/profile/components/ProfileAuroraBackdrop';
import { useDemoWorkspaceStore } from '@/features/groups/store/useDemoWorkspaceStore';
import { verifyBiometricHardware } from '@/lib/biometrics';
import { copyToClipboard } from '@/lib/clipboard';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '@/lib/haptics';

const EDGE_API_URL = 'https://zelro-api.melih-kochan.workers.dev/health';

const SHARE_MODE_LABEL: Record<LocationShareMode, string> = {
  ghost: 'Hayalet Modu',
  trip_only: 'Sadece Gezide',
  timed_1h: '1 Saat',
  timed_8h: '8 Saat',
  always: 'Arkadaşlara Açık',
};

export default function ProfileScreen() {
  const { theme } = useUniwind();
  const isDark = theme === 'dark';
  const isLight = !isDark;
  const insets = useSafeAreaInsets();

  const {
    currentUser,
    currentUserId,
    knownUsers,
    friendRelations,
    respondFriendRequest,
    myLocationShareMode,
    setMyLocationShareMode,
    displayCurrency,
    cycleDisplayCurrency,
    groups,
    hideBalances,
    toggleHideBalances,
    biometricLockEnabled,
    toggleBiometricLock,
    setBiometricLocked,
    notificationsEnabled,
    toggleNotifications,
    setPaywallOpen,
    openSheet,
    togglePlanTierForPreview,
    loadShowcaseWorkspace,
    resetWorkspaceData,
    showToast,
  } = useDemoWorkspaceStore();
  const activeTripGroup = groups.find((g) => g.type === 'trip');

  const [pingState, setPingState] = useState<{
    status: 'idle' | 'loading' | 'ok' | 'error';
    latencyMs?: number;
  }>({ status: 'idle' });
  const [vaultView, setVaultView] = useState<'options' | 'qr' | 'key' | 'recovery' | null>(null);
  const [keyRevealed, setKeyRevealed] = useState(false);

  const { setDarkMode } = useThemeToggle({ variant: 'circle-blur', start: 'top-right' });

  const isPro = currentUser.planTier === 'pro';
  const maxFree = PLAN_LIMITS.free.maxActiveGroups ?? 5;
  const totalExpensesCount = groups.reduce((acc, g) => acc + g.expenses.length, 0);

  const acceptedFriends = knownUsers.filter(
    (u) => u.userId !== currentUserId && friendRelations[u.userId] === 'accepted',
  );
  const incomingRequests = knownUsers.filter(
    (u) =>
      u.userId !== currentUserId && friendRelations[u.userId] === 'incoming_pending',
  );
  const outgoingRequests = knownUsers.filter(
    (u) =>
      u.userId !== currentUserId && friendRelations[u.userId] === 'outgoing_pending',
  );

  const toggleTheme = (selectedDark: boolean) => {
    triggerLightHaptic();
    setDarkMode(selectedDark);
  };

  const cycleLocationMode = () => {
    triggerLightHaptic();
    const idx = LOCATION_SHARE_MODES.indexOf(myLocationShareMode);
    const next = LOCATION_SHARE_MODES[(idx + 1) % LOCATION_SHARE_MODES.length]!;
    setMyLocationShareMode(next);
    showToast(`Konum Radar Modu: ${SHARE_MODE_LABEL[next]}`, 'info');
  };

  const checkEdgeHealth = async () => {
    triggerLightHaptic();
    setPingState({ status: 'loading' });
    const started = Date.now();
    try {
      const res = await fetch(EDGE_API_URL);
      const latencyMs = Date.now() - started;
      const json = (await res.json()) as { ok?: boolean };
      if (res.ok && json.ok) {
        triggerSuccessHaptic();
        setPingState({ status: 'ok', latencyMs });
        showToast(`Cloudflare Edge API canlı (${latencyMs} ms)`, 'success');
      } else {
        setPingState({ status: 'error', latencyMs });
      }
    } catch {
      setPingState({ status: 'error' });
    }
  };

  return (
    <View className="flex-1 bg-background relative">
      <ProfileAuroraBackdrop isDark={isDark} />
      <ScrollView
        className="flex-1"
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: insets.top + 10 }}
        contentContainerClassName="px-4 pb-32 gap-4"
        showsVerticalScrollIndicator={false}
      >
        {/* Consumer Screen Title */}
        <View className="flex-row items-center justify-between pt-1">
          <ZText weight="extrabold" className="text-2xl text-foreground tracking-tight">
            Profil
          </ZText>
          <View className="flex-row items-center gap-2">
            <ThemeToggle variant="circle-blur" start="top-right" size={16} />
            <SpringPressable
              onPress={() => openSheet({ type: 'add-friend' })}
              className="h-8 flex-row items-center gap-1.5 rounded-full bg-surface-secondary border border-border px-3"
            >
              <UserPlus size={13} color="#10B981" />
              <ZText weight="bold" className="text-[11px] text-foreground">
                Arkadaş Ekle
              </ZText>
            </SpringPressable>
          </View>
        </View>

        {/* Unboxed Identity Hero floating directly over silky aurora wave */}
        <View className="items-center gap-3.5 pt-2 pb-1">
          {/* Glowing Ring + Avatar */}
          <View
            style={{
              padding: 3,
              borderRadius: 999,
              borderWidth: 2,
              borderColor: isPro
                ? 'rgba(251, 191, 36, 0.72)'
                : 'rgba(16, 185, 129, 0.58)',
              shadowColor: isPro ? '#F59E0B' : '#10B981',
              shadowOpacity: 0.45,
              shadowRadius: 18,
              shadowOffset: { width: 0, height: 0 },
            }}
          >
            <MemberAvatarCircle
              member={{
                firstName: currentUser.firstName,
                lastName: currentUser.lastName,
                avatarColors: ['#10B981', '#0D9488'],
                avatarUrl: currentUser.avatarUrl,
                role: 'member',
              }}
              size={84}
              ringColor={isDark ? '#061A14' : '#E6FAF2'}
            />
          </View>

          {/* User Full Name + Inline Verified Check, Handle, Pills */}
          <View className="items-center gap-1">
            <View className="flex-row items-center gap-1.5">
              <ZText weight="extrabold" className="text-xl text-foreground tracking-tight">
                {currentUser.firstName} {currentUser.lastName}
              </ZText>
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 999,
                  backgroundColor: '#10B981',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ShieldCheck size={12} color="#03150E" strokeWidth={2.7} />
              </View>
            </View>
            <ZText weight="medium" className="text-xs text-muted">
              @{currentUser.username} · {currentUser.email}
            </ZText>

            <View className="flex-row items-center flex-wrap justify-center gap-2 mt-2">
              <SpringPressable
                onPress={() => {
                  triggerLightHaptic();
                  void copyToClipboard(currentUser.publicId);
                  showToast(`Benzersiz Zelro ID kopyalandı: ${currentUser.publicId}`, 'info');
                }}
                className="flex-row items-center gap-1.5 rounded-full border px-3 py-1"
                style={{
                  backgroundColor: isDark
                    ? 'rgba(12, 18, 22, 0.78)'
                    : 'rgba(255, 255, 255, 0.85)',
                  borderColor: isDark
                    ? 'rgba(255, 255, 255, 0.14)'
                    : 'rgba(15, 23, 42, 0.10)',
                }}
              >
                <ZText
                  weight="extrabold"
                  tabular
                  className="text-[11px] text-foreground tracking-wider"
                >
                  {currentUser.publicId}
                </ZText>
                <Copy size={11} color="#10B981" />
              </SpringPressable>

              <SpringPressable
                onPress={() => {
                  triggerLightHaptic();
                  showToast('Profil bilgileri doğrulanmış kimlik ile korunuyor', 'info');
                }}
                className="rounded-full border px-3 py-1"
                style={{
                  backgroundColor: isDark
                    ? 'rgba(12, 18, 22, 0.78)'
                    : 'rgba(255, 255, 255, 0.85)',
                  borderColor: isDark
                    ? 'rgba(255, 255, 255, 0.14)'
                    : 'rgba(15, 23, 42, 0.10)',
                }}
              >
                <ZText weight="semibold" className="text-[11px] text-foreground">
                  Profili Düzenle
                </ZText>
              </SpringPressable>

              <View
                className="flex-row items-center gap-1 rounded-full px-2.5 py-1 border"
                style={{
                  backgroundColor: isPro
                    ? isLight
                      ? 'rgba(245, 158, 11, 0.14)'
                      : 'rgba(251, 191, 36, 0.14)'
                    : isLight
                      ? 'rgba(16, 185, 129, 0.12)'
                      : 'rgba(16, 185, 129, 0.14)',
                  borderColor: isPro
                    ? 'rgba(251, 191, 36, 0.30)'
                    : 'rgba(16, 185, 129, 0.28)',
                }}
              >
                {isPro ? (
                  <InfinityIcon size={12} color={isLight ? '#D97706' : '#FBBF24'} />
                ) : (
                  <Sparkles size={11} color="#10B981" />
                )}
                <ZText
                  weight="bold"
                  style={{
                    fontSize: 11,
                    color: isPro
                      ? isLight
                        ? '#B45309'
                        : '#FDE68A'
                      : isLight
                        ? '#047857'
                        : '#34D399',
                  }}
                >
                  {isPro ? 'Sınırsız' : `${groups.length}/${maxFree} Grup`}
                </ZText>
              </View>
            </View>
          </View>

          {/* Frosted 3-Column Glass Stats Strip */}
          <View
            className="w-full rounded-2xl border py-5 px-2 flex-row items-center mt-2"
            style={{
              backgroundColor: isDark
                ? 'rgba(9, 15, 19, 0.72)'
                : 'rgba(255, 255, 255, 0.85)',
              borderColor: isDark
                ? 'rgba(52, 211, 153, 0.16)'
                : 'rgba(15, 23, 42, 0.08)',
            }}
          >
            <View className="flex-1 items-center gap-1.5">
              <ZText weight="extrabold" tabular className="text-lg text-foreground">
                {groups.length}
              </ZText>
              <ZText weight="medium" className="text-[11px] text-muted">
                Aktif Grup
              </ZText>
            </View>

            <Separator orientation="vertical" className="h-9" />

            <View className="flex-1 items-center gap-1.5">
              <ZText weight="extrabold" tabular className="text-lg text-foreground">
                {acceptedFriends.length}
              </ZText>
              <ZText weight="medium" className="text-[11px] text-muted">
                Arkadaş
              </ZText>
            </View>

            <Separator orientation="vertical" className="h-9" />

            <View className="flex-1 items-center gap-1.5">
              <ZText weight="extrabold" tabular className="text-lg text-primary">
                {totalExpensesCount}
              </ZText>
              <ZText weight="medium" className="text-[11px] text-muted">
                Harcama
              </ZText>
            </View>
          </View>
        </View>

      {/* Friends & Requests Section */}
      <View className="gap-2">
        <View className="flex-row items-center justify-between px-2">
          <ZText weight="bold" className="text-[11px] uppercase tracking-widest text-muted">
            ARKADAŞLAR &amp; İSTEKLER ({acceptedFriends.length})
          </ZText>
          <SpringPressable onPress={() => openSheet({ type: 'add-friend' })}>
            <ZText weight="bold" className="text-xs text-primary">
              + ID ile Ekle
            </ZText>
          </SpringPressable>
        </View>

        <ListGroup className="rounded-3xl bg-surface border border-border overflow-hidden">
          {incomingRequests.map((reqUser) => (
            <React.Fragment key={reqUser.userId}>
              <ListGroup.Item
                onPress={() =>
                  router.push({
                    pathname: '/user/[id]',
                    params: { id: reqUser.userId },
                  })
                }
              >
                <ListGroup.ItemPrefix>
                  <MemberAvatarCircle member={reqUser} size="md" />
                </ListGroup.ItemPrefix>
                <ListGroup.ItemContent>
                  <ListGroup.ItemTitle
                    style={{ fontFamily: 'PlusJakartaSans_700Bold' }}
                    className="text-sm text-foreground"
                  >
                    {reqUser.firstName} {reqUser.lastName}
                  </ListGroup.ItemTitle>
                  <ListGroup.ItemDescription
                    style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                    className="text-xs text-primary"
                  >
                    {reqUser.publicId} · Arkadaşlık isteği gönderdi
                  </ListGroup.ItemDescription>
                </ListGroup.ItemContent>
                <ListGroup.ItemSuffix>
                  <View className="flex-row items-center gap-1.5">
                    <SpringPressable
                      accessibilityLabel="Arkadaşlık İsteğini Onayla"
                      onPress={(e) => {
                        e.stopPropagation?.();
                        respondFriendRequest(reqUser.userId, true);
                        triggerSuccessHaptic();
                        showToast(`${reqUser.firstName} artık arkadaşın!`, 'success');
                      }}
                      className="h-8 w-8 rounded-full bg-accent items-center justify-center"
                    >
                      <Check size={15} color="#03150E" strokeWidth={2.6} />
                    </SpringPressable>
                    <SpringPressable
                      accessibilityLabel="Arkadaşlık İsteğini Reddet"
                      onPress={(e) => {
                        e.stopPropagation?.();
                        respondFriendRequest(reqUser.userId, false);
                        showToast('İstek reddedildi', 'info');
                      }}
                      className="h-8 w-8 rounded-full bg-surface-secondary border border-border items-center justify-center"
                    >
                      <X size={15} color="#FB7185" />
                    </SpringPressable>
                  </View>
                </ListGroup.ItemSuffix>
              </ListGroup.Item>
              <Separator className="mx-4" />
            </React.Fragment>
          ))}

          {acceptedFriends.length === 0 &&
          incomingRequests.length === 0 &&
          outgoingRequests.length === 0 ? (
            <View className="p-4 items-center gap-2.5">
              <ZText weight="bold" className="text-sm text-foreground text-center">
                Henüz arkadaş eklemedin
              </ZText>
              <ZText weight="medium" className="text-xs text-muted text-center leading-4">
                Ad soyad, @kullanıcı adı veya Zelro ID ile arkadaşlarını ekleyip ortak gruplara davet et.
              </ZText>
              <Button
                variant="primary"
                size="sm"
                onPress={() => openSheet({ type: 'add-friend' })}
              >
                <UserPlus size={14} color="#03150E" />
                <Button.Label>Arkadaş Ekle</Button.Label>
              </Button>
            </View>
          ) : (
            <>
              {outgoingRequests.map((reqUser) => (
                <React.Fragment key={reqUser.userId}>
                  <ListGroup.Item
                    onPress={() =>
                      router.push({
                        pathname: '/user/[id]',
                        params: { id: reqUser.userId },
                      })
                    }
                  >
                    <ListGroup.ItemPrefix>
                      <MemberAvatarCircle member={reqUser} size="md" />
                    </ListGroup.ItemPrefix>
                    <ListGroup.ItemContent>
                      <ListGroup.ItemTitle
                        style={{ fontFamily: 'PlusJakartaSans_700Bold' }}
                        className="text-sm text-foreground"
                      >
                        {reqUser.firstName} {reqUser.lastName}
                      </ListGroup.ItemTitle>
                      <ListGroup.ItemDescription
                        style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                        className="text-xs text-muted"
                      >
                        {reqUser.publicId} · İstek gönderildi
                      </ListGroup.ItemDescription>
                    </ListGroup.ItemContent>
                    <ListGroup.ItemSuffix>
                      <SpringPressable
                        onPress={(e) => {
                          e.stopPropagation?.();
                          respondFriendRequest(reqUser.userId, true);
                          triggerSuccessHaptic();
                          showToast(`${reqUser.firstName} artık arkadaşın!`, 'success');
                        }}
                        className="rounded-full bg-accent px-3 py-1"
                      >
                        <ZText weight="bold" style={{ fontSize: 11, color: '#03150E' }}>
                          Onayla
                        </ZText>
                      </SpringPressable>
                    </ListGroup.ItemSuffix>
                  </ListGroup.Item>
                  {acceptedFriends.length > 0 ? <Separator className="mx-4" /> : null}
                </React.Fragment>
              ))}

              {acceptedFriends.length > 0 ? (
                <View className="p-3.5">
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View className="flex-row items-center gap-3">
                      {acceptedFriends.map((friend) => (
                        <SpringPressable
                          key={friend.userId}
                          onPress={() =>
                            router.push({
                              pathname: '/user/[id]',
                              params: { id: friend.userId },
                            })
                          }
                          className="items-center gap-1 rounded-2xl bg-surface-secondary border border-border px-3 py-2.5 min-w-[92px]"
                        >
                          <MemberAvatarCircle member={friend} size="md" />
                          <ZText weight="bold" className="text-xs text-foreground">
                            {friend.firstName}
                          </ZText>
                          <ZText weight="medium" tabular className="text-[10px] text-muted">
                            {friend.publicId}
                          </ZText>
                        </SpringPressable>
                      ))}
                    </View>
                  </ScrollView>
                </View>
              ) : null}
            </>
          )}
        </ListGroup>
      </View>

      {/* Compact Metallic Membership Banner */}
      <SpringPressable
        onPress={() => {
          if (isPro) {
            showToast('Zelro Pro üyeliğin aktif — tüm özellikler açık', 'info');
          } else {
            setPaywallOpen(true);
          }
        }}
      >
        <View
          className="rounded-3xl overflow-hidden border"
          style={{
            borderColor: isLight
              ? 'rgba(217, 119, 6, 0.25)'
              : 'rgba(251, 191, 36, 0.25)',
          }}
        >
          <LinearGradient
            colors={
              isDark
                ? ['#281C07', '#131214', '#0D1017']
                : ['#FEF3C7', '#FFFBEB', '#FFFFFF']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <View className="flex-row items-center gap-3 flex-1">
              <LinearGradient
                colors={['#F59E0B', '#D97706']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Crown size={20} color="#1C1202" />
              </LinearGradient>
              <View className="flex-1">
                <ZText weight="bold" className="text-sm text-foreground">
                  {isPro ? 'Zelro Pro Aktif' : "Zelro Pro'ya Yükselt"}
                </ZText>
                <ZText weight="medium" className="text-[11px] text-muted" numberOfLines={1}>
                  Sınırsız grup, AI fiş &amp; video mekan bölüşümü ve çoklu döviz
                </ZText>
              </View>
            </View>
            <ChevronRight size={18} color={isLight ? '#B45309' : '#FBBF24'} />
          </LinearGradient>
        </View>
      </SpringPressable>

      {/* Section 1: Account & Security (HeroUI ListGroup) */}
      <View className="gap-2">
        <ZText
          weight="bold"
          className="text-[11px] uppercase tracking-widest text-muted px-2"
        >
          HESAP &amp; GÜVENLİK
        </ZText>

        <ListGroup className="rounded-3xl bg-surface border border-border overflow-hidden">
          <ListGroup.Item
            onPress={() => {
              triggerLightHaptic();
              showToast(
                'Kimliğin doğrulandı · Ad-soyad değişikliği 14 gün korumalıdır',
                'info',
              );
            }}
          >
            <ListGroup.ItemPrefix>
              <LinearGradient
                colors={['#10B981', '#059669']}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ShieldCheck size={17} color="#FFFFFF" />
              </LinearGradient>
            </ListGroup.ItemPrefix>
            <ListGroup.ItemContent>
              <ListGroup.ItemTitle
                style={{ fontFamily: 'PlusJakartaSans_600SemiBold' }}
                className="text-sm text-foreground"
              >
                Doğrulanmış Kimlik
              </ListGroup.ItemTitle>
              <ListGroup.ItemDescription
                style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                className="text-xs text-muted"
              >
                Gerçek ad koruması · 14 gün değişiklik kilidi
              </ListGroup.ItemDescription>
            </ListGroup.ItemContent>
            <ListGroup.ItemSuffix />
          </ListGroup.Item>

          <Separator className="mx-4" />

          <ListGroup.Item onPress={cycleLocationMode}>
            <ListGroup.ItemPrefix>
              <LinearGradient
                colors={['#06B6D4', '#0284C7']}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Radio size={17} color="#FFFFFF" />
              </LinearGradient>
            </ListGroup.ItemPrefix>
            <ListGroup.ItemContent>
              <ListGroup.ItemTitle
                style={{ fontFamily: 'PlusJakartaSans_600SemiBold' }}
                className="text-sm text-foreground"
              >
                Konum Paylaşımı (Radar)
              </ListGroup.ItemTitle>
              <ListGroup.ItemDescription
                style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                className="text-xs text-muted"
              >
                Arkadaş radarı görünürlük modun
              </ListGroup.ItemDescription>
            </ListGroup.ItemContent>
            <ListGroup.ItemSuffix>
              <View className="rounded-full bg-surface-secondary border border-border px-2.5 py-1">
                <ZText weight="bold" className="text-[11px] text-primary">
                  {SHARE_MODE_LABEL[myLocationShareMode]}
                </ZText>
              </View>
            </ListGroup.ItemSuffix>
          </ListGroup.Item>

          <Separator className="mx-4" />

          <ListGroup.Item
            onPress={() => {
              triggerLightHaptic();
              cycleDisplayCurrency();
              showToast('Varsayılan görüntüleme kuru değiştirildi', 'info');
            }}
          >
            <ListGroup.ItemPrefix>
              <LinearGradient
                colors={['#38BDF8', '#2563EB']}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Coins size={17} color="#FFFFFF" />
              </LinearGradient>
            </ListGroup.ItemPrefix>
            <ListGroup.ItemContent>
              <ListGroup.ItemTitle
                style={{ fontFamily: 'PlusJakartaSans_600SemiBold' }}
                className="text-sm text-foreground"
              >
                Görüntüleme Para Birimi
              </ListGroup.ItemTitle>
              <ListGroup.ItemDescription
                style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                className="text-xs text-muted"
              >
                Özet ekranında kullanılan temel kur
              </ListGroup.ItemDescription>
            </ListGroup.ItemContent>
            <ListGroup.ItemSuffix>
              <View className="rounded-full bg-surface-secondary border border-border px-2.5 py-1">
                <ZText weight="bold" tabular className="text-xs text-foreground">
                  {displayCurrency}
                </ZText>
              </View>
            </ListGroup.ItemSuffix>
          </ListGroup.Item>

          <Separator className="mx-4" />

          <ListGroup.Item
            onPress={() => {
              triggerLightHaptic();
              if (!biometricLockEnabled) {
                void verifyBiometricHardware().then((res) => {
                  if (res.authenticated) {
                    toggleBiometricLock();
                    triggerSuccessHaptic();
                    showToast(res.message, 'success');
                  } else {
                    triggerWarningHaptic();
                    showToast(res.message, 'warning');
                  }
                });
              } else {
                toggleBiometricLock();
                showToast('Biyometrik kilit kapatıldı', 'info');
              }
            }}
          >
            <ListGroup.ItemPrefix>
              <LinearGradient
                colors={['#818CF8', '#4F46E5']}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ScanFace size={17} color="#FFFFFF" />
              </LinearGradient>
            </ListGroup.ItemPrefix>
            <ListGroup.ItemContent>
              <ListGroup.ItemTitle
                style={{ fontFamily: 'PlusJakartaSans_600SemiBold' }}
                className="text-sm text-foreground"
              >
                Face ID / Biyometrik Kilit
              </ListGroup.ItemTitle>
              <ListGroup.ItemDescription
                style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                className="text-xs text-muted"
              >
                Uygulama açılışında kimlik doğrulama
              </ListGroup.ItemDescription>
            </ListGroup.ItemContent>
            <ListGroup.ItemSuffix>
              <Switch
                isSelected={biometricLockEnabled}
                onSelectedChange={(next) => {
                  triggerLightHaptic();
                  if (next && !biometricLockEnabled) {
                    void verifyBiometricHardware().then((res) => {
                      if (res.authenticated) {
                        toggleBiometricLock();
                        triggerSuccessHaptic();
                        showToast(res.message, 'success');
                      } else {
                        triggerWarningHaptic();
                        showToast(res.message, 'warning');
                      }
                    });
                  } else if (!next && biometricLockEnabled) {
                    toggleBiometricLock();
                    showToast('Biyometrik kilit kapatıldı', 'info');
                  }
                }}
              />
            </ListGroup.ItemSuffix>
          </ListGroup.Item>

          <Separator className="mx-4" />

          <ListGroup.Item
            onPress={() => {
              triggerLightHaptic();
              toggleNotifications();
            }}
          >
            <ListGroup.ItemPrefix>
              <LinearGradient
                colors={['#F59E0B', '#D97706']}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Bell size={17} color="#FFFFFF" />
              </LinearGradient>
            </ListGroup.ItemPrefix>
            <ListGroup.ItemContent>
              <ListGroup.ItemTitle
                style={{ fontFamily: 'PlusJakartaSans_600SemiBold' }}
                className="text-sm text-foreground"
              >
                Akıllı Bildirimler
              </ListGroup.ItemTitle>
              <ListGroup.ItemDescription
                style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                className="text-xs text-muted"
              >
                Harcama, rota ve arkadaşlık bildirimleri
              </ListGroup.ItemDescription>
            </ListGroup.ItemContent>
            <ListGroup.ItemSuffix>
              <Switch
                isSelected={notificationsEnabled}
                onSelectedChange={() => {
                  triggerLightHaptic();
                  toggleNotifications();
                }}
              />
            </ListGroup.ItemSuffix>
          </ListGroup.Item>
        </ListGroup>
      </View>

      {/* Section 2: Appearance & Privacy (HeroUI ListGroup) */}
      <View className="gap-2">
        <ZText
          weight="bold"
          className="text-[11px] uppercase tracking-widest text-muted px-2"
        >
          GÖRÜNÜM &amp; GİZLİLİK
        </ZText>

        <ListGroup className="rounded-3xl bg-surface border border-border overflow-hidden">
          <ListGroup.Item onPress={() => toggleTheme(!isDark)}>
            <ListGroup.ItemPrefix>
              <LinearGradient
                colors={['#A855F7', '#7E22CE']}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isDark ? (
                  <Moon size={17} color="#FFFFFF" />
                ) : (
                  <Sun size={17} color="#FFFFFF" />
                )}
              </LinearGradient>
            </ListGroup.ItemPrefix>
            <ListGroup.ItemContent>
              <ListGroup.ItemTitle
                style={{ fontFamily: 'PlusJakartaSans_600SemiBold' }}
                className="text-sm text-foreground"
              >
                Karanlık Mod
              </ListGroup.ItemTitle>
              <ListGroup.ItemDescription
                style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                className="text-xs text-muted"
              >
                {isDark
                  ? 'OLED siyah ve göz yormayan arayüz'
                  : 'Gün ışığına uyumlu açık arayüz'}
              </ListGroup.ItemDescription>
            </ListGroup.ItemContent>
            <ListGroup.ItemSuffix>
              <Switch isSelected={isDark} onSelectedChange={toggleTheme} />
            </ListGroup.ItemSuffix>
          </ListGroup.Item>

          <Separator className="mx-4" />

          <ListGroup.Item
            onPress={() => {
              triggerLightHaptic();
              toggleHideBalances();
            }}
          >
            <ListGroup.ItemPrefix>
              <LinearGradient
                colors={['#F43F5E', '#E11D48']}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <EyeOff size={17} color="#FFFFFF" />
              </LinearGradient>
            </ListGroup.ItemPrefix>
            <ListGroup.ItemContent>
              <ListGroup.ItemTitle
                style={{ fontFamily: 'PlusJakartaSans_600SemiBold' }}
                className="text-sm text-foreground"
              >
                Bakiyeleri Gizle
              </ListGroup.ItemTitle>
              <ListGroup.ItemDescription
                style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                className="text-xs text-muted"
              >
                Ana ekranda tüm tutarları maskele
              </ListGroup.ItemDescription>
            </ListGroup.ItemContent>
            <ListGroup.ItemSuffix>
              <Switch
                isSelected={hideBalances}
                onSelectedChange={() => {
                  triggerLightHaptic();
                  toggleHideBalances();
                }}
              />
            </ListGroup.ItemSuffix>
          </ListGroup.Item>

          <Separator />

          {/* Kasa, QR & Güvenlik Merkezi (Morphing Modal) */}
          <ListGroup.Item
            onPress={() => {
              triggerLightHaptic();
              setVaultView('options');
            }}
          >
            <ListGroup.ItemPrefix>
              <LinearGradient
                colors={['#0EA5E9', '#6366F1']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <QrCode size={17} color="#FFFFFF" />
              </LinearGradient>
            </ListGroup.ItemPrefix>
            <ListGroup.ItemContent>
              <ListGroup.ItemTitle
                style={{ fontFamily: 'PlusJakartaSans_600SemiBold' }}
                className="text-sm text-foreground"
              >
                Kasa &amp; QR Seçenekleri
              </ListGroup.ItemTitle>
              <ListGroup.ItemDescription
                style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                className="text-xs text-muted"
              >
                Profil QR kodu, kasa anahtarı &amp; kurtarma kelimeleri
              </ListGroup.ItemDescription>
            </ListGroup.ItemContent>
            <ListGroup.ItemSuffix>
              <ChevronRight size={16} color="#8B93A7" />
            </ListGroup.ItemSuffix>
          </ListGroup.Item>
        </ListGroup>
      </View>

      {/* Zelro Ecosystem Quick Hub (2x2) */}
      <View className="gap-2">
        <ZText weight="bold" className="text-[11px] uppercase tracking-wider text-muted px-1">
          Zelro Ekosistemi
        </ZText>
        <View className="gap-2">
          <View className="flex-row gap-2">
            <SpringPressable
              onPress={() => router.push('/ai')}
              className="flex-1 rounded-2xl bg-surface border border-border p-3 items-center gap-1.5"
            >
              <Sparkles size={17} color="#10B981" />
              <ZText weight="bold" className="text-[11px] text-foreground">
                Zelro AI
              </ZText>
            </SpringPressable>
            <SpringPressable
              onPress={() => {
                if (activeTripGroup) {
                  router.push(`/trip/${activeTripGroup.id}` as never);
                } else {
                  openSheet({ type: 'create-group', defaultType: 'trip' });
                }
              }}
              className="flex-1 rounded-2xl bg-surface border border-border p-3 items-center gap-1.5"
            >
              <Plane size={17} color="#38BDF8" />
              <ZText weight="bold" className="text-[11px] text-foreground">
                Travel Mode
              </ZText>
            </SpringPressable>
          </View>
          <View className="flex-row gap-2">
            <SpringPressable
              onPress={() => router.push('/memories')}
              className="flex-1 rounded-2xl bg-surface border border-border p-3 items-center gap-1.5"
            >
              <Camera size={17} color="#38BDF8" />
              <ZText weight="bold" className="text-[11px] text-foreground">
                Anı Haritası
              </ZText>
            </SpringPressable>
            <SpringPressable
              onPress={() => router.push('/widgets')}
              className="flex-1 rounded-2xl bg-surface border border-border p-3 items-center gap-1.5"
            >
              <LayoutGrid size={17} color="#A78BFA" />
              <ZText weight="bold" className="text-[11px] text-foreground">
                Widgets
              </ZText>
            </SpringPressable>
          </View>
        </View>
      </View>

      {/* Section 3: Collapsed Developer & Preview Accordion */}
      <Accordion
        selectionMode="single"
        variant="surface"
        className="rounded-3xl bg-surface border border-border overflow-hidden"
      >
        <Accordion.Item value="dev-tools">
          <Accordion.Trigger>
            <View className="flex-row items-center flex-1 gap-3">
              <View className="h-8 w-8 rounded-xl bg-surface-secondary border border-border items-center justify-center">
                <Terminal size={15} color="#8B93A7" />
              </View>
              <View className="flex-1">
                <ZText weight="bold" className="text-xs text-foreground">
                  Geliştirici &amp; Önizleme Araçları
                </ZText>
                <ZText weight="medium" className="text-[11px] text-muted">
                  Edge API testi, plan simülasyonu ve giriş önizlemesi
                </ZText>
              </View>
            </View>
            <Accordion.Indicator />
          </Accordion.Trigger>

          <Accordion.Content className="gap-3 pt-1">
            <View className="rounded-2xl bg-surface-secondary border border-border p-3 gap-2.5">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2 flex-1">
                  {pingState.status === 'ok' ? (
                    <LivePulseDot size={5} color="#10B981" />
                  ) : (
                    <Activity size={15} color="#10B981" />
                  )}
                  <View className="flex-1">
                    <ZText weight="bold" className="text-xs text-foreground">
                      Cloudflare Edge API
                    </ZText>
                    <ZText weight="medium" className="text-[11px] text-muted" numberOfLines={1}>
                      zelro-api.melih-kochan.workers.dev
                    </ZText>
                  </View>
                </View>

                <Chip
                  variant="soft"
                  size="sm"
                  className="self-center"
                  color={
                    pingState.status === 'ok'
                      ? 'success'
                      : pingState.status === 'error'
                        ? 'danger'
                        : 'default'
                  }
                >
                  <Chip.Label>
                    {pingState.status === 'ok'
                      ? `${pingState.latencyMs} ms`
                      : pingState.status === 'loading'
                        ? 'Test...'
                        : pingState.status === 'error'
                          ? 'Hata'
                          : 'Hazır'}
                  </Chip.Label>
                </Chip>
              </View>

              <Button
                variant="secondary"
                size="sm"
                isDisabled={pingState.status === 'loading'}
                onPress={checkEdgeHealth}
              >
                {pingState.status === 'loading' ? (
                  <BeuiLoader variant="random" size={16} color="#10B981" />
                ) : null}
                <Button.Label>Bağlantıyı Test Et</Button.Label>
              </Button>
            </View>

            <View className="flex-row gap-2">
              <Button
                variant="secondary"
                size="sm"
                className="flex-1"
                onPress={() => {
                  togglePlanTierForPreview();
                  showToast(
                    currentUser.planTier === 'free'
                      ? 'Pro önizleme modu açıldı'
                      : 'Free plan (5 grup limiti) aktif',
                    'info',
                  );
                }}
              >
                <Button.Label>
                  {isPro ? 'Simüle: Free Plan' : 'Simüle: Pro Plan'}
                </Button.Label>
              </Button>

              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onPress={() => router.push('/(auth)/welcome')}
              >
                <Button.Label>Giriş Ekranı</Button.Label>
              </Button>
            </View>

            <View className="flex-row gap-2">
              <Button
                variant="secondary"
                size="sm"
                className="flex-1"
                onPress={() => {
                  triggerLightHaptic();
                  setBiometricLocked(true);
                }}
              >
                <ScanFace size={13} color="#10B981" />
                <Button.Label>Biyometrik Kilidi Test Et</Button.Label>
              </Button>

                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onPress={() => {
                    triggerLightHaptic();
                    openSheet({
                      type: 'extract-place',
                      initialUrl: 'https://www.instagram.com/reel/akcakoca-ceneviz-kalesi/',
                    });
                  }}
                >
                  <Button.Label>OS Paylaşım Akışı</Button.Label>
                </Button>
              </View>

              <View className="flex-row gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onPress={() => {
                    triggerSuccessHaptic();
                    loadShowcaseWorkspace();
                    showToast('Örnek test verileri tüm modüllere yüklendi!', 'success');
                  }}
                >
                  <Sparkles size={13} color="#10B981" />
                  <Button.Label>Test Verisi Yükle</Button.Label>
                </Button>

                <Button
                  variant="danger-soft"
                  size="sm"
                  className="flex-1"
                  onPress={() => {
                    triggerWarningHaptic();
                    resetWorkspaceData();
                    showToast('Tüm yerel veriler sıfırlandı — temiz başlangıç', 'info');
                  }}
                >
                  <RotateCcw size={13} color="#FB7185" />
                  <Button.Label>Verileri Sıfırla</Button.Label>
                </Button>
              </View>
            </Accordion.Content>
        </Accordion.Item>
      </Accordion>

      {/* Clean Brand Footer */}
      <View className="items-center py-2">
        <ZText weight="medium" className="text-[11px] text-muted">
          Zelro v0.2 · Finans, Sosyal Harita &amp; Gezi Ekosistemi
        </ZText>
      </View>

      <MorphingModal
        viewId={vaultView}
        onClose={() => {
          setVaultView(null);
          setKeyRevealed(false);
        }}
        placement="center"
      >
        {vaultView === 'options' ? (
          <View className="gap-3.5">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2.5">
                <View className="h-9 w-9 rounded-xl bg-indigo-500/15 items-center justify-center">
                  <Shield size={18} color="#818CF8" />
                </View>
                <View>
                  <ZText weight="bold" className="text-base text-foreground">
                    Kasa, QR &amp; Güvenlik Merkezi
                  </ZText>
                  <ZText weight="medium" className="text-[11px] text-muted">
                    Akıllı geçişli güvenlik ve hızlı paylaşım merkezi
                  </ZText>
                </View>
              </View>
              <Pressable
                onPress={() => setVaultView(null)}
                className="h-8 w-8 rounded-full bg-surface-secondary items-center justify-center"
              >
                <X size={16} color="#8B93A7" />
              </Pressable>
            </View>

            <View className="gap-2">
              <SpringPressable
                onPress={() => setVaultView('qr')}
                className="flex-row items-center justify-between rounded-2xl bg-surface-secondary border border-border px-3.5 py-3"
              >
                <View className="flex-row items-center gap-3">
                  <QrCode size={18} color="#10B981" />
                  <View>
                    <ZText weight="bold" className="text-sm text-foreground">
                      Profil QR Kodu
                    </ZText>
                    <ZText weight="medium" className="text-[11px] text-muted">
                      Arkadaş ekleme &amp; hızlı ödeme için okut
                    </ZText>
                  </View>
                </View>
                <ChevronRight size={16} color="#8B93A7" />
              </SpringPressable>

              <SpringPressable
                onPress={() => setVaultView('key')}
                className="flex-row items-center justify-between rounded-2xl bg-surface-secondary border border-border px-3.5 py-3"
              >
                <View className="flex-row items-center gap-3">
                  <KeyRound size={18} color="#F59E0B" />
                  <View>
                    <ZText weight="bold" className="text-sm text-foreground">
                      Kasa Anahtarı (DigitSwap)
                    </ZText>
                    <ZText weight="medium" className="text-[11px] text-muted">
                      Şifreli kimlik anahtarını görüntüle / gizle
                    </ZText>
                  </View>
                </View>
                <ChevronRight size={16} color="#8B93A7" />
              </SpringPressable>

              <SpringPressable
                onPress={() => setVaultView('recovery')}
                className="flex-row items-center justify-between rounded-2xl bg-surface-secondary border border-border px-3.5 py-3"
              >
                <View className="flex-row items-center gap-3">
                  <ShieldCheck size={18} color="#6366F1" />
                  <View>
                    <ZText weight="bold" className="text-sm text-foreground">
                      Kurtarma Kelimeleri (12 Kelime)
                    </ZText>
                    <ZText weight="medium" className="text-[11px] text-muted">
                      Cihaz değişiminde kasa yedekleme doğrulaması
                    </ZText>
                  </View>
                </View>
                <ChevronRight size={16} color="#8B93A7" />
              </SpringPressable>
            </View>
          </View>
        ) : vaultView === 'qr' ? (
          <View className="gap-4 items-center">
            <View className="flex-row items-center justify-between w-full">
              <Button variant="ghost" size="sm" onPress={() => setVaultView('options')}>
                <ArrowLeft size={14} color="#8B93A7" />
                <Button.Label>Geri</Button.Label>
              </Button>
              <ZText weight="bold" className="text-sm text-foreground">
                Kişisel QR Kimliği
              </ZText>
              <Pressable
                onPress={() => setVaultView(null)}
                className="h-8 w-8 rounded-full bg-surface-secondary items-center justify-center"
              >
                <X size={16} color="#8B93A7" />
              </Pressable>
            </View>

            <View className="rounded-3xl bg-white p-3.5 shadow-sm">
              <AnimatedQrCode
                value={`zelro://user/${currentUser.publicId}?u=${currentUser.username}`}
                shown
                variant="swarm"
                size={200}
                ink="#0A0A0A"
                paper="#FFFFFF"
              />
            </View>

            <ZText weight="bold" className="text-xs text-primary">
              @{currentUser.username} · {currentUser.publicId}
            </ZText>
          </View>
        ) : vaultView === 'key' ? (
          <View className="gap-4">
            <View className="flex-row items-center justify-between">
              <Button variant="ghost" size="sm" onPress={() => setVaultView('options')}>
                <ArrowLeft size={14} color="#8B93A7" />
                <Button.Label>Geri</Button.Label>
              </Button>
              <ZText weight="bold" className="text-sm text-foreground">
                Kasa Güvenlik Anahtarı
              </ZText>
              <Pressable
                onPress={() => setVaultView(null)}
                className="h-8 w-8 rounded-full bg-surface-secondary items-center justify-center"
              >
                <X size={16} color="#8B93A7" />
              </Pressable>
            </View>

            <View className="rounded-2xl bg-surface-secondary border border-border p-4 items-center gap-3">
              <ZText weight="medium" className="text-[11px] uppercase tracking-wider text-muted">
                Zelro Kasa Anahtarı
              </ZText>
              <DigitSwap
                value={keyRevealed ? 'ZLRK 4829 9041 7720' : '•••• •••• •••• 7720'}
                animationKey={keyRevealed ? 'open' : 'mask'}
                direction={keyRevealed ? 'up' : 'down'}
                suffixLength={4}
                fontSize={18}
              />
              <View className="flex-row gap-2 pt-1">
                <Button
                  variant="secondary"
                  size="sm"
                  onPress={() => {
                    triggerLightHaptic();
                    setKeyRevealed((prev) => !prev);
                  }}
                >
                  <Button.Label>
                    {keyRevealed ? 'Anahtarı Gizle' : 'Anahtarı Göster'}
                  </Button.Label>
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onPress={() => {
                    triggerLightHaptic();
                    showToast('Kasa anahtarı panoya kopyalandı', 'success');
                  }}
                >
                  <Copy size={13} color="#03150E" />
                  <Button.Label>Kopyala</Button.Label>
                </Button>
              </View>
            </View>
          </View>
        ) : vaultView === 'recovery' ? (
          <View className="gap-4">
            <View className="flex-row items-center justify-between">
              <Button variant="ghost" size="sm" onPress={() => setVaultView('options')}>
                <ArrowLeft size={14} color="#8B93A7" />
                <Button.Label>Geri</Button.Label>
              </Button>
              <ZText weight="bold" className="text-sm text-foreground">
                12 Kelime Yedek
              </ZText>
              <Pressable
                onPress={() => setVaultView(null)}
                className="h-8 w-8 rounded-full bg-surface-secondary items-center justify-center"
              >
                <X size={16} color="#8B93A7" />
              </Pressable>
            </View>

            <View className="flex-row flex-wrap gap-2">
              {[
                '1. kuzey',
                '2. orman',
                '3. deniz',
                '4. kahve',
                '5. rota',
                '6. pusula',
                '7. denge',
                '8. kasa',
                '9. bulut',
                '10. martı',
                '11. harita',
                '12. zelro',
              ].map((word) => (
                <View
                  key={word}
                  className="rounded-xl bg-surface-secondary border border-border px-2.5 py-1.5"
                >
                  <ZText weight="semibold" className="text-xs text-foreground">
                    {word}
                  </ZText>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </MorphingModal>
      </ScrollView>
    </View>
  );
}
