'use client'
import { LogOut } from 'lucide-react'
import React from 'react'
import { Button } from '@/components/ui/button';
import { signOut } from '@/app/(auth)/login/actions';
import { clearStoredColorTheme } from '@/lib/color-themes';
export default function LogoutButton() {
  return (
    <Button
      variant='destructive'
      onClick={() => {
        clearStoredColorTheme();
        signOut();
      }}
    >
      <LogOut />
      <span>Logout</span>
    </Button>
  );
}
