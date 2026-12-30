import { resolveCategoryColor } from '@/lib/category-colors';
import { spentByItemId, money } from '@/lib/budget/math';
import type { BudgetMonth } from '@/lib/budget/types';

export type KeepAnEyeItem = {
  id: string;
  name: string;
  color: string;
  remaining: number;
  planned: number;
  spent: number;
};

/** Same rules as budget-brain-native `KeepAnEyeOnCarousel`. */
export function buildKeepAnEyeOnItems(
  budget: Pick<BudgetMonth, 'groups' | 'transactions'>,
  limit = 12,
): KeepAnEyeItem[] {
  const spent = spentByItemId(budget.transactions);
  const list: KeepAnEyeItem[] = [];
  let catIndex = 0;

  for (const group of budget.groups) {
    const color = resolveCategoryColor(group.colorKey, catIndex);
    catIndex += 1;
    for (const item of group.items) {
      const planned = money(item.planned);
      const itemSpent = money(spent.get(item.id) ?? 0);
      if (planned <= 0.004 && itemSpent <= 0.004) continue;
      list.push({
        id: item.id,
        name: item.name.trim() || 'Item',
        color,
        remaining: money(planned - itemSpent),
        planned,
        spent: itemSpent,
      });
    }
  }

  list.sort((a, b) => a.remaining - b.remaining);
  return list.slice(0, limit);
}