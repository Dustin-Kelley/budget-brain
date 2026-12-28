import type { CSSProperties } from 'react';
import Link from 'next/link';

import {
  BUDGET_BRAIN_MCP_URL,
  competitorPriceFacts,
} from '@/lib/compare/competitors';

import { CompareMatrix } from './CompareMatrix';

const CARDS = [
  {
    title: 'Zero-based, designed around your agent',
    body: 'You give every dollar a job. The same envelope plan is what your agent reads and updates. That has been the product from day one.',
  },
  {
    title: 'Works with any agent',
    body: `Connect ChatGPT, Claude, Grok, or another agent at ${BUDGET_BRAIN_MCP_URL}. Sign in with OAuth. Use an API key only if the agent cannot use MCP.`,
  },
  {
    title: 'OAuth, scoped access, and one-tap undo',
    body: 'You choose read-only or write access on the consent screen. Every agent change shows up in Activity. Undo reverts it when the record has not moved on.',
  },
  {
    title: 'Free today',
    body: `There is no paid plan in the app. ${competitorPriceFacts()}`,
  },
] as const;

export function WhyBudgetBrain() {
  return (
    <section id='why-budget-brain' className='landing-shell scroll-mt-20 pb-16 md:pb-20'>
      <div className='mx-auto max-w-2xl text-center md:max-w-none'>
        <h2 className='landing-h2'>Why Budget Brain</h2>
        <p className='landing-sub mx-auto mt-3 max-w-xl'>
          YNAB has an MCP server. Monarch has an MCP connector. Budget Brain is
          the free zero-based budget designed around your own agent from day
          one.
        </p>
      </div>

      <div className='mt-10 grid gap-4 md:grid-cols-2'>
        {CARDS.map((card, index) => (
          <article
            key={card.title}
            className='landing-why-card'
            style={{ '--landing-stagger': `${index * 55}ms` } as CSSProperties}
          >
            <h3 className='text-[17px] font-semibold tracking-[-0.02em]'>
              {card.title}
            </h3>
            <p className='mt-2 text-sm leading-relaxed text-[var(--landing-sub)]'>
              {card.body}
            </p>
          </article>
        ))}
      </div>

      <div className='mt-12'>
        <h3 className='text-lg font-semibold tracking-[-0.02em]'>
          How it compares
        </h3>
        <p className='mt-2 max-w-2xl text-sm leading-relaxed text-[var(--landing-sub)]'>
          A short, honest table. Competitors often win on bank sync, investing,
          and one-click connectors. YNAB and Monarch already connect to outside
          agents. Prices and agent features come from each company’s public
          pages.
        </p>
        <div className='mt-5'>
          <CompareMatrix />
        </div>
        <p className='mt-5 text-sm text-[var(--landing-sub)]'>
          Read a full comparison on the{' '}
          <Link href='/compare' className='landing-link font-medium'>
            compare page
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
