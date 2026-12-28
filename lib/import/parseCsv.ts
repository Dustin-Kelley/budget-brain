import { parseSignedAmount, parseUnsignedAmount } from './amount';
import { parseCsvTable } from './csvCore';
import { parseImportDate } from './dates';
import { detectCsvFormat } from './detectFormat';
import { assignFallbackExternalIds } from './externalId';
import type { ColumnMapping, DetectedCsvFormat, NormalizedImportRow } from './types';

function cellAt(cells: string[], index: number) {
  if (index < 0 || index >= cells.length) return '';
  return cells[index] ?? '';
}

function indicesForRole(mapping: ColumnMapping, role: string) {
  return Object.entries(mapping)
    .filter(([, r]) => r === role)
    .map(([i]) => Number(i));
}

export function parseCsvWithMapping(
  text: string,
  mapping: ColumnMapping,
): NormalizedImportRow[] {
  const { rows } = parseCsvTable(text);
  const dateIdx = indicesForRole(mapping, 'date')[0];
  const amountIdx = indicesForRole(mapping, 'amount')[0];
  const debitIdx = indicesForRole(mapping, 'debit')[0];
  const creditIdx = indicesForRole(mapping, 'credit')[0];
  const descIdxs = indicesForRole(mapping, 'description');
  const merchantIdx = indicesForRole(mapping, 'merchant')[0];
  const catIdx = indicesForRole(mapping, 'category')[0];
  const groupIdx = indicesForRole(mapping, 'categoryGroup')[0];
  const idIdx = indicesForRole(mapping, 'externalId')[0];

  if (dateIdx === undefined) {
    throw new Error('Choose a Date column.');
  }
  if (
    amountIdx === undefined &&
    debitIdx === undefined &&
    creditIdx === undefined
  ) {
    throw new Error('Choose an Amount column or Debit/Credit columns.');
  }

  const parsed: NormalizedImportRow[] = [];

  for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
    const cells = rows[rowIndex];
    const date = parseImportDate(cellAt(cells, dateIdx));
    if (!date) continue;

    let amountSigned: number | null = null;
    if (amountIdx !== undefined) {
      amountSigned = parseSignedAmount(cellAt(cells, amountIdx));
    } else {
      const debit = parseUnsignedAmount(cellAt(cells, debitIdx ?? -1));
      const credit = parseUnsignedAmount(cellAt(cells, creditIdx ?? -1));
      if (debit != null) amountSigned = -debit;
      else if (credit != null) amountSigned = credit;
    }

    if (amountSigned == null) continue;

    const descParts: string[] = [];
    for (const idx of descIdxs) {
      const part = cellAt(cells, idx).trim();
      if (part && !descParts.includes(part)) descParts.push(part);
    }
    if (merchantIdx !== undefined) {
      const merchant = cellAt(cells, merchantIdx).trim();
      if (merchant && !descParts.includes(merchant)) descParts.unshift(merchant);
    }
    const description = descParts.join(' — ').trim() || 'Imported transaction';

    let categoryLabel: string | null = null;
    const categoryRaw = catIdx !== undefined ? cellAt(cells, catIdx).trim() : '';
    const groupRaw = groupIdx !== undefined ? cellAt(cells, groupIdx).trim() : '';
    if (categoryRaw) {
      if (categoryRaw.includes(':')) {
        categoryLabel = categoryRaw;
      } else if (groupRaw) {
        categoryLabel = `${groupRaw}: ${categoryRaw}`;
      } else {
        categoryLabel = categoryRaw;
      }
    }

    const externalRaw =
      idIdx !== undefined ? cellAt(cells, idIdx).trim() : '';
    const externalId = externalRaw || null;

    parsed.push({
      rowIndex,
      date,
      amountSigned,
      description,
      categoryLabel,
      externalId,
    });
  }

  if (parsed.length === 0) {
    throw new Error('No valid rows found. Check your column mapping.');
  }

  return assignFallbackExternalIds(parsed, 'csv');
}

export function analyzeCsvText(text: string): {
  format: DetectedCsvFormat;
  previewRows: NormalizedImportRow[];
} {
  const { headers } = parseCsvTable(text);
  const format = detectCsvFormat(headers);
  const previewRows = parseCsvWithMapping(text, format.mapping);
  return { format, previewRows };
}