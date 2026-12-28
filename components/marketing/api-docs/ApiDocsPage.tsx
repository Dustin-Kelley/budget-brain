import Link from 'next/link';

import { Wordmark } from '@/components/ui/wordmark';
import {
  API_BASE_PATH,
  API_CONVENTIONS,
  PROBLEM_STATUSES,
  QUICK_START_CURL,
  SCOPE_DETAILS,
  endpointsByGroup,
  type ApiDocEndpoint,
} from '@/lib/api/publicDocs';

import '../landing.css';
import './docs.css';
import { CopyBlock } from './CopyBlock';
import { InlineCodeText } from './InlineCodeText';

function endpointPathLabel(endpoint: ApiDocEndpoint) {
  if (endpoint.pathDisplay) return endpoint.pathDisplay;
  return `${API_BASE_PATH}${endpoint.path}`;
}

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://www.budgetbrain.io';

function MethodBadge({ method }: { method: ApiDocEndpoint['method'] }) {
  return <span className='api-docs-method'>{method}</span>;
}

function EndpointCard({ endpoint }: { endpoint: ApiDocEndpoint }) {
  return (
    <article id={endpoint.id} className='api-docs-card'>
      <div className='flex flex-wrap items-center gap-2'>
        <MethodBadge method={endpoint.method} />
        <code className='api-docs-path'>{endpointPathLabel(endpoint)}</code>
      </div>
      <p className='mt-2 text-sm text-[var(--landing-text)]'>{endpoint.summary}</p>
      <div className='api-docs-meta'>
        {endpoint.auth ? (
          <p>
            <strong className='text-[var(--landing-text)]'>Permission needed (scope):</strong>{' '}
            <code>{endpoint.scope}</code>
            {endpoint.idempotent ? (
              <>
                {' '}
                · <strong className='text-[var(--landing-text)]'>Safe retry:</strong> include an{' '}
                <code>Idempotency-Key</code> header (UUID v4) on every create
              </>
            ) : null}
          </p>
        ) : (
          <p>
            <strong className='text-[var(--landing-text)]'>Public</strong> — you do not need an API
            key
          </p>
        )}
        {endpoint.params ? (
          <p className='mt-1'>
            <InlineCodeText text={endpoint.params} />
          </p>
        ) : null}
        {endpoint.body ? (
          <p className='mt-1'>
            <strong className='text-[var(--landing-text)]'>Body:</strong>{' '}
            <InlineCodeText text={endpoint.body} />
          </p>
        ) : null}
      </div>
      <p className='mt-3 text-xs font-medium uppercase tracking-wide text-[var(--landing-dim)]'>
        Example request
      </p>
      <CopyBlock code={endpoint.exampleRequest} />
      <p className='mt-3 text-xs font-medium uppercase tracking-wide text-[var(--landing-dim)]'>
        Example response
      </p>
      <CopyBlock code={endpoint.exampleResponse} />
    </article>
  );
}

