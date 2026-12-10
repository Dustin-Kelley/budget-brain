/**
 * Category identity colors. Stored on `categories.color` as a key, never a hex.
 *
 * One bright rainbow palette for every category. Blues are allowed. True green
 * and true red are still out of the palette so category tags stay clear of
 * under-budget green and over-budget red. Hex values live in `app/globals.css`
 * as `--bb-cat-<key>` for light and dark mode.
 *
 * Keys are stable ids and are not renamed, so saved choices and the
 * `categories_color_palette` check keep working. Display names match the hue
 * people see after the Option B retint.
 *
 * Array order is the default sequence. A group with no saved color uses its
 * place in the month (`sort_order`, then `created_at`, then `id`). The first
 * group gets Lemon (honey). A stored key outside the palette uses that same
 * place.
 *
 * The SQL check constraint in
 * `supabase/migrations/20261125160000_category_color.sql` repeats these keys
 * in this same order for the one-time backfill. Keep that list in sync by
 * hand when a key is added or renamed.
 */

export const CATEGORY_COLORS = [
  { key: 'honey', name: 'Lemon', cssVar: '--bb-cat-honey' },
  { key: 'clay', name: 'Orange', cssVar: '--bb-cat-clay' },
  { key: 'sand', name: 'Coral', cssVar: '--bb-cat-sand' },
  { key: 'mauve', name: 'Bubblegum', cssVar: '--bb-cat-mauve' },
  { key: 'rose', name: 'Pink', cssVar: '--bb-cat-rose' },
  { key: 'orchid', name: 'Orchid', cssVar: '--bb-cat-orchid' },
  { key: 'violet', name: 'Violet', cssVar: '--bb-cat-violet' },
  { key: 'plum', name: 'Indigo', cssVar: '--bb-cat-plum' },
  { key: 'copper', name: 'Blue', cssVar: '--bb-cat-copper' },
  { key: 'mustard', name: 'Sky', cssVar: '--bb-cat-mustard' },
  { key: 'taupe', name: 'Cyan', cssVar: '--bb-cat-taupe' },
  { key: 'graphite', name: 'Teal', cssVar: '--bb-cat-graphite' },
] as const;

export type CategoryColorKey = (typeof CATEGORY_COLORS)[number]['key'];

const COLOR_KEYS = new Set<string>(CATEGORY_COLORS.map((color) => color.key));

export function isCategoryColorKey(
  value: string | null | undefined,
): value is CategoryColorKey {
  if (!value) return false;
  return COLOR_KEYS.has(value);
}

export function categoryColorByKey(key: CategoryColorKey) {
  const match = CATEGORY_COLORS.find((color) => color.key === key);
  if (!match) return CATEGORY_COLORS[0];
  return match;
}

/** Saved key when it is in the palette, otherwise the color for this position. */
export function resolveCategoryColorKey(
  stored: string | null | undefined,
  index: number,
) {
  if (isCategoryColorKey(stored)) return stored;
  const safeIndex = index >= 0 ? index : 0;
  return CATEGORY_COLORS[safeIndex % CATEGORY_COLORS.length].key;
}

export function resolveCategoryColor(
  stored: string | null | undefined,
  index: number,
) {
  const key = resolveCategoryColorKey(stored, index);
  return `var(${categoryColorByKey(key).cssVar})`;
}

export function defaultCategoryColorKey(index: number) {
  return resolveCategoryColorKey(null, index);
}

/** First palette color that is not already showing on a group in this month. */
export function nextCategoryColorKey(
  rows: { color: string | null | undefined }[],
) {
  const taken = new Set(
    rows.map((row, index) => resolveCategoryColorKey(row.color, index)),
  );
  const free = CATEGORY_COLORS.find((color) => !taken.has(color.key));
  if (free) return free.key;
  return defaultCategoryColorKey(rows.length);
}
