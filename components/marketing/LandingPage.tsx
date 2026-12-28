import type { CSSProperties } from 'react';
import Link from 'next/link';

import { Wordmark } from '@/components/ui/wordmark';
import { FaqList } from './FaqList';
import { MarketingFooterLinks } from './MarketingChrome';
import { WhyBudgetBrain } from './WhyBudgetBrain';
import { AgentChatMock } from './mockups/AgentChatMock';
import { HeroBudgetMockup } from './mockups/HeroBudgetMockup';
import { MobileBudgetRemainingMockup } from './mockups/MobileBudgetRemainingMockup';
import './landing.css';

const HOW_IT_WORKS = [
  {
    step: '1',
    title: 'Create your budget',
    body: 'Sign in, add income, and set up your month. You can plan by hand or let your agent help once connected.',
  },
  {
    step: '2',
    title: 'Connect your agent',
    body: 'Add the MCP connector and sign in with OAuth. Use an API key only if the agent cannot use MCP.',
  },
  {
    step: '3',
    title: 'Just talk to it',
    body: 'Log purchases, plan next month, or ask for a check-in. You still see and edit every dollar in the app.',
  },
] as const;

const TRUST_ITEMS = [
  {
    title: 'Your subscription, your agent',
    body: 'Budget Brain does not run AI on your household data. You bring the assistant you already pay for.',
  },
  {
    title: 'Access you control',
    body: 'OAuth sign-in, or a scoped API key. Choose read or write access. Revoke anytime from Settings.',
  },
  {
    title: 'Nothing hidden',
    body: 'The same budget you see in the app is what your agent reads and updates. No black box.',
  },
] as const;

