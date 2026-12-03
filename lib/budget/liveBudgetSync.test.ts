import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { serverBudgetKey } from '@/lib/budget/liveBudgetSync';
import type { BudgetMonth } from '@/lib/budget/types';

function sampleBudget(overrides?: Partial<BudgetMonth>): BudgetMonth {
  return {
    monthParam: 'December-2026',
    monthLabel: 'December 2026',
    previousMonthParam: 'November-2026',
    previousMonthLabel: 'November 2026',
    canCopyPrevious: true,
    groups: [
      {
        id: 'group-1',
        name: 'Home',
        colorKey: 'slate',
        items: [
          {
            id: 'item-1',
            name: 'Rent',
            planned: 1200,
            dueDay: 1,
            debtId: null,
          },
        ],
      },
    ],
    income: [{ id: 'income-1', name: 'Paycheck', amount: 4000 }],
    transactions: [],
    accounts: [],
    accountsLinked: false,
    loadError: null,
    ...overrides,
  };
}

describe('serverBudgetKey', () => {
  it('stays stable when Plan edits only revalidate peer routes', () => {
    const fromServer = sampleBudget();
    const keyBefore = serverBudgetKey(fromServer);

    const optimistic = sampleBudget({
      groups: [
        {
          ...fromServer.groups[0],
          items: [
            {
              ...fromServer.groups[0].items[0],
              name: 'Rent (typing)',
            },
          ],
        },
      ],
    });

    assert.notEqual(serverBudgetKey(optimistic), keyBefore);
    assert.equal(serverBudgetKey(fromServer), keyBefore);
  });

  it('changes when the server payload actually changes', () => {
    const before = sampleBudget();
    const after = sampleBudget({
      groups: [
        {
          ...before.groups[0],
          items: [
            {
              ...before.groups[0].items[0],
              name: 'Rent',
              planned: 1250,
            },
          ],
        },
      ],
    });
    assert.notEqual(serverBudgetKey(before), serverBudgetKey(after));
  });
});