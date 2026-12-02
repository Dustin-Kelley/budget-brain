import type { ScheduleView } from '@/lib/debts/present';

export function ScheduleTable({ schedule }: { schedule: ScheduleView }) {
  if (schedule.rows.length === 0) return null;

  return (
    <details className='rounded-2xl border border-[var(--bb-line)] bg-[var(--bb-surface)]'>
      <summary className='cursor-pointer list-none px-4 py-3 text-[14px] font-semibold [&::-webkit-details-marker]:hidden'>
        <span className='flex items-center justify-between gap-3'>
          <span>{schedule.title} table</span>
          <span className='text-[12px] font-normal text-[var(--bb-dim)]'>
            {schedule.rows.length} rows
          </span>
        </span>
      </summary>
      <div className='max-h-80 overflow-auto border-t border-[var(--bb-line)]'>
        <table className='w-full min-w-[520px] text-left text-[12.5px]'>
          <thead className='sticky top-0 bg-[var(--bb-surface-2)] text-[11px] tracking-[0.06em] text-[var(--bb-dim)] uppercase'>
            <tr>
              <th className='px-3 py-2 font-medium'>#</th>
              <th className='px-3 py-2 font-medium'>Date</th>
              <th className='px-3 py-2 font-medium'>Payment</th>
              <th className='px-3 py-2 font-medium'>Interest</th>
              <th className='px-3 py-2 font-medium'>Principal</th>
              <th className='px-3 py-2 font-medium'>Balance</th>
            </tr>
          </thead>
          <tbody>
            {schedule.rows.map((row) => (
              <tr
                key={row.paymentNumber}
                className='border-t border-[var(--bb-line-2)]'
              >
                <td className='px-3 py-1.5 tabular-nums text-[var(--bb-dim)]'>
                  {row.paymentNumber}
                </td>
                <td className='px-3 py-1.5 whitespace-nowrap'>{row.dateLabel}</td>
                <td className='px-3 py-1.5 tabular-nums'>{row.paymentLabel}</td>
                <td className='px-3 py-1.5 tabular-nums'>{row.interestLabel}</td>
                <td className='px-3 py-1.5 tabular-nums'>{row.principalLabel}</td>
                <td className='px-3 py-1.5 tabular-nums'>{row.balanceLabel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
