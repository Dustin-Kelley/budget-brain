import type { AmortizationSchedule } from './amortization';
import { dayOrdinal, formatDisplayDate } from './dates';
import { debtKindLabel } from './kinds';
import { centsToDollars, dollarsToCents } from './money';
import { projectDebt, type DebtProjection } from './project';
import type { DebtDraft } from './input';
import { formatCurrency } from '@/lib/ledger/constants';

export type DebtRecord = {
  id: string;
  name: string;
  lender: string | null;
  kind: string;
  originalBalance: number;
  balance: number;
  balanceAsOf: string;
  apr: number;
  termMonths: number | null;
  requiredPayment: number;
  plannedPayment: number | null;
  dueDay: number | null;
  startDate: string | null;
  finalPaymentDate: string | null;
  notes: string | null;
  archived: boolean;
};

export type DebtPaymentRecord = {
  id: string;
  date: string;
  amount: number;
  description: string;
};

export type ScheduleTableRow = {
  paymentNumber: number;
  dateLabel: string;
  paymentLabel: string;
  interestLabel: string;
  principalLabel: string;
  balanceLabel: string;
};

export type ScheduleView = {
  title: string;
  paymentLabel: string;
  payoffLabel: string;
  monthsLabel: string;
  interestLabel: string;
  note: string | null;
  rows: ScheduleTableRow[];
};

export type DebtCardView = {
  id: string;
  name: string;
  meta: string;
  archived: boolean;
  balanceLabel: string;
  balanceAmount: number;
  monthlyPayment: number;
  subtitleLine: string;
  progressPercent: number;
  progressLabel: string;
  requiredLine: string;
  plannedLine: string | null;
  savingsLine: string | null;
};

export type DebtPaymentView = {
  id: string;
  dateLabel: string;
  description: string;
  amountLabel: string;
  splitLabel: string;
};

export type DebtDetailView = {
  record: DebtRecord;
  draft: DebtDraft;
  kindLabel: string;
  aprLabel: string;
  dueLabel: string | null;
  anchorLabel: string;
  contractEndLabel: string | null;
  balanceLabel: string;
  originalLabel: string;
  progressPercent: number;
  progressLabel: string;
  balanceAboveOriginal: boolean;
  required: ScheduleView;
  planned: ScheduleView | null;
  savingsLine: string | null;
  linkedNames: string[];
  payments: DebtPaymentView[];
  paymentCount: number;
};

function moneyLabel(cents: number) {
  return formatCurrency(centsToDollars(cents));
}

function monthsLabel(months: number) {
  if (months === 1) return '1 payment';
  return `${months} payments`;
}

function blockedNote(schedule: AmortizationSchedule): string | null {
  if (schedule.blocked === 'payment_below_interest') {
    return 'This payment does not cover the interest, so the balance does not fall.';
  }
  if (schedule.blocked === 'non_positive_payment') {
    return 'Enter a payment above zero to see a payoff date.';
  }
  if (schedule.blocked === 'term_limit') {
    return 'This payment does not pay the debt off within 100 years.';
  }
  return null;
}

function payoffLabel(schedule: AmortizationSchedule) {
  if (schedule.paysOff && schedule.months === 0) return 'Paid off';
  if (schedule.paysOff && schedule.payoffDate) {
    return formatDisplayDate(schedule.payoffDate);
  }
  if (schedule.paysOff) return monthsLabel(schedule.months);
  return 'Does not pay off';
}

export function savingsSentence(
  monthsSaved: number | null,
  interestSavedCents: number | null,
): string | null {
  if (monthsSaved === null || interestSavedCents === null) return null;
  const monthCount = Math.abs(monthsSaved);
  let timing = 'Same number of payments';
  if (monthsSaved > 0) {
    const word = monthCount === 1 ? 'month' : 'months';
    timing = `${monthCount} ${word} sooner`;
  }
  if (monthsSaved < 0) {
    const word = monthCount === 1 ? 'month' : 'months';
    timing = `${monthCount} ${word} longer`;
  }

  const interest = formatCurrency(centsToDollars(Math.abs(interestSavedCents)));
  let interestLine = 'same interest';
  if (interestSavedCents > 0) interestLine = `${interest} less interest`;
  if (interestSavedCents < 0) interestLine = `${interest} more interest`;
  return `${timing}, ${interestLine}.`;
}

function scheduleView(
  title: string,
  paymentCents: number,
  schedule: AmortizationSchedule,
): ScheduleView {
  return {
    title,
    paymentLabel: `${moneyLabel(paymentCents)} / mo`,
    payoffLabel: payoffLabel(schedule),
    monthsLabel: schedule.paysOff ? monthsLabel(schedule.months) : '—',
    interestLabel: schedule.paysOff ? moneyLabel(schedule.totalInterestCents) : '—',
    note: blockedNote(schedule),
    rows: schedule.rows.map((row) => ({
      paymentNumber: row.paymentNumber,
      dateLabel: row.date ? formatDisplayDate(row.date) : '—',
      paymentLabel: moneyLabel(row.paymentCents),
      interestLabel: moneyLabel(row.interestCents),
      principalLabel: moneyLabel(row.principalCents),
      balanceLabel: moneyLabel(row.balanceCents),
    })),
  };
}

function progressLabel(projection: DebtProjection) {
  if (projection.balanceAboveOriginal) {
    return 'Balance is above the original amount';
  }
  return `${moneyLabel(projection.paidCents)} of ${moneyLabel(projection.originalBalanceCents)}`;
}

