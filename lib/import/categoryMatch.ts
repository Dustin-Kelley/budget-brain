import type { LineItemForMatch } from './types';

function normalizeName(value: string) {
  return value.trim().toLowerCase();
}

/**
 * Match YNAB-style "Group: Item", plain item name, or group-only hints.
 */
export function matchLineItemId(
  categoryLabel: string | null,
  monthNumber: number,
  year: number,
  items: LineItemForMatch[],
): string | null {
  if (!categoryLabel?.trim()) return null;

  const scoped = items.filter(
    (item) => item.month === monthNumber && item.year === year,
  );
  if (scoped.length === 0) return null;

  const label = categoryLabel.trim();
  const colon = label.indexOf(':');
  if (colon > 0) {
    const group = normalizeName(label.slice(0, colon));
    const itemName = normalizeName(label.slice(colon + 1));
    const exact = scoped.find(
      (row) =>
        normalizeName(row.categoryName) === group &&
        normalizeName(row.name) === itemName,
    );
    if (exact) return exact.id;
  }

  const whole = normalizeName(label);
  const byItem = scoped.find((row) => normalizeName(row.name) === whole);
  if (byItem) return byItem.id;

  const byGroupItem = scoped.find(
    (row) => normalizeName(`${row.categoryName}: ${row.name}`) === whole,
  );
  if (byGroupItem) return byGroupItem.id;

  return null;
}