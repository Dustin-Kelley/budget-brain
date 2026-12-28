import Link from 'next/link';
import {
  Database,
  EyeOff,
  Key,
  Lock,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { LegalPageShell } from '@/components/marketing/legal/LegalPageShell';

const PILLARS: {
  title: string;
  body: string;
  icon: LucideIcon;
}[] = [
  {
    icon: Lock,
    title: 'Encryption in transit',
    body: 'Traffic between your browser and Budget Brain uses HTTPS. Database traffic to Supabase is encrypted the same way.',
  },
  {
    icon: Users,
    title: 'Household isolation',
    body: 'Every budget row is tied to a household_id. Row Level Security in Postgres ensures members only see their own household data.',
  },
  {
    icon: ShieldCheck,
    title: 'Scoped agent access',
    body: 'API keys and OAuth connections are limited to read and/or write scopes you choose. Revoke access anytime in Settings.',
  },
  {
    icon: Key,
    title: 'Passwordless sign-in',
    body: 'We use email one-time codes — no passwords stored on our side. Sessions are managed by Supabase Auth.',
  },
  {
    icon: EyeOff,
    title: 'No data selling',
    body: 'We do not sell or broker your financial data. Error reports may go to Sentry for stability only, not ads.',
  },
  {
    icon: Database,
    title: 'You can leave',
    body: 'Request account deletion by email and we remove household data. Export your plan through normal app views today.',
  },
];

export function SecurityTrustPage() {
  return (
    <LegalPageShell
      variant='landing'
      title='Security & trust'
      subtitle={<>Last updated: March 10, 2026</>}
    >
      <p className='text-lg text-[var(--landing-sub)]'>
        Budget Brain is built for households who want an envelope budget their agent can help
        with — without giving up visibility or control. This page summarizes how we protect data
        and what you can do yourself.
      </p>

      <div className='grid gap-4 sm:grid-cols-2'>
        {PILLARS.map(({ icon: Icon, title, body }) => (
          <article
            key={title}
            className='landing-step-card rounded-xl border border-[var(--landing-border)] bg-[var(--landing-card)] p-5'
          >
            <PillarIcon Icon={Icon} />
            <h2 className='mt-4 text-[17px] font-semibold tracking-[-0.02em] text-[var(--landing-text)]'>
              {title}
            </h2>
            <p className='mt-2 text-sm leading-relaxed'>{body}</p>
          </article>
        ))}
      </div>

      <section className='space-y-3'>
        <h2 className='text-xl font-semibold text-[var(--landing-text)]'>What we store</h2>
        <p>
          Account email, optional name, household membership, your envelope plan (income, groups,
          line items, amounts), transactions you enter, debts, linked accounts metadata, API key
          labels and prefixes (not secrets), and agent activity summaries. We do not store bank
          passwords or run background bank scrapers in the current product.
        </p>
      </section>

      <section className='space-y-3'>
        <h2 className='text-xl font-semibold text-[var(--landing-text)]'>
          Row Level Security &amp; household_id
        </h2>
        <p>
          Supabase Postgres policies require a signed-in user and match rows on{' '}
          <code className='rounded bg-[color-mix(in_srgb,var(--landing-border)_60%,transparent)] px-1.5 py-0.5 text-[13px] text-[var(--landing-text)]'>
            household_id
          </code>
          . API and MCP requests resolve the key or OAuth token to a single household before any
          query runs. Cross-household reads are denied at the database layer, not only in app code.
        </p>
      </section>

      <section className='space-y-3'>
        <h2 className='text-xl font-semibold text-[var(--landing-text)]'>Agents &amp; API keys</h2>
        <p>
          You bring the AI assistant. Budget Brain exposes a scoped HTTP API and MCP server so your
          agent can read months, log transactions, or move money between envelopes when you allow
          write access. Every change also appears in the app and in the household Activity feed;
          many agent writes can be undone there. See the{' '}
          <Link href='/docs' className='landing-link font-medium'>
            connect guide
          </Link>{' '}
          for scopes and setup.
        </p>
      </section>

      <section className='space-y-3'>
        <h2 className='text-xl font-semibold text-[var(--landing-text)]'>Incidents</h2>
        <p>
          If we learn of a security issue that affects household data, we will investigate promptly,
          fix the root cause, and notify affected users by email when required. We do not promise
          perfection, but we do commit to transparency and quick response.
        </p>
      </section>

      <section className='space-y-3'>
        <h2 className='text-xl font-semibold text-[var(--landing-text)]'>Your choices</h2>
        <ul className='list-disc space-y-2 pl-6'>
          <li>Revoke API keys and connected agents in Settings.</li>
          <li>Use read-only keys when you only want answers, not edits.</li>
          <li>Review Activity after agent sessions.</li>
          <li>
            Read the{' '}
            <Link href='/privacy' className='landing-link'>
              Privacy Policy
            </Link>{' '}
            for retention and deletion.
          </li>
        </ul>
      </section>

      <section className='rounded-xl border border-[var(--landing-border)] bg-[color-mix(in_srgb,var(--landing-indigo)_8%,var(--landing-card))] p-6'>
        <h2 className='text-lg font-semibold text-[var(--landing-text)]'>Report a vulnerability</h2>
        <p className='mt-2 text-sm'>
          Responsible disclosure is welcome. Email{' '}
          <a
            href='mailto:kellydustin2018@gmail.com?subject=Budget%20Brain%20security'
            className='font-medium text-[var(--landing-indigo)] underline underline-offset-4 hover:text-[var(--landing-indigo-hover)]'
          >
            kellydustin2018@gmail.com
          </a>{' '}
          with steps to reproduce. Please avoid public posts until we have had a chance to respond.
        </p>
      </section>
    </LegalPageShell>
  );
}

function PillarIcon({ Icon }: { Icon: LucideIcon }) {
  return (
    <span
      className='inline-flex size-10 items-center justify-center rounded-lg border border-[var(--landing-border)] bg-[color-mix(in_srgb,var(--landing-indigo)_12%,transparent)] text-[var(--landing-indigo)]'
      aria-hidden
    >
      <Icon className='size-5' strokeWidth={1.75} />
    </span>
  );
}
