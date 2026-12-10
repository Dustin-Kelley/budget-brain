import assert from 'node:assert/strict';
import test from 'node:test';
import { formatMoney, parseApiMoney } from './money';
import { normalizeScopes } from './scopes';
import { isUuidV4 } from './keys';

const moneyOptions = {
  allowZero: false,
  zeroMessage: 'Amount cannot be negative.',
  positiveMessage: 'Enter an amount greater than zero.',
};

test('money strings keep two decimal places', () => {
  assert.equal(formatMoney(12), '12.00');
  assert.equal(formatMoney('12.5'), '12.50');

  const ok = parseApiMoney('12.50', moneyOptions);
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.amount, 12.5);

  const trailing = parseApiMoney('12.5000', moneyOptions);
  assert.equal(trailing.ok, true);

  const extra = parseApiMoney('12.501', moneyOptions);
  assert.equal(extra.ok, false);

  const number = parseApiMoney(12.5, moneyOptions);
  assert.equal(number.ok, false);
});

test('scopes reject unknown names and empty lists', () => {
  assert.deepEqual(normalizeScopes(['debts:read', 'budget:read']), [
    'budget:read',
    'debts:read',
  ]);
  assert.equal(normalizeScopes([]), null);
  assert.equal(normalizeScopes(['budget:read', 'nope']), null);
});

test('idempotency keys must be uuid v4', () => {
  assert.equal(isUuidV4('11111111-1111-4111-8111-111111111111'), true);
  assert.equal(isUuidV4('11111111-1111-1111-8111-111111111111'), false);
});
