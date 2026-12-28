'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';

import { createClient } from '@/utils/supabase/server';
import { revalidateBudgetViews } from '@/app/mutations/revalidateAppPaths';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { logUserActivity } from '@/lib/activity/logUserActivity';
import { parseImportFile, type ParsedImportRow } from '@/lib/ledger/importParsers';
import { analyzeCsvText, parseCsvWithMapping } from '@/lib/import/parseCsv';
import type { ColumnMapping, ImportBatchSnapshot } from '@/lib/import/types';
import type { NormalizedImportRow } from '@/lib/import/types';
import {
  COMMIT_CHUNK_ROWS,
  MAX_WIZARD_IMPORT_ROWS,
  QUICK_IMPORT_MAX_BYTES,
} from '@/lib/ledger/importLimits';
import {
  filterAlreadyStoredByExternalId,
  ledgerImportSummary,
  prepareLedgerImportRows,
  type ExistingLedgerRow,
  type LedgerImportRow,
} from '@/lib/ledger/prepareLedgerImport';
import {
  sanitizeLedgerImportRows,
  sanitizeSpendCategoryId,
  spendCategoryIdSet,
} from '@/lib/ledger/sanitizeImportCategories';
import {
  fetchExistingLedgerRowsForImport,
  fetchStoredExternalIdsOnAccount,
} from '@/lib/ledger/existingLedgerForImport';
import type { SpendCategoryRef } from '@/lib/ledger/spendCategoryMatch';
import { ensureLedgerDefaults } from '@/app/mutations/ensureLedgerDefaults';

export type ImportResult = {
  error: string | null;
  imported?: number;
  skipped?: number;
  activityId?: string;
  partial?: boolean;
};

export type LedgerImportContextPayload = {
  existing: ExistingLedgerRow[];
  /** All stored external ids on the account (paginated server-side). */
  storedExternalIds: string[];
  spendCategories: SpendCategoryRef[];
  incomeCategoryId: string | null;
};

export type CommitChunkResult = {
  error: string | null;
  inserted: ImportBatchSnapshot['transactions'];
  skippedInChunk: number;
};

async function loadImportCategoryGuard(householdId: string, accountId: string) {
  const supabase = await createClient();
  const [accountRes, categoriesRes] = await Promise.all([
    supabase
      .from('accounts')
      .select('id')
      .eq('id', accountId)
      .eq('household_id', householdId)
      .maybeSingle(),
    supabase.from('spend_categories').select('id, name').eq('household_id', householdId),
  ]);

  if (accountRes.error) throw new Error(accountRes.error.message);
  if (!accountRes.data) throw new Error('That account was not found in your household.');
  if (categoriesRes.error) throw new Error(categoriesRes.error.message);

  const incomeCategory =
    categoriesRes.data?.find((c) => c.name === 'Income') ?? null;

  return {
    spendCategories: categoriesRes.data ?? [],
    incomeCategoryId: incomeCategory?.id ?? null,
  };
}

async function loadLedgerImportContext(
  householdId: string,
  accountId: string,
  importDates: string[],
) {
  const supabase = await createClient();
  await ensureLedgerDefaults(householdId);

  const categories = await loadImportCategoryGuard(householdId, accountId);
  const [existing, storedExternalIds] = await Promise.all([
    fetchExistingLedgerRowsForImport(supabase, householdId, accountId, importDates),
    fetchStoredExternalIdsOnAccount(supabase, householdId, accountId),
  ]);

  return {
    existing,
    storedExternalIds: [...storedExternalIds],
    spendCategories: categories.spendCategories,
    incomeCategoryId: categories.incomeCategoryId,
  };
}

async function assertAccountInHousehold(householdId: string, accountId: string) {
  const supabase = await createClient();
  const accountRes = await supabase
    .from('accounts')
    .select('id')
    .eq('id', accountId)
    .eq('household_id', householdId)
    .maybeSingle();
  if (accountRes.error) throw new Error(accountRes.error.message);
  if (!accountRes.data) throw new Error('That account was not found in your household.');
}

