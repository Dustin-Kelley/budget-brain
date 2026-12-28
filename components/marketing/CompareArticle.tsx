import Link from 'next/link';

import { COMPETITORS, type Competitor } from '@/lib/compare/competitors';
import { MarketingChrome } from '@/components/marketing/MarketingChrome';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd } from '@/lib/seo/jsonld';

export function CompareArticle({ competitor }: { competitor: Competitor }) {
  const others = COMPETITORS.filter((item) => item.slug !== competitor.slug);

  return (
    <MarketingChrome active={competitor.path}>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/welcome' },
          { name: 'Compare', path: '/compare' },
          { name: `${competitor.name} alternative`, path: competitor.path },
        ])}
      />
      <article className='landing-shell py-12 md:py-16'>
        <p className='landing-pill inline-flex'>
          <span className='landing-pill-dot' aria-hidden />
          Compare
        </p>
        <h1 className='landing-h1 mt-5 max-w-3xl'>{competitor.headline}</h1>
        <p className='landing-sub mt-5 max-w-2xl'>{competitor.intro}</p>

        <p className='mt-10 text-xs text-[var(--landing-dim)] md:hidden'>
          Swipe sideways to see the full table.
        </p>
        <div className='landing-compare mt-2 overflow-x-auto md:mt-10'>
          <table>
            <caption className='sr-only'>
              Budget Brain compared with {competitor.name}
            </caption>
            <thead>
              <tr>
                <th scope='col'>Topic</th>
                <th scope='col'>Budget Brain</th>
                <th scope='col'>{competitor.name}</th>
              </tr>
            </thead>
            <tbody>
              {competitor.rows.map((row) => (
                <tr key={row.topic}>
                  <th scope='row'>{row.topic}</th>
                  <td>{row.budgetBrain}</td>
                  <td>{row.other}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <section className='mt-12 max-w-2xl'>
          <h2 className='text-2xl font-semibold tracking-[-0.03em]'>
            When Budget Brain is a better fit
          </h2>
          <p className='mt-4 leading-relaxed text-[var(--landing-sub)]'>
            {competitor.betterBudgetBrain}
          </p>
        </section>

        <section className='mt-10 max-w-2xl'>
          <h2 className='text-2xl font-semibold tracking-[-0.03em]'>
            When {competitor.name} is a better fit
          </h2>
          <p className='mt-4 leading-relaxed text-[var(--landing-sub)]'>
            {competitor.betterOther}
          </p>
        </section>

        <section className='mt-10 max-w-2xl'>
          <h2 className='text-lg font-semibold tracking-[-0.02em]'>Sources</h2>
          <ul className='mt-3 space-y-2 text-sm text-[var(--landing-sub)]'>
            {competitor.sources.map((source) => (
              <li key={source.href}>
                <a
                  href={source.href}
                  className='landing-link font-medium'
                  rel='noreferrer'
                >
                  {source.label}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <p className='mt-10 text-sm text-[var(--landing-sub)]'>
          See{' '}
          <Link href='/compare' className='landing-link font-medium'>
            all comparisons
          </Link>
          . Other pages:{' '}
          {others.map((item, index) => (
            <span key={item.slug}>
              {index > 0 ? ', ' : ''}
              {index === others.length - 1 && others.length > 1 ? 'and ' : ''}
              <Link href={item.path} className='landing-link font-medium'>
                {item.name}
              </Link>
            </span>
          ))}
          .
        </p>
      </article>
    </MarketingChrome>
  );
}
