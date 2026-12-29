import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildKeepAnEyeOnItems } from '@/lib/budget/keepAnEyeOn';
import type { BudgetGroup, BudgetTransaction } from '@/lib/budget/types';

function group(
  id: string,
  items: { id: string; name: string; planned: number }[],
): BudgetGroup {
  return {
    id,
    name: 'Food',
    colorKey: null,
    items: items.map((row) => ({
      id: row.id,
      name: row.name,
      planned: row.planned,
      dueDay: null,
      debtId: null,
    })),
  };
}

function expense(
  lineItemId: string,
  amount: number,
): BudgetTransaction {
  return {
    id: `t-${lineItemId}-${amount}`,
    amount,
    date: '2026-12-01',
    description: 'Test',
    lineItemId,
    lineItemName: null,
    groupName: null,
    groupColor: null,
    accountId: null,
    accountName: null,
    kind: 'expense',
    createdAt: '2026-12-01T00:00:00Z',
    createdBy: null,
    submitter: null,
  };
}

describe('buildKeepAnEyeOnItems', () => {
  it('skips line items with no plan and no spend', () => {
    const items = buildKeepAnEyeOnItems({
      groups: [group('g1', [{ id: 'a', name: 'Groceries', planned: 0 }])],
      transactions: [],
    });
    assert.equal(items.length, 0);
  });

  it('sorts by remaining ascending so over-budget items come first', () => {
    const budget = {
      groups: [
        group('g1', [
          { id: 'gas', name: 'Gas', planned: 250 },
          { id: 'fun', name: 'Date night', planned: 300 },
        ]),
      ],
      transactions: [
        expense('gas', 265),
        expense('fun', 180),
      ],
    };
    const items = buildKeepAnEyeOnItems(budget);
    assert.equal(items[0]?.id, 'gas');
    assert.equal(items[0]?.remaining, -15);
    assert.equal(items[1]?.id, 'fun');
    assert.equal(items[1]?.remaining, 120);
  });
});