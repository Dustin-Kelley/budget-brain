import Link from 'next/link';

const sections = [
  {
    title: 'What we build for',
    body: (
      <>
        <p>
          Budget Brain helps households plan and track money with zero-based budgeting. You sign in
          with email, enter your own account balances, and optionally connect AI agents through MCP
          or API keys. We do not ask for bank login credentials, and automatic bank linking is not
          part of the current product.
        </p>
      </>
    ),
  },
  {
    title: 'Sign-in and sessions',
    body: (
      <>
        <p>
          Authentication uses Supabase Auth with passwordless email: you receive a one-time code (and
          sometimes a magic link) instead of setting a password in Budget Brain. Sessions are
          managed by the auth provider and your browser cookies on the app origin — use one
          consistent hostname (for example <code className='text-foreground'>localhost</code> in
          local dev) so cookies are not split.
        </p>
      </>
    ),
  },
  {
    title: 'Where data lives',
    body: (
      <>
        <p>
          Your budget, transactions, accounts, debts, and household membership are stored in
          PostgreSQL on{' '}
          <a
            href='https://supabase.com/docs/guides/database/overview'
            className='text-primary underline underline-offset-4'
            rel='noopener noreferrer'
            target='_blank'
          >
            Supabase
          </a>
          . The web application is deployed on{' '}
          <a
            href='https://vercel.com/docs/security/encryption'
            className='text-primary underline underline-offset-4'
            rel='noopener noreferrer'
            target='_blank'
          >
            Vercel
          </a>{' '}
          (see <code className='text-foreground'>vercel.json</code> in the project). Traffic to the
          production site is served over HTTPS.
        </p>
      </>
    ),
  },
  {
    title: 'Household isolation in the database',
    body: (
      <>
        <p>
          Database migrations enable row level security (RLS) on household data — including budget
          tables, ledger accounts and transactions, debts, API keys, OAuth connections, and the
          household activity log. Policies tie rows to the signed-in user&apos;s household so one
          household cannot read another&apos;s rows through the standard application database role.
        </p>
        <p>
          Server-side agent and MCP routes authenticate your request, then run database work with
          your user identity so the same RLS rules apply.
        </p>
      </>
    ),
  },
  {
    title: 'API keys',
    body: (
      <>
        <p>
          Keys you create in Settings use the <code className='text-foreground'>bb_live_</code>{' '}
          prefix. Only a SHA-256 hash and a short prefix are stored — not the full secret. You
          choose scopes (such as read or write budget, debts, profile) when creating a key. Revoking
          a key sets <code className='text-foreground'>revoked_at</code> so it no longer
          authenticates.
        </p>
        <p>
          OAuth-based agent connections mint a derived key for attribution; revoking the connection
          in Settings removes MCP access for that client.
        </p>
      </>
    ),
  },
  {
    title: 'MCP and OAuth',
    body: (
      <>
        <p>
          The MCP server is at{' '}
          <code className='text-foreground'>https://www.budgetbrain.io/api/mcp</code> (Streamable
          HTTP). Connectors use OAuth 2.1 with PKCE: you sign in, then the consent screen lists
          permissions with checkboxes so you can allow or deny individual scopes before approving.
          Connected agents appear under Settings → Connected agents, where you can revoke access.
        </p>
        <p>
          Technical setup is documented on{' '}
          <Link href='/docs' className='text-primary underline underline-offset-4'>
            Connect your agent
          </Link>{' '}
          and{' '}
          <Link href='/docs/api' className='text-primary underline underline-offset-4'>
            API reference
          </Link>
          .
        </p>
      </>
    ),
  },
  {
    title: 'Activity log and undo',
    body: (
      <>
        <p>
          Household activity records meaningful changes with who performed them (you or a labeled
          agent). On the Activity screen, eligible agent writes can be undone when the underlying
          record has not changed since — restoring a stored snapshot. That gives you a safety rail
          when experimenting with agents.
        </p>
      </>
    ),
  },
  {
    title: 'What we do not claim',
    body: (
      <>
        <p>
          This page does not state SOC 2, ISO, PCI, or other certifications, and it does not
          describe independent security audits. We do not document provider-side encryption
          algorithms or key management beyond what Supabase and Vercel publish in their own
          documentation. Features described only in planning documents — such as Plaid bank link —
          are not part of the current shipped app.
        </p>
      </>
    ),
  },
  {
    title: 'More policies',
    body: (
      <>
        <p>
          See the{' '}
          <Link href='/privacy' className='text-primary underline underline-offset-4'>
            Privacy Policy
          </Link>{' '}
          for data collection and deletion, and{' '}
          <Link href='/support' className='text-primary underline underline-offset-4'>
            Support
          </Link>{' '}
          for security questions or account help.
        </p>
      </>
    ),
  },
];

export function SecurityContent() {
  return (
    <div className='prose prose-neutral max-w-none space-y-10'>
      {sections.map((section) => (
        <section key={section.title}>
          <h2 className='mb-3 text-xl font-semibold text-foreground'>{section.title}</h2>
          <div className='space-y-3 text-muted-foreground leading-relaxed [&_p+p]:mt-3'>
            {section.body}
          </div>
        </section>
      ))}
    </div>
  );
}