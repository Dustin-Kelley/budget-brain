# Budget Brain

Personal zero-based budgeting web app, in the style of EveryDollar. You give every dollar of the month a job, then record what you spend.

Live at [https://www.budgetbrain.io](https://www.budgetbrain.io). It is also an installable PWA.

## Features

A month switcher in the header changes the month on the screen you are on. Home, Budget, Transactions, and Accounts all read that month.

- **Home** (`/`) shows the month: income, budgeted, and spent, plus a chart of groups. The chart switches between Planned, Spent, and Remaining.
- **Budget** (`/plan`) is the envelope plan. Income lines sit at the top. Groups (categories) hold line items with a planned amount and a spent amount. Three modes: Planned, Spent, and Remaining. In Remaining, tap a line item to add a transaction for it. Edit mode turns on color tags, move up / move down, and a confirm dialog before a group is removed. An empty month can copy last month’s groups, line items, and income (the rollover). Copy asks first, because income already typed for this month is replaced.
- **Transactions** (`/transactions`) lists spending and income for the month. Assign a row to a line item, or leave it unassigned. Filter to Unassigned. From an account, open its transactions to see only that account.
- **Accounts** (`/accounts`) are manual. Add a checking, savings, or card account and type the balance. Nothing syncs from a bank.
- **Settings** (`/settings`) holds light, dark, and match-system theme, sidebar or top navigation, and Reset Budget. Reset clears that month’s groups, line items, and income. Accounts stay. Transactions stay, and any that pointed at a removed item become unassigned.
- **Sign-in** (`/login`) is email OTP. A new email creates an account and a household. `/welcome` is the public intro.
- **PWA.** The manifest makes the site installable. In production, a service worker serves `/offline` when a navigation fails. That page is the only thing cached. Budget data is not stored on the device.
- **Optimistic updates.** Budget and transaction edits show up immediately, then roll back if the save fails.

Bank linking and payments are not in the app.

## Tech stack

- Next.js 15 (App Router, Turbopack in dev) and React 19
- TypeScript
- Tailwind CSS 4
- shadcn/ui (Radix)
- Supabase Auth and Postgres, with row-level security scoped to the household
- Vercel. `vercel.json` pins the app to region `cle1`, close to the Supabase project in `us-east-2`

## Project structure

```
app/              routes, queries, and mutations
  (app)/          signed-in screens: home, plan, transactions, accounts, settings
  (auth)/         welcome and login
  offline/        offline fallback page
components/       app shell, home, and shadcn/ui
lib/budget/       month math and optimistic drafts
supabase/         local config and SQL migrations
utils/supabase/   browser, server, and middleware clients
public/           icons and the service worker (sw.js)
```

`docs/` is planning notes. It is not a guide to the current screens.

## Local setup

You need Node.js 20, npm, Docker, and the [Supabase CLI](https://supabase.com/docs/guides/local-development).

```bash
npm install
supabase start
cp .env.example .env.local
npm run dev
```

`supabase start` applies the migrations and prints local keys. Put them in `.env.local` (names only in the example file):

| Name | Where it comes from |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `API_URL` from `supabase status -o env` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `ANON_KEY` from `supabase status -o env` |
| `SUPABASE_SERVICE_ROLE_KEY` | `SERVICE_ROLE_KEY` from `supabase status -o env` (server-only) |
| `NEXT_PUBLIC_APP_URL` | App origin for auth redirects (`http://localhost:3000` locally) |
| `NEXT_PUBLIC_CANONICAL_APP_URL` | Optional. Public site origin embedded in copied agent URLs and MCP prompts (defaults to `https://www.budgetbrain.io`) |

Open [http://localhost:3000](http://localhost:3000). Use `localhost`, not `127.0.0.1`, so the auth cookie stays on one host.

Local sign-in does not send real email. The code and sign-in link show up in Mailpit at the URL from `supabase status -o env` (`MAILPIT_URL`, port 54330 by default).

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server (Turbopack) |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run test` | Unit tests always; integration only with local Postgres (CI runs both) |
| `npm run test:unit` | Unit tests only (no Postgres) |
| `npm run test:e2e` | Playwright smoke tests (local Supabase only; CI runs on every PR) |
| `npm run build` | Production build |

See [docs/testing.md](docs/testing.md). Hosted Supabase is fine for `npm run dev`; local Supabase is optional and used for integration/e2e on your machine — CI covers those on every PR.

A pre-commit hook lints staged files only (no full test suite).

## Database

SQL migrations live in `supabase/migrations` and run in filename order.

- A new local stack: `supabase start`
- Rebuild local data from those files: `supabase db reset`
- Hosted project: run the same files in order in the SQL editor, or `supabase db push`

Each person belongs to one household. A budget month is a calendar month on that household. The month holds income lines, groups (with a color and a sort order), and line items with a planned amount. Transactions are spending or income for that month. A transaction can point at a line item and at a manual account. Accounts store a balance you type in. Row-level security limits those rows to the signed-in household.

The same migrations also create ledger tables. The screens above read the budget tables and manual accounts.

## License

Budget Brain is licensed under **AGPL-3.0-only**. See the [LICENSE](LICENSE) file in this repository.

## Deployment

Merging to `main` deploys to Vercel. The production site is [https://www.budgetbrain.io](https://www.budgetbrain.io).
