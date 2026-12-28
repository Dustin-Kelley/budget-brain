/**
 * Parse currency from bank exports: $1,234.56, (45.00), -12.5, etc.
 * Returns signed number or null when empty/invalid.
 */
export function parseSignedAmount(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let negative = false;
  let cleaned = trimmed.replace(/[$,\s]/g, '');

  if (/^\(.+\)$/.test(cleaned)) {
    negative = true;
    cleaned = cleaned.slice(1, -1);
  } else if (cleaned.startsWith('-')) {
    negative = true;
    cleaned = cleaned.slice(1);
  } else if (cleaned.endsWith('-')) {
    negative = true;
    cleaned = cleaned.slice(0, -1);
  }

  const value = Number(cleaned);
  if (!Number.isFinite(value) || value === 0) return null;
  return negative ? -Math.abs(value) : value;
}

export function parseUnsignedAmount(raw: string): number | null {
  const signed = parseSignedAmount(raw);
  if (signed == null) return null;
  return Math.abs(signed);
}