'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { Cell, Label, Pie, PieChart } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { figureFor } from '@/lib/budget/math';
import type { BudgetView } from '@/lib/budget/types';
import { formatCurrency } from '@/lib/ledger/constants';

export type AllocationGroup = {
  id: string;
  name: string;
  color: string;
  planned: number;
  spent: number;
};

const VIEWS: { id: BudgetView; label: string }[] = [
  { id: 'planned', label: 'Planned' },
  { id: 'spent', label: 'Spent' },
  { id: 'remaining', label: 'Remaining' },
];

const GAP_LABEL: Record<BudgetView, string | null> = {
  planned: 'Left to budget',
  spent: 'Unspent',
  remaining: null,
};

const TRACK = 'var(--bb-track)';

type Row = {
  id: string;
  name: string;
  color: string;
  amount: number;
  /** Spent past the plan, or a negative remaining. Shown in red. */
  over: boolean;
  muted?: boolean;
};

function wholeDollars(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

function percentLabel(amount: number, denominator: number) {
  if (denominator <= 0) return '0%';
  const raw = (amount / denominator) * 100;
  const rounded = Math.round(raw);
  if (rounded === 0 && raw > 0) return '<1%';
  return `${rounded}%`;
}

/**
 * Donut plus list showing how much of income each group gets. The ring is the
 * whole income, so every slice reads as a share of it and anything not yet
 * assigned shows as the grey remainder.
 */
export function AllocationChart({
  groups,
  income,
  unassignedSpent,
}: {
  groups: AllocationGroup[];
  income: number;
  unassignedSpent: number;
}) {
  const [view, setView] = useState<BudgetView>('planned');

  const { rows, denominator, gap } = useMemo(() => {
    const built: Row[] = groups.map((group) => {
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

    if (view === 'spent' && unassignedSpent > 0) {
      built.push({
        id: 'unassigned',
        name: 'Unassigned',
        color: 'var(--bb-dim)',
        amount: unassignedSpent,
        over: false,
      });
    }

    let positive = 0;
    for (const row of built) positive += Math.max(row.amount, 0);

    const total = Math.max(income, positive);
    return {
      rows: built,
      denominator: total,
      gap: Math.max(total - positive, 0),
    };
  }, [groups, income, unassignedSpent, view]);

  const slices = useMemo(() => {
    const data = rows
      .filter((row) => row.amount > 0)
      .map((row) => ({
        name: row.name,
        value: row.amount,
        fill: row.color,
      }));
    if (gap > 0.004) data.push({ name: 'Open', value: gap, fill: TRACK });
    if (data.length === 0) data.push({ name: 'Open', value: 1, fill: TRACK });
    return data;
  }, [rows, gap]);

  const chartConfig = useMemo(() => {
    const config: ChartConfig = {};
    for (const slice of slices) {
      config[slice.name] = { label: slice.name, color: slice.fill };
    }
    return config;
  }, [slices]);

  const gapLabel = GAP_LABEL[view];
  let gapRow: ReactNode = null;
  if (gapLabel && gap > 0.004) {
    gapRow = (
      <AllocationRow
        name={gapLabel}
        color={TRACK}
        amount={gap}
        over={false}
        percent={percentLabel(gap, denominator)}
        muted
      />
    );
  }

  return (
    <div className='flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-10'>
      <ChartContainer
        config={chartConfig}
        className='mx-auto aspect-square w-full max-w-[250px] flex-none lg:mx-0'
      >
        <PieChart>
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                hideLabel
                formatter={(value, name, item) => (
                  <>
                    <span
                      className='size-2.5 flex-none rounded-[2px]'
                      style={{ background: item.payload.fill }}
                    />
                    <span className='flex-1'>{name}</span>
                    <span className='font-medium tabular-nums'>
                      {formatCurrency(Number(value))} (
                      {percentLabel(Number(value), denominator)})
                    </span>
                  </>
                )}
              />
            }
          />
          <Pie
            data={slices}
            dataKey='value'
            nameKey='name'
            innerRadius='72%'
            outerRadius='98%'
            startAngle={90}
            endAngle={-270}
            stroke='var(--bb-surface)'
            strokeWidth={2}
            animationDuration={450}
          >
            {slices.map((slice) => (
              <Cell
                key={slice.name}
                fill={slice.fill}
              />
            ))}
            <Label
              content={({ viewBox }) => {
                if (!viewBox || !('cx' in viewBox) || !('cy' in viewBox)) {
                  return null;
                }
                const { cx = 0, cy = 0 } = viewBox;
                return (
                  <text
                    x={cx}
                    y={cy}
                    textAnchor='middle'
                  >
                    <tspan
                      x={cx}
                      y={cy - 12}
                      className='fill-[var(--bb-dim)] text-[10.5px] tracking-[0.14em] uppercase'
                    >
                      Income
                    </tspan>
                    <tspan
                      x={cx}
                      y={cy + 16}
                      className='fill-foreground text-[26px] font-semibold tracking-[-0.02em]'
                    >
                      {wholeDollars(income)}
                    </tspan>
                  </text>
                );
              }}
            />
          </Pie>
        </PieChart>
      </ChartContainer>

      <div className='flex min-w-0 flex-1 flex-col gap-3'>
        <Tabs
          value={view}
          onValueChange={(value) => {
            const next = VIEWS.find((option) => option.id === value);
            if (next) setView(next.id);
          }}
        >
          <TabsList
            aria-label='Allocation view'
            className='w-full'
          >
            {VIEWS.map((option) => (
              <TabsTrigger
                key={option.id}
                value={option.id}
              >
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <ul className='flex flex-col'>
          {rows.map((row) => (
            <AllocationRow
              key={row.id}
              name={row.name}
              color={row.color}
              amount={row.amount}
              over={row.over}
              percent={percentLabel(row.amount, denominator)}
            />
          ))}
          {gapRow}
        </ul>
      </div>
    </div>
  );
}

function AllocationRow({
  name,
  color,
  amount,
  over,
  percent,
  muted = false,
}: {
  name: string;
  color: string;
  amount: number;
  over: boolean;
  percent: string;
  muted?: boolean;
}) {
  let amountColor = 'var(--bb-text)';
  if (muted) amountColor = 'var(--bb-sub)';
  if (over) amountColor = 'var(--bb-bad-text)';

  let nameColor = 'var(--bb-text)';
  if (muted) nameColor = 'var(--bb-sub)';

  return (
    <li className='flex items-center justify-between gap-3 border-b border-[var(--bb-line-2)] py-3 text-[14px] last:border-b-0'>
      <span className='flex min-w-0 items-center gap-2.5'>
        <span
          className='size-2.5 flex-none rounded-full'
          style={{ background: color }}
        />
        <span
          className='truncate font-semibold'
          style={{ color: nameColor }}
        >
          {name}
        </span>
      </span>
      <span className='flex flex-none items-baseline gap-2 tabular-nums'>
        <span style={{ color: amountColor }}>{formatCurrency(amount)}</span>
        <span className='w-11 text-right text-[13px] text-[var(--bb-sub)]'>
          ({percent})
        </span>
      </span>
    </li>
  );
}
