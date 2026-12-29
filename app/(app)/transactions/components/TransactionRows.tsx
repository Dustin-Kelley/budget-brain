'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/shell/Icon';
import { CategoryDot } from '@/components/bb/CategoryColorPicker';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useMediaQuery } from '@/hooks/use-media-query';
import { withMonth } from '@/lib/budget/month';
import { transactionTitle } from '@/lib/budget/math';
import { resolveCategoryColor } from '@/lib/category-colors';
import { claimSubmit, releaseSubmit } from '@/lib/budget/draft';
import {
  assignLineItem,
  rowLabel,
  signedTransactionAmount,
  transactionMeta,
  transactionShortDate,
  type TransactionSection,
} from '@/lib/budget/transactionList';
import { initialsFromName } from '@/lib/avatar';
import { PersonAvatar } from '@/components/bb/PersonAvatar';
import type { BudgetGroup, BudgetTransaction } from '@/lib/budget/types';

export function TransactionSections({
  sections,
  showDates,
  monthParam,
  groups,
  onEdit,
  onDelete,
  onAssign,
  topBar = false,
}: {
  sections: TransactionSection[];
  showDates: boolean;
  monthParam: string;
  groups: BudgetGroup[];
  onEdit: (txn: BudgetTransaction) => void;
  onDelete: (txn: BudgetTransaction) => void;
  onAssign: (txn: BudgetTransaction) => Promise<boolean>;
  topBar?: boolean;
}) {
  if (topBar) {
    return (
      <div className='flex flex-col gap-4'>
        {sections.map((section) => (
          <section
            key={section.key}
            className='bb-top-card px-5 py-2'
          >
            {section.label ? (
              <h2 className='m-0 py-1.5 text-[13px] font-semibold text-[var(--bb-dim)]'>
                {section.label}
              </h2>
            ) : null}
            {section.rows.map((txn) => (
              <TransactionRow
                key={txn.id}
                txn={txn}
                monthParam={monthParam}
                groups={groups}
                showDate={showDates}
                last={false}
                topBar
                onEdit={() => onEdit(txn)}
                onDelete={() => onDelete(txn)}
                onAssign={onAssign}
              />
            ))}
          </section>
        ))}
      </div>
    );
  }

  return (
    <div>
      {sections.map((section) => (
        <div key={section.key}>
          {section.label ? (
            <h2 className='bb-day'>{section.label}</h2>
          ) : null}
          {section.rows.map((txn, index) => (
            <SwipeToDelete
              key={txn.id}
              onDelete={() => onDelete(txn)}
            >
              <TransactionRow
                txn={txn}
                monthParam={monthParam}
                groups={groups}
                showDate={showDates}
                last={index === section.rows.length - 1}
                onEdit={() => onEdit(txn)}
                onDelete={() => onDelete(txn)}
                onAssign={onAssign}
              />
            </SwipeToDelete>
          ))}
        </div>
      ))}
    </div>
  );
}

