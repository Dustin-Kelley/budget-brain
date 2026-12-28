import Link from 'next/link';

import { DocsSiteHeader } from '@/components/marketing/docs/DocsSiteHeader';
import { CopyBlock } from '@/components/marketing/api-docs/CopyBlock';

import '../landing.css';
import '../api-docs/docs.css';
import './connect-docs.css';

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://www.budgetbrain.io';

const STARTER_PROMPTS = [
  {
    title: 'Log transactions from a statement',
    body: `You are connected to Budget Brain via API. Read GET /api/v1/context/budget-month?month=January-2026 first. I will paste bank charges. For each one, match Food › Groceries or ask me, then POST a transaction with a fresh Idempotency-Key and external_id. Summarize what you logged and what is left in each envelope.`,
  },
  {
    title: 'Plan next month',
    body: `Read my budget context for March-2026. If the month is empty and I had a February plan, call copy-previous once. Help me set income and planned amounts on line items until left-to-budget is about zero. Explain each change before you write.`,
  },
  {
    title: 'Monthly check-in',
    body: `Read GET /api/v1/context/home?month=January-2026 and coach me: which groups are over plan, how much I have left to budget, and one suggestion to adjust planned amounts. Do not change data unless I say yes.`,
  },
  {
    title: 'Quick expense log',
    body: `I spent $42 on gas today. Read GET /api/v1/context/budget-month?month=<Current-Month-YYYY, e.g. January-2027> first, then log it under Transportation › Gas with kind expense for that month. Confirm the envelope balance after.`,
  },
] as const;

