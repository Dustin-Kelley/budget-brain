'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { NAV_ITEMS, isNavActive } from './nav';

type Highlight = { left: number; width: number };

/**
 * Desktop tab links. One filled pill sits behind the current page and slides
 * over to the next link when the route changes.
 */
export function TopNav() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const [highlight, setHighlight] = useState<Highlight | null>(null);
  const [animated, setAnimated] = useState(false);

  const activeHref = NAV_ITEMS.find((item) => isNavActive(item.href, pathname))?.href ?? null;

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
    if (!active) {
      setHighlight(null);
      return;
    }
    const { offsetLeft: left, offsetWidth: width } = active;
    setHighlight((current) => {
      if (current && current.left === left && current.width === width) {
        return current;
      }
      return { left, width };
    });
  }, [activeHref]);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    // Skip the slide on first paint so the pill doesn't fly in.
    const frame = requestAnimationFrame(() => setAnimated(true));
    const resizes = new ResizeObserver(() => {
      const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
      if (!active) return;
      const { offsetLeft: left, offsetWidth: width } = active;
      setHighlight({ left, width });
    });
    resizes.observe(nav);
    nav.querySelectorAll('a').forEach((link) => resizes.observe(link));
    return () => {
      cancelAnimationFrame(frame);
      resizes.disconnect();
    };
  }, []);

  return (
    <nav
      ref={navRef}
      className='relative hidden gap-1 md:flex'
    >
      <span
        aria-hidden
        className={`bg-primary pointer-events-none absolute top-0 bottom-0 left-0 rounded-full ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
          animated ? 'transition-[transform,width] duration-300' : 'transition-none'
        } ${highlight ? '' : 'opacity-0'}`}
        style={{
          width: highlight?.width ?? 0,
          transform: `translateX(${highlight?.left ?? 0}px)`,
        }}
      />
      {NAV_ITEMS.map((item) => {
        const active = item.href === activeHref;
        return (
          <Button
            key={item.href}
            asChild
            variant='ghost'
            size='sm'
            className={`relative rounded-full px-4 text-[14px] font-medium no-underline ${
              active
                ? 'text-primary-foreground hover:bg-transparent hover:text-primary-foreground'
                : ''
            }`}
          >
            <Link
              href={item.href}
              prefetch={true}
              aria-current={active ? 'page' : undefined}
            >
              {item.label}
            </Link>
          </Button>
        );
      })}
    </nav>
  );
}
