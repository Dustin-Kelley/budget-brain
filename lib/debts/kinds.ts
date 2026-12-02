export const DEBT_KINDS = [
  { id: 'auto', label: 'Auto' },
  { id: 'installment', label: 'Installment' },
  { id: 'credit_card', label: 'Credit card' },
  { id: 'mortgage', label: 'Mortgage' },
  { id: 'other', label: 'Other' },
] as const;

export type DebtKind = (typeof DEBT_KINDS)[number]['id'];

export function isDebtKind(value: string): value is DebtKind {
  return DEBT_KINDS.some((kind) => kind.id === value);
}

export function debtKindLabel(kind: string): string {
  const match = DEBT_KINDS.find((item) => item.id === kind);
  if (match) return match.label;
  return 'Other';
}
