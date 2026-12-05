import {
  calculateMemberBalances,
  checkGroupCreationEntitlement,
  detectSocialSource,
  generateInviteCode,
  simplifyDebts,
  splitEqually,
  type CurrencyCode,
  type GroupType,
  type LocationShareMode,
  type MemberRole,
  type PlaceCategory,
  type PlanTier,
  type SimplifiedTransfer,
  type SocialSourcePlatform,
} from '@zelro/shared';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  analyzeZelroPrompt,
  type AiActionDraft,
  type ZelroAiMessage,
} from '../../ai/zelro-ai-engine';
import { resolveTurkishCoords } from '../../explore/components/turkish-coords';
import {
  clearPersistedWorkspaceStorage,
  createSafeWorkspaceStorage,
  WORKSPACE_STORAGE_KEY,
} from '../../../lib/workspace-storage';

export type { AiActionDraft, ZelroAiMessage };

export type DisplayCurrency = 'TRY' | 'USD' | 'EUR';

export type InviteJoinStatus = 'idle' | 'pending' | 'approved' | 'rejected';

export interface PreviewMember {
  userId: string;
  publicId: string;
  firstName: string;
  lastName: string;
  username: string;
  role: MemberRole;
  avatarColors: readonly [string, string];
  avatarUrl?: string;
}

export type FriendRelationStatus =
  | 'accepted'
  | 'incoming_pending'
  | 'outgoing_pending'
  | 'none';

export interface FriendLiveLocation {
  userId: string;
  latitude: number;
  longitude: number;
  placeLabel: string;
  city: string;
  updatedLabel: string;
  shareMode: LocationShareMode;
  activeGroupName?: string;
  activityLabel?: string;
  batteryPercent?: number;
}

export interface PlaceTipItem {
  id: string;
  kind: 'drink' | 'eat' | 'do' | 'tip';
  title: string;
  description: string;
}

export interface PlaceSocialLinks {
  instagram?: string;
  tiktok?: string;
  googleMaps?: string;
  website?: string;
}

export type LocationPrecision = 'exact' | 'neighborhood' | 'city';

export type SavingsGoalCategory = 'travel' | 'tech' | 'emergency' | 'home' | 'custom';

export interface SavingsGoalContribution {
  id: string;
  amountMinor: number;
  createdAtLabel: string;
  note?: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetMinor: number;
  savedMinor: number;
  targetDateLabel: string;
  monthsRemaining: number;
  category: SavingsGoalCategory;
  accentColor: string;
  contributions: SavingsGoalContribution[];
}

export interface PlaceCollection {
  id: string;
  name: string;
  emoji: string;
  accentColor: string;
}

export type PlaceVisitStatus = 'want_to_try' | 'visited';

export type SubscriptionCategory = 'entertainment' | 'music' | 'cloud' | 'fitness' | 'other';

export type AppNotificationKind =
  | 'finance'
  | 'group'
  | 'travel'
  | 'social'
  | 'subscription'
  | 'goal';

export interface AppNotification {
  id: string;
  kind: AppNotificationKind;
  title: string;
  body: string;
  createdAtLabel: string;
  read: boolean;
  route?: string;
  routeParams?: Record<string, string>;
}

export interface SavedPlace {
  id: string;
  title: string;
  city: string;
  neighborhood: string;
  category: PlaceCategory;
  latitude: number;
  longitude: number;
  sourcePlatform: SocialSourcePlatform;
  sourceUrl: string;
  aiSummary: string;
  estimatedCostMinor: number;
  currency: CurrencyCode;
  savedByUserId: string;
  savedAt: string;
  memoryCount: number;
  collectionIds?: string[];
  visitStatus?: PlaceVisitStatus;
  coverImageUrl?: string;
  galleryImages?: string[];
  address?: string;
  openingHours?: string;
  rating?: number;
  priceLevel?: '₺' | '₺₺' | '₺₺₺';
  bestTimeLabel?: string;
  highlights?: PlaceTipItem[];
  tags?: string[];
  socialLinks?: PlaceSocialLinks;
  creatorHandle?: string;
  creatorNote?: string;
}

export interface TripStop {
  id: string;
  groupId: string;
  dayNumber: number;
  timeLabel: string;
  title: string;
  category: PlaceCategory;
  latitude: number;
  longitude: number;
  estimatedCostMinor: number;
  linkedExpenseId?: string;
  isCompleted: boolean;
  addedByName: string;
  sourcePlatform?: SocialSourcePlatform;
}

export interface CuratedCityGuide {
  id: string;
  title: string;
  city: string;
  authorUserId: string;
  description: string;
  placeIds: string[];
  likesCount: number;
  coverColors: readonly [string, string];
}

export interface PreviewExpense {
  id: string;
  groupId: string;
  title: string;
  categoryName: string;
  merchantKey?: string;
  paidByUserId: string;
  amountMinor: number;
  currency: CurrencyCode;
  occurredAt: string;
  splits: Array<{ userId: string; amountMinor: number }>;
}

export interface PreviewGroup {
  id: string;
  name: string;
  type: GroupType;
  currency: CurrencyCode;
  inviteCode: string;
  approvalRequired: boolean;
  accentColor?: string;
  description?: string;
  coverImageUrl?: string;
  createdAtLabel?: string;
  budgetMinor?: number;
  dateRange?: { from: string; to?: string };
  members: PreviewMember[];
  expenses: PreviewExpense[];
  settlements: Array<{ fromUserId: string; toUserId: string; amountMinor: number }>;
}

export interface GroupTaskItem {
  id: string;
  groupId: string;
  title: string;
  detail: string;
  completed: boolean;
  assigneeUserId?: string;
}

export interface PreviewSubscription {
  id: string;
  name: string;
  merchantKey: string;
  dueLabel: string;
  amountMinor: number;
  currency: CurrencyCode;
  active: boolean;
  reminderEnabled: boolean;
  category?: SubscriptionCategory;
  billingCycle?: 'monthly' | 'yearly';
  renewalDay?: number;
  priceHistory?: Array<{ dateLabel: string; amountMinor: number }>;
  unusedFlag?: boolean;
}

export type AuditKind = 'expense' | 'settlement' | 'security';

export interface PreviewAuditEntry {
  id: string;
  groupId: string;
  groupName: string;
  kind: AuditKind;
  actorName: string;
  actorUsername: string;
  summary: string;
  createdAt: string;
}

export interface GlobalToastState {
  id: string;
  title: string;
  tone?: 'success' | 'warning' | 'info';
}

export type MemoryMood = 'keyifli' | 'lezzet' | 'manzara' | 'gece' | 'ekip';

export interface MemoryReaction {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface SharedMemory {
  id: string;
  groupId?: string;
  placeId?: string;
  placeTitle?: string;
  city?: string;
  expenseId?: string;
  authorUserId: string;
  photoUrl: string;
  caption: string;
  mood: MemoryMood;
  takenAtLabel: string;
  locationLabel: string;
  latitude?: number;
  longitude?: number;
  year?: number;
  accentColor?: string;
  aspect: 'tall' | 'square' | 'wide';
  reactions: MemoryReaction[];
}

export type ChatMessageKind = 'text' | 'memory' | 'place' | 'expense' | 'poll' | 'voice';

export interface GroupPollOption {
  id: string;
  label: string;
  voterIds: string[];
}

export interface GroupChatMessage {
  id: string;
  groupId: string;
  senderUserId: string;
  kind: ChatMessageKind;
  text?: string;
  memoryId?: string;
  placeId?: string;
  expenseId?: string;
  voiceDurationMs?: number;
  pollQuestion?: string;
  pollOptions?: GroupPollOption[];
  createdAtLabel: string;
  reactions: MemoryReaction[];
}

export type ActiveSheetState =
  | null
  | { type: 'add-expense'; defaultGroupId?: string }
  | { type: 'add-memory'; defaultGroupId?: string; defaultPlaceId?: string }
  | { type: 'create-group'; defaultType?: GroupType }
  | { type: 'join-group' }
  | { type: 'quick-actions' }
  | { type: 'extract-place'; defaultGroupId?: string; initialUrl?: string }
  | { type: 'add-friend' }
  | { type: 'global-search' }
  | { type: 'notifications' };

// Preview FX multipliers relative to TRY (Phase 2 replaces with live Cloudflare FX feed)
const TRY_DIVISOR_BY_CURRENCY: Record<DisplayCurrency, number> = {
  TRY: 1,
  USD: 42.67,
  EUR: 47.23,
};

export function convertFromTryMinor(
  tryMinor: number,
  targetCurrency: DisplayCurrency,
): number {
  const divisor = TRY_DIVISOR_BY_CURRENCY[targetCurrency];
  return Math.round(tryMinor / divisor);
}

interface DemoWorkspaceState {
  currentUserId: string;
  currentUser: {
    publicId: string;
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    planTier: PlanTier;
    avatarUrl?: string;
  };
  knownUsers: PreviewMember[];
  friendRelations: Record<string, FriendRelationStatus>;
  myLocationShareMode: LocationShareMode;
  locationPrecision: LocationPrecision;
  locationShareGroupId: string | null;
  friendLocations: FriendLiveLocation[];
  places: SavedPlace[];
  placeCollections: PlaceCollection[];
  tripStops: TripStop[];
  cityGuides: CuratedCityGuide[];
  displayCurrency: DisplayCurrency;
  monthlyBudgetMinor: number;
  netWorthMinor: number;
  trendPercent: number;
  groups: PreviewGroup[];
  subscriptions: PreviewSubscription[];
  savingsGoals: SavingsGoal[];
  audits: PreviewAuditEntry[];
  notifications: AppNotification[];
  aiQuotaDailyLimit: number;
  aiQueriesUsedToday: number;
  aiMessages: ZelroAiMessage[];
  pinnedWidgetIds: string[];
  hideBalances: boolean;
  biometricLockEnabled: boolean;
  notificationsEnabled: boolean;
  paywallOpen: boolean;
  toast: GlobalToastState | null;
  activeSheet: ActiveSheetState;
  inviteJoinStatuses: Record<string, InviteJoinStatus>;
  submitGroupJoinRequest: (inviteCode: string) => InviteJoinStatus;
  setGroupJoinRequestStatus: (inviteCode: string, status: InviteJoinStatus) => void;
  cycleDisplayCurrency: () => void;
  toggleHideBalances: () => void;
  toggleBiometricLock: () => void;
  toggleNotifications: () => void;
  setPaywallOpen: (open: boolean) => void;
  showToast: (title: string, tone?: 'success' | 'warning' | 'info') => void;
  clearToast: () => void;
  openSheet: (sheet: Exclude<ActiveSheetState, null>) => void;
  closeSheet: () => void;
  togglePlanTierForPreview: () => void;
  toggleSubscriptionReminder: (subId: string) => void;
  setMyLocationShareMode: (mode: LocationShareMode) => void;
  setLocationPrecision: (precision: LocationPrecision) => void;
  setLocationShareGroupId: (groupId: string | null) => void;
  stopLocationSharing: () => void;
  createCollection: (input: { name: string; emoji?: string; accentColor?: string }) => PlaceCollection;
  togglePlaceCollection: (placeId: string, collectionId: string) => void;
  togglePlaceVisitStatus: (placeId: string) => void;
  addSavingsGoal: (input: {
    title: string;
    targetMinor: number;
    monthsRemaining: number;
    category?: SavingsGoalCategory;
    accentColor?: string;
  }) => SavingsGoal;
  contributeToGoal: (goalId: string, amountMinor: number, note?: string) => void;
  deleteSavingsGoal: (goalId: string) => void;
  updateSubscriptionPrice: (subId: string, newAmountMinor: number) => void;
  toggleSubscriptionUnused: (subId: string) => void;
  deleteSubscription: (subId: string) => void;
  markNotificationRead: (notifId: string) => void;
  markAllNotificationsRead: () => void;
  sendAiPrompt: (prompt: string) => { ok: boolean; reason?: 'QUOTA_REACHED' };
  applyAiDraft: (messageId: string) => {
    ok: boolean;
    route?: { pathname: string; params?: Record<string, string> };
    sheet?: Exclude<ActiveSheetState, null>;
    toastMessage?: string;
  };
  clearAiConversation: () => void;
  togglePinnedWidget: (widgetId: string) => void;
  loadShowcaseWorkspace: () => void;
  resetWorkspaceData: () => void;
  sendFriendRequest: (targetUserId: string) => void;
  sendFriendRequestByIdentifier: (
    identifier: string,
    options?: { instantConnect?: boolean; fullName?: string },
  ) => {
    ok: boolean;
    user?: PreviewMember;
    error?: string;
  };
  respondFriendRequest: (targetUserId: string, accept: boolean) => void;
  inviteFriendToGroup: (groupId: string, userId: string) => void;
  extractAndSavePlace: (input: {
    url: string;
    title: string;
    city: string;
    neighborhood: string;
    category: PlaceCategory;
    aiSummary: string;
    estimatedCostMinor: number;
    latitude: number;
    longitude: number;
    groupId?: string;
    dayNumber?: number;
    collectionIds?: string[];
  }) => SavedPlace;
  addSavedPlaceToGroupTrip: (placeId: string, groupId: string, dayNumber: number) => void;
  addPlaceMemoryPhoto: (placeId: string, uri: string) => void;
  addPlaceTip: (
    placeId: string,
    tip: { kind: PlaceTipItem['kind']; title: string; description: string },
  ) => void;
  toggleTripStopCompleted: (groupId: string, stopId: string) => void;
  convertTripStopToExpense: (groupId: string, stopId: string) => void;
  revertTripStopExpense: (groupId: string, stopId: string) => void;
  tryCreateGroup: (input: {
    name: string;
    type: GroupType;
    currency: CurrencyCode;
    approvalRequired: boolean;
    accentColor?: string;
    description?: string;
    budgetMinor?: number;
    coverImageUrl?: string;
    dateRange?: { from: string; to?: string };
  }) => { created: boolean; reason?: 'PLAN_LIMIT_REACHED'; groupId?: string };
  addExpense: (input: {
    groupId: string;
    title: string;
    amountMinor: number;
    categoryName: string;
    merchantKey?: string;
    paidByUserId?: string;
  }) => string | undefined;
  addSubscription: (input: {
    name: string;
    amountMinor: number;
    dueLabel: string;
    currency?: CurrencyCode;
    merchantKey?: string;
    category?: SubscriptionCategory;
    billingCycle?: 'monthly' | 'yearly';
    renewalDay?: number;
    reminderEnabled?: boolean;
  }) => PreviewSubscription;
  addGroupTask: (groupId: string, title: string, detail?: string) => GroupTaskItem | undefined;
  setMonthlyBudgetMinor: (amountMinor: number) => void;
  createCityGuideFromPlaces: (city?: string) => CuratedCityGuide | undefined;
  addReceiptSplitExpense: (input: {
    groupId: string;
    merchant: string;
    sharedItems: Array<{ name: string; amountMinor: number }>;
    personalItems: Array<{ name: string; amountMinor: number }>;
  }) => void;
  addQuickExpense: (groupId: string, title: string, amountMinor: number) => void;
  recordTransferSettlement: (groupId: string, transfer: SimplifiedTransfer) => void;
  rotateInviteCode: (groupId: string) => void;
  memories: SharedMemory[];
  groupMessages: GroupChatMessage[];
  groupTasks: GroupTaskItem[];
  biometricLocked: boolean;
  setBiometricLocked: (locked: boolean) => void;
  updateGroupColor: (groupId: string, color: string) => void;
  reorderGroupTasks: (groupId: string, orderedIds: string[]) => void;
  toggleGroupTask: (taskId: string) => void;
  reorderTripStops: (groupId: string, orderedIds: string[]) => void;
  addMemory: (input: {
    photoUrl: string;
    caption: string;
    mood: MemoryMood;
    groupId?: string;
    placeId?: string;
    locationLabel?: string;
    accentColor?: string;
    shareToChat?: boolean;
  }) => SharedMemory;
  toggleMemoryReaction: (memoryId: string, emoji: string) => void;
  sendGroupMessage: (input: {
    groupId: string;
    kind: ChatMessageKind;
    text?: string;
    memoryId?: string;
    placeId?: string;
    expenseId?: string;
    voiceDurationMs?: number;
    pollQuestion?: string;
    pollOptions?: string[];
  }) => GroupChatMessage;
  toggleChatReaction: (messageId: string, emoji: string) => void;
  voteGroupPoll: (messageId: string, optionId: string) => void;
}

const CURRENT_USER_ID = '11111111-1111-4111-8111-111111111111';

const MEMBER_PROFILES = {
  melih: {
    userId: CURRENT_USER_ID,
    publicId: 'ZLR#4829',
    firstName: 'Melih',
    lastName: 'Koçhan',
    username: 'melihkochan',
    avatarColors: ['#10B981', '#0D9488'] as const,
    avatarUrl: 'https://randomuser.me/api/portraits/men/32.jpg',
  },
};

const KNOWN_USERS_LIST: PreviewMember[] = [
  { ...MEMBER_PROFILES.melih, role: 'owner' },
];

const FRIEND_AVATAR_PALETTE: ReadonlyArray<readonly [string, string]> = [
  ['#38BDF8', '#6366F1'],
  ['#8B5CF6', '#EC4899'],
  ['#F59E0B', '#F43F5E'],
  ['#06B6D4', '#3B82F6'],
  ['#EC4899', '#F97316'],
];

const GROUP_DEFAULT_COVER: Record<GroupType, string> = {
  trip: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80',
  home: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1000&q=80',
  friends: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80',
  couple: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1000&q=80',
  personal: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1000&q=80',
};

const GROUP_DEFAULT_DESCRIPTION: Record<GroupType, string> = {
  trip: 'Ortak gezi bütçesi, rota durakları, anılar ve harcama paylaşımı.',
  home: 'Ev faturaları, market alışverişi ve ortak yaşam masraflarını şeffafça yönet.',
  friends: 'Arkadaş buluşmaları, yemekler ve ortak etkinlik hesaplarını tek tıkla bölüş.',
  couple: 'Ortak birikimler, planlar ve günlük masraflar için izole alan.',
  personal: 'Kişisel bütçe, hedefler ve abonelik takibi çalışma alanı.',
};

function toAsciiUsername(raw: string): string {
  const trMap: Record<string, string> = {
    ç: 'c',
    Ç: 'c',
    ğ: 'g',
    Ğ: 'g',
    ı: 'i',
    İ: 'i',
    ö: 'o',
    Ö: 'o',
    ş: 's',
    Ş: 's',
    ü: 'u',
    Ü: 'u',
  };
  const replaced = raw
    .split('')
    .map((ch) => trMap[ch] ?? ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return replaced || 'zelrouye';
}

function generateDeterministicZlrId(seed: string, existingIds: Set<string>): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 9000;
  }
  let codeNum = 1000 + Math.abs(hash);
  let candidate = `ZLR#${codeNum}`;
  while (existingIds.has(candidate)) {
    codeNum = 1000 + ((codeNum - 1000 + 17) % 9000);
    candidate = `ZLR#${codeNum}`;
  }
  return candidate;
}

