'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';
import { rolloverBudget } from '@/app/mutations/rolloverBudget';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { getPreviousMonth } from "@/lib/utils";
import { Spinner } from '@/components/app/Spinner';
import {
  beginLocalHouseholdMutation,
  endLocalHouseholdMutation,
} from '@/lib/householdSync/client';

export function BudgetRolloverButton({ month }: { month: string | undefined }) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  // Placeholder: Assume current month always has a budget for now
  const currentMonthHasBudget = true;

  const handleRollover = async () => {
    setIsLoading(true);
    const fromDate = getPreviousMonth(month);
    const toDate = month;
    if (!fromDate || !toDate) {
      toast.error('Invalid month for rollover.');
      setIsLoading(false);
      return;
    }
    beginLocalHouseholdMutation();
    try {
      const result = await rolloverBudget({ fromDate, toDate });
      if (result?.success) {
        return;
      }
      toast.error(result?.error?.message || 'Failed to roll over budget.');
    } finally {
      endLocalHouseholdMutation();
      setIsLoading(false);
      setOpen(false);
      router.refresh();
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="default" disabled={isLoading}>
          {isLoading ? <Spinner size="sm" tone="inherit" /> : 'Roll Over Previous Month'}
        </Button>
      </AlertDialogTrigger>
      {currentMonthHasBudget && (
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Overwrite Current Budget?</AlertDialogTitle>
            <AlertDialogDescription>
              This will overwrite your current month&apos;s budget with the previous month&apos;s categories, line items, and planned amounts. This action cannot be undone. Continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRollover} disabled={isLoading}>
              Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      )}
    </AlertDialog>
  );
}

