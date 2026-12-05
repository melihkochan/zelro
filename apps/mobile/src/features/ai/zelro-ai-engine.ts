import {
  calculateMemberBalances,
  simplifyDebts,
  type CurrencyCode,
  type GroupType,
  type PlaceCategory,
} from '@zelro/shared';
import { normalizeForCoordMatch } from '../explore/components/turkish-coords';

export type SavingsGoalCategoryInput = 'travel' | 'tech' | 'emergency' | 'home' | 'custom';

export type AiActionDraft =
  | {
      id: string;
      kind: 'create-goal';
      label: string;
      description: string;
      payload: {
        title: string;
        targetMinor: number;
        monthsRemaining: number;
        category: SavingsGoalCategoryInput;
      };
    }
  | {
      id: string;
      kind: 'create-route-stops';
      label: string;
      description: string;
      payload: {
        city: string;
        groupId?: string;
        stops: Array<{
          title: string;
          neighborhood: string;
          category: PlaceCategory;
          estimatedCostMinor: number;
          timeLabel: string;
          dayNumber: number;
        }>;
      };
    }
  | {
      id: string;
      kind: 'open-route';
      label: string;
      description: string;
      payload: {
        pathname: string;
        params?: Record<string, string>;
      };
    }
  | {
      id: string;
      kind: 'open-sheet';
      label: string;
      description: string;
      payload: {
        sheetType:
          | 'add-expense'
          | 'create-group'
          | 'extract-place'
          | 'add-memory'
          | 'add-friend';
        defaultGroupId?: string;
      };
    };

export interface ZelroAiMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAtLabel: string;
  metrics?: Array<{
    label: string;
    value: string;
    tone?: 'emerald' | 'amber' | 'rose' | 'neutral';
  }>;
  draft?: AiActionDraft;
  draftApplied?: boolean;
}

export interface ZelroAiWorkspaceSnapshot {
  currentUserId: string;
  currentUserFirstName: string;
  monthlyBudgetMinor: number;
  knownUsers: ReadonlyArray<{
    userId: string;
    firstName: string;
    lastName: string;
    username: string;
  }>;
  friendRelations: Record<string, string>;
  groups: ReadonlyArray<{
    id: string;
    name: string;
    type: GroupType;
    currency: CurrencyCode;
    budgetMinor?: number;
    members: ReadonlyArray<{
      userId: string;
      firstName: string;
      lastName: string;
    }>;
    expenses: ReadonlyArray<{
      id: string;
      title: string;
      categoryName: string;
      paidByUserId: string;
      amountMinor: number;
      splits: ReadonlyArray<{ userId: string; amountMinor: number }>;
    }>;
    settlements: ReadonlyArray<{
      fromUserId: string;
      toUserId: string;
      amountMinor: number;
    }>;
  }>;
  places: ReadonlyArray<{
    id: string;
    title: string;
    city: string;
    neighborhood: string;
    category: PlaceCategory;
    estimatedCostMinor: number;
  }>;
  tripStops: ReadonlyArray<{
    id: string;
    groupId: string;
    title: string;
    estimatedCostMinor: number;
  }>;
  subscriptions: ReadonlyArray<{
    id: string;
    name: string;
    amountMinor: number;
    billingCycle?: 'monthly' | 'yearly';
    active: boolean;
    unusedFlag?: boolean;
    dueLabel: string;
  }>;
  savingsGoals: ReadonlyArray<{
    id: string;
    title: string;
    targetMinor: number;
    savedMinor: number;
    monthsRemaining: number;
  }>;
  memories: ReadonlyArray<{
    id: string;
    caption: string;
  }>;
}

function formatTl(minor: number): string {
  const tl = Math.round(minor / 100);
  return `₺${tl.toLocaleString('tr-TR')}`;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
}

function parseAmountMinorFromPrompt(normalizedPrompt: string, fallbackTl: number): number {
  const match = normalizedPrompt.match(/(\d{1,3}(?:[.,]\d{3})+|\d{3,7})\s*(?:tl|₺|lira)?/i);
  if (!match) return fallbackTl * 100;
  const digits = match[1]!.replace(/[.,]/g, '');
  const numeric = Number(digits);
  if (!Number.isFinite(numeric) || numeric <= 0) return fallbackTl * 100;
  return Math.round(numeric * 100);
}

