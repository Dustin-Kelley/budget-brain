import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { getDebtDetail } from '@/app/queries/getDebts';
import { Icon } from '@/components/shell/Icon';
import { formatDisplayDate } from '@/lib/debts/dates';
import { DebtProgress } from '../components/DebtProgress';
import { ScheduleTable } from '../components/ScheduleTable';

export default async function DebtDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { currentUser } = await getCurrentUser();
  if (!currentUser) redirect('/welcome');

  const { id } = await params;
  const result = await getDebtDetail(id);
  if (result.status === 'not-found') notFound();

  if (result.status === 'missing-table') {
    return (
      <p className='bb-card p-4 text-[14px] text-[var(--bb-sub)] sm:p-6'>
        Debts show up after the database update is applied.
      </p>
    );
  }

  const { detail } = result;
  const { record } = detail;

  return (
    <div className='mx-auto flex w-full max-w-2xl flex-col gap-5'>
      <div className='flex items-start justify-between gap-3'>
        <div className='min-w-0'>
          <Link
            href='/debts'
            className='mb-2 inline-flex items-center gap-1 text-[13px] text-[var(--bb-sub)] no-underline hover:no-underline'
          >
            <Icon
              name='caret-left'
              size={14}
            />
            Debts
          </Link>
          <h1 className='bb-title truncate'>{record.name}</h1>
          <p className='mt-1.5 text-[14px] text-[var(--bb-sub)]'>
            {[detail.kindLabel, record.lender, detail.aprLabel, detail.dueLabel]
              .filter(Boolean)
              .join(' · ')}
            {record.archived ? ' · Archived' : ''}
          </p>
        </div>
        <Link
          href={`/debts/${record.id}/edit`}
          className='bb-ghost shrink-0'
        >
          Edit
        </Link>
      </div>

      <section className='bb-card flex flex-col gap-4 p-4 sm:p-6'>
        <div>
          <div className='text-[12px] tracking-[0.06em] text-[var(--bb-dim)] uppercase'>
            Balance
          </div>
          <div className='mt-1 text-[32px] font-semibold tracking-[-0.03em] tabular-nums'>
            {detail.balanceLabel}
          </div>
          <div className='text-[13px] text-[var(--bb-sub)]'>
            Started at {detail.originalLabel} on {detail.anchorLabel}
          </div>
        </div>
        <DebtProgress
          percent={detail.progressPercent}
          label={detail.progressLabel}
        />
      </section>

      <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
        <PayoffCard
          title={detail.required.title}
          payment={detail.required.paymentLabel}
          payoff={detail.required.payoffLabel}
          months={detail.required.monthsLabel}
          interest={detail.required.interestLabel}
          note={detail.required.note}
        />
        {detail.planned ? (
          <PayoffCard
            title={detail.planned.title}
            payment={detail.planned.paymentLabel}
            payoff={detail.planned.payoffLabel}
            months={detail.planned.monthsLabel}
            interest={detail.planned.interestLabel}
            note={detail.planned.note}
          />
        ) : (
          <section className='rounded-2xl bg-[var(--bb-surface-2)] p-4'>
            <h2 className='text-[14px] font-semibold'>Planned payment</h2>
            <p className='mt-2 text-[13.5px] text-[var(--bb-sub)]'>
              Add a planned payment to compare payoff and interest.
            </p>
          </section>
        )}
      </div>

      {detail.savingsLine ? (
        <p className='text-[15px] font-medium'>{detail.savingsLine}</p>
      ) : null}

      <dl className='grid grid-cols-2 gap-3 text-[13.5px]'>
        <Fact
          label='First payment'
          value={
            record.startDate ? formatDisplayDate(record.startDate) : 'Not set'
          }
        />
        <Fact
          label='Contract ends'
          value={detail.contractEndLabel ?? 'Not set'}
        />
        <Fact
          label='Term'
          value={record.termMonths ? `${record.termMonths} months` : 'Not set'}
        />
        <Fact
          label='Balance date'
          value={detail.anchorLabel}
        />
      </dl>

      <section className='flex flex-col gap-2'>
        <h2 className='text-[13px] font-semibold tracking-[0.06em] text-[var(--bb-dim)] uppercase'>
          Linked budget items
        </h2>
        {detail.linkedNames.length === 0 ? (
          <p className='text-[14px] text-[var(--bb-sub)]'>
            None yet. Open a budget item and choose this debt. The link is
            copied when you roll the month forward.
          </p>
        ) : (
          <ul className='text-[14px]'>
            {detail.linkedNames.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        )}
      </section>

      <section className='flex flex-col gap-2'>
        <h2 className='text-[13px] font-semibold tracking-[0.06em] text-[var(--bb-dim)] uppercase'>
          Recent payments
        </h2>
        {detail.payments.length === 0 ? (
          <p className='text-[14px] text-[var(--bb-sub)]'>
            No linked payments yet. Assign an expense to a linked budget item.
          </p>
        ) : (
          <ul className='rounded-[12px] bg-[var(--bb-surface-2)] px-3 py-1'>
            {detail.payments.map((payment) => (
              <li
                key={payment.id}
                className='flex flex-col gap-0.5 border-b border-[var(--bb-line-2)] py-2 last:border-b-0'
              >
                <div className='flex items-baseline justify-between gap-3 text-[14px]'>
                  <span className='min-w-0 truncate'>
                    <span className='mr-2 text-[12px] text-[var(--bb-dim)]'>
                      {payment.dateLabel}
                    </span>
                    {payment.description}
                  </span>
                  <span className='font-semibold tabular-nums'>
                    {payment.amountLabel}
                  </span>
                </div>
                <div className='text-[12px] text-[var(--bb-sub)]'>
                  {payment.splitLabel}
                </div>
              </li>
            ))}
          </ul>
        )}
        {detail.paymentCount > detail.payments.length ? (
          <p className='text-[12px] text-[var(--bb-dim)]'>
            Showing the latest {detail.payments.length} of {detail.paymentCount}.
          </p>
        ) : null}
      </section>

      {record.notes ? (
        <p className='text-[14px] whitespace-pre-wrap text-[var(--bb-sub)]'>
          {record.notes}
        </p>
      ) : null}

      <ScheduleTable schedule={detail.required} />
      {detail.planned ? <ScheduleTable schedule={detail.planned} /> : null}
    </div>
  );
}

