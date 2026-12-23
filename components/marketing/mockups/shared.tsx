export const DONUT_GROUPS = [
  { name: 'Giving', amount: 620, color: '#f5c518', pct: '10%' },
  { name: 'Housing', amount: 2100, color: '#5e6ad2', pct: '34%' },
  { name: 'Food', amount: 850, color: '#e87040', pct: '14%' },
  { name: 'Transportation', amount: 520, color: '#4cb782', pct: '8%' },
  { name: 'Fun', amount: 300, color: '#e85d9a', pct: '5%' },
  { name: 'Savings', amount: 1390, color: '#9b6bff', pct: '22%' },
] as const;

export function MockTabs({
  active,
  compact,
}: {
  active: 'planned' | 'spent' | 'remaining';
  compact?: boolean;
}) {
  const tabs = [
    { id: 'planned' as const, label: 'Planned' },
    { id: 'spent' as const, label: 'Spent' },
    { id: 'remaining' as const, label: 'Remaining' },
  ];
  return (
    <div
      className={`flex items-center gap-1 ${compact ? 'text-[9px]' : 'text-[10px]'}`}
      role='presentation'
    >
      {tabs.map((tab) => {
        const on = tab.id === active;
        return (
          <span
            key={tab.id}
            className='rounded-full px-2 py-0.5 font-medium'
            style={{
              background: on ? 'var(--mock-indigo)' : 'transparent',
              color: on ? '#fff' : 'var(--mock-sub)',
            }}
          >
            {tab.label}
          </span>
        );
      })}
    </div>
  );
}

export function MockSpendBar({
  pct,
  color,
  over,
}: {
  pct: number;
  color: string;
  over?: boolean;
}) {
  const fill = over ? 'var(--mock-bad)' : color;
  return (
    <div
      className='mt-1 h-1 w-full overflow-hidden rounded-full'
      style={{ background: 'var(--mock-track)' }}
    >
      <div
        className='h-full rounded-full'
        style={{ width: `${Math.min(pct, 100)}%`, background: fill }}
      />
    </div>
  );
}

export function MockDonut({
  label,
  total,
  size = 160,
}: {
  label: string;
  total: string;
  size?: number;
}) {
  const sum = DONUT_GROUPS.reduce((a, g) => a + g.amount, 0);
  const r = 80;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div
      className='relative flex-none'
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg viewBox='0 0 200 200' className='h-full w-full'>
        <g transform='rotate(-90 100 100)' fill='none' strokeWidth='22'>
          <circle cx='100' cy='100' r={r} stroke='var(--mock-track)' />
          {DONUT_GROUPS.map((g) => {
            const len = (g.amount / sum) * c;
            const arc = (
              <circle
                key={g.name}
                cx='100'
                cy='100'
                r={r}
                stroke={g.color}
                strokeDasharray={`${len} ${c}`}
                strokeDashoffset={-offset}
              />
            );
            offset += len;
            return arc;
          })}
        </g>
      </svg>
      <div className='absolute inset-0 flex flex-col items-center justify-center text-center'>
        <div
          className='text-[8px] font-medium tracking-[0.14em] uppercase'
          style={{ color: 'var(--mock-dim)' }}
        >
          {label}
        </div>
        <div className='text-[15px] font-semibold tracking-[-0.02em]'>
          {total}
        </div>
      </div>
    </div>
  );
}