const CITY_CURATED_ROUTES: Record<
  string,
  Array<{
    title: string;
    neighborhood: string;
    category: PlaceCategory;
    estimatedCostMinor: number;
    timeLabel: string;
    dayNumber: number;
  }>
> = {
  akcakoca: [
    {
      title: 'Ceneviz Kalesi & Plajı',
      neighborhood: 'Akçakoca',
      category: 'nature',
      estimatedCostMinor: 15_000,
      timeLabel: '10:30',
      dayNumber: 1,
    },
    {
      title: 'Fakıllı Mağarası Doğa Yürüyüşü',
      neighborhood: 'Akçakoca',
      category: 'nature',
      estimatedCostMinor: 20_000,
      timeLabel: '14:30',
      dayNumber: 1,
    },
    {
      title: 'Çuhallı Sahil Balık Masası',
      neighborhood: 'Akçakoca',
      category: 'restaurant',
      estimatedCostMinor: 65_000,
      timeLabel: '19:00',
      dayNumber: 1,
    },
  ],
  istanbul: [
    {
      title: 'Moda Sahil 3. Dalga Kahve',
      neighborhood: 'Kadıköy',
      category: 'cafe',
      estimatedCostMinor: 28_000,
      timeLabel: '10:30',
      dayNumber: 1,
    },
    {
      title: 'Karaköy Galata Sokak Rotası',
      neighborhood: 'Beyoğlu',
      category: 'photo_spot',
      estimatedCostMinor: 20_000,
      timeLabel: '14:30',
      dayNumber: 1,
    },
    {
      title: 'Boğaz Gün Batımı Akşam Yemeği',
      neighborhood: 'Beşiktaş',
      category: 'restaurant',
      estimatedCostMinor: 85_000,
      timeLabel: '19:30',
      dayNumber: 1,
    },
  ],
  izmir: [
    {
      title: 'Alsancak Kordon Kahvaltı',
      neighborhood: 'Alsancak',
      category: 'cafe',
      estimatedCostMinor: 35_000,
      timeLabel: '10:00',
      dayNumber: 1,
    },
    {
      title: 'Alaçatı Taş Sokaklar',
      neighborhood: 'Çeşme',
      category: 'photo_spot',
      estimatedCostMinor: 25_000,
      timeLabel: '15:00',
      dayNumber: 1,
    },
    {
      title: 'Urla Bağ Yolu Akşamı',
      neighborhood: 'Urla',
      category: 'restaurant',
      estimatedCostMinor: 90_000,
      timeLabel: '19:30',
      dayNumber: 1,
    },
  ],
  ankara: [
    {
      title: 'Tunalı Kahve & Kitap Molası',
      neighborhood: 'Çankaya',
      category: 'cafe',
      estimatedCostMinor: 25_000,
      timeLabel: '11:00',
      dayNumber: 1,
    },
    {
      title: 'Eymir Gölü Bisiklet Rotası',
      neighborhood: 'Gölbaşı',
      category: 'nature',
      estimatedCostMinor: 15_000,
      timeLabel: '15:00',
      dayNumber: 1,
    },
    {
      title: 'Atakule Çevresi Akşam Yemeği',
      neighborhood: 'Çankaya',
      category: 'restaurant',
      estimatedCostMinor: 70_000,
      timeLabel: '19:30',
      dayNumber: 1,
    },
  ],
};

