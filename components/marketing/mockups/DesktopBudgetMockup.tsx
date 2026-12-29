import { Wordmark } from '@/components/ui/wordmark';
import { resolveCategoryColor } from '@/lib/category-colors';
import { MockSpendBar } from './shared';

const MOCK_FOOD = resolveCategoryColor('sand', 0);
const MOCK_GIVING = resolveCategoryColor('honey', 1);

const NAV = [
  { label: 'Home', on: false },
  { label: 'Budget', on: true },
  { label: 'Transactions', on: false },
  { label: 'Debts', on: false },
];

export function DesktopBudgetMockup({ className = '' }: { className?: string }) {
  return (
    <div
      className={`landing-mock overflow-hidden bg-[var(--mock-bg)] text-left ${className}`}
      aria-hidden
    >
      <div
        className='flex min-h-[56px] items-center gap-1 border-b px-7'
        style={{ borderColor: 'var(--mock-line)' }}
      >
        <Wordmark
          iconSize={30}
          className='mr-6 text-[var(--mock-text)]'
          textClassName='text-[15.5px] font-semibold tracking-[-0.035em]'
        />
        {NAV.map((item) => (
          <span
            key={item.label}
            className='rounded-full px-3.5 py-2 text-[13px] font-semibold'
            style={{
              background: item.on ? 'var(--mock-indigo)' : 'transparent',
              color: item.on ? '#fff' : 'var(--mock-sub)',
            }}
          >
            {item.label}
          </span>
        ))}
        <span className='flex-1' />
        <span
          className='flex size-[34px] items-center justify-center rounded-full text-[12px] font-semibold'
          style={{ background: 'var(--mock-surface-2, #1c1d21)', color: 'var(--mock-text)' }}
        >
          D
        </span>
      </div>
      <div className='px-7 py-4'>
        <div className='mb-3 flex items-center justify-between gap-2'>
          <h3 className='text-[30px] font-bold tracking-[-0.02em]'>Budget</h3>
          <div
            className='flex items-center gap-1 text-[12px]'
            style={{ color: 'var(--mock-sub)' }}
          >
            <span className='rounded-full border px-3 py-1.5 font-semibold text-[var(--mock-text)]' style={{ borderColor: 'var(--mock-line)' }}>
              December 2026
            </span>
          </div>
        </div>
        <div
          className='mb-4 flex flex-wrap items-center justify-between gap-3 rounded-full px-6 py-3'
          style={{ background: 'color-mix(in srgb, var(--mock-good) 16%, transparent)', color: 'var(--mock-good)' }}
        >
          <p className='text-[18px] font-bold'>$420.00 left to budget</p>
          <span
            className='rounded-full px-6 py-2.5 text-[14px] font-bold text-white'
            style={{ background: 'var(--mock-indigo)' }}
          >
            Assign
          </span>
        </div>
        <div className='grid gap-3 md:grid-cols-2'>
          <CategoryBlock
            dot={MOCK_FOOD}
            title='Food'
            total='$338 left'
            items={[
              {
                name: 'Groceries',
                sub: '$402 spent of $650',
                amount: '$248',
                pct: 62,
                color: MOCK_FOOD,
              },
            ]}
          />
          <CategoryBlock
            dot={MOCK_GIVING}
            title='Giving'
            total='$620'
            items={[
              {
                name: 'Church',
                sub: '$620 given',
                amount: '$0',
                pct: 100,
                color: MOCK_GIVING,
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

function CategoryBlock({
  dot,
  title,
  total,
  items,
}: {
  dot: string;
  title: string;
  total: string;
  items: {
    name: string;
    sub: string;
    amount: string;
    pct: number;
    color: string;
  }[];
}) {
  return (
    <div
      className='rounded-[24px] border px-4 py-2.5'
      style={{ borderColor: 'var(--mock-line)', background: 'var(--mock-surface, #141518)' }}
    >
      <div className='flex min-h-10 items-center gap-2 text-[14px] font-bold'>
        <span className='size-2.5 rounded-full' style={{ background: dot }} />
        <span className='flex-1'>{title}</span>
        <span className='font-semibold text-[var(--mock-sub)]'>{total}</span>
      </div>
      {items.map((item) => (
        <div key={item.name} className='border-t py-3' style={{ borderColor: 'var(--mock-line)' }}>
          <div className='mb-2 flex items-baseline gap-2 text-[12px]'>
            <span className='font-semibold text-[var(--mock-text)]'>{item.name}</span>
            <span className='flex-1 text-[var(--mock-sub)]'>{item.sub}</span>
            <span className='font-bold'>{item.amount}</span>
          </div>
          <MockSpendBar pct={item.pct} color={item.color} />
        </div>
      ))}
    </div>
  );
}