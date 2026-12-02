import { isIsoDate } from './dates';
import { isDebtKind, type DebtKind } from './kinds';
import { parseMoneyField } from './money';

export type DebtDraft = {
  name: string;
  lender: string;
  kind: string;
  originalBalance: string;
  balance: string;
  balanceAsOf: string;
  apr: string;
  termMonths: string;
  requiredPayment: string;
  plannedPayment: string;
  dueDay: string;
  startDate: string;
  finalPaymentDate: string;
  notes: string;
  archived: boolean;
};

export type ParsedDebt = {
  name: string;
  lender: string | null;
  kind: DebtKind;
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

function cleanText(value: string, max: number): string | null {
  const text = value.trim();
  if (!text) return null;
  if (text.length > max) return text.slice(0, max);
  return text;
}

function parseApr(text: string): number | null {
  const cleaned = text.trim().replace('%', '');
  if (cleaned === '') return 0;
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0 || value >= 100) return null;
  return Math.round(value * 10000) / 10000;
}

function parseOptionalDate(text: string): string | null | undefined {
  const cleaned = text.trim();
  if (!cleaned) return null;
  if (!isIsoDate(cleaned)) return undefined;
  return cleaned;
}

export function parseDebtDraft(
  draft: DebtDraft,
): { ok: true; value: ParsedDebt } | { ok: false; error: string } {
  const name = cleanText(draft.name, 80);
  if (!name) return { ok: false, error: 'Name the debt.' };
  if (!isDebtKind(draft.kind)) return { ok: false, error: 'Choose a kind of debt.' };

  const originalBalance = parseMoneyField(draft.originalBalance);
  if (originalBalance === null) {
    return { ok: false, error: 'Enter the original balance.' };
  }
  const balance = parseMoneyField(draft.balance);
  if (balance === null) {
    return { ok: false, error: 'Enter the balance as of the anchor date.' };
  }
  if (!isIsoDate(draft.balanceAsOf.trim())) {
    return { ok: false, error: 'Enter the date that balance is from.' };
  }

  const apr = parseApr(draft.apr);
  if (apr === null) return { ok: false, error: 'Enter an APR from 0 up to 100.' };

  const requiredPayment = parseMoneyField(draft.requiredPayment);
  if (requiredPayment === null || requiredPayment <= 0) {
    return { ok: false, error: 'Enter the payment the lender requires.' };
  }

  let plannedPayment: number | null = null;
  if (draft.plannedPayment.trim() !== '') {
    const planned = parseMoneyField(draft.plannedPayment);
    if (planned === null || planned <= 0) {
      return { ok: false, error: 'Enter a planned payment, or leave it blank.' };
    }
    plannedPayment = planned;
  }

  let termMonths: number | null = null;
  if (draft.termMonths.trim() !== '') {
    const term = Number(draft.termMonths.trim());
    if (!Number.isInteger(term) || term < 1 || term > 1200) {
      return { ok: false, error: 'Term must be a whole number of months.' };
    }
    termMonths = term;
  }

  let dueDay: number | null = null;
  if (draft.dueDay.trim() !== '') {
    const day = Number(draft.dueDay);
    if (!Number.isInteger(day) || day < 1 || day > 31) {
      return { ok: false, error: 'Due day must be from 1 to 31.' };
    }
    dueDay = day;
  }

  const startDate = parseOptionalDate(draft.startDate);
  if (startDate === undefined) {
    return { ok: false, error: 'Enter a valid first payment date.' };
  }
  const finalPaymentDate = parseOptionalDate(draft.finalPaymentDate);
  if (finalPaymentDate === undefined) {
    return { ok: false, error: 'Enter a valid final payment date.' };
  }
  if (startDate && finalPaymentDate && finalPaymentDate < startDate) {
    return { ok: false, error: 'The final payment date is before the first one.' };
  }

  const notes = cleanText(draft.notes, 2000);

  return {
    ok: true,
    value: {
      name,
      lender: cleanText(draft.lender, 80),
      kind: draft.kind,
      originalBalance,
      balance,
      balanceAsOf: draft.balanceAsOf.trim(),
      apr,
      termMonths,
      requiredPayment,
      plannedPayment,
      dueDay,
      startDate,
      finalPaymentDate,
      notes,
      archived: draft.archived,
    },
  };
}

export const EMPTY_DEBT_DRAFT: DebtDraft = {
  name: '',
  lender: '',
  kind: 'auto',
  originalBalance: '',
  balance: '',
  balanceAsOf: '',
  apr: '',
  termMonths: '',
  requiredPayment: '',
  plannedPayment: '',
  dueDay: '',
  startDate: '',
  finalPaymentDate: '',
  notes: '',
  archived: false,
};
