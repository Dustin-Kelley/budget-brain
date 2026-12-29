'use client';

import { createContext, useContext, useState } from 'react';
import { Suspense } from 'react';
import { AppHeader } from './AppHeader';
import { MobileNav } from './MobileNav';
import { SideNav } from './SideNav';
import { ShellAddTransactionFab } from './ShellAddTransactionFab';
import { NAV_MODE_COOKIE, type NavMode } from './nav';

const NavModeContext = createContext<{
  mode: NavMode;
  setMode: (mode: NavMode) => void;
} | null>(null);

export function useNavMode() {
  const value = useContext(NavModeContext);
  if (!value) {
    throw new Error('Navigation mode is only available inside the app shell.');
  }
  return value;
}

export function NavModeProvider({
  initial,
  children,
}: {
  initial: NavMode;
  children: React.ReactNode;
}) {
  const [mode, setMode] = useState(initial);
  return (
    <NavModeContext.Provider value={{ mode, setMode }}>
      {children}
    </NavModeContext.Provider>
  );
}

export function writeNavModeCookie(mode: NavMode) {
  const maxAge = 60 * 60 * 24 * 365;
  document.cookie = `${NAV_MODE_COOKIE}=${mode}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
}

export function AppFrame({
  initial,
  imageUrl,
  children,
}: {
  initial: string;
  imageUrl?: string | null;
  children: React.ReactNode;
}) {
  const { mode } = useNavMode();

  return (
    <div
      data-nav={mode}
      className='flex min-h-dvh bg-[var(--bb-bg)] text-[var(--bb-text)]'
    >
      {mode === 'sidebar' && (
        <SideNav
          initial={initial}
          imageUrl={imageUrl}
        />
      )}
      <div className='relative flex min-w-0 flex-1 flex-col'>
        <AppHeader
          mode={mode}
          initial={initial}
          imageUrl={imageUrl}
        />
        <main className='bb-page flex flex-1 flex-col gap-4'>
          {children}
        </main>
        <MobileNav />
        <Suspense fallback={null}>
          <ShellAddTransactionFab />
        </Suspense>
      </div>
    </div>
  );
}
