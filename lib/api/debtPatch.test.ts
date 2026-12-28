import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeDebtUpdateBody } from './debtPatch';

test('normalizeDebtUpdateBody maps interest_rate to apr and rejects unknown fields', () => {
  const ok = normalizeDebtUpdateBody({ interest_rate: '5.25' });
  assert.equal('status' in ok, false);
  if ('status' in ok) return;
  assert.equal(ok.debtBody.apr, '5.25');
  assert.equal(ok.debtBody.interest_rate, undefined);

  const clash = normalizeDebtUpdateBody({ apr: '1', interest_rate: '2' });
  assert.equal('status' in clash, true);
  if (!('status' in clash)) return;
  assert.equal(clash.status, 422);

  const unknown = normalizeDebtUpdateBody({ not_a_field: 'x' });
  assert.equal('status' in unknown, true);
});