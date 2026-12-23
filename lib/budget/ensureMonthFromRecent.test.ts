import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  parseEnsureMonthRpc,
  parseRecentPlannedMonthRpc,
  templateMonthLabels,
} from '@/lib/budget/ensureMonthFromRecent';

describe('parseEnsureMonthRpc', () => {
  it('maps a copied payload to source month labels', () => {
    const parsed = parseEnsureMonthRpc({
      status: 'copied',
      copied: true,
      source_year: 2026,
      source_month: 3,
    });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.status, 'copied');
    assert.equal(parsed.sourceMonthParam, 'March-2026');
  });
});

describe('parseRecentPlannedMonthRpc', () => {
  it('maps a lookup payload to labels', () => {
    const row = parseRecentPlannedMonthRpc({ year: 2026, month: 1 });
    assert.equal(templateMonthLabels(row)?.param, 'January-2026');
  });

  it('coerces numeric-like strings from jsonb', () => {
    const row = parseRecentPlannedMonthRpc({ year: '2026', month: '3' });
    assert.equal(row?.month, 3);
  });
});