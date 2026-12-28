'use client';

import { useMemo, useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import type { ApiScope } from '@/lib/api/scopes';
import { approveOAuthConsent, denyOAuthConsent } from './actions';

export function OAuthConsentForm({
  clientId,
  allowName,
  redirectUri,
  requestedScopes,
  scopeRows,
  state,
  codeChallenge,
  codeChallengeMethod,
}: {
  clientId: string;
  allowName: string;
  redirectUri: string;
  requestedScopes: ApiScope[];
  scopeRows: { id: ApiScope; label: string; detail: string }[];
  state?: string;
  codeChallenge: string;
  codeChallengeMethod: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useState<ApiScope[]>(requestedScopes);

  const scopeValue = useMemo(() => selected.join(' '), [selected]);

  function toggle(scope: ApiScope) {
    setSelected((current) => {
      if (current.includes(scope)) return current.filter((item) => item !== scope);
      return [...current, scope];
    });
  }

  function hiddenFields(includeScope: boolean) {
    return (
      <>
        <input type='hidden' name='client_id' value={clientId} />
        <input type='hidden' name='redirect_uri' value={redirectUri} />
        {includeScope ? <input type='hidden' name='scope' value={scopeValue} /> : null}
        <input type='hidden' name='code_challenge' value={codeChallenge} />
        <input type='hidden' name='code_challenge_method' value={codeChallengeMethod} />
        {state ? <input type='hidden' name='state' value={state} /> : null}
      </>
    );
  }

  return (
    <div className='mt-5'>
      <ul className='space-y-2'>
        {scopeRows.map((row) => {
          const checked = selected.includes(row.id);
          return (
            <li key={row.id}>
              <label className='flex cursor-pointer gap-3 rounded-[12px] border border-[var(--bb-line)] bg-[var(--bb-bg)] px-3.5 py-3 transition-[border-color,background-color] duration-150 ease-out'>
                <input
                  type='checkbox'
                  className='mt-1 size-4 accent-[var(--bb-accent)]'
                  checked={checked}
                  onChange={() => toggle(row.id)}
                />
                <span>
                  <span className='block text-[14px] font-medium tracking-normal text-[var(--bb-text)]'>
                    {row.label}
                  </span>
                  <span className='mt-0.5 block text-[13px] tracking-normal text-[var(--bb-sub)]'>
                    {row.detail}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      {error ? <p className='mt-4 text-[13px] text-[var(--bb-danger)]'>{error}</p> : null}

      <div className='mt-7 flex flex-col gap-3 sm:flex-row'>
        <form
          className='flex-1'
          action={(formData) => {
            setError(null);
            startTransition(async () => {
              await denyOAuthConsent(formData);
            });
          }}
        >
          {hiddenFields(false)}
          <Button
            type='submit'
            variant='outline'
            className='w-full transition-transform duration-150 ease-out active:scale-[0.98]'
            disabled={pending}
          >
            Deny
          </Button>
        </form>
        <form
          className='flex-1'
          action={(formData) => {
            setError(null);
            if (selected.length === 0) {
              setError('Choose at least one permission.');
              return;
            }
            startTransition(async () => {
              const result = await approveOAuthConsent(formData);
              if (result?.ok === false) setError(result.error);
            });
          }}
        >
          {hiddenFields(true)}
          <Button
            type='submit'
            className='w-full transition-transform duration-150 ease-out active:scale-[0.98]'
            disabled={pending}
          >
            {pending ? 'Connecting…' : `Allow ${allowName}`}
          </Button>
        </form>
      </div>
    </div>
  );
}