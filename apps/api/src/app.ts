import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { isAppError } from './lib/errors';
import { createRequestContextMiddleware } from './middleware/request-context';
import { createAuthRoutes } from './modules/auth/routes';
import { createBillingRoutes } from './modules/billing/routes';
import { createExpenseRoutes } from './modules/expenses/routes';
import { createGroupRoutes } from './modules/groups/routes';
import { createHealthRoutes } from './modules/health/routes';
import { createGroupTripRoutes, createPlacesRoutes } from './modules/places/routes';
import { createRealtimeRoutes } from './modules/realtime/routes';
import { createSettlementRoutes } from './modules/settlements/routes';
import { createSocialRoutes } from './modules/social/routes';
import type { ApiStore } from './services/data-store';
import type { AppEnv } from './types/env';

export interface CreateAppDeps {
  store?: ApiStore;
  jwtSecret?: string;
}

export function createApp(deps?: CreateAppDeps) {
  const app = new Hono<AppEnv>();

  app.use('*', cors());
  app.use('*', createRequestContextMiddleware(deps?.store));

  app.onError((err, c) => {
    const requestId = c.get('requestId');
    if (isAppError(err)) {
      return c.json(
        {
          error: {
            code: err.code,
            message: err.message,
            ...(err.details ? { details: err.details } : {}),
            requestId,
          },
        },
        err.status as 400,
      );
    }

    return c.json(
      {
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred',
          requestId,
        },
      },
      500,
    );
  });

  app.notFound((c) => {
    return c.json(
      {
        error: {
          code: 'NOT_FOUND',
          message: `Route not found: ${c.req.method} ${c.req.path}`,
          requestId: c.get('requestId'),
        },
      },
      404,
    );
  });

  app.route('/', createHealthRoutes());
  app.route('/v1/auth', createAuthRoutes(deps?.jwtSecret));
  app.route('/v1/social', createSocialRoutes(deps?.jwtSecret));
  app.route('/v1/places', createPlacesRoutes(deps?.jwtSecret));
  app.route('/v1/groups', createGroupRoutes(deps?.jwtSecret));
  app.route('/v1/groups', createExpenseRoutes(deps?.jwtSecret));
  app.route('/v1/groups', createSettlementRoutes(deps?.jwtSecret));
  app.route('/v1/groups', createGroupTripRoutes(deps?.jwtSecret));
  app.route('/v1/realtime', createRealtimeRoutes());
  app.route('/v1/billing', createBillingRoutes(deps?.jwtSecret));

  return app;
}
