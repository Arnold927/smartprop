# SmartProp + Construction (ConstructWise engine)

This tree is the SmartProp codebase with the Construction add-on built in. It is **off for every organisation until a
platform admin switches it on** (Platform admin → Organisations → Construction).

## First steps after copying this tree
1. `npm ci` in the root and `npm ci --prefix client` (the engine is installed from `vendor/constructwise-engine-1.0.0.tgz`;
   the Dockerfile copies `vendor/` before installing). The lockfiles in this tree already include the engine.
2. Apply the migrations `migrations/constructwise_engine_0000.sql`, `_0001.sql`, `_0002.sql` once, in order, with your normal
   migration runner. Try them on a staging copy of the database first. They only create `cw_*` tables (foreign keys to `users`
   and `organizations`); no existing table is altered. They are plain CREATEs, not idempotent.
3. No new environment variables. Construction reuses `ANTHROPIC_API_KEY`, your email provider and your S3/R2 storage.
4. `.env` is intentionally not included. `server/db.ts` is the original Neon version.

## What changed in existing files
Dockerfile (copies `vendor/`), package.json and client/package.json (engine dependency), client/vite.config.ts (own chunk),
client/src/App.tsx, components/layout/sidebar.tsx, hooks/useWebSocket.ts, lib/roleNav.ts, pages/platform-organizations.tsx,
server/middleware/{billing,requireRole}.ts, server/routes/{index,platform-admin}.ts, server/services/plans.ts, server/ws.ts,
and both package-lock.json files (engine added; multer 2.1.1 → 2.5.0 because the engine needs it).

## New files
`server/construction/*`, `client/src/construction/*`, `client/src/pages/construction/*`, `client/src/pages/auth/accept-construction-invite.tsx`,
`client/src/components/platform-construction-dialog.tsx`, `server/__tests__/construction.test.ts`, `migrations/constructwise_engine_*.sql`,
`vendor/`, `scripts/seed-construction-demo.ts`.

## Demo data
`scripts/seed-construction-demo.ts` loads "Mwamba Developments Ltd": Kileleshwa Heights and Upperhill Commercial Centre (finished,
ready to hand over), Karen Villas (under construction) and Westlands Office Annex (tendering). Run it only against a LOCAL or STAGING
database with a SmartProp server running on that same database:
`DATABASE_URL=… SEED_BASE_URL=http://localhost:5055 npx tsx scripts/seed-construction-demo.ts` (blank `S3_*` locally so uploads go to disk).
It refuses Neon addresses. Logins use password `Sitework1!` (`admin@mwamba-demo.example`, …). Needs dev deps `vitest@3`, `supertest`,
`pg`, `@types/supertest`, `@types/pg`, which SmartProp's package.json does not list.

## Verified / not verified
Verified on this tree: strict `npm ci` (root and client); client build; SmartProp tests 591 pass / 4 fail, the 4 being
`mpesa-reconciliation`, which also fail on the untouched code; 18 construction integration tests pass; typecheck 65 errors,
none in construction files (2 are in the original Neon `server/db.ts`: pre-existing). Browser checks were headless Chrome only.
Not verified: your real production data/config, live email/S3/M-Pesa, a Docker image build, real phones/Safari.
Run the pilot on a staging copy before enabling it for a customer.

## Migration runner note (fixed)

`scripts/migrate.ts` used to skip any block of SQL that *started* with `--`. The first version of the three
`constructwise_engine_000x.sql` files opened with a header comment and had no `--> statement-breakpoint` markers, so the runner
executed nothing, yet recorded them as applied. The files now start with SQL (as drizzle generates them), and the runner only
skips blocks that contain nothing but comments. After pulling this fix on a database where the old files were recorded, run
`DELETE FROM schema_migrations WHERE filename LIKE 'constructwise_engine_%';` once, then `npx tsx scripts/migrate.ts`, then
`npx tsx scripts/construction-doctor.ts <organizationId>` (expects 37 cw_* tables).