async function verifyImportedLedgerTransactions(
  householdId: string,
  accountId: string,
  claimed: ImportBatchSnapshot['transactions'],
): Promise<ImportBatchSnapshot['transactions']> {
  if (claimed.length === 0) return [];

  const supabase = await createClient();
  const ids = claimed.map((row) => row.id);
  const verified: ImportBatchSnapshot['transactions'] = [];
  const pageSize = 500;

  for (let i = 0; i < ids.length; i += pageSize) {
    const chunk = ids.slice(i, i + pageSize);
    const { data, error } = await supabase
      .from('ledger_transactions')
      .select('id, updated_at')
      .eq('household_id', householdId)
      .eq('account_id', accountId)
      .eq('source', 'import')
      .in('id', chunk);

    if (error) throw new Error(error.message);
    if (!data || data.length !== chunk.length) {
      throw new Error('Import batch could not be verified. Try importing again.');
    }
    for (const row of data) {
      verified.push({ id: row.id, updated_at: row.updated_at });
    }
  }

  return verified;
}

export async function fetchLedgerImportContext(
  accountId: string,
  importDates: string[],
): Promise<
  | { ok: true; ctx: LedgerImportContextPayload }
  | { ok: false; error: string }
> {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id) {
    return { ok: false, error: 'Sign in again.' };
  }
  if (importDates.length === 0) {
    return { ok: false, error: 'No rows to preview.' };
  }
  try {
    const ctx = await loadLedgerImportContext(
      currentUser.household_id,
      accountId,
      importDates,
    );
    return { ok: true, ctx };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Could not load that account.';
    return { ok: false, error: message };
  }
}

function externalIdSetFromContext(ctx: LedgerImportContextPayload) {
  return new Set(ctx.storedExternalIds);
}

function parsedToNormalized(rows: ParsedImportRow[]): NormalizedImportRow[] {
  return rows.map((row, rowIndex) => ({
    rowIndex,
    date: row.postedAt,
    amountSigned: row.amount,
    description: row.description,
    categoryLabel: null,
    externalId: row.externalId ?? null,
  }));
}

function allowedCategorySet(ctx: LedgerImportContextPayload) {
  return spendCategoryIdSet(ctx.spendCategories);
}

export async function previewLedgerImport(input: {
  accountId: string;
  rows: NormalizedImportRow[];
  defaultSpendCategoryId?: string | null;
}) {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id) {
    return { ok: false as const, error: 'Sign in again.' };
  }
  if (input.rows.length > MAX_WIZARD_IMPORT_ROWS) {
    return { ok: false as const, error: 'That file has too many rows. Try a smaller export.' };
  }

  try {
    const ctx = await loadLedgerImportContext(
      currentUser.household_id,
      input.accountId,
      input.rows.map((row) => row.date),
    );
    const allowed = allowedCategorySet(ctx);
    const safeDefault = sanitizeSpendCategoryId(
      input.defaultSpendCategoryId ?? null,
      allowed,
    );
    let prepared = prepareLedgerImportRows(
      input.rows,
      ctx.existing,
      ctx.spendCategories,
      ctx.incomeCategoryId,
      safeDefault,
    );
    prepared = filterAlreadyStoredByExternalId(
      prepared,
      externalIdSetFromContext(ctx),
    );
    return {
      ok: true as const,
      rows: prepared,
      summary: ledgerImportSummary(prepared),
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Could not prepare that import.';
    return { ok: false as const, error: message };
  }
}

async function insertLedgerImportChunk(
  householdId: string,
  userId: string,
  accountId: string,
  rows: LedgerImportRow[],
  allowed: Set<string>,
): Promise<CommitChunkResult> {
  const toInsert = sanitizeLedgerImportRows(
    rows.filter((r) => r.include && !r.duplicateOf),
    allowed,
  );
  if (toInsert.length === 0) {
    return { error: null, inserted: [], skippedInChunk: rows.length };
  }

  const supabase = await createClient();
  const stamp = new Date().toISOString();
  const payload = toInsert.map((row) => ({
    household_id: householdId,
    account_id: accountId,
    amount: row.amountSigned,
    posted_at: row.date,
    description: row.description,
    merchant: null,
    source: 'import' as const,
    external_id: row.externalId,
    created_by: userId,
    spend_category_id: row.spendCategoryId,
    updated_at: stamp,
  }));

  const { data, error } = await supabase
    .from('ledger_transactions')
    .upsert(payload, {
      onConflict: 'account_id,external_id',
      ignoreDuplicates: true,
    })
    .select('id, updated_at');

  if (error) {
    console.error('insertLedgerImportChunk:', error);
    return {
      error: error.message,
      inserted: [],
      skippedInChunk: 0,
    };
  }

  const inserted: ImportBatchSnapshot['transactions'] = [];
  for (const row of data ?? []) {
    inserted.push({
      id: row.id,
      updated_at: row.updated_at ?? stamp,
    });
  }
  const skippedInChunk = toInsert.length - inserted.length;
  return { error: null, inserted, skippedInChunk };
}

