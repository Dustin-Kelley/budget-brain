'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import {
  importLedgerFile,
  type ImportResult,
} from '@/app/mutations/importLedgerFile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { claimSubmit, releaseSubmit } from '@/lib/budget/draft';
import { QUICK_IMPORT_MAX_BYTES } from '@/lib/ledger/importLimits';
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

      <div className='flex flex-col gap-1.5'>
        <span className='bb-kicker'>File</span>
        <Input
          ref={fileRef}
          name='file'
          type='file'
          accept='.csv,.ofx,.qfx,text/csv,application/vnd.intu.qfx,application/x-ofx'
          required
          disabled={pending}
          className='bg-[var(--bb-surface-2)] text-[14px]'
        />
      </div>

      <div className='grid gap-4 sm:grid-cols-2'>
        <div className='flex flex-col gap-1.5'>
          <span className='bb-kicker'>Into account</span>
          <Select
            value={accountId}
            onValueChange={setAccountId}
            disabled={pending}
          >
            <SelectTrigger className='w-full bg-[var(--bb-surface-2)]'>
              <SelectValue placeholder='Choose account' />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((account) => (
                <SelectItem key={account.id} value={account.id}>
                  {account.name}
                  {account.institution ? ` · ${account.institution}` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <input type='hidden' name='account_id' value={accountId} />
        </div>

        <div className='flex flex-col gap-1.5'>
          <span className='bb-kicker'>Default category (spending)</span>
          <Select
            value={categoryId}
            onValueChange={setCategoryId}
            disabled={pending}
          >
            <SelectTrigger className='w-full bg-[var(--bb-surface-2)]'>
              <SelectValue placeholder='Uncategorized' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='none'>Uncategorized</SelectItem>
              {spendCategories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <input type='hidden' name='spend_category_id' value={categoryId} />
        </div>
      </div>

      <div className='flex flex-wrap items-center gap-3'>
        <Button type='submit' disabled={pending} className='gap-2' aria-busy={pending}>
          <Icon name='arrows-left-right' size={16} />
          {pending ? 'Importing…' : 'Import transactions'}
        </Button>
      </div>
    </form>
  );
}