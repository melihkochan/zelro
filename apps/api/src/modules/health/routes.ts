import { CURRENCY_METADATA, PLAN_LIMITS, SUPPORTED_CURRENCIES } from '@zelro/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../../types/env';

export function createHealthRoutes() {
  const router = new Hono<AppEnv>();

  router.get('/health', (c) => {
    return c.json({
      ok: true,
      service: 'zelro-api',
      environment: c.env?.ENVIRONMENT ?? 'development',
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/v1/meta', (c) => {
    return c.json({
      service: 'zelro-api',
      version: '0.1.0',
      currencies: SUPPORTED_CURRENCIES.map((code) => CURRENCY_METADATA[code]),
      plans: PLAN_LIMITS,
    });
  });

  return router;
}
