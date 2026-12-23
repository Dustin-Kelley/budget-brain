import { MockSpendBar, MockTabs } from './shared';

export function MobileBudgetRemainingMockup({
  className = '',
}: {
  className?: string;
}) {
  return (
    <div
      className={`landing-mock landing-phone ${className}`}
      aria-hidden
    >
      <div className='p-3'>
        <div className='mb-2 flex items-center justify-between text-[10px]'>
          <span className='font-semibold'>Budget</span>
          <ProfileBadge />
        </div>
        <div
          className='mb-2 flex items-center justify-between gap-2 rounded-lg border p-2'
          style={{ borderColor: 'var(--mock-line)' }}
        >
          <div>
            <p className='text-[10px] font-semibold'>$420.00 left to budget</p>
          </div>
          <span
            className='rounded-full px-2 py-0.5 text-[9px] font-medium text-white'
            style={{ background: 'var(--mock-indigo)' }}
          >
            Assign
          </span>
        </div>
        <div className='mb-2 flex items-center justify-between'>
          <MockTabs active='remaining' compact />
          <span className='text-[9px]' style={{ color: 'var(--mock-sub)' }}>
            Edit
          </span>
        </div>
        <div
          className='mb-2 rounded-lg border p-2'
          style={{ borderColor: 'var(--mock-line)' }}
        >
          <p className='mb-1 text-[9px] font-semibold'>Income</p>
          {['Paycheck 1', 'Paycheck 2'].map((n) => (
            <div
              key={n}
              className='flex justify-between text-[9px] py-0.5'
              style={{ color: 'var(--mock-sub)' }}
            >
              <span>{n}</span>
              <span className='text-[var(--mock-text)]'>$3,100.00</span>
            </div>
          ))}
        </div>
        <div
          className='rounded-lg border p-2'
          style={{ borderColor: 'var(--mock-line)' }}
        >
          <div className='mb-1 flex justify-between text-[9px] font-semibold'>
            <span className='flex items-center gap-1'>
              <span className='size-1.5 rounded-sm bg-[#e87040]' />
              Food
            </span>
            <span style={{ color: 'var(--mock-sub)' }}>$338.00 remaining</span>
          </div>
          <div className='py-1 text-[9px]'>
            <div className='flex justify-between' style={{ color: 'var(--mock-sub)' }}>
              <span>Groceries</span>
              <span>$248.00</span>
            </div>
            <MockSpendBar pct={60} color='#e87040' />
          </div>
        </div>
        <div
          className='mt-2 rounded-lg border p-2'
          style={{ borderColor: 'var(--mock-line)' }}
        >
          <TransportationRemaining />
        </div>
      </div>
    </div>
  );
}

function ProfileBadge() {
  return (
    <span
      className='flex size-6 items-center justify-center rounded-full text-[9px] font-semibold'
      style={{ background: 'var(--mock-indigo)', color: '#fff' }}
    >
      D
    </span>
  );
}

function TransportationRemaining() {
  return (
    <>
      <div className='mb-1 flex justify-between text-[9px] font-semibold'>
        <span className='flex items-center gap-1'>
          <span className='size-1.5 rounded-sm bg-[#38bdf8]' />
          Transportation
        </span>
        <span style={{ color: 'var(--mock-sub)' }}>$255.00 remaining</span>
      </div>
      <div className='py-1 text-[9px]'>
        <div className='flex justify-between'>
          <span style={{ color: 'var(--mock-sub)' }}>Gas</span>
          <span style={{ color: 'var(--mock-bad)' }}>−$15.00</span>
        </div>
        <MockSpendBar pct={100} color='#38bdf8' over />
      </div>
    </>
  );
}