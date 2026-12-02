import { isColorThemeId, type ColorThemeId } from '@/lib/color-themes';

/**
 * The theme stored on the account, or undefined when the column is not there
 * yet. Null in the row means Default.
 */
export function themeFromAccountRow(
  row: { color_theme?: string | null } | null | undefined,
): ColorThemeId | undefined {
  if (!row) return undefined;
  if (!Object.prototype.hasOwnProperty.call(row, 'color_theme')) {
    return undefined;
  }
  if (isColorThemeId(row.color_theme)) return row.color_theme;
  return 'default';
}
