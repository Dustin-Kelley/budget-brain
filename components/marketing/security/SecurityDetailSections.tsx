import Link from 'next/link';

type DetailSection = {
  title: string;
  children: React.ReactNode;
};

const linkClass =
  'font-medium text-[var(--landing-indigo)] underline underline-offset-4 hover:text-[var(--landing-indigo-hover)]';

const codeClass =
  'rounded bg-[color-mix(in_srgb,var(--landing-border)_60%,transparent)] px-1.5 py-0.5 text-[13px] text-[var(--landing-text)]';

const SECTIONS: DetailSection[] = [
  {
    title: 'API keys',
    children: (
      <>
        <p>
          Keys you create in Settings use the <code className={codeClass}>bb_live_</code> prefix.
          Only a SHA-256 hash and a short prefix are stored — not the full secret. You choose scopes
          (such as read or write budget, debts, profile) when creating a key. Revoking a key sets{' '}
          <code className={codeClass}>revoked_at</code> so it no longer authenticates.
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
    children: (
      <>
        <p>
          The MCP server is at{' '}
          <code className={codeClass}>https://www.budgetbrain.io/api/mcp</code> (Streamable HTTP).
          Connectors use OAuth 2.1 with PKCE: you sign in, then the consent screen lists permissions
          with checkboxes so you can allow or deny individual scopes before approving. Connected
          agents appear under Settings → Connected agents, where you can revoke access.
        </p>
        <p>
          Technical setup is on{' '}
          <Link href='/docs' className={linkClass}>
            Connect your agent
          </Link>{' '}
          and the{' '}
          <Link href='/docs/api' className={linkClass}>
            API reference
          </Link>
          .
        </p>
      </>
    ),
  },
  {
    title: 'Activity log and undo',
    children: (
      <p>
        Household activity records meaningful changes with who performed them (you or a labeled
        agent). On the Activity screen, eligible agent writes can be undone when the underlying
        record has not changed since — restoring a stored snapshot. That gives you a safety rail when
        experimenting with agents.
      </p>
    ),
  },
  {
    title: 'What we do not claim',
    children: (
      <p>
        This page does not state SOC 2, ISO, PCI, or other certifications, and it does not describe
        independent security audits. We do not document provider-side encryption algorithms or key
        management beyond what Supabase and Vercel publish in their own documentation. Features
        described only in planning documents — such as Plaid bank link — are not part of the current
        shipped app.
      </p>
    ),
  },
];

export function SecurityDetailSections() {
  return (
    <>
      {SECTIONS.map((section) => (
        <section key={section.title} className='space-y-3'>
          <h2 className='text-xl font-semibold text-[var(--landing-text)]'>{section.title}</h2>
          <div className='space-y-3 text-sm leading-relaxed sm:text-[15px]'>{section.children}</div>
        </section>
      ))}
    </>
  );
}