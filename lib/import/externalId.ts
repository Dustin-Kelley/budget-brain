import { normalizeHeader } from './csvCore';

export function fallbackImportBaseKey(input: {
  prefix: 'csv' | 'ofx';
  date: string;
  amountSigned: number;
  description: string;
}) {
  return `${input.prefix}-${input.date}-${input.amountSigned}-${normalizeHeader(input.description)}`;
}

/** Assign stable per-file ids when the export has no transaction id column. */
export function assignFallbackExternalIds<
  T extends {
    externalId: string | null;
    date: string;
    amountSigned: number;
    description: string;
  },
>(rows: T[], prefix: 'csv' | 'ofx'): T[] {
  const occurrence = new Map<string, number>();

  return rows.map((row) => {
    if (row.externalId?.trim()) return row;
    const base = fallbackImportBaseKey({
      prefix,
      date: row.date,
      amountSigned: row.amountSigned,
      description: row.description,
    });
    const index = occurrence.get(base) ?? 0;
    occurrence.set(base, index + 1);
    const externalId = `${base}#${index}`.slice(0, 200);
    return { ...row, externalId };
  });
}