export type SpendCategoryRef = { id: string; name: string };

function normalizeName(value: string) {
  return value.trim().toLowerCase();
}

/** Match CSV category labels to household spend categories by name. */
export function matchSpendCategoryId(
  categoryLabel: string | null,
  categories: SpendCategoryRef[],
): string | null {
  if (!categoryLabel?.trim() || categories.length === 0) return null;

  const label = categoryLabel.trim();
  const whole = normalizeName(label);
  const exact = categories.find((c) => normalizeName(c.name) === whole);
  if (exact) return exact.id;

  const colon = label.lastIndexOf(':');
  if (colon > 0) {
    const leaf = normalizeName(label.slice(colon + 1));
    const byLeaf = categories.find((c) => normalizeName(c.name) === leaf);
    if (byLeaf) return byLeaf.id;
  }

  return null;
}