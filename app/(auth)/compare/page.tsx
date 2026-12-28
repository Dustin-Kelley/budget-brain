import Link from 'next/link';

import { CompareMatrix } from '@/components/marketing/CompareMatrix';
import { MarketingChrome } from '@/components/marketing/MarketingChrome';
import { JsonLd } from '@/components/seo/JsonLd';
import { COMPETITORS } from '@/lib/compare/competitors';
import { breadcrumbJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-static';

export const metadata = pageMetadata({
  title: 'Compare budgeting apps',
  description:
    'Compare Budget Brain with YNAB, Monarch, Origin, EveryDollar, and Copilot Money. Zero-based envelopes, bank sync, price, and using ChatGPT, Claude, or Grok.',
  path: '/compare',
});

export default function CompareHubPage() {
  return (
    <MarketingChrome active='/compare'>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/welcome' },
          { name: 'Compare', path: '/compare' },
        ])}
      />
      <article className='landing-shell py-12 md:py-16'>
        <p className='landing-pill inline-flex'>
          <span className='landing-pill-dot' aria-hidden />
          Compare
        </p>
        <h1 className='landing-h1 mt-5 max-w-3xl'>
          Budget Brain compared with other budgeting apps
        </h1>
        <p className='landing-sub mt-5 max-w-2xl'>
          Budget Brain is a free zero-based envelope budget designed around
          your own agent from day one. Connect with MCP and OAuth. YNAB has an
          MCP server. Monarch has an MCP connector. Other apps often win on
          bank sync, investing, and native apps. These pages say so plainly.
        </p>

        <div className='mt-10 grid gap-4 md:grid-cols-2'>
          {COMPETITORS.map((competitor) => (
            <Link
              key={competitor.slug}
              href={competitor.path}
              className='landing-agent-card hover:no-underline'
            >
              <h2 className='text-[17px] font-semibold tracking-[-0.02em] text-[var(--landing-text)]'>
                Budget Brain and {competitor.name}
              </h2>
              <p className='mt-2 text-sm leading-relaxed text-[var(--landing-sub)]'>
                {competitor.intro}
              </p>
            </Link>
          ))}
        </div>

        <section className='mt-14'>
          <h2 className='text-2xl font-semibold tracking-[-0.03em]'>
            Side by side
          </h2>
          <p className='mt-3 max-w-2xl text-sm leading-relaxed text-[var(--landing-sub)]'>
            Prices and features come from each company’s public pages. Check
            those pages before you subscribe. Offers change.
          </p>
          <div className='mt-6'>
            <CompareMatrix caption='Budget Brain compared with YNAB, Monarch, Origin, EveryDollar, and Copilot Money' />
          </div>
        </section>
      </article>
    </MarketingChrome>
  );
}