export function LandingPage() {
  return (
    <div className='bb-landing flex min-h-[100svh] flex-col'>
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
            <a href='#how-it-works' className='landing-link hidden text-sm md:inline'>
              How it works
            </a>
            <a href='#why-budget-brain' className='landing-link hidden text-sm md:inline'>
              Why Budget Brain
            </a>
            <Link href='/compare' className='landing-link hidden text-sm md:inline'>
              Compare
            </Link>
            <Link href='/agents' className='landing-link hidden text-sm md:inline'>
              Agents
            </Link>
            <Link href='/faq' className='landing-link hidden text-sm md:inline'>
              FAQ
            </Link>
            <Link href='/docs' className='landing-link hidden text-sm md:inline'>
              Connect
            </Link>
            <Link href='/faq' className='landing-link text-sm md:hidden'>
              FAQ
            </Link>
            <Link href='/login' className='landing-btn-outline' data-slot='button'>
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className='flex-1'>
        <section className='landing-shell pt-12 pb-10 md:pt-16 md:pb-14'>
          <div className='mx-auto flex max-w-3xl flex-col items-center text-center'>
            <p className='landing-pill landing-reveal'>
              <span className='landing-pill-dot' aria-hidden />
              Bring your own agent
            </p>
            <h1 className='landing-h1 landing-reveal mt-5'>
              The budgeting system your agent can actually use.
            </h1>
            <p className='landing-sub landing-reveal mt-5 mx-auto max-w-2xl'>
              Bring the ChatGPT, Claude, or Grok you already pay for. Your agent reads, updates,
              and coaches your budget, and you still see and edit every dollar yourself.{' '}
              <span className='block mt-2 text-[0.95rem] text-[var(--landing-dim)]'>
                An agent is an AI assistant that can take actions — like logging a purchase for you.
              </span>
            </p>
            <div className='landing-reveal mt-8 flex w-full max-w-md flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center'>
              <Link
                href='/login'
                className='landing-btn-indigo w-full sm:w-auto'
                data-slot='button'
              >
                Create your account
              </Link>
              <Link
                href='/docs'
                className='landing-btn-outline w-full sm:w-auto'
                data-slot='button'
              >
                Connect your agent
              </Link>
            </div>
          </div>

          <div className='landing-hero-glow mx-auto mt-10 max-w-[1040px]'>
            <div className='landing-hero-split relative z-[1]'>
              <AgentChatMock className='landing-hero-chat' />
              <HeroBudgetMockup className='landing-hero-budget hidden md:block' />
              <div className='mx-auto max-w-[280px] md:hidden'>
                <HeroBudgetMockup />
              </div>
            </div>
          </div>
        </section>

        <section
          id='how-it-works'
          className='landing-shell scroll-mt-20 pb-16 md:pb-20'
        >
          <div className='mx-auto max-w-2xl text-center md:max-w-none'>
            <h2 className='landing-h2'>How it works</h2>
            <p className='landing-sub mx-auto mt-3 max-w-lg'>
              Three steps from a blank month to an agent that knows your envelopes.
            </p>
          </div>
          <div className='mt-10 grid gap-4 md:grid-cols-3'>
            {HOW_IT_WORKS.map((item, index) => (
              <article
                key={item.title}
                className='landing-step-card landing-reveal'
                style={
                  { '--landing-stagger': `${index * 55}ms` } as CSSProperties
                }
              >
                <span className='landing-step-num' aria-hidden>
                  {item.step}
                </span>
                <h3 className='text-[17px] font-semibold tracking-[-0.02em]'>
                  {item.title}
                </h3>
                <p className='mt-2 text-sm leading-relaxed text-[var(--landing-sub)]'>
                  {item.body}
                </p>
              </article>
            ))}
          </div>
          <p className='mt-8 text-center'>
            <Link href='/docs' className='landing-link text-sm font-medium'>
              Read the connect guide →
            </Link>
          </p>
        </section>

        <section className='landing-shell pb-16 md:pb-20'>
          <div className='landing-trust-panel landing-reveal'>
            <h2 className='landing-h2 text-center'>Trust and privacy</h2>
            <ul className='mt-8 grid gap-4 md:grid-cols-3'>
              {TRUST_ITEMS.map((item) => (
                <li key={item.title} className='landing-trust-card'>
                  <h3 className='text-[15px] font-semibold tracking-[-0.02em]'>
                    {item.title}
                  </h3>
                  <p className='mt-2 text-sm leading-relaxed text-[var(--landing-sub)]'>
                    {item.body}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id='how-budget-works' className='landing-shell pb-16 md:pb-20'>
          <div className='grid items-center gap-10 lg:grid-cols-2 lg:gap-16'>
            <div className='landing-reveal'>
              <p className='text-xs font-semibold uppercase tracking-wide text-[var(--landing-dim)]'>
                How the budget works
              </p>
              <h2 className='landing-h2 mt-2'>{`Zero-based envelopes,\nclear by design.`}</h2>
              <p className='mt-5 text-lg leading-relaxed text-[var(--landing-sub)]'>
                Each month you plan income, assign amounts to groups and line items, and file
                spending against those envelopes until nothing is left unassigned. It is the same
                model whether you tap numbers yourself or ask your agent to log a Costco run.
              </p>
              <p className='mt-4 text-sm text-[var(--landing-sub)]'>
                Home shows income, budgeted, spent, and what is left. Transactions file under the
                month you are budgeting — not only the calendar date on the receipt.
              </p>
            </div>
            <div className='relative mx-auto h-[380px] w-full max-w-sm landing-reveal landing-reveal-delayed'>
              <MobileBudgetRemainingMockup className='absolute top-0 right-0 z-10 w-[220px] rotate-1' />
              <MobileBudgetRemainingMockup className='absolute top-12 left-0 z-20 w-[220px] -rotate-2 opacity-95' />
            </div>
          </div>
        </section>

        <WhyBudgetBrain />

        <FaqList />

        <section className='landing-shell pb-16 md:pb-20'>
          <div className='landing-closing-card mx-auto max-w-3xl landing-reveal'>
            <h2 className='text-2xl font-semibold tracking-[-0.03em] md:text-3xl'>
              Your budget. Your agent. Your control.
            </h2>
            <p className='mx-auto mt-3 max-w-md text-[var(--landing-sub)]'>
              Light or dark, browser or phone — and an agent that can help when you want it.
            </p>
            <div className='mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row'>
              <Link
                href='/login'
                className='landing-btn-indigo inline-flex w-full max-w-xs sm:w-auto'
                data-slot='button'
              >
                Get started
              </Link>
              <Link
                href='/docs'
                className='landing-btn-outline inline-flex w-full max-w-xs sm:w-auto'
                data-slot='button'
              >
                Connect guide
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className='bb-safe-bottom border-t border-[var(--landing-border)]'>
        <div className='landing-shell flex flex-col items-center justify-between gap-4 py-6 sm:flex-row'>
          <p className='text-xs text-[var(--landing-dim)]'>
            &copy; {new Date().getFullYear()} Budget Brain
          </p>
          <MarketingFooterLinks />
        </div>
      </footer>
    </div>
  );
}