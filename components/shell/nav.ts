export type NavMode = 'sidebar' | 'top';

export const NAV_MODE_COOKIE = 'bb-nav';

export const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: 'house' },
  { href: '/plan', label: 'Budget', icon: 'target' },
  { href: '/transactions', label: 'Transactions', icon: 'arrows-left-right' },
  { href: '/debts', label: 'Debts', icon: 'credit-card' },
] as const;

export const SETTINGS_ITEM = {
  href: '/settings',
  label: 'Settings',
  icon: 'gear',
} as const;

export type NavItem = (typeof NAV_ITEMS)[number] | typeof SETTINGS_ITEM;

const SECONDARY_TITLES: Record<string, string> = {
  '/help': 'Help',
};

export function screenTitle(pathname: string): string {
  for (const [href, label] of Object.entries(SECONDARY_TITLES)) {
    if (pathname === href || pathname.startsWith(`${href}/`)) {
      return label;
    }
  }

  const match = [...NAV_ITEMS, SETTINGS_ITEM].find((item) =>
    item.href === '/' ? pathname === '/' : pathname.startsWith(item.href),
  );
  return match?.label ?? 'Budget Brain';
}

export function isNavActive(href: string, pathname: string): boolean {
  return href === '/' ? pathname === '/' : pathname.startsWith(href);
}
