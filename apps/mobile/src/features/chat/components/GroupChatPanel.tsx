import { formatMinorUnits } from '@zelro/shared';
import { router } from 'expo-router';
import {
  Button,
  Card,
  Chip,
  InputGroup,
  Surface,
} from 'heroui-native';
import {
  BarChart3,
  Camera,
  Check,
  CheckCheck,
  MapPin,
  Mic,
  Pause,
  Play,
  Plus,
  Receipt,
  Send,
  Star,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { AnimatedAvatarGroup } from '@/components/motion/AnimatedAvatarGroup';
import {
  Message,
  MessageAvatar,
  MessageBubble,
  MessageBubbleCollapsible,
  MessageBubbleContent,
  MessageContent,
  MessageGroup,
  MessageHeader,
  MessageMarker,
  MessageScroller,
} from '@/components/motion/ChatPrimitives';
import { LivePulseDot } from '@/components/motion/MotionPrimitives';
import { VoiceNote } from '@/components/motion/VoiceNote';
import { ZText } from '@/components/ui/ZText';
import {
  type GroupChatMessage,
  type PreviewGroup,
  type SharedMemory,
  useDemoWorkspaceStore,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { MemoryLightboxModal, MOOD_META } from '@/features/memories/components/MemoryLightboxModal';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/lib/haptics';
import { useGroupRealtimeRoom } from '@/lib/realtime-room';

interface GroupChatPanelProps {
  group: PreviewGroup;
}

const CHAT_REACTION_EMOJIS = ['❤️', '🔥', '😂', '👏'] as const;
const VOICE_BARS = [0.4, 0.78, 0.95, 0.62, 0.88, 0.45, 0.92, 0.68, 0.52, 0.84, 0.58, 0.74];

export function GroupChatPanel({ group }: GroupChatPanelProps) {
  const currentUserId = useDemoWorkspaceStore((s) => s.currentUserId);
  const currentUser = useDemoWorkspaceStore((s) => s.currentUser);
  const groupMessages = useDemoWorkspaceStore((s) => s.groupMessages);
  const memories = useDemoWorkspaceStore((s) => s.memories);
  const places = useDemoWorkspaceStore((s) => s.places);
  const openSheet = useDemoWorkspaceStore((s) => s.openSheet);
  const sendGroupMessage = useDemoWorkspaceStore((s) => s.sendGroupMessage);
  const toggleChatReaction = useDemoWorkspaceStore((s) => s.toggleChatReaction);
  const voteGroupPoll = useDemoWorkspaceStore((s) => s.voteGroupPoll);
  const addSavedPlaceToGroupTrip = useDemoWorkspaceStore(
    (s) => s.addSavedPlaceToGroupTrip,
  );
  const showToast = useDemoWorkspaceStore((s) => s.showToast);

  const realtime = useGroupRealtimeRoom(group.id);

  const [draftText, setDraftText] = useState('');
  const [trayMode, setTrayMode] = useState<'closed' | 'menu' | 'place' | 'expense' | 'poll'>('closed');
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptA, setPollOptA] = useState('');
  const [pollOptB, setPollOptB] = useState('');
  const [lightboxMemoryId, setLightboxMemoryId] = useState<string | null>(null);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);

  const messages = useMemo(
    () => groupMessages.filter((m) => m.groupId === group.id),
    [groupMessages, group.id],
  );

  const activeLightboxMemory: SharedMemory | null = useMemo(
    () =>
      lightboxMemoryId
        ? memories.find((m) => m.id === lightboxMemoryId) ?? null
        : null,
    [memories, lightboxMemoryId],
  );

  const resolveSender = (senderUserId: string) => {
    if (senderUserId === currentUserId) {
      return {
        firstName: currentUser.firstName,
        lastName: currentUser.lastName,
        avatarUrl: currentUser.avatarUrl,
      };
    }
    const found = group.members.find((m) => m.userId === senderUserId);
    return {
      firstName: found?.firstName ?? 'Üye',
      lastName: found?.lastName ?? '',
      avatarUrl: found?.avatarUrl,
    };
  };

  const handleSendText = () => {
    const clean = draftText.trim();
    if (!clean) return;
    const msg = sendGroupMessage({
      groupId: group.id,
      kind: 'text',
      text: clean,
    });
    realtime.broadcastEvent({ type: 'chat.message', payload: msg });
    setDraftText('');
    triggerLightHaptic();
  };

  const handleSendVoice = (durationMs: number) => {
    const msg = sendGroupMessage({
      groupId: group.id,
      kind: 'voice',
      voiceDurationMs: durationMs,
      text: 'Sesli Not',
    });
    realtime.broadcastEvent({ type: 'chat.message', payload: msg });
    showToast('Sesli not gruba gönderildi', 'success');
  };

  const handleCreatePoll = () => {
    const q = pollQuestion.trim();
    const opt1 = pollOptA.trim();
    const opt2 = pollOptB.trim();
    if (!q || !opt1 || !opt2) {
      showToast('Anket sorusu ve en az 2 seçenek gir', 'warning');
      return;
    }
    sendGroupMessage({
      groupId: group.id,
      kind: 'poll',
      pollQuestion: q,
      pollOptions: [opt1, opt2],
    });
    setPollQuestion('');
    setPollOptA('');
    setPollOptB('');
    setTrayMode('closed');
    triggerSuccessHaptic();
    showToast('Canlı anket sohbete eklendi', 'success');
  };

  const renderReactionsRow = (msg: GroupChatMessage) => (
    <View className="flex-row flex-wrap items-center gap-1 mt-1">
      {msg.reactions.map((r) => (
        <Pressable
          key={`${msg.id}-${r.emoji}`}
          onPress={() => {
            triggerLightHaptic();
            toggleChatReaction(msg.id, r.emoji);
          }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 3,
            paddingHorizontal: 7,
            paddingVertical: 3,
            borderRadius: 999,
            backgroundColor: r.reactedByMe
              ? 'rgba(16, 185, 129, 0.22)'
              : 'rgba(148, 163, 184, 0.14)',
            borderWidth: 1,
            borderColor: r.reactedByMe ? '#10B981' : 'rgba(148, 163, 184, 0.18)',
          }}
        >
          <ZText style={{ fontSize: 11 }}>{r.emoji}</ZText>
          <ZText weight="bold" tabular style={{ fontSize: 10 }} className="text-foreground">
            {r.count}
          </ZText>
        </Pressable>
      ))}
      {CHAT_REACTION_EMOJIS.filter(
        (emoji) => !msg.reactions.some((r) => r.emoji === emoji),
      )
        .slice(0, 2)
        .map((emoji) => (
          <Pressable
            key={`${msg.id}-add-${emoji}`}
            onPress={() => {
              triggerLightHaptic();
              toggleChatReaction(msg.id, emoji);
            }}
            style={{
              paddingHorizontal: 6,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: 'rgba(148, 163, 184, 0.08)',
            }}
          >
            <ZText style={{ fontSize: 10, opacity: 0.7 }}>{emoji}</ZText>
          </Pressable>
        ))}
    </View>
  );

  const renderMessageContent = (msg: GroupChatMessage, isMe: boolean) => {
    if (msg.kind === 'voice') {
      const playing = playingVoiceId === msg.id;
      const totalSecs = Math.max(1, Math.round((msg.voiceDurationMs ?? 4000) / 1000));
      const formattedDur = `0:${String(totalSecs).padStart(2, '0')}`;
      return (
        <MessageBubble variant={isMe ? 'solid' : 'tint'} animateIn>
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              setPlayingVoiceId(playing ? null : msg.id);
            }}
            className="flex-row items-center gap-2.5 min-w-[205px]"
          >
            <View className="h-8 w-8 rounded-full bg-accent items-center justify-center">
              {playing ? (
                <Pause size={14} color="#03150E" />
              ) : (
                <Play size={14} color="#03150E" />
              )}
            </View>
            <View className="flex-row items-center gap-1 flex-1">
              {VOICE_BARS.map((h, i) => (
                <View
                  key={i}
                  style={{
                    width: 3,
                    height: Math.round(h * 18),
                    borderRadius: 99,
                    backgroundColor: playing ? '#10B981' : '#38BDF8',
                  }}
                />
              ))}
            </View>
            <View className="flex-row items-center gap-1">
              <Mic size={11} color="#38BDF8" />
              <ZText weight="bold" tabular className="text-[11px] text-foreground">
                {formattedDur}
              </ZText>
            </View>
          </Pressable>
        </MessageBubble>
      );
    }

    if (msg.kind === 'memory') {
      const mem = memories.find((item) => item.id === msg.memoryId);
      if (mem) {
        const moodInfo = MOOD_META[mem.mood];
        return (
          <Card className="bg-surface border border-border rounded-3xl overflow-hidden w-full">
            <Pressable
              onPress={() => {
                triggerLightHaptic();
                setLightboxMemoryId(mem.id);
              }}
            >
              <Image
                source={{ uri: mem.photoUrl }}
                style={{ width: '100%', height: 170 }}
                resizeMode="cover"
              />
            </Pressable>
            <Card.Body className="p-3 gap-1.5">
              <View className="flex-row items-center justify-between">
                <Chip variant="soft" color="accent" size="sm">
                  <Chip.Label>
                    {moodInfo.emoji} {moodInfo.label} Anısı
                  </Chip.Label>
                </Chip>
                <ZText weight="medium" className="text-[10px] text-muted">
                  {mem.locationLabel}
                </ZText>
              </View>
              <ZText weight="semibold" className="text-xs text-foreground leading-4">
                {msg.text || mem.caption}
              </ZText>
            </Card.Body>
          </Card>
        );
      }
    }

    if (msg.kind === 'place') {
      const place = places.find((item) => item.id === msg.placeId);
      if (place) {
        return (
          <Card className="bg-surface border border-border rounded-3xl overflow-hidden w-full">
            {place.coverImageUrl ? (
              <Image
                source={{ uri: place.coverImageUrl }}
                style={{ width: '100%', height: 112 }}
                resizeMode="cover"
              />
            ) : null}
            <Card.Body className="p-3 gap-2">
              {msg.text ? (
                <ZText weight="medium" className="text-xs text-foreground">
                  {msg.text}
                </ZText>
              ) : null}
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-1">
                  <ZText weight="bold" className="text-sm text-foreground" numberOfLines={1}>
                    {place.title}
                  </ZText>
                  <ZText weight="medium" className="text-[11px] text-muted" numberOfLines={1}>
                    {place.city} · {place.neighborhood}
                  </ZText>
                </View>
                <Chip variant="soft" color="warning" size="sm">
                  <Star size={10} color="#FBBF24" fill="#FBBF24" />
                  <Chip.Label>{(place.rating ?? 4.7).toFixed(1)}</Chip.Label>
                </Chip>
              </View>
              <View className="flex-row gap-2">
                <View className="flex-1">
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() =>
                      router.push({
                        pathname: '/place/[id]',
                        params: { id: place.id },
                      })
                    }
                  >
                    <Button.Label>Detaya Git</Button.Label>
                  </Button>
                </View>
                <View className="flex-1">
                  <Button
                    variant="primary"
                    size="sm"
                    onPress={() => {
                      addSavedPlaceToGroupTrip(place.id, group.id, 1);
                      triggerSuccessHaptic();
                      showToast(`${place.title} ${group.name} rotasına eklendi`, 'success');
                    }}
                  >
                    <Button.Label>Rotaya Ekle</Button.Label>
                  </Button>
                </View>
              </View>
            </Card.Body>
          </Card>
        );
      }
    }

    if (msg.kind === 'expense') {
      const expense = group.expenses.find((item) => item.id === msg.expenseId);
      if (expense) {
        return (
          <Card className="bg-surface border border-border rounded-3xl p-3.5 gap-2 w-full">
            <View className="flex-row items-center justify-between gap-2">
              <View className="flex-row items-center gap-2 flex-1">
                <View className="h-9 w-9 rounded-xl bg-primary/15 items-center justify-center">
                  <Receipt size={16} color="#10B981" />
                </View>
                <View className="flex-1">
                  <ZText weight="bold" className="text-xs text-foreground" numberOfLines={1}>
                    {expense.title}
                  </ZText>
                  <ZText weight="medium" className="text-[10px] text-muted">
                    {expense.categoryName} · {expense.splits.length} kişiye bölündü
                  </ZText>
                </View>
              </View>
              <ZText weight="extrabold" tabular className="text-sm text-primary">
                {formatMinorUnits(expense.amountMinor, group.currency, 'tr-TR')}
              </ZText>
            </View>
          </Card>
        );
      }
    }

    if (msg.kind === 'poll' && msg.pollOptions) {
      const totalVotes = msg.pollOptions.reduce(
        (sum, opt) => sum + opt.voterIds.length,
        0,
      );
      return (
        <Card className="bg-surface border border-primary/30 rounded-3xl p-3.5 gap-2.5 w-full">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row items-center gap-1.5">
              <BarChart3 size={14} color="#10B981" />
              <ZText weight="bold" className="text-[10px] text-primary uppercase">
                CANLI GRUP ANKETİ
              </ZText>
            </View>
            <ZText weight="semibold" tabular className="text-[10px] text-muted">
              {totalVotes} oy
            </ZText>
          </View>

          <ZText weight="bold" className="text-sm text-foreground">
            {msg.pollQuestion}
          </ZText>

          <View className="gap-1.5">
            {msg.pollOptions.map((opt) => {
              const count = opt.voterIds.length;
              const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
              const votedByMe = opt.voterIds.includes(currentUserId);
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => {
                    triggerLightHaptic();
                    voteGroupPoll(msg.id, opt.id);
                    realtime.broadcastEvent({
                      type: 'chat.poll_vote',
                      messageId: msg.id,
                      optionId: opt.id,
                      userId: currentUserId,
                    });
                  }}
                  style={{
                    borderRadius: 14,
                    overflow: 'hidden',
                    borderWidth: 1,
                    borderColor: votedByMe
                      ? '#10B981'
                      : 'rgba(148, 163, 184, 0.22)',
                    backgroundColor: 'rgba(148, 163, 184, 0.06)',
                  }}
                >
                  <View
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: `${pct}%`,
                      backgroundColor: votedByMe
                        ? 'rgba(16, 185, 129, 0.24)'
                        : 'rgba(148, 163, 184, 0.14)',
                    }}
                  />
                  <View className="px-3 py-2 flex-row items-center justify-between gap-2">
                    <View className="flex-row items-center gap-1.5 flex-1">
                      {votedByMe ? <Check size={13} color="#10B981" /> : null}
                      <ZText weight="semibold" className="text-xs text-foreground" numberOfLines={1}>
                        {opt.label}
                      </ZText>
                    </View>
                    <ZText weight="bold" tabular className="text-[11px] text-muted">
                      %{pct} ({count})
                    </ZText>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Card>
      );
    }

    return (
      <MessageBubble variant={isMe ? 'solid' : 'soft'} animateIn>
        <MessageBubbleContent>
          <MessageBubbleCollapsible text={msg.text ?? ''} collapsedLines={4} />
        </MessageBubbleContent>
      </MessageBubble>
    );
  };

  return (
    <View className="gap-3">
      {/* Room Live Presence Header */}
      <Surface
        variant="secondary"
        className="rounded-3xl p-3.5 border border-border flex-row items-center justify-between gap-2"
      >
        <View className="flex-row items-center gap-2.5 flex-1">
          <AnimatedAvatarGroup members={group.members} max={4} size="xs" />
          <View className="flex-1">
            <View className="flex-row items-center gap-1.5">
              <LivePulseDot size={7} />
              <ZText weight="bold" className="text-xs text-foreground">
                {realtime.status === 'live' ? 'Canlı · Edge DO' : 'Grup Odası Aktif'}
              </ZText>
            </View>
            <ZText weight="medium" className="text-[10px] text-muted">
              {messages.length} ileti · Ses, anı, mekan &amp; canlı anket
            </ZText>
          </View>
        </View>

        <View className="flex-row items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onPress={() => openSheet({ type: 'add-memory', defaultGroupId: group.id })}
          >
            <Camera size={13} color="#10B981" />
            <Button.Label>Anı</Button.Label>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onPress={() => {
              triggerLightHaptic();
              setTrayMode(trayMode === 'poll' ? 'closed' : 'poll');
            }}
          >
            <BarChart3 size={13} color="#38BDF8" />
            <Button.Label>Anket</Button.Label>
          </Button>
        </View>
      </Surface>

      {/* Fixed-Height Independent Message Timeline (no outer scroll bounce) */}
      <View className="rounded-3xl bg-surface/60 border border-border p-3">
        <MessageScroller maxHeight={390} itemCount={messages.length}>
          {messages.length === 0 ? (
            <View className="py-14 px-4 items-center gap-1.5">
              <ZText weight="bold" className="text-xs text-foreground text-center">
                Henüz grup mesajı yok
              </ZText>
              <ZText weight="medium" className="text-[11px] text-muted text-center">
                İlk mesajı yaz, canlı anket başlat, sesli not bırak veya anı kartı paylaş.
              </ZText>
            </View>
          ) : (
            <>
              <MessageMarker label="Bugün" />

              <MessageGroup spacing="default">
                {messages.map((msg, idx) => {
                  const isMe = msg.senderUserId === currentUserId;
                  const prevSameSender =
                    idx > 0 && messages[idx - 1]?.senderUserId === msg.senderUserId;
                  const sender = resolveSender(msg.senderUserId);

                  return (
                    <Message key={msg.id} from={isMe ? 'user' : 'assistant'} animateIn>
                      {!isMe ? (
                        <MessageAvatar
                          placeholder={prevSameSender}
                          name={`${sender.firstName} ${sender.lastName}`}
                          avatarUrl={sender.avatarUrl}
                        />
                      ) : null}

                      <MessageContent>
                        {!prevSameSender ? (
                          <MessageHeader>
                            <ZText weight="bold" className="text-[11px] text-muted">
                              {isMe ? 'Sen' : sender.firstName} · {msg.createdAtLabel}
                            </ZText>
                            {isMe ? <CheckCheck size={12} color="#10B981" /> : null}
                          </MessageHeader>
                        ) : null}

                        <View style={{ width: msg.kind !== 'text' && msg.kind !== 'voice' ? 295 : undefined }}>
                          {renderMessageContent(msg, isMe)}
                        </View>

                        {renderReactionsRow(msg)}
                      </MessageContent>
                    </Message>
                  );
                })}
              </MessageGroup>
            </>
          )}
        </MessageScroller>
      </View>

      {/* Expandable Rich Attachment Tray */}
      {trayMode === 'menu' ? (
        <Surface variant="secondary" className="rounded-3xl p-3 border border-border gap-2">
          <View className="flex-row items-center justify-between">
            <ZText weight="bold" className="text-xs text-foreground">
              Sohbete Zengin Kart Gönder
            </ZText>
            <Pressable onPress={() => setTrayMode('closed')}>
              <X size={15} color="#94A3B8" />
            </Pressable>
          </View>
          <View className="flex-row flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onPress={() => {
                setTrayMode('closed');
                openSheet({ type: 'add-memory', defaultGroupId: group.id });
              }}
            >
              <Camera size={13} color="#10B981" />
              <Button.Label>Anı Fotoğrafı</Button.Label>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onPress={() => setTrayMode('place')}
            >
              <MapPin size={13} color="#F59E0B" />
              <Button.Label>Mekan Paylaş</Button.Label>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onPress={() => setTrayMode('expense')}
            >
              <Receipt size={13} color="#38BDF8" />
              <Button.Label>Harcama Kartı</Button.Label>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onPress={() => setTrayMode('poll')}
            >
              <BarChart3 size={13} color="#A855F7" />
              <Button.Label>Anket Aç</Button.Label>
            </Button>
          </View>
        </Surface>
      ) : null}

      {trayMode === 'place' ? (
        <Surface variant="secondary" className="rounded-3xl p-3 border border-border gap-2">
          <View className="flex-row items-center justify-between">
            <ZText weight="bold" className="text-xs text-foreground">
              Sohbete Mekan Kartı Seç
            </ZText>
            <Pressable onPress={() => setTrayMode('closed')}>
              <X size={15} color="#94A3B8" />
            </Pressable>
          </View>
          {places.length === 0 ? (
            <View className="flex-row items-center justify-between py-1">
              <ZText weight="medium" className="text-xs text-muted">
                Henüz kayıtlı mekan yok
              </ZText>
              <Button
                variant="secondary"
                size="sm"
                onPress={() => {
                  setTrayMode('closed');
                  openSheet({ type: 'extract-place', defaultGroupId: group.id });
                }}
              >
                <Button.Label>+ Mekan Ekle</Button.Label>
              </Button>
            </View>
          ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row gap-2">
              {places.map((p) => (
                <Pressable
                  key={`chat-pick-${p.id}`}
                  onPress={() => {
                    sendGroupMessage({
                      groupId: group.id,
                      kind: 'place',
                      placeId: p.id,
                      text: `${p.title} için ne dersiniz?`,
                    });
                    setTrayMode('closed');
                    triggerSuccessHaptic();
                    showToast(`${p.title} sohbete paylaşıldı`, 'success');
                  }}
                  className="rounded-2xl bg-surface border border-border px-3 py-2 flex-row items-center gap-1.5"
                >
                  <MapPin size={12} color="#10B981" />
                  <ZText weight="bold" className="text-xs text-foreground">
                    {p.title}
                  </ZText>
                </Pressable>
              ))}
            </View>
          </ScrollView>
          )}
        </Surface>
      ) : null}

      {trayMode === 'expense' ? (
        <Surface variant="secondary" className="rounded-3xl p-3 border border-border gap-2">
          <View className="flex-row items-center justify-between">
            <ZText weight="bold" className="text-xs text-foreground">
              Grup Harcaması Paylaş
            </ZText>
            <Pressable onPress={() => setTrayMode('closed')}>
              <X size={15} color="#94A3B8" />
            </Pressable>
          </View>
          {group.expenses.length === 0 ? (
            <ZText weight="medium" className="text-xs text-muted py-1">
              Bu grupta henüz harcama bulunmuyor.
            </ZText>
          ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row gap-2">
              {group.expenses.map((exp) => (
                <Pressable
                  key={`chat-exp-${exp.id}`}
                  onPress={() => {
                    sendGroupMessage({
                      groupId: group.id,
                      kind: 'expense',
                      expenseId: exp.id,
                    });
                    setTrayMode('closed');
                    triggerSuccessHaptic();
                  }}
                  className="rounded-2xl bg-surface border border-border px-3 py-2 flex-row items-center gap-1.5"
                >
                  <Receipt size={12} color="#38BDF8" />
                  <ZText weight="bold" className="text-xs text-foreground">
                    {exp.title}
                  </ZText>
                </Pressable>
              ))}
            </View>
          </ScrollView>
          )}
        </Surface>
      ) : null}

      {trayMode === 'poll' ? (
        <Surface variant="secondary" className="rounded-3xl p-3.5 border border-primary/40 gap-2">
          <View className="flex-row items-center justify-between">
            <ZText weight="bold" className="text-xs text-foreground">
              Yeni Grup Anketi Oluştur
            </ZText>
            <Pressable onPress={() => setTrayMode('closed')}>
              <X size={15} color="#94A3B8" />
            </Pressable>
          </View>
          <TextInput
            value={pollQuestion}
            onChangeText={setPollQuestion}
            placeholder="Anket sorusu (Örn: Saat kaçta çıkıyoruz?)"
            placeholderTextColor="#64748B"
            className="rounded-xl bg-surface border border-border px-3 py-2 text-xs text-foreground"
          />
          <View className="flex-row gap-2">
            <TextInput
              value={pollOptA}
              onChangeText={setPollOptA}
              placeholder="1. Seçenek"
              placeholderTextColor="#64748B"
              className="flex-1 rounded-xl bg-surface border border-border px-3 py-2 text-xs text-foreground"
            />
            <TextInput
              value={pollOptB}
              onChangeText={setPollOptB}
              placeholder="2. Seçenek"
              placeholderTextColor="#64748B"
              className="flex-1 rounded-xl bg-surface border border-border px-3 py-2 text-xs text-foreground"
            />
          </View>
          <Button variant="primary" size="sm" onPress={handleCreatePoll}>
            <BarChart3 size={14} color="#03150E" />
            <Button.Label>Anketi Gönder</Button.Label>
          </Button>
        </Surface>
      ) : null}

      {/* HeroUI InputGroup + VoiceNote Modern Composer Bar */}
      <View className="flex-row items-center gap-2 pt-1">
        <Pressable
          onPress={() => {
            triggerLightHaptic();
            setTrayMode(trayMode === 'closed' ? 'menu' : 'closed');
          }}
          accessibilityLabel="Zengin Ek Seçenekleri"
          className="h-11 w-11 rounded-2xl bg-surface-secondary border border-border items-center justify-center"
        >
          {trayMode === 'closed' ? (
            <Plus size={18} color="#10B981" />
          ) : (
            <X size={18} color="#94A3B8" />
          )}
        </Pressable>

        <View className="flex-1">
          <InputGroup>
            <InputGroup.Input
              value={draftText}
              onChangeText={setDraftText}
              placeholder="Gruba mesaj yaz..."
              onSubmitEditing={handleSendText}
              returnKeyType="send"
            />
            <InputGroup.Suffix>
              <Pressable
                onPress={handleSendText}
                accessibilityLabel="Mesaj Gönder"
                className="h-8 w-8 rounded-xl bg-accent items-center justify-center"
              >
                <Send size={14} color="#03150E" />
              </Pressable>
            </InputGroup.Suffix>
          </InputGroup>
        </View>

        <VoiceNote onSend={handleSendVoice} />
      </View>

      <MemoryLightboxModal
        memory={activeLightboxMemory}
        onClose={() => setLightboxMemoryId(null)}
      />
    </View>
  );
}
