'use client';

import { useRef, useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Remove',
  cancelLabel = 'Cancel',
  pendingLabel,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  pendingLabel?: string;
  onConfirm: () => Promise<boolean> | boolean;
}) {
  const [pending, setPending] = useState(false);
  const lock = useRef(false);

  function handleOpenChange(next: boolean) {
    if (!next && lock.current) return;
    onOpenChange(next);
  }

  async function confirm() {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    let confirmed = false;
    try {
      confirmed = Boolean(await onConfirm());
    } finally {
      lock.current = false;
      setPending(false);
    }
    if (confirmed) onOpenChange(false);
  }

  let confirmText = confirmLabel;
  if (pending && pendingLabel) confirmText = pendingLabel;

  return (
    <AlertDialog
      open={open}
      onOpenChange={handleOpenChange}
    >
      <AlertDialogContent
        onEscapeKeyDown={(event) => {
          if (lock.current) event.preventDefault();
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            className={cn(
              buttonVariants({ variant: 'destructive' }),
              'cursor-pointer hover:opacity-100',
            )}
            disabled={pending}
            aria-busy={pending}
            onClick={(event) => {
              event.preventDefault();
              void confirm();
            }}
          >
            {confirmText}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
