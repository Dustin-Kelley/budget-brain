'use client';

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';

export type SegmentOption<T extends string> = {
  id: T;
  label: string;
};

type Indicator = { left: number; width: number };

export function SlidingSegment<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  testId,
  className,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  testId?: string;
  className?: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<Indicator | null>(null);
  const [animated, setAnimated] = useState(false);
  const indicatorReady = indicator !== null;

  const measure = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const active = list.querySelector<HTMLElement>(
      '[data-sliding-seg-btn][aria-pressed="true"]',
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
      .querySelectorAll('[data-sliding-seg-btn]')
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
    const next = (index + delta + options.length) % options.length;
    onChange(options[next]!.id);
    const list = listRef.current;
    const btn = list?.querySelectorAll<HTMLButtonElement>(
      '[data-sliding-seg-btn]',
    )[next];
    btn?.focus();
  }

  return (
    <div
      ref={listRef}
      role='group'
      aria-label={ariaLabel}
      data-testid={testId}
      className={`${className ?? 'bb-budget-view-seg'}${indicatorReady ? ' is-indicator-ready' : ''}`}
    >
      <span
        aria-hidden
        className={`bb-budget-view-seg-indicator${animated ? ' is-animated' : ''}${indicator ? '' : ' is-hidden'}`}
        style={{
          width: indicator?.width ?? 0,
          transform: `translateX(${indicator?.left ?? 0}px)`,
        }}
      />
      {options.map((option, index) => {
        const pressed = value === option.id;
        return (
          <button
            key={option.id}
            type='button'
            data-sliding-seg-btn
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