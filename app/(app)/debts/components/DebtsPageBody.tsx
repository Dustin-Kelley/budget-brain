'use client';

import Link from 'next/link';
import { useNavMode } from '@/components/shell/AppFrame';
import { AppPageHeader } from '@/components/shell/AppPageHeader';
import { Icon } from '@/components/shell/Icon';
import { formatCurrency } from '@/lib/ledger/constants';
import type { DebtCardView } from '@/lib/debts/present';
import { DebtProgress } from './DebtProgress';
import {
  EmptyStatePanel,
  emptyStateButtonClass,
} from '@/components/bb/EmptyStatePanel';

export function DebtsPageBody({
  ready,
  cards,
  showArchived,
}: {
  ready: boolean;
  cards: DebtCardView[];
  showArchived: boolean;
}) {
  const { mode } = useNavMode();
  const topBar = mode === 'top';
  const archivedCount = cards.filter((card) => card.archived).length;
  const visible = cards.filter((card) => showArchived || !card.archived);

  let totalOwed = 0;
  let monthlyPayments = 0;
  for (const card of visible) {
    totalOwed += card.balanceAmount;
    monthlyPayments += card.monthlyPayment;
  }

  return (
    <div className='flex flex-col gap-5'>
      <AppPageHeader
        title='Debt'
        showMonth={topBar}
        trailing={
          topBar ? null : (
            <>
              <Link
                href='/debts/new'
                className='bb-add-debt-plus sm:hidden'
                aria-label='Add a debt'
              >
                <Icon
                  name='plus'
                  size={22}
                />
              </Link>
              <Link
                href='/debts/new'
                className='bb-solid hidden sm:inline-flex'
              >
                <Icon
                  name='plus'
                  size={15}
                />
                Add a debt
              </Link>
            </>
          )
        }
      />

      {!ready ? (
        <p className='bb-card p-4 text-[14px] text-[var(--bb-sub)] sm:p-6'>
          Debts show up after the database update is applied.
        </p>
      ) : null}

      {ready && cards.length === 0 ? (
        <EmptyStatePanel
          testId='empty-state-debts'
          topBar={topBar}
          iconTone='success'
          title="You're debt free!"
          body='Nothing owed. Enjoy it.'
          icon={
            <Icon
              name='check-circle'
              size={36}
              strokeWidth={1.9}
            />
          }
          actions={
            <Link
              href='/debts/new'
              className={emptyStateButtonClass(false)}
            >
              Add a debt
            </Link>
          }
        />
      ) : null}

      {ready && cards.length > 0 && topBar ? (
        <div className='flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-start'>
          <div className='flex min-w-0 flex-[2_1_440px] flex-col gap-4'>
            <ArchivedLinks
              showArchived={showArchived}
              archivedCount={archivedCount}
            />
            {visible.length === 0 ? (
              <p className='text-[14px] text-[var(--bb-sub)]'>
                Active debts are hidden because every one is archived.
              </p>
            ) : (
              visible.map((card) => (
                <TopBarDebtCard
                  key={card.id}
                  card={card}
                />
              ))
            )}
          </div>
          <aside className='flex min-w-0 flex-[1_1_300px] flex-col gap-4'>
            <section className='bb-top-card px-5 py-4'>
              <div className='text-[13px] text-[var(--bb-dim)]'>Total owed</div>
              <div className='text-[26px] font-bold tracking-[-0.03em] tabular-nums'>
                {formatCurrency(totalOwed)}
              </div>
            </section>
            <section className='bb-top-card px-5 py-4'>
              <div className='text-[13px] text-[var(--bb-dim)]'>
                Monthly payments
              </div>
              <div className='text-[26px] font-bold tracking-[-0.03em] tabular-nums'>
                {formatCurrency(monthlyPayments)}
              </div>
            </section>
            <Link
              href='/debts/new'
              className='bb-solid flex h-[52px] w-full items-center justify-center rounded-full text-[15px] font-bold no-underline hover:no-underline'
            >
              Add a debt
            </Link>
          </aside>
        </div>
      ) : null}

      {ready && cards.length > 0 && !topBar ? (
        <LegacyDebtList
          cards={cards}
          showArchived={showArchived}
        />
      ) : null}
    </div>
  );
}

