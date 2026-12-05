# Zelro

Global, cloud-first group expense & personal finance ecosystem built on an edge-native monorepo.

## Architecture

- **`apps/mobile`** (`@zelro/mobile`): React Native (Expo Router) + TypeScript + Uniwind (Tailwind v4) + HeroUI Native + Reanimated v4 spring motion primitives.
- **`apps/api`** (`@zelro/api`): Cloudflare Workers + Hono edge API with JWT auth, strict group workspace isolation guards, Free/Pro quota enforcement, and transparent audit logging.
- **`packages/db`** (`@zelro/db`): Drizzle ORM PostgreSQL schema & migrations targeting Neon Serverless Postgres / Hyperdrive (zero local data storage).
- **`packages/shared`** (`@zelro/shared`): Minor-unit integer money math, greedy minimum-transfer debt simplification engine, anti-troll Zod validation schemas, and Free/Pro plan entitlements.

## Cloud Environment Setup

1. Create a cloud PostgreSQL database (e.g. [Neon](https://neon.tech)) and copy your `DATABASE_URL`.
2. Copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars` and fill `DATABASE_URL`, `JWT_SECRET`, and `REVENUECAT_WEBHOOK_SECRET`.
3. Copy `apps/mobile/.env.example` to `apps/mobile/.env` and set `EXPO_PUBLIC_API_URL`.
4. Push schema to cloud PostgreSQL:
   ```bash
   DATABASE_URL="postgres://..." npm run db:push
   ```

## Commands

```bash
npm install          # Install all monorepo dependencies
npm run test         # Run unit & API integration tests (Vitest)
npm run typecheck    # TypeScript check across all workspaces
npm run dev:api      # Start Cloudflare Workers local edge server (Wrangler)
npm run dev:mobile   # Start Expo mobile dev server
```
