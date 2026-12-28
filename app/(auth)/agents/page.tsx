import Link from 'next/link';

import { MarketingChrome } from '@/components/marketing/MarketingChrome';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd, siteGraphJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-static';

export const metadata = pageMetadata({
  title: 'Use with ChatGPT, Claude, or Grok',
  description:
    'Connect ChatGPT, Claude, or Grok to Budget Brain with a scoped API key. Your agent can read and update the same zero-based budget you edit in the app.',
  path: '/agents',
});

const AGENTS = [
  {
    href: '/use-with-chatgpt',
    title: 'ChatGPT',
    body: 'Use a Custom GPT or a chat that can call HTTPS APIs. Share your key, /llms.txt, and the API base URL.',
  },
  {
    href: '/use-with-claude',
    title: 'Claude',
    body: 'Paste the key instructions in the first message. Tell Claude to read /llms.txt and send the bearer token on each request.',
  },
  {
    href: '/use-with-grok',
    title: 'Grok',
    body: 'Give Grok /llms.txt, the OpenAPI document, and your bearer key. Creates need an Idempotency-Key.',
  },
] as const;

export default function AgentsPage() {
  return (
    <MarketingChrome active='/agents'>
      <JsonLd
        data={[
          ...siteGraphJsonLd(),
          breadcrumbJsonLd([
            { name: 'Home', path: '/welcome' },
            { name: 'Agents', path: '/agents' },
          ]),
        ]}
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
            There is no one-click connector yet. You create a scoped API key in
            Settings and give it to your agent. An MCP server is on the way.
            Until then, the{' '}
            <Link href='/docs' className='landing-link font-medium'>
              connect guide
            </Link>{' '}
            has the current steps and starter prompts.
          </p>
        </section>
      </article>
    </MarketingChrome>
  );
}
