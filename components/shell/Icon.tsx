import {
  ArrowsLeftRight,
  Bank,
  Broom,
  CaretDown,
  CaretLeft,
  CaretRight,
  ChartBar,
  ChartDonut,
  CheckCircle,
  CreditCard,
  DotsThree,
  Flag,
  Gear,
  House,
  Lightbulb,
  Lock,
  MagnifyingGlass,
  Moon,
  Mountains,
  PencilSimple,
  PiggyBank,
  Plus,
  ShoppingBag,
  SquaresFour,
  Sun,
  Target,
  User,
  Wallet,
  Warning,
  X,
} from '@phosphor-icons/react/dist/ssr';

/** Derived from a concrete icon so it tracks the package's own prop shape. */
type IconProps = React.ComponentProps<typeof Bank>;

/**
 * The design uses Phosphor duotone throughout. Icons are addressed by name so
 * nav config stays serialisable across the server/client boundary.
 */
const ICONS = {
  'arrows-left-right': ArrowsLeftRight,
  bank: Bank,
  broom: Broom,
  'caret-down': CaretDown,
  'caret-left': CaretLeft,
  'caret-right': CaretRight,
  'chart-bar': ChartBar,
  'chart-donut': ChartDonut,
  'check-circle': CheckCircle,
  'credit-card': CreditCard,
  'dots-three': DotsThree,
  flag: Flag,
  gear: Gear,
  house: House,
  lightbulb: Lightbulb,
  lock: Lock,
  'magnifying-glass': MagnifyingGlass,
  moon: Moon,
  mountains: Mountains,
  'pencil-simple': PencilSimple,
  'piggy-bank': PiggyBank,
  plus: Plus,
  'shopping-bag': ShoppingBag,
  'squares-four': SquaresFour,
  sun: Sun,
  target: Target,
  user: User,
  wallet: Wallet,
  warning: Warning,
  x: X,
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  ...props
}: { name: IconName } & Omit<IconProps, 'ref'>) {
  const Glyph = ICONS[name];
  return (
    <Glyph
      weight='duotone'
      {...props}
    />
  );
}
