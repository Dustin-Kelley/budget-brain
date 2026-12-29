'use client';

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import type { BudgetView } from '@/lib/budget/types';

const OPTIONS: { id: BudgetView; label: string }[] = [
  { id: 'planned', label: 'Planned' },
  { id: 'spent', label: 'Spent' },
  { id: 'remaining', label: 'Remaining' },
];

type Indicator = { left: number; width: number };

export function BudgetViewSegment({
  value,
  onChange,
}: {
  value: BudgetView;
  onChange: (view: BudgetView) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<Indicator | null>(null);
  const [animated, setAnimated] = useState(false);

  const measure = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const active = list.querySelector<HTMLElement>(
      '[data-budget-view-seg-btn][aria-pressed="true"]',
    );
    if (!active) {
      setIndicator(null);
      return;
    }
    const { offsetLeft: left, offsetWidth: width } = active;
    setIndicator((current) => {
      if (current && current.left === left && current.width === width) {
        return current;
      }
      return { left, width };
    });
  }, []);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    measure();
    const frame = requestAnimationFrame(() => setAnimated(true));

    const resizes = new ResizeObserver(measure);
    resizes.observe(list);
    list
      .querySelectorAll('[data-budget-view-seg-btn]')
      .forEach((trigger) => resizes.observe(trigger));

    return () => {
      cancelAnimationFrame(frame);
      resizes.disconnect();
    };
  }, [measure, value]);

  function onKeyDown(event: KeyboardEvent, index: number) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = (index + delta + OPTIONS.length) % OPTIONS.length;
    onChange(OPTIONS[next]!.id);
    const list = listRef.current;
    const btn = list?.querySelectorAll<HTMLButtonElement>(
      '[data-budget-view-seg-btn]',
    )[next];
    btn?.focus();
  }

  return (
    <div
      ref={listRef}
      role='group'
      aria-label='Show amounts as'
      data-testid='budget-view-segment'
      className='bb-budget-view-seg'
    >
      <span
        aria-hidden
        className={`bb-budget-view-seg-indicator${animated ? ' is-animated' : ''}${indicator ? '' : ' is-hidden'}`}
        style={{
          width: indicator?.width ?? 0,
          transform: `translateX(${indicator?.left ?? 0}px)`,
        }}
      />
      {OPTIONS.map((option, index) => {
        const pressed = value === option.id;
        return (
          <button
            key={option.id}
            type='button'
            data-budget-view-seg-btn
            className='bb-budget-view-seg-btn'
            aria-pressed={pressed}
            onClick={() => onChange(option.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}