export function ConnectAgentDocsPage() {
  return (
    <div className='bb-landing bb-connect-docs flex min-h-[100dvh] flex-col'>
      <DocsSiteHeader active='connect' />

      <main className='landing-shell flex-1 py-10 md:py-14'>
        <div className='api-docs-prose max-w-none mb-10'>
          <p className='landing-pill inline-flex'>
            <span className='landing-pill-dot' aria-hidden />
            Bring your own agent
          </p>
          <h1 className='landing-h1 mt-4 text-left'>Connect your agent</h1>
          <p className='landing-sub mt-4 text-left max-w-2xl'>
            An <strong className='font-medium text-[var(--landing-text)]'>agent</strong> is an AI
            assistant like ChatGPT, Claude, or Grok that can take actions for you — including
            calling Budget Brain&apos;s API. We never run models on your household data; your
            agent runs on the subscription you already pay for.
          </p>
        </div>

        <div className='bb-connect-docs-grid gap-10'>
          <nav className='bb-connect-sidebar hidden lg:block' aria-label='On this page'>
            <a href='#what-works'>What works today</a>
            <a href='#mcp'>MCP (recommended)</a>
            <a href='#create-key'>API key (fallback)</a>
            <a href='#claude'>Claude</a>
            <a href='#chatgpt'>ChatGPT</a>
            <a href='#grok'>Grok</a>
            <a href='#prompts'>Starter prompts</a>
            <a href='#reference'>API reference</a>
          </nav>

          <div className='bb-connect-prose min-w-0'>
            <section id='what-works' className='bb-connect-section landing-reveal'>
              <h2>What works today</h2>
              <p>
                Budget Brain hosts a remote MCP server with OAuth so Claude and ChatGPT can connect
                without pasting a long-lived key. You can still use a personal API key when your
                client does not support OAuth. Start from the in-app{' '}
                <Link href='/onboarding?mode=connect' className='landing-link'>
                  Connect your agent
                </Link>{' '}
                flow or read the steps below.
              </p>
              <ul>
                <li>
                  Point your agent at{' '}
                  <a href='/llms.txt'>
                    <code>/llms.txt</code>
                  </a>{' '}
                  for house rules, formats, and workflows.
                </li>
                <li>
                  Use <code>{siteUrl}/api/v1</code> as the base URL for requests.
                </li>
                <li>
                  Read the{' '}
                  <Link href='/docs/api'>API reference</Link> for every route, scope, and example.
                </li>
              </ul>
            </section>

            <section id='mcp' className='bb-connect-section landing-reveal'>
              <h2>MCP (recommended)</h2>
              <p>
                Use Streamable HTTP MCP at{' '}
                <code>{siteUrl}/api/mcp</code> (same origin as <code>/mcp</code>). Sign in when
                prompted, pick scopes on the consent screen, and revoke access under Settings →
                Connected agents.
              </p>
              <h3 className='mt-8 mb-2 text-[15px] font-semibold'>Claude</h3>
              <ol className='list-decimal pl-5 space-y-2'>
                <li>Open Claude Settings → Connectors → Add custom connector.</li>
                <li>
                  MCP server URL:{' '}
                  <code className='text-[13px]'>{siteUrl}/api/mcp</code>
                </li>
                <li>Complete OAuth in the browser when Claude asks.</li>
              </ol>
              <h3 className='text-[15px] font-semibold mt-6 mb-2'>ChatGPT</h3>
              <ol className='list-decimal pl-5 space-y-2'>
                <li>Open ChatGPT Settings. Turn on developer mode if your workspace asks for it.</li>
                <li>Add a connector / MCP server with URL <code>{siteUrl}/api/mcp</code>.</li>
                <li>Sign in to Budget Brain and approve the scopes on the consent screen.</li>
              </ol>
            </section>

            <section id='create-key' className='bb-connect-section landing-reveal'>
              <h2>API key (fallback)</h2>
              <ol className='list-decimal pl-5 space-y-2'>
                <li>
                  <Link href='/login'>Sign in</Link> to Budget Brain.
                </li>
                <li>
                  Open <strong className='font-medium text-[var(--landing-text)]'>Settings → API keys</strong>.
                </li>
                <li>
                  Name the key (for example &quot;Claude at home&quot;) and choose scopes. Use{' '}
                  <code>budget:read</code> for coaching only; add <code>budget:write</code> when
                  you want the agent to log transactions or edit the plan.
                </li>
                <li>Copy the full key when shown — it will not appear again.</li>
                <li>Revoke keys anytime from the same screen if a device or prompt is compromised.</li>
              </ol>
              <CopyBlock
                code={`curl -s "${siteUrl}/api/v1/context/budget-month?month=January-2026" \\
  -H "Authorization: Bearer bb_live_YOUR_KEY"`}
              />
            </section>

            <section id='claude' className='bb-connect-section landing-reveal'>
              <h2>Claude (API key)</h2>
              <p>
                If you are not using the MCP connector, paste your scoped key and point Claude at{' '}
                <code>{siteUrl}/llms.txt</code> with <code>Authorization: Bearer …</code> on each
                request.
              </p>
            </section>

            <section id='chatgpt' className='bb-connect-section landing-reveal'>
              <h2>ChatGPT</h2>
              <p>
                In a Custom GPT or a regular chat with browsing/tools enabled, describe the Budget
                Brain API and share <code>/llms.txt</code>. If your setup can call the API over HTTPS,
                give it the base URL and bearer token. There is no official OpenAI connector yet —
                keep the key scoped and rotate it if you share prompts publicly.
              </p>
            </section>

            <section id='grok' className='bb-connect-section landing-reveal'>
              <h2>Grok</h2>
              <p>
                In Grok or another assistant that supports custom tools, load the same pattern:{' '}
                <code>/llms.txt</code> for rules, OpenAPI at{' '}
                <code>/api/v1/openapi.json</code> for routes, and your bearer key on every mutating
                call with an <code>Idempotency-Key</code> on POST creates.
              </p>
            </section>

            <section id='prompts' className='bb-connect-section landing-reveal'>
              <h2>Starter prompts</h2>
              <p>Copy one into your agent after the key is configured.</p>
              <div className='flex flex-col gap-4 mt-4'>
                {STARTER_PROMPTS.map((prompt) => (
                  <article key={prompt.title} className='bb-connect-prompt-card'>
                    <h3>{prompt.title}</h3>
                    <CopyBlock code={prompt.body} />
                  </article>
                ))}
              </div>
            </section>

            <section id='reference' className='bb-connect-section landing-reveal'>
              <h2>Developer reference</h2>
              <p>
                Full endpoint list, scopes, idempotency rules, and curl examples live in the{' '}
                <Link href='/docs/api'>API reference</Link>.
              </p>
            </section>
          </div>
        </div>
      </main>

      <footer className='bb-safe-bottom border-t border-[var(--landing-border)]'>
        <div className='landing-shell flex flex-col items-center justify-between gap-4 py-6 sm:flex-row'>
          <p className='text-xs text-[var(--landing-dim)]'>
            &copy; {new Date().getFullYear()} Budget Brain
          </p>
          <div className='flex flex-wrap justify-center gap-4 sm:justify-end'>
            <Link href='/welcome' className='landing-link text-xs'>
              Home
            </Link>
            <Link href='/security' className='landing-link text-xs'>
              Security
            </Link>
            <Link href='/privacy' className='landing-link text-xs'>
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}