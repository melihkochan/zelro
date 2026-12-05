import { formatMinorUnits } from '@zelro/shared';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import {
  Alert,
  Button,
  Card,
  Chip,
  InputGroup,
  SkeletonGroup,
  Switch,
} from 'heroui-native';
import {
  ArrowLeft,
  Camera,
  Check,
  Image as ImageIcon,
  MapPin,
  Plus,
  Sparkles,
  User,
  Zap,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import {
  AgentProgress,
  ReasoningText,
} from '@/components/motion/AgentLoadingStates';
import { MemberAvatarCircle } from '@/components/motion/AnimatedAvatarGroup';
import { BeuiLoader } from '@/components/motion/BeuiLoader';
import { MotionCard } from '@/components/motion/MotionPrimitives';
import { MerchantIcon } from '@/components/ui/MerchantIcon';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { ZText } from '@/components/ui/ZText';
import { useDemoWorkspaceStore } from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/lib/haptics';

interface ParsedReceiptItem {
  id: string;
  name: string;
  amountMinor: number;
  shared: boolean;
  excludedMemberIds?: string[];
}

const INITIAL_PARSED_ITEMS: ParsedReceiptItem[] = [
  { id: 'item-1', name: 'Süt 1L (x2)', amountMinor: 4_250, shared: true },
  { id: 'item-2', name: 'Filtre Kahve Çekirdeği', amountMinor: 32_000, shared: true },
  { id: 'item-3', name: 'Kağıt Havlu 12lı', amountMinor: 11_500, shared: true },
  { id: 'item-4', name: 'Kişisel Saç Bakım Şampuanı', amountMinor: 18_500, shared: false },
];

export default function ReceiptScannerScreen() {
  const {
    currentUserId,
    groups,
    tripStops,
    addReceiptSplitExpense,
    extractAndSavePlace,
    openSheet,
    showToast,
  } = useDemoWorkspaceStore();
  const [stage, setStage] = useState<'scanner' | 'scanning' | 'split'>('scanner');
  const [selectedGroupId, setSelectedGroupId] = useState(groups[0]?.id ?? '');
  const [merchantName, setMerchantName] = useState('Ortak Market Fişi');
  const [customItemName, setCustomItemName] = useState('');
  const [customItemPrice, setCustomItemPrice] = useState('');
  const [items, setItems] = useState<ParsedReceiptItem[]>(INITIAL_PARSED_ITEMS);
  const [receiptPhotoUri, setReceiptPhotoUri] = useState<string | null>(null);
  const [flashOn, setFlashOn] = useState(false);
  const [pinMerchantToMap, setPinMerchantToMap] = useState(true);

  useEffect(() => {
    if (!selectedGroupId && groups[0]?.id) {
      setSelectedGroupId(groups[0].id);
    }
  }, [groups, selectedGroupId]);

  const pickReceiptImage = async () => {
    triggerLightHaptic();
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.75,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      setReceiptPhotoUri(res.assets[0].uri);
      showToast('Fiş görseli tarayıcıya yüklendi', 'info');
    }
  };

  const laserY = useSharedValue(0);

  useEffect(() => {
    laserY.value = withRepeat(
      withTiming(190, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [laserY]);

  const laserStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: laserY.value }],
  }));

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) ?? groups[0],
    [groups, selectedGroupId],
  );

  const sharedItems = items.filter((i) => i.shared);
  const personalItems = items.filter((i) => !i.shared);
  const sharedTotalMinor = sharedItems.reduce((sum, i) => sum + i.amountMinor, 0);
  const personalTotalMinor = personalItems.reduce((sum, i) => sum + i.amountMinor, 0);
  const estimatedKdvMinor = Math.round(sharedTotalMinor * 0.1);

  const myShareMinor = useMemo(() => {
    if (!selectedGroup || sharedTotalMinor <= 0) return 0;
    let total = 0;
    for (const item of sharedItems) {
      const excluded = new Set(item.excludedMemberIds ?? []);
      const includedMembers = selectedGroup.members.filter(
        (m) => !excluded.has(m.userId),
      );
      if (includedMembers.length === 0) continue;
      if (includedMembers.some((m) => m.userId === currentUserId)) {
        total += Math.round(item.amountMinor / includedMembers.length);
      }
    }
    return total;
  }, [selectedGroup, sharedItems, sharedTotalMinor, currentUserId]);

  const startScan = () => {
    triggerLightHaptic();
    setStage('scanning');
    setTimeout(() => {
      triggerSuccessHaptic();
      setStage('split');
    }, 750);
  };

  const toggleItem = (id: string) => {
    triggerLightHaptic();
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, shared: !item.shared } : item,
      ),
    );
  };

  const toggleItemMember = (itemId: string, userId: string) => {
    if (!selectedGroup) return;
    triggerLightHaptic();
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const excluded = new Set(item.excludedMemberIds ?? []);
        if (excluded.has(userId)) {
          excluded.delete(userId);
        } else if (selectedGroup.members.length - excluded.size > 1) {
          excluded.add(userId);
        }
        return { ...item, excludedMemberIds: Array.from(excluded) };
      }),
    );
  };

  const handleConfirm = () => {
    if (!selectedGroup || sharedItems.length === 0) return;
    const cleanMerchant = merchantName.trim() || 'Ortak Market Fişi';
    addReceiptSplitExpense({
      groupId: selectedGroup.id,
      merchant: cleanMerchant,
      sharedItems: sharedItems.map((i) => ({ name: i.name, amountMinor: i.amountMinor })),
      personalItems: personalItems.map((i) => ({
        name: i.name,
        amountMinor: i.amountMinor,
      })),
    });

    if (pinMerchantToMap) {
      const groupStop = tripStops.find((s) => s.groupId === selectedGroup.id);
      const lat = groupStop ? Number((groupStop.latitude + 0.002).toFixed(4)) : 41.0082;
      const lon = groupStop ? Number((groupStop.longitude + 0.002).toFixed(4)) : 28.9784;
      extractAndSavePlace({
        url: `https://maps.google.com/?q=${lat},${lon}`,
        title: cleanMerchant,
        city: groupStop ? selectedGroup.name.split(' ')[0] ?? 'Türkiye' : 'Türkiye',
        neighborhood: 'Fiş Konumu',
        category: 'landmark',
        aiSummary:
          'Fiş taramadan otomatik eklendi: ortak market alışverişi durağı ve kalem geçmişi.',
        estimatedCostMinor: myShareMinor || Math.round(sharedTotalMinor / 2),
        latitude: lat,
        longitude: lon,
        groupId: selectedGroup.id,
        dayNumber: 1,
      });
    }

    triggerSuccessHaptic();
    showToast(
      `${cleanMerchant} fişinden ${sharedItems.length} ortak kalem ${selectedGroup.name} grubuna bölündü`,
      'success',
    );
    router.back();
  };

  return (
    <ScreenContainer scrollable>
      {/* Top Bar */}
      <View className="flex-row items-center justify-between pt-1">
        <Button variant="ghost" size="sm" onPress={() => router.back()}>
          <ArrowLeft size={16} color="#8B93A7" />
          <Button.Label>İptal</Button.Label>
        </Button>

        <View className="flex-row items-center gap-2">
          <Chip variant="soft" color="success" size="sm" className="self-center">
            <Sparkles size={12} color="#10B981" />
            <Chip.Label>AI FİŞ OCR</Chip.Label>
          </Chip>

          <Pressable
            onPress={() => {
              triggerLightHaptic();
              setFlashOn((f) => !f);
            }}
            accessibilityLabel="Flaş Aç Kapa"
            className={`h-8 w-8 rounded-full border items-center justify-center ${
              flashOn
                ? 'bg-amber-500/20 border-amber-400/50'
                : 'bg-surface-secondary border-border'
            }`}
          >
            <Zap size={14} color={flashOn ? '#FBBF24' : '#94A3B8'} />
          </Pressable>
        </View>
      </View>

      <View className="gap-1">
        <ZText weight="extrabold" className="text-2xl text-foreground tracking-tight">
          {stage === 'split'
            ? 'Kalem Bazlı Bölüşüm'
            : 'Fiş Tara'}
        </ZText>
        <ZText weight="medium" className="text-xs text-muted">
          {stage === 'split'
            ? 'Ortak ürünleri işaretle, avatarlara dokunup kişi bazlı böl'
            : 'Fişi çerçeve içine al; kalemler ve KDV otomatik ayrıştırılsın'}
        </ZText>
      </View>

      {stage !== 'split' ? (
        <View className="gap-4">
          {/* Camera Viewfinder with Neon Emerald Corner Brackets */}
          <View className="rounded-4xl bg-[#070B11] border border-border-strong p-6 items-center justify-center overflow-hidden relative">
            {/* Corner Brackets */}
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 14,
                left: 14,
                width: 22,
                height: 22,
                borderTopWidth: 2.5,
                borderLeftWidth: 2.5,
                borderColor: '#10B981',
                borderTopLeftRadius: 8,
              }}
            />
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 14,
                right: 14,
                width: 22,
                height: 22,
                borderTopWidth: 2.5,
                borderRightWidth: 2.5,
                borderColor: '#10B981',
                borderTopRightRadius: 8,
              }}
            />
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                bottom: 14,
                left: 14,
                width: 22,
                height: 22,
                borderBottomWidth: 2.5,
                borderLeftWidth: 2.5,
                borderColor: '#10B981',
                borderBottomLeftRadius: 8,
              }}
            />
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                bottom: 14,
                right: 14,
                width: 22,
                height: 22,
                borderBottomWidth: 2.5,
                borderRightWidth: 2.5,
                borderColor: '#10B981',
                borderBottomRightRadius: 8,
              }}
            />

            {receiptPhotoUri ? (
              <View className="w-full max-w-[300px] h-[230px] rounded-2xl overflow-hidden relative">
                <Image
                  source={{ uri: receiptPhotoUri }}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="cover"
                />
                <Animated.View
                  style={[
                    laserStyle,
                    {
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 12,
                      height: 3,
                      backgroundColor: '#10B981',
                      shadowColor: '#10B981',
                      shadowOpacity: 0.9,
                      shadowRadius: 10,
                    },
                  ]}
                />
              </View>
            ) : (
              <View className="w-full max-w-[300px] rounded-2xl bg-[#F4F1EA] p-5 gap-2.5 relative overflow-hidden">
                <View className="items-center border-b border-dashed border-black/20 pb-2.5">
                  <ZText weight="extrabold" className="text-sm text-black">
                    ÖRNEK FİŞ ÖNİZLEME
                  </ZText>
                  <ZText weight="medium" className="text-[10px] text-black/60">
                    TARAMA SONRASINDA DÜZENLENEBİLİR
                  </ZText>
                </View>

                {INITIAL_PARSED_ITEMS.map((item) => (
                  <View
                    key={item.id}
                    className="flex-row items-center justify-between"
                  >
                    <ZText weight="medium" className="text-xs text-black/80 flex-1 pr-2">
                      {item.name}
                    </ZText>
                    <ZText weight="bold" tabular className="text-xs text-black">
                      {formatMinorUnits(item.amountMinor, 'TRY', 'tr-TR')}
                    </ZText>
                  </View>
                ))}

                <View className="flex-row items-center justify-between border-t border-dashed border-black/25 pt-2 mt-1">
                  <ZText weight="extrabold" className="text-xs text-black">
                    TOPLAM
                  </ZText>
                  <ZText weight="extrabold" tabular className="text-sm text-black">
                    {formatMinorUnits(
                      INITIAL_PARSED_ITEMS.reduce((s, i) => s + i.amountMinor, 0),
                      'TRY',
                      'tr-TR',
                    )}
                  </ZText>
                </View>

                <Animated.View
                  style={[
                    laserStyle,
                    {
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 12,
                      height: 3,
                      backgroundColor: '#10B981',
                      shadowColor: '#10B981',
                      shadowOpacity: 0.9,
                      shadowRadius: 10,
                    },
                  ]}
                />
              </View>
            )}
          </View>

          {stage === 'scanning' ? (
            <View className="gap-3">
              <Alert status="success" className="rounded-2xl">
                <Alert.Indicator>
                  <BeuiLoader variant="random" size={18} color="#10B981" />
                </Alert.Indicator>
                <Alert.Content>
                  <Alert.Title>AI Fiş OCR Çalışıyor</Alert.Title>
                  <View className="gap-1 pt-0.5">
                    <ReasoningText
                      phrases={[
                        'Fiş görseli okunuyor',
                        'Kalemler ayrıştırılıyor',
                        'Kuruş hassasiyetli bölüşüm hazırlanıyor',
                      ]}
                      variant="swap"
                      color="#10B981"
                    />
                    <AgentProgress label="Taranıyor" initialSeconds={0} running />
                  </View>
                </Alert.Content>
              </Alert>

              <SkeletonGroup
                isLoading
                variant="shimmer"
                animation={{
                  shimmer: {
                    duration: 1400,
                    highlightColor: 'rgba(16, 185, 129, 0.24)',
                  },
                }}
                className="gap-2"
              >
                {[0, 1, 2].map((idx) => (
                  <View
                    key={idx}
                    className="flex-row items-center justify-between rounded-2xl bg-surface border border-border px-4 py-3"
                  >
                    <View className="flex-row items-center gap-3 flex-1">
                      <SkeletonGroup.Item className="h-6 w-6 rounded-lg" />
                      <View className="flex-1 gap-1.5">
                        <SkeletonGroup.Item className="h-3.5 w-2/3 rounded-md" />
                        <SkeletonGroup.Item className="h-2.5 w-1/3 rounded-md" />
                      </View>
                    </View>
                    <SkeletonGroup.Item className="h-4 w-16 rounded-md" />
                  </View>
                ))}
              </SkeletonGroup>
            </View>
          ) : null}

          <View className="gap-2">
            <Button
              variant="primary"
              size="lg"
              isDisabled={stage === 'scanning'}
              onPress={startScan}
            >
              {stage === 'scanning' ? (
                <BeuiLoader variant="random" size={18} color="#03150E" />
              ) : (
                <Camera size={18} color="#03150E" />
              )}
              <Button.Label>
                {stage === 'scanning'
                  ? 'Kalemler AI ile Ayrıştırılıyor...'
                  : 'Fişi Tara ve Kalemleri Ayır'}
              </Button.Label>
            </Button>

            <Button
              variant="secondary"
              size="md"
              onPress={() => void pickReceiptImage()}
            >
              <ImageIcon size={16} color="#10B981" />
              <Button.Label>
                {receiptPhotoUri ? 'Başka Fiş Fotoğrafı Seç' : 'Galeriden Fiş Seç'}
              </Button.Label>
            </Button>
          </View>
        </View>
      ) : (
        <View className="gap-4">
          {/* Merchant Header (Editable) */}
          <Card className="bg-surface border border-border rounded-3xl p-4 gap-3">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-3 flex-1 pr-2">
                <MerchantIcon merchantKey={merchantName.toLowerCase()} size={42} />
                <View className="flex-1">
                  <ZText weight="bold" className="text-sm text-foreground">
                    {merchantName || 'Ortak Market Fişi'}
                  </ZText>
                  <ZText weight="medium" className="text-xs text-muted">
                    AI Ayrıştırma · {items.length} kalem · KDV dahil
                  </ZText>
                </View>
              </View>
              <Chip variant="soft" color="success" size="sm" className="self-center">
                <Chip.Label>{sharedItems.length} Ortak</Chip.Label>
              </Chip>
            </View>
            <InputGroup>
              <InputGroup.Input
                value={merchantName}
                onChangeText={setMerchantName}
                placeholder="Mağaza / Mekan adı (Örn: Akçakoca Sahil Market)"
                className="text-xs"
              />
            </InputGroup>
          </Card>

          {/* Target Group Chips or Empty Group CTA */}
          {groups.length === 0 ? (
            <View className="rounded-3xl bg-surface border border-primary/35 p-4 items-center gap-2.5">
              <ZText weight="bold" className="text-sm text-foreground text-center">
                Kalemleri yazacağın grup henüz yok
              </ZText>
              <ZText weight="medium" className="text-xs text-muted text-center">
                Önce bir grup oluşturup ardından ortak fiş kalemlerini bölebilirsin.
              </ZText>
              <Button
                variant="primary"
                size="sm"
                onPress={() => openSheet({ type: 'create-group' })}
              >
                <Button.Label>Önce Grup Oluştur</Button.Label>
              </Button>
            </View>
          ) : (
            <View className="gap-1.5">
              <ZText weight="bold" className="text-xs text-muted">
                ORTAK KALEMLERİ HANGİ GRUBA YAZALIM?
              </ZText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1">
                <View className="flex-row gap-2 px-1">
                  {groups.map((g) => {
                    const active = g.id === selectedGroup?.id;
                    return (
                      <Chip
                        key={g.id}
                        variant={active ? 'primary' : 'soft'}
                        color={active ? 'accent' : 'default'}
                        size="md"
                        onPress={() => {
                          triggerLightHaptic();
                          setSelectedGroupId(g.id);
                        }}
                      >
                        <Chip.Label>{g.name}</Chip.Label>
                      </Chip>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          )}

          {/* Interactive Item Cards with Per-Row Avatar Split Selector (Flat Pressables) */}
          <View className="gap-2.5">
            {items.map((item, idx) => {
              const excluded = new Set(item.excludedMemberIds ?? []);
              const activeMembers = selectedGroup
                ? selectedGroup.members.filter((m) => !excluded.has(m.userId))
                : [];
              return (
                <MotionCard key={item.id} index={idx}>
                  <View
                    className={`rounded-3xl border p-3.5 gap-2.5 ${
                      item.shared
                        ? 'bg-surface border-primary/40'
                        : 'bg-surface border-border opacity-80'
                    }`}
                  >
                    <Pressable
                      onPress={() => toggleItem(item.id)}
                      className="flex-row items-center justify-between gap-3"
                    >
                      <View className="flex-row items-center gap-3 flex-1">
                        <View
                          className={`h-6 w-6 rounded-lg items-center justify-center border ${
                            item.shared
                              ? 'bg-primary border-primary'
                              : 'bg-surface-secondary border-border-strong'
                          }`}
                        >
                          {item.shared ? (
                            <Check size={14} color="#03150E" strokeWidth={3} />
                          ) : (
                            <User size={12} color="#8B93A7" />
                          )}
                        </View>

                        <View className="flex-1">
                          <ZText weight="bold" className="text-sm text-foreground">
                            {item.name}
                          </ZText>
                          <ZText
                            weight="semibold"
                            className={`text-[11px] ${
                              item.shared ? 'text-primary' : 'text-muted'
                            }`}
                          >
                            {item.shared
                              ? `${activeMembers.length} kişi paylaşıyor`
                              : 'Kişisel harcamam (gruba yazılmaz)'}
                          </ZText>
                        </View>
                      </View>

                      <ZText weight="extrabold" tabular className="text-sm text-foreground">
                        {formatMinorUnits(item.amountMinor, 'TRY', 'tr-TR')}
                      </ZText>
                    </Pressable>

                    {item.shared && selectedGroup ? (
                      <View className="flex-row items-center flex-wrap gap-2 pt-2 border-t border-border">
                        <ZText weight="medium" className="text-[10px] text-muted mr-1">
                          Bölüşenler:
                        </ZText>
                        {selectedGroup.members.map((member) => {
                          const included = !excluded.has(member.userId);
                          return (
                            <Pressable
                              key={`${item.id}-${member.userId}`}
                              onPress={() => toggleItemMember(item.id, member.userId)}
                              accessibilityLabel={`${item.name} · ${member.firstName}`}
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 5,
                                paddingRight: 8,
                                paddingLeft: 3,
                                paddingVertical: 3,
                                borderRadius: 999,
                                borderWidth: 1,
                                borderColor: included
                                  ? 'rgba(16, 185, 129, 0.5)'
                                  : 'rgba(148, 163, 184, 0.2)',
                                backgroundColor: included
                                  ? 'rgba(16, 185, 129, 0.14)'
                                  : 'transparent',
                                opacity: included ? 1 : 0.45,
                              }}
                            >
                              <MemberAvatarCircle member={member} size="xs" />
                              <ZText weight="bold" style={{ fontSize: 10 }} className="text-foreground">
                                {member.firstName}
                              </ZText>
                            </Pressable>
                          );
                        })}
                      </View>
                    ) : null}
                  </View>
                </MotionCard>
              );
            })}
          </View>

          {/* Add Custom Receipt Item Row */}
          <View className="rounded-3xl bg-surface border border-border p-3 gap-2">
            <ZText weight="bold" className="text-[11px] text-muted uppercase">
              + MANUEL KALEM EKLE
            </ZText>
            <View className="flex-row items-center gap-2">
              <View className="flex-1">
                <InputGroup>
                  <InputGroup.Input
                    value={customItemName}
                    onChangeText={setCustomItemName}
                    placeholder="Ürün adı..."
                    className="text-xs"
                  />
                </InputGroup>
              </View>
              <View style={{ width: 92 }}>
                <InputGroup>
                  <InputGroup.Input
                    value={customItemPrice}
                    onChangeText={setCustomItemPrice}
                    keyboardType="decimal-pad"
                    placeholder="₺"
                    className="text-xs"
                  />
                </InputGroup>
              </View>
              <Button
                variant="secondary"
                size="sm"
                onPress={() => {
                  const num = Number(customItemPrice.replace(',', '.').replace(/[^0-9.]/g, '')) || 0;
                  const amtMinor = Math.round(num * 100);
                  if (!customItemName.trim() || amtMinor <= 0) return;
                  triggerLightHaptic();
                  setItems((prev) => [
                    {
                      id: `item-${Date.now()}`,
                      name: customItemName.trim(),
                      amountMinor: amtMinor,
                      shared: true,
                    },
                    ...prev,
                  ]);
                  setCustomItemName('');
                  setCustomItemPrice('');
                }}
              >
                <Plus size={14} color="#10B981" />
              </Button>
            </View>
          </View>

          {/* Golden Bridge A.2: Fişten Haritaya Anı Pini */}
          <View className="rounded-3xl bg-surface border border-border p-3.5 flex-row items-center justify-between gap-3">
            <View className="flex-row items-center gap-2.5 flex-1">
              <View className="h-9 w-9 rounded-2xl bg-emerald-500/15 items-center justify-center">
                <MapPin size={17} color="#10B981" />
              </View>
              <View className="flex-1">
                <ZText weight="bold" className="text-xs text-foreground">
                  {merchantName || 'Fiş Mekanı'}&apos;nı Haritana Ekle
                </ZText>
                <ZText weight="medium" className="text-[10px] text-muted">
                  Fiş konumu Keşif haritana otomatik pinlensin
                </ZText>
              </View>
            </View>
            <Switch
              isSelected={pinMerchantToMap}
              onSelectedChange={() => {
                triggerLightHaptic();
                setPinMerchantToMap((v) => !v);
              }}
            />
          </View>

          {/* Split Summary Footer */}
          <Card className="bg-surface border border-border-strong rounded-3xl p-4 gap-2.5">
            <View className="flex-row justify-between">
              <ZText weight="medium" className="text-xs text-muted">
                Ortak Gruba Yazılacak (KDV ~{formatMinorUnits(estimatedKdvMinor, 'TRY', 'tr-TR')})
              </ZText>
              <ZText weight="bold" tabular className="text-xs text-foreground">
                {formatMinorUnits(sharedTotalMinor, 'TRY', 'tr-TR')}
              </ZText>
            </View>
            <View className="flex-row justify-between">
              <ZText weight="medium" className="text-xs text-muted">
                Kişisel (Hariç Tutulan)
              </ZText>
              <ZText weight="bold" tabular className="text-xs text-muted">
                {formatMinorUnits(personalTotalMinor, 'TRY', 'tr-TR')}
              </ZText>
            </View>
            <View className="h-[1px] bg-border" />
            <View className="flex-row justify-between items-center">
              <ZText weight="bold" className="text-sm text-foreground">
                Senin Kişi Başı Payın
              </ZText>
              <ZText weight="extrabold" tabular className="text-lg text-primary">
                {formatMinorUnits(myShareMinor, 'TRY', 'tr-TR')}
              </ZText>
            </View>
          </Card>

          <View className="gap-2">
            <Button
              variant="primary"
              size="lg"
              isDisabled={!selectedGroup || sharedItems.length === 0}
              onPress={handleConfirm}
            >
              <Button.Label>Onayla ve Gruba Kaydet</Button.Label>
            </Button>
            <Pressable
              onPress={() => setStage('scanner')}
              className="items-center py-2"
            >
              <ZText weight="semibold" className="text-xs text-muted">
                Yeni Fiş Tara
              </ZText>
            </Pressable>
          </View>
        </View>
      )}
    </ScreenContainer>
  );
}
