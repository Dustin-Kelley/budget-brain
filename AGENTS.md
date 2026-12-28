# AGENTS.md

## UI polish skills (Emil Kowalski)

Project-scoped Cursor agent skills from [emilkowalski/skills](https://github.com/emilkowalski/skills) live under `.agents/skills/`. Restore or update with `npx skills@latest install` (see `skills-lock.json`). Use them when polishing UI:

- `break-ui` — stress-test components with worst-case data
- `fix-layout-shift` — find and fix CLS / jumping layouts
- `mobile-native` — web-on-phone feel (meta tags, touch, viewport)
- `review-animations` — review motion against a high craft bar
- `emil-design-eng` — interaction and polish decisions (hover, timing, transitions)

References: [aiforui.dev/polish](https://aiforui.dev/polish), [break-ui skill](https://aiforui.dev/skills/break-ui).

## Cursor Cloud specific instructions

Budget Brain is a Next.js 15 (App Router, Turbopack) + Supabase app. Auth is
email OTP; data lives in a local Supabase (Postgres) stack. Tests use `node:test`
via `tsx`, Postgres integration suites against local Supabase, and Playwright e2e
against `next start`. See `docs/testing.md` and `.github/workflows/ci.yml`.
Standard commands live in `package.json` (`dev`, `build`, `lint`, `start`,
`test`, `test:unit`, `test:e2e`, `typecheck`) and `WARP.md`.

Product direction: multi-account finance overview (cash flow + allocation),
dogfooding toward a future SaaS bank-link product. See `docs/OVERHAUL_PLAN.md`.

### Services and how to run them

Two services must run for the app to work end to end:

1. Local Supabase (Docker). Start the Docker daemon, then Supabase from the repo
   root:
   - `sudo dockerd > /tmp/dockerd.log 2>&1 &` (only if `docker info` fails)
   - `sudo supabase start` (run from `/workspace`; applies migrations + config)
   - Stop/reset with `sudo supabase stop --no-backup` then `sudo supabase start`.
   - Studio: http://localhost:54323 ; Mailpit (emails): check `MAILPIT_URL` from
     `supabase status -o env` (port 54330 in `supabase/config.toml`)
2. Next.js dev server: `npm run dev` (serves http://localhost:3000).

The dev server needs `.env.local` (git-ignored). If it is missing, recreate it
with the local Supabase defaults (these keys are the CLI's standard local dev
keys, not secrets). Get current values any time with `sudo supabase status -o env`:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<ANON_KEY from `supabase status -o env`>
SUPABASE_SERVICE_ROLE_KEY=<SERVICE_ROLE_KEY from `supabase status -o env`>
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Production deploys from `main` to Vercel (`https://budget-brain-kappa.vercel.app`).
- After pulling ledger migrations, apply both
 `20260723200000_ledger_foundation.sql` and `20260723210000_ledger_rls.sql` on
 the **hosted** Supabase project (SQL editor or CLI) so production matches
 local. See `docs/PRODUCTION_LEDGER_MIGRATION.md`. Ledger tables use
 household-scoped RLS. Category reorder also needs
 `20261130142743_category_sort_order.sql` on that hosted project before move
 up / move down can save. Line item due dates also need
 `20261202125428_line_item_due_day.sql` on that hosted project before a due
 day can save. Debts also need
 `20261202142544_debts.sql` on that hosted project before a debt can be saved
 or a budget item can be linked to one.
- Auto-copying an empty month from the most recent earlier plan also needs
 `20261223163000_ensure_budget_month_from_recent.sql` on the hosted project
 (adds the `ensure_budget_month_from_recent` RPC).

### Client router cache and mutations

- `next.config.ts` sets `experimental.staleTimes` to five minutes for both
  `dynamic` and `static` (Next 15 default for dynamic is 0). Tab switches reuse
  recent RSC payloads instead of always refetching and flashing `loading.tsx`.
- Any server action or mutation that changes data users see in the app must call
  `revalidatePath` (or `router.refresh` on the active page only) for each
  affected route. Use `revalidateBudgetPeers()` for Plan screen actions (skips
  `/plan` so optimistic edits stay visible), `revalidateBudgetViews()` when Plan
  must reload (rollover, imports), and `revalidateDebtViews()` for debts. Logout
  uses `revalidateAuthenticatedApp()` (`revalidatePath('/', 'layout')`).
- Cross-device freshness: apply
  `supabase/migrations/20261203123000_budget_realtime_publication.sql` on hosted
  Supabase. It adds `household_sync` (version bump via statement-level triggers
  on budget tables) and publishes only that table to Realtime. The app
  subscribes with `household_id=eq`; Plan edits call `beginLocalHouseholdMutation`
  before save and `endLocalHouseholdMutation` after (~2s echo suppression).
- Plan `useLiveBudget` keeps one pending counter per `commit` (`endPendingSave`
  decrements once). While pending &gt; 0 it stashes the latest server snapshot;
  when idle it adopts unconditionally. Copy-last-month / Reload plan set
  `forceAdopt` on the next server payload.

### Non-obvious gotchas

- The repo ships reconstructed SQL migrations for local/dev. Hosted schema may
  lag — always apply new migrations to production before relying on new tables.
- Email OTP login: local Supabase does not send real email. A custom local
  template (`supabase/templates/magic_link.html`, wired in `supabase/config.toml`)
  surfaces both the 6-digit code and a "Sign in" link to the app's
  `/auth/confirm` route. Read them at the Mailpit URL from `supabase status -o env`.
- Use `localhost` (not `127.0.0.1`) consistently for the app in the browser;
  mixing the two hosts splits auth cookies and breaks the session. `site_url`
  in `supabase/config.toml` is set to `http://localhost:3000` for this reason.
- The `input-otp` widget on `/login` is unreliable for automated (synthetic)
  keyboard input. For scripted/agent logins, complete auth via the Mailpit
  "Sign in" link (which hits `/auth/confirm`) instead of typing the code. That
  link is one-time use.
- Email OTP confirm redirects signed-in users to `/` (not `/welcome`). New users
  with null `onboarding_completed_at` are redirected to `/onboarding` until they
  finish or choose **Skip for now**. E2e `auth.setup` marks onboarding complete in
  local Postgres before saving storage state; the sign-in spec still checks the
  onboarding screen after Mailpit auth.
- Marketing intro is `/welcome`; the signed-in overview is `/`, accounts/import
  at `/accounts`, ledger at `/transactions`, the envelope planner at `/plan`, and
  debts at `/debts`.

### Lint / build / test

- Lint: `npm run lint`
- Build: `npm run build`
- Run (dev): `npm run dev`
- Typecheck: `npm run typecheck` (or `npx tsc --noEmit`)
- Unit tests only: `npm run test:unit` (no Postgres)
- `npm test` always runs unit tests; integration suites run only when local Postgres
  is reachable (`127.0.0.1`, `localhost`, or `::1`). With hosted `DATABASE_URL` and
  no local stack, integration is skipped with a message — CI runs them on every PR.
- E2e needs local Supabase (`eval "$(bash scripts/ci/write-github-env.sh)"` after
  `supabase start`). Details in `docs/testing.md`.
- CI on pull requests runs jobs **CI** (lint, typecheck, `npm test`) and **E2E**
  (build + Playwright) with a local `supabase start` — never hosted Supabase.
- Daily dev can use hosted Supabase in `.env.local`; the local-only Postgres guard
  applies only to integration tests and e2e DB helpers (`lib/test/localDatabase.ts`).