function PayoffCard({
  title,
  payment,
  payoff,
  months,
  interest,
  note,
}: {
  title: string;
  payment: string;
  payoff: string;
  months: string;
  interest: string;
  note: string | null;
}) {
  return (
    <section className='rounded-2xl bg-[var(--bb-surface-2)] p-4'>
      <h2 className='text-[13px] text-[var(--bb-dim)]'>{title}</h2>
      <div className='mt-1 text-[18px] font-semibold tabular-nums'>{payment}</div>
      <dl className='mt-3 flex flex-col gap-1 text-[13.5px]'>
        <div className='flex justify-between gap-3'>
          <dt className='text-[var(--bb-sub)]'>Payoff</dt>
          <dd className='font-medium'>{payoff}</dd>
        </div>
        <div className='flex justify-between gap-3'>
          <dt className='text-[var(--bb-sub)]'>Payments</dt>
          <dd className='tabular-nums'>{months}</dd>
        </div>
        <div className='flex justify-between gap-3'>
          <dt className='text-[var(--bb-sub)]'>Total interest</dt>
          <dd className='tabular-nums'>{interest}</dd>
        </div>
      </dl>
      {note ? <p className='mt-2 text-[12.5px] text-[var(--bb-sub)]'>{note}</p> : null}
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className='rounded-xl bg-[var(--bb-surface-2)] px-3 py-2.5'>
      <dt className='text-[11px] tracking-[0.08em] text-[var(--bb-dim)] uppercase'>
        {label}
      </dt>
      <dd className='mt-0.5 font-medium'>{value}</dd>
    </div>
  );
}
