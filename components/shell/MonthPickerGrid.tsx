'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from './Icon';
import {
  MONTH_NAMES,
  SHORT_MONTH_LABELS,
} from '@/lib/budget/month';

const GRID_COLUMNS = 3;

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
  const monthRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [focusIndex, setFocusIndex] = useState(selectedMonthIndex);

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

  return (
    <div className='mx-auto flex w-full max-w-[360px] flex-col md:mx-0 md:max-w-none'>
      <div className='flex items-center justify-between'>
        <button
          type='button'
          className='bb-month-step'
          aria-label='Previous year'
          onClick={() => onPickerYearChange(pickerYear - 1)}
        >
          <Icon
            name='caret-left'
            size={16}
          />
        </button>
        <span className='text-[15px] font-semibold tabular-nums text-[var(--bb-month-pill-fg)]'>
          {pickerYear}
        </span>
        <button
          type='button'
          className='bb-month-step'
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
        role='grid'
        aria-label={`Months in ${pickerYear}`}
        className='mt-2 grid grid-cols-3 gap-1.5'
        onKeyDown={onGridKeyDown}
      >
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
              data-selected={isSelected ? 'true' : 'false'}
              tabIndex={index === focusIndex ? 0 : -1}
              aria-label={MONTH_NAMES[index]}
              aria-current={isSelected ? 'date' : undefined}
              className='bb-month-cell'
              onClick={() => onPickMonth(index)}
            >
              <span className='inline-flex items-center justify-center gap-1'>
                {label}
                {isToday ? (
                  <span
                    className='size-1 rounded-full bg-current opacity-70'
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
        className='bb-ghost mt-3 w-full justify-center py-2 text-[13px]'
        onClick={onThisMonth}
      >
        This month
      </button>
    </div>
  );
}