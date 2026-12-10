# Budget Brain agent API

The API lives on the same app as the budget, under `/api/v1`. A personal key stands in for you. It can read and change the household you belong to. It cannot see another household.

## Create a key

1. Sign in and open Settings.
2. In **API keys**, name the key and leave the budget and debt boxes checked.
3. Choose **Create key**.
4. Copy the token. The screen shows it once. Budget Brain stores only a hash.

Revoke a key from the same screen when you are done with it. A revoked key gets `401`.

## Read a month

```bash
curl -s \
  -H "Authorization: Bearer bb_live_YOUR_KEY" \
  "http://localhost:3000/api/v1/context/budget-month?month=January-2026"
```

The month must look like `January-2026`.

## Add a transaction

Creates need an `Idempotency-Key`. Use a new UUID v4 for each new transaction. Send the same key again only when you are retrying that same request.

```bash
curl -s -X POST \
  -H "Authorization: Bearer bb_live_YOUR_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 11111111-1111-4111-8111-111111111111" \
  -d '{"amount":"12.50","description":"Coffee","date":"2026-01-15","kind":"expense","external_id":"bank-txn-100"}' \
  "http://localhost:3000/api/v1/budget-months/January-2026/transactions"
```

If `external_id` was already used in this household, the response is the existing transaction.

## Hosted database

Apply `supabase/migrations/20261210193953_agent_api.sql` on the hosted Supabase project before using the API there. This pull request does not apply it.

Set `DATABASE_URL` on the app to the session-mode (direct) Postgres URL. A transaction pooler will not work, because each request holds one connection for the whole query.
