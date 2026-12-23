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

  const spendRatio =
    projection.budgeted > 0.004
      ? Math.min(1, projection.actualSpend / projection.budgeted)
      : 0;
  let barColor = 'var(--bb-good)';
  if (projection.actualSpend > projection.budgeted) {
    barColor = 'var(--bb-bad)';
  }

  return (
    <section className='bb-card flex flex-col gap-4 px-4 py-4 sm:px-6 sm:py-5'>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div className='min-w-0'>
          <ProjectionEyebrow phase={projection.phase} />
          <div
            className='min-w-0'
            aria-live='polite'
            aria-atomic='true'
          >
            <h2 className='text-[13px] font-semibold text-[var(--bb-sub)]'>
              {headline.title}
            </h2>
            <p className='bb-display mt-1 text-[var(--bb-text)]'>{amount}</p>
          </div>
          <p className='mt-1 max-w-[46ch] text-[13px] text-[var(--bb-sub)]'>
            {headline.detail}
          </p>
        </div>
        <StatusPill
          projection={projection}
          tone={headline.tone}
        />
      </div>

      {projection.budgeted > 0.004 ? (
        <div className='flex flex-col gap-2'>
          <div
            className='h-1.5 w-full overflow-hidden rounded-full bg-[var(--bb-track)]'
            role='progressbar'
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(spendRatio * 100)}
            aria-label={`${formatCurrency(projection.actualSpend)} spent of ${formatCurrency(projection.budgeted)} planned`}
          >
            <div
              className='h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none'
              style={{ width: `${spendRatio * 100}%`, background: barColor }}
            />
          </div>
          <footer className='flex items-center justify-between gap-3 text-[12px] text-[var(--bb-sub)] tabular-nums'>
            <span>{formatCurrency(projection.actualSpend)} spent so far</span>
            <span>{formatCurrency(projection.budgeted)} planned</span>
          </footer>
        </div>
      ) : null}
    </section>
  );
}

function ProjectionEyebrow({ phase }: { phase: BudgetProjection['phase'] }) {
  let label = 'End-of-month projection';
  if (phase === 'past') label = 'Month result';
  if (phase === 'future') label = 'Planned month outlook';

  return (
    <p className='text-[10px] tracking-[0.1em] text-[var(--bb-dim)] uppercase'>
      {label}
    </p>
  );
}

function StatusPill({
  projection,
  tone,
}: {
  projection: BudgetProjection;
  tone: string;
}) {
  const noPlan =
    projection.projectedIncome <= 0.004 && projection.budgeted <= 0.004;
  if (noPlan && projection.actualSpend <= 0.004) {
    return null;
  }

  let label = 'Projected surplus';
  if (noPlan) {
    label = 'Spending without a plan';
  } else if (projection.overIncome) {
    label = 'Projected over';
  } else if (projection.zeroesOut) {
    label = 'On track';
  }

  return (
    <span
      className='inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--bb-line)] px-2.5 py-1 text-[12px] font-medium'
      style={{ color: tone }}
    >
      <span
        className='size-1.5 rounded-full'
        style={{ background: tone }}
        aria-hidden
      />
      {label}
    </span>
  );
}