import { parseMonthParam } from '@/lib/budget/month';
import {
  budgetTotals,
  isZeroBased,
  money,
  spentByItemId,
} from '@/lib/budget/math';
import type { BudgetGroup, BudgetIncome, BudgetTransaction } from '@/lib/budget/types';
import { formatCurrency } from '@/lib/ledger/constants';

/** Household calendar month for budget phase (past / current / future). */
export const BUDGET_CALENDAR_TIME_ZONE = 'America/Chicago';

export type MonthPhase = 'past' | 'current' | 'future';

export type BudgetProjection = {
  phase: MonthPhase;
  /** Planned income lines for the month (same basis as the budget banner). */
  projectedIncome: number;
  /** Envelope plan total. */
  budgeted: number;
  /** Expense transactions recorded for the month so far. */
  actualSpend: number;
  /** Spend expected at month end under the rules for this phase. */
  projectedSpend: number;
  /** Planned income minus projected spend — zero-based month-end room. */
  projectedSurplus: number;
  /** Budgeted minus projected spend — positive means still under the envelope plan. */
  vsBudgeted: number;
  zeroesOut: boolean;
  /** Projected spending exceeds planned income. */
  overIncome: boolean;
};

export function calendarMonthInTimeZone(
  date: Date,
  timeZone: string = BUDGET_CALENDAR_TIME_ZONE,
) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(date);
  const year = Number(parts.find((part) => part.type === 'year')?.value);
  const month = Number(parts.find((part) => part.type === 'month')?.value);
  return { year, month };
}

export function monthPhase(
  monthParam: string,
  now: Date = new Date(),
  timeZone: string = BUDGET_CALENDAR_TIME_ZONE,
): MonthPhase | null {
  const parsed = parseMonthParam(monthParam);
  if (!parsed) return null;

  const { year, month } = calendarMonthInTimeZone(now, timeZone);
  if (parsed.year < year) return 'past';
  if (parsed.year > year) return 'future';
  if (parsed.monthNumber < month) return 'past';
  if (parsed.monthNumber > month) return 'future';
  return 'current';
}

function projectedSpendCurrent(
  groups: BudgetGroup[],
  transactions: BudgetTransaction[],
  unassignedSpent: number,
) {
  const spent = spentByItemId(transactions);
  let assigned = 0;
  for (const group of groups) {
    for (const item of group.items) {
      const used = spent.get(item.id) ?? 0;
      assigned += Math.max(used, item.planned);
    }
  }
  return money(assigned + unassignedSpent);
}

export function budgetProjection(
  input: {
    monthParam: string;
    income: BudgetIncome[];
    groups: BudgetGroup[];
    transactions: BudgetTransaction[];
  },
  now: Date = new Date(),
): BudgetProjection | null {
  const phase = monthPhase(input.monthParam, now);
  if (!phase) return null;

  const totals = budgetTotals(input);
  let projectedSpend = totals.spent;

  if (phase === 'future') {
    projectedSpend = totals.budgeted;
  } else if (phase === 'current') {
    projectedSpend = projectedSpendCurrent(
      input.groups,
      input.transactions,
      totals.unassignedSpent,
    );
  }

  projectedSpend = money(projectedSpend);
  const projectedSurplus = money(totals.income - projectedSpend);
  const vsBudgeted = money(totals.budgeted - projectedSpend);

  return {
    phase,
    projectedIncome: totals.income,
    budgeted: totals.budgeted,
    actualSpend: totals.spent,
    projectedSpend,
    projectedSurplus,
    vsBudgeted,
    zeroesOut: isZeroBased(projectedSurplus),
    overIncome: projectedSurplus < -0.004,
  };
}

export function projectionHeadline(projection: BudgetProjection) {
  const noPlan = projection.projectedIncome === 0 && projection.budgeted === 0;
  if (noPlan && projection.actualSpend > 0.004) {
    return {
      title: 'Spending without a plan',
      detail: `${formatCurrency(projection.actualSpend)} recorded so far with no income or envelopes for this month. Set up Plan to compare spend against what you intended.`,
      tone: 'var(--bb-bad-text)',
      background: 'var(--bb-bad-tint)',
      border: 'var(--bb-bad)',
    };
  }
  if (noPlan) {
    return {
      title: 'Month-end outlook',
      detail:
        'Add income and a plan to see whether this month should finish at zero.',
      tone: 'var(--bb-text)',
      background: 'var(--bb-surface)',
      border: 'var(--bb-line)',
    };
  }

  if (projection.zeroesOut) {
    return {
      title: 'On track to zero out',
      detail: projectionPhaseDetail(projection),
      tone: 'var(--bb-good-text)',
      background: 'var(--bb-good-tint)',
      border: 'var(--bb-good)',
    };
  }

  if (projection.overIncome) {
    return {
      title: 'Projected over income',
      detail: projectionPhaseDetail(projection),
      tone: 'var(--bb-bad-text)',
      background: 'var(--bb-bad-tint)',
      border: 'var(--bb-bad)',
    };
  }

  return {
    title: 'Projected surplus',
    detail: projectionPhaseDetail(projection),
    tone: 'var(--bb-good-text)',
    background: 'var(--bb-good-tint)',
    border: 'var(--bb-good)',
  };
}

function projectionPhaseDetail(projection: BudgetProjection) {
  if (projection.phase === 'past') {
    return 'Final result for this month — planned income minus what you actually spent.';
  }
  if (projection.phase === 'future') {
    return 'This month has not started — outlook uses your planned income and envelopes.';
  }
  return 'Assumes each line item reaches at least its planned amount; spending already over plan stays as-is.';
}