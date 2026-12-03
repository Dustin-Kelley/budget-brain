'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Icon } from './Icon';
import { NAV_ITEMS, isNavActive } from './nav';

type Pill = { left: number; width: number };

function readPill(nav: HTMLElement): Pill | null {
  const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
  if (!active) return null;
  return { left: active.offsetLeft, width: active.offsetWidth };
}

function motionAllowed(): boolean {
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Floating glass tab bar for phones. Desktop keeps the header tabs or sidebar.
 * The selection pill slides between tabs and squashes mid-move. Reduced
 * motion jumps to the new tab with no squash.
 */
export function MobileNav() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const pillRef = useRef<Pill | null>(null);
  const slideRef = useRef(false);
  const [pill, setPill] = useState<Pill | null>(null);
  const [slide, setSlide] = useState(false);
  const [squash, setSquash] = useState(false);

  const hasFab =
    pathname.startsWith('/plan') || pathname.startsWith('/transactions');

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    const next = readPill(nav);
    const current = pillRef.current;
    let moved = false;
    if (current && next) {
      moved = current.left !== next.left || current.width !== next.width;
    }
    pillRef.current = next;
    setPill(next);
    if (moved && slideRef.current && motionAllowed()) {
      setSquash(true);
    }
  }, [pathname]);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    const frame = requestAnimationFrame(() => {
      slideRef.current = true;
      setSlide(true);
    });

    const resizes = new ResizeObserver(() => {
      const next = readPill(nav);
      pillRef.current = next;
      setPill(next);
    });
    resizes.observe(nav);
    nav.querySelectorAll('a').forEach((link) => resizes.observe(link));

    return () => {
      cancelAnimationFrame(frame);
      resizes.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    if (!squash) return;
    const timeout = window.setTimeout(() => setSquash(false), 180);
    return () => window.clearTimeout(timeout);
  }, [squash]);

  let pillStyle: CSSProperties | undefined;
  if (pill) {
    const shift = `translate3d(${pill.left}px, 0, 0)`;
    pillStyle = { width: pill.width, transform: shift };
    if (squash) {
      pillStyle = {
        width: pill.width,
        transform: `${shift} scaleX(1.16) scaleY(0.88)`,
      };
    }
  }

  let fab = 'false';
  if (hasFab) fab = 'true';

  let sliding = 'false';
  if (slide) sliding = 'true';

  return (
    <nav
      ref={navRef}
      className='bb-tabbar md:hidden'
      aria-label='Primary'
      data-fab={fab}
    >
      {pill ? (
        <span
          aria-hidden
          className='bb-tabbar-pill'
          data-slide={sliding}
          style={pillStyle}
        />
      ) : null}
      {NAV_ITEMS.map((item) => {
        const on = isNavActive(item.href, pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={true}
            className='bb-tabbar-item'
            data-on={on}
            aria-current={on ? 'page' : undefined}
          >
            <Icon
              name={item.icon}
              size={22}
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