function TopBarDebtCard({ card }: { card: DebtCardView }) {
  let width = card.progressPercent;
  if (width < 0) width = 0;
  if (width > 100) width = 100;

  return (
    <Link
      href={`/debts/${card.id}`}
      prefetch={false}
      className='bb-top-card block px-5 py-5 no-underline hover:no-underline'
    >
      <div className='mb-3.5 flex items-center gap-5'>
        <div className='min-w-0 flex-1'>
          <div className='text-lg font-bold'>{card.name}</div>
          <div className='text-[13px] text-[var(--bb-dim)]'>
            {card.subtitleLine}
            {card.archived ? ' · Archived' : ''}
          </div>
        </div>
        <div className='text-2xl font-bold tracking-[-0.03em] tabular-nums'>
          {card.balanceLabel}
        </div>
      </div>
      <div
        className='h-2 overflow-hidden rounded-full bg-[var(--bb-track)]'
        role='progressbar'
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(width)}
        aria-label={`${card.name} paid off`}
      >
        <div
          className='h-full rounded-full bg-[var(--bb-good)]'
          style={{ width: `${width}%` }}
        />
      </div>
    </Link>
  );
}

function ArchivedLinks({
  showArchived,
  archivedCount,
}: {
  showArchived: boolean;
  archivedCount: number;
}) {
  if (archivedCount === 0) return null;
  return (
    <div className='flex justify-end'>
      {showArchived ? (
        <Link
          href='/debts'
          className='text-[13px] text-[var(--bb-sub)]'
        >
          Hide archived
        </Link>
      ) : (
        <Link
          href='/debts?archived=1'
          className='text-[13px] text-[var(--bb-sub)]'
        >
          Show archived ({archivedCount})
        </Link>
      )}
    </div>
  );
}

function LegacyDebtList({
  cards,
  showArchived,
}: {
  cards: DebtCardView[];
  showArchived: boolean;
}) {
  const archivedCount = cards.filter((card) => card.archived).length;
  const visible = cards.filter((card) => showArchived || !card.archived);

  return (
    <div className='flex flex-col gap-4'>
      <ArchivedLinks
        showArchived={showArchived}
        archivedCount={archivedCount}
      />
      {visible.length === 0 ? (
        <p className='text-[14px] text-[var(--bb-sub)]'>
          Active debts are hidden because every one is archived.
        </p>
      ) : (
        <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
          {visible.map((card) => (
            <Link
              key={card.id}
              href={`/debts/${card.id}`}
              prefetch={false}
              className='bb-card flex flex-col gap-4 p-4 no-underline transition-[border-color,box-shadow] duration-150 hover:border-[color-mix(in_srgb,var(--bb-accent)_35%,var(--bb-line))] hover:no-underline sm:p-6'
            >
              <div className='flex items-start gap-3'>
                <span className='flex size-11 flex-none items-center justify-center rounded-xl bg-[var(--bb-surface-2)]'>
                  <Icon
                    name='credit-card'
                    size={22}
                  />
                </span>
                <div className='min-w-0 flex-1'>
                  <div
                    className='truncate text-[16px] font-semibold'
                    title={card.name}
                  >
                    {card.name}
                  </div>
                  <div
                    className='truncate text-[12.5px] text-[var(--bb-dim)]'
                    title={card.meta}
                  >
                    {card.meta}
                    {card.archived ? ' · Archived' : ''}
                  </div>
                  <div
                    className='mt-1 truncate text-[22px] font-semibold tracking-[-0.03em] tabular-nums sm:hidden'
                    title={card.balanceLabel}
                  >
                    {card.balanceLabel}
                  </div>
                </div>
                <div
                  className='hidden max-w-[42%] truncate text-[22px] font-semibold tracking-[-0.03em] tabular-nums sm:block'
                  title={card.balanceLabel}
                >
                  {card.balanceLabel}
                </div>
              </div>
              <DebtProgress
                percent={card.progressPercent}
                label={card.progressLabel}
              />
              <div className='flex flex-col gap-1 text-[13.5px]'>
                <div>{card.requiredLine}</div>
                {card.plannedLine ? (
                  <div className='text-[var(--bb-sub)]'>{card.plannedLine}</div>
                ) : null}
                {card.savingsLine ? (
                  <div className='font-medium text-[var(--bb-good-text)]'>
                    {card.savingsLine}
                  </div>
                ) : null}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}