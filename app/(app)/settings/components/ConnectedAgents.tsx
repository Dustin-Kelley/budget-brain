'use client';

import { useState, useTransition } from 'react';
import { SCOPE_DETAILS, type ApiScope } from '@/lib/api/scopes';
import { revokeOAuthConnectionAction } from '../oauthConnectionActions';

export type ConnectedAgentItem = {
  id: string;
  clientName: string;
  scopes: ApiScope[];
  createdAt: string;
  lastUsedAt: string | null;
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

function scopeLabel(scope: ApiScope) {
  return SCOPE_DETAILS.find((row) => row.id === scope)?.label ?? scope;
}

export function ConnectedAgents({
  connections,
  unavailable,
}: {
  connections: ConnectedAgentItem[];
  unavailable: boolean;
}) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (unavailable) {
    return (
      <div className='bb-card px-4 py-5 sm:px-6'>
        <p className='text-[13.5px] text-[var(--bb-sub)]'>
          Connected agents need a database migration before they appear here.
        </p>
      </div>
    );
  }

  if (connections.length === 0) {
    return (
      <div className='bb-card px-4 py-5 sm:px-6'>
        <p className='text-[13.5px] leading-relaxed text-[var(--bb-sub)]'>
          No agents connected with OAuth yet. Add Budget Brain as a custom connector in Claude or
          ChatGPT using the MCP URL in the{' '}
          <a
            href='/docs'
            className='text-[var(--bb-text)] underline decoration-[var(--bb-line)] underline-offset-2'
          >
            connect guide
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <div className='bb-card divide-y divide-[var(--bb-line-2)] px-4 sm:px-6'>
      {error ? <p className='py-3 text-[13px] text-[var(--bb-bad-text)]'>{error}</p> : null}
      {connections.map((row) => (
        <div
          key={row.id}
          className='flex flex-col gap-2 py-4 first:pt-4 last:pb-4 sm:flex-row sm:items-center'
        >
          <div className='min-w-0 flex-1'>
            <p className='text-[15px] font-medium text-[var(--bb-text)]'>{row.clientName}</p>
            <p className='mt-0.5 text-[12.5px] text-[var(--bb-dim)]'>
              Connected {formatWhen(row.createdAt)}
              {row.lastUsedAt ? ` · Last used ${formatWhen(row.lastUsedAt)}` : ''}
            </p>
            <p className='mt-1.5 text-[12.5px] text-[var(--bb-sub)]'>
              {row.scopes.map(scopeLabel).join(' · ')}
            </p>
          </div>
          {confirmId === row.id ? (
            <div className='flex shrink-0 flex-wrap gap-2'>
              <button
                type='button'
                className='bb-ghost'
                disabled={pending}
                onClick={() => setConfirmId(null)}
              >
                Cancel
              </button>
              <button
                type='button'
                className='bb-ghost bb-ghost-bad'
                disabled={pending}
                onClick={() => {
                  startTransition(async () => {
                    setError(null);
                    const result = await revokeOAuthConnectionAction(row.id);
                    if (!result.ok) setError(result.error);
                    setConfirmId(null);
                  });
                }}
              >
                {pending ? 'Revoking…' : 'Revoke'}
              </button>
            </div>
          ) : (
            <button
              type='button'
              className='bb-ghost bb-ghost-bad shrink-0'
              onClick={() => setConfirmId(row.id)}
            >
              Revoke…
            </button>
          )}
        </div>
      ))}
    </div>
  );
}