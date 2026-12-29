'use client';

import { useMemo } from 'react';
import { Cell, Label, Pie, PieChart } from 'recharts';
import { useReducedMotion } from 'motion/react';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import {
  buildAllocationChartModel,
  percentLabel,
  type AllocationChartGroup,
} from '@/lib/budget/allocationChart';
import {
  itemAmountText,
  groupHeaderLabel,
} from '@/lib/budget/budgetViewDisplay';
import type { BudgetView } from '@/lib/budget/types';
import { formatCurrency } from '@/lib/ledger/constants';

const VIEW_TITLE: Record<BudgetView, string> = {
  planned: 'Planned',
  spent: 'Spent',
  remaining: 'Remaining',
};

function formatCenterAmount(
  center: {
    amount: number;
    wholeDollars: boolean;
    over?: boolean;
  },
  groups: AllocationChartGroup[],
  unassignedSpent: number,
) {
  if (center.over) {
    const budgeted = groups.reduce((sum, g) => sum + g.planned, 0);
    const spent =
      groups.reduce((sum, g) => sum + g.spent, 0) + unassignedSpent;
    return groupHeaderLabel('remaining', budgeted, spent, center.amount);
  }
  if (center.wholeDollars) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(center.amount);
  }
  return formatCurrency(center.amount);
}

function legendShareAmount(view: BudgetView, row: { amount: number }) {
  if (view === 'remaining' && row.amount < 0) {
    return Math.abs(row.amount);
  }
  return row.amount;
}

export function PlannedBudgetSidebar({
  view,
  groups,
  income,
  unassignedSpent,
}: {
  view: BudgetView;
  groups: AllocationChartGroup[];
  income: number;
  unassignedSpent: number;
}) {
  const reduceMotion = useReducedMotion();

  const model = useMemo(
    () =>
      buildAllocationChartModel(view, groups, income, unassignedSpent, {
        planPage: true,
      }),
    [view, groups, income, unassignedSpent],
  );

  const { rows, slices, denominator, gap, gapLabel, center } = model;
  const groupById = useMemo(() => {
    const map = new Map<string, AllocationChartGroup>();
    for (const group of groups) map.set(group.id, group);
    return map;
  }, [groups]);
  const pieDuration = reduceMotion ? 0 : 450;
  const centerClass = reduceMotion
    ? 'bb-budget-donut-center'
    : 'bb-budget-donut-center bb-budget-donut-center--animate';

  const chartConfig = useMemo(() => {
    const config: ChartConfig = {};
    for (const slice of slices) {
      config[slice.name] = { label: slice.name, color: slice.fill };
    }
    return config;
  }, [slices]);

  let centerAmountFill = 'var(--foreground)';
  if (center.over) centerAmountFill = 'var(--bb-bad-text)';
  else if (center.homeAccent) centerAmountFill = 'var(--bb-good-text)';

  return (
    <section className='bb-top-card px-5 py-5'>
      <p className='m-0 text-[17px] font-bold'>{VIEW_TITLE[view]}</p>
      <div className='flex justify-center py-3 pb-4'>
        <ChartContainer
          config={chartConfig}
          className='mx-auto aspect-square w-[220px] flex-none'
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
                      <span className='min-w-0 flex-1 truncate'>{name}</span>
                      <span className='shrink-0 font-medium whitespace-nowrap tabular-nums'>
                        {formatCurrency(Number(value))} (
                        {percentLabel(Number(value), denominator)})
                      </span>
                    </>
                  )}
                />
              }
            />
            <Pie
              key={view}
              data={slices}
              dataKey='value'
              nameKey='name'
              innerRadius='72%'
              outerRadius='98%'
              startAngle={90}
              endAngle={-270}
              stroke='var(--bb-surface)'
              strokeWidth={2}
              isAnimationActive={!reduceMotion}
              animationDuration={pieDuration}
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
                  const titleY = center.hideAmount ? cy + 4 : cy - 12;
                  return (
                    <text
                      x={cx}
                      y={cy}
                      textAnchor='middle'
                      className={centerClass}
                      key={view}
                    >
                      <tspan
                        x={cx}
                        y={titleY}
                        className='fill-[var(--bb-dim)] text-[12px]'
                      >
                        {center.title}
                      </tspan>
                      {center.hideAmount ? null : (
                        <tspan
                          x={cx}
                          y={cy + 16}
                          className='text-[27px] font-bold tracking-[-0.03em]'
                          fill={centerAmountFill}
                        >
                          {formatCenterAmount(center, groups, unassignedSpent)}
                        </tspan>
                      )}
                    </text>
                  );
                }}
              />
            </Pie>
          </PieChart>
        </ChartContainer>
      </div>
      <div className='flex flex-col'>
        {rows.map((row) => {
          const amountColor = row.over ? 'var(--bb-bad-text)' : undefined;
          const ringShare = legendShareAmount(view, row);
          let amountLabel = formatCurrency(row.amount);
          if (view === 'remaining' && row.id !== 'unassigned') {
            const group = groupById.get(row.id);
            if (group) {
              amountLabel = itemAmountText(
                'remaining',
                group.planned,
                group.spent,
              );
            }
          }
          return (
            <div
              key={row.id}
              className='flex h-9 items-center gap-2.5 border-b border-[var(--bb-line-2)] text-[14px] last:border-b-0'
            >
              <span
                className='size-2.5 flex-none rounded-full'
                style={{ background: row.color }}
              />
              <span className='min-w-0 flex-1 truncate font-semibold'>
                {row.name}
              </span>
              <span
                className='shrink-0 tabular-nums'
                style={amountColor ? { color: amountColor } : undefined}
              >
                {amountLabel}
              </span>
              <span className='w-10 shrink-0 text-right text-[13px] text-[var(--bb-dim)] tabular-nums'>
                {percentLabel(ringShare, denominator)}
              </span>
            </div>
          );
        })}
        {gapLabel && gap > 0.004 ? (
          <div className='flex h-9 items-center gap-2.5 border-b border-[var(--bb-line-2)] text-[14px] last:border-b-0'>
            <span
              className='size-2.5 flex-none rounded-full'
              style={{ background: 'var(--bb-track)' }}
            />
            <span className='min-w-0 flex-1 truncate font-semibold text-[var(--bb-sub)]'>
              {gapLabel}
            </span>
            <span className='shrink-0 tabular-nums text-[var(--bb-sub)]'>
              {formatCurrency(gap)}
            </span>
            <span className='w-10 shrink-0 text-right text-[13px] text-[var(--bb-dim)] tabular-nums'>
              {percentLabel(gap, denominator)}
            </span>
          </div>
        ) : null}
      </div>
    </section>
  );
}