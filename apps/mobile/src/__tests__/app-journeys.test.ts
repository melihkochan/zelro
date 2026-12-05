import { PLACE_CATEGORIES } from '@zelro/shared';
import { encode } from 'uqr';
import { beforeEach, describe, expect, it } from 'vitest';
import { hexToHsv, hsvToHex } from '@/components/motion/color-math';
import { CATEGORY_COLOR } from '@/features/explore/components/map-constants';
import { resolveTurkishCoords } from '@/features/explore/components/turkish-coords';
import {
  computeGlobalCreditsAndDebts,
  computeGroupSummary,
  computeMonthlySavingRecommendationMinor,
  computeRelationshipStats,
  computeSubscriptionTotals,
  convertFromTryMinor,
  useDemoWorkspaceStore,
} from '@/features/groups/store/useDemoWorkspaceStore';

describe('Zelro Mobile Zero-State & Real-User Journeys', () => {
  beforeEach(() => {
    useDemoWorkspaceStore.getState().resetWorkspaceData();
  });

  it('starts in pure zero-state with zero fake groups, places, friends, or balances', () => {
    const store = useDemoWorkspaceStore.getState();
    expect(store.groups).toHaveLength(0);
    expect(store.places).toHaveLength(0);
    expect(store.tripStops).toHaveLength(0);
    expect(store.cityGuides).toHaveLength(0);
    expect(store.friendLocations).toHaveLength(0);
    expect(store.subscriptions).toHaveLength(0);
    expect(store.audits).toHaveLength(0);
    expect(store.memories).toHaveLength(0);
    expect(store.groupMessages).toHaveLength(0);
    expect(store.groupTasks).toHaveLength(0);
    expect(store.knownUsers).toHaveLength(1);
    expect(store.knownUsers[0]?.username).toBe('melihkochan');
    expect(Object.keys(store.friendRelations)).toHaveLength(0);
    expect(store.netWorthMinor).toBe(0);
    expect(store.monthlyBudgetMinor).toBe(0);
    expect(store.myLocationShareMode).toBe('ghost');
    expect(store.locationPrecision).toBe('neighborhood');
    expect(store.locationShareGroupId).toBeNull();
    expect(store.placeCollections).toHaveLength(5);
    expect(store.savingsGoals).toHaveLength(0);
    expect(store.notifications).toHaveLength(0);
    expect(store.aiMessages).toHaveLength(0);

    const summary = computeGlobalCreditsAndDebts(store.groups, store.currentUserId);
    expect(summary.totalCreditMinor).toBe(0);
    expect(summary.totalDebtMinor).toBe(0);
    expect(summary.netMinor).toBe(0);
  });

  it('enforces Free 5-group cap from 0, unlocks Pro 6th, splits expenses with Emirhan Koçhan, and settles debts', () => {
    const store = useDemoWorkspaceStore.getState();

    // Create Emirhan Koçhan as a brand-new friend
    const friendRes = store.sendFriendRequestByIdentifier('Emirhan Koçhan', {
      instantConnect: true,
    });
    expect(friendRes.ok).toBe(true);
    expect(friendRes.user?.firstName).toBe('Emirhan');
    expect(friendRes.user?.lastName).toBe('Koçhan');
    expect(friendRes.user?.username).toBe('emirhankochan');
    expect(friendRes.user?.publicId).toMatch(/^ZLR#\d{4}$/);

    // 1st group: Düzce Akçakoca Tatil Gezisi
    const tripRes = useDemoWorkspaceStore.getState().tryCreateGroup({
      name: 'Düzce Akçakoca Tatil Gezisi',
      type: 'trip',
      currency: 'TRY',
      approvalRequired: true,
    });
    expect(tripRes.created).toBe(true);
    const tripId = tripRes.groupId!;

    // Invite Emirhan into Düzce Akçakoca Tatil Gezisi
    useDemoWorkspaceStore.getState().inviteFriendToGroup(tripId, friendRes.user!.userId);

    // Melih pays 4800 TL hotel, Emirhan pays 1200 TL fuel -> net Melih credit = (4800/2) - (1200/2) = +1800 TL
    useDemoWorkspaceStore.getState().addExpense({
      groupId: tripId,
      title: 'Akçakoca Butik Otel',
      amountMinor: 480_000,
      categoryName: 'Konaklama',
    });
    useDemoWorkspaceStore.getState().addExpense({
      groupId: tripId,
      title: 'Akçakoca Yakıt & Otoyol',
      amountMinor: 120_000,
      categoryName: 'Ulaşım',
      paidByUserId: friendRes.user!.userId,
    });

    const tripGroup = useDemoWorkspaceStore
      .getState()
      .groups.find((g) => g.id === tripId)!;
    const summaryBefore = computeGroupSummary(
      tripGroup,
      useDemoWorkspaceStore.getState().currentUserId,
    );
    expect(summaryBefore.myBalanceMinor).toBe(180_000);
    expect(summaryBefore.transfers).toHaveLength(1);
    expect(summaryBefore.transfers[0]?.fromUserId).toBe(friendRes.user!.userId);
    expect(summaryBefore.transfers[0]?.amountMinor).toBe(180_000);

    // Settle all transfers -> balance becomes 0
    for (const tr of summaryBefore.transfers) {
      useDemoWorkspaceStore.getState().recordTransferSettlement(tripId, tr);
    }
    const settled = computeGroupSummary(
      useDemoWorkspaceStore.getState().groups.find((g) => g.id === tripId)!,
      useDemoWorkspaceStore.getState().currentUserId,
    );
    expect(settled.transfers).toHaveLength(0);
    expect(settled.myBalanceMinor).toBe(0);

    // Create groups 2..5 on Free plan
    for (let i = 2; i <= 5; i += 1) {
      expect(
        useDemoWorkspaceStore.getState().tryCreateGroup({
          name: `Grup ${i}`,
          type: 'friends',
          currency: 'TRY',
          approvalRequired: true,
        }).created,
      ).toBe(true);
    }

    // 6th blocked -> Paywall opens
    const sixth = useDemoWorkspaceStore.getState().tryCreateGroup({
      name: 'Grup 6',
      type: 'trip',
      currency: 'USD',
      approvalRequired: false,
    });
    expect(sixth.created).toBe(false);
    expect(sixth.reason).toBe('PLAN_LIMIT_REACHED');
    expect(useDemoWorkspaceStore.getState().paywallOpen).toBe(true);

    // Unlock Pro -> 6th succeeds
    useDemoWorkspaceStore.getState().togglePlanTierForPreview();
    const sixthPro = useDemoWorkspaceStore.getState().tryCreateGroup({
      name: 'Grup 6 Pro',
      type: 'trip',
      currency: 'USD',
      approvalRequired: false,
    });
    expect(sixthPro.created).toBe(true);
    expect(useDemoWorkspaceStore.getState().groups).toHaveLength(6);
  });

  it('tracks friend requests, receipt split, and relationship stats cleanly without leakage', () => {
    const pendingRes = useDemoWorkspaceStore
      .getState()
      .sendFriendRequestByIdentifier('Emirhan Koçhan');
    expect(pendingRes.ok).toBe(true);
    const emirhan = pendingRes.user!;
    expect(useDemoWorkspaceStore.getState().friendRelations[emirhan.userId]).toBe(
      'outgoing_pending',
    );

    useDemoWorkspaceStore.getState().respondFriendRequest(emirhan.userId, true);
    expect(useDemoWorkspaceStore.getState().friendRelations[emirhan.userId]).toBe(
      'accepted',
    );

    const g1 = useDemoWorkspaceStore.getState().tryCreateGroup({
      name: 'Düzce Akçakoca Tatil Gezisi',
      type: 'trip',
      currency: 'TRY',
      approvalRequired: false,
    }).groupId!;
    useDemoWorkspaceStore.getState().inviteFriendToGroup(g1, emirhan.userId);

    // Separate group without Emirhan must NOT leak into relationship stats
    const g2 = useDemoWorkspaceStore.getState().tryCreateGroup({
      name: 'Kişisel Kasa',
      type: 'personal',
      currency: 'TRY',
      approvalRequired: true,
    }).groupId!;
    useDemoWorkspaceStore.getState().addExpense({
      groupId: g2,
      title: 'Kişisel Harcama',
      amountMinor: 50_000,
      categoryName: 'Diğer',
    });

    useDemoWorkspaceStore.getState().addReceiptSplitExpense({
      groupId: g1,
      merchant: 'Akçakoca Sahil Market',
      sharedItems: [
        { name: 'Su & Kahve', amountMinor: 20_000 },
        { name: 'Kahvaltılık', amountMinor: 40_000 },
      ],
      personalItems: [{ name: 'Güneş Kremi', amountMinor: 15_000 }],
    });

    const stats = computeRelationshipStats(
      useDemoWorkspaceStore.getState().groups,
      useDemoWorkspaceStore.getState().currentUserId,
      emirhan.userId,
    );
    expect(stats.sharedGroupCount).toBe(1);
    expect(stats.sharedGroups[0]?.id).toBe(g1);
    expect(stats.sharedExpenseCount).toBe(1);
    expect(stats.sharedSpendTotalMinor).toBe(60_000);
    expect(stats.netWithTargetMinor).toBe(30_000);
  });

  it('adds Düzce Akçakoca places onto map, builds guide, attaches to trip, and converts stop to expense', () => {
    const tripId = useDemoWorkspaceStore.getState().tryCreateGroup({
      name: 'Düzce Akçakoca Tatil Gezisi',
      type: 'trip',
      currency: 'TRY',
      approvalRequired: true,
    }).groupId!;

    const coords = resolveTurkishCoords('Düzce', 'Akçakoca', 'Akçakoca Ceneviz Kalesi');
    expect(coords.latitude).toBeCloseTo(41.0846, 2);
    expect(coords.longitude).toBeCloseTo(31.0979, 2);

    const place = useDemoWorkspaceStore.getState().extractAndSavePlace({
      url: 'https://maps.google.com/?q=41.0846,31.0979',
      title: 'Akçakoca Ceneviz Kalesi',
      city: 'Düzce',
      neighborhood: 'Akçakoca',
      category: 'nature',
      aiSummary: 'Karadeniz manzaralı tarihi kale ve gün batımı yürüyüşü.',
      estimatedCostMinor: 15_000,
      latitude: coords.latitude,
      longitude: coords.longitude,
      groupId: tripId,
      dayNumber: 1,
    });

    expect(useDemoWorkspaceStore.getState().places).toHaveLength(1);
    const guide = useDemoWorkspaceStore.getState().createCityGuideFromPlaces('Düzce');
    expect(guide?.city).toBe('Düzce');
    expect(guide?.placeIds).toContain(place.id);

    const stop = useDemoWorkspaceStore
      .getState()
      .tripStops.find((s) => s.groupId === tripId && s.title === 'Akçakoca Ceneviz Kalesi')!;
    expect(stop).toBeDefined();

    useDemoWorkspaceStore.getState().convertTripStopToExpense(tripId, stop.id);
    const updatedStop = useDemoWorkspaceStore
      .getState()
      .tripStops.find((s) => s.id === stop.id)!;
    expect(updatedStop.isCompleted).toBe(true);
    expect(updatedStop.linkedExpenseId).toBeTruthy();
    expect(convertFromTryMinor(42_670, 'USD')).toBe(1000);
  });

  it('provides CATEGORY_COLOR for all PlaceCategory values', () => {
    for (const category of PLACE_CATEGORIES) {
      expect(CATEGORY_COLOR[category]).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it('supports memories, chat polls, voice notes, tasks, subscriptions, budget, and group invite transitions', () => {
    const gApprovalId = useDemoWorkspaceStore.getState().tryCreateGroup({
      name: 'Düzce Akçakoca Tatil Gezisi',
      type: 'trip',
      currency: 'TRY',
      approvalRequired: true,
    }).groupId!;
    const gOpenId = useDemoWorkspaceStore.getState().tryCreateGroup({
      name: 'Akçakoca Akşam Ekibi',
      type: 'friends',
      currency: 'TRY',
      approvalRequired: false,
    }).groupId!;

    const place = useDemoWorkspaceStore.getState().extractAndSavePlace({
      url: 'https://maps.google.com/?q=41.0914,31.1322',
      title: 'Çuhallı Plajı',
      city: 'Düzce',
      neighborhood: 'Akçakoca',
      category: 'nature',
      aiSummary: 'Altın kumlu sahil ve yürüyüş yolu.',
      estimatedCostMinor: 20_000,
      latitude: 41.0914,
      longitude: 31.1322,
      groupId: gApprovalId,
      dayNumber: 1,
    });

    const createdMemory = useDemoWorkspaceStore.getState().addMemory({
      photoUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80',
      caption: 'Ceneviz Kalesi gün batımı',
      mood: 'manzara',
      groupId: gApprovalId,
      placeId: place.id,
      shareToChat: true,
    });
    expect(useDemoWorkspaceStore.getState().memories[0]?.id).toBe(createdMemory.id);
    expect(useDemoWorkspaceStore.getState().groupMessages).toHaveLength(1);

    const poll = useDemoWorkspaceStore.getState().sendGroupMessage({
      groupId: gApprovalId,
      kind: 'poll',
      pollQuestion: 'Akşam balığı nerede yiyelim?',
      pollOptions: ['Çuhallı Sahil', 'Liman İskele'],
    });
    useDemoWorkspaceStore.getState().voteGroupPoll(poll.id, poll.pollOptions![1]!.id);
    useDemoWorkspaceStore.getState().toggleChatReaction(poll.id, '🔥');
    const latestPoll = useDemoWorkspaceStore
      .getState()
      .groupMessages.find((m) => m.id === poll.id)!;
    expect(latestPoll.pollOptions![1]!.voterIds).toContain(
      useDemoWorkspaceStore.getState().currentUserId,
    );
    expect(latestPoll.reactions[0]?.emoji).toBe('🔥');

    const t1 = useDemoWorkspaceStore.getState().addGroupTask(gApprovalId, 'Termos kahve al')!;
    const t2 = useDemoWorkspaceStore.getState().addGroupTask(gApprovalId, 'Harita indir')!;
    useDemoWorkspaceStore.getState().reorderGroupTasks(gApprovalId, [t2.id, t1.id]);
    const tasks = useDemoWorkspaceStore
      .getState()
      .groupTasks.filter((t) => t.groupId === gApprovalId);
    expect(tasks[0]?.id).toBe(t2.id);
    useDemoWorkspaceStore.getState().toggleGroupTask(t2.id);
    expect(
      useDemoWorkspaceStore.getState().groupTasks.find((t) => t.id === t2.id)?.completed,
    ).toBe(true);

    useDemoWorkspaceStore.getState().setMonthlyBudgetMinor(1_500_000);
    expect(useDemoWorkspaceStore.getState().monthlyBudgetMinor).toBe(1_500_000);
    useDemoWorkspaceStore.getState().addSubscription({
      name: 'Spotify Duo',
      amountMinor: 9_999,
      dueLabel: 'Her ayın 15’i',
    });
    expect(useDemoWorkspaceStore.getState().subscriptions).toHaveLength(1);

    // Invite transitions on newly created invite codes
    const approvalCode = useDemoWorkspaceStore
      .getState()
      .groups.find((g) => g.id === gApprovalId)!.inviteCode;
    const openCode = useDemoWorkspaceStore
      .getState()
      .groups.find((g) => g.id === gOpenId)!.inviteCode;

    expect(useDemoWorkspaceStore.getState().submitGroupJoinRequest(approvalCode)).toBe('pending');
    useDemoWorkspaceStore.getState().setGroupJoinRequestStatus(approvalCode, 'approved');
    expect(useDemoWorkspaceStore.getState().inviteJoinStatuses[approvalCode]).toBe('approved');
    expect(useDemoWorkspaceStore.getState().submitGroupJoinRequest(openCode)).toBe('approved');

    const qr = encode(`zelro://group/${gApprovalId}`, { ecc: 'M' });
    expect(qr.size).toBeGreaterThan(15);

    for (const sampleHex of ['#10B981', '#EC4899', '#38BDF8']) {
      const hsv = hexToHsv(sampleHex);
      expect(hsvToHex(hsv.h, hsv.s, hsv.v)).toBe(sampleHex);
    }
  });

  it('powers Zelro AI live-data answers, executable action drafts, and Free/Pro daily quota', () => {
    const store = useDemoWorkspaceStore.getState();
    const emirhan = store.sendFriendRequestByIdentifier('Emirhan Koçhan', {
      instantConnect: true,
    }).user!;
    const tripId = store.tryCreateGroup({
      name: 'Düzce Akçakoca Tatil Gezisi',
      type: 'trip',
      currency: 'TRY',
      approvalRequired: false,
      budgetMinor: 2_000_000,
    }).groupId!;
    useDemoWorkspaceStore.getState().inviteFriendToGroup(tripId, emirhan.userId);
    useDemoWorkspaceStore.getState().addExpense({
      groupId: tripId,
      title: 'Akçakoca Balık Yemeği',
      amountMinor: 120_000,
      categoryName: 'Yemek',
    });

    // 1. Spending query
    expect(
      useDemoWorkspaceStore.getState().sendAiPrompt('Bu ay en çok nereye harcadım?').ok,
    ).toBe(true);
    const spendReply = useDemoWorkspaceStore.getState().aiMessages.at(-1)!;
    expect(spendReply.role).toBe('assistant');
    expect(spendReply.text).toContain('Yemek');

    // 2. Per-person trip budget query
    expect(
      useDemoWorkspaceStore
        .getState()
        .sendAiPrompt('Düzce Akçakoca gezi bütçemiz kişi başı ne?').ok,
    ).toBe(true);
    const tripReply = useDemoWorkspaceStore.getState().aiMessages.at(-1)!;
    expect(tripReply.text).toContain('2 kişi');
    expect(tripReply.draft?.kind).toBe('open-route');

    // 3. Weekend route creation draft -> actually creates trip stops + places
    expect(
      useDemoWorkspaceStore.getState().sendAiPrompt('Hafta sonu Akçakoca rotası oluştur').ok,
    ).toBe(true);
    const routeReply = useDemoWorkspaceStore.getState().aiMessages.at(-1)!;
    expect(routeReply.draft?.kind).toBe('create-route-stops');
    const routeExec = useDemoWorkspaceStore.getState().applyAiDraft(routeReply.id);
    expect(routeExec.ok).toBe(true);
    expect(useDemoWorkspaceStore.getState().tripStops.length).toBeGreaterThanOrEqual(3);
    expect(useDemoWorkspaceStore.getState().places.length).toBeGreaterThanOrEqual(3);

    // 4. Savings goal draft -> actually creates goal
    expect(
      useDemoWorkspaceStore.getState().sendAiPrompt('Tatil için 30.000 TL hedef kur').ok,
    ).toBe(true);
    const goalReply = useDemoWorkspaceStore.getState().aiMessages.at(-1)!;
    expect(goalReply.draft?.kind).toBe('create-goal');
    expect(useDemoWorkspaceStore.getState().applyAiDraft(goalReply.id).ok).toBe(true);
    expect(useDemoWorkspaceStore.getState().savingsGoals).toHaveLength(1);

    // 5. 5th prompt uses remaining quota, 6th triggers QUOTA_REACHED + paywallOpen
    expect(useDemoWorkspaceStore.getState().sendAiPrompt('Abonelik özetim ne?').ok).toBe(true);
    const sixth = useDemoWorkspaceStore.getState().sendAiPrompt('Merhaba Zelro');
    expect(sixth.ok).toBe(false);
    expect(sixth.reason).toBe('QUOTA_REACHED');
    expect(useDemoWorkspaceStore.getState().paywallOpen).toBe(true);

    // Upgrade to Pro -> unlimited prompts allowed
    useDemoWorkspaceStore.getState().togglePlanTierForPreview();
    expect(useDemoWorkspaceStore.getState().sendAiPrompt('Pro olarak devam').ok).toBe(true);
  });

  it('manages savings goals, collections, smart subscriptions, privacy radar, memories, notifications, widgets, and clean reset', () => {
    const store = useDemoWorkspaceStore.getState();

    // Savings Goals
    const goal = store.addSavingsGoal({
      title: 'Tatil Fonu',
      targetMinor: 3_000_000,
      monthsRemaining: 6,
      category: 'travel',
    });
    expect(computeMonthlySavingRecommendationMinor(goal)).toBe(500_000);
    store.contributeToGoal(goal.id, 250_000, 'İlk birikim');
    const updatedGoal = useDemoWorkspaceStore
      .getState()
      .savingsGoals.find((g) => g.id === goal.id)!;
    expect(updatedGoal.savedMinor).toBe(250_000);
    expect(updatedGoal.contributions).toHaveLength(1);

    // Collections & Visit Status
    const col = store.createCollection({ name: 'Karadeniz Seçkisi', emoji: '🌊' });
    const place = store.extractAndSavePlace({
      url: 'https://maps.google.com/?q=41.0846,31.0979',
      title: 'Ceneviz Kalesi',
      city: 'Düzce',
      neighborhood: 'Akçakoca',
      category: 'nature',
      aiSummary: 'Kale manzarası.',
      estimatedCostMinor: 15_000,
      latitude: 41.0846,
      longitude: 31.0979,
      collectionIds: [col.id],
    });
    expect(place.collectionIds).toContain(col.id);
    expect(place.visitStatus).toBe('want_to_try');
    store.togglePlaceVisitStatus(place.id);
    expect(
      useDemoWorkspaceStore.getState().places.find((p) => p.id === place.id)?.visitStatus,
    ).toBe('visited');

    // Smart Subscriptions
    const sub = store.addSubscription({
      name: 'Spotify Duo',
      amountMinor: 11_900,
      dueLabel: 'Her ayın 15’i',
      category: 'music',
      billingCycle: 'monthly',
      renewalDay: 15,
    });
    store.updateSubscriptionPrice(sub.id, 14_900);
    store.toggleSubscriptionUnused(sub.id);
    const subTotals = computeSubscriptionTotals(
      useDemoWorkspaceStore.getState().subscriptions,
    );
    expect(subTotals.monthlyTotalMinor).toBe(14_900);
    expect(subTotals.yearlyTotalMinor).toBe(178_800);
    expect(subTotals.unusedCount).toBe(1);
    expect(subTotals.potentialYearlySavingsMinor).toBe(178_800);
    expect(
      useDemoWorkspaceStore.getState().subscriptions[0]?.priceHistory?.length,
    ).toBe(2);

    // Privacy-First Radar
    expect(useDemoWorkspaceStore.getState().myLocationShareMode).toBe('ghost');
    store.setMyLocationShareMode('timed_1h');
    store.setLocationPrecision('city');
    expect(useDemoWorkspaceStore.getState().locationPrecision).toBe('city');
    store.stopLocationSharing();
    expect(useDemoWorkspaceStore.getState().myLocationShareMode).toBe('ghost');

    // Memory auto-coordinates & Notifications Pulse & Widgets
    const mem = store.addMemory({
      photoUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb',
      caption: 'Sahil',
      mood: 'manzara',
      placeId: place.id,
    });
    expect(mem.latitude).toBeCloseTo(41.0846, 2);
    expect(mem.year).toBeGreaterThanOrEqual(2025);
    expect(useDemoWorkspaceStore.getState().notifications.length).toBeGreaterThan(0);
    store.markAllNotificationsRead();
    expect(
      useDemoWorkspaceStore.getState().notifications.every((n) => n.read),
    ).toBe(true);

    const beforePinned = useDemoWorkspaceStore.getState().pinnedWidgetIds.length;
    store.togglePinnedWidget('net-worth');
    expect(useDemoWorkspaceStore.getState().pinnedWidgetIds.length).toBe(beforePinned - 1);

    // Clean Reset
    store.resetWorkspaceData();
    expect(useDemoWorkspaceStore.getState().groups).toHaveLength(0);
    expect(useDemoWorkspaceStore.getState().places).toHaveLength(0);
    expect(useDemoWorkspaceStore.getState().savingsGoals).toHaveLength(0);
    expect(useDemoWorkspaceStore.getState().subscriptions).toHaveLength(0);
    expect(useDemoWorkspaceStore.getState().notifications).toHaveLength(0);
    expect(useDemoWorkspaceStore.getState().myLocationShareMode).toBe('ghost');

    // Showcase Test Dataset across all 12 modules (privacy-first ghost radar, zero legacy demo strings)
    store.loadShowcaseWorkspace();
    const showcase = useDemoWorkspaceStore.getState();
    expect(showcase.groups.length).toBeGreaterThanOrEqual(2);
    expect(showcase.places.length).toBeGreaterThanOrEqual(4);
    expect(showcase.memories.length).toBeGreaterThanOrEqual(3);
    expect(showcase.savingsGoals.length).toBeGreaterThanOrEqual(3);
    expect(showcase.subscriptions.length).toBeGreaterThanOrEqual(3);
    expect(showcase.notifications.length).toBeGreaterThanOrEqual(4);
    expect(showcase.myLocationShareMode).toBe('ghost');
    expect(showcase.groups.some((g) => g.name.includes('Sapanca') || g.name.includes('Kadıköy Ev'))).toBe(false);
  });

  it('converts a Travel Mode stop to an expense and reverts it cleanly on undo', () => {
    const store = useDemoWorkspaceStore.getState();
    store.loadShowcaseWorkspace();
    const stateBefore = useDemoWorkspaceStore.getState();
    const trip = stateBefore.groups.find((g) => g.type === 'trip')!;
    const unconverted = stateBefore.tripStops.find(
      (s) => s.groupId === trip.id && !s.linkedExpenseId,
    )!;
    expect(unconverted).toBeDefined();

    const summaryBefore = computeGroupSummary(trip, stateBefore.currentUserId);
    const expenseCountBefore = trip.expenses.length;

    store.convertTripStopToExpense(trip.id, unconverted.id);
    const stateAfterConvert = useDemoWorkspaceStore.getState();
    const tripAfterConvert = stateAfterConvert.groups.find((g) => g.id === trip.id)!;
    const convertedStop = stateAfterConvert.tripStops.find((s) => s.id === unconverted.id)!;
    expect(convertedStop.isCompleted).toBe(true);
    expect(convertedStop.linkedExpenseId).toBeTruthy();
    expect(tripAfterConvert.expenses).toHaveLength(expenseCountBefore + 1);
    const summaryConverted = computeGroupSummary(
      tripAfterConvert,
      stateAfterConvert.currentUserId,
    );
    expect(summaryConverted.totalSpendMinor).toBeGreaterThan(summaryBefore.totalSpendMinor);

    // Undo accidental tap
    store.revertTripStopExpense(trip.id, unconverted.id);
    const stateAfterUndo = useDemoWorkspaceStore.getState();
    const tripAfterUndo = stateAfterUndo.groups.find((g) => g.id === trip.id)!;
    const revertedStop = stateAfterUndo.tripStops.find((s) => s.id === unconverted.id)!;
    expect(revertedStop.isCompleted).toBe(false);
    expect(revertedStop.linkedExpenseId).toBeUndefined();
    expect(tripAfterUndo.expenses).toHaveLength(expenseCountBefore);
    const summaryAfterUndo = computeGroupSummary(
      tripAfterUndo,
      stateAfterUndo.currentUserId,
    );
    expect(summaryAfterUndo.totalSpendMinor).toBe(summaryBefore.totalSpendMinor);
    expect(summaryAfterUndo.myBalanceMinor).toBe(summaryBefore.myBalanceMinor);
  });
});
