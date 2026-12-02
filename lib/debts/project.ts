import {
  applyPayments,
  buildSchedule,
  payoffComparison,
  remainingStartDate,
  type AmortizationSchedule,
  type AppliedPayment,
  type LinkedPayment,
} from './amortization';

export type DebtMathInput = {
  originalBalanceCents: number;
  balanceCents: number;
  anchorDate: string;
  aprPercent: number;
  requiredPaymentCents: number;
  plannedPaymentCents: number | null;
  firstPaymentDate: string | null;
  payments: LinkedPayment[];
};

export type DebtProjection = {
  currentBalanceCents: number;
  originalBalanceCents: number;
  paidCents: number;
  /** 0–100. Stays at 0 when the balance is above the original amount. */
  progressPercent: number;
  balanceAboveOriginal: boolean;
  required: AmortizationSchedule;
  planned: AmortizationSchedule | null;
  monthsSaved: number | null;
  interestSavedCents: number | null;
  applied: AppliedPayment[];
};

export function projectDebt(input: DebtMathInput): DebtProjection {
  const appliedResult = applyPayments({
    balanceCents: input.balanceCents,
    anchorDate: input.anchorDate,
    aprPercent: input.aprPercent,
    payments: input.payments,
  });

  const start = remainingStartDate(
    input.firstPaymentDate,
    appliedResult.applied,
  );

  const required = buildSchedule({
    balanceCents: appliedResult.balanceCents,
    aprPercent: input.aprPercent,
    paymentCents: input.requiredPaymentCents,
    firstPaymentDate: start,
  });

  let planned: AmortizationSchedule | null = null;
  if (input.plannedPaymentCents !== null && input.plannedPaymentCents > 0) {
    planned = buildSchedule({
      balanceCents: appliedResult.balanceCents,
      aprPercent: input.aprPercent,
      paymentCents: input.plannedPaymentCents,
      firstPaymentDate: start,
    });
  }

  const comparison = payoffComparison(required, planned);
  const original = Math.max(0, input.originalBalanceCents);
  const current = appliedResult.balanceCents;
  let paid = original - current;
  if (paid < 0) paid = 0;
  let progress = 0;
  if (original > 0) {
    progress = Math.round((paid / original) * 1000) / 10;
    if (progress > 100) progress = 100;
    if (progress < 0) progress = 0;
  }

  return {
    currentBalanceCents: current,
    originalBalanceCents: original,
    paidCents: paid,
    progressPercent: progress,
    balanceAboveOriginal: current > original,
    required,
    planned,
    monthsSaved: comparison.monthsSaved,
    interestSavedCents: comparison.interestSavedCents,
    applied: appliedResult.applied,
  };
}
