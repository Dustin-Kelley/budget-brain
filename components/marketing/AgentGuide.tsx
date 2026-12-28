import Link from 'next/link';

import { CopyBlock } from '@/components/marketing/api-docs/CopyBlock';
import { MarketingChrome } from '@/components/marketing/MarketingChrome';
import { JsonLd } from '@/components/seo/JsonLd';
import { BUDGET_BRAIN_MCP_URL } from '@/lib/compare/competitors';
import { breadcrumbJsonLd } from '@/lib/seo/jsonld';

import './api-docs/docs.css';
import './connect-docs/connect-docs.css';

const PROMPTS = [
  {
    title: 'Log a purchase',
    body: 'I spent $42 on gas today. Read my Budget Brain month first, then log it under Transportation › Gas. Confirm what is left in that envelope.',
  },
  {
    title: 'Plan next month',
    body: 'Read my Budget Brain plan. Help me set income and envelope amounts until left-to-budget is about zero. Explain each change before you write.',
  },
  {
    title: 'Monthly check-in',
    body: 'Read my current Budget Brain month. Tell me which envelopes are over plan, how much I have left to budget, and one suggestion. Do not change data unless I say yes.',
  },
] as const;

export function AgentGuide({
  active,
  eyebrow,
  title,
  description,
  crumbs,
  setup,
  planNote,
}: {
  active: string;
  eyebrow: string;
  title: string;
  description: string;
  crumbs: { name: string; path: string }[];
  setup: string[];
  planNote: string;
}) {
  return (
    <MarketingChrome active={active}>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <article className='bb-api-docs bb-connect-docs landing-shell py-12 md:py-16'>
        <p className='landing-pill inline-flex'>
          <span className='landing-pill-dot' aria-hidden />
          {eyebrow}
        </p>
        <h1 className='landing-h1 mt-5 max-w-3xl'>{title}</h1>
        <p className='landing-sub mt-5 max-w-2xl'>{description}</p>

        <section className='mt-12 max-w-2xl'>
          <h2 className='text-2xl font-semibold tracking-[-0.03em]'>
            How to connect
          </h2>
          <ol className='mt-4 list-decimal space-y-3 pl-5 text-[var(--landing-sub)] leading-relaxed'>
            <li>
              Add a custom MCP connector with the URL{' '}
              <code>{BUDGET_BRAIN_MCP_URL}</code>.
            </li>
            <li>
              Sign in to Budget Brain when the agent asks. Choose read-only or
              write access on the consent screen. No API key is needed.
            </li>
            {setup.map((step) => (
              <li key={step}>{step}</li>
            ))}
            <li>
              If the agent cannot use MCP, create a scoped API key in Settings
              and give that key to the agent instead.
            </li>
            <li>
              Point the agent at{' '}
              <a href='/llms.txt' className='landing-link font-medium'>
                /llms.txt
              </a>{' '}
              for house rules, and at the{' '}
              <Link href='/docs' className='landing-link font-medium'>
                connect guide
              </Link>{' '}
              for the full setup.
            </li>
          </ol>
          <p className='mt-4 text-[var(--landing-sub)] leading-relaxed'>
            {planNote}
          </p>
        </section>

        <section className='mt-12 max-w-2xl'>
          <h2 className='text-2xl font-semibold tracking-[-0.03em]'>
            What the agent can do
          </h2>
          <p className='mt-4 text-[var(--landing-sub)] leading-relaxed'>
            With a connection, the agent can read the month, envelopes,
            transactions, and debts. With write access it can log spending,
            update the plan, and undo a recent agent change. It cannot connect
            to your bank. It cannot see another household.
          </p>
        </section>

        <section className='mt-12'>
          <h2 className='text-2xl font-semibold tracking-[-0.03em]'>
            Example prompts
          </h2>
          <p className='mt-3 max-w-2xl text-[var(--landing-sub)]'>
            Paste one of these after the agent is connected.
          </p>
          <div className='mt-6 flex max-w-3xl flex-col gap-4'>
            {PROMPTS.map((prompt) => (
              <article key={prompt.title} className='landing-prompt-card'>
                <h3 className='text-[15px] font-semibold tracking-[-0.02em]'>
                  {prompt.title}
                </h3>
                <div className='mt-3'>
                  <CopyBlock code={prompt.body} />
                </div>
              </article>
            ))}
          </div>
        </section>

        <p className='mt-12 text-sm text-[var(--landing-sub)]'>
          More detail lives in the{' '}
          <Link href='/docs' className='landing-link font-medium'>
            connect guide
          </Link>
          , the{' '}
          <Link href='/docs/api' className='landing-link font-medium'>
            API reference
          </Link>
          , and the{' '}
          <Link href='/faq' className='landing-link font-medium'>
            FAQ
          </Link>
          .
        </p>
      </article>
    </MarketingChrome>
  );
}
