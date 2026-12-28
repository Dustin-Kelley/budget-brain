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
  filterAlreadyStoredByExternalId,
  ledgerImportSummary,
  prepareLedgerImportRows,
  type LedgerImportRow,
} from '@/lib/ledger/prepareLedgerImport';
import { ensureLedgerDefaults } from '@/app/mutations/ensureLedgerDefaults';

export type ImportResult = {
  error: string | null;
  imported?: number;
  skipped?: number;
  activityId?: string;
};

const MAX_IMPORT_ROWS = 10_000;

async function loadLedgerImportContext(householdId: string, accountId: string) {
  const supabase = await createClient();
  await ensureLedgerDefaults(householdId);

  const [accountRes, existingRes, categoriesRes] = await Promise.all([
    supabase
      .from('accounts')
      .select('id')
      .eq('id', accountId)
      .eq('household_id', householdId)
      .maybeSingle(),
    supabase
      .from('ledger_transactions')
      .select('id, posted_at, amount, description, external_id')
      .eq('household_id', householdId)
      .eq('account_id', accountId),
    supabase.from('spend_categories').select('id, name').eq('household_id', householdId),
  ]);

  if (accountRes.error) throw new Error(accountRes.error.message);
  if (!accountRes.data) throw new Error('That account was not found in your household.');
  if (existingRes.error) throw new Error(existingRes.error.message);
  if (categoriesRes.error) throw new Error(categoriesRes.error.message);

  const incomeCategory =
    categoriesRes.data?.find((c) => c.name === 'Income') ?? null;

  return {
    existing: existingRes.data ?? [],
    spendCategories: categoriesRes.data ?? [],
    incomeCategoryId: incomeCategory?.id ?? null,
  };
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

export async function previewLedgerImport(input: {
  accountId: string;
  rows: NormalizedImportRow[];
  defaultSpendCategoryId?: string | null;
}) {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id) {
    return { ok: false as const, error: 'Sign in again.' };
  }
  if (input.rows.length > MAX_IMPORT_ROWS) {
    return { ok: false as const, error: 'That file has too many rows. Try a smaller export.' };
  }

  try {
    const ctx = await loadLedgerImportContext(
      currentUser.household_id,
      input.accountId,
    );
    let prepared = prepareLedgerImportRows(
      input.rows,
      ctx.existing,
      ctx.spendCategories,
      ctx.incomeCategoryId,
      input.defaultSpendCategoryId ?? null,
    );
    prepared = filterAlreadyStoredByExternalId(
      prepared,
      new Set(
        ctx.existing
          .map((r) => r.external_id)
          .filter((id): id is string => Boolean(id)),
      ),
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

export async function commitLedgerImport(input: {
  accountId: string;
  filename: string;
  rows: LedgerImportRow[];
  defaultSpendCategoryId?: string | null;
}): Promise<ImportResult> {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id || !currentUser.id) {
    return { error: 'Sign in again.' };
  }
  if (input.rows.length > MAX_IMPORT_ROWS) {
    return { error: 'That file has too many rows. Try a smaller export.' };
  }

  const toInsert = input.rows.filter((r) => r.include && !r.duplicateOf);
  if (toInsert.length === 0) {
    return { error: 'No new transactions selected to import.' };
  }

  try {
    await loadLedgerImportContext(currentUser.household_id, input.accountId);
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Could not load account.',
    };
  }

  const supabase = await createClient();
  const batchId = randomUUID();
  const inserted: ImportBatchSnapshot['transactions'] = [];
  let skipped = input.rows.filter((r) => r.duplicateOf).length;

  const chunkSize = 100;
  for (let i = 0; i < toInsert.length; i += chunkSize) {
    const chunk = toInsert.slice(i, i + chunkSize);
    const payload = chunk.map((row) => ({
      household_id: currentUser.household_id,
      account_id: input.accountId,
      amount: row.amountSigned,
      posted_at: row.date,
      description: row.description,
      merchant: null,
      source: 'import' as const,
      external_id: row.externalId,
      created_by: currentUser.id,
      spend_category_id: row.spendCategoryId,
    }));

    const { data, error } = await supabase
      .from('ledger_transactions')
      .upsert(payload, {
        onConflict: 'account_id,external_id',
        ignoreDuplicates: true,
      })
      .select('id, updated_at');

    if (error) {
      console.error('commitLedgerImport:', error);
      return {
        error: `Import failed: ${error.message}`,
        imported: inserted.length,
        skipped,
      };
    }

    const added = data?.length ?? 0;
    skipped += chunk.length - added;
    for (const row of data ?? []) {
      inserted.push({ id: row.id, updated_at: row.updated_at });
    }
  }

  const snapshot: ImportBatchSnapshot = {
    filename: input.filename.slice(0, 200),
    imported: inserted.length,
    skipped_duplicates: skipped,
    ledger: true,
    transactions: inserted,
  };

  await logUserActivity({
    action: 'create',
    entityType: 'import_batch',
    entityId: batchId,
    monthParam: null,
    summary: `Imported ${inserted.length} transaction${inserted.length === 1 ? '' : 's'} from ${snapshot.filename}`,
    afterSnapshot: snapshot,
    entityUpdatedAt: new Date().toISOString(),
    reversible: inserted.length > 0,
  });

  revalidateBudgetViews();
  revalidatePath('/activity');
  revalidatePath('/accounts');
  revalidatePath('/transactions/import');

  return {
    error: null,
    imported: inserted.length,
    skipped,
    activityId: batchId,
  };
}

/** Simple Accounts form: still accepts a file upload (keep under ~900 KB). */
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
  if (file.size > 900_000) {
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

  const defaultSpendCategoryId =
    categoryIdRaw && categoryIdRaw !== 'none' ? categoryIdRaw : null;

  const preview = await previewLedgerImport({
    accountId,
    rows: normalized,
    defaultSpendCategoryId,
  });
  if (!preview.ok) return { error: preview.error };

  return commitLedgerImport({
    accountId,
    filename: file.name || 'import.csv',
    rows: preview.rows,
    defaultSpendCategoryId,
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
  const categoryId =
    !categoryIdRaw || categoryIdRaw === 'none' ? null : categoryIdRaw;

  if (!txnId) {
    return { error: 'Transaction id is required.' };
  }

  const supabase = await createClient();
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