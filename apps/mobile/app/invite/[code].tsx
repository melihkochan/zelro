import { formatMinorUnits, inviteCodeSchema, type GroupType } from '@zelro/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Separator } from 'heroui-native';
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Lock,
  Scale,
  ShieldCheck,
  ShieldX,
  Users,
  Wallet,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { MemberAvatarCircle } from '@/components/motion/AnimatedAvatarGroup';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { ZText } from '@/components/ui/ZText';
import {
  useDemoWorkspaceStore,
  type InviteJoinStatus,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { copyToClipboard } from '@/lib/clipboard';
import {
  triggerLightHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from '@/lib/haptics';

const FALLBACK_COVER =
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80';

const GROUP_TYPE_LABEL: Record<GroupType, string> = {
  home: 'Ev & Ortak Yaşam',
  trip: 'Tatil',
  friends: 'Arkadaş Grubu',
  couple: 'Çift',
  personal: 'Kişisel',
};

const ROLE_LABEL: Record<'owner' | 'admin' | 'member', string> = {
  owner: 'Kurucu',
  admin: 'Yönetici',
  member: 'Üye',
};

export default function InviteLandingScreen() {
  const { code, source } = useLocalSearchParams<{ code: string; source?: string }>();
  const normalizedCode = (code ?? '').trim().toUpperCase();
  const parsed = inviteCodeSchema.safeParse(normalizedCode);

  const {
    groups,
    inviteJoinStatuses,
    submitGroupJoinRequest,
    setGroupJoinRequestStatus,
    showToast,
  } = useDemoWorkspaceStore();

  const [showMembers, setShowMembers] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  const matchedGroup = parsed.success
    ? groups.find((g) => g.inviteCode.toUpperCase() === parsed.data)
    : undefined;

  const isQrSource = source === 'qr';
  const joinStatus: InviteJoinStatus = parsed.success
    ? (inviteJoinStatuses[normalizedCode] ?? 'idle')
    : 'idle';

  const displayName = matchedGroup?.name ?? 'İzole Grup Daveti';
  const displayDescription =
    matchedGroup?.description ??
    'Ortak harcamaları, rotaları ve borç paylaşımını tek çalışma alanında şeffafça yönet.';
  const displayCover = matchedGroup?.coverImageUrl ?? FALLBACK_COVER;
  const displayMembers = matchedGroup?.members ?? [];
  const displayCurrency = matchedGroup?.currency ?? 'TRY';
  const displayBudgetText =
    matchedGroup?.budgetMinor && matchedGroup.budgetMinor > 0
      ? formatMinorUnits(matchedGroup.budgetMinor, displayCurrency, 'tr-TR')
      : '₺';
  const displayCreatedAt = matchedGroup?.createdAtLabel ?? 'Aralık 2026';
  const displayTypeLabel = matchedGroup
    ? GROUP_TYPE_LABEL[matchedGroup.type]
    : 'Tatil & Ekip';
  const approvalRequired = matchedGroup?.approvalRequired ?? true;

  const handleSubmitJoin = () => {
    const next = submitGroupJoinRequest(normalizedCode);
    if (next === 'approved') {
      triggerSuccessHaptic();
      showToast(`${displayName} grubuna katılımın onaylandı!`, 'success');
    } else {
      triggerSuccessHaptic();
      showToast('Katılım isteğin grup yöneticisine iletildi', 'info');
    }
  };

  if (!parsed.success) {
    return (
      <ScreenContainer className="justify-between pb-10">
        <View className="flex-row items-center justify-between pt-1">
          <Pressable
            onPress={() => router.back()}
            className="flex-row items-center gap-1.5 rounded-full bg-surface-secondary border border-border px-3 py-1.5"
          >
            <ArrowLeft size={16} color="#94A3B8" />
            <ZText weight="semibold" className="text-xs text-foreground">
              Geri
            </ZText>
          </Pressable>
        </View>

        <View className="rounded-3xl bg-surface border border-rose-500/35 p-6 items-center gap-4">
          <View className="h-14 w-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 items-center justify-center">
            <ShieldX size={28} color="#FB7185" />
          </View>
          <View className="items-center gap-1.5">
            <ZText weight="bold" className="text-xl text-foreground text-center">
              Geçersiz Davet Kodu
            </ZText>
            <ZText weight="medium" className="text-xs text-muted text-center leading-5">
              Davet kodları ZLR-XXXXXX biçiminde olmalıdır. Lütfen kodu veya QR bağlantısını
              kontrol et.
            </ZText>
          </View>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onPress={() => router.replace('/(tabs)')}
          >
            <Button.Label>Ana Ekrana Dön</Button.Label>
          </Button>
        </View>

        <View />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scrollable>
      {/* Top Header */}
      <View className="flex-row items-center justify-between pt-1">
        <SpringPressable
          onPress={() => router.back()}
          className="flex-row items-center gap-2 rounded-full bg-surface-secondary border border-border px-3 py-1.5"
        >
          <ArrowLeft size={15} color="#94A3B8" />
          <ZText weight="bold" className="text-xs text-foreground">
            Grup Daveti
          </ZText>
        </SpringPressable>

        <View className="flex-row items-center gap-1.5 rounded-full bg-accent-soft border border-primary/30 px-3 py-1.5">
          <View className="h-1.5 w-1.5 rounded-full bg-primary" />
          <ZText weight="bold" className="text-[11px] text-primary">
            {isQrSource ? 'QR ile katılım' : 'Davet Kodu'}
          </ZText>
        </View>
      </View>

      {/* 1. Group Cover Photo */}
      <View
        className="rounded-3xl overflow-hidden border border-border-secondary relative"
        style={{ height: 215 }}
      >
        <Image
          source={{ uri: displayCover }}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
        <LinearGradient
          colors={['rgba(7,11,14,0.12)', 'rgba(7,11,14,0.82)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={{ position: 'absolute', inset: 0 }}
        />

        {/* Top-right Quick Actions (Copy Code & Bookmark) */}
        <View
          style={{ position: 'absolute', top: 12, right: 12 }}
          className="flex-row items-center gap-2"
        >
          <SpringPressable
            accessibilityLabel="Davet Kodunu Kopyala"
            onPress={() => {
              triggerLightHaptic();
              void copyToClipboard(normalizedCode);
              showToast(`Davet kodu kopyalandı: ${normalizedCode}`, 'info');
            }}
            className="h-9 w-9 rounded-full items-center justify-center"
            style={{
              backgroundColor: 'rgba(10, 14, 18, 0.72)',
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.22)',
            }}
          >
            <Copy size={15} color="#F8FAFC" />
          </SpringPressable>
          <SpringPressable
            accessibilityLabel="Daveti Kaydet"
            onPress={() => {
              triggerLightHaptic();
              setBookmarked((prev) => {
                const next = !prev;
                showToast(
                  next ? 'Grup daveti yer imlerine eklendi' : 'Yer imi kaldırıldı',
                  'info',
                );
                return next;
              });
            }}
            className="h-9 w-9 rounded-full items-center justify-center"
            style={{
              backgroundColor: 'rgba(10, 14, 18, 0.72)',
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.22)',
            }}
          >
            <Bookmark
              size={15}
              color={bookmarked ? '#34D399' : '#F8FAFC'}
              fill={bookmarked ? '#34D399' : 'transparent'}
            />
          </SpringPressable>
        </View>

        {/* Bottom-left Invite Code Pill */}
        <View
          style={{
            position: 'absolute',
            bottom: 12,
            left: 12,
            backgroundColor: 'rgba(9, 13, 18, 0.78)',
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.18)',
          }}
          className="flex-row items-center gap-1.5 rounded-full px-3 py-1"
        >
          <Lock size={12} color="#34D399" />
          <ZText weight="bold" tabular className="text-[11px] text-white tracking-wider">
            {normalizedCode}
          </ZText>
        </View>
      </View>

      {/* 2. Group Identity, Description & 3-Column Stats */}
      <View className="gap-2.5">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5 rounded-full bg-accent-soft border border-primary/25 px-2.5 py-1">
            <ShieldCheck size={12} color="#10B981" />
            <ZText weight="bold" className="text-[11px] text-primary">
              {approvalRequired ? 'Yönetici onayı gerekli' : 'Anında katılım'}
            </ZText>
          </View>
          <ZText weight="semibold" className="text-xs text-muted">
            Özel grup · {displayTypeLabel}
          </ZText>
        </View>

        <View className="gap-1">
          <ZText weight="extrabold" className="text-2xl text-foreground tracking-tight">
            {displayName}
          </ZText>
          <ZText weight="medium" className="text-xs text-muted leading-5">
            {displayDescription}
          </ZText>
          <View className="flex-row items-center gap-1.5 pt-0.5">
            <Calendar size={12} color="#64748B" />
            <ZText weight="medium" className="text-[11px] text-muted">
              Oluşturulma: {displayCreatedAt}
              {matchedGroup?.dateRange ? ` · ${matchedGroup.dateRange.from}` : ''}
            </ZText>
          </View>
        </View>

        <View className="rounded-2xl bg-surface border border-border py-3.5 px-4 flex-row items-center">
          <View className="flex-1 gap-0.5">
            <ZText weight="extrabold" tabular className="text-lg text-foreground">
              {displayMembers.length}
            </ZText>
            <ZText weight="medium" className="text-[11px] text-muted">
              Üye
            </ZText>
          </View>

          <Separator orientation="vertical" className="h-8 mx-3" />

          <View className="flex-1 gap-0.5">
            <ZText
              weight="extrabold"
              tabular
              className="text-base text-foreground"
              numberOfLines={1}
            >
              {displayBudgetText}
            </ZText>
            <ZText weight="medium" className="text-[11px] text-muted">
              Ortak bütçe
            </ZText>
          </View>

          <Separator orientation="vertical" className="h-8 mx-3" />

          <View className="flex-1 gap-0.5">
            <ZText weight="extrabold" className="text-base text-primary">
              Aktif
            </ZText>
            <ZText weight="medium" className="text-[11px] text-muted">
              Grup durumu
            </ZText>
          </View>
        </View>
      </View>

      {/* 3. Group Members + Expandable Member List */}
      <View className="gap-2">
        <ZText weight="bold" className="text-sm text-foreground">
          Gruptaki kişiler
        </ZText>
        <View className="rounded-2xl bg-surface border border-border overflow-hidden">
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              setShowMembers((prev) => !prev);
            }}
            className="flex-row items-center justify-between p-3.5"
          >
            <View className="flex-row items-center gap-3 flex-1">
              <View className="flex-row items-center">
                {displayMembers.slice(0, 5).map((member, idx) => (
                  <View
                    key={member.userId}
                    style={{
                      marginLeft: idx === 0 ? 0 : -10,
                      zIndex: 10 - idx,
                    }}
                  >
                    <MemberAvatarCircle
                      member={member}
                      size="sm"
                      ringColor="#11161E"
                    />
                  </View>
                ))}
              </View>
              <View className="flex-1">
                <ZText weight="bold" className="text-xs text-foreground">
                  {displayMembers.length} kişi bu grupta
                </ZText>
                <ZText weight="medium" className="text-[11px] text-muted">
                  Grup üyelerini görüntüle
                </ZText>
              </View>
            </View>
            {showMembers ? (
              <ChevronDown size={18} color="#94A3B8" />
            ) : (
              <ChevronRight size={18} color="#94A3B8" />
            )}
          </Pressable>

          {showMembers ? (
            <View className="border-t border-border px-3.5 py-2.5 gap-2.5">
              {displayMembers.map((member) => (
                <View
                  key={member.userId}
                  className="flex-row items-center justify-between"
                >
                  <View className="flex-row items-center gap-2.5">
                    <MemberAvatarCircle member={member} size="sm" />
                    <View>
                      <ZText weight="semibold" className="text-xs text-foreground">
                        {member.firstName} {member.lastName}
                      </ZText>
                      <ZText weight="medium" className="text-[11px] text-muted">
                        @{member.username} · {member.publicId}
                      </ZText>
                    </View>
                  </View>
                  <View className="rounded-full bg-surface-secondary border border-border px-2 py-0.5">
                    <ZText weight="bold" className="text-[10px] text-primary">
                      {ROLE_LABEL[member.role]}
                    </ZText>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </View>

      {/* 4. Group Capabilities */}
      <View className="gap-2">
        <ZText weight="bold" className="text-sm text-foreground">
          Bu grupta neler yapabilirsin?
        </ZText>
        <View className="rounded-2xl bg-surface border border-border p-4 gap-3">
          <View className="flex-row items-center gap-3">
            <View className="h-8 w-8 rounded-xl bg-accent-soft items-center justify-center">
              <Wallet size={15} color="#10B981" />
            </View>
            <ZText weight="medium" className="text-xs text-foreground flex-1">
              Ortak harcamaları takip et
            </ZText>
          </View>
          <View className="flex-row items-center gap-3">
            <View className="h-8 w-8 rounded-xl bg-accent-soft items-center justify-center">
              <Users size={15} color="#10B981" />
            </View>
            <ZText weight="medium" className="text-xs text-foreground flex-1">
              Grup üyeleriyle masrafları paylaş
            </ZText>
          </View>
          <View className="flex-row items-center gap-3">
            <View className="h-8 w-8 rounded-xl bg-accent-soft items-center justify-center">
              <Scale size={15} color="#10B981" />
            </View>
            <ZText weight="medium" className="text-xs text-foreground flex-1">
              Kimin kime borçlu olduğunu gör
            </ZText>
          </View>
        </View>
      </View>

      {/* 5. Join Status State Machine & Primary CTA */}
      <View className="gap-2.5 pt-1">
        {joinStatus === 'idle' ? (
          <>
            <View className="rounded-2xl bg-surface border border-border px-3.5 py-3 flex-row items-center gap-2.5">
              <ShieldCheck size={16} color="#10B981" />
              <ZText weight="medium" className="text-[11px] text-muted flex-1 leading-4">
                {approvalRequired
                  ? 'Bu grup yönetici onaylıdır. İstek gönderdiğinde grup yöneticisine bildirim gider.'
                  : 'Açık davet modu aktif. Tek dokunuşla grubun harcama ve rotasına katılabilirsin.'}
              </ZText>
            </View>

            <Button variant="primary" size="lg" onPress={handleSubmitJoin}>
              <Button.Label>
                {approvalRequired ? 'Katılım İsteği Gönder' : 'Gruba Katıl'}
              </Button.Label>
            </Button>
          </>
        ) : null}

        {joinStatus === 'pending' ? (
          <>
            <View
              className="rounded-2xl border p-4 gap-1.5"
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.12)',
                borderColor: 'rgba(16, 185, 129, 0.34)',
              }}
            >
              <View className="flex-row items-center gap-2">
                <CheckCircle2 size={17} color="#10B981" />
                <ZText weight="bold" className="text-sm text-primary">
                  Katılım isteğin alındı
                </ZText>
              </View>
              <ZText weight="medium" className="text-xs text-muted leading-5">
                Grup yöneticisi isteğini onayladığında gruba erişebilirsin.
              </ZText>
            </View>

            <View className="rounded-2xl bg-surface-secondary border border-border py-3.5 px-4 flex-row items-center justify-center gap-2">
              <Clock size={16} color="#94A3B8" />
              <ZText weight="bold" className="text-sm text-muted">
                Yönetici Onayı Bekleniyor...
              </ZText>
            </View>

            {/* Interactive Preview Switcher to test Approval / Rejection */}
            <View className="rounded-2xl bg-surface border border-border px-3 py-2.5 flex-row items-center justify-between gap-2">
              <ZText weight="semibold" className="text-[11px] text-muted">
                Durumu Önizle:
              </ZText>
              <View className="flex-row items-center gap-1.5">
                <Pressable
                  onPress={() => {
                    triggerSuccessHaptic();
                    setGroupJoinRequestStatus(normalizedCode, 'approved');
                    showToast(`${displayName} katılımın onaylandı!`, 'success');
                  }}
                  className="rounded-full bg-accent-soft border border-primary/40 px-2.5 py-1"
                >
                  <ZText weight="bold" className="text-[11px] text-primary">
                    Onayla
                  </ZText>
                </Pressable>
                <Pressable
                  onPress={() => {
                    triggerWarningHaptic();
                    setGroupJoinRequestStatus(normalizedCode, 'rejected');
                    showToast('Katılım isteği reddedildi', 'warning');
                  }}
                  className="rounded-full bg-rose-500/15 border border-rose-500/35 px-2.5 py-1"
                >
                  <ZText weight="bold" style={{ fontSize: 11, color: '#FB7185' }}>
                    Reddet
                  </ZText>
                </Pressable>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setGroupJoinRequestStatus(normalizedCode, 'idle');
                  }}
                  className="rounded-full bg-surface-secondary border border-border px-2.5 py-1"
                >
                  <ZText weight="semibold" className="text-[11px] text-muted">
                    İptal Et
                  </ZText>
                </Pressable>
              </View>
            </View>
          </>
        ) : null}

        {joinStatus === 'approved' ? (
          <>
            <View
              className="rounded-2xl border p-4 gap-1.5"
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.14)',
                borderColor: 'rgba(16, 185, 129, 0.42)',
              }}
            >
              <View className="flex-row items-center gap-2">
                <ShieldCheck size={17} color="#10B981" />
                <ZText weight="bold" className="text-sm text-primary">
                  Katılımın Onaylandı!
                </ZText>
              </View>
              <ZText weight="medium" className="text-xs text-muted leading-5">
                Artık grubun harcamalarına, rotasına ve sohbetine erişebilirsin.
              </ZText>
            </View>

            <Button
              variant="primary"
              size="lg"
              onPress={() => {
                triggerSuccessHaptic();
                if (matchedGroup) {
                  router.replace({
                    pathname: '/group/[id]',
                    params: { id: matchedGroup.id },
                  });
                } else {
                  router.replace('/(tabs)/groups');
                }
              }}
            >
              <Button.Label>Gruba Git</Button.Label>
            </Button>
          </>
        ) : null}

        {joinStatus === 'rejected' ? (
          <>
            <View
              className="rounded-2xl border p-4 gap-1.5"
              style={{
                backgroundColor: 'rgba(244, 63, 94, 0.12)',
                borderColor: 'rgba(244, 63, 94, 0.35)',
              }}
            >
              <View className="flex-row items-center gap-2">
                <ShieldX size={17} color="#FB7185" />
                <ZText weight="bold" style={{ fontSize: 14, color: '#FDA4AF' }}>
                  Katılım İsteğin Reddedildi
                </ZText>
              </View>
              <ZText weight="medium" className="text-xs text-muted leading-5">
                Grup yöneticisi bu isteği onaylamadı. Davet sahibiyle iletişime geçebilir
                veya yeniden deneyebilirsin.
              </ZText>
            </View>

            <Button variant="primary" size="lg" onPress={handleSubmitJoin}>
              <Button.Label>Yeniden İstek Gönder</Button.Label>
            </Button>
            <Button
              variant="ghost"
              size="md"
              onPress={() => router.replace('/(tabs)')}
            >
              <Button.Label>Ana Ekrana Dön</Button.Label>
            </Button>
          </>
        ) : null}
      </View>
    </ScreenContainer>
  );
}
