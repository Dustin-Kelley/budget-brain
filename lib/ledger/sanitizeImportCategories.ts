import type { SpendCategoryRef } from './spendCategoryMatch';
import type { LedgerImportRow } from './prepareLedgerImport';

export function spendCategoryIdSet(categories: SpendCategoryRef[]) {
  return new Set(categories.map((c) => c.id));
}

export function sanitizeSpendCategoryId(
  categoryId: string | null | undefined,
  allowed: Set<string>,
): string | null {
  if (!categoryId) return null;
  return allowed.has(categoryId) ? categoryId : null;
}

export function sanitizeLedgerImportRows(
  rows: LedgerImportRow[],
  allowed: Set<string>,
): LedgerImportRow[] {
  return rows.map((row) => ({
    ...row,
    spendCategoryId: sanitizeSpendCategoryId(row.spendCategoryId, allowed),
  }));
}