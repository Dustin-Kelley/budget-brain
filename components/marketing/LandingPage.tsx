import Link from 'next/link';

import { Wordmark } from '@/components/ui/wordmark';
import { DesktopBudgetMockup } from './mockups/DesktopBudgetMockup';
import { MobileBudgetRemainingMockup } from './mockups/MobileBudgetRemainingMockup';
import { MobileHomeMockup } from './mockups/MobileHomeMockup';
import './landing.css';

const FEATURES = [
  {
    dot: 'var(--landing-indigo)',
    title: 'Plan every dollar',
    body: "Add this month's income, then give each dollar a group and an item until nothing is left unassigned.",
  },
  {
    dot: 'var(--landing-orange)',
    title: 'Track spending',
    body: 'Add, edit and delete transactions by hand. Assign each one to the budget item it belongs to.',
  },
  {
    dot: 'var(--landing-good)',
    title: 'See the month',
    body: 'Home shows income, what you budgeted and what you spent, broken out by group.',
  },
] as const;

export function LandingPage() {
  return (
    <div className='bb-landing flex min-h-[100dvh] flex-col'>
      <header className='bb-safe-top sticky top-0 z-50 border-b border-[var(--landing-border)] bg-[color-mix(in_srgb,var(--landing-bg)_92%,transparent)] backdrop-blur-md'>
        <div className='landing-shell flex h-14 items-center justify-between md:h-16'>
          <Link
            href='/welcome'
            className='text-[var(--landing-text)] hover:no-underline'
          >
            <Wordmark
              iconSize={28}
              className='text-[var(--landing-text)]'
              textClassName='text-[15px] font-semibold tracking-[-0.035em] md:text-[16px]'
            />
          </Link>
          <div className='flex items-center gap-3 md:gap-4'>
            <a
              href='#how-it-works'
              className='landing-link hidden text-sm md:inline'
            >
              How it works
            </a>
            <Link href='/docs/api' className='landing-link hidden text-sm md:inline'>
              API
            </Link>
            <Link
              href='/login'
              className='landing-btn-outline'
              data-slot='button'
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className='flex-1'>
        <section className='landing-shell pt-12 pb-8 md:pt-16 md:pb-10'>
          <div className='mx-auto flex max-w-3xl flex-col items-center text-center'>
            <p className='landing-pill'>
              <span className='landing-pill-dot' aria-hidden />
              Zero-based budgeting
            </p>
            <h1 className='landing-h1 mt-5'>Give every dollar a job.</h1>
            <p className='landing-sub mt-5 mx-auto'>
              Plan the month, track what you spend, and see income next to what
              you budgeted and what you spent.
            </p>
            <Link
              href='/login'
              className='landing-btn-indigo mt-8 w-full max-w-xs md:w-auto'
              data-slot='button'
            >
              Get started
            </Link>
            <p className='mt-4 max-w-md text-sm text-[var(--landing-sub)]'>
              <span className='hidden md:inline'>
                No bank connection needed. You enter it, you stay in control.
              </span>
              <span className='md:hidden'>No bank connection needed.</span>
            </p>
          </div>

          <div className='landing-hero-glow mx-auto mt-10 max-w-[980px]'>
            <div className='landing-hero-fade hidden md:block'>
              <DesktopBudgetMockup />
            </div>
            <div className='relative z-[1] mx-auto max-w-[280px] md:hidden'>
              <MobileHomeMockup />
            </div>
          </div>
        </section>

        <section
          id='how-it-works'
          className='landing-shell scroll-mt-20 pb-16 md:pb-24'
        >
          <FeatureGrid />
        </section>

        <section className='landing-shell hidden pb-20 md:block'>
          <div className='grid items-center gap-12 lg:grid-cols-2 lg:gap-16'>
            <div>
              <h2 className='landing-h2'>{`Your month,\nat a glance.`}</h2>
              <p className='mt-5 text-lg leading-relaxed text-[var(--landing-sub)]'>
                Home shows what came in, where you planned for it to go, and
                what is left to budget, broken out by group.
              </p>
              <p className='mt-8 text-lg font-semibold tracking-[-0.02em]'>
                Start next month from this one.
              </p>
              <p className='mt-2 text-[var(--landing-sub)]'>
                Copy your groups, line items and income into an empty month,
                then adjust what changed.
              </p>
            </div>
            <div className='relative mx-auto h-[420px] w-full max-w-md'>
              <MobileHomeMockup
                className='absolute top-0 left-0 z-10 w-[220px] -rotate-2'
                compact
              />
              <MobileBudgetRemainingMockup className='absolute top-8 right-0 z-20 w-[220px] rotate-2' />
            </div>
          </div>
        </section>

        <section className='landing-shell pb-16 md:pb-20'>
          <div className='landing-closing-card mx-auto max-w-3xl'>
            <h2 className='text-2xl font-semibold tracking-[-0.03em] md:text-3xl'>
              Plan your next month.
            </h2>
            <p className='mx-auto mt-3 max-w-md text-[var(--landing-sub)]'>
              Light or dark, in your browser or installed on your phone.
            </p>
            <Link
              href='/login'
              className='landing-btn-indigo mt-8 inline-flex w-full max-w-xs sm:w-auto'
              data-slot='button'
            >
              Get started
            </Link>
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

function FeatureGrid() {
  return (
    <div className='grid gap-4 md:grid-cols-3'>
      {FEATURES.map((f) => (
        <article key={f.title} className='landing-feature-card'>
          <span
            className='landing-feature-dot block'
            style={{ background: f.dot }}
            aria-hidden
          />
          <h2 className='text-[17px] font-semibold tracking-[-0.02em]'>
            {f.title}
          </h2>
          <p className='mt-2 text-sm leading-relaxed text-[var(--landing-sub)]'>
            {f.body}
          </p>
        </article>
      ))}
    </div>
  );
}

function FooterLinks() {
  return (
    <div className='flex flex-wrap justify-center gap-4 sm:justify-end'>
      <Link href='/docs/api' className='landing-link text-xs'>
        API docs
      </Link>
      <Link href='/privacy' className='landing-link text-xs'>
        <span className='hidden sm:inline'>Privacy Policy</span>
        <span className='sm:hidden'>Privacy</span>
      </Link>
      <Link href='/support' className='landing-link text-xs'>
        Support
      </Link>
    </div>
  );
}