const PLACE_CATEGORY_DEFAULTS: Record<
  PlaceCategory,
  {
    coverImageUrl: string;
    openingHours: string;
    bestTimeLabel: string;
    tags: string[];
    highlights: PlaceTipItem[];
  }
> = {
  cafe: {
    coverImageUrl:
      'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1000&q=80',
    openingHours: '08:30 – 22:30',
    bestTimeLabel: 'Sabah 09:30 · Az kalabalık',
    tags: ['3. Dalga Kahve', 'Wi-Fi', 'Tatlı'],
    highlights: [
      {
        id: 'tip-def-cafe-1',
        kind: 'drink',
        title: 'Buzlu V60 / Cortado',
        description: 'Günün single-origin çekirdeği ile baristanın imza demlemesini iste.',
      },
      {
        id: 'tip-def-cafe-2',
        kind: 'eat',
        title: 'Bademli Kruvasan',
        description: 'Sabah fırından çıkan taze partiye denk gelirsen kaçırma.',
      },
    ],
  },
  restaurant: {
    coverImageUrl:
      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80',
    openingHours: '12:00 – 23:30',
    bestTimeLabel: 'Akşam 19:00 · Rezervasyon önerilir',
    tags: ['Paylaşımlı Masa', 'Şef Seçkisi', 'Grup Dostu'],
    highlights: [
      {
        id: 'tip-def-rest-1',
        kind: 'eat',
        title: 'Ortaya Paylaşımlı Başlangıçlar',
        description: 'Mekanın meze ve sıcak tabaklarını ortaya söyleyip grupta eşit bölmek en verimlisi.',
      },
      {
        id: 'tip-def-rest-2',
        kind: 'tip',
        title: 'Pencere Kenarı Masa',
        description: 'Gittiğinde üst kat veya bahçe masası müsaitliğini sor.',
      },
    ],
  },
  photo_spot: {
    coverImageUrl:
      'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1000&q=80',
    openingHours: '06:00 – 23:00',
    bestTimeLabel: '18:15 – 19:15 · Altın Saat',
    tags: ['Gün Batımı', 'Manzara', 'Reels Noktası'],
    highlights: [
      {
        id: 'tip-def-photo-1',
        kind: 'do',
        title: '0.5x Geniş Açı & Altın Saat',
        description: 'Gün batımından 35 dk önce gelip gökyüzü kızıl tonuna geçerken çekim yap.',
      },
      {
        id: 'tip-def-photo-2',
        kind: 'tip',
        title: 'Köşe Merdiven Açısı',
        description: 'Ana kalabalığın hemen bir sokak altında silüet kareler çok daha temiz çıkar.',
      },
    ],
  },
  nature: {
    coverImageUrl:
      'https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=1000&q=80',
    openingHours: '08:00 – 20:00',
    bestTimeLabel: 'Sabah 09:00 · Temiz hava',
    tags: ['Doğa', 'Yürüyüş', 'Hafta Sonu'],
    highlights: [
      {
        id: 'tip-def-nature-1',
        kind: 'do',
        title: 'Kısa Parkur Yürüyüşü',
        description: 'Seyir noktasına çıkan patikada su geçirmez tabanlı ayakkabı rahat ettirir.',
      },
      {
        id: 'tip-def-nature-2',
        kind: 'drink',
        title: 'Termos / Sıcak Çay Molası',
        description: 'Gölge alanlar serin olduğu için yanında ince bir üst bulundur.',
      },
    ],
  },
  landmark: {
    coverImageUrl:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80',
    openingHours: '07:00 – 22:00',
    bestTimeLabel: 'Sabah Erken / Gün Batımı',
    tags: ['Simge Nokta', 'Grup Rotası', 'Anı'],
    highlights: [
      {
        id: 'tip-def-lm-1',
        kind: 'do',
        title: 'Yürüyüş & Panorama Turu',
        description: 'Giriş yoğunluğu olmadan sabah saatinde turu tamamlamak ideal.',
      },
      {
        id: 'tip-def-lm-2',
        kind: 'tip',
        title: 'Online Bilet / Sıra Kontrolü',
        description: 'Hafta sonları QR bilet veya rehberli giriş zaman kazandırır.',
      },
    ],
  },
  hotel: {
    coverImageUrl:
      'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1000&q=80',
    openingHours: 'Check-in 14:00 · Check-out 11:00',
    bestTimeLabel: 'Gün Boyu · Konaklama',
    tags: ['Konaklama', 'Grup Evi', 'Rahat'],
    highlights: [
      {
        id: 'tip-def-hotel-1',
        kind: 'do',
        title: 'Grup Check-in Planı',
        description: 'Anahtar teslimini ve ev market alışverişini grup kasasına bağlayabilirsin.',
      },
    ],
  },
  nightlife: {
    coverImageUrl:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80',
    openingHours: '19:00 – 03:00',
    bestTimeLabel: '22:00 – 01:00 · Canlı Müzik',
    tags: ['Kokteyl', 'Teras', 'Gece Hayatı'],
    highlights: [
      {
        id: 'tip-def-night-1',
        kind: 'drink',
        title: 'İmza Kokteyl & Sahne',
        description: 'Cuma-Cumartesi canlı performans saatinden 30 dk önce masada ol.',
      },
    ],
  },
};

function buildPlaceDetailDefaults(input: {
  title: string;
  city: string;
  neighborhood: string;
  category: PlaceCategory;
  latitude: number;
  longitude: number;
  estimatedCostMinor: number;
  sourcePlatform: SocialSourcePlatform;
  sourceUrl: string;
}): Pick<
  SavedPlace,
  | 'coverImageUrl'
  | 'galleryImages'
  | 'address'
  | 'openingHours'
  | 'rating'
  | 'priceLevel'
  | 'bestTimeLabel'
  | 'highlights'
  | 'tags'
  | 'socialLinks'
  | 'creatorHandle'
  | 'creatorNote'
> {
  const def = PLACE_CATEGORY_DEFAULTS[input.category];
  const priceLevel: '₺' | '₺₺' | '₺₺₺' =
    input.estimatedCostMinor >= 90_000
      ? '₺₺₺'
      : input.estimatedCostMinor >= 40_000
        ? '₺₺'
        : '₺';
  return {
    coverImageUrl: def.coverImageUrl,
    galleryImages: [def.coverImageUrl],
    address: `${input.neighborhood}, ${input.city}`,
    openingHours: def.openingHours,
    rating: 4.8,
    priceLevel,
    bestTimeLabel: def.bestTimeLabel,
    highlights: def.highlights,
    tags: def.tags,
    socialLinks: {
      instagram: input.sourcePlatform === 'instagram' ? input.sourceUrl : undefined,
      tiktok: input.sourcePlatform === 'tiktok' ? input.sourceUrl : undefined,
      googleMaps: `https://maps.google.com/?q=${input.latitude},${input.longitude}`,
    },
    creatorHandle: '@zelrokesif',
    creatorNote: 'Kullanıcı tarafından keşif haritasına eklendi.',
  };
}