function TransactionRow({
  txn,
  monthParam,
  groups,
  showDate,
  last,
  topBar = false,
  onEdit,
  onDelete,
  onAssign,
}: {
  txn: BudgetTransaction;
  monthParam: string;
  groups: BudgetGroup[];
  showDate: boolean;
  last: boolean;
  topBar?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onAssign: (txn: BudgetTransaction) => Promise<boolean>;
}) {
  const title = transactionTitle(txn.description);
  const meta = transactionMeta(txn);
  let rowClass = 'bb-row items-start';
  if (last) rowClass = 'bb-row bb-row-last items-start';

  if (topBar) {
    const amount = signedTransactionAmount(txn);
    let amountColor = 'var(--bb-text)';
    if (txn.kind === 'income') amountColor = 'var(--bb-good-text)';
    const dotColor = txn.groupColor ?? 'var(--bb-dim)';

    return (
      <div className='flex min-h-14 items-center gap-3 border-b border-[var(--bb-line-2)] last:border-b-0'>
        <CategoryDot
          color={dotColor}
          className='size-2.5 shrink-0'
        />
        <button
          type='button'
          className='min-w-0 flex-1 cursor-pointer text-left'
          aria-label={`Edit ${rowLabel(txn)}`}
          onClick={onEdit}
        >
          <span className='block font-semibold'>{title}</span>
          <span className='block text-[12px] text-[var(--bb-dim)]'>
            {topBarTransactionSubline(txn, meta, showDate, monthParam)}
          </span>
        </button>
        {txn.lineItemId ? null : (
          <TopBarAssignButton
            txn={txn}
            groups={groups}
            monthParam={monthParam}
            onAssign={onAssign}
          />
        )}
        <b
          className='shrink-0 font-bold tabular-nums'
          style={{ color: amountColor }}
        >
          {amount}
        </b>
      </div>
    );
  }

  return (
    <div className={rowClass}>
      <button
        type='button'
        className='flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left'
        aria-label={`Edit ${rowLabel(txn)}`}
        onClick={onEdit}
      >
        {txn.submitter &&
        (txn.submitter.avatarUrl ||
          initialsFromName(
            txn.submitter.firstName,
            txn.submitter.lastName,
            txn.submitter.email,
          )) ? (
          <PersonAvatar
            firstName={txn.submitter.firstName}
            lastName={txn.submitter.lastName}
            email={txn.submitter.email}
            imageUrl={txn.submitter.avatarUrl}
            className='mt-0.5 size-6 shrink-0 text-[9px]'
            showInitialsFallback={false}
          />
        ) : null}
        <span className='min-w-0 flex-1'>
          <span
            className='line-clamp-2 font-semibold leading-snug break-words'
            title={title}
          >
            {title}
          </span>
          {txn.lineItemId ? (
            <span className='mt-0.5 flex min-w-0 items-center gap-1.5 text-[12.5px] text-[var(--bb-dim)]'>
              {txn.groupColor ? (
                <CategoryDot
                  color={txn.groupColor}
                  className='size-2'
                />
              ) : null}
              <span
                className='min-w-0 truncate leading-snug'
                title={meta}
              >
                {meta}
              </span>
            </span>
          ) : (
            <span className='mt-1 flex min-w-0 flex-wrap items-center gap-1.5'>
              <span className='inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-[var(--bb-surface-2)] px-2 py-0.5 text-[11px] font-semibold tracking-[0.04em] text-[var(--bb-sub)] uppercase'>
                Unassigned
              </span>
              {txn.accountName ? (
                <span className='truncate text-[12.5px] text-[var(--bb-dim)]'>
                  {txn.accountName}
                </span>
              ) : null}
            </span>
          )}
        </span>
        <span
          className='max-w-[40%] shrink-0 text-right font-semibold text-[var(--bb-text)] tabular-nums sm:max-w-none'
          title={signedTransactionAmount(txn)}
        >
          {signedTransactionAmount(txn)}
          {showDate ? (
            <span className='mt-0.5 block text-[12px] font-normal text-[var(--bb-dim)]'>
              {transactionShortDate(txn.date, monthParam)}
            </span>
          ) : null}
        </span>
      </button>
      {txn.lineItemId ? null : (
        <AssignControl
          txn={txn}
          groups={groups}
          monthParam={monthParam}
          onAssign={onAssign}
        />
      )}
      <RowMenu
        title={title}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </div>
  );
}

