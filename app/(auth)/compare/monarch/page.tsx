import Link from 'next/link';

import { MarketingChrome } from '@/components/marketing/MarketingChrome';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd, siteGraphJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-static';

export const metadata = pageMetadata({
  title: 'Monarch alternative',
  description:
    'A fair comparison of Budget Brain and Monarch. Envelope budgeting, bank connections, price, and using ChatGPT, Claude, or Grok with your budget.',
  path: '/compare/monarch',
});

const ROWS = [
  {
    topic: 'Main job',
    budgetBrain: 'Zero-based envelope budget for the month.',
    other: 'Money tracking and budgeting across accounts.',
  },
  {
    topic: 'Bank connection',
    budgetBrain: 'No bank link. You log spending, or your agent files charges you paste.',
    other: 'Bank connections are a core part of the product.',
  },
  {
    topic: 'Agent access',
    budgetBrain:
      'Built for ChatGPT, Claude, or Grok with a scoped API key. Budget Brain does not run its own AI.',
    other: 'A full money app with its own tools. Agent access is not the center of the product.',
  },
  {
    topic: 'Price',
    budgetBrain: 'Free to use today. No paid plan in the app.',
    other: 'Paid subscription.',
  },
  {
    topic: 'Where you use it',
    budgetBrain: 'Web app. You can install it on a phone as a web app.',
    other: 'Web and native apps.',
  },
] as const;

export default function CompareMonarchPage() {
  return (
    <MarketingChrome active='/compare/ynab'>
      <JsonLd
        data={[
          ...siteGraphJsonLd(),
          breadcrumbJsonLd([
            { name: 'Home', path: '/welcome' },
            { name: 'Monarch alternative', path: '/compare/monarch' },
          ]),
        ]}
      />
      <article className='landing-shell py-12 md:py-16'>
        <p className='landing-pill inline-flex'>
          <span className='landing-pill-dot' aria-hidden />
          Compare
        </p>
        <h1 className='landing-h1 mt-5 max-w-3xl'>
          Budget Brain as a Monarch alternative
        </h1>
        <p className='landing-sub mt-5 max-w-2xl'>
          Monarch is a paid money app built around tracking accounts. Budget
          Brain is a free zero-based envelope budget that your own ChatGPT,
          Claude, or Grok can read and update.
        </p>

        <p className='mt-10 text-xs text-[var(--landing-dim)] md:hidden'>
          Swipe sideways to see the full table.
        </p>
        <div className='landing-compare mt-2 overflow-x-auto md:mt-10'>
          <table>
            <caption className='sr-only'>
              Budget Brain compared with Monarch
            </caption>
            <thead>
              <tr>
                <th scope='col'>Topic</th>
                <th scope='col'>Budget Brain</th>
                <th scope='col'>Monarch</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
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
          <p className='mt-4 text-[var(--landing-sub)] leading-relaxed'>
            Choose Budget Brain if you want to assign every dollar and talk to
            an agent you already pay for. The agent works from a scoped key.
            You still edit the plan yourself.
          </p>
        </section>

        <section className='mt-10 max-w-2xl'>
          <h2 className='text-2xl font-semibold tracking-[-0.03em]'>
            When Monarch is a better fit
          </h2>
          <p className='mt-4 text-[var(--landing-sub)] leading-relaxed'>
            Choose Monarch if you want automatic bank tracking, net worth, and a
            paid app built around that picture. Budget Brain does not connect
            to banks.
          </p>
        </section>

        <p className='mt-10 text-sm text-[var(--landing-sub)]'>
          Also see{' '}
          <Link href='/compare/ynab' className='landing-link font-medium'>
            Budget Brain and YNAB
          </Link>
          , the{' '}
          <Link href='/faq' className='landing-link font-medium'>
            FAQ
          </Link>
          , and{' '}
          <Link href='/agents' className='landing-link font-medium'>
            how to use Budget Brain with an agent
          </Link>
          .
        </p>
      </article>
    </MarketingChrome>
  );
}
