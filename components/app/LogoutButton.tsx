'use client';
import { LogOut } from 'lucide-react';
import { signOut } from '@/app/(auth)/login/actions';
import { clearStoredColorTheme } from '@/lib/color-themes';

export default function LogoutButton() {
  return (
    <button
      type='button'
      className='bb-ghost bb-ghost-bad'
      onClick={() => {
        clearStoredColorTheme();
        signOut();
      }}
    >
      <LogOut className='size-4' />
      <span>Log out</span>
    </button>
  );
}