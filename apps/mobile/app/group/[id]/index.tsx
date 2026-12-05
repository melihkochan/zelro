import { formatMinorUnits } from '@zelro/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, Chip, InputGroup, ListGroup, ScrollShadow, Separator, Tabs } from 'heroui-native';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  HardDriveDownload,
  ImagePlus,
  Link2,
  Lock,
  Navigation,
  Palette,
  Plane,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  Share2,
  ShieldCheck,
  Undo2,
  UserPlus,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useUniwind } from 'uniwind';
import {
  AnimatedAvatarGroup,
  MemberAvatarCircle,
} from '@/components/motion/AnimatedAvatarGroup';
import { AnimatedQrCode } from '@/components/motion/AnimatedQrCode';
import { ColorPicker } from '@/components/motion/ColorSelector';
import { ExpandableActionBar } from '@/components/motion/ExpandableActionBar';
import { MotionCard, SpecularHighlight } from '@/components/motion/MotionPrimitives';
import { NotFoundGlitch } from '@/components/motion/NotFoundGlitch';
import { AnimatedNumber } from '@/components/motion/NumberAnimations';
import { SortableList } from '@/components/motion/SortableList';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { WaveReveal } from '@/components/motion/WaveReveal';
import { CurrencyText } from '@/components/ui/CurrencyText';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { ZText } from '@/components/ui/ZText';
import { GroupChatPanel } from '@/features/chat/components/GroupChatPanel';
import { DebtTransferCard } from '@/features/expenses/components/DebtTransferCard';
import { ExpenseRow } from '@/features/expenses/components/ExpenseRow';
import {
  CATEGORY_COLOR,
  renderCategoryGlyph,
} from '@/features/explore/components/map-shared';
import { ZelroVectorMap } from '@/features/explore/components/ZelroVectorMap';
import { InviteCodeBadge } from '@/features/groups/components/InviteCodeBadge';
import {
  computeGroupSummary,
  useDemoWorkspaceStore,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { GroupMemoriesWall } from '@/features/memories/components/GroupMemoriesWall';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/lib/haptics';

const ROUTE_HERO_IMAGE = require('../../../assets/images/istanbul-sunset-route.png');

type GroupTab = 'expenses' | 'trip' | 'memories' | 'chat' | 'balances' | 'security';

const ROLE_TR: Record<'owner' | 'admin' | 'member', string> = {
  owner: 'Sahip',
  admin: 'Yönetici',
  member: 'Üye',
};

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useUniwind();
  const isLight = theme === 'light';
  const [tab, setTab] = useState<GroupTab>('expenses');
  const [dayFilter, setDayFilter] = useState<'all' | number>('all');
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrShown, setQrShown] = useState(true);
  const [tripSummaryOpen, setTripSummaryOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const {
    currentUserId,
    knownUsers,
    friendRelations,
    groups,
    places,
    tripStops,
    memories,
    groupMessages,
    groupTasks,
    openSheet,
    showToast,
    inviteFriendToGroup,
    recordTransferSettlement,
    rotateInviteCode,
    toggleTripStopCompleted,
    convertTripStopToExpense,
    revertTripStopExpense,
    updateGroupColor,
    reorderGroupTasks,
    toggleGroupTask,
    addGroupTask,
  } = useDemoWorkspaceStore();

  const group = groups.find((g) => g.id === id);

  const groupStops = useMemo(
    () => tripStops.filter((s) => s.groupId === id),
    [tripStops, id],
  );

  const groupMemories = useMemo(
    () => memories.filter((m) => m.groupId === id),
    [memories, id],
  );

  const groupChatCount = useMemo(
    () => groupMessages.filter((m) => m.groupId === id).length,
    [groupMessages, id],
  );

  const tasksForGroup = useMemo(
    () => groupTasks.filter((t) => t.groupId === id),
    [groupTasks, id],
  );

  const dayNumbers = useMemo(
    () =>
      Array.from(new Set(groupStops.map((s) => s.dayNumber))).sort((a, b) => a - b),
    [groupStops],
  );

  const visibleStops = useMemo(
    () =>
      dayFilter === 'all'
        ? groupStops
        : groupStops.filter((s) => s.dayNumber === dayFilter),
    [groupStops, dayFilter],
  );

  const mapCenter: readonly [number, number] = useMemo(() => {
    const source = visibleStops.length > 0 ? visibleStops : groupStops;
    if (source.length > 0) {
      const latSum = source.reduce((s, x) => s + x.latitude, 0);
      const lonSum = source.reduce((s, x) => s + x.longitude, 0);
      return [lonSum / source.length, latSum / source.length];
    }
    return [32.85, 39.92];
  }, [visibleStops, groupStops]);

  if (!group) {
    return (
      <ScreenContainer className="justify-center px-4">
        <NotFoundGlitch
          code="404"
          title="Grup çalışma alanı bulunamadı"
          description="Bu grup silinmiş veya davet bağlantısı yenilenmiş olabilir."
          homeLabel="Gruplara Dön"
          onHome={() => router.replace('/groups')}
        />
      </ScreenContainer>
    );
  }

  const groupAccent = group.accentColor ?? '#10B981';

  const { transfers, myBalanceMinor, totalSpendMinor } = computeGroupSummary(
    group,
    currentUserId,
  );

  return (
    <ScreenContainer scrollable>
      {/* Top Navigation */}
      <View className="flex-row items-center justify-between pt-1">
        <Button variant="ghost" size="sm" onPress={() => router.back()}>
          <ArrowLeft size={16} color="#8A93A6" />
          <Button.Label>Gruplar</Button.Label>
        </Button>
        <View className="flex-row items-center gap-2">
          {group.type === 'trip' || groupStops.length > 0 ? (
            <SpringPressable
              onPress={() => {
                triggerLightHaptic();
                router.push(`/trip/${group.id}` as never);
              }}
              className="flex-row items-center gap-1.5 rounded-full px-3 py-1.5"
              style={{ backgroundColor: '#10B981' }}
            >
              <Plane size={13} color="#03150E" />
              <ZText weight="extrabold" style={{ fontSize: 11, color: '#03150E' }}>
                Seyahat Modu
              </ZText>
            </SpringPressable>
          ) : null}
          <InviteCodeBadge
            code={group.inviteCode}
            approvalRequired={group.approvalRequired}
            onPress={() =>
              showToast(`Davet kodu kopyalandı: ${group.inviteCode}`, 'info')
            }
          />
        </View>
      </View>

      {/* Gradient Group Hero Banner with Clickable Member Stack */}
      <View
        className="rounded-4xl border border-border-strong relative"
        style={{ overflow: 'visible' }}
      >
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            borderRadius: 28,
            overflow: 'hidden',
          }}
        >
          <LinearGradient
            colors={
              isLight
                ? [`${groupAccent}18`, '#FFFFFF']
                : [`${groupAccent}28`, '#0D0F14']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1 }}
          />
        </View>

        <View style={{ padding: 20, gap: 14, overflow: 'visible' }}>
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-1">
              <ZText weight="extrabold" className="text-2xl text-foreground">
                {group.name}
              </ZText>
              <ZText weight="medium" className="text-xs text-muted mt-0.5">
                Toplam Harcama:{' '}
                <CurrencyText
                  amountMinor={totalSpendMinor}
                  currency={group.currency}
                  weight="bold"
                  className="text-xs text-foreground"
                />
              </ZText>
            </View>
            <Chip
              variant="soft"
              color={myBalanceMinor >= 0 ? 'success' : 'danger'}
              size="md"
              className="self-center"
            >
              <Chip.Label>
                <CurrencyText
                  amountMinor={myBalanceMinor}
                  currency={group.currency}
                  showSign
                  weight="extrabold"
                  className={`text-xs ${
                    myBalanceMinor >= 0 ? 'text-primary' : 'text-danger'
                  }`}
                />
              </Chip.Label>
            </Chip>
          </View>

          <View
            className="flex-row items-center justify-between"
            style={{ overflow: 'visible', zIndex: 30 }}
          >
            <AnimatedAvatarGroup
              members={group.members}
              max={4}
              size="sm"
              interactive
              ringColor={isLight ? '#ECFDF5' : '#0B241C'}
              onSelectMember={(member) =>
                router.push({
                  pathname: '/user/[id]',
                  params: { id: member.userId },
                })
              }
            />
            <ZText weight="medium" className="text-[11px] text-muted">
              {group.members.length} üye · Dokunup geçmişi gör
            </ZText>
          </View>

          <View className="gap-2">
            <View className="flex-row gap-2">
              <Button
                variant="primary"
                size="md"
                className="flex-1"
                onPress={() =>
                  openSheet({ type: 'add-expense', defaultGroupId: group.id })
                }
              >
                <Plus size={16} color="#03150E" />
                <Button.Label>Harcama</Button.Label>
              </Button>
              <Button
                variant="secondary"
                size="md"
                className="flex-1"
                onPress={() =>
                  openSheet({ type: 'add-memory', defaultGroupId: group.id })
                }
              >
                <ImagePlus size={16} color="#10B981" />
                <Button.Label>Anı Ekle</Button.Label>
              </Button>
            </View>
            <View className="flex-row gap-2">
              <Button
                variant="secondary"
                size="md"
                className="flex-1"
                onPress={() => router.push('/scan')}
              >
                <Camera size={16} color="#38BDF8" />
                <Button.Label>Fiş</Button.Label>
              </Button>
              <Button
                variant="secondary"
                size="md"
                className="flex-1"
                onPress={() => {
                  triggerLightHaptic();
                  setQrShown(true);
                  setQrModalOpen(true);
                }}
              >
                <QrCode size={16} color={groupAccent} />
                <Button.Label>QR Davet</Button.Label>
              </Button>
            </View>
          </View>

          <ExpandableActionBar
            activeId={tab}
            items={[
              {
                id: 'qr',
                label: 'QR Kod',
                icon: <QrCode size={14} color={groupAccent} />,
                onClick: () => {
                  setQrShown(true);
                  setQrModalOpen(true);
                },
              },
              {
                id: 'memories',
                label: 'Anılar',
                badge: String(groupMemories.length),
                icon: <ImagePlus size={14} color="#38BDF8" />,
                onClick: () => setTab('memories'),
              },
              {
                id: 'security',
                label: 'Renk',
                icon: <Palette size={14} color={groupAccent} />,
                onClick: () => setTab('security'),
              },
            ]}
          />
        </View>
      </View>

      {/* HeroUI Native Tabs: Harcamalar | Rota | Anılar | Sohbet | Denk | Üyeler */}
      <ScrollShadow orientation="horizontal" size={22}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Tabs value={tab} onValueChange={(v) => setTab(v as GroupTab)} variant="secondary">
            <Tabs.List>
              <Tabs.Indicator />
              {[
                { key: 'expenses', label: `Harcamalar (${group.expenses.length})` },
                { key: 'trip', label: `Rota (${groupStops.length})` },
                { key: 'memories', label: `Anılar (${groupMemories.length})` },
                { key: 'chat', label: `Sohbet (${groupChatCount})` },
                { key: 'balances', label: `Denk (${transfers.length})` },
                { key: 'security', label: `Üyeler (${group.members.length})` },
              ].map((item) => (
                <Tabs.Trigger key={item.key} value={item.key}>
                  <Tabs.Label>{item.label}</Tabs.Label>
                </Tabs.Trigger>
              ))}
            </Tabs.List>
          </Tabs>
        </ScrollView>
      </ScrollShadow>

      {tab === 'memories' ? <GroupMemoriesWall groupId={group.id} /> : null}

      {tab === 'chat' ? <GroupChatPanel group={group} /> : null}

      {tab === 'expenses' ? (
        <View className="gap-2.5">
          {group.expenses.length === 0 ? (
            <Card className="bg-surface border border-border rounded-3xl p-6 items-center gap-1.5">
              <ZText weight="bold" className="text-sm text-foreground">
                Henüz harcama yok
              </ZText>
              <ZText weight="medium" className="text-xs text-muted text-center">
                Yukarıdaki butona basarak ilk ortak masrafı girebilirsin.
              </ZText>
            </Card>
          ) : (
            group.expenses.map((expense, idx) => (
              <MotionCard key={expense.id} index={idx}>
                <ExpenseRow
                  expense={expense}
                  members={group.members}
                  currentUserId={currentUserId}
                />
              </MotionCard>
            ))
          )}
        </View>
      ) : null}

      {/* Collaborative Itinerary & Map Route Tab (Screen 7 — Gezi Rotası) */}
      {tab === 'trip' ? (
        <View className="gap-3.5">
          {/* Sunset Route Hero Banner + Gezi Özeti Paylaş */}
          <View className="rounded-3xl overflow-hidden border border-border relative" style={{ height: 158 }}>
            <Image
              source={ROUTE_HERO_IMAGE}
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
                width: '100%',
                height: '100%',
              }}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['rgba(6, 10, 14, 0.86)', 'rgba(6, 10, 14, 0.45)', 'rgba(6, 10, 14, 0.72)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View className="flex-1 p-4 justify-between">
              <View className="flex-row items-center justify-between">
                <View
                  className="flex-row items-center gap-1.5 rounded-full px-2.5 py-1"
                  style={{
                    backgroundColor: 'rgba(6, 10, 14, 0.62)',
                    borderWidth: 1,
                    borderColor: 'rgba(52, 211, 153, 0.42)',
                  }}
                >
                  <HardDriveDownload size={11} color="#34D399" />
                  <ZText weight="bold" style={{ fontSize: 10, color: '#6EE7B7' }}>
                    Offline Hazır (18 MB)
                  </ZText>
                </View>

                <SpringPressable
                  onPress={() => {
                    triggerLightHaptic();
                    setTripSummaryOpen(true);
                  }}
                  className="rounded-full bg-white px-3 py-1 flex-row items-center gap-1"
                >
                  <Share2 size={11} color="#06140E" />
                  <ZText weight="bold" style={{ fontSize: 10, color: '#06140E' }}>
                    Gezi Özeti Paylaş
                  </ZText>
                </SpringPressable>
              </View>

              <View>
                <ZText weight="extrabold" className="text-lg" style={{ color: '#FFFFFF' }}>
                  {group.name} Rotası
                </ZText>
                <ZText
                  weight="medium"
                  style={{ fontSize: 11, color: 'rgba(255, 255, 255, 0.85)' }}
                >
                  {Math.max(1, dayNumbers.length)} Gün · {groupStops.length} Mekan · Toplam{' '}
                  {formatMinorUnits(totalSpendMinor, group.currency, 'tr-TR')}
                </ZText>
              </View>
            </View>
          </View>

          <ZelroVectorMap
            places={places.filter((p) =>
              visibleStops.some(
                (s) =>
                  Math.abs(s.latitude - p.latitude) < 0.08 &&
                  Math.abs(s.longitude - p.longitude) < 0.08,
              ),
            )}
            friends={[]}
            routeStops={visibleStops}
            center={mapCenter}
            zoom={11.5}
            height={210}
          />

          <View className="flex-row items-center justify-between gap-2">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1 flex-1">
              <View className="flex-row gap-2 px-1">
                <SpringPressable
                  onPress={() => {
                    triggerLightHaptic();
                    setDayFilter('all');
                  }}
                  className={`rounded-full px-3 py-1.5 border ${
                    dayFilter === 'all'
                      ? 'bg-accent border-accent'
                      : 'bg-surface-secondary border-border'
                  }`}
                >
                  <ZText
                    weight="bold"
                    style={
                      dayFilter === 'all'
                        ? { color: '#03150E', fontSize: 11 }
                        : { fontSize: 11 }
                    }
                    className={dayFilter === 'all' ? '' : 'text-foreground'}
                  >
                    Tümü ({groupStops.length})
                  </ZText>
                </SpringPressable>

                {dayNumbers.map((d) => {
                  const active = dayFilter === d;
                  return (
                    <SpringPressable
                      key={d}
                      onPress={() => {
                        triggerLightHaptic();
                        setDayFilter(d);
                      }}
                      className={`rounded-full px-3 py-1.5 border ${
                        active
                          ? 'bg-accent border-accent'
                          : 'bg-surface-secondary border-border'
                      }`}
                    >
                      <ZText
                        weight="bold"
                        style={
                          active
                            ? { color: '#03150E', fontSize: 11 }
                            : { fontSize: 11 }
                        }
                        className={active ? '' : 'text-foreground'}
                      >
                        {d}. Gün
                      </ZText>
                    </SpringPressable>
                  );
                })}
              </View>
            </ScrollView>

            <Button
              variant="secondary"
              size="sm"
              onPress={() => openSheet({ type: 'extract-place', defaultGroupId: group.id })}
            >
              <Link2 size={13} color="#10B981" />
              <Button.Label>+ Durak</Button.Label>
            </Button>
          </View>

          {visibleStops.length === 0 ? (
            <Card className="bg-surface border border-border rounded-3xl p-6 items-center gap-2">
              <ZText weight="bold" className="text-sm text-foreground">
                Henüz gezi durağı eklenmemiş
              </ZText>
              <ZText weight="medium" className="text-xs text-muted text-center">
                Manuel mekan ekleyerek veya sosyal medya linki paylaşarak ortak rota oluşturabilirsin.
              </ZText>
              <Button
                variant="primary"
                size="sm"
                onPress={() =>
                  openSheet({ type: 'extract-place', defaultGroupId: group.id })
                }
              >
                <Button.Label>Durak Ekle</Button.Label>
              </Button>
            </Card>
          ) : (
            <View className="gap-2.5">
              {visibleStops.map((stop, idx) => {
                const matchedPlace = places.find(
                  (p) => p.title.toLowerCase() === stop.title.toLowerCase(),
                );
                return (
                <MotionCard key={stop.id} index={idx}>
                  <View
                    className="rounded-3xl bg-surface border border-border p-3.5 gap-2.5 overflow-hidden relative"
                  >
                    <SpecularHighlight tintColor={`${CATEGORY_COLOR[stop.category]}55`} />
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-row items-center gap-3 flex-1">
                      <Pressable
                        onPress={() => {
                          triggerLightHaptic();
                          toggleTripStopCompleted(group.id, stop.id);
                        }}
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 12,
                          overflow: 'hidden',
                          backgroundColor: stop.isCompleted
                            ? '#10B981'
                            : CATEGORY_COLOR[stop.category],
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {stop.isCompleted ? (
                          <Check size={17} color="#03150E" strokeWidth={2.8} />
                        ) : matchedPlace?.coverImageUrl ? (
                          <Image
                            source={{ uri: matchedPlace.coverImageUrl }}
                            style={{ width: '100%', height: '100%' }}
                            resizeMode="cover"
                          />
                        ) : (
                          renderCategoryGlyph(stop.category, 16, '#FFFFFF')
                        )}
                      </Pressable>

                      <Pressable
                        onPress={() => {
                          if (matchedPlace) {
                            triggerLightHaptic();
                            router.push({
                              pathname: '/place/[id]',
                              params: { id: matchedPlace.id },
                            });
                          }
                        }}
                        className="flex-1"
                      >
                        <ZText
                          weight="bold"
                          className={`text-sm ${
                            stop.isCompleted ? 'text-muted line-through' : 'text-foreground'
                          }`}
                          numberOfLines={1}
                        >
                          {idx + 1}. {stop.title}
                        </ZText>
                        <View className="flex-row items-center flex-wrap gap-1.5 mt-0.5">
                          <Clock size={11} color="#8B93A7" />
                          <ZText weight="medium" className="text-[11px] text-muted">
                            {stop.dayNumber}. Gün · {stop.timeLabel} · Ekleyen:{' '}
                            {stop.addedByName}
                          </ZText>
                          <View className="flex-row items-center gap-1 rounded-full bg-surface-secondary border border-border px-2 py-0.5">
                            <Navigation size={9} color="#34D399" />
                            <ZText weight="bold" style={{ fontSize: 9 }} className="text-primary">
                              {idx % 2 === 0 ? '🚗 12 dk' : '🚶 7 dk'}
                            </ZText>
                          </View>
                        </View>
                      </Pressable>
                    </View>

                    <ZText weight="extrabold" tabular className="text-xs text-foreground">
                      ~{formatMinorUnits(stop.estimatedCostMinor, group.currency, 'tr-TR')}
                    </ZText>
                  </View>

                  <View className="flex-row items-center justify-between pt-2 border-t border-border">
                    <ZText weight="medium" className="text-[11px] text-muted">
                      {stop.linkedExpenseId
                        ? 'Grup harcaması olarak bölündü'
                        : 'Tahmini durak maliyeti'}
                    </ZText>

                    {stop.linkedExpenseId ? (
                      <Chip
                        variant="soft"
                        color="success"
                        size="sm"
                        className="self-center"
                        onPress={() => {
                          triggerLightHaptic();
                          revertTripStopExpense(group.id, stop.id);
                          showToast(
                            `${stop.title} grup harcamasından geri alındı`,
                            'info',
                          );
                        }}
                      >
                        <Undo2 size={11} color="#10B981" />
                        <Chip.Label>Kasada · Geri Al</Chip.Label>
                      </Chip>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        onPress={() => {
                          convertTripStopToExpense(group.id, stop.id);
                          triggerSuccessHaptic();
                          showToast(
                            `${stop.title} grup harcamalarına eşit bölünerek eklendi`,
                            'success',
                          );
                        }}
                      >
                        <Receipt size={13} color="#10B981" />
                        <Button.Label>Harcamaya Yaz</Button.Label>
                      </Button>
                    )}
                  </View>
                  </View>
                </MotionCard>
                );
              })}
            </View>
          )}

          {/* Sortable Group Prep Checklist */}
          <Card className="bg-surface border border-border rounded-3xl p-4 gap-3">
            <View className="flex-row items-center justify-between">
              <View>
                <ZText weight="extrabold" className="text-sm text-foreground">
                  Grup Görevleri
                </ZText>
                <ZText weight="medium" className="text-[11px] text-muted">
                  Önceliğe göre sırala veya yeni hazırlık görevi ekle
                </ZText>
              </View>
              <Chip variant="soft" color="accent" size="sm">
                <Chip.Label>
                  {tasksForGroup.filter((t) => t.completed).length}/{tasksForGroup.length}
                </Chip.Label>
              </Chip>
            </View>

            <View className="flex-row items-center gap-2">
              <View className="flex-1">
                <InputGroup>
                  <InputGroup.Input
                    value={newTaskTitle}
                    onChangeText={setNewTaskTitle}
                    placeholder="Örn: Yol için termos kahve al..."
                    className="text-xs"
                  />
                </InputGroup>
              </View>
              <Button
                variant="primary"
                size="sm"
                isDisabled={newTaskTitle.trim().length < 2}
                onPress={() => {
                  const created = addGroupTask(group.id, newTaskTitle);
                  if (created) {
                    triggerSuccessHaptic();
                    setNewTaskTitle('');
                    showToast('Grup görevi eklendi', 'success');
                  }
                }}
              >
                <Plus size={14} color="#03150E" />
                <Button.Label>Ekle</Button.Label>
              </Button>
            </View>

            {tasksForGroup.length > 0 ? (
              <SortableList
                items={tasksForGroup}
                getItemLabel={(item) => item.title}
                onItemsChange={(next) =>
                  reorderGroupTasks(
                    group.id,
                    next.map((n) => n.id),
                  )
                }
                renderItemContent={(task) => (
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      toggleGroupTask(task.id);
                    }}
                    className="flex-row items-center gap-2.5"
                  >
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 6,
                        borderWidth: 1.5,
                        borderColor: task.completed ? '#10B981' : '#64748B',
                        backgroundColor: task.completed ? '#10B981' : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {task.completed ? <Check size={12} color="#03150E" strokeWidth={3} /> : null}
                    </View>
                    <View className="flex-1">
                      <ZText
                        weight="bold"
                        className={`text-xs ${task.completed ? 'text-muted line-through' : 'text-foreground'}`}
                        numberOfLines={1}
                      >
                        {task.title}
                      </ZText>
                      <ZText weight="medium" className="text-[10px] text-muted" numberOfLines={1}>
                        {task.detail}
                      </ZText>
                    </View>
                  </Pressable>
                )}
              />
            ) : (
              <ZText weight="medium" className="text-xs text-muted text-center py-1">
                Henüz görev yok. Yukarıdan ekibin için hazırlık maddesi ekleyebilirsin.
              </ZText>
            )}
          </Card>
        </View>
      ) : null}

      {tab === 'balances' ? (
        <View className="gap-3">
          <View className="flex-row items-center justify-between rounded-2xl bg-surface-secondary border border-border px-3.5 py-2.5">
            <View className="flex-row items-center gap-2">
              <ShieldCheck size={15} color="#10B981" />
              <ZText weight="bold" className="text-xs text-foreground">
                Akıllı Mahsuplaşma
              </ZText>
            </View>
            <ZText weight="bold" tabular className="text-[11px] text-primary">
              {transfers.length === 0
                ? 'Borç kalmadı'
                : `${transfers.length} net transfer`}
            </ZText>
          </View>

          <WaveReveal
            revealed={transfers.length === 0}
            type="vertical"
            duration={1.6}
            distortion={26}
            colors={['#10b981', '#34d399', '#38bdf8', '#fbbf24', '#7fd9ee']}
            revealedContent={
              <Card className="bg-surface border border-primary/40 rounded-3xl p-6 items-center gap-3">
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 999,
                    backgroundColor: 'rgba(16, 185, 129, 0.15)',
                    borderWidth: 1,
                    borderColor: 'rgba(52, 211, 153, 0.35)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <CheckCircle2 size={28} color="#10B981" />
                </View>
                <ZText weight="extrabold" className="text-lg text-foreground text-center">
                  Tüm Hesaplar Denk!
                </ZText>
                <ZText weight="medium" className="text-xs text-muted text-center">
                  Bu çalışma alanında bekleyen borç transferi bulunmuyor.
                </ZText>
              </Card>
            }
          >
            <View className="gap-2.5">
              {transfers.map((transfer, idx) => (
                <DebtTransferCard
                  key={`${transfer.fromUserId}-${transfer.toUserId}-${idx}`}
                  transfer={transfer}
                  currency={group.currency}
                  members={group.members}
                  onSettle={() => {
                    recordTransferSettlement(group.id, transfer);
                    triggerSuccessHaptic();
                    showToast(
                      'Hesaplaşma kaydedildi ve denetim akışına işlendi',
                      'success',
                    );
                  }}
                />
              ))}
            </View>
          </WaveReveal>
        </View>
      ) : null}

      {tab === 'security' ? (
        <View className="gap-3">
          {(() => {
            const acceptedAll = knownUsers.filter(
              (u) => u.userId !== currentUserId && friendRelations[u.userId] === 'accepted',
            );
            const invitableFriends = acceptedAll.filter(
              (u) => !group.members.some((m) => m.userId === u.userId),
            );
            if (invitableFriends.length === 0 && acceptedAll.length > 0) return null;
            return (
              <Card className="bg-surface border border-border rounded-3xl p-4 gap-2.5">
                <View className="flex-row items-center justify-between">
                  <ZText weight="bold" className="text-xs text-foreground">
                    Gruba Arkadaş Davet Et
                  </ZText>
                  <ZText weight="semibold" className="text-[11px] text-primary">
                    {invitableFriends.length} hazır
                  </ZText>
                </View>
                {invitableFriends.length > 0 ? (
                  <View className="gap-2">
                    {invitableFriends.map((friend) => (
                      <View
                        key={`invite-${friend.userId}`}
                        className="flex-row items-center justify-between rounded-2xl bg-surface-secondary border border-border px-3 py-2"
                      >
                        <View className="flex-row items-center gap-2.5 flex-1">
                          <MemberAvatarCircle member={friend} size="sm" />
                          <View className="flex-1">
                            <ZText weight="bold" className="text-xs text-foreground" numberOfLines={1}>
                              {friend.firstName} {friend.lastName}
                            </ZText>
                            <ZText weight="medium" className="text-[10px] text-muted">
                              @{friend.username} · {friend.publicId}
                            </ZText>
                          </View>
                        </View>
                        <Button
                          variant="primary"
                          size="sm"
                          onPress={() => {
                            inviteFriendToGroup(group.id, friend.userId);
                            triggerSuccessHaptic();
                            showToast(
                              `${friend.firstName} ${friend.lastName} gruba eklendi`,
                              'success',
                            );
                          }}
                        >
                          <UserPlus size={13} color="#03150E" />
                          <Button.Label>Gruba Ekle</Button.Label>
                        </Button>
                      </View>
                    ))}
                  </View>
                ) : (
                  <ZText weight="medium" className="text-xs text-muted">
                    Önce aşağıdan arkadaş ekleyip ardından tek dokunuşla bu gruba dahil edebilirsin.
                  </ZText>
                )}
              </Card>
            );
          })()}

          <Card className="bg-surface border border-border rounded-3xl p-4 gap-3">
            <ColorPicker
              value={groupAccent}
              onValueChange={(hex) => updateGroupColor(group.id, hex)}
              onValueCommit={(hex) =>
                showToast(`Grup tema rengi ${hex} olarak güncellendi`, 'success')
              }
              label="Grup Tema Rengi"
            />
          </Card>

          <Card className="bg-surface border border-border rounded-3xl p-4 gap-3">
            <View className="flex-row items-center gap-2.5">
              <Lock size={16} color="#10B981" />
              <ZText weight="medium" className="text-xs text-foreground flex-1">
                {group.approvalRequired
                  ? 'Onaylı Katılım Açık: Davet koduyla gelenler yönetici onayı bekler'
                  : 'Anında Katılım Açık'}
              </ZText>
            </View>
            <View className="flex-row gap-2">
              <Button
                variant="secondary"
                size="sm"
                className="flex-1"
                onPress={() => {
                  rotateInviteCode(group.id);
                  showToast('Eski davet kodu iptal edildi, yeni kod üretildi', 'info');
                }}
              >
                <RefreshCw size={14} color="#10B981" />
                <Button.Label>Kodu Sıfırla</Button.Label>
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="flex-1"
                onPress={() => openSheet({ type: 'add-friend' })}
              >
                <UserPlus size={14} color="#03150E" />
                <Button.Label>Arkadaş Ekle</Button.Label>
              </Button>
            </View>
          </Card>

          <ListGroup className="rounded-3xl bg-surface border border-border overflow-hidden">
            {group.members.map((member, idx) => (
              <React.Fragment key={member.userId}>
                {idx > 0 ? <Separator className="mx-4" /> : null}
                <ListGroup.Item
                  onPress={() =>
                    router.push({
                      pathname: '/user/[id]',
                      params: { id: member.userId },
                    })
                  }
                >
                  <ListGroup.ItemPrefix>
                    <MemberAvatarCircle member={member} size="md" showOwnerBadge />
                  </ListGroup.ItemPrefix>
                  <ListGroup.ItemContent>
                    <ListGroup.ItemTitle
                      style={{ fontFamily: 'PlusJakartaSans_700Bold' }}
                      className="text-sm text-foreground"
                    >
                      {member.firstName} {member.lastName}
                    </ListGroup.ItemTitle>
                    <ListGroup.ItemDescription
                      style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                      className="text-xs text-muted"
                    >
                      @{member.username} · {member.publicId}
                    </ListGroup.ItemDescription>
                  </ListGroup.ItemContent>
                  <ListGroup.ItemSuffix>
                    <Chip
                      variant="soft"
                      size="sm"
                      className="self-center"
                      color={
                        member.role === 'owner'
                          ? 'warning'
                          : member.role === 'admin'
                            ? 'accent'
                            : 'default'
                      }
                    >
                      <Chip.Label>{ROLE_TR[member.role]}</Chip.Label>
                    </Chip>
                  </ListGroup.ItemSuffix>
                </ListGroup.Item>
              </React.Fragment>
            ))}
          </ListGroup>
        </View>
      ) : null}

      {/* Animated Group Invite QR Modal */}
      {qrModalOpen ? (
        <Modal
          visible={qrModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setQrModalOpen(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(2, 4, 8, 0.84)',
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 18,
            }}
          >
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setQrModalOpen(false)} />
            <Card className="w-full max-w-[380px] bg-surface border border-border-strong rounded-4xl p-5 items-center gap-4">
              <View className="flex-row items-center justify-between w-full">
                <View>
                  <ZText weight="extrabold" className="text-base text-foreground">
                    Grup Davet QR Kodu
                  </ZText>
                  <ZText weight="medium" className="text-xs text-muted">
                    {group.name} · {group.inviteCode}
                  </ZText>
                </View>
                <Pressable
                  onPress={() => setQrModalOpen(false)}
                  accessibilityLabel="QR Modalını Kapat"
                  className="h-8 w-8 rounded-full bg-surface-secondary items-center justify-center"
                >
                  <X size={16} color="#94A3B8" />
                </Pressable>
              </View>

              <AnimatedQrCode
                value={`https://zelro.app/invite/${group.inviteCode}`}
                shown={qrShown}
                variant="swarm"
                size={218}
              />

              <View className="flex-row gap-2 w-full">
                <View className="flex-1">
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => {
                      triggerLightHaptic();
                      setQrShown((s) => !s);
                    }}
                  >
                    <Button.Label>{qrShown ? 'Kodu Gizle' : 'Kodu Göster'}</Button.Label>
                  </Button>
                </View>
                <View className="flex-1">
                  <Button
                    variant="primary"
                    size="sm"
                    onPress={() => {
                      triggerSuccessHaptic();
                      showToast(`Davet kodu paylaşıma hazır: ${group.inviteCode}`, 'success');
                      setQrModalOpen(false);
                    }}
                  >
                    <Button.Label>Tamam</Button.Label>
                  </Button>
                </View>
              </View>
            </Card>
          </View>
        </Modal>
      ) : null}

      {/* Shareable Trip Summary Poster Card Modal */}
      {tripSummaryOpen ? (
        <Modal
          visible={tripSummaryOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setTripSummaryOpen(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(2, 4, 8, 0.86)',
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 18,
            }}
          >
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setTripSummaryOpen(false)} />
            <Card className="w-full max-w-[385px] bg-surface border border-primary/40 rounded-4xl p-5 gap-4">
              <View className="flex-row items-center justify-between">
                <View>
                  <ZText weight="extrabold" className="text-base text-foreground">
                    {group.name} Özeti
                  </ZText>
                  <ZText weight="medium" className="text-xs text-muted">
                    {groupStops.length} durak · {groupMemories.length} anı karesi
                  </ZText>
                </View>
                <Pressable
                  onPress={() => setTripSummaryOpen(false)}
                  accessibilityLabel="Gezi Özetini Kapat"
                  className="h-8 w-8 rounded-full bg-surface-secondary items-center justify-center"
                >
                  <X size={16} color="#94A3B8" />
                </Pressable>
              </View>

              <View className="rounded-3xl bg-surface-secondary border border-border p-4 items-center gap-1">
                <ZText weight="medium" className="text-[11px] uppercase tracking-wider text-muted">
                  Toplam Grup Harcaması
                </ZText>
                <AnimatedNumber
                  value={totalSpendMinor}
                  format={(v) => formatMinorUnits(Math.round(v), group.currency, 'tr-TR')}
                  fontSize={28}
                  color="#10B981"
                />
              </View>

              {groupMemories.length > 0 ? (
                <View className="flex-row gap-2">
                  {groupMemories.slice(0, 3).map((mem) => (
                    <Image
                      key={mem.id}
                      source={{ uri: mem.photoUrl }}
                      style={{ flex: 1, height: 74, borderRadius: 14 }}
                      resizeMode="cover"
                    />
                  ))}
                </View>
              ) : null}

              <View className="items-center gap-2 pt-1">
                <AnimatedQrCode
                  value={`https://zelro.app/invite/${group.inviteCode}`}
                  shown
                  variant="swarm"
                  size={146}
                />
                <ZText weight="bold" className="text-[11px] text-muted">
                  Gruba katıl · {group.inviteCode}
                </ZText>
              </View>

              <Button
                variant="primary"
                size="md"
                onPress={() => {
                  triggerSuccessHaptic();
                  showToast(`${group.name} gezi özeti kartı paylaşıma hazır`, 'success');
                  setTripSummaryOpen(false);
                }}
              >
                <Share2 size={14} color="#03150E" />
                <Button.Label>Kartı Paylaş</Button.Label>
              </Button>
            </Card>
          </View>
        </Modal>
      ) : null}
    </ScreenContainer>
  );
}