export async function commitLedgerImportChunk(input: {
  accountId: string;
  rows: LedgerImportRow[];
}): Promise<CommitChunkResult> {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id || !currentUser.id) {
    return { error: 'Sign in again.', inserted: [], skippedInChunk: 0 };
  }
  if (input.rows.length > COMMIT_CHUNK_ROWS) {
    return {
      error: `Each import batch step allows at most ${COMMIT_CHUNK_ROWS} rows.`,
      inserted: [],
      skippedInChunk: 0,
    };
  }

  try {
    const guard = await loadImportCategoryGuard(
      currentUser.household_id,
      input.accountId,
    );
    const allowed = spendCategoryIdSet(guard.spendCategories);
    return insertLedgerImportChunk(
      currentUser.household_id,
      currentUser.id,
      input.accountId,
      input.rows,
      allowed,
    );
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Could not load account.',
      inserted: [],
      skippedInChunk: 0,
    };
  }
}

export async function finalizeLedgerImportBatch(input: {
  accountId: string;
  filename: string;
  transactions: ImportBatchSnapshot['transactions'];
  skippedDuplicates: number;
  partial?: boolean;
}): Promise<ImportResult> {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id) {
    return { error: 'Sign in again.' };
  }

  let verifiedTransactions: ImportBatchSnapshot['transactions'];
  try {
    await assertAccountInHousehold(currentUser.household_id, input.accountId);
    verifiedTransactions = await verifyImportedLedgerTransactions(
      currentUser.household_id,
      input.accountId,
      input.transactions,
    );
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Could not load account.',
    };
  }

  const imported = verifiedTransactions.length;
  if (imported === 0) {
    return { error: 'No transactions were saved from that import.' };
  }

  const batchId = randomUUID();
  const snapshot: ImportBatchSnapshot = {
    filename: input.filename.slice(0, 200),
    imported,
    skipped_duplicates: input.skippedDuplicates,
    ledger: true,
    transactions: verifiedTransactions,
    partial: Boolean(input.partial),
  };

  const summaryBase = input.partial
    ? `Partial import: ${imported} transaction${imported === 1 ? '' : 's'} from ${snapshot.filename}`
    : `Imported ${imported} transaction${imported === 1 ? '' : 's'} from ${snapshot.filename}`;

  await logUserActivity({
    action: 'create',
    entityType: 'import_batch',
    entityId: batchId,
    monthParam: null,
    summary: summaryBase,
    afterSnapshot: snapshot,
    entityUpdatedAt: new Date().toISOString(),
    reversible: true,
  });

  revalidateBudgetViews();
  revalidatePath('/activity');
  revalidatePath('/accounts');
  revalidatePath('/transactions/import');

  return {
    error: null,
    imported,
    skipped: input.skippedDuplicates,
    activityId: batchId,
    partial: input.partial,
  };
}

export async function commitLedgerImport(input: {
  accountId: string;
  filename: string;
  rows: LedgerImportRow[];
}): Promise<ImportResult> {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id || !currentUser.id) {
    return { error: 'Sign in again.' };
  }
  if (input.rows.length > MAX_WIZARD_IMPORT_ROWS) {
    return { error: 'That file has too many rows. Try a smaller export.' };
  }

  let ctx: LedgerImportContextPayload;
  try {
    ctx = await loadLedgerImportContext(
      currentUser.household_id,
      input.accountId,
      input.rows.map((row) => row.date),
    );
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Could not load account.',
    };
  }

  const allowed = allowedCategorySet(ctx);
  const prepared = sanitizeLedgerImportRows(input.rows, allowed);

  const toInsert = prepared.filter((r) => r.include && !r.duplicateOf);
  if (toInsert.length === 0) {
    return { error: 'No new transactions selected to import.' };
  }

  const inserted: ImportBatchSnapshot['transactions'] = [];
  let skipped = prepared.filter((r) => r.duplicateOf).length;
  let partial = false;
  let failMessage: string | null = null;

  for (let i = 0; i < toInsert.length; i += COMMIT_CHUNK_ROWS) {
    const chunk = toInsert.slice(i, i + COMMIT_CHUNK_ROWS);
    const result = await insertLedgerImportChunk(
      currentUser.household_id,
      currentUser.id,
      input.accountId,
      chunk,
      allowed,
    );
    if (result.error) {
      failMessage = result.error;
      partial = inserted.length > 0;
      break;
    }
    skipped += result.skippedInChunk;
    inserted.push(...result.inserted);
  }

  if (inserted.length === 0) {
    return {
      error: failMessage ?? 'Nothing new was imported.',
      skipped,
    };
  }

  const finalized = await finalizeLedgerImportBatch({
    accountId: input.accountId,
    filename: input.filename,
    transactions: inserted,
    skippedDuplicates: skipped,
    partial,
  });

  if (failMessage) {
    return {
      ...finalized,
      error: `Import stopped after ${inserted.length} row${inserted.length === 1 ? '' : 's'}: ${failMessage}. Undo the saved batch from Activity.`,
      partial: true,
    };
  }

  return finalized;
}