function RowMenu({
  title,
  onEdit,
  onDelete,
}: {
  title: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type='button'
          aria-label={`Actions for ${title}`}
          className='inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--bb-dim)] hover:bg-[var(--bb-surface-2)] hover:text-[var(--bb-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--bb-text)] active:scale-95 motion-reduce:active:scale-100'
        >
          <Icon
            name='dots-three'
            size={18}
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuItem
          className='cursor-pointer'
          onSelect={onEdit}
        >
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem
          className='cursor-pointer'
          onSelect={onDelete}
        >
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function TopBarAssignButton({
  txn,
  groups,
  monthParam,
  onAssign,
}: {
  txn: BudgetTransaction;
  groups: BudgetGroup[];
  monthParam: string;
  onAssign: (txn: BudgetTransaction) => Promise<boolean>;
}) {
  return (
    <AssignControl
      txn={txn}
      groups={groups}
      monthParam={monthParam}
      onAssign={onAssign}
      compact
    />
  );
}

function transactionSublineTopBar(txn: BudgetTransaction, meta: string) {
  if (!txn.lineItemId) return 'Unassigned';
  if (txn.kind === 'income') return 'Income';
  return meta.replaceAll(' › ', ' · ');
}

function topBarTransactionSubline(
  txn: BudgetTransaction,
  meta: string,
  showDate: boolean,
  monthParam: string,
) {
  let line = transactionSublineTopBar(txn, meta);
  if (showDate) {
    const date = transactionShortDate(txn.date, monthParam);
    if (date) {
      if (line) line = `${line} · ${date}`;
      else line = date;
    }
  }
  return line;
}

function AssignControl({
  txn,
  groups,
  monthParam,
  onAssign,
  compact = false,
}: {
  txn: BudgetTransaction;
  groups: BudgetGroup[];
  monthParam: string;
  onAssign: (txn: BudgetTransaction) => Promise<boolean>;
  compact?: boolean;
}) {
  const isMobile = useMediaQuery('(max-width: 767px)');
  const [open, setOpen] = useState(false);
  const gate = useRef(false);
  const title = transactionTitle(txn.description);

  async function pick(lineItemId: string) {
    if (!claimSubmit(gate)) return;
    const next = assignLineItem(txn, lineItemId, groups);
    if (!next) {
      releaseSubmit(gate);
      return;
    }
    const saved = await onAssign(next);
    releaseSubmit(gate);
    if (!saved) return;
    setOpen(false);
  }

  const picker = (
    <AssignList
      groups={groups}
      monthParam={monthParam}
      onPick={(id) => {
        void pick(id);
      }}
    />
  );

  let triggerClass =
    'bb-ghost bb-ghost-accent shrink-0 px-2.5 py-1.5 text-[12.5px]';
  if (compact) {
    triggerClass =
      'bb-solid h-8 shrink-0 rounded-full px-4 text-[12.5px] font-bold';
  }

  const trigger = (
    <button
      type='button'
      className={triggerClass}
      aria-label={`Assign ${title}`}
    >
      Assign
    </button>
  );

  if (isMobile) {
    return (
      <Drawer
        open={open}
        onOpenChange={setOpen}
      >
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent className='rounded-t-2xl'>
          <div className='max-h-[min(70dvh,560px)] overflow-y-auto px-4 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))]'>
            <DrawerTitle className='text-left text-[16px] font-semibold'>
              Assign to a budget item
            </DrawerTitle>
            <DrawerDescription className='pb-2 text-left text-[13.5px]'>
              {title} counts against the item you pick.
            </DrawerDescription>
            {picker}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
    >
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align='end'
        className='w-80 rounded-2xl p-3'
      >
        <p className='px-2 pb-1 text-[13px] font-semibold'>
          Assign to a budget item
        </p>
        <p className='px-2 pb-2 text-[12.5px] text-[var(--bb-sub)]'>
          {title} counts against the item you pick.
        </p>
        <div className='max-h-80 overflow-y-auto'>{picker}</div>
      </PopoverContent>
    </Popover>
  );
}

function AssignList({
  groups,
  monthParam,
  onPick,
}: {
  groups: BudgetGroup[];
  monthParam: string;
  onPick: (lineItemId: string) => void;
}) {
  const withItems = groups.flatMap((group, index) => {
    if (group.items.length === 0) return [];
    return [{ group, index }];
  });
  if (withItems.length === 0) {
    return (
      <p className='px-2 py-3 text-[13.5px] text-[var(--bb-sub)]'>
        Add a budget item on the{' '}
        <Link href={withMonth('/plan', monthParam)}>Budget</Link> page first.
      </p>
    );
  }

  return (
    <div>
      {withItems.map(({ group, index }) => (
        <div key={group.id}>
          <div className='flex items-center gap-2 px-2 pt-3 pb-1 text-[11px] font-semibold tracking-[0.08em] text-[var(--bb-dim)] uppercase'>
            <CategoryDot
              color={resolveCategoryColor(group.colorKey, index)}
              className='size-2'
            />
            {group.name}
          </div>
          {group.items.map((item) => (
            <button
              key={item.id}
              type='button'
              className='flex min-h-11 w-full cursor-pointer items-center rounded-xl px-2 text-left text-[14px] hover:bg-[var(--bb-surface-2)]'
              onClick={() => onPick(item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

function SwipeToDelete({
  onDelete,
  children,
}: {
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const ignoreClick = useRef(false);
  const dxRef = useRef(0);
  const [dx, setDx] = useState(0);
  const dragging = useRef(false);

  function onTouchStart(event: React.TouchEvent) {
    const touch = event.changedTouches[0];
    if (!touch) return;
    start.current = { x: touch.clientX, y: touch.clientY };
    dragging.current = false;
  }

  function onTouchMove(event: React.TouchEvent) {
    if (!start.current) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const nextX = touch.clientX - start.current.x;
    const nextY = touch.clientY - start.current.y;
    if (!dragging.current) {
      if (Math.abs(nextX) < 8 && Math.abs(nextY) < 8) return;
      if (Math.abs(nextY) > Math.abs(nextX)) {
        start.current = null;
        return;
      }
      dragging.current = true;
    }
    const next = Math.min(0, Math.max(-96, nextX));
    dxRef.current = next;
    setDx(next);
  }

  function onTouchEnd() {
    if (dxRef.current < -72) {
      ignoreClick.current = true;
      onDelete();
    }
    dxRef.current = 0;
    setDx(0);
    start.current = null;
    dragging.current = false;
  }

  return (
    <div className='relative overflow-hidden'>
      <div className='absolute inset-y-0 right-0 flex items-center pr-3'>
        <span className='rounded-full bg-[var(--bb-text)] px-3 py-1 text-[12px] font-semibold text-[var(--bb-bg)]'>
          Delete
        </span>
      </div>
      <div
        className='relative bg-[var(--bb-surface)]'
        style={{
          transform: `translateX(${dx}px)`,
          transition: dx === 0 ? 'transform 0.15s ease' : undefined,
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onClickCapture={(event) => {
          if (!ignoreClick.current) return;
          event.preventDefault();
          event.stopPropagation();
          ignoreClick.current = false;
        }}
      >
        {children}
      </div>
    </div>
  );
}
