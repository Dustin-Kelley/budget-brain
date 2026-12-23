'use client';

import { useId, useState } from 'react';
import { Check } from 'lucide-react';
import {
  CATEGORY_COLORS,
  categoryColorByKey,
  type CategoryColorKey,
} from '@/lib/category-colors';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

export function CategoryDot({
  color,
  className = 'size-2.5',
}: {
  color: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`inline-block flex-none rounded-full ${className}`}
      style={{ background: color }}
    />
  );
}

export function CategoryColorPicker({
  name,
  color,
  colorKey,
  onPick,
}: {
  name: string;
  color: string;
  colorKey: CategoryColorKey;
  onPick: (key: CategoryColorKey) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const labelId = useId();
  const current = categoryColorByKey(colorKey);

  async function pick(key: CategoryColorKey) {
    if (key === colorKey) {
      setOpen(false);
      return;
    }
    setPending(true);
    const saved = await onPick(key);
    setPending(false);
    if (saved) setOpen(false);
  }

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
    >
      <PopoverTrigger asChild>
        <button
          type='button'
          className='inline-flex size-11 flex-none items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--bb-text)] md:size-8'
          aria-label={`Color for ${name}, ${current.name}`}
          disabled={pending}
        >
          <CategoryDot color={color} />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align='start'
        className='w-[17.5rem] rounded-card border border-border-card p-3 shadow-card'
      >
        <p
          id={labelId}
          className='mb-2 text-[12px] font-semibold'
        >
          Category color
        </p>
        <div
          role='group'
          aria-labelledby={labelId}
          className='grid grid-cols-4 gap-1'
        >
          {CATEGORY_COLORS.map((swatch) => {
            const selected = swatch.key === colorKey;
            let ring: string | undefined;
            if (selected) {
              ring = '0 0 0 2px var(--bb-surface), 0 0 0 3.5px var(--bb-text)';
            }
            return (
              <button
                key={swatch.key}
                type='button'
                aria-label={swatch.name}
                aria-pressed={selected}
                disabled={pending}
                onClick={() => {
                  void pick(swatch.key);
                }}
                className='flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1 outline-none focus-visible:ring-2 focus-visible:ring-[var(--bb-text)]'
              >
                <span className='relative grid size-6 place-items-center'>
                  <span
                    className='size-6 rounded-full'
                    style={{
                      background: `var(${swatch.cssVar})`,
                      boxShadow: ring,
                    }}
                  />
                  {selected ? (
                    <>
                      <Check
                        aria-hidden
                        strokeWidth={5}
                        className='absolute size-4 text-[var(--bb-surface)]'
                      />
                      <Check
                        aria-hidden
                        strokeWidth={2.75}
                        className='absolute size-3.5 text-[var(--bb-text)]'
                      />
                    </>
                  ) : null}
                </span>
                <span className='text-center text-[10px] leading-none text-[var(--bb-sub)]'>
                  {swatch.name}
                </span>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
