import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { activitySummary, signedTransactionAmount } from './transactionList';
import type { BudgetTransaction } from './types';

function expense(
  overrides: Partial<BudgetTransaction> & Pick<BudgetTransaction, 'id' | 'amount'>,
): BudgetTransaction {
  return {
    description: 'Test',
    kind: 'expense',
    date: '2026-01-01',
    lineItemId: null,
    lineItemName: null,
    groupName: null,
    groupColor: null,
    accountId: null,
    accountName: null,
    createdBy: null,
    submitter: null,
    ...overrides,
  };
}

describe('signedTransactionAmount', () => {
  it('formats negative stored expense amounts as a single minus', () => {
    assert.equal(
      signedTransactionAmount(expense({ id: 'e1', amount: -86.4 })),
      '−$86.40',
    );
  });
});

describe('activitySummary', () => {
  it('sums spent as a positive total', () => {
    const summary = activitySummary([
      expense({ id: 'e1', amount: -86.4 }),
      expense({ id: 'e2', amount: -176.7 }),
    ]);
    assert.equal(summary.spent, 263.1);
  });
});