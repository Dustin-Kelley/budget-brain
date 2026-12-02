import { dayOfIso, isIsoDate, monthAfterOnDay, addMonths } from './dates';
import { monthlyInterestCents } from './money';

/**
 * Payoff math for any installment-style debt.
 *
 * Each payment is one month. Interest is the balance times APR/12, rounded
 * half-up to the cent. Principal is the rest. The last payment is only what
 * is left, including that month's interest.
 *
 * A payment that does not exceed the interest never pays the debt off. The
 * schedule stops instead of growing forever.
 *
 * Linked budget payments use the same split. Each expense after the anchor
 * date is one monthly payment, in date order, even if two fall in one month.
 * Payments on or before the anchor are already inside the stored balance.
 */

export const MAX_SCHEDULE_MONTHS = 1200;

export type PayoffBlock =
  | null
  | 'payment_below_interest'
  | 'non_positive_payment'
  | 'term_limit';

export type ScheduleRow = {
  paymentNumber: number;
  date: string | null;
  paymentCents: number;
  interestCents: number;
  principalCents: number;
  balanceCents: number;
};

export type AmortizationSchedule = {
  rows: ScheduleRow[];
  payoffDate: string | null;
  totalInterestCents: number;
  totalPaidCents: number;
  months: number;
  paysOff: boolean;
  blocked: PayoffBlock;
};

export type AppliedPayment = {
  id?: string;
  date: string;
  paymentCents: number;
  interestCents: number;
  principalCents: number;
  balanceCents: number;
};

export type LinkedPayment = {
  id?: string;
  date: string;
  amountCents: number;
};

const PAID_OFF: AmortizationSchedule = {
  rows: [],
  payoffDate: null,
  totalInterestCents: 0,
  totalPaidCents: 0,
  months: 0,
  paysOff: true,
  blocked: null,
};

function emptyBlocked(blocked: PayoffBlock): AmortizationSchedule {
  return {
    rows: [],
    payoffDate: null,
    totalInterestCents: 0,
    totalPaidCents: 0,
    months: 0,
    paysOff: false,
    blocked,
  };
}

function paymentDate(firstPaymentDate: string | null, index: number): string | null {
  if (!firstPaymentDate || !isIsoDate(firstPaymentDate)) return null;
  return addMonths(firstPaymentDate, index);
}

export function buildSchedule(input: {
  balanceCents: number;
  aprPercent: number;
  paymentCents: number;
  firstPaymentDate?: string | null;
}): AmortizationSchedule {
  const balanceStart = Math.round(input.balanceCents);
  if (balanceStart <= 0) return PAID_OFF;
  if (input.paymentCents <= 0) return emptyBlocked('non_positive_payment');

  const first =
    input.firstPaymentDate && isIsoDate(input.firstPaymentDate)
      ? input.firstPaymentDate
      : null;

  const rows: ScheduleRow[] = [];
  let balance = balanceStart;
  let totalInterest = 0;
  let totalPaid = 0;

  for (let number = 1; number <= MAX_SCHEDULE_MONTHS; number += 1) {
    const interest = monthlyInterestCents(balance, input.aprPercent);
    if (input.paymentCents <= interest) {
      return {
        rows,
        payoffDate: null,
        totalInterestCents: totalInterest,
        totalPaidCents: totalPaid,
        months: rows.length,
        paysOff: false,
        blocked: 'payment_below_interest',
      };
    }

    let principal = input.paymentCents - interest;
    let payment = input.paymentCents;
    if (principal > balance) {
      principal = balance;
      payment = interest + principal;
    }

    balance -= principal;
    totalInterest += interest;
    totalPaid += payment;
    rows.push({
      paymentNumber: number,
      date: paymentDate(first, number - 1),
      paymentCents: payment,
      interestCents: interest,
      principalCents: principal,
      balanceCents: balance,
    });

    if (balance === 0) {
      const last = rows[rows.length - 1];
      return {
        rows,
        payoffDate: last.date,
        totalInterestCents: totalInterest,
        totalPaidCents: totalPaid,
        months: rows.length,
        paysOff: true,
        blocked: null,
      };
    }
  }

  return {
    rows,
    payoffDate: null,
    totalInterestCents: totalInterest,
    totalPaidCents: totalPaid,
    months: rows.length,
    paysOff: false,
    blocked: 'term_limit',
  };
}

export function applyPayments(input: {
  balanceCents: number;
  anchorDate: string;
  aprPercent: number;
  payments: LinkedPayment[];
}): {
  balanceCents: number;
  totalInterestCents: number;
  totalPrincipalCents: number;
  applied: AppliedPayment[];
} {
  let balance = Math.max(0, Math.round(input.balanceCents));
  const upcoming = input.payments
    .filter((payment) => payment.date > input.anchorDate && payment.amountCents > 0)
    .slice()
    .sort((a, b) => {
      const byDate = a.date.localeCompare(b.date);
      if (byDate !== 0) return byDate;
      return (a.id ?? '').localeCompare(b.id ?? '');
    });

  const applied: AppliedPayment[] = [];
  let totalInterest = 0;
  let totalPrincipal = 0;

  for (const payment of upcoming) {
    if (balance <= 0) break;
    const interest = monthlyInterestCents(balance, input.aprPercent);
    let principal = payment.amountCents - interest;
    if (principal > balance) principal = balance;
    balance -= principal;
    if (balance < 0) balance = 0;
    totalInterest += interest;
    totalPrincipal += principal;
    applied.push({
      id: payment.id,
      date: payment.date,
      paymentCents: payment.amountCents,
      interestCents: interest,
      principalCents: principal,
      balanceCents: balance,
    });
  }

  return {
    balanceCents: balance,
    totalInterestCents: totalInterest,
    totalPrincipalCents: totalPrincipal,
    applied,
  };
}

export function payoffComparison(
  required: AmortizationSchedule,
  planned: AmortizationSchedule | null,
): { monthsSaved: number | null; interestSavedCents: number | null } {
  if (!planned || !required.paysOff || !planned.paysOff) {
    return { monthsSaved: null, interestSavedCents: null };
  }
  return {
    monthsSaved: required.months - planned.months,
    interestSavedCents: required.totalInterestCents - planned.totalInterestCents,
  };
}

/** First date of the remaining schedule after payments already applied. */
export function remainingStartDate(
  firstPaymentDate: string | null,
  applied: AppliedPayment[],
): string | null {
  if (!firstPaymentDate || !isIsoDate(firstPaymentDate)) return null;
  if (applied.length === 0) return firstPaymentDate;
  const last = applied[applied.length - 1];
  const day = dayOfIso(firstPaymentDate);
  if (day === null) return null;
  return monthAfterOnDay(last.date, day);
}
