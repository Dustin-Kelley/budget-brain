'use client';

import { useState } from 'react';
import { DEFAULT_API_SCOPES, SCOPE_DETAILS, type ApiScope } from '@/lib/api/scopes';
import {
  createApiKeyAction,
  revokeApiKeyAction,
  type CreatedApiKey,
} from '../apiKeyActions';

export type ApiKeyListItem = {
  id: string;
  label: string;
  prefix: string;
  scopes: string[];
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
};

function formatWhen(value: string | null) {
  if (!value) return 'Never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Never';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ApiKeys({
  keys,
  unavailable,
  loadError,
}: {
  keys: ApiKeyListItem[];
  unavailable: boolean;
  loadError?: string | null;
}) {
  const [label, setLabel] = useState('Financial advisor');
  const [scopes, setScopes] = useState<ApiScope[]>(DEFAULT_API_SCOPES);
  const [created, setCreated] = useState<CreatedApiKey | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function toggleScope(scope: ApiScope) {
    setScopes((current) => {
      if (current.includes(scope)) return current.filter((item) => item !== scope);
      return [...current, scope];
    });
  }

  async function onCreate() {
    setError(null);
    setCopied(false);
    setPending(true);
    const result = await createApiKeyAction(label, scopes);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (result.key) setCreated(result.key);
  }

  async function onRevoke(id: string) {
    setError(null);
    setPending(true);
    const result = await revokeApiKeyAction(id);
    setPending(false);
    setConfirmId(null);
    if (!result.ok) setError(result.error);
  }

  async function onCopy() {
    if (!created) return;
    await navigator.clipboard.writeText(created.token);
    setCopied(true);
  }

  if (unavailable) {
    return (
      <div className='bb-card px-4 py-4 sm:px-[22px]'>
        <p className='text-[13.5px] text-[var(--bb-sub)]'>
          API keys show up after the database update is applied.
        </p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className='bb-card px-4 py-4 sm:px-[22px]'>
        <p className='text-[13.5px] text-[var(--bb-sub)]'>{loadError}</p>
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-3'>
      <div className='bb-card px-4 py-4 sm:px-[22px]'>
        {keys.length === 0 ? (
          <p className='text-[13.5px] text-[var(--bb-sub)]'>No keys yet.</p>
        ) : (
          keys.map((key) => (
            <div
              key={key.id}
              className='bb-row flex-wrap items-start gap-y-2'
            >
              <div className='min-w-0 flex-1'>
                <div className='truncate'>{key.label}</div>
                <div className='mt-0.5 text-[12px] text-[var(--bb-dim)]'>
                  {key.prefix}… · {key.scopes.join(', ')}
                </div>
                <div className='mt-0.5 text-[12px] text-[var(--bb-dim)]'>
                  Created {formatWhen(key.createdAt)} · Last used{' '}
                  {formatWhen(key.lastUsedAt)}
                  {key.revokedAt ? ` · Revoked ${formatWhen(key.revokedAt)}` : ''}
                </div>
              </div>
              {key.revokedAt ? null : confirmId === key.id ? (
                <div className='flex items-center gap-2'>
                  <button
                    type='button'
                    className='bb-ghost'
                    disabled={pending}
                    onClick={() => setConfirmId(null)}
                  >
                    Keep
                  </button>
                  <button
                    type='button'
                    className='bb-solid'
                    disabled={pending}
                    onClick={() => onRevoke(key.id)}
                  >
                    Revoke
                  </button>
                </div>
              ) : (
                <button
                  type='button'
                  className='bb-ghost'
                  onClick={() => setConfirmId(key.id)}
                >
                  Revoke
                </button>
              )}
            </div>
          ))
        )}

        <div className='mt-5 flex flex-col gap-3 border-t border-[var(--bb-line)] pt-4'>
          <label className='flex flex-col gap-1.5 text-[13px]'>
            Name
            <input
              className='h-10 rounded-[10px] border border-[var(--bb-line)] bg-[var(--bb-bg)] px-3 text-[14px] text-[var(--bb-text)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--bb-text)] focus-visible:ring-offset-2'
              value={label}
              maxLength={80}
              onChange={(event) => setLabel(event.target.value)}
            />
          </label>
          <fieldset className='flex flex-col gap-2'>
            <legend className='mb-1 text-[13px]'>What this key can do</legend>
            {SCOPE_DETAILS.map((scope) => (
              <label
                key={scope.id}
                className='flex items-start gap-2 text-[13px]'
              >
                <input
                  type='checkbox'
                  className='mt-1 outline-none focus-visible:ring-2 focus-visible:ring-[var(--bb-text)]'
                  checked={scopes.includes(scope.id)}
                  onChange={() => toggleScope(scope.id)}
                />
                <span>
                  <span className='block'>{scope.label}</span>
                  <span className='block text-[12px] text-[var(--bb-dim)]'>
                    {scope.detail}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          <div>
            <button
              type='button'
              className='bb-solid'
              disabled={pending || label.trim().length === 0 || scopes.length === 0}
              onClick={onCreate}
            >
              Create key
            </button>
          </div>
        </div>
      </div>

      {created ? (
        <div className='bb-card px-4 py-4 sm:px-[22px]'>
          <p className='text-[13.5px]'>Copy this key now. It will not be shown again.</p>
          <p className='mt-2 break-all font-mono text-[13px]'>{created.token}</p>
          <button
            type='button'
            className='bb-ghost mt-3'
            data-copied={copied || undefined}
            onClick={onCopy}
          >
            {copied ? 'Copied' : 'Copy key'}
          </button>
        </div>
      ) : null}

      {error ? <p className='text-[13px] text-[var(--bb-sub)]'>{error}</p> : null}
    </div>
  );
}
