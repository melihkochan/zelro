import { createMiddleware } from 'hono/factory';
import { AppError } from '../lib/errors';
import { createDrizzleStore, type ApiStore } from '../services/data-store';
import type { AppEnv } from '../types/env';

export function createRequestContextMiddleware(injectedStore?: ApiStore) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const requestId = globalThis.crypto.randomUUID();
    c.set('requestId', requestId);

    if (injectedStore) {
      c.set('store', injectedStore);
    } else {
      const databaseUrl = c.env?.DATABASE_URL;
      if (!databaseUrl) {
        // Public health/meta endpoints still work without DATABASE_URL; store getters guard DB usage.
        c.set('store', createUnconfiguredStoreProxy());
      } else {
        c.set('store', createDrizzleStore(databaseUrl));
      }
    }

    await next();
    c.header('X-Request-Id', requestId);
    c.header('X-Content-Type-Options', 'nosniff');
  });
}

function createUnconfiguredStoreProxy(): ApiStore {
  return new Proxy({} as ApiStore, {
    get() {
      return async () => {
        throw new AppError(
          503,
          'DATABASE_NOT_CONFIGURED',
          'Cloud PostgreSQL DATABASE_URL binding is not configured',
        );
      };
    },
  });
}
