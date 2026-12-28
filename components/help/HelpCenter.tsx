'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';

import { Icon } from '@/components/shell/Icon';
import { Input } from '@/components/ui/input';
import {
  HELP_ARTICLES,
  HELP_CATEGORIES,
  filterHelpArticles,
  type HelpCategoryId,
} from '@/lib/help/content';

export function HelpCenter() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<HelpCategoryId | 'all'>('all');

  const articles = useMemo(
    () => filterHelpArticles(HELP_ARTICLES, query, category),
    [query, category],
  );

  return (
    <div className='flex max-w-[720px] flex-col gap-6'>
      <div>
        <span className='bb-kicker'>Support</span>
        <h1 className='bb-title mt-1.5'>Help center</h1>
        <p className='mt-1.5 text-[14px] text-[var(--bb-sub)]'>
          Search quick answers about budgeting, accounts, and connecting your agent.
        </p>
      </div>

      <label className='relative block'>
        <span className='sr-only'>Search help articles</span>
        <Icon
          name='magnifying-glass'
          size={16}
          aria-hidden
          className='pointer-events-none absolute top-1/2 left-3 z-10 -translate-y-1/2 text-[var(--bb-dim)]'
        />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder='Search help…'
          className='bb-field bb-search pl-9'
        />
      </label>

      <div className='flex flex-wrap gap-2'>
        <button
          type='button'
          className='bb-chip'
          data-on={category === 'all'}
          aria-pressed={category === 'all'}
          onClick={() => setCategory('all')}
        >
          All
        </button>
        {HELP_CATEGORIES.map((item) => (
          <button
            key={item.id}
            type='button'
            className='bb-chip'
            data-on={category === item.id}
            aria-pressed={category === item.id}
            onClick={() => setCategory(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className='flex flex-col gap-2'>
        {articles.length === 0 ? (
          <p className='bb-card px-4 py-6 text-[13.5px] text-[var(--bb-sub)]'>
            No articles match. Try another keyword or category.
          </p>
        ) : (
          articles.map((article) => (
            <details key={article.id} className='bb-card group px-4 py-3 sm:px-5'>
              <summary className='cursor-pointer list-none text-[15px] font-medium text-[var(--bb-text)] marker:content-none [&::-webkit-details-marker]:hidden'>
                <span className='flex items-center justify-between gap-3'>
                  {article.title}
                  <Icon
                    name='caret-down'
                    size={14}
                    className='text-[var(--bb-dim)] transition-transform group-open:rotate-180'
                  />
                </span>
                <span className='mt-1 block text-[13px] font-normal text-[var(--bb-sub)]'>
                  {article.summary}
                </span>
              </summary>
              <div className='mt-3 space-y-2 border-t border-[var(--bb-line)] pt-3 text-[13.5px] leading-relaxed text-[var(--bb-sub)]'>
                {article.paragraphs.map((paragraph) => (
                  <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                ))}
              </div>
            </details>
          ))
        )}
      </div>

      <div className='bb-card flex flex-col gap-3 px-4 py-4 sm:px-5'>
        <p className='text-[13.5px] text-[var(--bb-sub)]'>More resources</p>
        <div className='flex flex-wrap gap-x-4 gap-y-2 text-[13.5px]'>
          <Link
            href='/docs'
            className='text-[var(--bb-text)] underline decoration-[var(--bb-line)] underline-offset-2 hover:decoration-[var(--bb-text)]'
          >
            Connect guide
          </Link>
          <Link
            href='/security'
            className='text-[var(--bb-text)] underline decoration-[var(--bb-line)] underline-offset-2 hover:decoration-[var(--bb-text)]'
          >
            Security &amp; trust
          </Link>
          <Link
            href='/support'
            className='text-[var(--bb-text)] underline decoration-[var(--bb-line)] underline-offset-2 hover:decoration-[var(--bb-text)]'
          >
            Email support
          </Link>
        </div>
      </div>
    </div>
  );
}
