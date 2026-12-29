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
import {
  buildAllocationChartModel,
  percentLabel,
  type AllocationChartGroup,
} from '@/lib/budget/allocationChart';
import type { BudgetView } from '@/lib/budget/types';
import { formatCurrency } from '@/lib/ledger/constants';

export type AllocationGroup = AllocationChartGroup;

const VIEWS: { id: BudgetView; label: string }[] = [
  { id: 'planned', label: 'Planned' },
  { id: 'spent', label: 'Spent' },
  { id: 'remaining', label: 'Remaining' },
];

function wholeDollars(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatCenterAmount(amount: number, wholeDollarsOnly: boolean) {
  if (wholeDollarsOnly) return wholeDollars(amount);
  return formatCurrency(amount);
}

/**
 * Donut plus list for planned (share of income), spent (outflows), or remaining
 * (envelope balances left to spend). Planned leaves unassigned income as grey.
 */
export function AllocationChart({
  groups,
  income,
  unassignedSpent,
  leftToBudget,
  homeLayout = false,
}: {
  groups: AllocationGroup[];
  income: number;
  unassignedSpent: number;
  leftToBudget?: number;
  homeLayout?: boolean;
}) {
  const [view, setView] = useState<BudgetView>('planned');
  const chartView = homeLayout ? 'planned' : view;

  const model = useMemo(
    () =>
      buildAllocationChartModel(
        chartView,
        groups,
        income,
        unassignedSpent,
        homeLayout && leftToBudget !== undefined
          ? { homeLeftToBudget: leftToBudget }
          : undefined,
      ),
    [chartView, groups, homeLayout, income, leftToBudget, unassignedSpent],
  );

  const { rows, slices, denominator, gap, gapLabel, center } = model;

  const chartConfig = useMemo(() => {
    const config: ChartConfig = {};
    for (const slice of slices) {
      config[slice.name] = { label: slice.name, color: slice.fill };
    }
    return config;
  }, [slices]);

  let gapRow: ReactNode = null;
  if (gapLabel && gap > 0.004) {
    gapRow = (
      <AllocationRow
        name={gapLabel}
        color='var(--bb-track)'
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
        className={`mx-auto aspect-square w-full flex-none lg:mx-0 ${
          homeLayout ? 'max-w-[300px]' : 'max-w-[250px]'
        }`}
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
                const titleY = center.hideAmount ? cy + 4 : cy - 12;
                return (
                  <text
                    x={cx}
                    y={cy}
                    textAnchor='middle'
                  >
                    <tspan
                      x={cx}
                      y={titleY}
                      className={
                        center.hideAmount
                          ? 'fill-[var(--bb-good-text)] text-[11px] font-semibold tracking-[0.08em] uppercase'
                          : 'fill-[var(--bb-dim)] text-[10.5px] tracking-[0.14em] uppercase'
                      }
                    >
                      {center.title}
                    </tspan>
                    {center.hideAmount ? null : (
                      <tspan
                        x={cx}
                        y={cy + 16}
                        className='text-[26px] font-semibold tracking-[-0.02em]'
                        fill={
                          center.over
                            ? 'var(--bb-bad-text)'
                            : center.homeAccent
                              ? 'var(--bb-good-text)'
                              : 'var(--foreground)'
                        }
                      >
                        {formatCenterAmount(center.amount, center.wholeDollars)}
                      </tspan>
                    )}
                  </text>
                );
              }}
            />
          </Pie>
        </PieChart>
      </ChartContainer>

      <div className='flex min-w-0 flex-1 flex-col gap-3'>
        {homeLayout ? null : (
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
        )}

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
          title={name}
        >
          {name}
        </span>
      </span>
      <span className='flex max-w-[52%] flex-none items-baseline justify-end gap-2 tabular-nums sm:max-w-none'>
        <span
          className='truncate'
          style={{ color: amountColor }}
          title={formatCurrency(amount)}
        >
          {formatCurrency(amount)}
        </span>
        <span className='w-11 text-right text-[13px] text-[var(--bb-sub)]'>
          ({percent})
        </span>
      </span>
    </li>
  );
}