import { Wordmark } from '@/components/ui/wordmark';
import { MockSpendBar, MockTabs } from './shared';

const NAV = [
  { label: 'Home', on: false },
  { label: 'Budget', on: true },
  { label: 'Transactions', on: false },
  { label: 'Debts', on: false },
  { label: 'Settings', on: false },
];

export function DesktopBudgetMockup({ className = '' }: { className?: string }) {
  return (
    <div
      className={`landing-mock overflow-hidden rounded-xl border border-[var(--landing-border)] bg-[var(--mock-bg)] shadow-[0_24px_64px_rgba(0,0,0,0.18)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.55)] ${className}`}
      aria-hidden
    >
      <div
        className='flex items-center gap-2 border-b px-3 py-2'
        style={{ borderColor: 'var(--mock-line)', background: 'var(--mock-side)' }}
      >
        <span className='size-2 rounded-full bg-[#ff5f57]' />
        <span className='size-2 rounded-full bg-[#febc2e]' />
        <span className='size-2 rounded-full bg-[#28c840]' />
        <div
          className='ml-2 h-5 flex-1 rounded-md'
          style={{
            background: 'color-mix(in srgb, var(--mock-bg) 60%, var(--mock-line))',
          }}
        />
      </div>
      <div className='flex min-h-[320px]'>
        <aside
          className='hidden w-[148px] shrink-0 border-r p-3 sm:block'
          style={{
            borderColor: 'var(--mock-line)',
            background: 'var(--mock-side)',
          }}
        >
          <div className='mb-4'>
            <Wordmark
              iconSize={22}
              className='text-[var(--mock-text)]'
              textClassName='text-[11px] font-semibold tracking-[-0.035em]'
            />
          </div>
          <nav className='flex flex-col gap-0.5'>
            {NAV.map((item) => (
              <div
                key={item.label}
                className='rounded-md px-2 py-1.5 text-[10px] font-medium'
                style={{
                  background: item.on ? 'var(--mock-indigo)' : 'transparent',
                  color: item.on ? '#fff' : 'var(--mock-sub)',
                }}
              >
                {item.label}
              </div>
            ))}
          </nav>
        </aside>
        <div className='min-w-0 flex-1 p-3 md:p-4'>
          <div className='mb-3 flex items-center justify-between gap-2'>
            <h3 className='text-[13px] font-semibold'>Budget</h3>
            <div
              className='flex items-center gap-1 rounded-md border px-2 py-1 text-[10px]'
              style={{ borderColor: 'var(--mock-line)', color: 'var(--mock-sub)' }}
            >
              <span>‹</span>
              <span className='font-medium text-[var(--mock-text)]'>
                December 2026
              </span>
              <span>›</span>
            </div>
          </div>
          <div
            className='mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3'
            style={{ borderColor: 'var(--mock-line)' }}
          >
            <div className='flex items-center gap-2'>
              <BudgetRing />
              <div>
                <p className='text-[12px] font-semibold'>$420.00 left to budget</p>
                <p className='text-[10px]' style={{ color: 'var(--mock-sub)' }}>
                  $5,780 of $6,200 assigned
                </p>
              </div>
            </div>
            <span
              className='rounded-full px-3 py-1 text-[10px] font-medium text-white'
              style={{ background: 'var(--mock-indigo)' }}
            >
              Assign
            </span>
          </div>
          <div className='mb-3 flex items-center justify-between gap-2'>
            <MockTabs active='planned' />
            <span
              className='text-[10px] font-medium'
              style={{ color: 'var(--mock-sub)' }}
            >
              Edit
            </span>
          </div>
          <div className='space-y-3'>
            <IncomeBlock />
            <CategoryBlock
              dot='#e87040'
              title='Food'
              total='$850.00'
              items={[
                { name: 'Groceries', amount: '$650.00', pct: 76, color: '#e87040' },
                { name: 'Restaurants', amount: '$200.00', pct: 24, color: '#e87040' },
              ]}
            />
            <CategoryBlock
              dot='#38bdf8'
              title='Transportation'
              total='$520.00'
              items={[
                { name: 'Gas', amount: '$250.00', pct: 108, color: '#38bdf8', over: true },
                {
                  name: 'Car Insurance',
                  amount: '$270.00',
                  pct: 52,
                  color: '#38bdf8',
                },
              ]}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function BudgetRing() {
  return (
    <svg width='32' height='32' viewBox='0 0 32 32' aria-hidden>
      <circle
        cx='16'
        cy='16'
        r='13'
        fill='none'
        stroke='var(--mock-track)'
        strokeWidth='3'
      />
      <circle
        cx='16'
        cy='16'
        r='13'
        fill='none'
        stroke='var(--mock-good)'
        strokeWidth='3'
        strokeDasharray='62 82'
        transform='rotate(-90 16 16)'
      />
    </svg>
  );
}

function IncomeBlock() {
  return (
    <div
      className='rounded-lg border p-2.5'
      style={{ borderColor: 'var(--mock-line)' }}
    >
      <div className='mb-2 flex justify-between text-[10px] font-semibold'>
        <span>Income</span>
        <span style={{ color: 'var(--mock-sub)' }}>$6,200.00 planned</span>
      </div>
      {['Paycheck 1', 'Paycheck 2'].map((name) => (
        <div
          key={name}
          className='flex justify-between border-t py-1.5 text-[10px] first:border-t-0'
          style={{ borderColor: 'var(--mock-line)', color: 'var(--mock-sub)' }}
        >
          <span>{name}</span>
          <span className='text-[var(--mock-text)]'>$3,100.00</span>
        </div>
      ))}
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
    amount: string;
    pct: number;
    color: string;
    over?: boolean;
  }[];
}) {
  return (
    <div
      className='rounded-lg border p-2.5'
      style={{ borderColor: 'var(--mock-line)' }}
    >
      <div className='mb-2 flex items-center gap-1.5 text-[10px] font-semibold'>
        <span
          className='size-2 rounded-sm'
          style={{ background: dot }}
        />
        <span className='flex-1'>{title}</span>
        <span>{total}</span>
      </div>
      {items.map((item) => (
        <div key={item.name} className='border-t pt-2' style={{ borderColor: 'var(--mock-line)' }}>
          <div className='flex justify-between text-[10px]'>
            <span style={{ color: 'var(--mock-sub)' }}>{item.name}</span>
            <span
              style={{
                color: item.over ? 'var(--mock-bad)' : 'var(--mock-text)',
              }}
            >
              {item.amount}
            </span>
          </div>
          <MockSpendBar pct={item.pct} color={item.color} over={item.over} />
        </div>
      ))}
    </div>
  );
}