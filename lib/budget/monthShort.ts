/** "December 2026" → "December" for empty-state headlines. */
export function monthNameFromLabel(monthLabel: string) {
  return monthLabel.replace(/\s+\d{4}$/, '').trim();
}