export function ApiDocsPage() {
  const grouped = endpointsByGroup();

  return (
    <div className='bb-landing bb-api-docs flex min-h-[100dvh] flex-col'>
      <header className='bb-safe-top sticky top-0 z-50 border-b border-[var(--landing-border)] bg-[color-mix(in_srgb,var(--landing-bg)_92%,transparent)] backdrop-blur-md'>
        <div className='landing-shell flex h-14 items-center justify-between md:h-16'>
          <Link href='/welcome' className='text-[var(--landing-text)] hover:no-underline'>
            <Wordmark
              iconSize={28}
              className='text-[var(--landing-text)]'
              textClassName='text-[15px] font-semibold tracking-[-0.035em] md:text-[16px]'
            />
          </Link>
          <div className='flex items-center gap-3 md:gap-4'>
            <Link href='/docs/api' className='landing-link hidden text-sm md:inline'>
              API
            </Link>
            <Link href='/login' className='landing-btn-outline' data-slot='button'>
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className='landing-shell flex-1 py-10 md:py-14'>
        <div className='api-docs-prose max-w-none mb-10'>
          <p className='landing-pill inline-flex'>
            <span className='landing-pill-dot' aria-hidden />
            Agent HTTP API
          </p>
          <h1 className='landing-h1 mt-4 text-left'>Budget Brain API</h1>
          <p className='landing-sub mt-4 text-left max-w-2xl'>
            You can read and update your budget, transactions, and debts from your own script,
            spreadsheet connector, or AI assistant. You use a personal API key that only sees your
            household — the same numbers as in the app.
          </p>
          <p className='mt-4 text-[0.9375rem] leading-relaxed text-[var(--landing-sub)] max-w-2xl'>
            An API key is a long secret string you create in Settings. Each key has scopes
            (permissions) that say what it may read or change.
          </p>
        </div>

        <div className='api-docs-layout'>
          <nav className='api-docs-nav hidden md:block' aria-label='On this page'>
            <a href='#quick-start'>Quick start</a>
            <a href='#overview'>Overview</a>
            <a href='#authentication'>API keys</a>
            <a href='#scopes'>Scopes</a>
            <a href='#conventions'>Conventions</a>
            <a href='#errors'>Errors</a>
            <a href='#idempotency'>Idempotency</a>
            <a href='#agents'>For agents</a>
            {grouped.map(({ group, endpoints }) => (
              <div key={group}>
                <div className='nav-group'>{group}</div>
                {endpoints.map((ep) => (
                  <a key={ep.id} href={`#${ep.id}`}>
                    {ep.method} {ep.path.replace('/{month}', '')}
                  </a>
                ))}
              </div>
            ))}
          </nav>

          <div className='api-docs-prose min-w-0'>
            <section id='quick-start' className='api-docs-section'>
              <h2>Quick start</h2>
              <ol className='list-decimal pl-5 space-y-2'>
                <li>
                  <Link href='/login'>Sign in</Link>, open Settings → API keys, and create a key.
                  Copy it right away — you only see the full token once.
                </li>
                <li>
                  Choose scopes (permissions). Budget and debts read/write are on by default. Turn
                  off anything the tool should not do.
                </li>
                <li>
                  Send your first request with the key in the header. This loads your budget for
                  one month:
                </li>
              </ol>
              <CopyBlock code={QUICK_START_CURL} />
              <p className='mt-4'>
                <strong className='text-[var(--landing-text)]'>For AI agents:</strong> read{' '}
                <a href='/llms.txt'>
                  <code>/llms.txt</code>
                </a>{' '}
                for a short index, and{' '}
                <code>
                  {API_BASE_PATH}/openapi.json
                </code>{' '}
                for a machine-readable route list.
              </p>
            </section>

            <section id='overview' className='api-docs-section'>
              <h2>Overview</h2>
              <p>
                All routes live under <code>{API_BASE_PATH}</code> on the same site as the app. In
                production that is{' '}
                <code>
                  {siteUrl}
                  {API_BASE_PATH}
                </code>
                .
              </p>
              <p>
                Your household is the group of people who share one budget. Every key is tied to
                one household and cannot see another.
              </p>
              <p>
                Not available in this API version: bank linking, the ledger, resetting a month,
                overwriting rollover, household invites, avatar upload, undo history, or OAuth sign-in.
              </p>
            </section>

            <section id='authentication' className='api-docs-section'>
              <h2>API keys</h2>
              <p>
                You create keys in the app. There is no separate developer signup. Treat each key
                like a password — anyone with it can do whatever its scopes allow.
              </p>
              <ol className='list-decimal pl-5 space-y-2'>
                <li>Sign in at {siteUrl.replace(/^https?:\/\//, '')}.</li>
                <li>Open Settings → API keys.</li>
                <li>Name the key and choose scopes.</li>
                <li>Click Create key and copy the token immediately.</li>
              </ol>
              <p>
                Revoke keys you no longer need on the same screen. Revoked keys answer with{' '}
                <code>401</code>.
              </p>
              <h3>Headers on every request</h3>
              <CopyBlock
                code={`Authorization: Bearer bb_live_…\nContent-Type: application/json   # for POST and PATCH`}
              />
              <p>
                Live keys start with <code>bb_live_</code>. Test keys use <code>bb_test_</code>. You
                can also create or revoke keys through the API when your key includes{' '}
                <code>profile:write</code>.
              </p>
            </section>

            <section id='scopes' className='api-docs-section'>
              <h2>Scopes (permissions)</h2>
              <p>
                A scope is one permission bucket on your key. The API checks the scope on each
                route before it runs your request.
              </p>
              <table className='api-docs-scope-table'>
                <thead>
                  <tr>
                    <th>Scope</th>
                    <th>Meaning</th>
                  </tr>
                </thead>
                <tbody>
                  {SCOPE_DETAILS.map((scope) => (
                    <tr key={scope.id}>
                      <td>
                        <code>{scope.id}</code>
                      </td>
                      <td>
                        <span className='text-[var(--landing-text)]'>{scope.label}</span>
                        <br />
                        {scope.detail}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section id='conventions' className='api-docs-section'>
              <h2>Conventions</h2>
              <ul>
                <li>
                  <InlineCodeText text={API_CONVENTIONS.month} />
                </li>
                <li>
                  <InlineCodeText text={API_CONVENTIONS.money} />
                </li>
                <li>
                  <InlineCodeText text={API_CONVENTIONS.timezone} />
                </li>
                <li>
                  <InlineCodeText text={API_CONVENTIONS.bodyLimit} />
                </li>
                <li>
                  <InlineCodeText text={API_CONVENTIONS.successType} />
                </li>
                <li>
                  <InlineCodeText text={API_CONVENTIONS.errorType} />
                </li>
                <li>
                  <InlineCodeText text={API_CONVENTIONS.headers} />
                </li>
                <li>{API_CONVENTIONS.noRateLimit}</li>
              </ul>
            </section>

            <section id='errors' className='api-docs-section'>
              <h2>When something goes wrong</h2>
              <p>
                Failed requests return a problem JSON object with <code>type</code>,{' '}
                <code>title</code>, <code>status</code>, and <code>detail</code>. Many errors also
                include <code>request_id</code> for support. Field mistakes add an{' '}
                <code>errors</code> array with <code>field</code> and <code>message</code>.
              </p>
              <table className='api-docs-scope-table'>
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Type slug</th>
                    <th>What happened and what to do</th>
                  </tr>
                </thead>
                <tbody>
                  {PROBLEM_STATUSES.map((row) => (
                    <tr key={`${row.status}-${row.slug}`}>
                      <td>{row.status}</td>
                      <td>
                        <code>{row.slug}</code>
                      </td>
                      <td>
                        <InlineCodeText text={row.when} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section id='idempotency' className='api-docs-section'>
              <h2>Idempotency keys (safe retries)</h2>
              <p>
                When you <code>POST</code> to create something, you must send an{' '}
                <code>Idempotency-Key</code> header. Use a new UUID v4 for each new create. If your
                network drops, you can retry the same request with the same key and body — you get
                the same result, not a duplicate row.
              </p>
              <p>
                If you reuse a key with different JSON, you get <code>409 idempotency-conflict</code>.
              </p>
              <p>
                Transactions can also use <code>external_id</code> (your own id from a bank export,
                up to 200 characters). If that id already exists in your household, the API returns
                the existing transaction with <code>200</code>.
              </p>
              <CopyBlock
                code={`Idempotency-Key: 11111111-1111-4111-8111-111111111111`}
              />
            </section>

            <section id='agents' className='api-docs-section'>
              <h2>For AI agents</h2>
              <p>
                Start with{' '}
                <a href='/llms.txt'>
                  <code>{siteUrl}/llms.txt</code>
                </a>{' '}
                — plain text, easy to parse. For a full route list use{' '}
                <code>
                  {siteUrl}
                  {API_BASE_PATH}/openapi.json
                </code>
                . Read a month with <code>context/budget-month</code> before you change data. Use
                write scopes only when you need them, and a fresh idempotency key on every create.
              </p>
            </section>

            {grouped.map(({ group, intro, endpoints }) => (
              <section
                key={group}
                id={`group-${group.toLowerCase().replace(/\s+/g, '-')}`}
                className='api-docs-section mt-12'
              >
                <h2>{group}</h2>
                <p>{intro}</p>
                {endpoints.map((endpoint) => (
                  <EndpointCard key={endpoint.id} endpoint={endpoint} />
                ))}
              </section>
            ))}
          </div>
        </div>
      </main>

      <footer className='bb-safe-bottom border-t border-[var(--landing-border)]'>
        <div className='landing-shell flex flex-col items-center justify-between gap-4 py-6 sm:flex-row'>
          <p className='text-xs text-[var(--landing-dim)]'>
            &copy; {new Date().getFullYear()} Budget Brain
          </p>
          <div className='flex gap-4'>
            <Link href='/welcome' className='landing-link text-xs'>
              Home
            </Link>
            <Link href='/privacy' className='landing-link text-xs'>
              Privacy
            </Link>
            <Link href='/support' className='landing-link text-xs'>
              Support
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}