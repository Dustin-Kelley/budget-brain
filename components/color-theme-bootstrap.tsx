'use client';

import { useLayoutEffect } from 'react';
import {
  applyColorTheme,
  readColorThemeCookieFromDocument,
  readStoredColorTheme,
} from '@/lib/color-themes';

/**
 * Puts the device theme back if hydration clears the attribute the boot
 * script set. Cookie first, then the localStorage copy.
 */
export function ColorThemeBootstrap() {
  useLayoutEffect(() => {
    const fromCookie = readColorThemeCookieFromDocument();
    if (fromCookie) {
      applyColorTheme(fromCookie);
      return;
    }

    const stored = readStoredColorTheme();
    if (stored) {
      applyColorTheme(stored);
      return;
    }

    document.documentElement.removeAttribute('data-color-theme');
  }, []);

  return null;
}
