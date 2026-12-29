import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { getDebtCards } from '@/app/queries/getDebts';
import type { DebtCardView } from '@/lib/debts/present';
import { Icon } from '@/components/shell/Icon';
import { AppPageHeader } from '@/components/shell/AppPageHeader';
import { DebtProgress } from './components/DebtProgress';

export default async function DebtsPage({
  searchParams,
}: {
  searchParams: Promise<{ archived?: string }>;
}) {
  const { currentUser } = await getCurrentUser();
  if (!currentUser) redirect('/welcome');

  const params = await searchParams;
  const showArchived = params.archived === '1';
  const result = await getDebtCards();

  return (
    <div className='flex flex-col gap-5'>
      <AppPageHeader
        title='Debts'
        showMonth={false}
        trailing={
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
        }
      />

      {!result.ready ? (
        <p className='bb-card p-4 text-[14px] text-[var(--bb-sub)] sm:p-6'>
          Debts show up after the database update is applied.
        </p>
      ) : null}

      {result.ready && result.cards.length === 0 ? (
        <p className='bb-card p-4 text-[14px] text-[var(--bb-sub)] sm:p-6'>
          No debts yet. Add a car loan, card, or mortgage to see when it pays
          off.
        </p>
      ) : null}

      {result.ready && result.cards.length > 0 ? (
        <DebtList
          cards={result.cards}
          showArchived={showArchived}
        />
      ) : null}
    </div>
  );
}

function DebtList({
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
      {archivedCount > 0 ? (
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
      ) : null}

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
