export function DebtProgress({
  percent,
  label,
}: {
  percent: number;
  label: string;
}) {
  let width = percent;
  if (width < 0) width = 0;
  if (width > 100) width = 100;

  return (
    <div>
      <div className='mb-1.5 flex items-baseline justify-between gap-3 text-[12.5px] text-[var(--bb-sub)]'>
        <span>Paid off</span>
        <span className='text-right tabular-nums'>{label}</span>
      </div>
      <div
        className='h-2 overflow-hidden rounded-full bg-[var(--bb-track)]'
        role='progressbar'
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(width)}
        aria-label='Paid off'
      >
        <div
          className='h-full bg-[var(--bb-text)]'
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}
