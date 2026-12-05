import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Button, Chip, ListGroup, Separator } from 'heroui-native';
import {
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  BarChart2,
  Check,
  Compass,
  Crown,
  Keyboard,
  LayoutGrid,
  Mic,
  Plus,
  Receipt,
  RefreshCw,
  Sparkles,
  Target,
  Users,
  Wallet,
  X,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUniwind } from 'uniwind';
import { ZText } from '@/components/ui/ZText';
import { useDemoWorkspaceStore } from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/lib/haptics';

const LIQUID_ORB_IMAGE = require('../assets/images/zelro-ai-orb.jpg');

interface QuickTopic {
  id: string;
  label: string;
  prompt: string;
  color: string;
  renderIcon: (color: string) => React.ReactNode;
}

const QUICK_TOPICS: QuickTopic[] = [
  {
    id: 'tp-spend',
    label: 'Harcama Analizi',
    prompt: 'Bu ay en çok nereye harcadım?',
    color: '#34D399',
    renderIcon: (c) => <BarChart2 size={13} color={c} />,
  },
  {
    id: 'tp-budget',
    label: 'Bütçe Planla',
    prompt: 'Gezi bütçemiz kişi başı ne?',
    color: '#38BDF8',
    renderIcon: (c) => <Wallet size={13} color={c} />,
  },
  {
    id: 'tp-route',
    label: 'Akçakoca Rotası',
    prompt: 'Hafta sonu Akçakoca rotası oluştur',
    color: '#10B981',
    renderIcon: (c) => <Compass size={13} color={c} />,
  },
  {
    id: 'tp-subs',
    label: 'Abonelik Tara',
    prompt: 'Hangi aboneliklere para verdim?',
    color: '#A78BFA',
    renderIcon: (c) => <RefreshCw size={13} color={c} />,
  },
  {
    id: 'tp-friends',
    label: 'Borç Özeti',
    prompt: 'Arkadaşlarımla hesaplaşmamız ne?',
    color: '#F59E0B',
    renderIcon: (c) => <Users size={13} color={c} />,
  },
  {
    id: 'tp-goal',
    label: 'Hedef Kur',
    prompt: 'Tatil için 30.000 TL hedef kur',
    color: '#34D399',
    renderIcon: (c) => <Target size={13} color={c} />,
  },
];

const SUGGESTED_QUESTIONS = [
  {
    id: 'sq-route',
    label: 'Hafta sonu Akçakoca rotası oluştur',
    color: '#10B981',
    icon: (c: string) => <Compass size={15} color={c} />,
  },
  {
    id: 'sq-spend',
    label: 'Bu ay en çok nereye harcadım?',
    color: '#38BDF8',
    icon: (c: string) => <BarChart2 size={15} color={c} />,
  },
  {
    id: 'sq-goal',
    label: 'Tatil için 30.000 TL hedef kur',
    color: '#F59E0B',
    icon: (c: string) => <Target size={15} color={c} />,
  },
];

const VOICE_SAMPLE_PROMPTS = [
  'Merhaba Zelro, Düzce Akçakoca gezisi için kişi başı bütçemiz ne?',
  'Bu ay en çok nereye harcadım ve ne kadar tasarruf edebilirim?',
  'Hafta sonu Akçakoca rotası oluştur',
];

function LiquidEmeraldOrb({ isDark, size = 148 }: { isDark: boolean; size?: number }) {
  const pulse = useSharedValue(1);
  const spin = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.04, { duration: 2400, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.98, { duration: 2400, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
    spin.value = withRepeat(
      withTiming(360, { duration: 30000, easing: Easing.linear }),
      -1,
      false,
    );
  }, [pulse, spin]);

  const imgSize = Math.round(size * 1.18);

  const orbMotionStyle = useAnimatedStyle(() => ({
    width: imgSize,
    height: imgSize,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ scale: pulse.value }, { rotate: `${spin.value}deg` }],
  }));

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 999,
        backgroundColor: isDark ? '#020604' : '#05150D',
        borderWidth: 1,
        borderColor: 'rgba(52, 211, 153, 0.34)',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#10B981',
        shadowOpacity: isDark ? 0.45 : 0.25,
        shadowRadius: 28,
        shadowOffset: { width: 0, height: 0 },
        overflow: 'hidden',
      }}
    >
      <Animated.View style={orbMotionStyle}>
        <Image
          source={LIQUID_ORB_IMAGE}
          accessibilityLabel="Zelro AI 3D Orb"
          style={{
            width: imgSize,
            height: imgSize,
            borderRadius: 999,
          }}
          resizeMode="cover"
        />
      </Animated.View>
    </View>
  );
}

