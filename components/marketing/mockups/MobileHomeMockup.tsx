import { DONUT_GROUPS, MockDonut, MockTabs } from './shared';

export function MobileHomeMockup({
  className = '',
  compact,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`landing-mock landing-phone ${className}`}
      aria-hidden
    >
      <div className='p-3'>
        <div className='mb-3 flex items-center justify-between text-[10px]'>
          <span className='font-semibold'>Home</span>
          <div
            className='flex items-center gap-1 rounded-md border px-1.5 py-0.5'
            style={{ borderColor: 'var(--mock-line)', color: 'var(--mock-sub)' }}
          >
            <span>‹</span>
            <span>Dec 2026</span>
            <span>›</span>
          </div>
          <span
            className='flex size-6 items-center justify-center rounded-full text-[9px] font-semibold'
            style={{ background: 'var(--mock-indigo)', color: '#fff' }}
          >
            D
          </span>
        </div>
        <div
          className='mb-3 rounded-xl border p-3'
          style={{ borderColor: 'var(--mock-line)' }}
        >
          <p className='text-[11px] font-semibold'>December 2026</p>
          <p
            className='text-[10px] font-medium'
            style={{ color: 'var(--mock-good)' }}
          >
            $420.00 left to budget
          </p>
          <div className='mt-3 grid grid-cols-3 gap-1 text-center'>
            {[
              ['Income', '$6,200.00'],
              ['Budgeted', '$5,780.00'],
              ['Spent', '$4,177.00'],
            ].map(([label, val]) => (
              <div key={label}>
                <div
                  className='text-[7px] font-medium tracking-wide uppercase'
                  style={{ color: 'var(--mock-dim)' }}
                >
                  {label}
                </div>
                <div className='text-[9px] font-semibold'>{val}</div>
              </div>
            ))}
          </div>
        </div>
        <div className='flex flex-col items-center gap-3'>
          <MockDonut label='Planned' total='$5,780' size={compact ? 140 : 168} />
          <MockTabs active='planned' compact />
          <ul className='w-full space-y-2'>
            {DONUT_GROUPS.slice(0, compact ? 4 : 6).map((g) => (
              <li
                key={g.name}
                className='flex items-center gap-2 text-[10px]'
              >
                <span
                  className='size-2 rounded-sm shrink-0'
                  style={{ background: g.color }}
                />
                <span className='flex-1' style={{ color: 'var(--mock-sub)' }}>
                  {g.name}
                </span>
                <span className='font-medium'>${g.amount.toLocaleString()}.00</span>
                <span style={{ color: 'var(--mock-dim)' }}>{g.pct}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}