const INITIAL_FRIEND_LOCATIONS: FriendLiveLocation[] = [];
const INITIAL_PLACES: SavedPlace[] = [];
const INITIAL_TRIP_STOPS: TripStop[] = [];
const INITIAL_CITY_GUIDES: CuratedCityGuide[] = [];
const INITIAL_GROUPS: PreviewGroup[] = [];
const INITIAL_SUBSCRIPTIONS: PreviewSubscription[] = [];
const INITIAL_AUDITS: PreviewAuditEntry[] = [];

export function computeGroupSummary(group: PreviewGroup, currentUserId: string) {
  const balances = calculateMemberBalances(group.expenses, group.settlements);
  const transfers = simplifyDebts(balances);
  const myBalanceMinor = balances[currentUserId] ?? 0;
  const totalSpendMinor = group.expenses.reduce((sum, e) => sum + e.amountMinor, 0);
  return { balances, transfers, myBalanceMinor, totalSpendMinor };
}

export function computeGlobalCreditsAndDebts(
  groups: readonly PreviewGroup[],
  currentUserId: string,
) {
  let totalCreditMinor = 0;
  let totalDebtMinor = 0;

  for (const group of groups) {
    const { myBalanceMinor } = computeGroupSummary(group, currentUserId);
    if (myBalanceMinor > 0) {
      totalCreditMinor += myBalanceMinor;
    } else if (myBalanceMinor < 0) {
      totalDebtMinor += Math.abs(myBalanceMinor);
    }
  }

  return {
    totalCreditMinor,
    totalDebtMinor,
    netMinor: totalCreditMinor - totalDebtMinor,
  };
}

export function computeRelationshipStats(
  groups: readonly PreviewGroup[],
  currentUserId: string,
  targetUserId: string,
) {
  const sharedGroups = groups.filter(
    (g) =>
      g.members.some((m) => m.userId === currentUserId) &&
      g.members.some((m) => m.userId === targetUserId),
  );

  const sharedExpenses: Array<{ expense: PreviewExpense; group: PreviewGroup }> = [];
  let netWithTargetMinor = 0;

  for (const group of sharedGroups) {
    for (const expense of group.expenses) {
      const involvesCurrent =
        expense.paidByUserId === currentUserId ||
        expense.splits.some((s) => s.userId === currentUserId);
      const involvesTarget =
        expense.paidByUserId === targetUserId ||
        expense.splits.some((s) => s.userId === targetUserId);

      if (involvesCurrent && involvesTarget) {
        sharedExpenses.push({ expense, group });
      }
    }

    const { transfers } = computeGroupSummary(group, currentUserId);
    for (const transfer of transfers) {
      if (transfer.fromUserId === targetUserId && transfer.toUserId === currentUserId) {
        netWithTargetMinor += transfer.amountMinor;
      } else if (
        transfer.fromUserId === currentUserId &&
        transfer.toUserId === targetUserId
      ) {
        netWithTargetMinor -= transfer.amountMinor;
      }
    }
  }

  const sharedSpendTotalMinor = sharedExpenses.reduce(
    (sum, item) => sum + item.expense.amountMinor,
    0,
  );

  return {
    sharedGroups,
    sharedGroupCount: sharedGroups.length,
    sharedExpenses,
    sharedExpenseCount: sharedExpenses.length,
    sharedSpendTotalMinor,
    netWithTargetMinor,
  };
}

export interface CategorySlice {
  categoryName: string;
  amountMinor: number;
  sharePercent: number;
}

export function computeCategoryBreakdown(
  groups: readonly PreviewGroup[],
): CategorySlice[] {
  const map = new Map<string, number>();
  let total = 0;

  for (const group of groups) {
    for (const exp of group.expenses) {
      const prev = map.get(exp.categoryName) ?? 0;
      map.set(exp.categoryName, prev + exp.amountMinor);
      total += exp.amountMinor;
    }
  }

  return Array.from(map.entries())
    .map(([categoryName, amountMinor]) => ({
      categoryName,
      amountMinor,
      sharePercent: total > 0 ? Math.round((amountMinor / total) * 100) : 0,
    }))
    .sort((a, b) => b.amountMinor - a.amountMinor);
}

export const CURATED_MEMORY_PHOTOS = [
  {
    id: 'preset-lake',
    label: 'Sahil & Doğa',
    url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80',
  },
  {
    id: 'preset-waterfall',
    label: 'Şelale & Orman',
    url: 'https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=1000&q=80',
  },
  {
    id: 'preset-coffee',
    label: 'Kafe Molası',
    url: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1000&q=80',
  },
  {
    id: 'preset-galata',
    label: 'Gün Batımı',
    url: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1000&q=80',
  },
  {
    id: 'preset-dinner',
    label: 'Akşam Masası',
    url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80',
  },
] as const;

export function computeMonthlySavingRecommendationMinor(goal: SavingsGoal): number {
  const remainingMinor = Math.max(0, goal.targetMinor - goal.savedMinor);
  if (remainingMinor === 0) return 0;
  const months = Math.max(1, goal.monthsRemaining);
  return Math.ceil(remainingMinor / months);
}

export function computeSubscriptionTotals(subscriptions: readonly PreviewSubscription[]) {
  const activeSubs = subscriptions.filter((s) => s.active);
  const monthlyTotalMinor = activeSubs.reduce((sum, s) => {
    const cycle = s.billingCycle ?? 'monthly';
    return sum + (cycle === 'yearly' ? Math.round(s.amountMinor / 12) : s.amountMinor);
  }, 0);
  const yearlyTotalMinor = activeSubs.reduce((sum, s) => {
    const cycle = s.billingCycle ?? 'monthly';
    return sum + (cycle === 'yearly' ? s.amountMinor : s.amountMinor * 12);
  }, 0);
  const unusedSubs = activeSubs.filter((s) => Boolean(s.unusedFlag));
  const potentialYearlySavingsMinor = unusedSubs.reduce((sum, s) => {
    const cycle = s.billingCycle ?? 'monthly';
    return sum + (cycle === 'yearly' ? s.amountMinor : s.amountMinor * 12);
  }, 0);
  return {
    activeCount: activeSubs.length,
    unusedCount: unusedSubs.length,
    monthlyTotalMinor,
    yearlyTotalMinor,
    potentialYearlySavingsMinor,
  };
}

export const INITIAL_PLACE_COLLECTIONS: PlaceCollection[] = [
  { id: 'col-wishlist', name: 'Gitmek İstediklerim', emoji: '✨', accentColor: '#10B981' },
  { id: 'col-cafes', name: 'Kafeler', emoji: '☕', accentColor: '#F59E0B' },
  { id: 'col-trips', name: 'Tatil Rotaları', emoji: '✈️', accentColor: '#38BDF8' },
  { id: 'col-romantic', name: 'Romantik Mekanlar', emoji: '💫', accentColor: '#EC4899' },
  { id: 'col-friends', name: 'Arkadaşlarla Gidilecekler', emoji: '🥂', accentColor: '#8B5CF6' },
];

const INITIAL_PINNED_WIDGETS = [
  'net-worth',
  'upcoming-sub',
  'group-debt',
  'trip-countdown',
  'recent-expenses',
];

const INITIAL_MEMORIES: SharedMemory[] = [];
const INITIAL_GROUP_MESSAGES: GroupChatMessage[] = [];
const INITIAL_GROUP_TASKS: GroupTaskItem[] = [];
const INITIAL_SAVINGS_GOALS: SavingsGoal[] = [];
const INITIAL_NOTIFICATIONS: AppNotification[] = [];

const GOAL_ACCENT_BY_CAT: Record<SavingsGoalCategory, string> = {
  travel: '#10B981',
  tech: '#38BDF8',
  emergency: '#F59E0B',
  home: '#8B5CF6',
  custom: '#34D399',
};

function makeNotification(input: {
  kind: AppNotificationKind;
  title: string;
  body: string;
  route?: string;
  routeParams?: Record<string, string>;
}): AppNotification {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    kind: input.kind,
    title: input.title,
    body: input.body,
    createdAtLabel: `${hh}:${mm}`,
    read: false,
    route: input.route,
    routeParams: input.routeParams,
  };
}

function getFreshInitialData() {
  return {
    currentUserId: CURRENT_USER_ID,
    currentUser: {
      publicId: 'ZLR#4829',
      firstName: 'Melih',
      lastName: 'Koçhan',
      username: 'melihkochan',
      email: 'melih.kochan@zelro.app',
      planTier: 'free' as PlanTier,
      avatarUrl: MEMBER_PROFILES.melih.avatarUrl,
    },
    knownUsers: KNOWN_USERS_LIST,
    friendRelations: {} as Record<string, FriendRelationStatus>,
    myLocationShareMode: 'ghost' as LocationShareMode,
    locationPrecision: 'neighborhood' as LocationPrecision,
    locationShareGroupId: null as string | null,
    friendLocations: INITIAL_FRIEND_LOCATIONS,
    places: INITIAL_PLACES,
    placeCollections: INITIAL_PLACE_COLLECTIONS,
    tripStops: INITIAL_TRIP_STOPS,
    cityGuides: INITIAL_CITY_GUIDES,
    displayCurrency: 'TRY' as DisplayCurrency,
    monthlyBudgetMinor: 0,
    netWorthMinor: 0,
    trendPercent: 0,
    groups: INITIAL_GROUPS,
    subscriptions: INITIAL_SUBSCRIPTIONS,
    savingsGoals: INITIAL_SAVINGS_GOALS,
    audits: INITIAL_AUDITS,
    notifications: INITIAL_NOTIFICATIONS,
    aiQuotaDailyLimit: 5,
    aiQueriesUsedToday: 0,
    aiMessages: [] as ZelroAiMessage[],
    pinnedWidgetIds: INITIAL_PINNED_WIDGETS,
    memories: INITIAL_MEMORIES,
    groupMessages: INITIAL_GROUP_MESSAGES,
    groupTasks: INITIAL_GROUP_TASKS,
    hideBalances: false,
    biometricLockEnabled: false,
    biometricLocked: false,
    notificationsEnabled: true,
    paywallOpen: false,
    toast: null as GlobalToastState | null,
    activeSheet: null as ActiveSheetState,
    inviteJoinStatuses: {} as Record<string, InviteJoinStatus>,
  };
}

