import type { ReactNode } from 'react';

/** Settings + linked flows share a centered reading column (styles.md / artboard). */
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div className='bb-settings-page mx-auto flex w-full max-w-[820px] flex-col'>
      {children}
    </div>
  );
}