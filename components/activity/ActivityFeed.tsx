'use client';

import { useState, useTransition } from 'react';
import { motion, useReducedMotion } from 'motion/react';

import { undoActivityAction } from '@/app/(app)/activity/actions';
import { Button } from '@/components/ui/button';

export type ActivityListItem = {
  id: string;
  createdAt: string;
  actorLabel: string;
  summary: string;
  month: string | null;
  canUndo: boolean;
  revertedAt: string | null;
};

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function ActivityFeed({ items }: { items: ActivityListItem[] }) {
  const reduceMotion = useReducedMotion();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <div className='bb-card px-5 py-8 text-center text-[14px] text-[var(--bb-sub)]'>
        Changes from you and your connected agents will show up here.
      </div>
    );
  }

  return (
    <ul className='flex flex-col gap-3'>
      {items.map((item, index) => (
        <motion.li
          key={item.id}
          className='bb-card px-4 py-4 sm:px-5'
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reduceMotion ? 0 : 0.2,
            delay: reduceMotion ? 0 : index * 0.03,
            ease: EASE_OUT,
          }}
        >
          <div className='flex flex-wrap items-start justify-between gap-3'>
            <div className='min-w-0 flex-1'>
              <p className='text-[12px] text-[var(--bb-dim)]'>
                {item.actorLabel}
                {item.month ? ` · ${item.month}` : ''}
                {' · '}
                {formatWhen(item.createdAt)}
              </p>
              <p className='mt-1 text-[14px] text-[var(--bb-text)]'>{item.summary}</p>
              {item.revertedAt ? (
                <p className='mt-1 text-[12px] text-[var(--bb-accent)]'>Undone</p>
              ) : null}
            </div>
            {item.canUndo && !item.revertedAt ? (
              <Button
                size='sm'
                variant='outline'
                disabled={pending}
                onClick={() => {
                  setError(null);
                  setMessage(null);
                  startTransition(async () => {
                    const result = await undoActivityAction(item.id);
                    if (!result.ok) {
                      setError(result.error);
                      return;
                    }
                    setMessage('Change reverted.');
                  });
                }}
              >
                Undo
              </Button>
            ) : null}
          </div>
        </motion.li>
      ))}
      {error ? (
        <p className='text-[13px] text-[var(--bb-danger)]' role='status'>
          {error}
        </p>
      ) : null}
      {message ? (
        <p className='text-[13px] text-[var(--bb-accent)]' role='status'>
          {message}
        </p>
      ) : null}
    </ul>
  );
}

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}