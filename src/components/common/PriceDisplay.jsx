import { cn } from '@/utils/cn';
import { formatPrice } from '@/utils/formatPrice';

const SIZES = {
  sm: 'text-caption',
  md: 'text-body font-semibold',
  lg: 'text-heading',
};

/**
 * Shows a server-provided amount as is (R3): no arithmetic, no rounding.
 * The amount stays in the page's RTL flow so it reads «240 ل.س» (number, then currency);
 * the digits and separators keep their own order inside it.
 * @param {{ amount: number | null | undefined, unit?: string, size?: 'sm' | 'md' | 'lg', className?: string }} props
 *   `unit` e.g. "/ الساعة"
 */
export function PriceDisplay({ amount, unit, size = 'md', className }) {
  return (
    <span className={cn('inline-flex items-baseline gap-1', SIZES[size], className)}>
      <bdi className="whitespace-nowrap">{formatPrice(amount)}</bdi>
      {unit ? <span className="text-caption font-normal text-ink-muted">{unit}</span> : null}
    </span>
  );
}
