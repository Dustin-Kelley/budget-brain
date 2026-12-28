'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import {
  importLedgerFile,
  type ImportResult,
} from '@/app/mutations/importLedgerFile';
import { claimSubmit, releaseSubmit } from '@/lib/budget/draft';
import { Icon } from '@/components/shell/Icon';

type AccountOption = {
  id: string;
  name: string;
  institution: string | null;
};

type CategoryOption = {
  id: string;
  name: string;
};

const QUICK_IMPORT_MAX_BYTES = 900_000;

export function LedgerImportForm({
  accounts,
  categories,
}: {
  accounts: AccountOption[];
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState('none');
  const [pending, setPending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const gate = useRef(false);

  if (accounts.length === 0) {
    return (
      <p className='text-[14px] text-[var(--bb-sub)]'>
        Add at least one account, then you can import CSV, OFX, or QFX bank
        exports here.
      </p>
    );
  }

  const spendCategories = categories.filter((c) => c.name !== 'Income');

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!claimSubmit(gate)) return;

    const file = fileRef.current?.files?.[0];
    if (!file) {
      toast.error('Choose a file to import.');
      releaseSubmit(gate);
      return;
    }
    if (!accountId) {
      toast.error('Choose an account to import into.');
      releaseSubmit(gate);
      return;
    }
    if (file.size > QUICK_IMPORT_MAX_BYTES) {
      toast.error('File is too large for quick import.', {
        description: 'Use the full import wizard with column mapping.',
      });
      releaseSubmit(gate);
      return;
    }

    const formData = new FormData();
    formData.set('account_id', accountId);
    formData.set('spend_category_id', categoryId);
    formData.set('file', file);

    setPending(true);
    try {
      let result: ImportResult;
      try {
        result = await importLedgerFile(formData);
      } catch {
        toast.error('Import failed.', {
          description: 'Check your connection and try again.',
        });
        return;
      }

      if (result.error) {
        toast.error(result.error);
        return;
      }
      const imported = result.imported ?? 0;
      const skipped = result.skipped ?? 0;
      if (imported === 0 && skipped > 0) {
        toast.message('Nothing new to import', {
          description: `${skipped} row${skipped === 1 ? '' : 's'} already on this account.`,
        });
      } else {
        const parts = [`${imported} transaction${imported === 1 ? '' : 's'} added`];
        if (skipped > 0) {
          parts.push(`${skipped} duplicate${skipped === 1 ? '' : 's'} skipped`);
        }
        toast.success('Import complete', { description: parts.join(' · ') });
      }
      if (fileRef.current) fileRef.current.value = '';
      router.refresh();
    } finally {
      releaseSubmit(gate);
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        void onSubmit(event);
      }}
      className='flex flex-col gap-4'
    >
      <p className='text-[14px] leading-relaxed text-[var(--bb-sub)]'>
        Upload a bank export (CSV, OFX, or QFX). Re-importing skips rows we
        already stored for that account. Need column mapping or a large file?{' '}
        <Link
          href='/transactions/import'
          className='text-[var(--bb-accent)] underline underline-offset-2'
        >
          Use the full import wizard
        </Link>
        .
      </p>

      <label className='flex flex-col gap-1.5'>
        <span className='bb-kicker'>File</span>
        <input
          ref={fileRef}
          name='file'
          type='file'
          accept='.csv,.ofx,.qfx,text/csv,application/vnd.intu.qfx,application/x-ofx'
          required
          disabled={pending}
          className='bb-field bg-[var(--bb-surface-2)] text-[14px] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--bb-surface-3)] file:px-3 file:py-1.5 file:text-[13px] file:font-medium'
        />
      </label>

      <div className='grid gap-4 sm:grid-cols-2'>
        <label className='flex flex-col gap-1.5'>
          <span className='bb-kicker'>Into account</span>
          <select
            name='account_id'
            value={accountId}
            onChange={(event) => setAccountId(event.target.value)}
            disabled={pending}
            required
            className='bb-field cursor-pointer bg-[var(--bb-surface-2)]'
          >
            {accounts.map((account) => (
              <option
                key={account.id}
                value={account.id}
              >
                {account.name}
                {account.institution ? ` · ${account.institution}` : ''}
              </option>
            ))}
          </select>
        </label>

        <label className='flex flex-col gap-1.5'>
          <span className='bb-kicker'>Default category (spending)</span>
          <select
            name='spend_category_id'
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            disabled={pending}
            className='bb-field cursor-pointer bg-[var(--bb-surface-2)]'
          >
            <option value='none'>Uncategorized</option>
            {spendCategories.map((category) => (
              <option
                key={category.id}
                value={category.id}
              >
                {category.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className='flex flex-wrap items-center gap-3'>
        <button
          type='submit'
          disabled={pending}
          className='bb-solid inline-flex items-center gap-2 disabled:opacity-60'
          aria-busy={pending}
        >
          <Icon
            name='arrows-left-right'
            size={16}
          />
          {pending ? 'Importing…' : 'Import transactions'}
        </button>
      </div>
    </form>
  );
}