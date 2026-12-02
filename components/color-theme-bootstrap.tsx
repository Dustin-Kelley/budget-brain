'use client';

import { useLayoutEffect } from 'react';
import {
  applyColorTheme,
  isColorThemeId,
  readStoredColorTheme,
} from '@/lib/color-themes';

/**
 * Re-applies the theme after hydration. The server attribute and the boot
 * script cover first paint; this puts the attribute back if hydration clears it.
 */
export function ColorThemeBootstrap({ saved }: { saved: string | null }) {
  useLayoutEffect(() => {
    if (isColorThemeId(saved)) {
      applyColorTheme(saved);
      return;
    }

    const stored = readStoredColorTheme();
    if (stored) {
      applyColorTheme(stored);
      return;
    }

    document.documentElement.removeAttribute('data-color-theme');
  }, [saved]);

  return null;
}