/** Simple Accounts form: still accepts a file upload (keep under quick import size). */
export async function importLedgerFile(formData: FormData): Promise<ImportResult> {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id || !currentUser.id) {
    return { error: 'You must be signed in to import transactions.' };
  }

  const accountId = String(formData.get('account_id') ?? '');
  const categoryIdRaw = String(formData.get('spend_category_id') ?? '');
  const file = formData.get('file');

  if (!accountId) {
    return { error: 'Choose an account to import into.' };
  }
  if (!(file instanceof File)) {
    return { error: 'Choose a CSV, OFX, or QFX file to import.' };
  }
  if (file.size > QUICK_IMPORT_MAX_BYTES) {
    return {
      error:
        'That file is too large for a quick import. Use Import CSV on Transactions for the full wizard.',
    };
  }

  const text = await file.text();
  if (!text.trim()) {
    return { error: 'The selected file is empty.' };
  }

  let normalized: NormalizedImportRow[];
  try {
    const parsed = parseImportFile(file.name || 'import.csv', text);
    normalized = parsedToNormalized(parsed);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to parse import file.';
    return { error: message };
  }

  let ctx: LedgerImportContextPayload;
  try {
    ctx = await loadLedgerImportContext(
      currentUser.household_id,
      accountId,
      normalized.map((row) => row.date),
    );
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Could not load account.',
    };
  }

  const allowed = allowedCategorySet(ctx);
  const defaultSpendCategoryId = sanitizeSpendCategoryId(
    categoryIdRaw && categoryIdRaw !== 'none' ? categoryIdRaw : null,
    allowed,
  );

  let prepared = prepareLedgerImportRows(
    normalized,
    ctx.existing,
    ctx.spendCategories,
    ctx.incomeCategoryId,
    defaultSpendCategoryId,
  );
  prepared = filterAlreadyStoredByExternalId(
    prepared,
    externalIdSetFromContext(ctx),
  );

  return commitLedgerImport({
    accountId,
    filename: file.name || 'import.csv',
    rows: prepared,
  });
}

export async function parseLedgerUploadForWizard(input: {
  filename: string;
  csvText: string;
  mapping?: ColumnMapping;
}): Promise<{ ok: true; rows: NormalizedImportRow[] } | { ok: false; error: string }> {
  try {
    if (input.filename.toLowerCase().match(/\.(ofx|qfx)$/)) {
      const parsed = parseImportFile(input.filename, input.csvText);
      return { ok: true, rows: parsedToNormalized(parsed) };
    }
    if (input.mapping) {
      return { ok: true, rows: parseCsvWithMapping(input.csvText, input.mapping) };
    }
    return { ok: true, rows: analyzeCsvText(input.csvText).previewRows };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Could not read that file.',
    };
  }
}

export async function updateLedgerCategory(formData: FormData) {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id) {
    return { error: 'You must be signed in.' };
  }

  const txnId = String(formData.get('transaction_id') ?? '');
  const categoryIdRaw = String(formData.get('spend_category_id') ?? '');

  if (!txnId) {
    return { error: 'Transaction id is required.' };
  }

  const supabase = await createClient();
  const categoriesRes = await supabase
    .from('spend_categories')
    .select('id')
    .eq('household_id', currentUser.household_id);
  if (categoriesRes.error) {
    return { error: categoriesRes.error.message };
  }
  const allowed = spendCategoryIdSet(
    (categoriesRes.data ?? []).map((c) => ({ id: c.id, name: '' })),
  );
  const categoryId = sanitizeSpendCategoryId(
    !categoryIdRaw || categoryIdRaw === 'none' ? null : categoryIdRaw,
    allowed,
  );

  const { error } = await supabase
    .from('ledger_transactions')
    .update({
      spend_category_id: categoryId,
      updated_at: new Date().toISOString(),
    })
    .eq('id', txnId)
    .eq('household_id', currentUser.household_id);

  if (error) {
    console.error('updateLedgerCategory:', error);
    return { error: error.message };
  }

  revalidateBudgetViews();
  return { error: null };
}