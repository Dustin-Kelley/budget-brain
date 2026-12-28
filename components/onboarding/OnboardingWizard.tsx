'use client';

import { useEffect, useState, useTransition } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';

import {
  checkFirstAgentActivity,
  completeOnboarding,
  createOnboardingApiKey,
  loadOnboardingStarterMonth,
  saveOnboardingBudget,
  saveOnboardingHousehold,
  type StarterEnvelope,
} from '@/app/(app)/onboarding/actions';
import { buildAgentStarterPrompt } from '@/lib/onboarding/starterPrompt';
import type { CreatedApiKey } from '@/app/(app)/settings/apiKeyActions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const STEPS = [
  'household',
  'income',
  'envelopes',
  'month-tip',
  'connect',
  'celebrate',
] as const;

type Step = (typeof STEPS)[number];

export function OnboardingWizard({
  initialStep,
  connectOnly = false,
}: {
  initialStep?: Step;
  connectOnly?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState<Step>(initialStep ?? 'household');
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [householdName, setHouseholdName] = useState('');
  const [monthParam, setMonthParam] = useState('');
  const [incomeName, setIncomeName] = useState('Paycheck');
  const [incomeAmount, setIncomeAmount] = useState('');
  const [envelopes, setEnvelopes] = useState<StarterEnvelope[]>([]);
  const [apiKey, setApiKey] = useState<CreatedApiKey | null>(null);
  const [waitSince, setWaitSince] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<string | null>(null);
  const [copied, setCopied] = useState<'key' | 'prompt' | null>(null);

  const stepIndex = STEPS.indexOf(step);
  const progress = ((stepIndex + 1) / STEPS.length) * 100;

  useEffect(() => {
    if (step !== 'envelopes' && step !== 'income') return;
    startTransition(async () => {
      const data = await loadOnboardingStarterMonth();
      setMonthParam(data.monthParam);
      if (envelopes.length === 0) {
        const income = Number(incomeAmount) || 5000;
        setEnvelopes(
          data.envelopes.map((row) => ({
            ...row,
            planned: suggestPlanned(row.name, income),
          })),
        );
      }
    });
  }, [step, envelopes.length, incomeAmount]);

  useEffect(() => {
    if (step !== 'celebrate' || !waitSince) return;
    const id = window.setInterval(async () => {
      const hit = await checkFirstAgentActivity(waitSince);
      if (hit.found) {
        setCelebration(hit.summary);
        window.clearInterval(id);
      }
    }, 2500);
    return () => window.clearInterval(id);
  }, [step, waitSince]);

  function go(next: Step) {
    setError(null);
    setStep(next);
  }

  async function finishOnboarding(skippedConnect: boolean) {
    const result = await completeOnboarding({ skippedConnect });
    if (result && !result.ok) {
      setError(result.error);
    }
  }

  function skipAll() {
    startTransition(async () => {
      if (connectOnly) {
        window.location.href = '/';
        return;
      }
      await finishOnboarding(true);
    });
  }

  async function copyText(text: string, which: 'key' | 'prompt') {
    await navigator.clipboard.writeText(text);
    setCopied(which);
    window.setTimeout(() => setCopied(null), 2000);
  }

  const panel = {
    initial: reduceMotion ? false : { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: reduceMotion ? undefined : { opacity: 0, y: -6 },
    transition: { duration: reduceMotion ? 0 : 0.22, ease: EASE_OUT },
  };

  return (
    <div className='mx-auto flex w-full max-w-[560px] flex-col gap-6'>
      <motion.div
        className='h-1 overflow-hidden rounded-full bg-[var(--bb-line)]'
        initial={false}
        animate={{ opacity: 1 }}
      >
        <motion.div
          className='h-full bg-[var(--bb-accent)]'
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={{ duration: reduceMotion ? 0 : 0.28, ease: EASE_OUT }}
        />
      </motion.div>

      <div className='flex items-center justify-between gap-3'>
        <p className='text-[13px] text-[var(--bb-sub)]'>
          Step {stepIndex + 1} of {STEPS.length}
        </p>
        <button
          type='button'
          className='text-[13px] text-[var(--bb-sub)] underline decoration-[var(--bb-line)] underline-offset-2 hover:text-[var(--bb-text)]'
          onClick={skipAll}
          disabled={pending}
        >
          Skip for now
        </button>
      </div>

      {error ? (
        <p className='rounded-[var(--bb-radius)] border border-[var(--bb-danger)]/30 bg-[var(--bb-danger)]/10 px-3 py-2 text-[13px] text-[var(--bb-danger)]'>
          {error}
        </p>
      ) : null}

      <div className='bb-card px-5 py-6 sm:px-7 sm:py-8'>
        <AnimatePresence mode='wait'>
          {step === 'household' ? (
            <motion.div key='household' {...panel}>
              <h1 className='bb-title text-[22px]'>Name your household</h1>
              <p className='mt-2 text-[14px] text-[var(--bb-sub)]'>
                This is how your budget shows up when you share the app with a partner later.
              </p>
              <Input
                className='mt-5'
                placeholder='Kelley family'
                value={householdName}
                onChange={(event) => setHouseholdName(event.target.value)}
                autoFocus
              />
              <div className='mt-6 flex justify-end'>
                <Button
                  disabled={pending}
                  onClick={() => {
                    startTransition(async () => {
                      const result = await saveOnboardingHousehold(householdName);
                      if (!result.ok) {
                        setError(result.error);
                        return;
                      }
                      go('income');
                    });
                  }}
                >
                  Continue
                </Button>
              </div>
            </motion.div>
          ) : null}

          {step === 'income' ? (
            <motion.div key='income' {...panel}>
              <h1 className='bb-title text-[22px]'>Rough monthly income</h1>
              <p className='mt-2 text-[14px] text-[var(--bb-sub)]'>
                A ballpark number is enough. You can fine-tune it on the Budget screen.
              </p>
              <div className='mt-5 grid gap-3'>
                <Input
                  placeholder='Paycheck'
                  value={incomeName}
                  onChange={(event) => setIncomeName(event.target.value)}
                />
                <Input
                  inputMode='decimal'
                  placeholder='5000'
                  value={incomeAmount}
                  onChange={(event) => setIncomeAmount(event.target.value)}
                />
              </div>
              <div className='mt-6 flex justify-between gap-2'>
                <Button variant='outline' onClick={() => go('household')}>
                  Back
                </Button>
                <Button onClick={() => go('envelopes')}>Continue</Button>
              </div>
            </motion.div>
          ) : null}

          {step === 'envelopes' ? (
            <motion.div key='envelopes' {...panel}>
              <h1 className='bb-title text-[22px]'>Starter envelopes</h1>
              <p className='mt-2 text-[14px] text-[var(--bb-sub)]'>
                Tweak planned amounts for {monthParam || 'this month'}. Real dollars beat silent $0
                lines.
              </p>
              <ul className='mt-5 space-y-3'>
                {envelopes.map((row) => (
                  <li
                    key={row.lineItemId}
                    className='flex items-center gap-3 rounded-[12px] border border-[var(--bb-line)] px-3 py-2'
                  >
                    <motion.span
                      layout={!reduceMotion}
                      className='min-w-0 flex-1 text-[13px]'
                    >
                      <span className='text-[var(--bb-dim)]'>{row.groupName}</span>
                      <span className='mx-1.5 text-[var(--bb-line)]'>·</span>
                      {row.name}
                    </motion.span>
                    <Input
                      className='w-[112px] text-right tabular-nums text-[13px]'
                      inputMode='decimal'
                      value={row.planned}
                      onChange={(event) => {
                        const next = Number(event.target.value);
                        setEnvelopes((current) =>
                          current.map((item) =>
                            item.lineItemId === row.lineItemId
                              ? { ...item, planned: Number.isFinite(next) ? next : 0 }
                              : item,
                          ),
                        );
                      }}
                    />
                  </li>
                ))}
              </ul>
              <div className='mt-6 flex justify-between gap-2'>
                <Button variant='outline' onClick={() => go('income')}>
                  Back
                </Button>
                <Button
                  disabled={pending}
                  onClick={() => {
                    startTransition(async () => {
                      const result = await saveOnboardingBudget({
                        monthParam,
                        incomeName,
                        incomeAmount: Number(incomeAmount),
                        envelopes: envelopes.map((row) => ({
                          lineItemId: row.lineItemId,
                          planned: row.planned,
                        })),
                      });
                      if (!result.ok) {
                        setError(result.error);
                        return;
                      }
                      go('month-tip');
                    });
                  }}
                >
                  Save plan
                </Button>
              </div>
            </motion.div>
          ) : null}

          {step === 'month-tip' ? (
            <motion.div key='month-tip' {...panel}>
              <h1 className='bb-title text-[22px]'>How months work</h1>
              <p className='mt-3 text-[15px] leading-relaxed text-[var(--bb-text)]'>
                Transactions are <strong>filed under a budget month</strong> like{' '}
                <span className='tabular-nums text-[14px]'>January-2026</span>
                , even when the calendar date is different — that is the envelope you are spending
                from.
              </p>
              <div className='mt-6 flex justify-between gap-2'>
                <Button variant='outline' onClick={() => go('envelopes')}>
                  Back
                </Button>
                <Button onClick={() => go('connect')}>Connect your agent</Button>
              </div>
            </motion.div>
          ) : null}

          {step === 'connect' ? (
            <motion.div key='connect' {...panel}>
              <h1 className='bb-title text-[22px]'>Connect your agent</h1>
              <p className='mt-2 text-[14px] text-[var(--bb-sub)]'>
                Prefer MCP: in Claude go to Settings → Connectors → Add custom connector and paste{' '}
                <span className='font-mono text-[13px]'>https://www.budgetbrain.io/api/mcp</span>.
                ChatGPT uses the same URL in connector settings. Sign in when Budget Brain asks, then
                approve the scopes. Or create a scoped API key below if the client cannot use OAuth.
              </p>
              {!apiKey ? (
                <Button
                  className='mt-5 w-full'
                  disabled={pending}
                  onClick={() => {
                    startTransition(async () => {
                      const result = await createOnboardingApiKey();
                      if (!result.ok) {
                        setError(result.error ?? 'Could not create a key.');
                        return;
                      }
                      if (!result.key) {
                        setError('Could not create a key.');
                        return;
                      }
                      setApiKey(result.key);
                      setWaitSince(new Date().toISOString());
                    });
                  }}
                >
                  Create API key
                </Button>
              ) : (
                <div className='mt-5 space-y-4'>
                  <div className='rounded-[12px] border border-[var(--bb-line)] bg-[var(--bb-bg)] p-3'>
                    <p className='text-[12px] text-[var(--bb-dim)]'>Shown once — copy now</p>
                    <p className='mt-1 break-all font-mono text-[13px]'>
                      {apiKey.token}
                    </p>
                    <Button
                      variant='outline'
                      size='sm'
                      className='mt-3'
                      onClick={() => copyText(apiKey.token, 'key')}
                    >
                      {copied === 'key' ? 'Copied' : 'Copy key'}
                    </Button>
                  </div>

                  <Tabs defaultValue='claude'>
                    <TabsList className='w-full'>
                      <TabsTrigger value='claude' className='flex-1'>
                        Claude
                      </TabsTrigger>
                      <TabsTrigger value='chatgpt' className='flex-1'>
                        ChatGPT
                      </TabsTrigger>
                      <TabsTrigger value='grok' className='flex-1'>
                        Grok
                      </TabsTrigger>
                    </TabsList>
                    {(['claude', 'chatgpt', 'grok'] as const).map((client) => (
                      <TabsContent key={client} value={client} className='mt-3'>
                        <p className='text-[12px] text-[var(--bb-sub)]'>
                          {client === 'claude'
                            ? 'Project instructions or MCP connector.'
                            : client === 'chatgpt'
                              ? 'Custom GPT or action instructions.'
                              : 'Grok or Cursor agent rules.'}
                        </p>
                        <pre className='mt-2 max-h-[200px] overflow-auto rounded-[12px] border border-[var(--bb-line)] bg-[var(--bb-bg)] p-3 text-[11px] leading-relaxed'>
                          {buildAgentStarterPrompt({
                            apiToken: apiKey.token,
                            monthParam: monthParam || 'January-2026',
                            client,
                          })}
                        </pre>
                        <Button
                          variant='outline'
                          size='sm'
                          className='mt-2'
                          onClick={() =>
                            copyText(
                              buildAgentStarterPrompt({
                                apiToken: apiKey.token,
                                monthParam: monthParam || 'January-2026',
                                client,
                              }),
                              'prompt',
                            )
                          }
                        >
                          {copied === 'prompt' ? 'Copied' : 'Copy prompt'}
                        </Button>
                      </TabsContent>
                    ))}
                  </Tabs>
                </div>
              )}

              <div className='mt-6 flex flex-wrap justify-between gap-2'>
                <Button variant='outline' onClick={() => go('month-tip')}>
                  Back
                </Button>
                <div className='flex gap-2'>
                  <Button
                    variant='ghost'
                    onClick={() => {
                      startTransition(async () => {
                        if (connectOnly) {
                          window.location.href = '/';
                          return;
                        }
                        await finishOnboarding(true);
                      });
                    }}
                  >
                    Finish without waiting
                  </Button>
                  <Button
                    disabled={!apiKey}
                    onClick={() => {
                      setWaitSince((value) => value ?? new Date().toISOString());
                      go('celebrate');
                    }}
                  >
                    Wait for first change
                  </Button>
                </div>
              </div>
            </motion.div>
          ) : null}

          {step === 'celebrate' ? (
            <motion.div key='celebrate' {...panel}>
              {celebration ? (
                <motion.div
                  initial={reduceMotion ? false : { scale: 0.98, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.25, ease: EASE_OUT }}
                  className='text-center'
                >
                  <p className='text-[13px] font-medium text-[var(--bb-accent)]'>Connected</p>
                  <h1 className='bb-title mt-2 text-[22px]'>Your agent just made a change</h1>
                  <p className='mt-3 text-[15px] text-[var(--bb-text)]'>{celebration}</p>
                  <Button
                    className='mt-6'
                    onClick={() => {
                      startTransition(async () => {
                        await finishOnboarding(false);
                      });
                    }}
                  >
                    Open home
                  </Button>
                </motion.div>
              ) : (
                <>
                  <h1 className='bb-title text-[22px]'>Waiting for your agent</h1>
                  <p className='mt-2 text-[14px] text-[var(--bb-sub)]'>
                    Ask your agent to log a small test expense or bump a planned amount. We will
                    detect the first API write automatically.
                  </p>
                  <motion.div
                    className='mx-auto mt-6 h-8 w-8 rounded-full border-2 border-[var(--bb-accent)] border-t-transparent'
                    animate={reduceMotion ? undefined : { rotate: 360 }}
                    transition={
                      reduceMotion
                        ? undefined
                        : { repeat: Infinity, duration: 0.8, ease: 'linear' }
                    }
                  />
                  <p className='mt-4 text-center text-[12px] text-[var(--bb-dim)]'>
                    Polling for activity every few seconds
                  </p>
                  <div className='mt-6 flex justify-center'>
                    <Button
                      variant='outline'
                      onClick={() => {
                        startTransition(async () => {
                          await finishOnboarding(false);
                        });
                      }}
                    >
                      Continue to home
                    </Button>
                  </div>
                </>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <p className='text-center text-[12px] text-[var(--bb-dim)]'>
        Docs:{' '}
        <Link href='/docs' className='underline underline-offset-2'>
          Connect your agent
        </Link>
      </p>
    </div>
  );
}

function suggestPlanned(name: string, income: number) {
  if (name.includes('Rent')) return Math.round(income * 0.28);
  if (name.includes('Groceries')) return Math.round(income * 0.1);
  if (name.includes('Gas')) return Math.round(income * 0.04);
  if (name.includes('Utilities')) return Math.round(income * 0.05);
  if (name.includes('Emergency')) return Math.round(income * 0.05);
  return Math.round(income * 0.03);
}