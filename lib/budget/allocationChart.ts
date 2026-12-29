import { figureFor, isZeroBased, money } from '@/lib/budget/math';
import type { BudgetView } from '@/lib/budget/types';

export type AllocationChartGroup = {
  id: string;
  name: string;
  color: string;
  planned: number;
  spent: number;
};

export type AllocationChartRow = {
  id: string;
  name: string;
  color: string;
  amount: number;
  over: boolean;
  muted?: boolean;
};

export type AllocationChartSlice = {
  name: string;
  value: number;
  fill: string;
};

export type AllocationChartCenter = {
  title: string;
  amount: number;
  /** Income uses whole dollars; spent shows cents. */
  wholeDollars: boolean;
  /** Center amount is over budget (remaining view only). */
  over?: boolean;
  /** Home donut uses good-text for on-track leftover. */
  homeAccent?: boolean;
  /** Status-only center copy (e.g. zero-based month). */
  hideAmount?: boolean;
};

export type AllocationChartModel = {
  rows: AllocationChartRow[];
  slices: AllocationChartSlice[];
  denominator: number;
  gapLabel: string | null;
  gap: number;
  center: AllocationChartCenter;
};

export type BuildAllocationChartOptions = {
  /** Home artboard 14: donut center shows leftover, not income. */
  homeLeftToBudget?: number;
  /** Plan page sidebar donut: ring and center follow the selected budget view. */
  planPage?: boolean;
};

const GAP_LABEL: Record<BudgetView, string | null> = {
  planned: 'Left to budget',
  spent: null,
  remaining: null,
};

const TRACK = 'var(--bb-track)';
const SLICE_EPSILON = 0.004;

export function percentLabel(amount: number, denominator: number) {
  if (denominator <= 0 || amount <= 0) return '0%';
  const raw = (amount / denominator) * 100;
  const rounded = Math.round(raw);
  if (rounded === 0 && raw > 0) return '<1%';
  return `${rounded}%`;
}

function sumPositiveAmounts(rows: AllocationChartRow[]) {
  let total = 0;
  for (const row of rows) {
    if (row.amount > 0) total += row.amount;
  }
  return total;
}

function buildRows(
  view: BudgetView,
  groups: AllocationChartGroup[],
  unassignedSpent: number,
): AllocationChartRow[] {
  const built: AllocationChartRow[] = groups.map((group) => {
    const amount = figureFor(view, group.planned, group.spent);
    let over = false;
    if (view === 'spent') over = group.spent > group.planned;
    if (view === 'remaining') over = amount < 0;
    return {
      id: group.id,
      name: group.name,
      color: group.color,
      amount,
      over,
    };
  });

  if (view === 'spent' && unassignedSpent > SLICE_EPSILON) {
    built.push({
      id: 'unassigned',
      name: 'Unassigned',
      color: 'var(--bb-dim)',
      amount: unassignedSpent,
      over: false,
    });
  }

  return built;
}

function slicesFromRows(
  rows: AllocationChartRow[],
  gap: number,
): AllocationChartSlice[] {
  const data = rows
    .filter((row) => row.amount > SLICE_EPSILON)
    .map((row) => ({
      name: row.name,
      value: row.amount,
      fill: row.color,
    }));
  if (gap > SLICE_EPSILON) {
    data.push({ name: 'Open', value: gap, fill: TRACK });
  }
  if (data.length === 0) {
    data.push({ name: 'Open', value: 1, fill: TRACK });
  }
  return data;
}

function sumPlanned(groups: AllocationChartGroup[]) {
  let total = 0;
  for (const group of groups) total += group.planned;
  return total;
}

function sumGroupSpent(groups: AllocationChartGroup[]) {
  let total = 0;
  for (const group of groups) total += group.spent;
  return total;
}

/** Home artboard 14: donut center shows leftover or zero-based status. */
function homeDonutCenter(leftToBudget: number): AllocationChartCenter {
  const over = leftToBudget < -SLICE_EPSILON;
  if (over) {
    return {
      title: 'Over budget',
      amount: Math.abs(leftToBudget),
      wholeDollars: false,
      over: true,
    };
  }
  if (isZeroBased(leftToBudget)) {
    return {
      title: 'Every dollar has a job',
      amount: 0,
      wholeDollars: false,
      homeAccent: true,
      hideAmount: true,
    };
  }
  return {
    title: 'Left to budget',
    amount: leftToBudget,
    wholeDollars: false,
    homeAccent: true,
  };
}

/**
 * Builds donut slices, list rows, and center label for the allocation chart.
 * Planned sizes the ring to income (unassigned budget). Spent uses total outflows.
 * Remaining uses budgeted minus spent and only positive envelope balances in the ring.
 * With `homeLeftToBudget`, the planned-view center shows leftover for Home instead of income.
 */
export function buildAllocationChartModel(
  view: BudgetView,
  groups: AllocationChartGroup[],
  income: number,
  unassignedSpent: number,
  options?: BuildAllocationChartOptions,
): AllocationChartModel {
  const rows = buildRows(view, groups, unassignedSpent);

  if (view === 'spent') {
    const totalSpent = sumPositiveAmounts(rows);
    return {
      rows,
      slices: slicesFromRows(rows, 0),
      denominator: totalSpent,
      gapLabel: null,
      gap: 0,
      center: { title: 'Spent', amount: totalSpent, wholeDollars: false },
    };
  }

  if (view === 'remaining') {
    const budgeted = sumPlanned(groups);
    const totalSpent = sumGroupSpent(groups) + unassignedSpent;
    const leftToSpend = money(budgeted - totalSpent) || 0;
    const ringTotal = sumPositiveAmounts(rows);
    const centerTitle = options?.planPage ? 'Remaining' : 'Left to spend';
    let denominator = ringTotal;
    if (options?.planPage && leftToSpend < -SLICE_EPSILON) {
      denominator = Math.abs(leftToSpend);
    }

    return {
      rows,
      slices: slicesFromRows(rows, 0),
      denominator,
      gapLabel: null,
      gap: 0,
      center: {
        title: centerTitle,
        amount: leftToSpend,
        wholeDollars: false,
        over: leftToSpend < -SLICE_EPSILON,
      },
    };
  }

  const positive = sumPositiveAmounts(rows);

  if (options?.planPage) {
    const totalPlanned = sumPlanned(groups);
    return {
      rows,
      slices: slicesFromRows(rows, 0),
      denominator: totalPlanned,
      gapLabel: null,
      gap: 0,
      center: {
        title: 'Planned',
        amount: totalPlanned,
        wholeDollars: false,
      },
    };
  }

  const total = Math.max(income, positive);
  const gap = Math.max(total - positive, 0);

  const center =
    options?.homeLeftToBudget !== undefined
      ? homeDonutCenter(options.homeLeftToBudget)
      : { title: 'Income', amount: income, wholeDollars: true };

  return {
    rows,
    slices: slicesFromRows(rows, gap),
    denominator: total,
    gapLabel: GAP_LABEL[view],
    gap,
    center,
  };
}