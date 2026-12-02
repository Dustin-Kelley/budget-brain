/**
 * Category identity colors. Stored on `categories.color` as a key, never a hex.
 *
 * One palette for every category. No blue, no green, and no true red, so
 * these tags stay clear of the under-budget green, the over-budget red, and
 * the white or near-black page. The same keys are retinted in
 * `app/globals.css` for each Settings theme, in light and dark, as
 * `--bb-cat-<key>`.
 *
 * The key is the stable id. The name is the hue people see. Keys are not
 * renamed, so the existing `categories_color_palette` check still accepts a
 * saved choice: clay is Orange, sand is Peach, rose is Pink, orchid is
 * Purple, copper is Brown, taupe is Tan, and graphite is Stone.
 *
 * This array is the app's source of truth, and its order is the default
 * sequence. A group with no saved color uses its place in the month
 * (`sort_order`, then `created_at`, then `id`). The first group gets Honey.
 * A stored value that is not one of these keys uses that same place.
 *
 * The SQL check constraint in
 * `supabase/migrations/20261125160000_category_color.sql` repeats these keys
 * in this same order for the one-time backfill. That list has to be kept in
 * sync by hand when a key is added or renamed.
 */

export const CATEGORY_COLORS = [
  { key: 'honey', name: 'Honey', cssVar: '--bb-cat-honey' },
  { key: 'violet', name: 'Violet', cssVar: '--bb-cat-violet' },
  { key: 'sand', name: 'Peach', cssVar: '--bb-cat-sand' },
  { key: 'plum', name: 'Plum', cssVar: '--bb-cat-plum' },
  { key: 'clay', name: 'Orange', cssVar: '--bb-cat-clay' },
  { key: 'rose', name: 'Pink', cssVar: '--bb-cat-rose' },
  { key: 'mustard', name: 'Mustard', cssVar: '--bb-cat-mustard' },
  { key: 'orchid', name: 'Purple', cssVar: '--bb-cat-orchid' },
  { key: 'copper', name: 'Brown', cssVar: '--bb-cat-copper' },
  { key: 'mauve', name: 'Mauve', cssVar: '--bb-cat-mauve' },
  { key: 'taupe', name: 'Tan', cssVar: '--bb-cat-taupe' },
  { key: 'graphite', name: 'Stone', cssVar: '--bb-cat-graphite' },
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