function getShowcaseInitialData() {
  const melihUser: PreviewMember = { ...MEMBER_PROFILES.melih, role: 'owner' };
  const emirhanUser: PreviewMember = {
    userId: 'usr-emirhan-kochan',
    publicId: 'ZLR#7412',
    firstName: 'Emirhan',
    lastName: 'Koçhan',
    username: 'emirhankochan',
    role: 'member',
    avatarColors: ['#38BDF8', '#6366F1'],
    avatarUrl: 'https://randomuser.me/api/portraits/men/44.jpg',
  };
  const selinUser: PreviewMember = {
    userId: 'usr-selin-kaya',
    publicId: 'ZLR#6294',
    firstName: 'Selin',
    lastName: 'Kaya',
    username: 'selinkaya',
    role: 'member',
    avatarColors: ['#EC4899', '#F59E0B'],
    avatarUrl: 'https://randomuser.me/api/portraits/women/44.jpg',
  };

  const tripId = 'grp-akcakoca-trip';
  const coffeeId = 'grp-kahve-ekibi';
  const memberIdsTrip = [melihUser.userId, emirhanUser.userId, selinUser.userId];
  const memberIdsCoffee = [melihUser.userId, emirhanUser.userId];

  const places: SavedPlace[] = [
    {
      id: 'plc-ceneviz-kalesi',
      title: 'Akçakoca Ceneviz Kalesi',
      city: 'Düzce',
      neighborhood: 'Akçakoca',
      category: 'nature',
      latitude: 41.0846,
      longitude: 31.0979,
      sourcePlatform: 'instagram',
      sourceUrl: 'https://instagram.com/reel/akcakoca-ceneviz-kalesi',
      aiSummary: 'Karadeniz’e hakim tarihi kale surları, koy manzarası ve gün batımı yürüyüş rotası.',
      estimatedCostMinor: 15_000,
      currency: 'TRY',
      savedByUserId: CURRENT_USER_ID,
      savedAt: 'Dün',
      memoryCount: 2,
      collectionIds: ['col-trips', 'col-wishlist'],
      visitStatus: 'visited',
      ...buildPlaceDetailDefaults({
        title: 'Akçakoca Ceneviz Kalesi',
        city: 'Düzce',
        neighborhood: 'Akçakoca',
        category: 'nature',
        latitude: 41.0846,
        longitude: 31.0979,
        estimatedCostMinor: 15_000,
        sourcePlatform: 'instagram',
        sourceUrl: 'https://instagram.com/reel/akcakoca-ceneviz-kalesi',
      }),
    },
    {
      id: 'plc-fakilli-magarasi',
      title: 'Fakıllı Mağarası',
      city: 'Düzce',
      neighborhood: 'Akçakoca',
      category: 'nature',
      latitude: 41.0458,
      longitude: 31.1782,
      sourcePlatform: 'tiktok',
      sourceUrl: 'https://tiktok.com/@kesif/fakilli-magarasi',
      aiSummary: 'Sarkıt ve dikitleriyle ünlü serin doğa durağı; kısa orman patikasıyla ulaşılıyor.',
      estimatedCostMinor: 12_000,
      currency: 'TRY',
      savedByUserId: CURRENT_USER_ID,
      savedAt: '2 gün önce',
      memoryCount: 1,
      collectionIds: ['col-trips'],
      visitStatus: 'want_to_try',
      ...buildPlaceDetailDefaults({
        title: 'Fakıllı Mağarası',
        city: 'Düzce',
        neighborhood: 'Akçakoca',
        category: 'nature',
        latitude: 41.0458,
        longitude: 31.1782,
        estimatedCostMinor: 12_000,
        sourcePlatform: 'tiktok',
        sourceUrl: 'https://tiktok.com/@kesif/fakilli-magarasi',
      }),
    },
    {
      id: 'plc-cuhalli-balik',
      title: 'Çuhallı Sahil Balık Masası',
      city: 'Düzce',
      neighborhood: 'Akçakoca',
      category: 'restaurant',
      latitude: 41.0914,
      longitude: 31.1322,
      sourcePlatform: 'maps',
      sourceUrl: 'https://maps.google.com/?q=41.0914,31.1322',
      aiSummary: 'Sahil kenarında taze mezgit, palamut ve gün batımı akşam yemeği.',
      estimatedCostMinor: 60_000,
      currency: 'TRY',
      savedByUserId: CURRENT_USER_ID,
      savedAt: 'Az önce',
      memoryCount: 1,
      collectionIds: ['col-friends', 'col-trips'],
      visitStatus: 'visited',
      ...buildPlaceDetailDefaults({
        title: 'Çuhallı Sahil Balık Masası',
        city: 'Düzce',
        neighborhood: 'Akçakoca',
        category: 'restaurant',
        latitude: 41.0914,
        longitude: 31.1322,
        estimatedCostMinor: 60_000,
        sourcePlatform: 'maps',
        sourceUrl: 'https://maps.google.com/?q=41.0914,31.1322',
      }),
    },
    {
      id: 'plc-moda-kahve',
      title: 'Moda Sahil 3. Dalga Kahve',
      city: 'İstanbul',
      neighborhood: 'Kadıköy',
      category: 'cafe',
      latitude: 40.9801,
      longitude: 29.0287,
      sourcePlatform: 'instagram',
      sourceUrl: 'https://instagram.com/reel/moda-sahil-kahve',
      aiSummary: 'Sabah filtre kahve, bademli kruvasan ve çalışma dostu sessiz köşe masalar.',
      estimatedCostMinor: 27_000,
      currency: 'TRY',
      savedByUserId: CURRENT_USER_ID,
      savedAt: '3 gün önce',
      memoryCount: 1,
      collectionIds: ['col-cafes', 'col-wishlist'],
      visitStatus: 'want_to_try',
      ...buildPlaceDetailDefaults({
        title: 'Moda Sahil 3. Dalga Kahve',
        city: 'İstanbul',
        neighborhood: 'Kadıköy',
        category: 'cafe',
        latitude: 40.9801,
        longitude: 29.0287,
        estimatedCostMinor: 27_000,
        sourcePlatform: 'instagram',
        sourceUrl: 'https://instagram.com/reel/moda-sahil-kahve',
      }),
    },
  ];

  const groups: PreviewGroup[] = [
    {
      id: tripId,
      name: 'Düzce Akçakoca Tatil Gezisi',
      type: 'trip',
      currency: 'TRY',
      inviteCode: 'ZLR-AKC26',
      approvalRequired: true,
      accentColor: '#10B981',
      description: 'Karadeniz kıyısında hafta sonu konaklama, rota ve ortak kasa.',
      coverImageUrl: GROUP_DEFAULT_COVER.trip,
      createdAtLabel: 'Bu hafta',
      budgetMinor: 1_500_000,
      dateRange: { from: '12 Ara', to: '14 Ara' },
      members: [melihUser, emirhanUser, selinUser],
      expenses: [
        {
          id: 'exp-akc-otel',
          groupId: tripId,
          title: 'Akçakoca Butik Otel (2 Gece)',
          categoryName: 'Konaklama',
          merchantKey: 'otel',
          paidByUserId: melihUser.userId,
          amountMinor: 480_000,
          currency: 'TRY',
          occurredAt: 'Dün · 18:40',
          splits: splitEqually(480_000, memberIdsTrip),
        },
        {
          id: 'exp-akc-balik',
          groupId: tripId,
          title: 'Çuhallı Sahil Balık Masası',
          categoryName: 'Yemek',
          merchantKey: 'restoran',
          paidByUserId: melihUser.userId,
          amountMinor: 180_000,
          currency: 'TRY',
          occurredAt: 'Bugün · 13:15',
          splits: splitEqually(180_000, memberIdsTrip),
        },
        {
          id: 'exp-akc-yakit',
          groupId: tripId,
          title: 'Otoyol & Yakıt Payı',
          categoryName: 'Ulaşım',
          merchantKey: 'ulasim',
          paidByUserId: emirhanUser.userId,
          amountMinor: 120_000,
          currency: 'TRY',
          occurredAt: 'Bugün · 09:30',
          splits: splitEqually(120_000, memberIdsTrip),
        },
      ],
      settlements: [],
    },
    {
      id: coffeeId,
      name: 'Hafta Sonu Kahve Ekibi',
      type: 'friends',
      currency: 'TRY',
      inviteCode: 'ZLR-KAHVE',
      approvalRequired: false,
      accentColor: '#38BDF8',
      description: 'Kadıköy ve Moda buluşmaları ortak hesabı.',
      coverImageUrl: GROUP_DEFAULT_COVER.friends,
      createdAtLabel: 'Geçen hafta',
      budgetMinor: 300_000,
      members: [melihUser, emirhanUser],
      expenses: [
        {
          id: 'exp-moda-kahve',
          groupId: coffeeId,
          title: 'Moda Kahve & Kruvasan',
          categoryName: 'Yemek',
          merchantKey: 'kahve',
          paidByUserId: emirhanUser.userId,
          amountMinor: 54_000,
          currency: 'TRY',
          occurredAt: '3 gün önce',
          splits: splitEqually(54_000, memberIdsCoffee),
        },
      ],
      settlements: [],
    },
  ];

  const tripStops: TripStop[] = [
    {
      id: 'stop-ceneviz',
      groupId: tripId,
      dayNumber: 1,
      timeLabel: '10:30',
      title: 'Akçakoca Ceneviz Kalesi',
      category: 'nature',
      latitude: 41.0846,
      longitude: 31.0979,
      estimatedCostMinor: 15_000,
      isCompleted: true,
      addedByName: 'Melih',
      sourcePlatform: 'instagram',
    },
    {
      id: 'stop-fakilli',
      groupId: tripId,
      dayNumber: 1,
      timeLabel: '14:30',
      title: 'Fakıllı Mağarası',
      category: 'nature',
      latitude: 41.0458,
      longitude: 31.1782,
      estimatedCostMinor: 12_000,
      isCompleted: false,
      addedByName: 'Emirhan',
      sourcePlatform: 'tiktok',
    },
    {
      id: 'stop-cuhalli',
      groupId: tripId,
      dayNumber: 2,
      timeLabel: '19:00',
      title: 'Çuhallı Sahil Balık Masası',
      category: 'restaurant',
      latitude: 41.0914,
      longitude: 31.1322,
      estimatedCostMinor: 60_000,
      linkedExpenseId: 'exp-akc-balik',
      isCompleted: true,
      addedByName: 'Melih',
      sourcePlatform: 'maps',
    },
  ];

  const memories: SharedMemory[] = [
    {
      id: 'mem-ceneviz-sunset',
      groupId: tripId,
      placeId: 'plc-ceneviz-kalesi',
      placeTitle: 'Akçakoca Ceneviz Kalesi',
      city: 'Düzce',
      authorUserId: melihUser.userId,
      photoUrl: CURATED_MEMORY_PHOTOS[0].url,
      caption: 'Ceneviz Kalesi’nde Karadeniz gün batımı',
      mood: 'manzara',
      takenAtLabel: 'Dün · 17:45',
      locationLabel: 'Akçakoca · Düzce',
      latitude: 41.0846,
      longitude: 31.0979,
      year: 2026,
      aspect: 'tall',
      reactions: [
        { emoji: '❤️', count: 3, reactedByMe: true },
        { emoji: '🔥', count: 2, reactedByMe: false },
      ],
    },
    {
      id: 'mem-cuhalli-dinner',
      groupId: tripId,
      placeId: 'plc-cuhalli-balik',
      placeTitle: 'Çuhallı Sahil Balık Masası',
      city: 'Düzce',
      authorUserId: emirhanUser.userId,
      photoUrl: CURATED_MEMORY_PHOTOS[4].url,
      caption: 'Sahilde ilk akşam balık masası',
      mood: 'lezzet',
      takenAtLabel: 'Dün · 20:15',
      locationLabel: 'Çuhallı · Akçakoca',
      latitude: 41.0914,
      longitude: 31.1322,
      year: 2026,
      aspect: 'wide',
      reactions: [{ emoji: '🤩', count: 2, reactedByMe: true }],
    },
    {
      id: 'mem-moda-kahve',
      groupId: coffeeId,
      placeId: 'plc-moda-kahve',
      placeTitle: 'Moda Sahil 3. Dalga Kahve',
      city: 'İstanbul',
      authorUserId: melihUser.userId,
      photoUrl: CURATED_MEMORY_PHOTOS[2].url,
      caption: 'Sabah V60 kahve molası',
      mood: 'keyifli',
      takenAtLabel: '3 gün önce',
      locationLabel: 'Moda · İstanbul',
      latitude: 40.9801,
      longitude: 29.0287,
      year: 2026,
      aspect: 'square',
      reactions: [{ emoji: '❤️', count: 1, reactedByMe: true }],
    },
  ];

  const savingsGoals: SavingsGoal[] = [
    {
      id: 'goal-tatil-fonu',
      title: 'Tatil Fonu',
      targetMinor: 3_000_000,
      savedMinor: 1_150_000,
      targetDateLabel: 'Haz 2027',
      monthsRemaining: 6,
      category: 'travel',
      accentColor: '#10B981',
      contributions: [
        { id: 'gc-1', amountMinor: 500_000, createdAtLabel: 'Bugün · 14:20', note: 'Maaş ayırımı' },
        { id: 'gc-2', amountMinor: 400_000, createdAtLabel: 'Geçen hafta', note: 'Ek birikim' },
        { id: 'gc-3', amountMinor: 250_000, createdAtLabel: '2 hafta önce', note: 'Başlangıç' },
      ],
    },
    {
      id: 'goal-yeni-telefon',
      title: 'Yeni Telefon',
      targetMinor: 5_000_000,
      savedMinor: 1_800_000,
      targetDateLabel: 'Eki 2027',
      monthsRemaining: 10,
      category: 'tech',
      accentColor: '#38BDF8',
      contributions: [
        { id: 'gc-4', amountMinor: 1_000_000, createdAtLabel: 'Bu ay', note: 'Aylık transfer' },
        { id: 'gc-5', amountMinor: 800_000, createdAtLabel: 'Geçen ay', note: 'Başlangıç' },
      ],
    },
    {
      id: 'goal-acil-durum',
      title: 'Acil Durum Fonu',
      targetMinor: 10_000_000,
      savedMinor: 3_500_000,
      targetDateLabel: 'Ara 2027',
      monthsRemaining: 12,
      category: 'emergency',
      accentColor: '#F59E0B',
      contributions: [
        { id: 'gc-6', amountMinor: 2_000_000, createdAtLabel: 'Bu ay', note: 'Otomatik birikim' },
        { id: 'gc-7', amountMinor: 1_500_000, createdAtLabel: 'Geçen ay', note: 'Ana kasa' },
      ],
    },
  ];

  const subscriptions: PreviewSubscription[] = [
    {
      id: 'sub-spotify',
      name: 'Spotify Duo',
      merchantKey: 'spotify',
      dueLabel: 'Her ayın 15’i',
      amountMinor: 14_900,
      currency: 'TRY',
      active: true,
      reminderEnabled: true,
      category: 'music',
      billingCycle: 'monthly',
      renewalDay: 15,
      priceHistory: [
        { dateLabel: 'Oca', amountMinor: 11_900 },
        { dateLabel: 'Kas', amountMinor: 14_900 },
      ],
      unusedFlag: false,
    },
    {
      id: 'sub-netflix',
      name: 'Netflix Standart',
      merchantKey: 'netflix',
      dueLabel: 'Her ayın 8’i',
      amountMinor: 22_900,
      currency: 'TRY',
      active: true,
      reminderEnabled: true,
      category: 'entertainment',
      billingCycle: 'monthly',
      renewalDay: 8,
      priceHistory: [
        { dateLabel: 'Başlangıç', amountMinor: 22_900 },
      ],
      unusedFlag: true,
    },
    {
      id: 'sub-icloud',
      name: 'iCloud+ 200 GB',
      merchantKey: 'icloud',
      dueLabel: 'Her ayın 22’si',
      amountMinor: 7_900,
      currency: 'TRY',
      active: true,
      reminderEnabled: false,
      category: 'cloud',
      billingCycle: 'monthly',
      renewalDay: 22,
      priceHistory: [
        { dateLabel: 'Başlangıç', amountMinor: 7_900 },
      ],
      unusedFlag: false,
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: 'n-travel-1',
      kind: 'travel',
      title: 'Düzce Akçakoca Rotası Güncel',
      body: '3 rota durağı ve 2 fotoğraf anısı Travel Mode içinde hazır.',
      createdAtLabel: 'Az önce',
      read: false,
      route: `/trip/${tripId}`,
    },
    {
      id: 'n-sub-1',
      kind: 'subscription',
      title: 'Kullanılmayan Abonelik Uyarısı',
      body: 'Netflix Standart (₺229/ay) kullanılmıyor görünüyor — yılda ₺2.748 tasarruf edebilirsin.',
      createdAtLabel: '14:10',
      read: false,
      route: '/analytics',
      routeParams: { tab: 'subs' },
    },
    {
      id: 'n-fin-1',
      kind: 'finance',
      title: 'Grup Harcaması Bölüşüldü',
      body: 'Akçakoca Butik Otel (₺4.800) 3 üye arasında eşit paylaştırıldı.',
      createdAtLabel: 'Dün',
      read: false,
      route: `/group/${tripId}`,
    },
    {
      id: 'n-goal-1',
      kind: 'goal',
      title: 'Tatil Fonu İlerliyor (%38)',
      body: 'Hedefe ulaşmak için bu ay önerilen tutar: ₺3.084/ay.',
      createdAtLabel: 'Dün',
      read: true,
      route: '/analytics',
      routeParams: { tab: 'goals' },
    },
  ];

  const audits: PreviewAuditEntry[] = [
    {
      id: 'aud-showcase-1',
      groupId: tripId,
      groupName: 'Düzce Akçakoca Tatil Gezisi',
      kind: 'expense',
      actorName: 'Melih Koçhan',
      actorUsername: 'melihkochan',
      summary: 'Akçakoca Butik Otel (₺4.800) harcamasını 3 kişiye böldü',
      createdAt: 'Dün',
    },
    {
      id: 'aud-showcase-2',
      groupId: tripId,
      groupName: 'Düzce Akçakoca Tatil Gezisi',
      kind: 'expense',
      actorName: 'Emirhan Koçhan',
      actorUsername: 'emirhankochan',
      summary: 'Otoyol & Yakıt Payı (₺1.200) ekledi',
      createdAt: 'Bugün',
    },
  ];

  const groupTasks: GroupTaskItem[] = [
    {
      id: 'task-akc-1',
      groupId: tripId,
      title: 'Yol için termos kahve ve atıştırmalık',
      detail: 'Cumartesi sabah 08:30 çıkış öncesi',
      completed: true,
      assigneeUserId: melihUser.userId,
    },
    {
      id: 'task-akc-2',
      groupId: tripId,
      title: 'Offline harita & gezi planını indir',
      detail: 'Fakıllı Mağarası çevresi için çevrimdışı mod',
      completed: false,
      assigneeUserId: emirhanUser.userId,
    },
  ];

  const groupMessages: GroupChatMessage[] = [
    {
      id: 'msg-akc-1',
      groupId: tripId,
      senderUserId: emirhanUser.userId,
      kind: 'text',
      text: 'Otoyol & yakıt fişini gruba işledim, yarın 08:30 çıkış yapıyoruz!',
      createdAtLabel: '09:35',
      reactions: [{ emoji: '🔥', count: 2, reactedByMe: true }],
    },
    {
      id: 'msg-akc-poll',
      groupId: tripId,
      senderUserId: selinUser.userId,
      kind: 'poll',
      pollQuestion: 'Pazar sabah kahvaltıyı nerede yapalım?',
      pollOptions: [
        { id: 'po-1', label: 'Çuhallı Sahil', voterIds: [melihUser.userId, selinUser.userId] },
        { id: 'po-2', label: 'Kale Kafe', voterIds: [emirhanUser.userId] },
      ],
      createdAtLabel: '11:15',
      reactions: [],
    },
  ];

  return {
    ...getFreshInitialData(),
    knownUsers: [melihUser, emirhanUser, selinUser],
    friendRelations: {
      [emirhanUser.userId]: 'accepted' as FriendRelationStatus,
      [selinUser.userId]: 'accepted' as FriendRelationStatus,
    },
    myLocationShareMode: 'ghost' as LocationShareMode,
    locationPrecision: 'neighborhood' as LocationPrecision,
    locationShareGroupId: null as string | null,
    places,
    tripStops,
    cityGuides: [
      {
        id: 'guide-akcakoca',
        title: 'Düzce Akçakoca Keşif Rehberi',
        city: 'Düzce',
        authorUserId: melihUser.userId,
        description: '3 duraklık Karadeniz sahili ve mağara rotası.',
        placeIds: ['plc-ceneviz-kalesi', 'plc-fakilli-magarasi', 'plc-cuhalli-balik'],
        likesCount: 4,
        coverColors: ['#10B981', '#0EA5E9'] as const,
      },
    ],
    monthlyBudgetMinor: 1_500_000,
    netWorthMinor: 4_500_000,
    trendPercent: 4.2,
    groups,
    subscriptions,
    savingsGoals,
    audits,
    notifications,
    memories,
    groupMessages,
    groupTasks,
  };
}

