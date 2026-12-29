import { formatCurrency } from '@/lib/ledger/constants';
import { dueDayLabel } from '@/lib/budget/dueDay';
import { figureFor, lineSpendProgress, money } from '@/lib/budget/math';
import type { BudgetView } from '@/lib/budget/types';

function groupOverBudget(remaining: number) {
  return remaining < -0.004;
}

export function groupHeaderLabel(
  view: BudgetView,
  planned: number,
  spent: number,
  remaining: number,
) {
  if (view === 'planned') return formatCurrency(planned);
  if (view === 'spent') return `${formatCurrency(spent)} spent`;
  if (groupOverBudget(remaining)) {
    return `${formatCurrency(Math.abs(remaining))} over`;
  }
  return `${formatCurrency(remaining)} left`;
}

export function groupHeaderColor(
  view: BudgetView,
  remaining: number,
): string | undefined {
  if (!groupOverBudget(remaining)) return undefined;
  if (view === 'spent' || view === 'remaining') return 'var(--bb-bad-text)';
  return undefined;
}

export function itemSubline(
  view: BudgetView,
  planned: number,
  spent: number,
  dueDay: number | null,
  monthParam: string,
) {
  const due = dueDayLabel(dueDay, monthParam);
  if (view === 'planned') {
    if (due && spent <= 0.004) return due;
    if (spent > 0.004) return `${formatCurrency(spent)} spent`;
    if (due) return due;
    return '';
  }
  let line = `of ${formatCurrency(planned)}`;
  if (due) line = `${line} · ${due}`;
  return line;
}

export function itemAmountColor(
  view: BudgetView,
  planned: number,
  spent: number,
): string | undefined {
  const over = lineSpendProgress(planned, spent).over;
  if (view === 'planned') return undefined;
  if (over) return 'var(--bb-bad-text)';
  if (view === 'remaining') return 'var(--bb-good-text)';
  return undefined;
}

export function itemAmountText(
  view: BudgetView,
  planned: number,
  spent: number,
) {
  const value = money(figureFor(view, planned, spent));
  if (view === 'remaining' && value < -0.004) {
    return `${formatCurrency(Math.abs(value))} over`;
  }
  return formatCurrency(value);
}