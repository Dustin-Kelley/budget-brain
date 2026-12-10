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
};

export function MonthProjectionCard({ budget }: MonthProjectionCardProps) {
  const projection = budgetProjection(budget);
  if (!projection) return null;

  const headline = projectionHeadline(projection);
  const amount = projection.zeroesOut
    ? formatCurrency(0)
    : formatCurrency(Math.abs(projection.projectedSurplus));

  return (
    <section
      className='bb-card flex flex-col gap-4 px-4 py-4 sm:px-6 sm:py-5'
      style={{
        background: headline.background,
        borderColor: headline.border,
      }}
    >
      <div className='flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between'>
        <div className='min-w-0'>
          <ProjectionEyebrow phase={projection.phase} />
          <div
            className='min-w-0'
            aria-live='polite'
            aria-atomic='true'
          >
            <h2
              className='text-[13px] font-semibold'
              style={{ color: headline.tone }}
            >
              {headline.title}
            </h2>
            <p
              className='bb-display mt-1'
              style={{ color: headline.tone }}
            >
              {amount}
            </p>
          </div>
          <p className='mt-1 text-[13px] text-[var(--bb-sub)] lg:max-w-[52ch]'>
            {headline.detail}
          </p>
        </div>
        <ProjectionStats projection={projection} />
      </div>
    </section>
  );
}

function ProjectionEyebrow({ phase }: { phase: BudgetProjection['phase'] }) {
  let label = 'End-of-month projection';
  if (phase === 'past') label = 'Month result';
  if (phase === 'future') label = 'Planned month outlook';

  return (
    <p className='text-[11px] tracking-[0.08em] text-[var(--bb-dim)] uppercase'>
      {label}
    </p>
  );
}

function ProjectionStats({ projection }: { projection: BudgetProjection }) {
  const vsPlanTone =
    projection.vsBudgeted < -0.004
      ? 'var(--bb-bad-text)'
      : projection.vsBudgeted > 0.004
        ? 'var(--bb-good-text)'
        : undefined;

  const spentTone =
    projection.budgeted > 0.004 && projection.actualSpend > projection.budgeted
      ? 'var(--bb-bad-text)'
      : undefined;

  return (
    <dl className='grid w-full grid-cols-2 gap-2 sm:grid-cols-3 lg:max-w-[28rem] lg:grid-cols-2 lg:gap-2.5 xl:max-w-[34rem] xl:grid-cols-3'>
      <Stat
        label='Spent so far'
        value={projection.actualSpend}
        tone={spentTone}
      />
      <Stat
        label='Planned'
        value={projection.budgeted}
      />
      <Stat
        label='Projected spend'
        value={projection.projectedSpend}
      />
      <Stat
        label='Income'
        value={projection.projectedIncome}
      />
      <Stat
        label='Vs plan'
        value={projection.vsBudgeted}
        tone={vsPlanTone}
        signed
        className='col-span-2 sm:col-span-1'
      />
    </dl>
  );
}

function Stat({
  label,
  value,
  tone,
  signed = false,
  className,
}: {
  label: string;
  value: number;
  tone?: string;
  signed?: boolean;
  className?: string;
}) {
  let shown = formatCurrency(value);
  if (signed && value > 0.004) shown = `+${shown}`;

  return (
    <div
      className={`rounded-[10px] bg-[color-mix(in_srgb,var(--bb-surface)_72%,transparent)] px-2.5 py-2 ${className ?? ''}`}
    >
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