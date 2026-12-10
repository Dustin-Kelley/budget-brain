import * as React from 'react';
import { XIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

/** Shared styles for overlay dismiss controls (dialog, sheet, drawer, custom). */
export const closeButtonClassName = cn(
  'inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-foreground opacity-70 outline-none',
  'transition-[background-color,transform] duration-150 ease-out',
  'hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10',
  'active:scale-95 active:bg-black/10 dark:active:bg-white/15 motion-reduce:active:scale-100',
  'focus-visible:ring-[3px] focus-visible:ring-ring/50',
  'disabled:pointer-events-none disabled:opacity-50',
  '[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
);

function CloseButton({
  className,
  ...props
}: React.ComponentProps<'button'>) {
  return (
    <button
      type='button'
      data-slot='close-button'
      aria-label='Close'
      className={cn(closeButtonClassName, className)}
      {...props}
    >
      <XIcon />
      <span className='sr-only'>Close</span>
    </button>
  );
}

export { CloseButton };