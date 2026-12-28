import { assignFallbackExternalIds } from '@/lib/import/externalId';
import { analyzeCsvText } from '@/lib/import/parseCsv';

export type ParsedImportRow = {
  postedAt: string;
  amount: number;
  description: string;
  merchant?: string;
  externalId?: string;
};

/**
 * Parse a simple bank CSV. Looks for date/amount/description columns by header name.
 * Amounts are kept signed: positive = inflow, negative = outflow when the file uses that convention.
 * If a separate Debit/Credit pair exists, debit becomes negative and credit positive.
 */
export function parseBankCsv(text: string): ParsedImportRow[] {
  const { previewRows } = analyzeCsvText(text);
  return previewRows.map((row) => ({
    postedAt: row.date,
    amount: row.amountSigned,
    description: row.description,
    externalId: row.externalId ?? undefined,
  }));
}

/**
 * Minimal OFX/QFX parser for STMTTRN blocks (Wealthfront Quicken export).
 * Amounts follow OFX sign: positive credit (in), negative debit (out).
 */
export function parseOfxOrQfx(text: string): ParsedImportRow[] {
  const blocks = text.match(/<STMTTRN>[\s\S]*?<\/STMTTRN>/gi) ?? [];
  if (blocks.length === 0) {
    // Some QFX files omit closing tags — split on STMTTRN open tags instead.
    const loose = text.split(/<STMTTRN>/i).slice(1);
    if (loose.length === 0) {
      throw new Error('No STMTTRN transactions found in OFX/QFX file.');
    }
    const rows = loose.map(parseOfxTxnFragment).filter(Boolean) as ParsedImportRow[];
    return finalizeOfxExternalIds(rows);
  }

  const rows = blocks
    .map(parseOfxTxnFragment)
    .filter(Boolean) as ParsedImportRow[];
  return finalizeOfxExternalIds(rows);
}

function parseOfxTag(fragment: string, tag: string): string | null {
  const re = new RegExp(`<${tag}>([^<\\r\\n]+)`, 'i');
  const match = fragment.match(re);
  return match ? match[1].trim() : null;
}

function parseOfxTxnFragment(fragment: string): ParsedImportRow | null {
  const amountRaw = parseOfxTag(fragment, 'TRNAMT');
  const dateRaw =
    parseOfxTag(fragment, 'DTPOSTED') ?? parseOfxTag(fragment, 'DTUSER');
  const fitid = parseOfxTag(fragment, 'FITID');
  const name = parseOfxTag(fragment, 'NAME');
  const memo = parseOfxTag(fragment, 'MEMO');

  if (!amountRaw || !dateRaw) return null;
  const amount = Number(amountRaw);
  if (!Number.isFinite(amount) || amount === 0) return null;

  const yyyy = dateRaw.slice(0, 4);
  const mm = dateRaw.slice(4, 6);
  const dd = dateRaw.slice(6, 8);
  const postedAt = `${yyyy}-${mm}-${dd}`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(postedAt)) return null;

  const description = [name, memo].filter(Boolean).join(' — ') || 'OFX import';

  return {
    postedAt,
    amount,
    description,
    merchant: name || undefined,
    externalId: fitid ?? undefined,
  };
}

function finalizeOfxExternalIds(rows: ParsedImportRow[]): ParsedImportRow[] {
  const normalized = rows.map((row) => ({
    ...row,
    date: row.postedAt,
    amountSigned: row.amount,
    externalId: row.externalId ?? null,
  }));
  const withIds = assignFallbackExternalIds(normalized, 'ofx');
  return withIds.map((row, i) => ({
    ...rows[i],
    externalId: row.externalId ?? undefined,
  }));
}

export function parseImportFile(filename: string, text: string): ParsedImportRow[] {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.csv')) return parseBankCsv(text);
  if (lower.endsWith('.ofx') || lower.endsWith('.qfx')) return parseOfxOrQfx(text);
  // Sniff content
  if (text.includes('<OFX') || text.includes('<STMTTRN')) return parseOfxOrQfx(text);
  return parseBankCsv(text);
}
