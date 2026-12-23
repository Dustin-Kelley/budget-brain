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
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { MonthPickerGrid } from './MonthPickerGrid';
import {
  MONTH_NAMES,
  SHORT_MONTH_LABELS,
} from '@/lib/budget/month';
import { useMediaQuery } from '@/hooks/use-media-query';
import { cn } from '@/lib/utils';

const HOVER_OPEN_MS = 160;
const HOVER_CLOSE_MS = 220;

function MonthPillLabel({
  monthIndex,
  year,
}: {
  monthIndex: number;
  year: number;
}) {
  return (
    <>
      <span className='md:hidden'>
        {SHORT_MONTH_LABELS[monthIndex]} {year}
      </span>
      <span className='hidden md:inline'>
        {MONTH_NAMES[monthIndex]} {year}
      </span>
    </>
  );
}

/**
 * The header month pill. Reads/writes the `month` search param that every
 * ledger query already understands ("July-2026").
 */
export function MonthStepper() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const canHover = useMediaQuery('(hover: hover) and (pointer: fine)');
  const isDesktop = useMediaQuery('(min-width: 768px)');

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
    if (!canHover || !isDesktop) return;
    clearCloseTimer();
    clearOpenTimer();
    openTimerRef.current = setTimeout(() => {
      setFocusGridOnOpen(false);
      setOpen(true);
    }, HOVER_OPEN_MS);
  };

  const scheduleClose = () => {
    if (!canHover || !isDesktop) return;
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
    if (isDesktop && canHover && !next && hoverInsideRef.current) {
      return;
    }
    if (next && !isDesktop) {
      setFocusGridOnOpen(true);
    }
    if (next && isDesktop && !canHover) {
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
    if (isDesktop && canHover) {
      event.preventDefault();
      if (!open) {
        setFocusGridOnOpen(false);
        setOpen(true);
      }
      return;
    }
    if (!isDesktop) {
      setFocusGridOnOpen(true);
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

  const picker = (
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
  );

  const menuSurfaceProps = {
    onMouseEnter: () => {
      if (!canHover || !isDesktop) return;
      hoverInsideRef.current = true;
      clearCloseTimer();
    },
    onMouseLeave: () => {
      if (!canHover || !isDesktop) return;
      hoverInsideRef.current = false;
      scheduleClose();
    },
  };

  return (
    <div className='bb-month-picker relative'>
      {isDesktop ? (
        <Popover
          modal={false}
          open={open}
          onOpenChange={onOpenChange}
        >
          <PopoverTrigger asChild>
            <button
              type='button'
              className='bb-month-pill'
              aria-haspopup='dialog'
              aria-expanded={open}
              aria-label={`Budget month, ${MONTH_NAMES[monthIndex]} ${year}`}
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
              <MonthPillLabel
                monthIndex={monthIndex}
                year={year}
              />
              <Icon
                name='caret-down'
                size={12}
                className='bb-month-pill-chevron'
                aria-hidden
              />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align='end'
            sideOffset={8}
            className={cn(
              'z-50 w-[272px] max-w-[calc(100vw-2rem)]',
              'border-0 bg-transparent p-0 shadow-none',
              'data-[state=open]:animate-in data-[state=closed]:animate-out',
              'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
              'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
              'motion-reduce:animate-none motion-reduce:zoom-in-100 motion-reduce:zoom-out-100',
              'duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]',
            )}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
            }}
            onEscapeKeyDown={() => setOpen(false)}
            {...menuSurfaceProps}
          >
            <div className='bb-month-menu'>{picker}</div>
          </PopoverContent>
        </Popover>
      ) : (
        <>
          <button
            type='button'
            className='bb-month-pill'
            aria-haspopup='dialog'
            aria-expanded={open}
            aria-label={`Budget month, ${SHORT_MONTH_LABELS[monthIndex]} ${year}`}
            onClick={onLabelClick}
            onKeyDown={onLabelKeyDown}
          >
            <MonthPillLabel
              monthIndex={monthIndex}
              year={year}
            />
            <Icon
              name='caret-down'
              size={12}
              className={cn('bb-month-pill-chevron', open && 'rotate-180')}
              aria-hidden
            />
          </button>
          <Sheet
            open={open}
            onOpenChange={onOpenChange}
          >
            <SheetContent
              side='bottom'
              aria-describedby={undefined}
              className='gap-0 border-0 bg-transparent p-0 shadow-none [&_[data-slot=close-button]]:hidden'
            >
              <SheetTitle className='sr-only'>Choose month</SheetTitle>
              <div className='bb-month-sheet'>
                <div
                  className='bb-month-sheet-handle'
                  aria-hidden
                />
                {picker}
              </div>
            </SheetContent>
          </Sheet>
        </>
      )}

      <button
        type='button'
        onClick={() => step(-1)}
        className='bb-month-step'
        aria-label='Previous month'
      >
        <Icon
          name='caret-left'
          size={16}
        />
      </button>
      <button
        type='button'
        onClick={() => step(1)}
        className='bb-month-step'
        aria-label='Next month'
      >
        <Icon
          name='caret-right'
          size={16}
        />
      </button>
    </div>
  );
}