/**
 * Offline-first Zustand store backed by @zelro/shared finance, social & travel schemas,
 * persisted cleanly via workspace-storage.ts.
 */
export const useDemoWorkspaceStore = create<DemoWorkspaceState>()(
  persist(
    (set, get) => ({
      ...getShowcaseInitialData(),

  submitGroupJoinRequest: (inviteCode) => {
    const normalized = inviteCode.trim().toUpperCase();
    const state = get();
    const matchedGroup = state.groups.find(
      (g) => g.inviteCode.toUpperCase() === normalized,
    );
    const nextStatus: InviteJoinStatus =
      matchedGroup && !matchedGroup.approvalRequired ? 'approved' : 'pending';
    set((prev) => ({
      inviteJoinStatuses: {
        ...prev.inviteJoinStatuses,
        [normalized]: nextStatus,
      },
    }));
    return nextStatus;
  },

  setGroupJoinRequestStatus: (inviteCode, status) => {
    const normalized = inviteCode.trim().toUpperCase();
    set((prev) => ({
      inviteJoinStatuses: {
        ...prev.inviteJoinStatuses,
        [normalized]: status,
      },
    }));
  },

  cycleDisplayCurrency: () =>
    set((state) => {
      const order: DisplayCurrency[] = ['TRY', 'USD', 'EUR'];
      const next = order[(order.indexOf(state.displayCurrency) + 1) % order.length]!;
      return { displayCurrency: next };
    }),

  toggleHideBalances: () =>
    set((state) => ({ hideBalances: !state.hideBalances })),

  toggleBiometricLock: () =>
    set((state) => ({ biometricLockEnabled: !state.biometricLockEnabled })),

  toggleNotifications: () =>
    set((state) => ({ notificationsEnabled: !state.notificationsEnabled })),

  setPaywallOpen: (open) => set({ paywallOpen: open }),

  showToast: (title, tone = 'success') =>
    set({
      toast: {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        tone,
      },
    }),

  clearToast: () => set({ toast: null }),

  openSheet: (sheet) => set({ activeSheet: sheet }),
  closeSheet: () => set({ activeSheet: null }),

  togglePlanTierForPreview: () =>
    set((state) => ({
      currentUser: {
        ...state.currentUser,
        planTier: state.currentUser.planTier === 'free' ? 'pro' : 'free',
      },
    })),

  toggleSubscriptionReminder: (subId) =>
    set((state) => ({
      subscriptions: state.subscriptions.map((s) =>
        s.id === subId ? { ...s, reminderEnabled: !s.reminderEnabled } : s,
      ),
    })),

  setMyLocationShareMode: (mode) => set({ myLocationShareMode: mode }),

  setLocationPrecision: (precision) => set({ locationPrecision: precision }),

  setLocationShareGroupId: (groupId) => set({ locationShareGroupId: groupId }),

  stopLocationSharing: () =>
    set({
      myLocationShareMode: 'ghost',
      locationShareGroupId: null,
    }),

  createCollection: ({ name, emoji = '📍', accentColor = '#10B981' }) => {
    const created: PlaceCollection = {
      id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: name.trim() || 'Yeni Koleksiyon',
      emoji,
      accentColor,
    };
    set((state) => ({
      placeCollections: [...state.placeCollections, created],
    }));
    return created;
  },

  togglePlaceCollection: (placeId, collectionId) =>
    set((state) => ({
      places: state.places.map((p) => {
        if (p.id !== placeId) return p;
        const current = p.collectionIds ?? [];
        const has = current.includes(collectionId);
        return {
          ...p,
          collectionIds: has
            ? current.filter((cid) => cid !== collectionId)
            : [...current, collectionId],
        };
      }),
    })),

  togglePlaceVisitStatus: (placeId) =>
    set((state) => ({
      places: state.places.map((p) =>
        p.id === placeId
          ? {
              ...p,
              visitStatus: p.visitStatus === 'visited' ? 'want_to_try' : 'visited',
            }
          : p,
      ),
    })),

  addSavingsGoal: ({
    title,
    targetMinor,
    monthsRemaining,
    category = 'custom',
    accentColor,
  }) => {
    const safeMonths = Math.max(1, Math.round(monthsRemaining));
    const safeTarget = Math.max(10_000, Math.round(targetMinor));
    const targetDate = new Date();
    targetDate.setMonth(targetDate.getMonth() + safeMonths);
    const monthsTr = [
      'Oca',
      'Şub',
      'Mar',
      'Nis',
      'May',
      'Haz',
      'Tem',
      'Ağu',
      'Eyl',
      'Eki',
      'Kas',
      'Ara',
    ];
    const targetDateLabel = `${monthsTr[targetDate.getMonth()] ?? 'Oca'} ${targetDate.getFullYear()}`;
    const goal: SavingsGoal = {
      id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: title.trim() || 'Birikim Hedefi',
      targetMinor: safeTarget,
      savedMinor: 0,
      targetDateLabel,
      monthsRemaining: safeMonths,
      category,
      accentColor: accentColor ?? GOAL_ACCENT_BY_CAT[category],
      contributions: [],
    };
    const notif = makeNotification({
      kind: 'goal',
      title: 'Yeni Birikim Hedefi',
      body: `${goal.title} · Hedef ₺${Math.round(goal.targetMinor / 100).toLocaleString('tr-TR')}`,
      route: '/analytics',
      routeParams: { tab: 'goals' },
    });
    set((state) => ({
      savingsGoals: [goal, ...state.savingsGoals],
      notifications: [notif, ...state.notifications].slice(0, 40),
    }));
    return goal;
  },

  contributeToGoal: (goalId, amountMinor, note) => {
    const cleanAmount = Math.max(0, Math.round(amountMinor));
    if (cleanAmount <= 0) return;
    const state = get();
    const targetGoal = state.savingsGoals.find((g) => g.id === goalId);
    if (!targetGoal) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const contrib: SavingsGoalContribution = {
      id: `gcon-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      amountMinor: cleanAmount,
      createdAtLabel: `Bugün · ${hh}:${mm}`,
      note: note?.trim() || 'Hedefe birikim ekleme',
    };
    const nextSaved = targetGoal.savedMinor + cleanAmount;
    const reached = nextSaved >= targetGoal.targetMinor;
    const notif = makeNotification({
      kind: 'goal',
      title: reached ? 'Hedefe Ulaşıldı!' : 'Birikim Eklendi',
      body: `${targetGoal.title} hedefine +₺${Math.round(cleanAmount / 100).toLocaleString('tr-TR')} eklendi`,
      route: '/analytics',
      routeParams: { tab: 'goals' },
    });
    set((prev) => ({
      savingsGoals: prev.savingsGoals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              savedMinor: g.savedMinor + cleanAmount,
              contributions: [contrib, ...g.contributions],
            }
          : g,
      ),
      notifications: [notif, ...prev.notifications].slice(0, 40),
    }));
  },

  deleteSavingsGoal: (goalId) =>
    set((state) => ({
      savingsGoals: state.savingsGoals.filter((g) => g.id !== goalId),
    })),

  updateSubscriptionPrice: (subId, newAmountMinor) =>
    set((state) => {
      const cleanMinor = Math.max(100, Math.round(newAmountMinor));
      const now = new Date();
      const monthsTr = [
        'Oca',
        'Şub',
        'Mar',
        'Nis',
        'May',
        'Haz',
        'Tem',
        'Ağu',
        'Eyl',
        'Eki',
        'Kas',
        'Ara',
      ];
      const dateLabel = `${now.getDate()} ${monthsTr[now.getMonth()] ?? 'Oca'}`;
      return {
        subscriptions: state.subscriptions.map((s) =>
          s.id === subId
            ? {
                ...s,
                amountMinor: cleanMinor,
                priceHistory: [
                  ...(s.priceHistory ?? [{ dateLabel: 'Başlangıç', amountMinor: s.amountMinor }]),
                  { dateLabel, amountMinor: cleanMinor },
                ],
              }
            : s,
        ),
      };
    }),

  toggleSubscriptionUnused: (subId) =>
    set((state) => ({
      subscriptions: state.subscriptions.map((s) =>
        s.id === subId ? { ...s, unusedFlag: !s.unusedFlag } : s,
      ),
    })),

  deleteSubscription: (subId) =>
    set((state) => ({
      subscriptions: state.subscriptions.filter((s) => s.id !== subId),
    })),

  markNotificationRead: (notifId) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === notifId ? { ...n, read: true } : n,
      ),
    })),

  markAllNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),

  sendFriendRequest: (targetUserId) =>
    set((state) => {
      if (targetUserId === state.currentUserId) return state;
      return {
        friendRelations: {
          ...state.friendRelations,
          [targetUserId]: 'outgoing_pending',
        },
      };
    }),

  sendFriendRequestByIdentifier: (identifier, options) => {
    const trimmed = identifier.trim();
    const clean = trimmed.toLowerCase().replace(/^@/, '');
    if (!clean) {
      return { ok: false, error: 'Lütfen bir ad soyad, @kullanıcı veya ZLR# kodu gir' };
    }

    const state = get();
    const matched = state.knownUsers.find((u) => {
      if (u.userId === state.currentUserId) return false;
      const fullName = `${u.firstName} ${u.lastName}`.trim().toLowerCase();
      return (
        u.publicId.toLowerCase() === trimmed.toLowerCase() ||
        u.username.toLowerCase() === clean ||
        fullName === trimmed.toLowerCase()
      );
    });

    if (matched) {
      const existing = state.friendRelations[matched.userId];
      if (existing === 'accepted') {
        return { ok: false, error: `${matched.firstName} zaten arkadaş listende` };
      }
      const nextStatus: FriendRelationStatus =
        options?.instantConnect || existing === 'incoming_pending'
          ? 'accepted'
          : 'outgoing_pending';
      set((prev) => ({
        friendRelations: {
          ...prev.friendRelations,
          [matched.userId]: nextStatus,
        },
      }));
      return { ok: true, user: matched };
    }

    const existingIds = new Set(state.knownUsers.map((u) => u.publicId.toUpperCase()));
    const isCodeInput = /^ZLR#\d{4}$/i.test(trimmed);
    const sourceName = (options?.fullName?.trim() || (isCodeInput ? '' : trimmed.replace(/^@/, ''))).trim();

    let firstName = 'Yeni';
    let lastName = 'Arkadaş';
    let username = 'zelrouye';

    if (sourceName.includes(' ')) {
      const parts = sourceName.split(/\s+/).filter(Boolean);
      firstName = parts[0]!;
      lastName = parts.slice(1).join(' ');
      username = toAsciiUsername(parts.join(''));
    } else if (sourceName) {
      firstName = sourceName.charAt(0).toUpperCase() + sourceName.slice(1);
      lastName = '';
      username = toAsciiUsername(sourceName);
    }

    const userId = `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const publicId = isCodeInput
      ? trimmed.toUpperCase()
      : generateDeterministicZlrId(`${firstName}${lastName}${username}`, existingIds);
    const paletteIdx = state.knownUsers.length % FRIEND_AVATAR_PALETTE.length;

    const createdUser: PreviewMember = {
      userId,
      publicId,
      firstName,
      lastName,
      username,
      role: 'member',
      avatarColors: FRIEND_AVATAR_PALETTE[paletteIdx] ?? ['#38BDF8', '#6366F1'],
    };

    const nextRelation: FriendRelationStatus = options?.instantConnect
      ? 'accepted'
      : 'outgoing_pending';

    const friendNotif = makeNotification({
      kind: 'social',
      title: nextRelation === 'accepted' ? 'Yeni Arkadaş Bağlantısı' : 'Arkadaş İsteği Gönderildi',
      body: `${createdUser.firstName} ${createdUser.lastName} (${createdUser.publicId})`.trim(),
      route: `/user/${createdUser.userId}`,
    });

    set((prev) => ({
      knownUsers: [...prev.knownUsers, createdUser],
      friendRelations: {
        ...prev.friendRelations,
        [createdUser.userId]: nextRelation,
      },
      notifications: [friendNotif, ...prev.notifications].slice(0, 40),
    }));
    return { ok: true, user: createdUser };
  },

  respondFriendRequest: (targetUserId, accept) =>
    set((state) => ({
      friendRelations: {
        ...state.friendRelations,
        [targetUserId]: accept ? 'accepted' : 'none',
      },
    })),

  inviteFriendToGroup: (groupId, userId) =>
    set((state) => {
      const candidate = state.knownUsers.find((u) => u.userId === userId);
      const targetGroup = state.groups.find((g) => g.id === groupId);
      if (!candidate || !targetGroup) return state;
      if (targetGroup.members.some((m) => m.userId === userId)) return state;

      const inviteNotif = makeNotification({
        kind: 'group',
        title: 'Gruba Üye Katıldı',
        body: `${candidate.firstName} ${candidate.lastName} · ${targetGroup.name}`,
        route: `/group/${groupId}`,
      });

      return {
        groups: state.groups.map((g) =>
          g.id === groupId
            ? { ...g, members: [...g.members, { ...candidate, role: 'member' }] }
            : g,
        ),
        notifications: [inviteNotif, ...state.notifications].slice(0, 40),
        audits: [
          {
            id: `aud-${Date.now()}`,
            groupId,
            groupName: targetGroup.name,
            kind: 'security',
            actorName: `${state.currentUser.firstName} ${state.currentUser.lastName}`,
            actorUsername: state.currentUser.username,
            summary: `${candidate.firstName} ${candidate.lastName} (${candidate.publicId}) gruba davet edildi`,
            createdAt: 'Az önce',
          },
          ...state.audits,
        ],
      };
    }),

  extractAndSavePlace: (input) => {
    const state = get();
    const sourcePlatform = detectSocialSource(input.url);
    const detailDefaults = buildPlaceDetailDefaults({
      title: input.title,
      city: input.city,
      neighborhood: input.neighborhood,
      category: input.category,
      latitude: input.latitude,
      longitude: input.longitude,
      estimatedCostMinor: input.estimatedCostMinor,
      sourcePlatform,
      sourceUrl: input.url,
    });
    const uidSuffix = Math.random().toString(36).slice(2, 5);
    const newPlace: SavedPlace = {
      id: `plc-${Date.now()}-${uidSuffix}`,
      title: input.title,
      city: input.city,
      neighborhood: input.neighborhood,
      category: input.category,
      latitude: input.latitude,
      longitude: input.longitude,
      sourcePlatform,
      sourceUrl: input.url,
      aiSummary: input.aiSummary,
      estimatedCostMinor: input.estimatedCostMinor,
      currency: 'TRY',
      savedByUserId: state.currentUserId,
      savedAt: 'Az önce',
      memoryCount: 1,
      collectionIds:
        input.collectionIds && input.collectionIds.length > 0
          ? input.collectionIds
          : ['col-wishlist'],
      visitStatus: 'want_to_try',
      ...detailDefaults,
    };

    const nextStops = [...state.tripStops];
    if (input.groupId) {
      nextStops.push({
        id: `stop-${Date.now()}-${uidSuffix}`,
        groupId: input.groupId,
        dayNumber: input.dayNumber ?? 1,
        timeLabel: '16:30',
        title: input.title,
        category: input.category,
        latitude: input.latitude,
        longitude: input.longitude,
        estimatedCostMinor: input.estimatedCostMinor,
        isCompleted: false,
        addedByName: state.currentUser.firstName,
        sourcePlatform,
      });
    }

    const notif = makeNotification({
      kind: 'travel',
      title: 'Yeni Mekan Kaydedildi',
      body: `${input.title} (${input.city}) Keşfet koleksiyonuna eklendi`,
      route: `/place/${newPlace.id}`,
    });

    set({
      places: [newPlace, ...state.places],
      tripStops: nextStops,
      notifications: [notif, ...state.notifications].slice(0, 40),
      activeSheet: null,
    });
    return newPlace;
  },

  addSavedPlaceToGroupTrip: (placeId, groupId, dayNumber) =>
    set((state) => {
      const place = state.places.find((p) => p.id === placeId);
      if (!place) return state;
      const newStop: TripStop = {
        id: `stop-${Date.now()}`,
        groupId,
        dayNumber,
        timeLabel: '14:00',
        title: place.title,
        category: place.category,
        latitude: place.latitude,
        longitude: place.longitude,
        estimatedCostMinor: place.estimatedCostMinor,
        isCompleted: false,
        addedByName: state.currentUser.firstName,
        sourcePlatform: place.sourcePlatform,
      };
      return {
        tripStops: [...state.tripStops, newStop],
      };
    }),

  addPlaceMemoryPhoto: (placeId, uri) =>
    set((state) => ({
      places: state.places.map((p) =>
        p.id === placeId
          ? {
              ...p,
              coverImageUrl: p.coverImageUrl ?? uri,
              galleryImages: [uri, ...(p.galleryImages ?? [])],
              memoryCount: p.memoryCount + 1,
            }
          : p,
      ),
    })),

  addPlaceTip: (placeId, tip) =>
    set((state) => ({
      places: state.places.map((p) =>
        p.id === placeId
          ? {
              ...p,
              highlights: [
                {
                  id: `tip-${Date.now()}`,
                  kind: tip.kind,
                  title: tip.title,
                  description: tip.description,
                },
                ...(p.highlights ?? []),
              ],
            }
          : p,
      ),
    })),

  toggleTripStopCompleted: (groupId, stopId) =>
    set((state) => ({
      tripStops: state.tripStops.map((s) =>
        s.groupId === groupId && s.id === stopId
          ? { ...s, isCompleted: !s.isCompleted }
          : s,
      ),
    })),

  convertTripStopToExpense: (groupId, stopId) => {
    const state = get();
    const stop = state.tripStops.find(
      (s) => s.groupId === groupId && s.id === stopId,
    );
    if (!stop || stop.linkedExpenseId) return;

    const amountMinor = stop.estimatedCostMinor > 0 ? stop.estimatedCostMinor : 50_000;
    const categoryName =
      stop.category === 'cafe' || stop.category === 'restaurant'
        ? 'Yemek'
        : 'Eğlence';
    const merchantKey =
      stop.category === 'cafe'
        ? 'kahve'
        : stop.category === 'restaurant'
          ? 'yemek'
          : stop.category === 'hotel'
            ? 'otel'
            : stop.category === 'nature' ||
                stop.category === 'landmark' ||
                stop.category === 'photo_spot'
              ? 'doğa'
              : stop.title;

    const expenseId = state.addExpense({
      groupId,
      title: stop.title,
      amountMinor,
      categoryName,
      merchantKey,
    });

    if (expenseId) {
      set((prev) => ({
        tripStops: prev.tripStops.map((s) =>
          s.id === stopId
            ? { ...s, linkedExpenseId: expenseId, isCompleted: true }
            : s,
        ),
      }));
    }
  },

  revertTripStopExpense: (groupId, stopId) => {
    const state = get();
    const stop = state.tripStops.find(
      (s) => s.groupId === groupId && s.id === stopId,
    );
    if (!stop || !stop.linkedExpenseId) return;

    const targetGroup = state.groups.find((g) => g.id === groupId);
    const linkedId = stop.linkedExpenseId;

    set((prev) => ({
      groups: prev.groups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              expenses: g.expenses.filter((e) => e.id !== linkedId),
            }
          : g,
      ),
      tripStops: prev.tripStops.map((s) =>
        s.groupId === groupId && s.id === stopId
          ? { ...s, linkedExpenseId: undefined, isCompleted: false }
          : s,
      ),
      audits: [
        {
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          groupId,
          groupName: targetGroup?.name ?? 'Gezi',
          kind: 'expense',
          actorName: `${prev.currentUser.firstName} ${prev.currentUser.lastName}`,
          actorUsername: prev.currentUser.username,
          summary: `${stop.title} durak harcamasını kasadan geri aldı`,
          createdAt: 'Az önce',
        },
        ...prev.audits,
      ],
    }));
  },

  tryCreateGroup: (input) => {
    const state = get();
    const check = checkGroupCreationEntitlement(
      state.currentUser.planTier,
      state.groups.length,
    );

    if (!check.allowed) {
      set({ paywallOpen: true, activeSheet: null });
      return { created: false, reason: 'PLAN_LIMIT_REACHED' };
    }

    const newGroup: PreviewGroup = {
      id: `grp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: input.name,
      type: input.type,
      currency: input.currency,
      inviteCode: generateInviteCode(),
      approvalRequired: input.approvalRequired,
      accentColor: input.accentColor ?? '#10B981',
      description: input.description ?? GROUP_DEFAULT_DESCRIPTION[input.type],
      coverImageUrl: input.coverImageUrl ?? GROUP_DEFAULT_COVER[input.type],
      budgetMinor: input.budgetMinor,
      createdAtLabel: 'Bugün',
      dateRange: input.dateRange,
      members: [
        {
          userId: state.currentUserId,
          publicId: state.currentUser.publicId,
          firstName: state.currentUser.firstName,
          lastName: state.currentUser.lastName,
          username: state.currentUser.username,
          role: 'owner',
          avatarColors: ['#10B981', '#0D9488'],
          avatarUrl: state.currentUser.avatarUrl,
        },
      ],
      expenses: [],
      settlements: [],
    };

    const groupNotif = makeNotification({
      kind: newGroup.type === 'trip' ? 'travel' : 'group',
      title: newGroup.type === 'trip' ? 'Yeni Gezi Başlatıldı' : 'Yeni Grup Oluşturuldu',
      body: `${newGroup.name} · Davet kodu ${newGroup.inviteCode}`,
      route: newGroup.type === 'trip' ? `/trip/${newGroup.id}` : `/group/${newGroup.id}`,
    });

    set({
      groups: [newGroup, ...state.groups],
      activeSheet: null,
      notifications: [groupNotif, ...state.notifications].slice(0, 40),
      audits: [
        {
          id: `aud-${Date.now()}`,
          groupId: newGroup.id,
          groupName: newGroup.name,
          kind: 'security',
          actorName: `${state.currentUser.firstName} ${state.currentUser.lastName}`,
          actorUsername: state.currentUser.username,
          summary: `${newGroup.name} çalışma alanını (${newGroup.inviteCode}) oluşturdu`,
          createdAt: 'Az önce',
        },
        ...state.audits,
      ],
    });

    return { created: true, groupId: newGroup.id };
  },

  addExpense: ({ groupId, title, amountMinor, categoryName, merchantKey, paidByUserId }) => {
    const state = get();
    const target = state.groups.find((g) => g.id === groupId);
    if (!target) return undefined;

    const payerId = paidByUserId && target.members.some((m) => m.userId === paidByUserId)
      ? paidByUserId
      : state.currentUserId;
    const payer = target.members.find((m) => m.userId === payerId);
    const expenseId = `exp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const participantIds = target.members.map((m) => m.userId);
    const splits = splitEqually(amountMinor, participantIds);
    const nextExpense: PreviewExpense = {
      id: expenseId,
      groupId,
      title,
      categoryName,
      merchantKey: merchantKey ?? categoryName,
      paidByUserId: payerId,
      amountMinor,
      currency: target.currency,
      occurredAt: 'Az önce',
      splits,
    };

    const expNotif = makeNotification({
      kind: 'finance',
      title: 'Yeni Grup Harcaması',
      body: `${target.name} · ${title} (₺${Math.round(amountMinor / 100).toLocaleString('tr-TR')})`,
      route: `/group/${groupId}`,
    });

    set({
      groups: state.groups.map((g) =>
        g.id === groupId ? { ...g, expenses: [nextExpense, ...g.expenses] } : g,
      ),
      activeSheet: null,
      notifications: [expNotif, ...state.notifications].slice(0, 40),
      audits: [
        {
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          groupId,
          groupName: target.name,
          kind: 'expense',
          actorName: payer ? `${payer.firstName} ${payer.lastName}`.trim() : `${state.currentUser.firstName} ${state.currentUser.lastName}`,
          actorUsername: payer?.username ?? state.currentUser.username,
          summary: `${title} (${categoryName}) harcamasını ekledi`,
          createdAt: 'Az önce',
        },
        ...state.audits,
      ],
    });

    return expenseId;
  },

  addSubscription: ({
    name,
    amountMinor,
    dueLabel,
    currency = 'TRY',
    merchantKey,
    category = 'other',
    billingCycle = 'monthly',
    renewalDay = 15,
    reminderEnabled = true,
  }) => {
    const state = get();
    const cleanName = name.trim();
    const safeDay = Math.min(31, Math.max(1, Math.round(renewalDay)));
    const sub: PreviewSubscription = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: cleanName,
      merchantKey: (merchantKey ?? cleanName.toLowerCase()) || 'abonelik',
      dueLabel: dueLabel.trim() || `Her ayın ${safeDay}’i`,
      amountMinor,
      currency,
      active: true,
      reminderEnabled,
      category,
      billingCycle,
      renewalDay: safeDay,
      priceHistory: [{ dateLabel: 'Başlangıç', amountMinor }],
      unusedFlag: false,
    };
    const subNotif = makeNotification({
      kind: 'subscription',
      title: 'Abonelik Takibe Alındı',
      body: `${cleanName} · ₺${Math.round(amountMinor / 100).toLocaleString('tr-TR')} (${sub.dueLabel})`,
      route: '/analytics',
      routeParams: { tab: 'subs' },
    });
    set({
      subscriptions: [sub, ...state.subscriptions],
      notifications: [subNotif, ...state.notifications].slice(0, 40),
      audits: [
        {
          id: `aud-${Date.now()}`,
          groupId: 'personal',
          groupName: 'Abonelik Takibi',
          kind: 'expense',
          actorName: `${state.currentUser.firstName} ${state.currentUser.lastName}`,
          actorUsername: state.currentUser.username,
          summary: `${cleanName} aboneliğini ekledi (${sub.dueLabel})`,
          createdAt: 'Az önce',
        },
        ...state.audits,
      ],
    });
    return sub;
  },

  addGroupTask: (groupId, title, detail) => {
    const state = get();
    const target = state.groups.find((g) => g.id === groupId);
    const cleanTitle = title.trim();
    if (!target || !cleanTitle) return undefined;
    const item: GroupTaskItem = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      groupId,
      title: cleanTitle,
      detail: detail?.trim() || 'Grup hazırlık görevi',
      completed: false,
      assigneeUserId: state.currentUserId,
    };
    set({
      groupTasks: [...state.groupTasks, item],
    });
    return item;
  },

  setMonthlyBudgetMinor: (amountMinor) =>
    set({ monthlyBudgetMinor: Math.max(0, Math.round(amountMinor)) }),

  createCityGuideFromPlaces: (city) => {
    const state = get();
    if (state.places.length === 0) return undefined;
    const targetCity = city?.trim() || state.places[0]!.city;
    const cityPlaces = state.places.filter(
      (p) => p.city.toLowerCase() === targetCity.toLowerCase(),
    );
    const picked = cityPlaces.length > 0 ? cityPlaces : state.places;
    const guide: CuratedCityGuide = {
      id: `guide-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: `${targetCity} Keşif Rehberi`,
      city: targetCity,
      authorUserId: state.currentUserId,
      description: `${picked.length} duraklık kişisel keşif seçkisi ve tahmini bütçe özeti.`,
      placeIds: picked.map((p) => p.id),
      likesCount: 1,
      coverColors: ['#10B981', '#0EA5E9'],
    };
    set({
      cityGuides: [guide, ...state.cityGuides],
    });
    return guide;
  },

  addReceiptSplitExpense: ({ groupId, merchant, sharedItems, personalItems }) =>
    set((state) => {
      const target = state.groups.find((g) => g.id === groupId);
      if (!target || sharedItems.length === 0) return state;

      const sharedTotalMinor = sharedItems.reduce((sum, i) => sum + i.amountMinor, 0);
      const participantIds = target.members.map((m) => m.userId);
      const splits = splitEqually(sharedTotalMinor, participantIds);

      const nextExpense: PreviewExpense = {
        id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        groupId,
        title: `${merchant} (${sharedItems.length} Ortak Kalem)`,
        categoryName: 'Market',
        merchantKey: merchant.toLowerCase().includes('migros') ? 'migros' : 'Market',
        paidByUserId: state.currentUserId,
        amountMinor: sharedTotalMinor,
        currency: target.currency,
        occurredAt: 'Az önce · Fiş OCR',
        splits,
      };

      return {
        groups: state.groups.map((g) =>
          g.id === groupId ? { ...g, expenses: [nextExpense, ...g.expenses] } : g,
        ),
        audits: [
          {
            id: `aud-${Date.now()}`,
            groupId,
            groupName: target.name,
            kind: 'expense',
            actorName: `${state.currentUser.firstName} ${state.currentUser.lastName}`,
            actorUsername: state.currentUser.username,
            summary: `${merchant} fişinden ${sharedItems.length} ortak kalemi böldü (${personalItems.length} kişisel kalem hariç tutuldu)`,
            createdAt: 'Az önce',
          },
          ...state.audits,
        ],
      };
    }),

  addQuickExpense: (groupId, title, amountMinor) => {
    get().addExpense({
      groupId,
      title,
      amountMinor,
      categoryName: 'Market',
    });
  },

  recordTransferSettlement: (groupId, transfer) =>
    set((state) => {
      const target = state.groups.find((g) => g.id === groupId);
      if (!target) return state;

      const settleNotif = makeNotification({
        kind: 'finance',
        title: 'Hesaplaşma Tamamlandı',
        body: `${target.name} · ₺${Math.round(transfer.amountMinor / 100).toLocaleString('tr-TR')} transfer onaylandı`,
        route: `/group/${groupId}`,
      });

      return {
        groups: state.groups.map((g) =>
          g.id === groupId
            ? { ...g, settlements: [...g.settlements, transfer] }
            : g,
        ),
        notifications: [settleNotif, ...state.notifications].slice(0, 40),
        audits: [
          {
            id: `aud-${Date.now()}`,
            groupId,
            groupName: target.name,
            kind: 'settlement',
            actorName: `${state.currentUser.firstName} ${state.currentUser.lastName}`,
            actorUsername: state.currentUser.username,
            summary: 'Hesaplaşma transferini onayladı',
            createdAt: 'Az önce',
          },
          ...state.audits,
        ],
      };
    }),

  rotateInviteCode: (groupId) =>
    set((state) => {
      const nextCode = generateInviteCode();
      const target = state.groups.find((g) => g.id === groupId);
      if (!target) return state;

      return {
        groups: state.groups.map((g) =>
          g.id === groupId ? { ...g, inviteCode: nextCode } : g,
        ),
        audits: [
          {
            id: `aud-${Date.now()}`,
            groupId,
            groupName: target.name,
            kind: 'security',
            actorName: `${state.currentUser.firstName} ${state.currentUser.lastName}`,
            actorUsername: state.currentUser.username,
            summary: `Davet kodunu yeniledi (${nextCode})`,
            createdAt: 'Az önce',
          },
          ...state.audits,
        ],
      };
    }),

  setBiometricLocked: (locked) => set({ biometricLocked: locked }),

  updateGroupColor: (groupId, color) =>
    set((state) => ({
      groups: state.groups.map((g) =>
        g.id === groupId ? { ...g, accentColor: color } : g,
      ),
    })),

  reorderGroupTasks: (groupId, orderedIds) =>
    set((state) => {
      const targetTasks = state.groupTasks.filter((t) => t.groupId === groupId);
      const otherTasks = state.groupTasks.filter((t) => t.groupId !== groupId);
      const byId = new Map(targetTasks.map((t) => [t.id, t]));
      const ordered = orderedIds
        .map((id) => byId.get(id))
        .filter((item): item is GroupTaskItem => Boolean(item));
      const remaining = targetTasks.filter((t) => !orderedIds.includes(t.id));
      return {
        groupTasks: [...ordered, ...remaining, ...otherTasks],
      };
    }),

  toggleGroupTask: (taskId) =>
    set((state) => ({
      groupTasks: state.groupTasks.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t,
      ),
    })),

  reorderTripStops: (groupId, orderedIds) =>
    set((state) => {
      const targetStops = state.tripStops.filter((s) => s.groupId === groupId);
      const otherStops = state.tripStops.filter((s) => s.groupId !== groupId);
      const byId = new Map(targetStops.map((s) => [s.id, s]));
      const ordered = orderedIds
        .map((id) => byId.get(id))
        .filter((item): item is TripStop => Boolean(item));
      const remaining = targetStops.filter((s) => !orderedIds.includes(s.id));
      return {
        tripStops: [...ordered, ...remaining, ...otherStops],
      };
    }),

  addMemory: ({
    photoUrl,
    caption,
    mood,
    groupId,
    placeId,
    locationLabel,
    accentColor,
    shareToChat = true,
  }) => {
    const state = get();
    const linkedPlace = placeId
      ? state.places.find((p) => p.id === placeId)
      : undefined;
    const groupFirstStop = groupId
      ? state.tripStops.find((s) => s.groupId === groupId)
      : undefined;
    const fallbackLoc = locationLabel?.trim() || linkedPlace?.city || 'İstanbul';
    const resolvedFallbackCoords = resolveTurkishCoords(fallbackLoc, '', caption);
    const nowTime = new Date();
    const hh = String(nowTime.getHours()).padStart(2, '0');
    const mm = String(nowTime.getMinutes()).padStart(2, '0');
    const memoryId = `mem-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

    const aspects: SharedMemory['aspect'][] = ['tall', 'square', 'wide'];
    const aspect = aspects[state.memories.length % aspects.length] ?? 'square';

    const createdMemory: SharedMemory = {
      id: memoryId,
      groupId,
      placeId,
      placeTitle: linkedPlace?.title,
      city: linkedPlace?.city,
      authorUserId: state.currentUserId,
      photoUrl,
      caption: caption.trim() || 'Zelro anısı',
      mood,
      takenAtLabel: 'Az önce',
      locationLabel:
        locationLabel?.trim() ||
        (linkedPlace
          ? `${linkedPlace.neighborhood} · ${linkedPlace.city}`
          : 'Grup Albümü'),
      latitude: linkedPlace?.latitude ?? groupFirstStop?.latitude ?? resolvedFallbackCoords.latitude,
      longitude:
        linkedPlace?.longitude ?? groupFirstStop?.longitude ?? resolvedFallbackCoords.longitude,
      year: nowTime.getFullYear(),
      accentColor,
      aspect,
      reactions: [{ emoji: '❤️', count: 1, reactedByMe: true }],
    };

    const nextPlaces = placeId
      ? state.places.map((p) =>
          p.id === placeId
            ? {
                ...p,
                coverImageUrl: p.coverImageUrl ?? photoUrl,
                galleryImages: [photoUrl, ...(p.galleryImages ?? [])],
                memoryCount: p.memoryCount + 1,
              }
            : p,
        )
      : state.places;

    const nextMessages =
      shareToChat && groupId
        ? [
            ...state.groupMessages,
            {
              id: `chat-${Date.now()}`,
              groupId,
              senderUserId: state.currentUserId,
              kind: 'memory' as const,
              memoryId,
              text: createdMemory.caption,
              createdAtLabel: `${hh}:${mm}`,
              reactions: [{ emoji: '🔥', count: 1, reactedByMe: true }],
            },
          ]
        : state.groupMessages;

    const memNotif = makeNotification({
      kind: 'travel',
      title: 'Anı Haritasına Eklendi',
      body: `${createdMemory.caption} · ${createdMemory.locationLabel}`,
      route: '/memories',
    });

    set({
      memories: [createdMemory, ...state.memories],
      places: nextPlaces,
      groupMessages: nextMessages,
      notifications: [memNotif, ...state.notifications].slice(0, 40),
      activeSheet: null,
    });

    return createdMemory;
  },

  toggleMemoryReaction: (memoryId, emoji) =>
    set((state) => ({
      memories: state.memories.map((m) => {
        if (m.id !== memoryId) return m;
        const existing = m.reactions.find((r) => r.emoji === emoji);
        if (!existing) {
          return {
            ...m,
            reactions: [...m.reactions, { emoji, count: 1, reactedByMe: true }],
          };
        }
        const nextCount = existing.reactedByMe
          ? Math.max(0, existing.count - 1)
          : existing.count + 1;
        const nextReactions =
          nextCount === 0
            ? m.reactions.filter((r) => r.emoji !== emoji)
            : m.reactions.map((r) =>
                r.emoji === emoji
                  ? { ...r, count: nextCount, reactedByMe: !r.reactedByMe }
                  : r,
              );
        return { ...m, reactions: nextReactions };
      }),
    })),

  sendGroupMessage: (input) => {
    const state = get();
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const message: GroupChatMessage = {
      id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      groupId: input.groupId,
      senderUserId: state.currentUserId,
      kind: input.kind,
      text: input.text,
      memoryId: input.memoryId,
      placeId: input.placeId,
      expenseId: input.expenseId,
      voiceDurationMs: input.voiceDurationMs,
      pollQuestion: input.pollQuestion,
      pollOptions:
        input.kind === 'poll' && input.pollOptions
          ? input.pollOptions.map((label, idx) => ({
              id: `opt-${Date.now()}-${idx + 1}`,
              label,
              voterIds: [],
            }))
          : undefined,
      createdAtLabel: `${hh}:${mm}`,
      reactions: [],
    };
    set({
      groupMessages: [...state.groupMessages, message],
    });
    return message;
  },

  toggleChatReaction: (messageId, emoji) =>
    set((state) => ({
      groupMessages: state.groupMessages.map((m) => {
        if (m.id !== messageId) return m;
        const existing = m.reactions.find((r) => r.emoji === emoji);
        if (!existing) {
          return {
            ...m,
            reactions: [...m.reactions, { emoji, count: 1, reactedByMe: true }],
          };
        }
        const nextCount = existing.reactedByMe
          ? Math.max(0, existing.count - 1)
          : existing.count + 1;
        const nextReactions =
          nextCount === 0
            ? m.reactions.filter((r) => r.emoji !== emoji)
            : m.reactions.map((r) =>
                r.emoji === emoji
                  ? { ...r, count: nextCount, reactedByMe: !r.reactedByMe }
                  : r,
              );
        return { ...m, reactions: nextReactions };
      }),
    })),

  voteGroupPoll: (messageId, optionId) =>
    set((state) => ({
      groupMessages: state.groupMessages.map((msg) => {
        if (msg.id !== messageId || msg.kind !== 'poll' || !msg.pollOptions) {
          return msg;
        }
        return {
          ...msg,
          pollOptions: msg.pollOptions.map((opt) => {
            const withoutMe = opt.voterIds.filter(
              (uid) => uid !== state.currentUserId,
            );
            return opt.id === optionId
              ? { ...opt, voterIds: [...withoutMe, state.currentUserId] }
              : { ...opt, voterIds: withoutMe };
          }),
        };
      }),
    })),

  sendAiPrompt: (prompt) => {
    const clean = prompt.trim();
    if (!clean) return { ok: false };
    const state = get();
    if (
      state.currentUser.planTier === 'free' &&
      state.aiQueriesUsedToday >= state.aiQuotaDailyLimit
    ) {
      set({ paywallOpen: true });
      return { ok: false, reason: 'QUOTA_REACHED' };
    }

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const timeLabel = `${hh}:${mm}`;

    const userMsg: ZelroAiMessage = {
      id: `ai-u-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      role: 'user',
      text: clean,
      createdAtLabel: timeLabel,
    };

    const reply = analyzeZelroPrompt(clean, {
      currentUserId: state.currentUserId,
      currentUserFirstName: state.currentUser.firstName,
      monthlyBudgetMinor: state.monthlyBudgetMinor,
      knownUsers: state.knownUsers,
      friendRelations: state.friendRelations,
      groups: state.groups,
      places: state.places,
      tripStops: state.tripStops,
      subscriptions: state.subscriptions,
      savingsGoals: state.savingsGoals,
      memories: state.memories,
    });

    const assistantMsg: ZelroAiMessage = {
      id: `ai-a-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      role: 'assistant',
      text: reply.text,
      createdAtLabel: timeLabel,
      metrics: reply.metrics,
      draft: reply.draft,
      draftApplied: false,
    };

    set((prev) => ({
      aiQueriesUsedToday: prev.aiQueriesUsedToday + 1,
      aiMessages: [...prev.aiMessages, userMsg, assistantMsg],
    }));
    return { ok: true };
  },

  applyAiDraft: (messageId) => {
    const state = get();
    const msg = state.aiMessages.find((m) => m.id === messageId);
    if (!msg?.draft || msg.draftApplied) {
      return { ok: false };
    }
    const draft = msg.draft;

    const markApplied = () => {
      set((prev) => ({
        aiMessages: prev.aiMessages.map((m) =>
          m.id === messageId ? { ...m, draftApplied: true } : m,
        ),
      }));
    };

    if (draft.kind === 'create-goal') {
      const created = state.addSavingsGoal({
        title: draft.payload.title,
        targetMinor: draft.payload.targetMinor,
        monthsRemaining: draft.payload.monthsRemaining,
        category: draft.payload.category,
      });
      markApplied();
      return {
        ok: true,
        route: { pathname: '/analytics', params: { tab: 'goals' } },
        toastMessage: `${created.title} hedefi oluşturuldu!`,
      };
    }

    if (draft.kind === 'create-route-stops') {
      let targetGroupId = draft.payload.groupId;
      if (!targetGroupId) {
        const res = state.tryCreateGroup({
          name: `${draft.payload.city} Hafta Sonu Rotası`,
          type: 'trip',
          currency: 'TRY',
          approvalRequired: false,
        });
        targetGroupId = res.groupId;
      }

      for (const stop of draft.payload.stops) {
        const coords = resolveTurkishCoords(
          draft.payload.city,
          stop.neighborhood,
          stop.title,
        );
        state.extractAndSavePlace({
          url: `https://maps.google.com/?q=${coords.latitude},${coords.longitude}`,
          title: stop.title,
          city: draft.payload.city,
          neighborhood: stop.neighborhood,
          category: stop.category,
          aiSummary: 'Zelro AI tarafından hafta sonu rotası için önerildi.',
          estimatedCostMinor: stop.estimatedCostMinor,
          latitude: coords.latitude,
          longitude: coords.longitude,
          groupId: targetGroupId,
          dayNumber: stop.dayNumber,
          collectionIds: ['col-trips'],
        });
      }

      markApplied();
      return {
        ok: true,
        route: targetGroupId
          ? { pathname: `/trip/${targetGroupId}` }
          : { pathname: '/(tabs)/explore' },
        toastMessage: `${draft.payload.stops.length} durak rotana ve Keşfet’e eklendi`,
      };
    }

    if (draft.kind === 'open-route') {
      markApplied();
      return {
        ok: true,
        route: draft.payload,
      };
    }

    if (draft.kind === 'open-sheet') {
      markApplied();
      return {
        ok: true,
        sheet: {
          type: draft.payload.sheetType,
          defaultGroupId: draft.payload.defaultGroupId,
        },
      };
    }

    return { ok: false };
  },

  clearAiConversation: () => set({ aiMessages: [] }),

  togglePinnedWidget: (widgetId) =>
    set((state) => {
      const exists = state.pinnedWidgetIds.includes(widgetId);
      return {
        pinnedWidgetIds: exists
          ? state.pinnedWidgetIds.filter((id) => id !== widgetId)
          : [...state.pinnedWidgetIds, widgetId],
      };
    }),

  loadShowcaseWorkspace: () => {
    clearPersistedWorkspaceStorage();
    set(getShowcaseInitialData());
  },

  resetWorkspaceData: () => {
    clearPersistedWorkspaceStorage();
    set(getFreshInitialData());
  },
    }),
    {
      name: WORKSPACE_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => createSafeWorkspaceStorage()),
      partialize: (state) => ({
        currentUser: state.currentUser,
        knownUsers: state.knownUsers,
        friendRelations: state.friendRelations,
        myLocationShareMode: state.myLocationShareMode,
        locationPrecision: state.locationPrecision,
        locationShareGroupId: state.locationShareGroupId,
        friendLocations: state.friendLocations,
        places: state.places,
        placeCollections: state.placeCollections,
        tripStops: state.tripStops,
        cityGuides: state.cityGuides,
        displayCurrency: state.displayCurrency,
        monthlyBudgetMinor: state.monthlyBudgetMinor,
        netWorthMinor: state.netWorthMinor,
        trendPercent: state.trendPercent,
        groups: state.groups,
        subscriptions: state.subscriptions,
        savingsGoals: state.savingsGoals,
        audits: state.audits,
        notifications: state.notifications,
        aiQueriesUsedToday: state.aiQueriesUsedToday,
        aiMessages: state.aiMessages,
        pinnedWidgetIds: state.pinnedWidgetIds,
        memories: state.memories,
        groupMessages: state.groupMessages,
        groupTasks: state.groupTasks,
        hideBalances: state.hideBalances,
        biometricLockEnabled: state.biometricLockEnabled,
        notificationsEnabled: state.notificationsEnabled,
        inviteJoinStatuses: state.inviteJoinStatuses,
      }),
    },
  ),
);
