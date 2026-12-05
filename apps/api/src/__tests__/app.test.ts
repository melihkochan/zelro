import { describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { signJwt } from '../lib/jwt';
import { createMemoryStore } from './memory-store';

const TEST_SECRET = 'test-edge-jwt-secret-32-chars-minimum';

describe('@zelro/api edge worker integration', () => {
  it('exposes /health and /v1/meta with free group cap = 5', async () => {
    const app = createApp({ store: createMemoryStore(), jwtSecret: TEST_SECRET });

    const healthRes = await app.request('/health');
    expect(healthRes.status).toBe(200);
    const healthJson = (await healthRes.json()) as { ok: boolean; service: string };
    expect(healthJson.ok).toBe(true);
    expect(healthJson.service).toBe('zelro-api');

    const metaRes = await app.request('/v1/meta');
    expect(metaRes.status).toBe(200);
    const metaJson = (await metaRes.json()) as {
      plans: { free: { maxActiveGroups: number } };
    };
    expect(metaJson.plans.free.maxActiveGroups).toBe(5);
  });

  it('rejects unauthenticated access to protected group routes with 401', async () => {
    const app = createApp({ store: createMemoryStore(), jwtSecret: TEST_SECRET });
    const res = await app.request('/v1/groups');
    expect(res.status).toBe(401);
  });

  it('blocks disposable email domains and troll profile inputs', async () => {
    const store = createMemoryStore();
    const app = createApp({ store, jwtSecret: TEST_SECRET });

    const disposableRes = await app.request('/v1/auth/request-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'troll@mailinator.com' }),
    });
    expect(disposableRes.status).toBe(400);

    const user = await store.findOrCreateUserByEmail('melih@gmail.com');
    const token = await signJwt(
      { sub: user.id, email: user.email, planTier: 'free' },
      TEST_SECRET,
    );

    const trollProfileRes = await app.request('/v1/auth/profile', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        firstName: 'Melih',
        lastName: 'Kaya',
        username: 'admin',
      }),
    });
    expect(trollProfileRes.status).toBe(400);
  });

  it('enforces 5 active groups on free plan (returns 402 on 6th) and unlocks unlimited on pro', async () => {
    const store = createMemoryStore();
    const app = createApp({ store, jwtSecret: TEST_SECRET });
    const user = await store.findOrCreateUserByEmail('founder@zelro.app');
    const token = await signJwt(
      { sub: user.id, email: user.email, planTier: 'free' },
      TEST_SECRET,
    );

    for (let i = 1; i <= 5; i++) {
      const res = await app.request('/v1/groups', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: `Workspace ${i}`,
          type: 'friends',
          currency: 'TRY',
        }),
      });
      expect(res.status).toBe(201);
    }

    // 6th group blocked on Free tier
    const sixthRes = await app.request('/v1/groups', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: 'Workspace 6',
        type: 'trip',
        currency: 'EUR',
      }),
    });
    expect(sixthRes.status).toBe(402);
    const sixthBody = (await sixthRes.json()) as {
      error: { code: string; details?: { upgradeRequired?: boolean; limit?: number } };
    };
    expect(sixthBody.error.code).toBe('PLAN_LIMIT_REACHED');
    expect(sixthBody.error.details?.upgradeRequired).toBe(true);
    expect(sixthBody.error.details?.limit).toBe(5);

    // Upgrade user to Pro -> 6th group succeeds
    await store.setUserPlanTier(user.id, 'pro', 'manual');
    const proSixthRes = await app.request('/v1/groups', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: 'Workspace 6 Pro',
        type: 'trip',
        currency: 'EUR',
      }),
    });
    expect(proSixthRes.status).toBe(201);
  });
});
