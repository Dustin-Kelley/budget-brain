/** APR as millionths of 1. 6.74% is 67400. 12% is 120000. */
export function aprToMillionths(aprPercent: number): number {
  if (!Number.isFinite(aprPercent) || aprPercent <= 0) return 0;
  const text = aprPercent.toFixed(4);
  const [whole, frac] = text.split('.');
  return Number(whole) * 10000 + Number(frac);
}

/** Half-up monthly interest, in cents. A 0% rate charges nothing. */
export function monthlyInterestCents(
  balanceCents: number,
  aprPercent: number,
): number {
  if (balanceCents <= 0) return 0;
  const rate = aprToMillionths(aprPercent);
  if (rate <= 0) return 0;
  const product = BigInt(balanceCents) * BigInt(rate);
  const denom = BigInt(12000000);
  const half = denom / BigInt(2);
  return Number((product + half) / denom);
}

export function dollarsToCents(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100);
}

export function centsToDollars(cents: number): number {
  return cents / 100;
}

/** A dollar field. Empty is null. Anything that is not a positive-or-zero amount is null. */
export function parseMoneyField(text: string): number | null {
  const cleaned = text.replace(/[$,\s]/g, '');
  if (cleaned === '') return null;
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  return centsToDollars(decimalToCents(cleaned));
}

/** Parse a money string such as "27245.96" into cents. */
export function decimalToCents(value: string): number {
  const trimmed = value.trim();
  const negative = trimmed.startsWith('-');
  const unsigned = negative ? trimmed.slice(1) : trimmed;
  if (!/^\d+(\.\d+)?$/.test(unsigned)) return 0;
  const [whole, frac = ''] = unsigned.split('.');
  const padded = `${frac}000`.slice(0, 3);
  let cents = Number(whole) * 100 + Number(padded.slice(0, 2));
  if (Number(padded[2]) >= 5) cents += 1;
  if (negative) return -cents;
  return cents;
}