export function projectionFor(
  record: DebtRecord,
  payments: DebtPaymentRecord[],
): DebtProjection {
  return projectDebt({
    originalBalanceCents: dollarsToCents(record.originalBalance),
    balanceCents: dollarsToCents(record.balance),
    anchorDate: record.balanceAsOf,
    aprPercent: record.apr,
    requiredPaymentCents: dollarsToCents(record.requiredPayment),
    plannedPaymentCents:
      record.plannedPayment === null
        ? null
        : dollarsToCents(record.plannedPayment),
    firstPaymentDate: record.startDate,
    payments: payments.map((payment) => ({
      id: payment.id,
      date: payment.date,
      amountCents: dollarsToCents(payment.amount),
    })),
  });
}

function aprLabel(apr: number) {
  const rounded = Math.round(apr * 100) / 100;
  return `${rounded}% APR`;
}

function moneyField(amount: number) {
  return amount.toFixed(2);
}

function aprField(apr: number) {
  return apr.toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
}

export function draftFromRecord(record: DebtRecord): DebtDraft {
  return {
    name: record.name,
    lender: record.lender ?? '',
    kind: record.kind,
    originalBalance: moneyField(record.originalBalance),
    balance: moneyField(record.balance),
    balanceAsOf: record.balanceAsOf,
    apr: aprField(record.apr),
    termMonths: record.termMonths === null ? '' : String(record.termMonths),
    requiredPayment: moneyField(record.requiredPayment),
    plannedPayment:
      record.plannedPayment === null ? '' : moneyField(record.plannedPayment),
    dueDay: record.dueDay === null ? '' : String(record.dueDay),
    startDate: record.startDate ?? '',
    finalPaymentDate: record.finalPaymentDate ?? '',
    notes: record.notes ?? '',
    archived: record.archived,
  };
}

export function debtCardView(
  record: DebtRecord,
  payments: DebtPaymentRecord[],
): DebtCardView {
  const projection = projectionFor(record, payments);
  const savings = savingsSentence(
    projection.monthsSaved,
    projection.interestSavedCents,
  );
  const bits = [record.lender, debtKindLabel(record.kind)].filter(Boolean);
  let plannedLine: string | null = null;
  if (projection.planned && record.plannedPayment !== null) {
    plannedLine = `At ${formatCurrency(record.plannedPayment)}/mo: ${payoffLabel(projection.planned)}`;
  }

  const paidOffPercent = Math.round(projection.progressPercent);
  return {
    id: record.id,
    name: record.name,
    meta: bits.join(' · '),
    archived: record.archived,
    balanceLabel: moneyLabel(projection.currentBalanceCents),
    balanceAmount: centsToDollars(projection.currentBalanceCents),
    monthlyPayment: record.requiredPayment,
    subtitleLine: `${formatCurrency(record.requiredPayment)} a month · ${paidOffPercent}% paid off`,
    progressPercent: projection.progressPercent,
    progressLabel: progressLabel(projection),
    requiredLine: `At ${formatCurrency(record.requiredPayment)}/mo: ${payoffLabel(projection.required)}`,
    plannedLine,
    savingsLine: savings,
  };
}

export function debtDetailView(
  record: DebtRecord,
  payments: DebtPaymentRecord[],
  linkedNames: string[],
): DebtDetailView {
  const projection = projectionFor(record, payments);
  const appliedById = new Map(
    projection.applied
      .filter((row) => row.id)
      .map((row) => [row.id as string, row]),
  );
  const visible = [...payments].sort((a, b) => b.date.localeCompare(a.date));
  const paymentViews: DebtPaymentView[] = visible.slice(0, 8).map((payment) => {
    const applied = appliedById.get(payment.id);
    let split = 'Not applied to the balance';
    if (payment.date <= record.balanceAsOf) split = 'Before the balance date';
    if (applied) {
      split = `${moneyLabel(applied.principalCents)} principal · ${moneyLabel(applied.interestCents)} interest`;
    }
    return {
      id: payment.id,
      dateLabel: formatDisplayDate(payment.date),
      description: payment.description || 'Payment',
      amountLabel: formatCurrency(payment.amount),
      splitLabel: split,
    };
  });

  let dueLabel: string | null = null;
  if (record.dueDay !== null) dueLabel = `Due on the ${dayOrdinal(record.dueDay)}`;

  let contractEndLabel: string | null = null;
  if (record.finalPaymentDate) {
    contractEndLabel = formatDisplayDate(record.finalPaymentDate);
  }

  return {
    record,
    draft: draftFromRecord(record),
    kindLabel: debtKindLabel(record.kind),
    aprLabel: aprLabel(record.apr),
    dueLabel,
    anchorLabel: formatDisplayDate(record.balanceAsOf),
    contractEndLabel,
    balanceLabel: moneyLabel(projection.currentBalanceCents),
    originalLabel: moneyLabel(projection.originalBalanceCents),
    progressPercent: projection.progressPercent,
    progressLabel: progressLabel(projection),
    balanceAboveOriginal: projection.balanceAboveOriginal,
    required: scheduleView(
      'Required payment',
      dollarsToCents(record.requiredPayment),
      projection.required,
    ),
    planned:
      projection.planned && record.plannedPayment !== null
        ? scheduleView(
            'Planned payment',
            dollarsToCents(record.plannedPayment),
            projection.planned,
          )
        : null,
    savingsLine: savingsSentence(
      projection.monthsSaved,
      projection.interestSavedCents,
    ),
    linkedNames,
    payments: paymentViews,
    paymentCount: payments.length,
  };
}
