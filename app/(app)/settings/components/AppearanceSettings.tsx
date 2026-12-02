'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { useNavMode, writeNavModeCookie } from '@/components/shell/AppFrame';
import type { NavMode } from '@/components/shell/nav';
import { updateColorTheme } from '@/app/mutations/updateColorTheme';
import {
  applyColorTheme,
  COLOR_THEMES,
  isColorThemeId,
  readColorThemeCookieFromDocument,
  readStoredColorTheme,
  type ColorThemeId,
} from '@/lib/color-themes';

export function AppearanceSettings({
  navMode,
  colorTheme,
  accountTheme,
}: {
  navMode: NavMode;
  colorTheme: string | null;
  accountTheme: string | null;
}) {
  useLayoutEffect(() => {
    if (!isColorThemeId(accountTheme)) return;
    if (readColorThemeCookieFromDocument() === accountTheme) return;
    applyColorTheme(accountTheme);
  }, [accountTheme]);

  return (
    <>
      <ModePicker />
      <ColorThemePicker saved={colorTheme} />
      <NavPicker current={navMode} />
    </>
  );
}

function ModePicker() {
  const { theme, setTheme, systemTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // Before mount next-themes has no value; showing nothing selected is
  // better than flashing the wrong selection.
  const active = mounted ? theme : undefined;

  return (
    <section>
      <div className='bb-kicker mb-3'>Mode</div>
      <div className='grid gap-3.5 sm:grid-cols-3'>
        <Option
          selected={active === 'light'}
          onSelect={() => setTheme('light')}
          title='Light'
          blurb='White ground, black type'
          preview={
            <div className='flex h-[74px] items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-[var(--bb-line)] bg-white'>
              <span className='size-[22px] rounded-full bg-[#0a0a0a]' />
              <span className='size-[22px] rounded-full bg-[#d4d4d4]' />
            </div>
          }
        />
        <Option
          selected={active === 'dark'}
          onSelect={() => setTheme('dark')}
          title='Dark'
          blurb='Near-black ground, white type'
          preview={
            <div className='flex h-[74px] items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-[var(--bb-line)] bg-[#0a0a0a]'>
              <span className='size-[22px] rounded-full bg-[#fafafa]' />
              <span className='size-[22px] rounded-full bg-[#3a3a3a]' />
            </div>
          }
        />
        <Option
          selected={active === 'system'}
          onSelect={() => setTheme('system')}
          title='Match system'
          blurb={
            mounted
              ? `Follows your device — now ${systemTheme ?? 'light'}`
              : 'Follows your device'
          }
          preview={
            <div className='flex h-[74px] overflow-hidden rounded-xl border border-[var(--bb-line)]'>
              <div className='flex w-1/2 items-center justify-center bg-white'>
                <span className='size-[22px] rounded-full bg-[#0a0a0a]' />
              </div>
              <div className='flex w-1/2 items-center justify-center bg-[#0a0a0a]'>
                <span className='size-[22px] rounded-full bg-[#fafafa]' />
              </div>
            </div>
          }
        />
      </div>
    </section>
  );
}

function ColorThemePicker({ saved }: { saved: string | null }) {
  const initial = isColorThemeId(saved) ? saved : null;
  const [selected, setSelected] = useState<ColorThemeId | null>(initial);
  const committed = useRef<ColorThemeId>(initial ?? 'default');
  const desired = useRef<ColorThemeId | null>(initial);
  const saving = useRef(false);

  useLayoutEffect(() => {
    if (initial) {
      committed.current = initial;
      desired.current = initial;
      setSelected(initial);
      return;
    }
    const stored = readStoredColorTheme();
    if (stored) {
      committed.current = stored;
      desired.current = stored;
      setSelected(stored);
      return;
    }
    setSelected('default');
  }, [initial]);

  const persist = async () => {
    if (saving.current) return;
    saving.current = true;
    try {
      while (desired.current && desired.current !== committed.current) {
        const next = desired.current;
        let ok = false;
        try {
          const result = await updateColorTheme(next);
          ok = result.ok;
        } catch {
          ok = false;
        }
        if (ok) {
          committed.current = next;
        }
        if (desired.current !== next) continue;
        if (!ok) {
          setSelected(committed.current);
          applyColorTheme(committed.current);
          desired.current = committed.current;
          toast.error('Could not save your theme. It was changed back.');
          break;
        }
      }
    } finally {
      saving.current = false;
      if (desired.current && desired.current !== committed.current) {
        void persist();
      }
    }
  };

  const choose = (id: ColorThemeId) => {
    if (id === selected) return;
    setSelected(id);
    applyColorTheme(id);
    desired.current = id;
    void persist();
  };

  return (
    <section>
      <div className='bb-kicker mb-3'>Theme</div>
      <div className='grid grid-cols-2 gap-3.5 lg:grid-cols-3'>
        {COLOR_THEMES.map((theme) => {
          const on = selected === theme.id;
          return (
            <Option
              key={theme.id}
              selected={on}
              onSelect={() => choose(theme.id)}
              title={theme.label}
              blurb={theme.blurb}
              accent={on && theme.id !== 'default' ? theme.from : undefined}
              preview={
                theme.id === 'default' ? (
                  <DefaultSwatch selected={on} />
                ) : (
                  <GradientSwatch
                    from={theme.from}
                    to={theme.to}
                    selected={on}
                  />
                )
              }
            />
          );
        })}
      </div>
    </section>
  );
}

function DefaultSwatch({ selected }: { selected: boolean }) {
  return (
    <div className='relative'>
      <div className='flex h-[74px] overflow-hidden rounded-xl border border-[var(--bb-line)]'>
        <div className='flex w-1/2 items-center justify-center bg-white'>
          <span className='size-[22px] rounded-full bg-[#0a0a0a]' />
        </div>
        <div className='flex w-1/2 items-center justify-center bg-[#0a0a0a]'>
          <span className='size-[22px] rounded-full bg-[#fafafa]' />
        </div>
      </div>
      {selected ? <ThemeCheck /> : null}
    </div>
  );
}

function GradientSwatch({
  from,
  to,
  selected,
}: {
  from: string;
  to: string;
  selected: boolean;
}) {
  return (
    <div className='relative'>
      <div
        className='h-[74px] rounded-xl border border-black/10'
        style={{
          backgroundImage: `linear-gradient(100deg, ${from}, ${to})`,
        }}
      />
      {selected ? <ThemeCheck /> : null}
    </div>
  );
}

function ThemeCheck() {
  return (
    <span className='absolute top-2 right-2 flex size-5 items-center justify-center rounded-full bg-white shadow-sm'>
      <svg
        viewBox='0 0 16 16'
        className='size-3.5'
        aria-hidden='true'
      >
        <path
          d='M3.2 8.4 6.4 11.6 12.8 4.4'
          fill='none'
          stroke='#0a0a0a'
          strokeWidth='2'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
      </svg>
    </span>
  );
}

function NavPicker({ current }: { current: NavMode }) {
  const { mode, setMode } = useNavMode();
  const selected = mode || current;

  const choose = (next: NavMode) => {
    setMode(next);
    writeNavModeCookie(next);
  };

  return (
    <section>
      <div className='bb-kicker mb-3'>Navigation</div>
      <div className='grid max-w-[560px] gap-3.5 sm:grid-cols-2'>
        <Option
          selected={selected === 'sidebar'}
          onSelect={() => choose('sidebar')}
          title='Sidebar'
          blurb='Every section visible on the left'
          preview={
            <div className='flex h-[74px] overflow-hidden rounded-md border border-[var(--bb-line)] bg-[var(--bb-bg)]'>
              <div className='flex w-[26%] flex-col gap-1 bg-[var(--bb-surface-2)] p-1.5'>
                <div className='h-[5px] rounded-[2px] bg-[var(--bb-line)]' />
                <div className='h-[5px] rounded-[2px] bg-[var(--bb-cy)]' />
                <div className='h-[5px] rounded-[2px] bg-[var(--bb-line)]' />
                <div className='h-[5px] rounded-[2px] bg-[var(--bb-line)]' />
              </div>
              <div className='flex flex-1 flex-col gap-1.5 p-1.5'>
                <div className='h-[7px] w-[52%] rounded-[2px] bg-[var(--bb-line)]' />
                <div className='flex-1 rounded-[3px] bg-[var(--bb-surface)]' />
              </div>
            </div>
          }
        />
        <Option
          selected={selected === 'top'}
          onSelect={() => choose('top')}
          title='Top bar'
          blurb='Home, Budget, Transactions, and Accounts'
          preview={
            <div className='flex h-[74px] flex-col overflow-hidden rounded-md border border-[var(--bb-line)] bg-[var(--bb-bg)]'>
              <div className='flex h-4 items-center gap-1.5 bg-[var(--bb-surface-2)] px-1.5'>
                <div className='h-1 w-3.5 rounded-[2px] bg-[var(--bb-line)]' />
                <div className='h-1 w-3.5 rounded-[2px] bg-[var(--bb-cy)]' />
                <div className='h-1 w-3.5 rounded-[2px] bg-[var(--bb-line)]' />
                <div className='h-1 w-3.5 rounded-[2px] bg-[var(--bb-line)]' />
              </div>
              <div className='flex flex-1 flex-col items-center gap-1.5 p-1.5'>
                <div className='h-[7px] w-[46%] rounded-[2px] bg-[var(--bb-line)]' />
                <div className='flex-1 self-stretch rounded-[3px] bg-[var(--bb-surface)]' />
              </div>
            </div>
          }
        />
      </div>
    </section>
  );
}

function Option({
  selected,
  disabled,
  onSelect,
  title,
  blurb,
  preview,
  accent,
}: {
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
  title: string;
  blurb: string;
  preview: React.ReactNode;
  accent?: string;
}) {
  let ring: React.CSSProperties | undefined;
  if (selected && accent) {
    ring = {
      borderColor: accent,
      boxShadow: `0 0 0 3px ${accent}33, var(--bb-shadow)`,
    };
  }

  return (
    <button
      type='button'
      className='bb-opt disabled:opacity-60'
      data-on={selected}
      disabled={disabled}
      aria-pressed={selected}
      // The visible label sits inside a preview-heavy card; name the control
      // explicitly so it does not read as an unlabelled button.
      aria-label={title}
      style={ring}
      onClick={onSelect}
    >
      {preview}
      <div className='flex items-start gap-2.5'>
        <span className='mt-0.5 flex size-[15px] flex-none items-center justify-center rounded-full border-[1.5px] border-[var(--bb-line)]'>
          <span
            className='size-[7px] rounded-full bg-[var(--bb-text)]'
            style={{ opacity: selected ? 1 : 0 }}
          />
        </span>
        <div>
          <div className='text-[14px] font-semibold'>{title}</div>
          <div className='mt-0.5 text-[12px] text-[var(--bb-dim)]'>{blurb}</div>
        </div>
      </div>
    </button>
  );
}
