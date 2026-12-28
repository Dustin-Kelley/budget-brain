import { matchLineItemId } from './categoryMatch';
import { markDuplicates } from './dedupe';
import type {
  ExistingTransactionForDedupe,
  LineItemForMatch,
  NormalizedImportRow,
  PreparedImportRow,
} from './types';

function monthFromDate(date: string) {
  const [y, m] = date.split('-').map(Number);
  return { year: y, monthNumber: m };
}

export function prepareImportRows(
  rows: NormalizedImportRow[],
  existing: ExistingTransactionForDedupe[],
  lineItems: LineItemForMatch[],
): PreparedImportRow[] {
  const prepared: PreparedImportRow[] = rows.map((row) => {
    const kind = row.amountSigned < 0 ? 'expense' : 'income';
    const amount = Math.abs(row.amountSigned);
    const { monthNumber, year } = monthFromDate(row.date);
    const lineItemId = matchLineItemId(
      row.categoryLabel,
      monthNumber,
      year,
      lineItems,
    );

    return {
      ...row,
      kind,
      amount,
      monthNumber,
      year,
      lineItemId,
      duplicateOf: null,
      include: true,
    };
  });

  return markDuplicates(prepared, existing);
}

export function importSummary(rows: PreparedImportRow[]) {
  const included = rows.filter((r) => r.include && !r.duplicateOf);
  const duplicates = rows.filter((r) => r.duplicateOf);
  const expenses = included.filter((r) => r.kind === 'expense');
  const income = included.filter((r) => r.kind === 'income');
  const unassigned = included.filter((r) => !r.lineItemId);
  const months = new Set(
    included.map((r) => `${r.year}-${String(r.monthNumber).padStart(2, '0')}`),
  );

  return {
    totalRows: rows.length,
    toImport: included.length,
    duplicates: duplicates.length,
    expenses: expenses.length,
    income: income.length,
    unassigned: unassigned.length,
    monthCount: months.size,
    expenseTotal: expenses.reduce((s, r) => s + r.amount, 0),
    incomeTotal: income.reduce((s, r) => s + r.amount, 0),
  };
}