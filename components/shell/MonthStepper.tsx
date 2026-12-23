'use client';

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Icon } from './Icon';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { MonthPickerGrid } from './MonthPickerGrid';
import {
  MONTH_NAMES,
  SHORT_MONTH_LABELS,
} from '@/lib/budget/month';
import { useMediaQuery } from '@/hooks/use-media-query';
import { cn } from '@/lib/utils';

const HOVER_OPEN_MS = 160;
const HOVER_CLOSE_MS = 220;

/**
 * The header month pill. Reads/writes the `month` search param that every
 * ledger query already understands ("July-2026").
 */
export function MonthStepper() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const canHover = useMediaQuery('(hover: hover) and (pointer: fine)');

  const [open, setOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => new Date().getFullYear());
  const [focusGridOnOpen, setFocusGridOnOpen] = useState(false);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverInsideRef = useRef(false);

  const selected = params.get('month');
  const now = new Date();

  let monthIndex = now.getMonth();
  let year = now.getFullYear();

  if (selected) {
    const [name, yearStr] = selected.split('-');
    const parsed = MONTH_NAMES.findIndex(
      (m) => m.toLowerCase() === name?.toLowerCase(),
    );
    const parsedYear = Number(yearStr);
    if (parsed !== -1 && Number.isFinite(parsedYear)) {
      monthIndex = parsed;
      year = parsedYear;
    }
  }

  const clearOpenTimer = () => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  };

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleOpen = () => {
    if (!canHover) return;
    clearCloseTimer();
    clearOpenTimer();
    openTimerRef.current = setTimeout(() => {
      setFocusGridOnOpen(false);
      setOpen(true);
    }, HOVER_OPEN_MS);
  };

  const scheduleClose = () => {
    if (!canHover) return;
    clearOpenTimer();
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      if (!hoverInsideRef.current) {
        setOpen(false);
      }
    }, HOVER_CLOSE_MS);
  };

  useEffect(() => {
    return () => {
      clearOpenTimer();
      clearCloseTimer();
    };
  }, []);

  useEffect(() => {
    if (open) {
      setPickerYear(year);
    }
  }, [open, year]);

  const pushMonth = (nextIndex: number, nextYear: number) => {
    const next = new URLSearchParams(window.location.search);
    next.set('month', `${MONTH_NAMES[nextIndex]}-${nextYear}`);
    router.push(`${pathname}?${next.toString()}`);
  };

  const step = (delta: number) => {
    let nextIndex = monthIndex + delta;
    let nextYear = year;
    if (nextIndex < 0) {
      nextIndex = 11;
      nextYear -= 1;
    } else if (nextIndex > 11) {
      nextIndex = 0;
      nextYear += 1;
    }
    pushMonth(nextIndex, nextYear);
  };

  const pickMonth = (index: number) => {
    pushMonth(index, pickerYear);
    setOpen(false);
  };

  const pickThisMonth = () => {
    pushMonth(now.getMonth(), now.getFullYear());
    setOpen(false);
  };

  const onOpenChange = (next: boolean) => {
    if (canHover && !next && hoverInsideRef.current) {
      return;
    }
    if (next && !canHover) {
      setFocusGridOnOpen(true);
    }
    setOpen(next);
    if (!next) {
      hoverInsideRef.current = false;
      clearOpenTimer();
      clearCloseTimer();
    }
  };

  const onLabelClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!canHover) return;
    event.preventDefault();
    if (!open) {
      setFocusGridOnOpen(false);
      setOpen(true);
    }
  };

  const onLabelKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setFocusGridOnOpen(true);
      setOpen((current) => !current);
    }
  };

  return (
    <Popover
      modal={false}
      open={open}
      onOpenChange={onOpenChange}
    >
      <span className='inline-flex h-10 max-w-full min-w-0 items-center rounded-full border border-[var(--bb-line)] bg-[var(--bb-surface)] text-[13px] whitespace-nowrap text-[var(--bb-text)] md:h-8'>
        <button
          type='button'
          onClick={() => step(-1)}
          className='inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--bb-dim)] transition-[color,transform] duration-150 ease-out hover:text-[var(--bb-text)] active:scale-95 motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--bb-text)] md:size-7'
          aria-label='Previous month'
        >
          <Icon
            name='caret-left'
            size={16}
          />
        </button>
        <PopoverTrigger asChild>
          <button
            type='button'
            className='min-w-[4.6rem] cursor-pointer rounded-md px-0.5 text-center font-medium tabular-nums transition-colors hover:text-[var(--bb-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--bb-text)] md:min-w-[7.25rem]'
            onClick={onLabelClick}
            onMouseEnter={() => {
              if (!canHover) return;
              hoverInsideRef.current = true;
              scheduleOpen();
            }}
            onMouseLeave={() => {
              if (!canHover) return;
              hoverInsideRef.current = false;
              scheduleClose();
            }}
            onKeyDown={onLabelKeyDown}
          >
            <span className='md:hidden'>
              {SHORT_MONTH_LABELS[monthIndex]} {year}
            </span>
            <span className='hidden md:inline'>
              {MONTH_NAMES[monthIndex]} {year}
            </span>
          </button>
        </PopoverTrigger>
        <button
          type='button'
          onClick={() => step(1)}
          className='inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--bb-dim)] transition-[color,transform] duration-150 ease-out hover:text-[var(--bb-text)] active:scale-95 motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--bb-text)] md:size-7'
          aria-label='Next month'
        >
          <Icon
            name='caret-right'
            size={16}
          />
        </button>
      </span>
      <PopoverContent
        align='center'
        sideOffset={8}
        className={cn(
          'w-auto border-[var(--bb-line)] bg-[var(--bb-surface)] p-3 text-[var(--bb-text)] shadow-lg',
          'data-[state=open]:animate-in data-[state=closed]:animate-out',
          'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
          'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
          'motion-reduce:animate-none motion-reduce:zoom-in-100 motion-reduce:zoom-out-100',
          'duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]',
        )}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
        }}
        onMouseEnter={() => {
          if (!canHover) return;
          hoverInsideRef.current = true;
          clearCloseTimer();
        }}
        onMouseLeave={() => {
          if (!canHover) return;
          hoverInsideRef.current = false;
          scheduleClose();
        }}
        onEscapeKeyDown={() => setOpen(false)}
      >
        <MonthPickerGrid
          open={open}
          focusOnOpen={focusGridOnOpen}
          pickerYear={pickerYear}
          onPickerYearChange={setPickerYear}
          selectedMonthIndex={monthIndex}
          selectedYear={year}
          todayMonthIndex={now.getMonth()}
          todayYear={now.getFullYear()}
          onPickMonth={pickMonth}
          onThisMonth={pickThisMonth}
        />
      </PopoverContent>
    </Popover>
  );
}