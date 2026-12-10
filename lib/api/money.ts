import { money } from '@/lib/budget/math';

/** Two decimal places, for JSON amounts. */
export function formatMoney(value: unknown) {
  return money(value).toFixed(2);
}

export function parseApiMoney(
  value: unknown,
  options: { allowZero: boolean; zeroMessage: string; positiveMessage: string },
): { ok: true; amount: number } | { ok: false; message: string } {
  if (typeof value !== 'string') {
    return { ok: false, message: 'Send the amount as a decimal string.' };
  }

  const text = value.trim();
  if (!/^\d+(\.\d+)?$/.test(text)) {
    return { ok: false, message: options.positiveMessage };
  }

  const fraction = text.split('.')[1] ?? '';
  if (fraction.length > 2) {
    const extra = fraction.slice(2);
    if (!/^0+$/.test(extra)) {
      return { ok: false, message: 'Use at most two decimal places.' };
    }
  }

  const amount = money(text);
  if (amount < 0) {
    return { ok: false, message: options.zeroMessage };
  }
  if (!options.allowZero && amount <= 0) {
    return { ok: false, message: options.positiveMessage };
  }
  if (amount > 999999999999.99) {
    return { ok: false, message: 'That amount is too large.' };
  }
  return { ok: true, amount };
}
