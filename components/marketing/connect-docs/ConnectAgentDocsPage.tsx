import Link from 'next/link';

import { DocsSiteHeader } from '@/components/marketing/docs/DocsSiteHeader';
import { CopyBlock } from '@/components/marketing/api-docs/CopyBlock';
import { BUDGET_BRAIN_MCP_URL } from '@/lib/compare/competitors';
import { SITE_URL } from '@/lib/seo/site';

import '../landing.css';
import '../api-docs/docs.css';
import './connect-docs.css';

const STARTER_PROMPTS = [
  {
    title: 'Log transactions from a statement',
    body: `You are connected to Budget Brain. Read the current month first. I will paste bank charges. For each one, match Food › Groceries or ask me, then log the transaction. Summarize what you logged and what is left in each envelope.`,
  },
  {
    title: 'Plan next month',
    body: `Read my Budget Brain plan for March-2026. If the month is empty and I had a February plan, copy that plan once. Help me set income and envelope amounts until left-to-budget is about zero. Explain each change before you write.`,
  },
  {
    title: 'Monthly check-in',
    body: `Read my current Budget Brain month and coach me: which groups are over plan, how much I have left to budget, and one suggestion to adjust planned amounts. Do not change data unless I say yes.`,
  },
  {
    title: 'Quick expense log',
    body: `I spent $42 on gas today. Read my current Budget Brain month first, then log it under Transportation › Gas. Confirm the envelope balance after.`,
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
            assistant like ChatGPT, Claude, or Grok that can take actions for you, including
            reading and updating Budget Brain. Connect with the MCP URL and OAuth sign-in. Use an
            API key only if the agent cannot use MCP. We never run models on your household data.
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
                Budget Brain hosts a remote MCP server with OAuth so Claude, ChatGPT, and Grok can
                connect without pasting a long-lived key. You can still use a personal API key when
                your client does not support MCP. Start from the in-app{' '}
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
                  Use <code>{SITE_URL}/api/v1</code> as the base URL for requests.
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
                <code>{BUDGET_BRAIN_MCP_URL}</code> (same origin as <code>/mcp</code>). Sign in when
                prompted, pick scopes on the consent screen, and revoke access under Settings →
                Connected agents.
              </p>
              <h3 className='mt-8 mb-2 text-[15px] font-semibold'>Claude</h3>
              <ol className='list-decimal pl-5 space-y-2'>
                <li>Open Claude Settings → Connectors → Add custom connector.</li>
                <li>
                  MCP server URL:{' '}
                  <code className='text-[13px]'>{BUDGET_BRAIN_MCP_URL}</code>
                </li>
                <li>Complete OAuth in the browser when Claude asks.</li>
              </ol>
              <h3 className='text-[15px] font-semibold mt-6 mb-2'>ChatGPT</h3>
              <ol className='list-decimal pl-5 space-y-2'>
                <li>On ChatGPT web, open Plugins, then Add custom MCP server.</li>
                <li>
                  MCP server URL:{' '}
                  <code className='text-[13px]'>{BUDGET_BRAIN_MCP_URL}</code>
                </li>
                <li>Sign in to Budget Brain and approve the scopes on the consent screen.</li>
              </ol>
              <p className='mt-4'>
                OpenAI’s Help Center says custom MCP connections and full MCP support are for
                ChatGPT Business and Enterprise/Edu on the web, not mobile. It does not list Free,
                Go, Plus, or Pro. The pricing page lists Developer mode (beta) for Plus and Pro,
                but it does not say that mode adds a custom MCP server. If ChatGPT cannot add the
                connector, use an API key.{' '}
                <a
                  href='https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt'
                  className='landing-link'
                >
                  ChatGPT MCP help
                </a>
                .{' '}
                <a href='https://chatgpt.com/pricing' className='landing-link'>
                  ChatGPT pricing
                </a>
                .
              </p>
              <h3 className='text-[15px] font-semibold mt-6 mb-2'>Grok</h3>
              <ol className='list-decimal pl-5 space-y-2'>
                <li>Go to grok.com/connectors, choose New Connector, then Custom.</li>
                <li>
                  MCP server URL:{' '}
                  <code className='text-[13px]'>{BUDGET_BRAIN_MCP_URL}</code>
                </li>
                <li>Complete the sign-in Grok asks for.</li>
              </ol>
              <p className='mt-4'>
                Grok’s docs say connectors are available to all Grok users. On Business and
                Enterprise, a team admin must add the connector first.{' '}
                <a href='https://docs.grok.com/grok/connectors' className='landing-link'>
                  Grok connectors
                </a>
                .{' '}
                <a
                  href='https://docs.grok.com/grok/connector-management'
                  className='landing-link'
                >
                  Grok connector management
                </a>
                .
              </p>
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
                code={`curl -s "${SITE_URL}/api/v1/context/budget-month?month=January-2026" \\
  -H "Authorization: Bearer bb_live_YOUR_KEY"`}
              />
            </section>

            <section id='claude' className='bb-connect-section landing-reveal'>
              <h2>Claude</h2>
              <p>
                Claude’s Help Center says custom remote MCP connectors work on Free, Pro, Max,
                Ultra, Team, and Enterprise. Free accounts can add one custom connector. On Team
                and Enterprise, an owner adds the connector first.{' '}
                <a
                  href='https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp'
                  className='landing-link'
                >
                  Claude custom connectors help
                </a>
                . If you are not using MCP, paste a scoped key and point Claude at{' '}
                <code>{SITE_URL}/llms.txt</code> with <code>Authorization: Bearer …</code> on each
                request.
              </p>
            </section>

            <section id='chatgpt' className='bb-connect-section landing-reveal'>
              <h2>ChatGPT</h2>
              <p>
                Prefer the MCP connector above. If ChatGPT cannot add it, use a Custom GPT or a
                chat that can call HTTPS APIs. Share <code>/llms.txt</code>, the API base URL, and
                a scoped bearer key. Keep the key scoped and rotate it if you share prompts
                publicly.
              </p>
            </section>

            <section id='grok' className='bb-connect-section landing-reveal'>
              <h2>Grok</h2>
              <p>
                Prefer the MCP connector above. If Grok cannot add it, load{' '}
                <code>/llms.txt</code> for rules, OpenAPI at{' '}
                <code>/api/v1/openapi.json</code> for routes, and a bearer key on every mutating
                call with an <code>Idempotency-Key</code> on POST creates.
              </p>
            </section>

            <section id='prompts' className='bb-connect-section landing-reveal'>
              <h2>Starter prompts</h2>
              <p>Copy one into your agent after it is connected.</p>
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
            <Link href='/privacy' className='landing-link text-xs'>
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}