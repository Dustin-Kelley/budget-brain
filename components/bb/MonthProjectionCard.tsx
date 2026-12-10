import { formatCurrency } from '@/lib/ledger/constants';
import {
  budgetProjection,
  projectionHeadline,
  type BudgetProjection,
} from '@/lib/budget/projection';
import type { BudgetMonth } from '@/lib/budget/types';

type MonthProjectionCardProps = {
  budget: Pick<
    BudgetMonth,
    'monthParam' | 'income' | 'groups' | 'transactions'
  >;
  compact?: boolean;
};

export function MonthProjectionCard({
  budget,
  compact = false,
}: MonthProjectionCardProps) {
  const projection = budgetProjection(budget);
  if (!projection) return null;

  const headline = projectionHeadline(projection);
  const amount = projection.zeroesOut
    ? formatCurrency(0)
    : formatCurrency(Math.abs(projection.projectedSurplus));

  return (
    <section
      aria-live='polite'
      className={
        compact
          ? 'bb-card flex flex-col gap-3 px-4 py-3 sm:px-5'
          : 'bb-card flex flex-col gap-4 px-4 py-4 sm:px-6 sm:py-5'
      }
      style={{
        background: headline.background,
        borderColor: headline.border,
      }}
    >
      <div className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
        <div className='min-w-0'>
          <ProjectionEyebrow compact={compact} phase={projection.phase} />
          <h2
            className='text-[13px] font-semibold'
            style={{ color: headline.tone }}
          >
            {headline.title}
          </h2>
          <p
            className={
              compact
                ? 'bb-display mt-0.5 text-[28px]'
                : 'bb-display mt-1'
            }
            style={{ color: headline.tone }}
          >
            {amount}
          </p>
          <p className='mt-1 text-[13px] text-[var(--bb-sub)] sm:max-w-[52ch]'>
            {headline.detail}
          </p>
        </div>
        <ProjectionStats projection={projection} compact={compact} />
      </div>
    </section>
  );
}

function ProjectionEyebrow({
  compact,
  phase,
}: {
  compact: boolean;
  phase: BudgetProjection['phase'];
}) {
  let label = 'End-of-month projection';
  if (phase === 'past') label = 'Month result';
  if (phase === 'future') label = 'Planned month outlook';

  return (
    <p
      className={
        compact
          ? 'text-[11px] tracking-[0.06em] text-[var(--bb-dim)] uppercase'
          : 'text-[11px] tracking-[0.08em] text-[var(--bb-dim)] uppercase'
      }
    >
      {label}
    </p>
  );
}

function ProjectionStats({
  projection,
  compact,
}: {
  projection: BudgetProjection;
  compact: boolean;
}) {
  const gridClass = compact
    ? 'grid w-full grid-cols-2 gap-2 sm:max-w-[20rem]'
    : 'grid w-full grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3 sm:text-right';

  const vsPlanTone =
    projection.vsBudgeted < -0.004
      ? 'var(--bb-bad-text)'
      : projection.vsBudgeted > 0.004
        ? 'var(--bb-good-text)'
        : undefined;

  return (
    <dl className={gridClass}>
      <Stat label='Projected spend' value={projection.projectedSpend} />
      <Stat label='Planned' value={projection.budgeted} />
      <Stat label='Income' value={projection.projectedIncome} />
      <Stat
        label='Vs plan'
        value={projection.vsBudgeted}
        tone={vsPlanTone}
        signed
      />
    </dl>
  );
}

function Stat({
  label,
  value,
  tone,
  signed = false,
}: {
  label: string;
  value: number;
  tone?: string;
  signed?: boolean;
}) {
  let shown = formatCurrency(value);
  if (signed && value > 0.004) shown = `+${shown}`;

  return (
    <div className='rounded-[10px] bg-[color-mix(in_srgb,var(--bb-surface)_72%,transparent)] px-2.5 py-2'>
      <dt className='text-[10px] tracking-[0.06em] text-[var(--bb-dim)] uppercase'>
        {label}
      </dt>
      <dd
        className='mt-0.5 text-[14px] font-semibold tabular-nums'
        style={{ color: tone }}
      >
        {shown}
      </dd>
    </div>
  );
}