export default function ZelroAiScreen() {
  const { theme } = useUniwind();
  const isDark = theme === 'dark';
  const isLight = !isDark;
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const {
    currentUser,
    aiMessages,
    aiQuotaDailyLimit,
    aiQueriesUsedToday,
    sendAiPrompt,
    applyAiDraft,
    clearAiConversation,
    setPaywallOpen,
    openSheet,
    showToast,
  } = useDemoWorkspaceStore();

  const [inputText, setInputText] = useState('');
  const [voiceMode, setVoiceMode] = useState(false);
  const [voiceIdx, setVoiceIdx] = useState(0);

  const isPro = currentUser.planTier === 'pro';
  const remainingQuota = Math.max(0, aiQuotaDailyLimit - aiQueriesUsedToday);

  const handleSend = (textOverride?: string) => {
    const raw = (textOverride ?? inputText).trim();
    if (!raw) return;
    triggerLightHaptic();
    const res = sendAiPrompt(raw);
    if (!res.ok && res.reason === 'QUOTA_REACHED') {
      showToast('Ücretsiz günlük AI kotan doldu — Zelro Pro ile sınırsız sor!', 'warning');
      return;
    }
    if (!textOverride) setInputText('');
    setVoiceMode(false);
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 90);
  };

  const handleApplyDraft = (messageId: string) => {
    triggerSuccessHaptic();
    const result = applyAiDraft(messageId);
    if (!result.ok) return;
    if (result.toastMessage) {
      showToast(result.toastMessage, 'success');
    }
    if (result.sheet) {
      openSheet(result.sheet);
      return;
    }
    if (result.route) {
      if (result.route.params) {
        router.push({ pathname: result.route.pathname as never, params: result.route.params });
      } else {
        router.push(result.route.pathname as never);
      }
    }
  };

  const borderColor = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(15, 23, 42, 0.08)';
  const surfaceBg = isDark ? 'rgba(11, 20, 15, 0.86)' : 'rgba(255, 255, 255, 0.94)';
  const textPrimary = isDark ? '#F8FAFC' : '#0F172A';
  const textSecondary = isDark ? '#94A3B8' : '#64748B';

  return (
    <View style={{ flex: 1, position: 'relative' }}>
      {/* Ambient Emerald-Obsidian Backdrop */}
      <LinearGradient
        colors={
          isDark
            ? ['#062417', '#050907', '#030504']
            : ['#EAF8F1', '#F5F9F7', '#FFFFFF']
        }
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.9 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Top Bar */}
      <View
        style={{
          paddingTop: insets.top + 8,
          paddingHorizontal: 16,
          paddingBottom: 8,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Pressable
          onPress={() => {
            triggerLightHaptic();
            if (voiceMode) {
              setVoiceMode(false);
            } else {
              router.back();
            }
          }}
          accessibilityLabel="Geri"
          style={{
            width: 38,
            height: 38,
            borderRadius: 999,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(255, 255, 255, 0.92)',
            borderWidth: 1,
            borderColor,
          }}
        >
          <ArrowLeft size={17} color={textPrimary} />
        </Pressable>

        <Button
          size="sm"
          variant="primary"
          style={{
            backgroundColor: isPro ? '#F59E0B' : '#10B981',
            borderRadius: 999,
            paddingHorizontal: 16,
          }}
          onPress={() => {
            triggerLightHaptic();
            setPaywallOpen(true);
          }}
        >
          {isPro ? (
            <Crown size={13} color="#03150E" />
          ) : (
            <Sparkles size={13} color="#03150E" />
          )}
          <Button.Label style={{ color: '#03150E', fontWeight: '800' }}>
            {isPro ? 'Zelro Pro · Sınırsız' : 'Zelro Pro’ya Geç'}
          </Button.Label>
        </Button>

        <Pressable
          onPress={() => {
            triggerLightHaptic();
            clearAiConversation();
            setVoiceMode(false);
            showToast('Yeni sohbet başlatıldı', 'info');
          }}
          accessibilityLabel="Yeni AI Sohbeti"
          style={{
            width: 38,
            height: 38,
            borderRadius: 999,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(255, 255, 255, 0.92)',
            borderWidth: 1,
            borderColor,
          }}
        >
          <Plus size={17} color={textPrimary} />
        </Pressable>
      </View>

      {voiceMode ? (
        /* MODE B: Full-Screen Live 3D Emerald Orb Listening View */
        <View
          style={{
            flex: 1,
            justifyContent: 'space-between',
            paddingHorizontal: 20,
            paddingBottom: Math.max(insets.bottom, 20),
            paddingTop: 12,
          }}
        >
          <View style={{ alignItems: 'center' }}>
            <ZText weight="semibold" style={{ fontSize: 13, color: textSecondary }}>
              Dinliyor...
            </ZText>
          </View>

          <View style={{ alignItems: 'center', gap: 24 }}>
            <LiquidEmeraldOrb isDark={isDark} size={216} />

            <Pressable
              onPress={() => {
                triggerLightHaptic();
                setVoiceIdx((prev) => (prev + 1) % VOICE_SAMPLE_PROMPTS.length);
              }}
              style={{ paddingHorizontal: 8, gap: 8 }}
            >
              <ZText
                weight="medium"
                style={{
                  textAlign: 'center',
                  fontSize: 16,
                  lineHeight: 24,
                  color: isDark ? 'rgba(226, 232, 240, 0.85)' : '#334155',
                }}
              >
                {VOICE_SAMPLE_PROMPTS[voiceIdx]}
              </ZText>
              <ZText
                weight="medium"
                style={{ textAlign: 'center', fontSize: 11, color: textSecondary }}
              >
                Soruyu değiştirmek için dokun · Göndermek için mikrofona bas
              </ZText>
            </Pressable>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 16,
            }}
          >
            <Pressable
              onPress={() => {
                triggerLightHaptic();
                setVoiceMode(false);
              }}
              accessibilityLabel="Yazılı Sohbete Dön"
              style={{
                width: 44,
                height: 44,
                borderRadius: 999,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#FFFFFF',
                borderWidth: 1,
                borderColor,
              }}
            >
              <Keyboard size={18} color={textPrimary} />
            </Pressable>

            <Pressable
              onPress={() => handleSend(VOICE_SAMPLE_PROMPTS[voiceIdx])}
              accessibilityLabel="Sesli Komutu Gönder"
              style={{
                width: 68,
                height: 68,
                borderRadius: 999,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(16, 185, 129, 0.16)',
                borderWidth: 1,
                borderColor: 'rgba(52, 211, 153, 0.35)',
              }}
            >
              <View
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: 999,
                  backgroundColor: '#10B981',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Mic size={22} color="#03150E" strokeWidth={2.4} />
              </View>
            </Pressable>

            <Pressable
              onPress={() => {
                triggerLightHaptic();
                setVoiceMode(false);
              }}
              accessibilityLabel="Sesli Modu Kapat"
              style={{
                width: 44,
                height: 44,
                borderRadius: 999,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#FFFFFF',
                borderWidth: 1,
                borderColor,
              }}
            >
              <X size={18} color={textPrimary} />
            </Pressable>
          </View>
        </View>
      ) : (
        /* MODE A: Clean HeroUI AI Home with Visible 3D Emerald Orb */
        <>
          <ScrollView
            ref={scrollRef}
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 10,
              paddingBottom: 24,
              gap: 18,
            }}
            showsVerticalScrollIndicator={false}
          >
            {aiMessages.length === 0 ? (
              <View style={{ gap: 20 }}>
                {/* Visible 3D Liquid-Glass Emerald Orb Centerpiece */}
                <View style={{ alignItems: 'center', gap: 12, paddingTop: 4 }}>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      setVoiceMode(true);
                    }}
                    accessibilityLabel="Sesli Modu Başlat"
                    style={{ alignItems: 'center', gap: 10 }}
                  >
                    <LiquidEmeraldOrb isDark={isDark} size={148} />
                    <View
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 4,
                        borderRadius: 999,
                        backgroundColor: 'rgba(16, 185, 129, 0.14)',
                        borderWidth: 1,
                        borderColor: 'rgba(52, 211, 153, 0.28)',
                      }}
                    >
                      <ZText weight="semibold" style={{ fontSize: 11, color: '#10B981' }}>
                        Sesli mod için küreye dokun
                      </ZText>
                    </View>
                  </Pressable>

                  <View style={{ alignItems: 'center', gap: 6, marginTop: 2 }}>
                    <ZText
                      weight="medium"
                      style={{ fontSize: 14, color: textSecondary, textAlign: 'center' }}
                    >
                      Merhaba {currentUser.firstName}
                    </ZText>
                    <ZText
                      weight="extrabold"
                      style={{
                        fontSize: 22,
                        lineHeight: 28,
                        color: textPrimary,
                        textAlign: 'center',
                      }}
                    >
                      Bugün Neyi Çözmeye Hazırsın?
                    </ZText>
                    <Chip
                      variant="soft"
                      color="success"
                      size="sm"
                      style={{ alignSelf: 'center', marginTop: 2 }}
                    >
                      <Chip.Label>
                        {isPro
                          ? 'Zelro Pro · Sınırsız'
                          : `${remainingQuota}/${aiQuotaDailyLimit} ücretsiz hak`}
                      </Chip.Label>
                    </Chip>
                  </View>
                </View>

                {/* Wrapping HeroUI Chips — Zero Clipped Text, Zero Horizontal Overflow */}
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  {QUICK_TOPICS.map((pill) => (
                    <Chip
                      key={pill.id}
                      variant="secondary"
                      color="default"
                      size="md"
                      onPress={() => handleSend(pill.prompt)}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 999,
                        backgroundColor: surfaceBg,
                        borderWidth: 1,
                        borderColor,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 7,
                      }}
                    >
                      {pill.renderIcon(pill.color)}
                      <Chip.Label
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: textPrimary,
                        }}
                      >
                        {pill.label}
                      </Chip.Label>
                    </Chip>
                  ))}
                </View>

                {/* Single Clean HeroUI ListGroup — Zero Nested Boxes Inside Boxes */}
                <View style={{ gap: 8 }}>
                  <ZText
                    weight="bold"
                    style={{
                      fontSize: 12,
                      color: textSecondary,
                      paddingHorizontal: 4,
                    }}
                  >
                    Önerilen Sorular
                  </ZText>

                  <ListGroup
                    style={{
                      borderRadius: 24,
                      backgroundColor: surfaceBg,
                      borderWidth: 1,
                      borderColor,
                      overflow: 'hidden',
                    }}
                  >
                    {SUGGESTED_QUESTIONS.map((tool, idx) => (
                      <React.Fragment key={tool.id}>
                        {idx > 0 ? <Separator style={{ marginHorizontal: 16 }} /> : null}
                        <ListGroup.Item
                          onPress={() => handleSend(tool.label)}
                          style={{
                            paddingVertical: 13,
                            paddingHorizontal: 16,
                            gap: 12,
                            alignItems: 'center',
                          }}
                        >
                          <ListGroup.ItemPrefix>
                            <View
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: 12,
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor: `${tool.color}20`,
                              }}
                            >
                              {tool.icon(tool.color)}
                            </View>
                          </ListGroup.ItemPrefix>
                          <ListGroup.ItemContent>
                            <ZText
                              weight="semibold"
                              style={{ fontSize: 13, color: textPrimary }}
                              numberOfLines={1}
                            >
                              {tool.label}
                            </ZText>
                          </ListGroup.ItemContent>
                          <ListGroup.ItemSuffix>
                            <ArrowUpRight size={16} color="#10B981" />
                          </ListGroup.ItemSuffix>
                        </ListGroup.Item>
                      </React.Fragment>
                    ))}
                  </ListGroup>
                </View>
              </View>
            ) : (
              <View style={{ gap: 14, paddingTop: 6 }}>
                {aiMessages.map((msg) => {
                  const isUser = msg.role === 'user';
                  if (isUser) {
                    return (
                      <View key={msg.id} style={{ alignItems: 'flex-end' }}>
                        <View
                          style={{
                            borderRadius: 22,
                            borderBottomRightRadius: 6,
                            paddingHorizontal: 16,
                            paddingVertical: 11,
                            maxWidth: '85%',
                            backgroundColor: isDark
                              ? 'rgba(16, 185, 129, 0.18)'
                              : 'rgba(16, 185, 129, 0.14)',
                            borderWidth: 1,
                            borderColor: 'rgba(16, 185, 129, 0.30)',
                          }}
                        >
                          <ZText
                            weight="semibold"
                            style={{ fontSize: 13, lineHeight: 19, color: textPrimary }}
                          >
                            {msg.text}
                          </ZText>
                        </View>
                      </View>
                    );
                  }

                  return (
                    <View key={msg.id} style={{ alignItems: 'flex-start' }}>
                      <View
                        style={{
                          width: '100%',
                          borderRadius: 24,
                          borderTopLeftRadius: 6,
                          padding: 16,
                          gap: 12,
                          backgroundColor: surfaceBg,
                          borderWidth: 1,
                          borderColor: isDark ? 'rgba(52, 211, 153, 0.22)' : borderColor,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Sparkles size={13} color="#10B981" />
                            <ZText weight="extrabold" style={{ fontSize: 11, color: '#10B981' }}>
                              ZELRO AI
                            </ZText>
                          </View>
                          <ZText weight="medium" style={{ fontSize: 10, color: textSecondary }}>
                            {msg.createdAtLabel}
                          </ZText>
                        </View>

                        <ZText
                          weight="medium"
                          style={{ fontSize: 13, lineHeight: 20, color: textPrimary }}
                        >
                          {msg.text}
                        </ZText>

                        {msg.metrics && msg.metrics.length > 0 ? (
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                            {msg.metrics.map((m) => (
                              <View
                                key={`${msg.id}-${m.label}`}
                                style={{
                                  borderRadius: 14,
                                  borderWidth: 1,
                                  paddingHorizontal: 11,
                                  paddingVertical: 7,
                                  backgroundColor: isDark
                                    ? 'rgba(255, 255, 255, 0.04)'
                                    : '#F8FAFC',
                                  borderColor,
                                }}
                              >
                                <ZText
                                  weight="medium"
                                  style={{
                                    fontSize: 9,
                                    color: textSecondary,
                                    textTransform: 'uppercase',
                                  }}
                                >
                                  {m.label}
                                </ZText>
                                <ZText
                                  weight="extrabold"
                                  style={{
                                    fontSize: 13,
                                    marginTop: 2,
                                    color:
                                      m.tone === 'emerald'
                                        ? '#10B981'
                                        : m.tone === 'amber'
                                          ? '#F59E0B'
                                          : m.tone === 'rose'
                                            ? '#FB7185'
                                            : isLight
                                              ? '#0F172A'
                                              : '#F8FAFC',
                                  }}
                                >
                                  {m.value}
                                </ZText>
                              </View>
                            ))}
                          </View>
                        ) : null}

                        {msg.draft ? (
                          <View
                            style={{
                              borderRadius: 18,
                              borderWidth: 1,
                              padding: 12,
                              gap: 10,
                              backgroundColor: 'rgba(16, 185, 129, 0.08)',
                              borderColor: 'rgba(16, 185, 129, 0.28)',
                            }}
                          >
                            <View style={{ gap: 3 }}>
                              <ZText weight="bold" style={{ fontSize: 10, color: '#10B981' }}>
                                İŞLEM TASLAĞI
                              </ZText>
                              <ZText weight="medium" style={{ fontSize: 12, color: textPrimary }}>
                                {msg.draft.description}
                              </ZText>
                            </View>
                            <Button
                              variant={msg.draftApplied ? 'secondary' : 'primary'}
                              size="sm"
                              isDisabled={Boolean(msg.draftApplied)}
                              onPress={() => handleApplyDraft(msg.id)}
                            >
                              <Check
                                size={14}
                                color={msg.draftApplied ? '#10B981' : '#03150E'}
                              />
                              <Button.Label>
                                {msg.draftApplied ? 'Uygulandı' : msg.draft.label}
                              </Button.Label>
                            </Button>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </ScrollView>

          {/* Bottom Floating Obsidian Glass Composer */}
          <View
            style={{
              paddingBottom: Math.max(insets.bottom, 12),
              paddingHorizontal: 16,
              paddingTop: 8,
            }}
          >
            <View
              style={{
                borderRadius: 26,
                borderWidth: 1,
                paddingHorizontal: 14,
                paddingTop: 12,
                paddingBottom: 10,
                gap: 10,
                backgroundColor: isDark
                  ? 'rgba(10, 18, 14, 0.96)'
                  : 'rgba(255, 255, 255, 0.97)',
                borderColor: isDark ? 'rgba(52, 211, 153, 0.18)' : borderColor,
                shadowColor: '#000',
                shadowOpacity: isDark ? 0.45 : 0.08,
                shadowRadius: 16,
                shadowOffset: { width: 0, height: -4 },
              }}
            >
              <TextInput
                value={inputText}
                onChangeText={setInputText}
                placeholder="Zelro AI’ya bir şey sor..."
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                onSubmitEditing={() => handleSend()}
                style={{
                  fontSize: 14,
                  color: textPrimary,
                  paddingVertical: 2,
                }}
              />

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Pressable
                    onPress={() => router.push('/scan')}
                    accessibilityLabel="Fiş Tara Kısayol"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 999,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9',
                    }}
                  >
                    <Receipt size={15} color={textSecondary} />
                  </Pressable>
                  <Pressable
                    onPress={() => handleSend('Hafta sonu Akçakoca rotası oluştur')}
                    accessibilityLabel="Hızlı Rota Kısayol"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 999,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9',
                    }}
                  >
                    <Compass size={15} color={textSecondary} />
                  </Pressable>
                  <Pressable
                    onPress={() => handleSend('Tatil için 30.000 TL hedef kur')}
                    accessibilityLabel="Hızlı Hedef Kısayol"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 999,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9',
                    }}
                  >
                    <Target size={15} color={textSecondary} />
                  </Pressable>
                  <Pressable
                    onPress={() => router.push('/widgets')}
                    accessibilityLabel="Widgets Kısayol"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 999,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9',
                    }}
                  >
                    <LayoutGrid size={15} color={textSecondary} />
                  </Pressable>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      setVoiceMode(true);
                    }}
                    accessibilityLabel="Sesli Asistanı Aç"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 999,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: 'rgba(16, 185, 129, 0.16)',
                    }}
                  >
                    <Mic size={16} color="#10B981" />
                  </Pressable>

                  <Pressable
                    onPress={() => handleSend()}
                    accessibilityLabel="AI Mesajı Gönder"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 999,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isDark ? '#FFFFFF' : '#0F172A',
                    }}
                  >
                    <ArrowUp size={16} color={isDark ? '#03150E' : '#FFFFFF'} strokeWidth={2.5} />
                  </Pressable>
                </View>
              </View>
            </View>
          </View>
        </>
      )}
    </View>
  );
}
