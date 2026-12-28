import Link from 'next/link';

import { MarketingChrome } from '@/components/marketing/MarketingChrome';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-static';

export const metadata = pageMetadata({
  title: 'Use with ChatGPT, Claude, or Grok',
  description:
    'Connect ChatGPT, Claude, or Grok to Budget Brain with the MCP connector and OAuth sign-in. Use an API key if the agent cannot use MCP.',
  path: '/agents',
});

const AGENTS = [
  {
    href: '/use-with-chatgpt',
    title: 'ChatGPT',
    body: 'Add the MCP connector on ChatGPT web when your plan allows it. Sign in with OAuth. Use an API key if ChatGPT cannot add the connector.',
  },
  {
    href: '/use-with-claude',
    title: 'Claude',
    body: 'Add a custom connector with the Budget Brain MCP URL. Sign in with OAuth. Free Claude accounts can add one custom connector.',
  },
  {
    href: '/use-with-grok',
    title: 'Grok',
    body: 'Add a custom MCP connector at grok.com/connectors. Sign in with OAuth. Business and Enterprise teams need an admin to add it first.',
  },
] as const;

export default function AgentsPage() {
  return (
    <MarketingChrome active='/agents'>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/welcome' },
          { name: 'Agents', path: '/agents' },
        ])}
      />
      <article className='landing-shell py-12 md:py-16'>
        <p className='landing-pill inline-flex'>
          <span className='landing-pill-dot' aria-hidden />
          Bring your own agent
        </p>
        <h1 className='landing-h1 mt-5 max-w-3xl'>
          Use Budget Brain with ChatGPT, Claude, or Grok
        </h1>
        <p className='landing-sub mt-5 max-w-2xl'>
          Budget Brain does not run AI on your household data. You connect the
          agent you already pay for. It reads and updates the same envelopes you
          see in the app.
        </p>

        <div className='mt-10 grid gap-4 md:grid-cols-3'>
          {AGENTS.map((agent) => (
            <Link
              key={agent.href}
              href={agent.href}
              className='landing-agent-card hover:no-underline'
            >
              <h2 className='text-[17px] font-semibold tracking-[-0.02em] text-[var(--landing-text)]'>
                {agent.title}
              </h2>
              <p className='mt-2 text-sm leading-relaxed text-[var(--landing-sub)]'>
                {agent.body}
              </p>
            </Link>
          ))}
        </div>

        <section className='mt-12 max-w-2xl'>
          <h2 className='text-2xl font-semibold tracking-[-0.03em]'>
            What works today
          </h2>
          <p className='mt-4 text-[var(--landing-sub)] leading-relaxed'>
            The main way to connect is the MCP connector at{' '}
            <code>https://www.budgetbrain.io/api/mcp</code>. You sign in with
            OAuth. No API key is needed. If the agent cannot use MCP, create a
            scoped API key in Settings. The{' '}
            <Link href='/docs' className='landing-link font-medium'>
              connect guide
            </Link>{' '}
            has the current steps, plan rules, and starter prompts.
          </p>
        </section>
      </article>
    </MarketingChrome>
  );
}
