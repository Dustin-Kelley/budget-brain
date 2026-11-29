import { formatCurrency } from '@/lib/ledger/constants';
import { lineSpendProgress } from '@/lib/budget/math';
import { cn } from '@/lib/utils';

export function SpendBar({
  name,
  planned,
  spent,
  color,
  size = 'slim',
  className,
}: {
  name: string;
  planned: number;
  spent: number;
  color: string;
  size?: 'slim' | 'detail';
  className?: string;
}) {
  const progress = lineSpendProgress(planned, spent);
  let fill = color;
  if (progress.over) fill = 'var(--bb-bad)';

  let height = 'h-1.5';
  if (size === 'detail') height = 'h-3';

  return (
    <div
      role='progressbar'
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress.ariaNow}
      aria-label={spendLabel(name, planned, spent)}
      className={cn(
        'pointer-events-none w-full overflow-hidden rounded-full bg-[var(--bb-track)]',
        height,
        className,
      )}
    >
      <div
        className='h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none'
        style={{ width: `${progress.fill}%`, background: fill }}
      />
    </div>
  );
}

function spendLabel(name: string, planned: number, spent: number) {
  const progress = lineSpendProgress(planned, spent);
  const spentText = formatCurrency(spent);
  const plannedText = formatCurrency(planned);

  if (planned <= 0.004 && spent <= 0.004) {
    return `${name}, nothing planned or spent`;
  }
  if (progress.percent === null) {
    return `${name}, ${spentText} spent with nothing planned, over budget`;
  }
  if (progress.over) {
    return `${name}, ${spentText} of ${plannedText} spent, ${progress.percent} percent, over budget`;
  }
  return `${name}, ${spentText} of ${plannedText} spent, ${progress.percent} percent`;
}
