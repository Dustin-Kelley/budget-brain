import type { CSSProperties } from 'react';
import Link from 'next/link';
import { PublicFooterLinks } from '@/components/marketing/PublicPageChrome';

import { Wordmark } from '@/components/ui/wordmark';
import { DesktopBudgetMockup } from './mockups/DesktopBudgetMockup';
import { MobileHomeMockup } from './mockups/MobileHomeMockup';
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
    body: 'Create a scoped API key in Settings and give it to the ChatGPT, Claude, or Grok you already use.',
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
    title: 'Keys you control',
    body: 'Scoped API keys with read or write permissions. Revoke anytime from Settings.',
  },
  {
    title: 'Nothing hidden',
    body: 'The same budget you see in the app is what your agent reads and updates. No black box.',
  },
] as const;

export function LandingPage() {
  return (
    <div className='bb-landing flex min-h-[100dvh] flex-col'>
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
            <Link href='/login' className='landing-btn-outline' data-slot='button'>
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className='flex-1'>
        <section className='landing-hero-section landing-shell pt-12 pb-10 text-center md:pt-[88px] md:pb-14'>
          <div className='mx-auto flex max-w-3xl flex-col items-center'>
            <p className='landing-pill landing-reveal'>
              <span className='landing-pill-dot' aria-hidden />
              Bring your own agent
            </p>
            <h1 className='landing-h1 landing-reveal'>
              Your AI. Your budget.
            </h1>
            <p className='landing-sub landing-reveal mt-[22px] mx-auto max-w-[560px] text-[1.1875rem]'>
              Bring the ChatGPT, Claude, or Grok you already pay for. Your agent reads, updates,
              and coaches your budget, and you still see and edit every dollar yourself.
            </p>
            <div className='landing-reveal mt-8'>
              <Link
                href='/login'
                className='landing-btn-indigo landing-btn-hero inline-flex min-h-[52px] px-[30px] text-base'
                data-slot='button'
              >
                Get started
              </Link>
              <p className='mt-3.5 text-[13px] text-[var(--landing-sub)]'>
                No bank connection needed. You enter it, you stay in control.
              </p>
            </div>
          </div>

          <div className='landing-hero-glow mx-auto mt-10 max-w-[1024px]'>
            <div className='landing-hero-frame overflow-hidden rounded-[28px] border border-[var(--landing-border)] shadow-[0_24px_80px_rgba(94,106,210,0.18)] md:rounded-[28px]'>
              <div className='md:hidden'>
                <MobileHomeMockup />
              </div>
              <div className='hidden md:block'>
                <DesktopBudgetMockup className='scale-[0.8] origin-top-left w-[128%] max-w-none' />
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
          <FooterLinks />
        </div>
      </footer>
    </div>
  );
}

function FooterLinks() {
  return <PublicFooterLinks linkClassName='landing-link text-xs' />;
}