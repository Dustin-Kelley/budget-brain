/**
 * Legacy color-theme device storage. Accent themes were removed from the web
 * app; these helpers clear stale cookies and localStorage so older picks fall
 * back to the default white / near-black chrome.
 */

export const COLOR_THEME_STORAGE_KEY = 'bb-color-theme';

export const COLOR_THEME_COOKIE = 'bb-color-theme';

/** Strip any saved accent theme from this device. */
export function clearStoredColorTheme() {
  try {
    localStorage.removeItem(COLOR_THEME_STORAGE_KEY);
  } catch {
    // Private mode can reject storage.
  }
  if (typeof document !== 'undefined') {
    document.cookie = `${COLOR_THEME_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
    document.documentElement.removeAttribute('data-color-theme');
  }
}

/**
 * Runs before paint. Drops `data-color-theme` and clears device copies so a
 * previous Ocean/Sunset/etc. pick cannot tint the page.
 */
export const COLOR_THEME_BOOT_SCRIPT = `(() => { try { var root = document.documentElement; root.removeAttribute('data-color-theme'); localStorage.removeItem('${COLOR_THEME_STORAGE_KEY}'); document.cookie = '${COLOR_THEME_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax'; } catch (e) {} })();`;
