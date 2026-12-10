import { clearColorThemeCookie } from '@/app/queries/colorThemeCookie';

/**
 * Accent color themes were removed from the web app. Clear any device cookie
 * on login so older account values (ocean, sunset, etc.) do not tint chrome.
 * The `users.color_theme` column is left as-is; no migration required.
 */
export async function syncColorThemeCookieFromAccount(userId: string) {
  void userId;
  await clearColorThemeCookie();
}