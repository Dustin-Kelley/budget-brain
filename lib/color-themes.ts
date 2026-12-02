/**
 * Color themes for the web app.
 *
 * Names and families come from budget-brain-native `lib/themes.ts`:
 *   ocean   #0ea5e9 → #6366f1
 *   sunset  #f97316 → #ec4899
 *   forest  #22c55e → #14b8a6
 *   berry   #a855f7 → #ec4899
 *   midnight #1e293b → #475569
 *   coral   #f43f5e → #fb923c
 *
 * Forest's green stop and Coral's rose stop are not used. On the web, green
 * means under budget and red means over budget, so those two themes keep the
 * teal and amber side of the native gradient. Header stops are also deepened
 * so white type on the gradient stays readable.
 *
 * Keep the hex values in sync with the `[data-color-theme]` blocks in
 * `app/globals.css`. Those blocks also retint the category swatches.
 */

export const COLOR_THEME_STORAGE_KEY = 'bb-color-theme';

export const COLOR_THEME_COOKIE = 'bb-color-theme';

export const COLOR_THEMES = [
  {
    id: 'default',
    label: 'Default',
    blurb: 'White and near-black',
    from: '#ffffff',
    to: '#0a0a0a',
  },
  {
    id: 'ocean',
    label: 'Ocean',
    blurb: 'Sky into indigo',
    from: '#0369a1',
    to: '#4338ca',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    blurb: 'Orange into pink',
    from: '#c2410c',
    to: '#9d174d',
  },
  {
    id: 'forest',
    label: 'Forest',
    blurb: 'Deep teal',
    from: '#0f766e',
    to: '#0e7490',
  },
  {
    id: 'berry',
    label: 'Berry',
    blurb: 'Violet into pink',
    from: '#6d28d9',
    to: '#a21caf',
  },
  {
    id: 'midnight',
    label: 'Midnight',
    blurb: 'Slate',
    from: '#1e293b',
    to: '#334155',
  },
  {
    id: 'coral',
    label: 'Coral',
    blurb: 'Warm amber',
    from: '#9a3412',
    to: '#b45309',
  },
] as const;

export type ColorThemeId = (typeof COLOR_THEMES)[number]['id'];

const COLOR_THEME_IDS: ReadonlySet<string> = new Set(
  COLOR_THEMES.map((theme) => theme.id),
);

export function isColorThemeId(
  value: string | null | undefined,
): value is ColorThemeId {
  if (!value) return false;
  return COLOR_THEME_IDS.has(value);
}

export function readColorThemeCookieFromDocument(): ColorThemeId | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${COLOR_THEME_COOKIE}=`;
  const parts = document.cookie.split('; ');
  for (const part of parts) {
    if (!part.startsWith(prefix)) continue;
    const value = decodeURIComponent(part.slice(prefix.length));
    if (isColorThemeId(value)) return value;
    return null;
  }
  return null;
}

export function readStoredColorTheme(): ColorThemeId | null {
  try {
    const stored = localStorage.getItem(COLOR_THEME_STORAGE_KEY);
    if (!isColorThemeId(stored)) return null;
    return stored;
  } catch {
    return null;
  }
}

/** Paint the theme immediately and remember it on this device. */
export function applyColorTheme(id: ColorThemeId) {
  document.documentElement.setAttribute('data-color-theme', id);
  try {
    localStorage.setItem(COLOR_THEME_STORAGE_KEY, id);
  } catch {
    // Private mode can reject storage. The attribute still paints the theme.
  }
  document.cookie = `${COLOR_THEME_COOKIE}=${id}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

/** Drop the device copy so the next person on this browser gets Default. */
export function clearStoredColorTheme() {
  try {
    localStorage.removeItem(COLOR_THEME_STORAGE_KEY);
  } catch {
    // Private mode can reject storage. The cookie clear still runs.
  }
  document.cookie = `${COLOR_THEME_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  document.documentElement.removeAttribute('data-color-theme');
}

/**
 * Runs before paint. The root layout does not read cookies, so this script
 * applies the device cookie, then the localStorage copy, without an auth lookup.
 */
export const COLOR_THEME_BOOT_SCRIPT = `(() => { try { var root = document.documentElement; if (root.getAttribute('data-color-theme')) return; var allowed = ${JSON.stringify(Object.fromEntries(COLOR_THEMES.map((theme) => [theme.id, 1])))}; var fromCookie = ''; var parts = document.cookie ? document.cookie.split('; ') : []; var prefix = '${COLOR_THEME_COOKIE}='; for (var i = 0; i < parts.length; i++) { if (parts[i].indexOf(prefix) === 0) fromCookie = decodeURIComponent(parts[i].slice(prefix.length)); } var stored = fromCookie || localStorage.getItem('${COLOR_THEME_STORAGE_KEY}') || ''; if (stored && allowed[stored]) root.setAttribute('data-color-theme', stored); } catch (e) {} })();`;
