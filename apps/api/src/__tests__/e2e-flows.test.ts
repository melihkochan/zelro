import { describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { signJwt } from '../lib/jwt';
import { createMemoryStore } from './memory-store';

const TEST_SECRET = 'zelro-e2e-integration-secret-32-chars!';

async function authHeaders(
  userId: string,
  email: string,
  planTier: 'free' | 'pro' = 'free',
) {
  const token = await signJwt({ sub: userId, email, planTier }, TEST_SECRET);
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

describe('Zelro Full Multi-User E2E Ecosystem Flows', () => {
  it('simulates real users across workspace isolation, settlements, social graph privacy, radar, and AI trip-to-expense conversion', async () => {
    const store = createMemoryStore();
    const app = createApp({ store, jwtSecret: TEST_SECRET });

    // 1. Register 4 distinct users
    const melih = await store.findOrCreateUserByEmail('melih@zelro.app');
    const ayse = await store.findOrCreateUserByEmail('ayse@zelro.app');
    const can = await store.findOrCreateUserByEmail('can@zelro.app');
    const troll = await store.findOrCreateUserByEmail('stranger@gmail.com');

    const melihHdrs = await authHeaders(melih.id, melih.email);
    const ayseHdrs = await authHeaders(ayse.id, ayse.email);
    const canHdrs = await authHeaders(can.id, can.email);
    const trollHdrs = await authHeaders(troll.id, troll.email);

    // 2. Anti-troll profile updates + 14-day name-change cooldown check
    const melihProfileRes = await app.request('/v1/auth/profile', {
      method: 'PATCH',
      headers: melihHdrs,
      body: JSON.stringify({
        firstName: 'Melih',
        lastName: 'Kaya',
        username: 'melih_kaya',
      }),
    });
    expect(melihProfileRes.status).toBe(200);

    // 2nd immediate rename triggers 429 cooldown
    const renameTooSoon = await app.request('/v1/auth/profile', {
      method: 'PATCH',
      headers: melihHdrs,
      body: JSON.stringify({
        firstName: 'Troll',
        lastName: 'User',
        username: 'melih_kaya',
      }),
    });
    expect(renameTooSoon.status).toBe(429);

    await app.request('/v1/auth/profile', {
      method: 'PATCH',
      headers: ayseHdrs,
      body: JSON.stringify({
        firstName: 'Ayşe',
        lastName: 'Demir',
        username: 'aysedemir',
      }),
    });

    // 3. Create shared Sapanca Villa trip group + private group without Ayşe
    const createTripRes = await app.request('/v1/groups', {
      method: 'POST',
      headers: melihHdrs,
      body: JSON.stringify({
        name: 'Sapanca Villa',
        type: 'trip',
        currency: 'TRY',
        approvalRequired: false,
      }),
    });
    expect(createTripRes.status).toBe(201);
    const { group: tripGroup } = (await createTripRes.json()) as {
      group: { id: string; inviteCode: string };
    };

    const createPrivateRes = await app.request('/v1/groups', {
      method: 'POST',
      headers: melihHdrs,
      body: JSON.stringify({
        name: 'Melih Özel Bütçe',
        type: 'personal',
        currency: 'TRY',
        approvalRequired: true,
      }),
    });
    expect(createPrivateRes.status).toBe(201);
    const { group: privateGroup } = (await createPrivateRes.json()) as {
      group: { id: string };
    };

    // 4. Ayşe and Can join Sapanca Villa via invite code
    expect(
      (
        await app.request('/v1/groups/join', {
          method: 'POST',
          headers: ayseHdrs,
          body: JSON.stringify({ inviteCode: tripGroup.inviteCode }),
        })
      ).status,
    ).toBe(200);

    expect(
      (
        await app.request('/v1/groups/join', {
          method: 'POST',
          headers: canHdrs,
          body: JSON.stringify({ inviteCode: tripGroup.inviteCode }),
        })
      ).status,
    ).toBe(200);

    // 5. Strict Workspace Isolation: outsider Troll receives 403 on expenses and trip stops
    const trollExpRead = await app.request(`/v1/groups/${tripGroup.id}/expenses`, {
      headers: trollHdrs,
    });
    expect(trollExpRead.status).toBe(403);

    const trollStopRead = await app.request(`/v1/groups/${tripGroup.id}/stops`, {
      headers: trollHdrs,
    });
    expect(trollStopRead.status).toBe(403);

    // 6. Add equal expense (₺300,00 = 30000 minor) paid by Melih among 3 members -> Ayşe & Can each owe ₺100,00
    const addExpRes = await app.request(`/v1/groups/${tripGroup.id}/expenses`, {
      method: 'POST',
      headers: melihHdrs,
      body: JSON.stringify({
        title: 'Göl Kenarı Kahvaltı',
        paidByUserId: melih.id,
        amountMinor: 30_000,
        currency: 'TRY',
        splitMethod: 'equal',
        participantIds: [melih.id, ayse.id, can.id],
      }),
    });
    expect(addExpRes.status).toBe(201);

    // 7. Social Graph: Melih adds Ayşe using her unique ZLR# publicId, Ayşe accepts
    const friendReqRes = await app.request('/v1/social/requests', {
      method: 'POST',
      headers: melihHdrs,
      body: JSON.stringify({ identifier: ayse.publicId }),
    });
    expect(friendReqRes.status).toBe(201);

    const acceptRes = await app.request(`/v1/social/requests/${melih.id}/respond`, {
      method: 'POST',
      headers: ayseHdrs,
      body: JSON.stringify({ accept: true }),
    });
    expect(acceptRes.status).toBe(200);

    // Relationship summary MUST expose ONLY mutual Sapanca Villa (never privateGroup!)
    const relRes = await app.request(`/v1/social/users/${ayse.id}/relationship`, {
      headers: melihHdrs,
    });
    expect(relRes.status).toBe(200);
    const { summary } = (await relRes.json()) as {
      summary: {
        friendshipStatus: string;
        sharedGroupCount: number;
        sharedExpenseCount: number;
        sharedSpendTotalMinor: number;
        netWithTargetMinor: number;
        sharedGroups: Array<{ id: string; name: string }>;
      };
    };
    expect(summary.friendshipStatus).toBe('accepted');
    expect(summary.sharedGroupCount).toBe(1);
    expect(summary.sharedGroups.some((g) => g.id === privateGroup.id)).toBe(false);
    expect(summary.sharedExpenseCount).toBe(1);
    expect(summary.sharedSpendTotalMinor).toBe(30_000);
    expect(summary.netWithTargetMinor).toBe(10_000); // Ayşe owes Melih ₺100,00

    // 8. Privacy-First Radar: visible when both active -> blocked when Ghost Mode enabled
    await app.request('/v1/social/location', {
      method: 'PUT',
      headers: melihHdrs,
      body: JSON.stringify({
        latitude: 40.691,
        longitude: 30.267,
        city: 'Sapanca',
        placeLabel: 'İskele',
        shareMode: 'trip_only',
      }),
    });
    await app.request('/v1/social/location', {
      method: 'PUT',
      headers: ayseHdrs,
      body: JSON.stringify({
        latitude: 40.98,
        longitude: 29.028,
        city: 'İstanbul',
        placeLabel: 'Moda',
        shareMode: 'always',
      }),
    });

    const visibleRadarRes = await app.request('/v1/social/radar', { headers: melihHdrs });
    const visibleRadarJson = (await visibleRadarRes.json()) as {
      radar: Array<{ user: { id: string } }>;
    };
    expect(visibleRadarJson.radar).toHaveLength(1);
    expect(visibleRadarJson.radar[0]?.user.id).toBe(ayse.id);

    // Melih turns on Ghost Mode -> neither sees the other
    await app.request('/v1/social/location', {
      method: 'PUT',
      headers: melihHdrs,
      body: JSON.stringify({
        latitude: 40.691,
        longitude: 30.267,
        shareMode: 'ghost',
      }),
    });
    const ghostForMelih = (await (
      await app.request('/v1/social/radar', { headers: melihHdrs })
    ).json()) as { radar: unknown[] };
    const ghostForAyse = (await (
      await app.request('/v1/social/radar', { headers: ayseHdrs })
    ).json()) as { radar: unknown[] };
    expect(ghostForMelih.radar).toHaveLength(0);
    expect(ghostForAyse.radar).toHaveLength(0);

    // 9. AI Link Extraction + Collaborative Stop -> Expense Conversion + Audit Log
    const extractRes = await app.request('/v1/places/extract', {
      method: 'POST',
      headers: melihHdrs,
      body: JSON.stringify({
        url: 'https://www.instagram.com/reel/SapancaSunsetPoint/',
        title: 'Kırkpınar Gün Batımı',
        city: 'Sapanca',
        neighborhood: 'Kırkpınar',
        category: 'photo_spot',
        estimatedCostMinor: 60_000,
        groupId: tripGroup.id,
        dayNumber: 1,
      }),
    });
    expect(extractRes.status).toBe(201);
    const extractedJson = (await extractRes.json()) as {
      place: { sourcePlatform: string; title: string };
      stop: { id: string } | null;
    };
    expect(extractedJson.place.sourcePlatform).toBe('instagram');
    expect(extractedJson.stop?.id).toBeTruthy();

    const convertRes = await app.request(
      `/v1/groups/${tripGroup.id}/stops/${extractedJson.stop!.id}/convert-expense`,
      {
        method: 'POST',
        headers: canHdrs,
      },
    );
    expect(convertRes.status).toBe(201);
    const convertedJson = (await convertRes.json()) as {
      stop: { linkedExpenseId: string; isCompleted: boolean };
      expense: { amountMinor: number; splits: Array<{ amountMinor: number }> };
    };
    expect(convertedJson.stop.isCompleted).toBe(true);
    expect(convertedJson.stop.linkedExpenseId).toBeTruthy();
    expect(convertedJson.expense.amountMinor).toBe(60_000);
    expect(convertedJson.expense.splits).toHaveLength(3);

    // Settle all simplified debts and confirm balance drops to 0
    const balanceRes = await app.request(`/v1/groups/${tripGroup.id}/balances`, {
      headers: melihHdrs,
    });
    const balanceJson = (await balanceRes.json()) as {
      simplifiedTransfers: Array<{
        fromUserId: string;
        toUserId: string;
        amountMinor: number;
      }>;
    };
    expect(balanceJson.simplifiedTransfers.length).toBeGreaterThan(0);

    for (const tr of balanceJson.simplifiedTransfers) {
      const settleRes = await app.request(`/v1/groups/${tripGroup.id}/settlements`, {
        method: 'POST',
        headers: melihHdrs,
        body: JSON.stringify({
          fromUserId: tr.fromUserId,
          toUserId: tr.toUserId,
          amountMinor: tr.amountMinor,
          currency: 'TRY',
        }),
      });
      expect(settleRes.status).toBe(201);
    }

    const zeroBalanceJson = (await (
      await app.request(`/v1/groups/${tripGroup.id}/balances`, {
        headers: melihHdrs,
      })
    ).json()) as { simplifiedTransfers: unknown[] };
    expect(zeroBalanceJson.simplifiedTransfers).toHaveLength(0);
  });
});
