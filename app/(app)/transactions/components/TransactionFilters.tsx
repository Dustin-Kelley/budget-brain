'use client';

import { Icon } from '@/components/shell/Icon';
import type { BudgetAccount, BudgetGroup } from '@/lib/budget/types';
import {
  accountFilterLabel,
  categoryFilterLabel,
  categorySelectValue,
  hasListFilters,
  type TransactionListQuery,
  type TransactionSort,
} from '@/lib/budget/transactionList';

export function TransactionFilters({
  query,
  groups,
  accounts,
  accountsLinked,
  shown,
  total,
  onSearch,
  onUpdate,
  onClear,
  topBar = false,
}: {
  query: TransactionListQuery;
  groups: BudgetGroup[];
  accounts: BudgetAccount[];
  accountsLinked: boolean;
  shown: number;
  total: number;
  onSearch: (value: string) => void;
  onUpdate: (patch: Partial<TransactionListQuery>) => void;
  onClear: () => void;
  topBar?: boolean;
}) {
  const categoryLabel = categoryFilterLabel(groups, query);
  const accountLabel = accountsLinked
    ? accountFilterLabel(accounts, query.accountId)
    : null;
  const narrowed = hasListFilters(query) || query.sort !== 'newest';
  let countLine = `${shown} transactions`;
  if (shown === 1) countLine = '1 transaction';
  if (shown !== total) countLine = `Showing ${shown} of ${total}`;

  if (topBar) {
    const allActive =
      !query.unassigned &&
      query.kind === 'all' &&
      !query.groupId &&
      !query.itemId &&
      !query.q.trim();

    return (
      <div className='flex flex-wrap items-center gap-2'>
        <label className='bb-top-search-wrap'>
          <Icon
            name='magnifying-glass'
            size={18}
            aria-hidden
          />
          <input
            value={query.q}
            placeholder='Search payee, note, or amount'
            aria-label='Search payee, note, or amount'
            onChange={(event) => onSearch(event.target.value)}
          />
        </label>
        <button
          type='button'
          className='bb-top-chip'
          data-on={allActive}
          aria-pressed={allActive}
          onClick={() =>
            onUpdate({
              unassigned: false,
              kind: 'all',
              groupId: undefined,
              itemId: undefined,
            })
          }
        >
          All
        </button>
        <button
          type='button'
          className='bb-top-chip'
          data-on={query.unassigned}
          aria-pressed={query.unassigned}
          onClick={() => onUpdate({ unassigned: !query.unassigned })}
        >
          Unassigned
        </button>
        <button
          type='button'
          className='bb-top-chip'
          data-on={query.kind === 'income'}
          aria-pressed={query.kind === 'income'}
          onClick={() =>
            onUpdate({ kind: query.kind === 'income' ? 'all' : 'income' })
          }
        >
          Income
        </button>
        <button
          type='button'
          className='bb-top-chip'
          data-on={query.kind === 'expense'}
          aria-pressed={query.kind === 'expense'}
          onClick={() =>
            onUpdate({ kind: query.kind === 'expense' ? 'all' : 'expense' })
          }
        >
          Expense
        </button>
        <select
          className='bb-top-filter-pill'
          aria-label='Category or line item'
          value={categorySelectValue(groups, query)}
          onChange={(event) => onCategory(event.target.value, onUpdate)}
        >
          <option value=''>All categories</option>
          {groups.map((group) => (
            <optgroup
              key={group.id}
              label={group.name}
            >
              <option value={`group:${group.id}`}>All in {group.name}</option>
              {group.items.map((item) => (
                <option
                  key={item.id}
                  value={`item:${item.id}`}
                >
                  {item.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <select
          className='bb-top-filter-pill'
          aria-label='Sort transactions'
          value={query.sort}
          onChange={(event) =>
            onUpdate({ sort: event.target.value as TransactionSort })
          }
        >
          <option value='newest'>Newest</option>
          <option value='oldest'>Oldest</option>
          <option value='amount'>Amount</option>
        </select>
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-3'>
      <label className='relative block'>
        <span className='sr-only'>Search payee, note, or amount</span>
        <Icon
          name='magnifying-glass'
          size={16}
          aria-hidden
          className='pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--bb-dim)]'
        />
        <input
          value={query.q}
          placeholder='Search payee, note, or amount'
          className='bb-field bb-search'
          onChange={(event) => onSearch(event.target.value)}
        />
        {query.q ? (
          <button
            type='button'
            className='absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[var(--bb-dim)]'
            aria-label='Clear search'
            onClick={() => onSearch('')}
          >
            <Icon
              name='x'
              size={14}
            />
          </button>
        ) : null}
      </label>

      <div className='flex flex-wrap items-center gap-2'>
        <button
          type='button'
          className='bb-chip'
          data-on={query.unassigned}
          aria-pressed={query.unassigned}
          onClick={() => onUpdate({ unassigned: !query.unassigned })}
        >
          Unassigned
        </button>
        <button
          type='button'
          className='bb-chip'
          data-on={query.kind === 'income'}
          aria-pressed={query.kind === 'income'}
          onClick={() =>
            onUpdate({ kind: query.kind === 'income' ? 'all' : 'income' })
          }
        >
          Income
        </button>
        <button
          type='button'
          className='bb-chip'
          data-on={query.kind === 'expense'}
          aria-pressed={query.kind === 'expense'}
          onClick={() =>
            onUpdate({ kind: query.kind === 'expense' ? 'all' : 'expense' })
          }
        >
          Expense
        </button>
      </div>

      <div className='flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center'>
        <label className='flex min-w-0 flex-col gap-1 text-[12px] text-[var(--bb-dim)] md:min-w-[220px]'>
          Category or line item
          <select
            className='bb-field bb-filter'
            value={categorySelectValue(groups, query)}
            onChange={(event) => onCategory(event.target.value, onUpdate)}
          >
            <option value=''>All categories</option>
            {groups.map((group) => (
              <optgroup
                key={group.id}
                label={group.name}
              >
                <option value={`group:${group.id}`}>All in {group.name}</option>
                {group.items.map((item) => (
                  <option
                    key={item.id}
                    value={`item:${item.id}`}
                  >
                    {item.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        {accountsLinked ? (
          <label className='flex min-w-0 flex-col gap-1 text-[12px] text-[var(--bb-dim)] md:min-w-[180px]'>
            Account
            <select
              className='bb-field bb-filter'
              value={query.accountId ?? ''}
              onChange={(event) =>
                onUpdate({ accountId: event.target.value || undefined })
              }
            >
              <option value=''>All accounts</option>
              {accounts.map((account) => (
                <option
                  key={account.id}
                  value={account.id}
                >
                  {account.name}
                </option>
              ))}
              {query.accountId &&
              !accounts.some((account) => account.id === query.accountId) ? (
                <option value={query.accountId}>Account</option>
              ) : null}
            </select>
          </label>
        ) : null}

        <label className='flex min-w-0 flex-col gap-1 text-[12px] text-[var(--bb-dim)] md:min-w-[140px]'>
          Sort
          <select
            className='bb-field bb-filter'
            value={query.sort}
            onChange={(event) =>
              onUpdate({ sort: event.target.value as TransactionSort })
            }
          >
            <option value='newest'>Newest</option>
            <option value='oldest'>Oldest</option>
            <option value='amount'>Amount</option>
          </select>
        </label>
      </div>

      <div className='flex flex-wrap items-center gap-2'>
        <p className='text-[13px] text-[var(--bb-sub)]'>{countLine}</p>
        {query.q.trim() ? (
          <ClearChip
            label={`“${query.q.trim()}”`}
            onClear={() => onSearch('')}
          />
        ) : null}
        {categoryLabel ? (
          <ClearChip
            label={categoryLabel}
            onClear={() => onUpdate({ groupId: undefined, itemId: undefined })}
          />
        ) : null}
        {accountLabel ? (
          <ClearChip
            label={accountLabel}
            onClear={() => onUpdate({ accountId: undefined })}
          />
        ) : null}
        {query.sort !== 'newest' ? (
          <ClearChip
            label={sortLabel(query.sort)}
            onClear={() => onUpdate({ sort: 'newest' })}
          />
        ) : null}
        {narrowed ? (
          <button
            type='button'
            className='bb-chip'
            onClick={onClear}
          >
            Clear
          </button>
        ) : null}
      </div>
    </div>
  );
}

function ClearChip({
  label,
  onClear,
}: {
  label: string;
  onClear: () => void;
}) {
  return (
    <button
      type='button'
      className='bb-chip'
      data-on='true'
      onClick={onClear}
    >
      <span className='max-w-[14rem] truncate'>{label}</span>
      <Icon
        name='x'
        size={12}
        aria-hidden
      />
      <span className='sr-only'>Remove {label}</span>
    </button>
  );
}

function sortLabel(sort: TransactionSort) {
  if (sort === 'oldest') return 'Oldest';
  if (sort === 'amount') return 'Amount';
  return 'Newest';
}

function onCategory(
  value: string,
  onUpdate: (patch: Partial<TransactionListQuery>) => void,
) {
  if (!value) {
    onUpdate({ groupId: undefined, itemId: undefined });
    return;
  }
  if (value.startsWith('group:')) {
    onUpdate({ groupId: value.slice('group:'.length), itemId: undefined });
    return;
  }
  if (value.startsWith('item:')) {
    onUpdate({ itemId: value.slice('item:'.length), groupId: undefined });
  }
}
