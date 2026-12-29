'use client';

import { useMemo } from 'react';
import { Cell, Label, Pie, PieChart } from 'recharts';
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
import { formatCurrency } from '@/lib/ledger/constants';

export function PlannedBudgetSidebar({
  groups,
  income,
  leftToBudget,
}: {
  groups: AllocationChartGroup[];
  income: number;
  leftToBudget: number;
}) {
  const model = useMemo(
    () =>
      buildAllocationChartModel('planned', groups, income, 0, {
        homeLeftToBudget: leftToBudget,
      }),
    [groups, income, leftToBudget],
  );

  const { rows, slices, denominator, gap, gapLabel, center } = model;

  const chartConfig = useMemo(() => {
    const config: ChartConfig = {};
    for (const slice of slices) {
      config[slice.name] = { label: slice.name, color: slice.fill };
    }
    return config;
  }, [slices]);

  return (
    <section className='bb-top-card px-5 py-5'>
      <p className='m-0 text-[17px] font-bold'>Planned</p>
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
                        className='fill-[var(--bb-dim)] text-[12px]'
                      >
                        {center.title}
                      </tspan>
                      <tspan
                        x={cx}
                        y={cy + 16}
                        className='fill-[var(--foreground)] text-[27px] font-bold tracking-[-0.03em]'
                      >
                        {formatCurrency(center.amount)}
                      </tspan>
                    </text>
                  );
                }}
              />
            </Pie>
          </PieChart>
        </ChartContainer>
      </div>
      <div className='flex flex-col'>
        {rows.map((row) => (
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
            <span className='shrink-0 tabular-nums'>
              {formatCurrency(row.amount)}
            </span>
            <span className='w-10 shrink-0 text-right text-[13px] text-[var(--bb-dim)] tabular-nums'>
              {percentLabel(row.amount, denominator)}
            </span>
          </div>
        ))}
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