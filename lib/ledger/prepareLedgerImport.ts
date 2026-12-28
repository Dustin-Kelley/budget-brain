import { markDuplicates } from '@/lib/import/dedupe';
import type { NormalizedImportRow, PreparedImportRow } from '@/lib/import/types';
import {
  sanitizeSpendCategoryId,
  spendCategoryIdSet,
} from './sanitizeImportCategories';
import { matchSpendCategoryId, type SpendCategoryRef } from './spendCategoryMatch';

export type LedgerImportRow = PreparedImportRow & {
  spendCategoryId: string | null;
};

export type ExistingLedgerRow = {
  id: string;
  posted_at: string;
  amount: number;
  description: string | null;
  external_id: string | null;
};

function toPrepared(row: NormalizedImportRow): PreparedImportRow {
  const kind = row.amountSigned < 0 ? 'expense' : 'income';
  const amount = Math.abs(row.amountSigned);
  const [y, m] = row.date.split('-').map(Number);
  return {
    ...row,
    kind,
    amount,
    monthNumber: m,
    year: y,
    lineItemId: null,
    duplicateOf: null,
    include: true,
  };
}

function existingForDedupe(rows: ExistingLedgerRow[]) {
  return rows.map((row) => {
    const signed = Number(row.amount);
    const kind = signed >= 0 ? 'income' : 'expense';
    return {
      id: row.id,
      date: row.posted_at?.slice(0, 10) ?? null,
      amount: Math.abs(signed),
      description: row.description,
      type: kind,
      external_id: row.external_id,
    };
  });
}

export function prepareLedgerImportRows(
  parsed: NormalizedImportRow[],
  existing: ExistingLedgerRow[],
  spendCategories: SpendCategoryRef[],
  incomeCategoryId: string | null,
  defaultSpendCategoryId: string | null,
): LedgerImportRow[] {
  const allowed = spendCategoryIdSet(spendCategories);
  const safeDefault = sanitizeSpendCategoryId(defaultSpendCategoryId, allowed);
  const safeIncome =
    incomeCategoryId && allowed.has(incomeCategoryId) ? incomeCategoryId : null;

  const prepared = markDuplicates(
    parsed.map(toPrepared),
    existingForDedupe(existing),
  );

  return prepared.map((row) => {
    let spendCategoryId: string | null = null;
    if (row.kind === 'income' && safeIncome) {
      spendCategoryId = safeIncome;
    } else if (row.amountSigned < 0) {
      const matched = matchSpendCategoryId(row.categoryLabel, spendCategories);
      spendCategoryId = sanitizeSpendCategoryId(matched ?? safeDefault, allowed);
    }
    return { ...row, spendCategoryId };
  });
}

export function ledgerImportSummary(rows: LedgerImportRow[]) {
  const included = rows.filter((r) => r.include && !r.duplicateOf);
  const duplicates = rows.filter((r) => r.duplicateOf);
  const unassigned = included.filter((r) => !r.spendCategoryId);
  return {
    totalRows: rows.length,
    toImport: included.length,
    duplicates: duplicates.length,
    unassigned: unassigned.length,
  };
}

export function externalIdsOnAccount(existing: ExistingLedgerRow[]) {
  return new Set(
    existing.map((r) => r.external_id).filter((id): id is string => Boolean(id)),
  );
}

/** Extra guard when fingerprint collides but external ids differ. */
export function filterAlreadyStoredByExternalId(
  rows: LedgerImportRow[],
  stored: Set<string>,
): LedgerImportRow[] {
  return rows.map((row) => {
    if (row.duplicateOf || !row.externalId) return row;
    if (stored.has(row.externalId)) {
      return { ...row, duplicateOf: 'external_id' as const, include: false };
    }
    return row;
  });
}