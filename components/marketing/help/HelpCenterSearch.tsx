'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { HELP_ARTICLES, type HelpArticle } from '@/lib/help/articles';
import { Input } from '@/components/ui/input';
import { MagnifyingGlass } from '@phosphor-icons/react';

function matchesQuery(article: HelpArticle, query: string) {
  if (!query.trim()) return true;
  const haystack = [
    article.title,
    article.description,
    ...article.keywords,
      ...article.sections.flatMap((s) => [
        s.heading ?? '',
        ...(s.paragraphs ?? []),
        ...(s.bullets ?? []),
      ]),
  ]
    .join(' ')
    .toLowerCase();
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  return terms.every((term) => haystack.includes(term));
}

export function HelpCenterSearch() {
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () => HELP_ARTICLES.filter((article) => matchesQuery(article, query)),
    [query],
  );

  return (
    <div className='flex flex-col gap-6'>
      <label className='relative block'>
        <MagnifyingGlass
          className='pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-[var(--bb-dim)]'
          aria-hidden
        />
        <Input
          type='search'
          placeholder='Search help articles…'
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className='h-11 rounded-[12px] border-[var(--bb-line)] bg-[var(--bb-bg)] pl-10 text-[15px] shadow-none transition-[border-color,box-shadow] duration-150 ease-out focus-visible:border-[var(--bb-accent)] focus-visible:ring-[var(--bb-accent)]/25'
          aria-label='Search help articles'
        />
      </label>

      {filtered.length === 0 ? (
        <p className='text-[14px] text-[var(--bb-sub)]'>
          No articles match that search. Try different words or{' '}
          <Link href='/support' className='underline underline-offset-2'>
            contact Support
          </Link>
          .
        </p>
      ) : (
        <ul className='grid gap-3 sm:grid-cols-2'>
          {filtered.map((article) => (
            <li key={article.slug}>
              <Link
                href={`/help/${article.slug}`}
                className='group flex h-full flex-col rounded-[16px] border border-[var(--bb-line)] bg-card p-4 transition-[border-color,transform] duration-150 ease-out hover:border-[var(--bb-accent)]/40 active:scale-[0.99] sm:p-5'
              >
                <span className='text-[15px] font-semibold text-[var(--bb-text)] group-hover:text-[var(--bb-accent)]'>
                  {article.title}
                </span>
                <span className='mt-1.5 text-[13.5px] leading-snug text-[var(--bb-sub)]'>
                  {article.description}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}