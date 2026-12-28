import type { ExistingTransactionForDedupe, PreparedImportRow } from './types';

export function normalizeDescriptionForFingerprint(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function transactionFingerprint(input: {
  date: string;
  amount: number;
  kind: 'expense' | 'income';
  description: string;
}) {
  const desc = normalizeDescriptionForFingerprint(input.description);
  return `${input.date}|${input.kind}|${input.amount.toFixed(2)}|${desc}`;
}

export function buildExistingFingerprints(rows: ExistingTransactionForDedupe[]) {
  const externalIds = new Set<string>();
  const fingerprints = new Set<string>();

  for (const row of rows) {
    if (row.external_id) externalIds.add(row.external_id);
    const date = row.date?.slice(0, 10) ?? '';
    if (!date) continue;
    const kind = row.type === 'income' ? 'income' : 'expense';
    const amount = Number(row.amount);
    if (!Number.isFinite(amount)) continue;
    fingerprints.add(
      transactionFingerprint({
        date,
        amount,
        kind,
        description: row.description ?? '',
      }),
    );
  }

  return { externalIds, fingerprints };
}

export function markDuplicates(
  rows: PreparedImportRow[],
  existing: ExistingTransactionForDedupe[],
): PreparedImportRow[] {
  const { externalIds, fingerprints } = buildExistingFingerprints(existing);

  return rows.map((row) => {
    if (row.externalId && externalIds.has(row.externalId)) {
      return { ...row, duplicateOf: 'external_id' as const, include: false };
    }
    const fp = transactionFingerprint({
      date: row.date,
      amount: row.amount,
      kind: row.kind,
      description: row.description,
    });
    if (fingerprints.has(fp)) {
      return { ...row, duplicateOf: 'fingerprint' as const, include: false };
    }
    return { ...row, duplicateOf: null, include: row.include !== false };
  });
}