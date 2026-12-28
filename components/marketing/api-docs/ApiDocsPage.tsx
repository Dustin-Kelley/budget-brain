import Link from 'next/link';

import { Wordmark } from '@/components/ui/wordmark';
import {
  API_BASE_PATH,
  API_CONVENTIONS,
  PROBLEM_STATUSES,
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
            <strong className='text-[var(--landing-text)]'>Scope:</strong>{' '}
            <code>{endpoint.scope}</code>
            {endpoint.idempotent ? (
              <>
                {' '}
                · <strong className='text-[var(--landing-text)]'>Idempotent create</strong> (send{' '}
                <code>Idempotency-Key</code>)
              </>
            ) : null}
          </p>
        ) : (
          <p>
            <strong className='text-[var(--landing-text)]'>Public</strong> — no API key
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
            Read and update your household envelope budget with a personal API key. Built for
            financial advisors, automations, and AI assistants — same data as the app, scoped to your
            household.
          </p>
        </div>

        <div className='api-docs-layout'>
          <nav className='api-docs-nav hidden md:block' aria-label='On this page'>
            <a href='#overview'>Overview</a>
            <a href='#authentication'>Authentication</a>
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
            <section id='overview' className='api-docs-section'>
              <h2>Overview</h2>
              <p>
                The API is versioned at <code>{API_BASE_PATH}</code> on the same origin as the web
                app. Production base URL:{' '}
                <code>
                  {siteUrl}
                  {API_BASE_PATH}
                </code>
                .
              </p>
              <ul>
                <li>
                  <strong className='text-[var(--landing-text)]'>Humans:</strong> create a key under{' '}
                  <Link href='/login'>Sign in</Link> → Settings → API keys.
                </li>
                <li>
                  <strong className='text-[var(--landing-text)]'>Agents:</strong> fetch{' '}
                  <a href='/llms.txt'>
                    <code>/llms.txt</code>
                  </a>{' '}
                  or{' '}
                  <code>
                    {API_BASE_PATH}/openapi.json
                  </code>
                  , then call <code>GET {API_BASE_PATH}/context/budget-month?month=…</code> to
                  load context.
                </li>
              </ul>
              <p>
                Not in this version: linked bank accounts, the ledger, month reset, rollover
                overwrite, household invites, avatar upload, audit undo, or OAuth.
              </p>
            </section>

            <section id='authentication' className='api-docs-section'>
              <h2>Getting a key</h2>
              <ol>
                <li>Sign in at {siteUrl.replace(/^https?:\/\//, '')}.</li>
                <li>Open Settings → API keys.</li>
                <li>Name the key and choose scopes (budget and debts are selected by default).</li>
                <li>Select Create key and copy the token immediately — it is shown once.</li>
              </ol>
              <p>
                Store the key like a password. Revoke it from the same screen when you are done.
                Revoked keys return <code>401</code>.
              </p>
              <h3>Request header</h3>
              <CopyBlock
                code={`Authorization: Bearer bb_live_…\nContent-Type: application/json   # for POST and PATCH`}
              />
              <p>
                Tokens match <code>bb_live_…</code> or <code>bb_test_…</code>. You can also create
                or revoke keys via <code>POST</code> / <code>DELETE {API_BASE_PATH}/api-keys</code>{' '}
                when your key has <code>profile:write</code>.
              </p>
            </section>

            <section id='scopes' className='api-docs-section'>
              <h2>Scopes</h2>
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
              <h2>Errors and status codes</h2>
              <p>
                Problem responses include <code>type</code>, <code>title</code>, <code>status</code>,{' '}
                <code>detail</code>, and often <code>request_id</code>. Validation failures add{' '}
                <code>errors: [{`{ field, message }`}]</code>.
              </p>
              <table className='api-docs-scope-table'>
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Type slug</th>
                    <th>When</th>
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
              <h2>Idempotency</h2>
              <p>
                All <code>POST</code> routes that create a resource require an{' '}
                <code>Idempotency-Key</code> header with a UUID v4. Retrying the same key with the
                same JSON body replays the saved response. Reusing the key with a different body
                returns <code>409 idempotency-conflict</code>.
              </p>
              <p>
                Budget transactions also accept <code>external_id</code> for deduplication across
                keys: a duplicate in the household returns <code>200</code> with the existing row.
              </p>
              <CopyBlock
                code={`Idempotency-Key: 11111111-1111-4111-8111-111111111111`}
              />
            </section>

            <section id='agents' className='api-docs-section'>
              <h2>For AI agents</h2>
              <p>
                Machine-readable index:{' '}
                <a href='/llms.txt'>
                  <code>{siteUrl}/llms.txt</code>
                </a>{' '}
                (plain text). OpenAPI:{' '}
                <code>
                  {siteUrl}
                  {API_BASE_PATH}/openapi.json
                </code>
                . Start reads with budget month context, then mutate with write scopes and fresh
                idempotency keys.
              </p>
            </section>

            {grouped.map(({ group, endpoints }) => (
              <section
                key={group}
                id={`group-${group.toLowerCase().replace(/\s+/g, '-')}`}
                className='api-docs-section mt-12'
              >
                <h2>{group}</h2>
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