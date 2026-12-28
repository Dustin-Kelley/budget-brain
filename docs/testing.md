# Testing

Budget Brain uses three layers: fast Node unit tests, Postgres integration tests against local Supabase, and Playwright smoke tests against a production build.

Nothing in CI touches the hosted Supabase project or production data.

## Prerequisites

- Node.js 20 and npm
- Docker (for the Supabase local stack)
- [Supabase CLI](https://supabase.com/docs/guides/local-development)

## Local Supabase

From the repo root:

```bash
npm install
supabase start
```

Export app and test environment variables from the running stack:

```bash
eval "$(bash scripts/ci/write-github-env.sh)"
```

Optional: write them into `.env.local` for `npm run dev` (see README). Integration and e2e tests read `DATABASE_URL` and the `NEXT_PUBLIC_SUPABASE_*` values from the environment.

Mailpit (local email) is at the URL from `MAILPIT_URL` in `supabase status -o env` (config default web/API port **54330** in `supabase/config.toml`). Playwright polls Mailpit’s HTTP API; no real email is sent.

## Unit tests (no database)

Runs every `lib/**/*.test.ts` file except `*.integration.test.ts`:

```bash
npm run test:unit
```

## Unit + integration tests

Runs all `lib/**/*.test.ts` files, including `*.integration.test.ts`, which need Postgres with the Supabase schema on `127.0.0.1:54322` (the default from `lib/api/db.ts` when `DATABASE_URL` is unset in non-production).

```bash
eval "$(bash scripts/ci/write-github-env.sh)"
npm test
```

## Typecheck and lint

```bash
npm run lint
npm run typecheck
```

## End-to-end (Playwright)

Uses `next build` + `next start` on port 3000 (the Playwright config starts the server when you run tests). Point at the **local** Supabase stack and load env as above.

Install browsers once:

```bash
npx playwright install chromium
```

Run smoke tests:

```bash
eval "$(bash scripts/ci/write-github-env.sh)"
npm run build
npm run test:e2e
```

### How e2e auth works

1. Tests request a sign-in at `/login` with a unique `@example.test` address.
2. Local Supabase delivers the message to Mailpit instead of the public internet.
3. The test helper polls Mailpit (`/api/v1/search` and `/api/v1/message/{id}`), extracts the `/auth/confirm?...` magic link from the HTML template, and opens it in the browser.
4. The app verifies the OTP, registers a household for new users, and sets the session cookie.

The dedicated `sign-in` project runs that flow end to end and asserts the onboarding gate (`Skip for now`). Other signed-in tests reuse storage state from `e2e/auth.setup.ts`, which marks `onboarding_completed_at` on the local database for the test user (no hosted data) before saving cookies.

### E2e coverage (smoke)

- Public: `/welcome`, `/security`, `/help`
- Auth: magic-link sign-in
- Signed in: `/plan` month header, add income and see meter totals update, `/transactions` loads

## Continuous integration

GitHub Actions workflow `.github/workflows/ci.yml` runs on pull requests and pushes to `main`:

- **CI** — `npm ci`, local `supabase start`, `npm run lint`, `npx tsc --noEmit`, `npm test`
- **E2E** — same Supabase setup, `npm run build`, `npm run test:e2e`

Failed e2e runs upload the Playwright HTML report and traces as workflow artifacts.