export function analyzeZelroPrompt(
  prompt: string,
  snapshot: ZelroAiWorkspaceSnapshot,
): {
  text: string;
  metrics?: ZelroAiMessage['metrics'];
  draft?: AiActionDraft;
} {
  const norm = normalizeForCoordMatch(prompt.trim());
  const acceptedFriends = snapshot.knownUsers.filter(
    (u) => u.userId !== snapshot.currentUserId && snapshot.friendRelations[u.userId] === 'accepted',
  );

  // 1. Weekend Route / Trip Itinerary intent
  if (
    norm.includes('rota') ||
    norm.includes('hafta sonu') ||
    norm.includes('mekan oner') ||
    norm.includes('gezi plani')
  ) {
    let targetCityKey: keyof typeof CITY_CURATED_ROUTES = 'istanbul';
    let cityLabel = 'İstanbul';
    if (norm.includes('akcakoca') || norm.includes('duzce')) {
      targetCityKey = 'akcakoca';
      cityLabel = 'Düzce';
    } else if (norm.includes('izmir') || norm.includes('alacati')) {
      targetCityKey = 'izmir';
      cityLabel = 'İzmir';
    } else if (norm.includes('ankara')) {
      targetCityKey = 'ankara';
      cityLabel = 'Ankara';
    } else if (snapshot.places[0]) {
      const firstCityNorm = normalizeForCoordMatch(snapshot.places[0].city);
      if (firstCityNorm.includes('duzce') || firstCityNorm.includes('akcakoca')) {
        targetCityKey = 'akcakoca';
        cityLabel = snapshot.places[0].city;
      }
    }

    const activeTrip =
      snapshot.groups.find((g) => g.type === 'trip') ?? snapshot.groups[0];
    const templateStops = CITY_CURATED_ROUTES[targetCityKey]!;
    const estimatedTotalMinor = templateStops.reduce((s, x) => s + x.estimatedCostMinor, 0);

    return {
      text:
        `${cityLabel} için 3 duraklı dengeli bir hafta sonu rotası hazırladım: ` +
        templateStops.map((s) => `${s.timeLabel} ${s.title}`).join(', ') +
        `. Onaylarsan durakları doğrudan ${activeTrip ? `"${activeTrip.name}" gezine` : 'yeni bir gezi grubuna'} ve Keşfet haritana ekleyebilirim.`,
      metrics: [
        { label: 'Durak Sayısı', value: `${templateStops.length} durak`, tone: 'emerald' },
        { label: 'Tahmini Rota', value: formatTl(estimatedTotalMinor), tone: 'amber' },
        {
          label: 'Hedef Grup',
          value: activeTrip ? activeTrip.name : `${cityLabel} Hafta Sonu`,
          tone: 'neutral',
        },
      ],
      draft: {
        id: uid('draft'),
        kind: 'create-route-stops',
        label: 'Onayla & Rotaya Ekle',
        description: `${cityLabel} rotasındaki ${templateStops.length} durağı Keşfet & Travel Mode listesine ekler.`,
        payload: {
          city: cityLabel,
          groupId: activeTrip?.id,
          stops: templateStops,
        },
      },
    };
  }

  // 2. Savings Goal Creation intent
  if (
    norm.includes('hedef') ||
    norm.includes('birikim') ||
    norm.includes('biriktir') ||
    norm.includes('acil durum') ||
    norm.includes('yeni telefon')
  ) {
    let title = 'Tatil Fonu';
    let category: SavingsGoalCategoryInput = 'travel';
    let fallbackTl = 30_000;
    let months = 6;

    if (norm.includes('telefon')) {
      title = 'Yeni Telefon Hedefi';
      category = 'tech';
      fallbackTl = 50_000;
      months = 10;
    } else if (norm.includes('acil')) {
      title = 'Acil Durum Fonu';
      category = 'emergency';
      fallbackTl = 100_000;
      months = 12;
    } else if (norm.includes('ev')) {
      title = 'Ev Kurma Fonu';
      category = 'home';
      fallbackTl = 75_000;
      months = 12;
    }

    const targetMinor = parseAmountMinorFromPrompt(norm, fallbackTl);
    const monthlySuggestMinor = Math.ceil(targetMinor / months);

    return {
      text:
        `"${title}" için ${formatTl(targetMinor)} hedef tutarı belirledim. ${months} ayda ulaşmak için aylık ortalama ${formatTl(monthlySuggestMinor)} ayırman yeterli. Onaylarsan Bütçe Hedeflerine ekleyelim.`,
      metrics: [
        { label: 'Hedef Tutar', value: formatTl(targetMinor), tone: 'emerald' },
        { label: 'Vade', value: `${months} ay`, tone: 'neutral' },
        { label: 'Aylık Öneri', value: `${formatTl(monthlySuggestMinor)}/ay`, tone: 'amber' },
      ],
      draft: {
        id: uid('draft'),
        kind: 'create-goal',
        label: 'Hedefi Oluştur',
        description: `${title} (${formatTl(targetMinor)}) hedefini Analiz > Hedefler merkezine ekler.`,
        payload: {
          title,
          targetMinor,
          monthsRemaining: months,
          category,
        },
      },
    };
  }

  // 3. Trip Per-Person Budget intent
  if (
    norm.includes('kisi basi') ||
    norm.includes('sapanca') ||
    norm.includes('akcakoca') ||
    (norm.includes('gezi') && norm.includes('butce')) ||
    (norm.includes('tatil') && norm.includes('butce'))
  ) {
    const matchedGroup =
      snapshot.groups.find((g) => norm.includes(normalizeForCoordMatch(g.name))) ??
      snapshot.groups.find((g) => g.type === 'trip') ??
      snapshot.groups[0];

    if (!matchedGroup) {
      return {
        text: 'Henüz aktif bir gezi grubun görünmüyor. Dilersen yeni bir gezi grubu oluşturabilir veya tatil bütçe hedefi açabilirsin.',
        draft: {
          id: uid('draft'),
          kind: 'open-sheet',
          label: 'Gezi Grubu Oluştur',
          description: 'Arkadaşlarınla ortak bütçe ve Travel Mode başlatır.',
          payload: { sheetType: 'create-group' },
        },
      };
    }

    const spentMinor = matchedGroup.expenses.reduce((s, e) => s + e.amountMinor, 0);
    const stopsPlannedMinor = snapshot.tripStops
      .filter((s) => s.groupId === matchedGroup.id)
      .reduce((s, x) => s + x.estimatedCostMinor, 0);
    const referenceTotal = spentMinor > 0 ? spentMinor : matchedGroup.budgetMinor || stopsPlannedMinor;
    const memberCount = Math.max(1, matchedGroup.members.length);
    const perPersonMinor = Math.round(referenceTotal / memberCount);

    return {
      text:
        `"${matchedGroup.name}" grubunda ${memberCount} kişi bulunuyor. Şu ana kadar ${formatTl(spentMinor)} harcandı` +
        (matchedGroup.budgetMinor
          ? ` (hedef bütçe ${formatTl(matchedGroup.budgetMinor)}). `
          : '. ') +
        `Aktif kişi başı pay yaklaşık ${formatTl(perPersonMinor)}. Travel Mode ekranından tüm rota ve kasayı yönetebilirsin.`,
      metrics: [
        { label: 'Kişi Sayısı', value: `${memberCount} üye`, tone: 'neutral' },
        { label: 'Harcanan', value: formatTl(spentMinor), tone: 'emerald' },
        { label: 'Kişi Başı', value: formatTl(perPersonMinor), tone: 'amber' },
      ],
      draft: {
        id: uid('draft'),
        kind: 'open-route',
        label: 'Travel Mode’u Aç',
        description: `${matchedGroup.name} için özel seyahat modu ekranına gider.`,
        payload: { pathname: `/trip/${matchedGroup.id}` },
      },
    };
  }

  // 4. Subscriptions intent
  if (
    norm.includes('abonelik') ||
    norm.includes('spotify') ||
    norm.includes('netflix') ||
    norm.includes('yenileme')
  ) {
    const activeSubs = snapshot.subscriptions.filter((s) => s.active);
    if (activeSubs.length === 0) {
      return {
        text: 'Henüz kayıtlı bir aboneliğin yok. Abonelik Merkezine gidip Spotify, Netflix veya iCloud gibi ödemelerini ekleyebilirsin.',
        draft: {
          id: uid('draft'),
          kind: 'open-route',
          label: 'Abonelik Merkezini Aç',
          description: 'Aylık/yıllık maliyet ve yenileme takvimini açar.',
          payload: { pathname: '/analytics', params: { tab: 'subs' } },
        },
      };
    }

    const monthlyMinor = activeSubs.reduce(
      (sum, s) => sum + (s.billingCycle === 'yearly' ? Math.round(s.amountMinor / 12) : s.amountMinor),
      0,
    );
    const yearlyMinor = monthlyMinor * 12;
    const unusedSubs = activeSubs.filter((s) => s.unusedFlag);
    const potentialYearSaveMinor = unusedSubs.reduce(
      (sum, s) => sum + (s.billingCycle === 'yearly' ? s.amountMinor : s.amountMinor * 12),
      0,
    );

    return {
      text:
        `Aktif ${activeSubs.length} aboneliğin aylık ${formatTl(monthlyMinor)}, yıllık ise ${formatTl(yearlyMinor)} tutuyor` +
        (unusedSubs.length > 0
          ? `. Kullanılmayan olarak işaretli ${unusedSubs.length} aboneliği iptal ederek yılda ${formatTl(potentialYearSaveMinor)} tasarruf edebilirsin.`
          : '. En yakın yenileme takvimini Abonelik Merkezinden inceleyebilirsin.'),
      metrics: [
        { label: 'Aylık', value: formatTl(monthlyMinor), tone: 'emerald' },
        { label: 'Yıllık', value: formatTl(yearlyMinor), tone: 'amber' },
        {
          label: unusedSubs.length > 0 ? 'Tasarruf Fırsatı' : 'Aktif Sayısı',
          value: unusedSubs.length > 0 ? formatTl(potentialYearSaveMinor) : `${activeSubs.length} adet`,
          tone: unusedSubs.length > 0 ? 'rose' : 'neutral',
        },
      ],
      draft: {
        id: uid('draft'),
        kind: 'open-route',
        label: 'Abonelik Merkezini Aç',
        description: 'Yenileme takvimi, zam geçmişi ve kategori analizini açar.',
        payload: { pathname: '/analytics', params: { tab: 'subs' } },
      },
    };
  }

  // 5. Friends & Shared Settlements intent
  if (
    norm.includes('arkadas') ||
    norm.includes('borc') ||
    norm.includes('alacak') ||
    norm.includes('hesaplas')
  ) {
    let totalCreditMinor = 0;
    let totalDebtMinor = 0;
    let topGroup = snapshot.groups[0];
    let topTransferDesc = '';

    for (const g of snapshot.groups) {
      const balances = calculateMemberBalances(g.expenses, g.settlements);
      const transfers = simplifyDebts(balances);
      const myBal = balances[snapshot.currentUserId] ?? 0;
      if (myBal > 0) totalCreditMinor += myBal;
      else if (myBal < 0) totalDebtMinor += Math.abs(myBal);

      if (!topTransferDesc && transfers.length > 0) {
        topGroup = g;
        const t = transfers[0]!;
        const fromMember = g.members.find((m) => m.userId === t.fromUserId);
        const toMember = g.members.find((m) => m.userId === t.toUserId);
        topTransferDesc = `${fromMember?.firstName ?? 'Üye'} -> ${toMember?.firstName ?? 'Üye'} (${formatTl(t.amountMinor)})`;
      }
    }

    const netMinor = totalCreditMinor - totalDebtMinor;

    return {
      text:
        snapshot.groups.length === 0
          ? `Şu anda kayıtlı ${acceptedFriends.length} arkadaşın var ama henüz ortak grup harcaması açmadın.`
          : `Arkadaşlarınla toplam alacağın ${formatTl(totalCreditMinor)}, borcun ${formatTl(totalDebtMinor)}. Net dengen ${netMinor >= 0 ? '+' : ''}${formatTl(netMinor)}.` +
            (topTransferDesc ? ` Öncelikli hesaplaşma: ${topTransferDesc}.` : ''),
      metrics: [
        { label: 'Alacak', value: `+${formatTl(totalCreditMinor)}`, tone: 'emerald' },
        { label: 'Borç', value: `-${formatTl(totalDebtMinor)}`, tone: 'rose' },
        { label: 'Arkadaş', value: `${acceptedFriends.length} kişi`, tone: 'neutral' },
      ],
      draft: topGroup
        ? {
            id: uid('draft'),
            kind: 'open-route',
            label: 'Hesaplaşmaya Git',
            description: `${topGroup.name} grup bakiyelerini ve tek tık transferi açar.`,
            payload: { pathname: `/group/${topGroup.id}` },
          }
        : {
            id: uid('draft'),
            kind: 'open-sheet',
            label: 'Arkadaş Ekle',
            description: 'Yeni arkadaş ekleyip ortak hesap açabilirsin.',
            payload: { sheetType: 'add-friend' },
          },
    };
  }

  // 6. Spending breakdown / "en cok nereye para harcadim"
  if (
    norm.includes('harcadim') ||
    norm.includes('harcama') ||
    norm.includes('nereye') ||
    norm.includes('butce') ||
    norm.includes('kategori')
  ) {
    const categoryTotals = new Map<string, number>();
    let totalSpentMinor = 0;

    for (const g of snapshot.groups) {
      for (const exp of g.expenses) {
        totalSpentMinor += exp.amountMinor;
        categoryTotals.set(
          exp.categoryName,
          (categoryTotals.get(exp.categoryName) ?? 0) + exp.amountMinor,
        );
      }
    }

    if (totalSpentMinor === 0) {
      return {
        text: 'Henüz kayıtlı bir harcaman görünmüyor. İlk harcamanı veya fişini eklediğinde kategori dağılımını ve tasarruf önerilerini anında çıkarabilirim.',
        draft: {
          id: uid('draft'),
          kind: 'open-sheet',
          label: 'İlk Harcamayı Ekle',
          description: 'Hızlı harcama ekleme ekranını açar.',
          payload: { sheetType: 'add-expense' },
        },
      };
    }

    const sorted = Array.from(categoryTotals.entries()).sort((a, b) => b[1] - a[1]);
    const [topCat, topAmount] = sorted[0]!;
    const sharePct = Math.round((topAmount / totalSpentMinor) * 100);
    const remainingBudgetMinor =
      snapshot.monthlyBudgetMinor > 0
        ? Math.max(0, snapshot.monthlyBudgetMinor - totalSpentMinor)
        : 0;

    return {
      text:
        `Bu dönem toplam ${formatTl(totalSpentMinor)} harcama kaydettin. En yüksek kalem %${sharePct} pay ile "${topCat}" (${formatTl(topAmount)}). ` +
        (snapshot.monthlyBudgetMinor > 0
          ? `Aylık ${formatTl(snapshot.monthlyBudgetMinor)} bütçenden ${formatTl(remainingBudgetMinor)} kaldı.`
          : 'Aylık bütçe limiti tanımlarsan harcama hızını otomatik izleyebilirim.'),
      metrics: [
        { label: 'Toplam Harcama', value: formatTl(totalSpentMinor), tone: 'amber' },
        { label: `En Çok: ${topCat}`, value: `${formatTl(topAmount)} (%${sharePct})`, tone: 'emerald' },
        {
          label: snapshot.monthlyBudgetMinor > 0 ? 'Kalan Bütçe' : 'Kategori',
          value: snapshot.monthlyBudgetMinor > 0 ? formatTl(remainingBudgetMinor) : `${sorted.length} kalem`,
          tone: 'neutral',
        },
      ],
      draft: {
        id: uid('draft'),
        kind: 'open-route',
        label: 'Analiz Ekranını Aç',
        description: 'Kategori grafiği, bütçe barı ve denetim detaylarını açar.',
        payload: { pathname: '/analytics' },
      },
    };
  }

  // 7. General summary fallback
  const totalExpenses = snapshot.groups.reduce((s, g) => s + g.expenses.length, 0);
  return {
    text:
      `Merhaba ${snapshot.currentUserFirstName}! Şu an Zelro alanında ${snapshot.groups.length} grup, ${totalExpenses} harcama, ${snapshot.places.length} kayıtlı mekan, ${snapshot.savingsGoals.length} birikim hedefi ve ${snapshot.memories.length} fotoğraf anısı takip ediliyor. Bana "Bu ay en çok nereye harcadım?", "Hafta sonu Akçakoca rotası oluştur" veya "Tatil için 30.000 TL hedef kur" gibi sorular sorabilirsin.`,
    metrics: [
      { label: 'Gruplar', value: `${snapshot.groups.length}`, tone: 'emerald' },
      { label: 'Mekan & Anı', value: `${snapshot.places.length} / ${snapshot.memories.length}`, tone: 'neutral' },
      { label: 'Hedef & Abonelik', value: `${snapshot.savingsGoals.length} / ${snapshot.subscriptions.length}`, tone: 'amber' },
    ],
    draft: {
      id: uid('draft'),
      kind: 'open-route',
      label: 'Finans & Hedef Özeti',
      description: 'Bütçe, hedefler ve abonelik merkezine gider.',
      payload: { pathname: '/analytics' },
    },
  };
}
