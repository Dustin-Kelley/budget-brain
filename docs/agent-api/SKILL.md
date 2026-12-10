# Budget Brain agent skill

Use the HTTP API at `{APP_ORIGIN}/api/v1`. Send `Authorization: Bearer bb_live_...`.

## Before you write

- Call `GET /api/v1/me` when the key includes `profile:read`. A new key does not include it unless someone checked Read profile.
- Call `GET /api/v1/context/budget-month?month=January-2026` before adding income, groups, items, or transactions.
- Months are `January-2026` only.
- Amounts are strings with two decimal places, such as `"42.50"`.
- Every create is a POST and requires `Idempotency-Key: <uuid v4>`.
- Reusing that key with a different body returns 409.
- Set `external_id` when the transaction comes from another system. A duplicate returns the existing row.
- Transactions created here have no person attached (`created_by` is null).

## What you can change

- Income, groups, line items, and budget transactions, with `budget:write`.
- Debts, with `debts:write`.
- More API keys, with `profile:write`. A key can only grant scopes it already has. A retry of that create does not return the token again.

## What this version does not do

Accounts, the ledger, imports, analytics, resetting a month, overwriting a month with rollover, household invites, avatar upload, and undoing a change. Do not guess those routes. `GET /api/v1/openapi.json` lists what exists.

## Errors

- 401: missing, wrong, or revoked key.
- 403: the key is missing the scope named in the message.
- 404: the row is not in this household, or the route is not in this version.
- 409: the idempotency key was reused with a different body, or a patched `external_id` is already taken.
- 422: the field named in the body needs a fix.
