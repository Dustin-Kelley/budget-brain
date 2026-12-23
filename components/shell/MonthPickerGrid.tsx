'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import { Icon } from './Icon';
import {
  MONTH_NAMES,
  SHORT_MONTH_LABELS,
} from '@/lib/budget/month';

const GRID_COLUMNS = 3;

type Indicator = { left: number; top: number; width: number; height: number };

function readIndicator(
  grid: HTMLElement,
  selector: string,
): Indicator | null {
  const cell = grid.querySelector<HTMLElement>(selector);
  if (!cell) return null;
  return {
    left: cell.offsetLeft,
    top: cell.offsetTop,
    width: cell.offsetWidth,
    height: cell.offsetHeight,
  };
}

type MonthPickerGridProps = {
  pickerYear: number;
  onPickerYearChange: (year: number) => void;
  selectedMonthIndex: number;
  selectedYear: number;
  todayMonthIndex: number;
  todayYear: number;
  onPickMonth: (monthIndex: number) => void;
  onThisMonth: () => void;
  open: boolean;
  focusOnOpen: boolean;
};

/**
 * Month grid with a sliding selection pill (same motion as header tabs) and
 * arrow-key navigation across a 3×4 layout.
 */
export function MonthPickerGrid({
  pickerYear,
  onPickerYearChange,
  selectedMonthIndex,
  selectedYear,
  todayMonthIndex,
  todayYear,
  onPickMonth,
  onThisMonth,
  open,
  focusOnOpen,
}: MonthPickerGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const monthRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [indicator, setIndicator] = useState<Indicator | null>(null);
  const [animated, setAnimated] = useState(false);
  const [focusIndex, setFocusIndex] = useState(selectedMonthIndex);

  const selectionActive =
    pickerYear === selectedYear ? selectedMonthIndex : -1;

  const measure = useCallback(() => {
    const grid = gridRef.current;
    if (!grid) return;
    if (selectionActive < 0) {
      setIndicator(null);
      return;
    }
    const next = readIndicator(
      grid,
      `[data-month-index="${selectionActive}"]`,
    );
    setIndicator(next);
  }, [selectionActive]);

  useLayoutEffect(() => {
    measure();
    const frame = requestAnimationFrame(() => setAnimated(true));
    return () => cancelAnimationFrame(frame);
  }, [measure, pickerYear]);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const resizes = new ResizeObserver(measure);
    resizes.observe(grid);
    monthRefs.current.forEach((btn) => {
      if (btn) resizes.observe(btn);
    });
    return () => resizes.disconnect();
  }, [measure]);

  useEffect(() => {
    if (!open || !focusOnOpen) return;
    setFocusIndex(selectedMonthIndex);
    const frame = requestAnimationFrame(() => {
      monthRefs.current[selectedMonthIndex]?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open, focusOnOpen, selectedMonthIndex]);

  const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    let next = focusIndex;
    if (event.key === 'ArrowRight') {
      next = Math.min(11, focusIndex + 1);
    } else if (event.key === 'ArrowLeft') {
      next = Math.max(0, focusIndex - 1);
    } else if (event.key === 'ArrowDown') {
      next = Math.min(11, focusIndex + GRID_COLUMNS);
    } else if (event.key === 'ArrowUp') {
      next = Math.max(0, focusIndex - GRID_COLUMNS);
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = 11;
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onPickMonth(focusIndex);
      return;
    } else {
      return;
    }
    event.preventDefault();
    setFocusIndex(next);
    monthRefs.current[next]?.focus();
  };

  let pillStyle: CSSProperties | undefined;
  if (indicator && selectionActive >= 0) {
    pillStyle = {
      width: indicator.width,
      height: indicator.height,
      transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
    };
  }

  return (
    <div className='flex w-[15.5rem] flex-col gap-3 p-1'>
      <div className='flex items-center justify-between gap-2 px-0.5'>
        <button
          type='button'
          className='inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--bb-dim)] transition-[color,transform] duration-150 ease-out hover:text-[var(--bb-text)] active:scale-95 motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--bb-text)]'
          aria-label='Previous year'
          onClick={() => onPickerYearChange(pickerYear - 1)}
        >
          <Icon
            name='caret-left'
            size={16}
          />
        </button>
        <span className='text-[13px] font-semibold tabular-nums text-[var(--bb-text)]'>
          {pickerYear}
        </span>
        <button
          type='button'
          className='inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--bb-dim)] transition-[color,transform] duration-150 ease-out hover:text-[var(--bb-text)] active:scale-95 motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--bb-text)]'
          aria-label='Next year'
          onClick={() => onPickerYearChange(pickerYear + 1)}
        >
          <Icon
            name='caret-right'
            size={16}
          />
        </button>
      </div>
      <div
        ref={gridRef}
        role='grid'
        aria-label={`Months in ${pickerYear}`}
        className='relative grid grid-cols-3 gap-1'
        onKeyDown={onGridKeyDown}
      >
        {selectionActive >= 0 && indicator ? (
          <span
            aria-hidden
            className={`pointer-events-none absolute top-0 left-0 rounded-lg bg-[var(--bb-accent-tint-strong)] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
              animated
                ? 'transition-[transform,width,height] duration-300'
                : 'transition-none'
            }`}
            style={pillStyle}
          />
        ) : null}
        {SHORT_MONTH_LABELS.map((label, index) => {
          const isSelected =
            pickerYear === selectedYear && index === selectedMonthIndex;
          const isToday =
            pickerYear === todayYear && index === todayMonthIndex;
          return (
            <button
              key={label}
              ref={(node) => {
                monthRefs.current[index] = node;
              }}
              type='button'
              role='gridcell'
              data-month-index={index}
              tabIndex={index === focusIndex ? 0 : -1}
              aria-label={MONTH_NAMES[index]}
              aria-current={isSelected ? 'date' : undefined}
              className={`relative z-10 cursor-pointer rounded-lg px-2 py-2 text-[13px] font-medium tabular-nums transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[var(--bb-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bb-surface)] ${
                isSelected
                  ? 'text-[var(--bb-text)]'
                  : 'text-[var(--bb-dim)] hover:text-[var(--bb-text)]'
              }`}
              onClick={() => onPickMonth(index)}
            >
              <span className='relative inline-flex items-center gap-1'>
                {label}
                {isToday ? (
                  <span
                    className='size-1 rounded-full bg-[var(--bb-text)] opacity-70'
                    aria-hidden
                  />
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      <button
        type='button'
        className='bb-ghost w-full justify-center py-2 text-[13px]'
        onClick={onThisMonth}
      >
        This month
      </button>
    </div>
  );
}