'use client';

import { useRef, useState } from 'react';
import { Icon } from '@/components/shell/Icon';
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Drawer,
  DrawerContent,
  DrawerTrigger,
} from '@/components/ui/drawer';
import { useMediaQuery } from '@/hooks/use-media-query';
import { cn } from '@/lib/utils';
import {
  TransactionForm,
  focusAmountField,
  type LiveTransactionCommit,
  type TransactionEditor,
} from './TransactionFormDialog';
import type { TransactionDraft } from '@/lib/budget/types';
import type {
  BudgetAccount,
  BudgetGroup,
} from '@/lib/budget/types';

export function AddTransactionFab({
  open,
  editor,
  onOpenChange,
  onClose,
  onViewDetails,
  onCommitTransaction,
  groups,
  accounts,
  accountsLinked,
  monthParam,
}: {
  open: boolean;
  editor: TransactionEditor | null;
  onOpenChange: (open: boolean) => void;
  onClose: () => void;
  onViewDetails?: (lineItemId: string, draft: TransactionDraft) => void;
  onCommitTransaction: LiveTransactionCommit;
  groups: BudgetGroup[];
  accounts: BudgetAccount[];
  accountsLinked: boolean;
  monthParam: string;
}) {
  const isMobile = useMediaQuery('(max-width: 767px)');
  const latest = useRef<TransactionEditor | null>(null);
  if (editor) latest.current = editor;
  const shown = editor ?? latest.current;

  const form = shown ? (
    <TransactionForm
      key={shown.token}
      initial={shown.draft}
      groups={groups}
      accounts={accounts}
      accountsLinked={accountsLinked}
      monthParam={monthParam}
      onClose={onClose}
      onViewDetails={onViewDetails}
      onCommitTransaction={onCommitTransaction}
      surface={isMobile ? 'drawer' : 'dialog'}
    />
  ) : null;

  if (isMobile) {
    return (
      <Drawer
        open={open}
        onOpenChange={onOpenChange}
        autoFocus={false}
      >
        <DrawerTrigger asChild>
          <FabButton />
        </DrawerTrigger>
        <DrawerContent className='rounded-t-2xl data-[vaul-drawer-direction=bottom]:max-h-[min(92dvh,760px)]!'>
          <div className='max-h-[min(84dvh,700px)] overflow-y-auto overscroll-contain px-4 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))]'>
            {form}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogTrigger asChild>
        <FabButton />
      </DialogTrigger>
      <DialogContent
        className='max-h-[min(40rem,85vh)] overflow-y-auto sm:max-w-[440px]'
        onOpenAutoFocus={focusAmountField}
      >
        {form}
      </DialogContent>
    </Dialog>
  );
}

function FabButton({
  className,
  onClick,
  ...props
}: React.ComponentProps<'button'>) {
  const [spinning, setSpinning] = useState(false);

  return (
    <button
      {...props}
      type='button'
      aria-label='Add transaction'
      className={cn('bb-fab', className)}
      onClick={(event) => {
        onClick?.(event);
        setSpinning(true);
      }}
    >
      <span
        className='bb-fab-icon'
        data-spinning={spinning}
        onAnimationEnd={() => setSpinning(false)}
      >
        <Icon
          name='plus'
          weight='bold'
          size={22}
          aria-hidden
        />
      </span>
    </button>
  );
}
