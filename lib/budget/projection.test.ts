import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  budgetProjection,
  calendarMonthInTimeZone,
  monthPhase,
  projectionHeadline,
} from '@/lib/budget/projection';
import type { BudgetGroup, BudgetIncome, BudgetTransaction } from '@/lib/budget/types';

const jan2026 = new Date(2026, 0, 15);
const mar2026 = new Date(2026, 2, 10);

function txn(
  overrides: Partial<BudgetTransaction> & Pick<BudgetTransaction, 'id'>,
): BudgetTransaction {
  return {
    amount: 0,
    date: '2026-01-10',
    description: '',
    lineItemId: null,
    lineItemName: null,
    groupName: null,
    groupColor: null,
    accountId: null,
    accountName: null,
    kind: 'expense',
    createdBy: null,
    submitter: null,
    ...overrides,
  };
}

describe('monthPhase', () => {
  it('classifies past, current, and future months in America/Chicago', () => {
    assert.deepEqual(calendarMonthInTimeZone(jan2026), { year: 2026, month: 1 });
    assert.equal(monthPhase('December-2025', jan2026), 'past');
    assert.equal(monthPhase('January-2026', jan2026), 'current');
    assert.equal(monthPhase('March-2026', jan2026), 'future');
  });

  it('uses Chicago local date, not UTC, at month boundaries', () => {
    const feb1Chicago = new Date('2026-02-01T06:00:00.000Z');
    assert.deepEqual(calendarMonthInTimeZone(feb1Chicago), {
      year: 2026,
      month: 2,
    });
    assert.equal(monthPhase('January-2026', feb1Chicago), 'past');
    const janLastMinuteChicago = new Date('2026-02-01T05:59:00.000Z');
    assert.equal(monthPhase('January-2026', janLastMinuteChicago), 'current');
  });
});

describe('budgetProjection', () => {
  const income: BudgetIncome[] = [{ id: 'i1', name: 'Pay', amount: 3000 }];
  const groups: BudgetGroup[] = [
    {
      id: 'g1',
      name: 'Food',
      colorKey: null,
      items: [
        { id: 'l1', name: 'Groceries', planned: 500, dueDay: null, debtId: null },
        { id: 'l2', name: 'Dining', planned: 200, dueDay: null, debtId: null },
      ],
    },
  ];

  it('uses actual spend for past months', () => {
    const transactions: BudgetTransaction[] = [
      txn({ id: 't1', amount: 400, lineItemId: 'l1' }),
    ];
    const model = budgetProjection(
      {
        monthParam: 'December-2025',
        income,
        groups,
        transactions,
      },
      jan2026,
    );
    assert.ok(model);
    assert.equal(model.phase, 'past');
    assert.equal(model.actualSpend, 400);
    assert.equal(model.projectedSpend, 400);
    assert.equal(model.projectedSurplus, 2600);
    assert.equal(model.vsBudgeted, 300);
  });

  it('uses the envelope plan for future months', () => {
    const model = budgetProjection(
      {
        monthParam: 'March-2026',
        income,
        groups,
        transactions: [],
      },
      jan2026,
    );
    assert.ok(model);
    assert.equal(model.phase, 'future');
    assert.equal(model.projectedSpend, 700);
    assert.equal(model.projectedSurplus, 2300);
    assert.equal(model.vsBudgeted, 0);
  });

  it('projects current month spend as max(spent, planned) per line plus unassigned', () => {
    const transactions: BudgetTransaction[] = [
      txn({ id: 't1', amount: 100, lineItemId: 'l1' }),
      txn({ id: 't2', amount: 250, lineItemId: 'l2' }),
      txn({ id: 't3', amount: 40 }),
    ];
    const model = budgetProjection(
      {
        monthParam: 'January-2026',
        income,
        groups,
        transactions,
      },
      jan2026,
    );
    assert.ok(model);
    assert.equal(model.phase, 'current');
    assert.equal(model.actualSpend, 390);
    assert.equal(model.projectedSpend, 790);
    assert.equal(model.projectedSurplus, 2210);
    assert.equal(model.vsBudgeted, -90);
  });

  it('uses a spending-only headline when there is no plan', () => {
    const model = budgetProjection({
      monthParam: 'January-2026',
      income: [],
      groups: [],
      transactions: [txn({ id: 't1', amount: 42 })],
    }, jan2026);
    assert.ok(model);
    const headline = projectionHeadline(model);
    assert.equal(headline.title, 'Spending without a plan');
    assert.match(headline.detail, /\$42\.00/);
  });

  it('flags projected spending above income', () => {
    const transactions: BudgetTransaction[] = [
      txn({ id: 't1', amount: 3200, lineItemId: 'l1' }),
    ];
    const model = budgetProjection(
      {
        monthParam: 'January-2026',
        income,
        groups,
        transactions,
      },
      mar2026,
    );
    assert.ok(model);
    assert.equal(model.overIncome, true);
    assert.equal(model.zeroesOut, false);
  });
});